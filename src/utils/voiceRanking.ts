export interface VoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

const ROBOTIC_VOICE_RE =
  /espeak|mbrola|festival|flite|pico|rhvoice|kal|zarvox|trinoids|boing|bubbles|cellos|whisper|bad news|good news|organ|bells|albert|fred|junior|kathy|princess|ralph|microsoft david|microsoft zira|microsoft mark|microsoft hazel|microsoft george|microsoft susan/i;

const NEURAL_VOICE_RE = /natural|neural|online|wavenet|studio|enhanced|premium|siri/i;
const GOOGLE_VOICE_RE = /google\s+(uk|us|australian|indian)?\s*english/i;
const HUMAN_VOICE_RE =
  /\b(aria|jenny|sonia|libby|ryan|guy|ava|andrew|emma|brian|daniel|kate|serena|samantha|karen|oliver|martha|arthur|moira|tessa)\b/i;

export function scoreEnglishVoice(voice: VoiceLike): number {
  if (!/^en([-_]|$)/i.test(voice.lang)) return -1000;

  let score = 0;
  if (NEURAL_VOICE_RE.test(voice.name)) score += 120;
  if (GOOGLE_VOICE_RE.test(voice.name)) score += 95;
  if (HUMAN_VOICE_RE.test(voice.name)) score += 65;
  if (voice.localService === false) score += 25;

  if (/^en[-_]GB$/i.test(voice.lang)) score += 20;
  else if (/^en[-_]US$/i.test(voice.lang)) score += 15;
  else if (/^en[-_](AU|CA|IE|NZ)$/i.test(voice.lang)) score += 10;

  if (ROBOTIC_VOICE_RE.test(voice.name)) score -= 150;

  return score;
}

export function pickBestNaturalEnglishVoice<T extends VoiceLike>(voices: readonly T[]): T | null {
  let best: T | null = null;
  let bestScore = -999;

  for (const voice of voices) {
    const score = scoreEnglishVoice(voice);
    if (score <= -999) continue;
    if (best === null || score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }

  return best;
}

export function getTtsRequestConfig(
  text: string,
  voiceName: string,
  style?: string
): { url: string; init: RequestInit } {
  const cleanText = text.trim();
  const useGet = cleanText.length <= 420;

  if (useGet) {
    const params = new URLSearchParams({
      text: cleanText,
      voiceName,
    });
    if (style && style.trim()) {
      params.set('style', style.trim());
    }
    return {
      url: `/api/tts?${params.toString()}`,
      init: {
        method: 'GET',
        cache: 'force-cache',
      },
    };
  }

  return {
    url: '/api/tts',
    init: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleanText,
        voiceName,
        style,
      }),
    },
  };
}
