import { useMemo, useState } from 'react';
import { CheckCircle2, Compass, MapPin, MessageCircle, Route, Trash2, Volume2 } from 'lucide-react';
import {
  CONSOLIDATION_CCQS,
  SPEAKING_RUBRIC,
  WHAT_DO_YOU_THINK_PROMPTS,
} from '../data/unitA7Data';
import {
  calculateRubricSummary,
  generateRouteScript,
  type MapPoint,
  type MapTileKind,
} from '../game/curriculumLogic';
import { nativeVoice } from '../utils/nativeVoice';
import { soundFx } from '../utils/soundFx';

interface Stage7MapProjectRubricProps {
  onAward: (points: number) => void;
}

const GRID_ROWS = 5;
const GRID_COLS = 7;

const INITIAL_GRID: MapTileKind[][] = [
  ['home', 'road', 'road', 'park', 'empty', 'library', 'empty'],
  ['empty', 'empty', 'road', 'empty', 'empty', 'road', 'empty'],
  ['station', 'road', 'road', 'sign-stop', 'road', 'road', 'school'],
  ['empty', 'empty', 'river', 'river', 'river', 'road', 'empty'],
  ['empty', 'hospital', 'road', 'road', 'road', 'road', 'empty'],
];

const PALETTE_TOOLS: { kind: MapTileKind; label: string; badge: string; bg: string }[] = [
  { kind: 'road', label: 'Road', badge: '══', bg: 'bg-slate-700 text-white' },
  { kind: 'home', label: 'Home', badge: 'HM', bg: 'bg-blue-600 text-white' },
  { kind: 'school', label: 'School', badge: 'SC', bg: 'bg-amber-500 text-slate-950' },
  { kind: 'station', label: 'Station', badge: 'ST', bg: 'bg-indigo-600 text-white' },
  { kind: 'park', label: 'Park', badge: 'PK', bg: 'bg-emerald-600 text-white' },
  { kind: 'hospital', label: 'Hospital', badge: 'HP', bg: 'bg-rose-600 text-white' },
  { kind: 'library', label: 'Library', badge: 'LB', bg: 'bg-violet-600 text-white' },
  { kind: 'river', label: 'River', badge: '~~', bg: 'bg-sky-500 text-white' },
  { kind: 'sign-stop', label: 'STOP Sign', badge: 'STOP', bg: 'bg-red-600 text-white' },
  { kind: 'sign-left', label: 'Turn Left', badge: '←', bg: 'bg-blue-700 text-white' },
  { kind: 'sign-right', label: 'Turn Right', badge: '→', bg: 'bg-blue-700 text-white' },
  { kind: 'empty', label: 'Erase', badge: '×', bg: 'bg-slate-200 text-slate-700' },
];

