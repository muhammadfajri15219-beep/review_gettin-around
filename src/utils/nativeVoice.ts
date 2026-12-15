import { getTtsRequestConfig, pickBestNaturalEnglishVoice } from './voiceRanking';

export type NativeVoiceName = 'Kore' | 'Puck' | 'Zephyr' | 'Fenrir';

const DB_NAME = 'RunnerC_NativeVoiceDB';
const DB_STORE = 'clips';
const MAX_MEM_ENTRIES = 160;

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readDbClip(key: string): Promise<string | null> {
  const db = await openAudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DB_STORE, 'readonly');
      const store = tx.objectStore(DB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeDbClip(key: string, base64Audio: string): Promise<void> {
  const db = await openAudioDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(DB_STORE, 'readwrite');
      const store = tx.objectStore(DB_STORE);
      store.put(base64Audio, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function waitForBrowserVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish);
    window.setTimeout(finish, 400);
  });
}

class NativeVoiceController {
  private muted = false;
  private voiceName: NativeVoiceName = 'Kore';
  private clientCache = new Map<string, string>();
  private textFallbackCache = new Map<string, string>();
  private inFlight = new Map<string, Promise<string | null>>();
  private activeAudio: HTMLAudioElement | null = null;
  private requestSeq = 0;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVoiceName(name: NativeVoiceName): void {
    this.voiceName = name;
  }

  public getVoiceName(): NativeVoiceName {
    return this.voiceName;
  }

  public stop(): void {
    this.requestSeq++;
    this.stopActiveAudioOnly();
  }

  private async speakWithBrowserSpeech(text: string): Promise<void> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = await waitForBrowserVoices();
    if (this.muted) return;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const preferred = pickBestNaturalEnglishVoice(voices);
    if (preferred) utter.voice = preferred;
    utter.lang = preferred?.lang || 'en-GB';
    utter.rate = 0.96;
    utter.pitch = 1.02;
    window.speechSynthesis.speak(utter);
  }

  private setMemoryCaches(cacheKey: string, textKey: string, base64Audio: string): void {
    if (this.clientCache.size >= MAX_MEM_ENTRIES) {
      const oldest = this.clientCache.keys().next().value;
      if (oldest) this.clientCache.delete(oldest);
    }
    this.clientCache.set(cacheKey, base64Audio);
    if (this.textFallbackCache.size >= MAX_MEM_ENTRIES) {
      const oldest = this.textFallbackCache.keys().next().value;
      if (oldest) this.textFallbackCache.delete(oldest);
    }
    this.textFallbackCache.set(textKey, base64Audio);
  }

  private async fetchGeminiAudio(
    text: string,
    voiceName: NativeVoiceName,
    style: string | undefined,
    cacheKey: string,
    textKey: string
  ): Promise<string | null> {
    const existingFlight = this.inFlight.get(cacheKey);
    if (existingFlight) return existingFlight;

    const task = (async () => {
      try {
        const req = getTtsRequestConfig(text, voiceName, style);
        const res = await fetch(req.url, req.init);
        if (!res.ok) return null;
        const data = (await res.json()) as { audioBase64?: string };
        if (!data.audioBase64) return null;

        this.setMemoryCaches(cacheKey, textKey, data.audioBase64);
        void writeDbClip(cacheKey, data.audioBase64);
        void writeDbClip(textKey, data.audioBase64);
        return data.audioBase64;
      } catch {
        return null;
      } finally {
        this.inFlight.delete(cacheKey);
      }
    })();

    this.inFlight.set(cacheKey, task);
    return task;
  }

  public async speak(text: string, style?: string): Promise<'gemini' | 'browser' | 'muted'> {
    if (this.muted || typeof window === 'undefined') return 'muted';
    const trimmed = text.trim();
    if (!trimmed) return 'muted';

    const seq = ++this.requestSeq;
    const cacheKey = `${this.voiceName}::${style ?? ''}::${trimmed}`;
    const textKey = `any::${trimmed}`;

    try {
      let base64Audio = this.clientCache.get(cacheKey) ?? (await readDbClip(cacheKey));
      if (base64Audio) {
        this.setMemoryCaches(cacheKey, textKey, base64Audio);
      } else {
        base64Audio = await this.fetchGeminiAudio(trimmed, this.voiceName, style, cacheKey, textKey);
      }

      // If current voice failed/rate-limited, reuse any stored Gemini audio clip for the same phrase
      if (!base64Audio) {
        base64Audio = this.textFallbackCache.get(textKey) ?? (await readDbClip(textKey));
      }

      if (!base64Audio) {
        throw new Error('No Gemini audio available');
      }

      if (seq !== this.requestSeq || this.muted) return 'muted';

      this.stopActiveAudioOnly();
      const audio = new Audio(`data:audio/wav;base64,${base64Audio}`);
      this.activeAudio = audio;
      await audio.play();
      return 'gemini';
    } catch {
      if (seq !== this.requestSeq || this.muted) return 'muted';
      await this.speakWithBrowserSpeech(trimmed);
      return 'browser';
    }
  }

  private stopActiveAudioOnly(): void {
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const nativeVoice = new NativeVoiceController();
