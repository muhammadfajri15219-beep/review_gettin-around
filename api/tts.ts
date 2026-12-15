import { normalizeTtsParams, synthesizeGeminiSpeech } from '../server/ttsService';

interface ApiRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: {
    text?: unknown;
    voiceName?: unknown;
    style?: unknown;
  };
}

interface ApiResponse {
  setHeader(name: string, value: string): void;
  status(code: number): { json(payload: unknown): void };
}

function firstString(val: string | string[] | undefined): string | undefined {
  if (typeof val === 'string') return val;
  if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
  return undefined;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Cache-Control', 'no-store');
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use GET or POST.' });
    return;
  }

  const rawInput =
    req.method === 'GET'
      ? {
          text: firstString(req.query?.text),
          voiceName: firstString(req.query?.voiceName),
          style: firstString(req.query?.style),
        }
      : {
          text: req.body?.text,
          voiceName: req.body?.voiceName,
          style: req.body?.style,
        };

  const parsed = normalizeTtsParams(rawInput);
  if (!parsed.ok) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(parsed.status).json({ error: parsed.error, message: parsed.message });
    return;
  }

  const result = await synthesizeGeminiSpeech(parsed.value);
  if (!result.ok) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.status).json({ error: result.error, message: result.message });
    return;
  }

  if (req.method === 'GET') {
    // Cache successful native speaker clips at Vercel Edge CDN & classroom browsers
    res.setHeader(
      'Cache-Control',
      'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800'
    );
  } else {
    res.setHeader('Cache-Control', 'no-store');
  }

  res.status(200).json({
    audioBase64: result.audioBase64,
    mimeType: result.mimeType,
    voiceName: result.voiceName,
    modelUsed: result.modelUsed,
    cached: result.cached,
  });
}
