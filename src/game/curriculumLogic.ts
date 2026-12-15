import {
  DIRECTION_PAIRS,
  IMPERATIVE_ITEMS,
  LISTENING_ACTIVITY_5,
  PENCIL_GRAB_QUESTIONS,
  TRANSPORT_ITEMS,
} from '../data/unitA7Data';

export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type ClassroomMode = 'solo' | 'teams';

export type TeamId = 'team1' | 'team2';

export interface TeamScoreState {
  team1: number;
  team2: number;
  solo: number;
  streak: number;
}

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ')
    .replace(/[.,!?'"`]/g, '');
}

export function checkTransportLabel(itemId: string, userInput: string): boolean {
  const item = TRANSPORT_ITEMS.find((t) => t.id === itemId);
  if (!item) return false;
  const cleaned = normalizeAnswer(userInput);
  if (!cleaned) return false;
  if (normalizeAnswer(item.label) === cleaned) return true;
  return item.aliases.some((alias) => normalizeAnswer(alias) === cleaned);
}

export function checkDirectionMatch(wordId: string, selectedLetter: string): boolean {
  const pair = DIRECTION_PAIRS.find((d) => d.id === wordId);
  if (!pair) return false;
  return pair.matchLetter.toLowerCase() === selectedLetter.trim().toLowerCase();
}

export function checkImperativeRepair(
  itemId: string,
  chosenTokenIndex: number,
  chosenReplacement: string
): { tokenCorrect: boolean; replacementCorrect: boolean; fullySolved: boolean } {
  const item = IMPERATIVE_ITEMS.find((i) => i.id === itemId);
  if (!item) {
    return { tokenCorrect: false, replacementCorrect: false, fullySolved: false };
  }
  const tokenCorrect = chosenTokenIndex === item.mistakeIndex;
  const replacementCorrect = chosenReplacement === item.correctReplacement;
  return {
    tokenCorrect,
    replacementCorrect,
    fullySolved: tokenCorrect && replacementCorrect,
  };
}

export interface ObligationValidationResult {
  valid: boolean;
  reason: string;
}

export function validateObligationSentence(
  modal: 'must' | "mustn't",
  predicateInput: string
): ObligationValidationResult {
  const trimmed = predicateInput.trim();
  if (trimmed.length < 3) {
    return { valid: false, reason: 'Please write at least one action verb and detail.' };
  }
  const words = trimmed.toLowerCase().split(/\s+/);
  const firstWord = words[0]?.replace(/[^a-z']/g, '') ?? '';

  if (firstWord === 'to') {
    return {
      valid: false,
      reason: `Do not use "to" after ${modal}. Example: "We ${modal} wear..."`,
    };
  }
  if (firstWord.endsWith('ing') && firstWord.length > 4 && firstWord !== 'bring' && firstWord !== 'sing') {
    return {
      valid: false,
      reason: `Use the base verb (V1) after ${modal}, not -ing (e.g., "wear", not "wearing").`,
    };
  }
  if (firstWord === 'must' || firstWord === "mustn't" || firstWord === 'mustnt') {
    return {
      valid: false,
      reason: `You already selected "We ${modal}" at the start of the sentence.`,
    };
  }
  return {
    valid: true,
    reason: `Great! "We ${modal} ${trimmed.replace(/\.$/, '')}."`,
  };
}

export function checkListeningFeeling(input: string): boolean {
  const normalized = normalizeAnswer(input);
  if (!normalized) return false;
  return LISTENING_ACTIVITY_5.acceptableKeywords.some((kw) => normalized.includes(kw));
}

export type PencilGrabAction = 'grab' | 'hold';

export function evaluatePencilGrab(
  questionId: string,
  action: PencilGrabAction
): { correct: boolean; pointsDelta: number; explanation: string } {
  const q = PENCIL_GRAB_QUESTIONS.find((item) => item.id === questionId);
  if (!q) {
    return { correct: false, pointsDelta: 0, explanation: 'Question not found.' };
  }
  const shouldGrab = q.isTrue;
  const didGrab = action === 'grab';
  const correct = shouldGrab === didGrab;
  return {
    correct,
    pointsDelta: correct ? 15 : -5,
    explanation: q.explanation,
  };
}

export function awardPoints(
  scores: TeamScoreState,
  mode: ClassroomMode,
  points: number,
  activeTeam: TeamId
): TeamScoreState {
  if (points >= 0) {
    const streak = scores.streak + 1;
    const bonus = streak >= 3 ? 5 : 0;
    const total = points + bonus;
    if (mode === 'teams') {
      return {
        ...scores,
        streak,
        team1: activeTeam === 'team1' ? scores.team1 + total : scores.team1,
        team2: activeTeam === 'team2' ? scores.team2 + total : scores.team2,
      };
    }
    return {
      ...scores,
      streak,
      solo: scores.solo + total,
    };
  }

  // Penalty resets streak and floors at 0
  if (mode === 'teams') {
    return {
      ...scores,
      streak: 0,
      team1: activeTeam === 'team1' ? Math.max(0, scores.team1 + points) : scores.team1,
      team2: activeTeam === 'team2' ? Math.max(0, scores.team2 + points) : scores.team2,
    };
  }
  return {
    ...scores,
    streak: 0,
    solo: Math.max(0, scores.solo + points),
  };
}

export type MapTileKind =
  | 'empty'
  | 'road'
  | 'home'
  | 'school'
  | 'station'
  | 'park'
  | 'hospital'
  | 'library'
  | 'river'
  | 'sign-stop'
  | 'sign-left'
  | 'sign-right'
  | 'sign-straight';

export interface MapPoint {
  row: number;
  col: number;
}

export function generateRouteScript(grid: MapTileKind[][], path: MapPoint[]): string[] {
  if (path.length < 2) {
    return ['Select at least 2 connected tiles on your town map to generate speaking directions.'];
  }

  const lines: string[] = [];
  const startTile = grid[path[0].row]?.[path[0].col];
  const endTile = grid[path[path.length - 1].row]?.[path[path.length - 1].col];
  const labelFor = (kind: MapTileKind | undefined): string => {
    switch (kind) {
      case 'home':
        return 'Home';
      case 'school':
        return 'School';
      case 'station':
        return 'the Train Station';
      case 'park':
        return 'the Park';
      case 'hospital':
        return 'the Hospital';
      case 'library':
        return 'the Library';
      default:
        return 'your destination';
    }
  };

  lines.push(`Start at ${labelFor(startTile)}.`);

  let prevDir: { dr: number; dc: number } | null = null;
  let straightCount = 0;

  for (let i = 1; i < path.length; i++) {
    const dr = path[i].row - path[i - 1].row;
    const dc = path[i].col - path[i - 1].col;

    if (!prevDir) {
      straightCount = 1;
      prevDir = { dr, dc };
    } else if (prevDir.dr === dr && prevDir.dc === dc) {
      straightCount++;
    } else {
      lines.push(`Go straight for ${straightCount} block${straightCount > 1 ? 's' : ''}.`);
      // Cross product in screen coords (row down, col right)
      // cross = prevDir.dc * dr - prevDir.dr * dc
      // If moving right (0,1) -> down (1,0): cross = 1*1 - 0 = +1 => right turn
      const cross = prevDir.dc * dr - prevDir.dr * dc;
      if (cross > 0) {
        lines.push('Turn right.');
      } else if (cross < 0) {
        lines.push('Turn left.');
      } else {
        lines.push('Turn around.');
      }
      prevDir = { dr, dc };
      straightCount = 1;
    }
  }

  if (straightCount > 0) {
    lines.push(`Go straight for ${straightCount} block${straightCount > 1 ? 's' : ''}.`);
  }

  lines.push(`Stop! You have arrived at ${labelFor(endTile)}.`);
  return lines;
}

export function calculateRubricSummary(scores: Record<string, number>): {
  total: number;
  max: number;
  band: string;
} {
  const keys = ['lexical', 'accuracy', 'coherence', 'pronunciation'];
  const total = keys.reduce((acc, k) => acc + (scores[k] ?? 0), 0);
  const max = 20;
  let band = 'Developing';
  if (total >= 17) band = 'Exemplary Runner';
  else if (total >= 13) band = 'Confident Communicator';
  else if (total >= 9) band = 'Steady Explorer';
  return { total, max, band };
}