export function Stage7MapProjectRubric({ onAward }: Stage7MapProjectRubricProps) {
  const [grid, setGrid] = useState<MapTileKind[][]>(INITIAL_GRID);
  const [selectedTool, setSelectedTool] = useState<MapTileKind>('road');
  const [interactionMode, setInteractionMode] = useState<'build' | 'route'>('build');
  const [routePath, setRoutePath] = useState<MapPoint[]>([
    { row: 0, col: 0 },
    { row: 0, col: 1 },
    { row: 0, col: 2 },
    { row: 1, col: 2 },
    { row: 2, col: 2 },
    { row: 2, col: 1 },
    { row: 2, col: 0 },
  ]);
  const [townRule, setTownRule] = useState('You must stop at the STOP sign and wear a helmet.');

  const [ccqAnswers, setCcqAnswers] = useState<Record<string, string>>({});
  const [studentName, setStudentName] = useState('');
  const [rubricScores, setRubricScores] = useState<Record<string, number>>({
    lexical: 4,
    accuracy: 4,
    coherence: 4,
    pronunciation: 4,
  });

  const spokenDirections = useMemo(() => generateRouteScript(grid, routePath), [grid, routePath]);
  const rubricSummary = useMemo(() => calculateRubricSummary(rubricScores), [rubricScores]);

  const handleTileClick = (row: number, col: number) => {
    if (interactionMode === 'build') {
      setGrid((prev) =>
        prev.map((r, rIdx) => (rIdx === row ? r.map((c, cIdx) => (cIdx === col ? selectedTool : c)) : r))
      );
      soundFx.playGrab();
    } else {
      setRoutePath((prev) => {
        const last = prev[prev.length - 1];
        if (!last) return [{ row, col }];
        if (last.row === row && last.col === col) return prev;
        const dist = Math.abs(last.row - row) + Math.abs(last.col - col);
        if (dist !== 1) {
          // Restart route if non-adjacent tile clicked
          return [{ row, col }];
        }
        soundFx.playTick();
        return [...prev, { row, col }];
      });
    }
  };

  const handleAnswerCCQ = (ccqId: string, optionKey: string, correctKey: string) => {
    const alreadyAnswered = Boolean(ccqAnswers[ccqId]);
    setCcqAnswers((prev) => ({ ...prev, [ccqId]: optionKey }));
    if (optionKey === correctKey) {
      soundFx.playCorrect();
      if (!alreadyAnswered) onAward(15);
    } else {
      soundFx.playWrong();
    }
  };

  const renderTileVisual = (kind: MapTileKind) => {
    const tool = PALETTE_TOOLS.find((t) => t.kind === kind);
    if (!tool || kind === 'empty') {
      return <span className="text-slate-300 text-xs">·</span>;
    }
    return (
      <span className={`px-1.5 py-0.5 rounded text-[11px] font-extrabold ${tool.bg}`}>
        {tool.badge}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Project: Interactive Town Map Studio (Activity 7 & 8) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-blue-600 mb-1">
              Project &amp; Speaking Assessment · Activity 7 &amp; 8
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Create Your Town Map &amp; Present Directions
            </h2>
            <p className="text-sm text-slate-600">
              Place buildings, roads, and traffic signs, then switch to &ldquo;Trace Route&rdquo; to generate speaking directions for class presentation.
            </p>
          </div>

          <div className="flex p-1 bg-slate-100 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setInteractionMode('build')}
              className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                interactionMode === 'build' ? 'bg-blue-600 text-white' : 'text-slate-700'
              }`}
            >
              <MapPin className="w-4 h-4" />
              Build Map
            </button>
            <button
              type="button"
              onClick={() => setInteractionMode('route')}
              className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                interactionMode === 'route' ? 'bg-emerald-600 text-white' : 'text-slate-700'
              }`}
            >
              <Route className="w-4 h-4" />
              Trace Route
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Tile Palette + Interactive Map Grid */}
          <div className="lg:col-span-7 space-y-4">
            {interactionMode === 'build' ? (
              <div className="flex flex-wrap gap-1.5">
                {PALETTE_TOOLS.map((tool) => (
                  <button
                    key={tool.kind}
                    type="button"
                    onClick={() => setSelectedTool(tool.kind)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      selectedTool === tool.kind
                        ? 'border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${tool.bg}`}>{tool.badge}</span>
                    <span>{tool.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 text-sm text-emerald-900">
                <span>Click adjacent tiles step-by-step to trace a route ({routePath.length} steps).</span>
                <button
                  type="button"
                  onClick={() => setRoutePath([])}
                  className="text-xs font-bold text-rose-700 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            )}

            <div
              className="grid gap-1.5 bg-slate-100 p-3 rounded-2xl border border-slate-200"
              style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}
            >
              {grid.map((rowArr, rIdx) =>
                rowArr.map((tile, cIdx) => {
                  const pathOrder = routePath.findIndex((p) => p.row === rIdx && p.col === cIdx);
                  const onPath = pathOrder >= 0;
                  return (
                    <button
                      key={`${rIdx}-${cIdx}`}
                      type="button"
                      onClick={() => handleTileClick(rIdx, cIdx)}
                      aria-label={`Map cell row ${rIdx + 1} column ${cIdx + 1}: ${tile}`}
                      className={`h-14 rounded-xl border flex flex-col items-center justify-center relative transition-colors cursor-pointer ${
                        onPath
                          ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200'
                          : tile === 'road'
                            ? 'bg-slate-800 border-slate-700'
                            : tile === 'river'
                              ? 'bg-sky-100 border-sky-300'
                              : 'bg-white border-slate-200 hover:border-blue-400'
                      }`}
                    >
                      {renderTileVisual(tile)}
                      {onPath && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                          {pathOrder + 1}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Auto-Generated Speaking Presentation Card */}
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                <Compass className="w-5 h-5 text-blue-600" />
                Speaking Presentation Script (Activity 8)
              </div>
              <button
                type="button"
                onClick={() => {
                  const script = `${spokenDirections.join(' ')} ${townRule}`;
                  nativeVoice.speak(script).catch(() => {});
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Speak Route
              </button>
            </div>

            <ol className="space-y-2 text-sm text-slate-800 list-decimal list-inside bg-white border border-slate-200 rounded-xl p-4">
              {spokenDirections.map((line, i) => (
                <li key={i} className="leading-relaxed">
                  {line}
                </li>
              ))}
            </ol>

            <div>
              <label htmlFor="town-rule-input" className="block text-xs font-bold text-slate-600 mb-1">
                My Town Road Rule (Must / Mustn&apos;t):
              </label>
              <input
                id="town-rule-input"
                type="text"
                value={townRule}
                onChange={(e) => setTownRule(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Consolidation CCQs + What Do You Think */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="text-xs font-semibold text-blue-600">Consolidation · Concept-Checking Questions</div>
          <h3 className="text-lg font-bold text-slate-900">Quick Unit Check</h3>

          {CONSOLIDATION_CCQS.map((ccq) => {
            const chosen = ccqAnswers[ccq.id];
            const isCorrect = chosen === ccq.correctKey;
            return (
              <div key={ccq.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-500">{ccq.label}</div>
                <div className="text-sm font-bold text-slate-900">{ccq.question}</div>
                <div className="flex flex-wrap gap-2">
                  {ccq.options.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleAnswerCCQ(ccq.id, opt.key, ccq.correctKey)}
                      className={`px-4 py-2 rounded-lg border text-sm font-bold cursor-pointer ${
                        chosen === opt.key
                          ? opt.key === ccq.correctKey
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-rose-600 text-white border-rose-700'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {opt.key}. {opt.text}
                    </button>
                  ))}
                </div>
                {chosen && (
                  <div className={`text-xs font-semibold ${isCorrect ? 'text-emerald-800' : 'text-rose-800'}`}>
                    {ccq.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="text-xs font-semibold text-amber-600">Workbook p. 18 · Discussion</div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-blue-600" />
            What Do You Think?
          </h3>
          <div className="space-y-3">
            {WHAT_DO_YOU_THINK_PROMPTS.map((p) => (
              <div key={p.id} className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1">
                <div className="text-sm font-bold text-slate-900">
                  {p.letter}. {p.question}
                </div>
                <div className="text-xs text-slate-600 font-medium">
                  Starter: &ldquo;{p.sentenceStarter}&rdquo;
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Teacher Speaking Assessment Rubric Grader */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-blue-600 mb-1">
              Teacher Assessment Tool · Lesson Plan p. 5
            </div>
            <h3 className="text-xl font-bold text-slate-900">
              Speaking Assessment Rubric
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              aria-label="Student name for speaking rubric"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Student name..."
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium"
            />
            <div className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold tabular-nums">
              {rubricSummary.total}/{rubricSummary.max} · {rubricSummary.band}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                <th className="py-2 pr-4">Criteria</th>
                {[1, 2, 3, 4, 5].map((score) => (
                  <th key={score} className="py-2 px-2 text-center">
                    Score {score}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SPEAKING_RUBRIC.map((crit) => (
                <tr key={crit.id}>
                  <td className="py-3 pr-4 font-bold text-sm text-slate-900 align-top whitespace-nowrap">
                    {crit.name}
                  </td>
                  {crit.levels.map((lvl) => {
                    const selected = rubricScores[crit.id] === lvl.score;
                    return (
                      <td key={lvl.score} className="p-1.5 align-top">
                        <button
                          type="button"
                          onClick={() => {
                            setRubricScores((prev) => ({ ...prev, [crit.id]: lvl.score }));
                            soundFx.playTick();
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border text-xs leading-snug transition-colors cursor-pointer ${
                            selected
                              ? 'bg-blue-600 text-white border-blue-700 font-semibold'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold">{lvl.score}</span>
                            {selected && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </div>
                          <div>{lvl.descriptor}</div>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
