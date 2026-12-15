import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_TTS_STYLE, normalizeTtsParams } from './ttsService';

test('normalizeTtsParams validates text bounds and whitelists voice names', () => {
  const empty = normalizeTtsParams({ text: '   ', voiceName: 'Kore' });
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.equal(empty.status, 400);

  const tooLong = normalizeTtsParams({ text: 'a'.repeat(501) });
  assert.equal(tooLong.ok, false);

  const fallbackVoice = normalizeTtsParams({
    text: 'Go straight ahead!',
    voiceName: 'RobotVoice99',
  });
  assert.equal(fallbackVoice.ok, true);
  if (fallbackVoice.ok) {
    assert.equal(fallbackVoice.value.voiceName, 'Kore');
    assert.equal(fallbackVoice.value.style, DEFAULT_TTS_STYLE);
  }

  const valid = normalizeTtsParams({
    text: 'Turn left at the library.',
    voiceName: 'Zephyr',
    style: 'Calm English teacher',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.voiceName, 'Zephyr');
    assert.equal(valid.value.style, 'Calm English teacher');
  }
});
