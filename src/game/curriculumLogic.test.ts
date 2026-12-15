import test from 'node:test';
import assert from 'node:assert/strict';
import {
  awardPoints,
  calculateRubricSummary,
  checkDirectionMatch,
  checkImperativeRepair,
  checkListeningFeeling,
  checkTransportLabel,
  evaluatePencilGrab,
  generateRouteScript,
  validateObligationSentence,
  type MapTileKind,
} from './curriculumLogic';

test('checkTransportLabel accepts exact labels, aliases, and case-insensitive input', () => {
  assert.equal(checkTransportLabel('car', 'CAR'), true);
  assert.equal(checkTransportLabel('aeroplane', 'airplane'), true);
  assert.equal(checkTransportLabel('tuk-tuk', 'tuktuk'), true);
  assert.equal(checkTransportLabel('boat', 'bicycle'), false);
});

test('checkDirectionMatch validates workbook Activity 2 answer key', () => {
  assert.equal(checkDirectionMatch('stop', 'a'), true);
  assert.equal(checkDirectionMatch('go', 'd'), true);
  assert.equal(checkDirectionMatch('straight', 'e'), true);
  assert.equal(checkDirectionMatch('left', 'c'), true);
  assert.equal(checkDirectionMatch('right', 'b'), true);
  assert.equal(checkDirectionMatch('turn', 'f'), true);
  assert.equal(checkDirectionMatch('stop', 'b'), false);
});

test('checkImperativeRepair detects mistake token and replacement accurately', () => {
  const solved = checkImperativeRepair('imp-a', 1, 'put');
  assert.deepEqual(solved, { tokenCorrect: true, replacementCorrect: true, fullySolved: true });

  const wrongToken = checkImperativeRepair('imp-b', 1, '(Remove "Does")');
  assert.equal(wrongToken.tokenCorrect, false);
  assert.equal(wrongToken.fullySolved, false);
});

test('validateObligationSentence catches must + ing and must + to errors', () => {
  const ingError = validateObligationSentence('must', 'wearing a seatbelt');
  assert.equal(ingError.valid, false);

  const toError = validateObligationSentence("mustn't", 'to run in class');
  assert.equal(toError.valid, false);

  const valid = validateObligationSentence('must', 'wear a seatbelt in a car');
  assert.equal(valid.valid, true);
});

test('checkListeningFeeling recognizes relieved and glad keywords', () => {
  assert.equal(checkListeningFeeling('They were glad and relieved.'), true);
  assert.equal(checkListeningFeeling('Sad and angry'), false);
});

test('evaluatePencilGrab enforces grab on True and hold on False', () => {
  const falseHold = evaluatePencilGrab('pg-a', 'hold');
  assert.equal(falseHold.correct, true);
  assert.equal(falseHold.pointsDelta, 15);

  const falseGrab = evaluatePencilGrab('pg-b', 'grab');
  assert.equal(falseGrab.correct, false);
  assert.equal(falseGrab.pointsDelta, -5);

  const trueGrab = evaluatePencilGrab('pg-d', 'grab');
  assert.equal(trueGrab.correct, true);
});

test('awardPoints tracks streak bonuses and floors penalties at zero', () => {
  let state = { team1: 0, team2: 0, solo: 0, streak: 2 };
  state = awardPoints(state, 'teams', 10, 'team1');
  assert.equal(state.team1, 15); // 10 + 5 streak bonus on streak 3
  assert.equal(state.streak, 3);

  state = awardPoints(state, 'teams', -50, 'team2');
  assert.equal(state.team2, 0);
  assert.equal(state.streak, 0);
});

test('generateRouteScript produces left and right turn directions from path coordinates', () => {
  const grid: MapTileKind[][] = [
    ['home', 'road', 'road', 'empty'],
    ['empty', 'empty', 'road', 'school'],
  ];
  const script = generateRouteScript(grid, [
    { row: 0, col: 0 },
    { row: 0, col: 1 },
    { row: 0, col: 2 },
    { row: 1, col: 2 },
    { row: 1, col: 3 },
  ]);
  assert.equal(script[0], 'Start at Home.');
  assert.ok(script.includes('Turn right.'));
  assert.ok(script.includes('Turn left.'));
  assert.equal(script[script.length - 1], 'Stop! You have arrived at School.');
});

test('calculateRubricSummary totals speaking rubric criteria cleanly', () => {
  const summary = calculateRubricSummary({
    lexical: 5,
    accuracy: 4,
    coherence: 4,
    pronunciation: 5,
  });
  assert.equal(summary.total, 18);
  assert.equal(summary.band, 'Exemplary Runner');
});
