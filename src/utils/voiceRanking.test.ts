import test from 'node:test';
import assert from 'node:assert/strict';
import { getTtsRequestConfig, pickBestNaturalEnglishVoice } from './voiceRanking';

test('pickBestNaturalEnglishVoice strongly prefers natural/neural voices over legacy robotic ones', () => {
  const picked = pickBestNaturalEnglishVoice([
    { name: 'Microsoft David - English (United States)', lang: 'en-US', localService: true },
    { name: 'eSpeak en-gb', lang: 'en-GB', localService: true },
    { name: 'Google UK English Female', lang: 'en-GB', localService: false },
    { name: 'Microsoft Zira - English (United States)', lang: 'en-US', localService: true },
  ]);
  assert.equal(picked?.name, 'Google UK English Female');

  const pickedNatural = pickBestNaturalEnglishVoice([
    { name: 'Google US English', lang: 'en-US', localService: false },
    { name: 'Microsoft Sonia Online (Natural) - English (United Kingdom)', lang: 'en-GB', localService: false },
  ]);
  assert.equal(pickedNatural?.name, 'Microsoft Sonia Online (Natural) - English (United Kingdom)');

  assert.equal(pickBestNaturalEnglishVoice([{ name: 'Indonesian', lang: 'id-ID' }]), null);
});

test('getTtsRequestConfig uses CDN-cacheable GET for normal phrases and POST for long prompts', () => {
  const shortReq = getTtsRequestConfig('Go straight ahead!', 'Kore');
  assert.equal(shortReq.init.method, 'GET');
  assert.ok(shortReq.url.startsWith('/api/tts?'));
  assert.ok(shortReq.url.includes('voiceName=Kore'));

  const longReq = getTtsRequestConfig('a'.repeat(450), 'Puck');
  assert.equal(longReq.init.method, 'POST');
  assert.equal(longReq.url, '/api/tts');
});
