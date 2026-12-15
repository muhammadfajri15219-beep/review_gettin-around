import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

export const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Zephyr', 'Fenrir', 'Charon']);
export const DEFAULT_TTS_STYLE = 'Clear, friendly native English teacher speaking to young learners';
export const TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;

const MAX_CACHE_ENTRIES = 160;
const memoryCache = new Map<string, string>();
const DISK_CACHE_DIR = '/tmp/runner-c-tts-cache';

let cachedClientKey: string | null = null;
let cachedTtsAi: GoogleGenAI | null = null;

function getTtsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey) return null;
  if (cachedTtsAi && cachedClientKey === apiKey) {
    return cachedTtsAi;
  }
  cachedClientKey = apiKey;
  // Dedicated TTS client using v1beta for speechMetadata and speechConfig
  cachedTtsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedTtsAi;
}

export interface NormalizedTtsParams {
  text: string;
  voiceName: string;
  style: string;
}

export function normalizeTtsParams(input: {
  text?: unknown;
  voiceName?: unknown;
  style?: unknown;
}): { ok: true; value: NormalizedTtsParams } | { ok: false; status: number; error: string; message: string } {
  const rawText = typeof input.text === 'string' ? input.text.trim() : '';
  if (!rawText || rawText.length > 500) {
    return {
      ok: false,
      status: 400,
      error: 'INVALID_TEXT',
      message: 'Text must be 1 to 500 characters.',
    };
  }

  const requestedVoice = typeof input.voiceName === 'string' ? input.voiceName.trim() : 'Kore';
  const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
  const style =
    typeof input.style === 'string' && input.style.trim().length > 0
      ? input.style.trim().slice(0, 120)
      : DEFAULT_TTS_STYLE;

  return { ok: true, value: { text: rawText, voiceName, style } };
}

function makeCacheKey(params: NormalizedTtsParams): string {
  return `${params.voiceName}::${params.style}::${params.text}`;
}

function readDiskCache(key: string): string | null {
  try {
    const hash = crypto.createHash('sha256').update(key).digest('hex');
    const filePath = path.join(DISK_CACHE_DIR, `${hash}.b64`);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8').trim();
      return content || null;
    }
  } catch {
    // Ephemeral /tmp cache is best-effort only
  }
  return null;
}

function writeDiskCache(key: string, audioBase64: string): void {
  try {
    fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
    const hash = crypto.createHash('sha256').update(key).digest('hex');
    const filePath = path.join(DISK_CACHE_DIR, `${hash}.b64`);
    fs.writeFileSync(filePath, audioBase64, 'utf8');
  } catch {
    // Ignore read-only / quota filesystem errors
  }
}

export type TtsSynthesisResult =
  | {
      ok: true;
      audioBase64: string;
      mimeType: 'audio/wav';
      voiceName: string;
      modelUsed: string;
      cached: boolean;
    }
  | {
      ok: false;
      status: number;
      error: string;
      message: string;
    };

export function isTtsConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function synthesizeGeminiSpeech(params: NormalizedTtsParams): Promise<TtsSynthesisResult> {
  const cacheKey = makeCacheKey(params);
  const memHit = memoryCache.get(cacheKey);
  if (memHit) {
    return {
      ok: true,
      audioBase64: memHit,
      mimeType: 'audio/wav',
      voiceName: params.voiceName,
      modelUsed: 'cache-memory',
      cached: true,
    };
  }

  const diskHit = readDiskCache(cacheKey);
  if (diskHit) {
    memoryCache.set(cacheKey, diskHit);
    return {
      ok: true,
      audioBase64: diskHit,
      mimeType: 'audio/wav',
      voiceName: params.voiceName,
      modelUsed: 'cache-disk',
      cached: true,
    };
  }

  const ttsAi = getTtsClient();
  if (!ttsAi) {
    return {
      ok: false,
      status: 503,
      error: 'GEMINI_API_KEY_MISSING',
      message: 'GEMINI_API_KEY is not configured on the server.',
    };
  }

  let lastErrorMsg = 'TTS request failed';
  let sawRateLimit = false;

  for (const model of TTS_MODELS) {
    try {
      const response = await ttsAi.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: params.text,
                speechMetadata: { style: params.style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: params.voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (memoryCache.size >= MAX_CACHE_ENTRIES) {
          const firstKey = memoryCache.keys().next().value;
          if (firstKey) memoryCache.delete(firstKey);
        }
        memoryCache.set(cacheKey, base64Audio);
        writeDiskCache(cacheKey, base64Audio);

        return {
          ok: true,
          audioBase64: base64Audio,
          mimeType: 'audio/wav',
          voiceName: params.voiceName,
          modelUsed: model,
          cached: false,
        };
      }
      lastErrorMsg = `TTS model ${model} returned no audio data.`;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'TTS request failed';
      lastErrorMsg = msg;
      if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
        sawRateLimit = true;
      }
      // Try next TTS model on transient or quota error
    }
  }

  return {
    ok: false,
    status: sawRateLimit ? 429 : 502,
    error: sawRateLimit ? 'TTS_QUOTA_EXCEEDED' : 'TTS_UPSTREAM_ERROR',
    message: lastErrorMsg,
  };
}
