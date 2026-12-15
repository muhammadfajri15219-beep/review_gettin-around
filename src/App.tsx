import { useCallback, useEffect, useState } from 'react';
import { Award, Pause, Play, RotateCcw, Star, Volume2, VolumeX } from 'lucide-react';
import { Stage1Transport } from './components/Stage1Transport';
import { Stage2DirectionsBuzzer } from './components/Stage2DirectionsBuzzer';
import { Stage3Imperatives } from './components/Stage3Imperatives';
import { Stage4Obligations } from './components/Stage4Obligations';
import { Stage5ListeningPencilGrab } from './components/Stage5ListeningPencilGrab';
import { Stage6TownDash3D } from './components/Stage6TownDash3D';
import { Stage7MapProjectRubric } from './components/Stage7MapProjectRubric';
import { TitleScreen } from './components/TitleScreen';
import {
  awardPoints,
  type ClassroomMode,
  type GameState,
  type TeamId,
  type TeamScoreState,
} from './game/curriculumLogic';
import { nativeVoice, type NativeVoiceName } from './utils/nativeVoice';
import { soundFx } from './utils/soundFx';

const STATIONS = [
  { id: 0, label: '1. 3D Transport', short: 'Activity 1' },
  { id: 1, label: '2. Buzzer', short: 'Activity 2' },
  { id: 2, label: '3. Imperatives', short: 'Activity 3' },
  { id: 3, label: '4. Must / Mustn’t', short: 'Activity 4' },
  { id: 4, label: '5. Pencil Grab', short: 'Audio & Game' },
  { id: 5, label: '6. 3D Town Dash', short: '3D Arcade' },
  { id: 6, label: '7. Map & Rubric', short: 'Project' },
];

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  const [mode, setMode] = useState<ClassroomMode>('teams');
  const [activeTeam, setActiveTeam] = useState<TeamId>('team1');
  const [activeStage, setActiveStage] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [voiceName, setVoiceName] = useState<NativeVoiceName>('Kore');

  const [scores, setScores] = useState<TeamScoreState>({
    team1: 0,
    team2: 0,
    solo: 0,
    streak: 0,
  });

  const [solvedTransport, setSolvedTransport] = useState<string[]>([]);
  const [solvedDirections, setSolvedDirections] = useState<string[]>([]);
  const [solvedImperatives, setSolvedImperatives] = useState<string[]>([]);
  const [solvedPencilGrab, setSolvedPencilGrab] = useState<string[]>([]);

  const [arcadeSummary, setArcadeSummary] = useState<{
    won: boolean;
    score: number;
    missionsCleared: number;
    heartsLeft: number;
  } | null>(null);
  const [arcadeResetSignal, setArcadeResetSignal] = useState(0);

  // Sync game state machine to body dataset
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.setMuted(next);
      nativeVoice.setMuted(next);
      return next;
    });
  }, []);

  const handleStartQuest = useCallback((initialStage = 0) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setActiveStage(initialStage);
    setArcadeSummary(null);
    setGameState('playing');
  }, []);

  const handleRestartAll = useCallback(() => {
    setScores({ team1: 0, team2: 0, solo: 0, streak: 0 });
    setSolvedTransport([]);
    setSolvedDirections([]);
    setSolvedImperatives([]);
    setSolvedPencilGrab([]);
    setArcadeSummary(null);
    setArcadeResetSignal((n) => n + 1);
    setGameState('playing');
  }, []);

  const handleAward = useCallback(
    (points: number) => {
      setScores((prev) => awardPoints(prev, mode, points, activeTeam));
    },
    [mode, activeTeam]
  );

  const handleAwardToTeam = useCallback(
    (team: TeamId, points: number) => {
      setScores((prev) => awardPoints(prev, mode, points, team));
    },
    [mode]
  );

  // Global keyboard shortcuts for Pause (Esc / P) and Stage switching (1-7)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (gameState === 'title') return;

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (activeStage === 4 && e.key.toLowerCase() === 'p') return; // 'p' is Team 2 Pencil Grab in Stage 5
        e.preventDefault();
        setGameState((curr) => (curr === 'playing' ? 'paused' : curr === 'paused' ? 'playing' : curr));
      } else if (gameState === 'playing' && e.key >= '1' && e.key <= '7') {
        setActiveStage(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, activeStage, handleToggleMute]);

  if (gameState === 'title') {
    return (
      <TitleScreen
        mode={mode}
        onModeChange={setMode}
        onStartQuest={handleStartQuest}
        muted={muted}
        onToggleMute={handleToggleMute}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F4F7FB] text-slate-900 flex flex-col">
      {/* Compact Game Shell Perimeter Dock (No marketing navbar or footer) */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-6 py-3">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Station Switcher */}
          <nav aria-label="Lesson Quest Stations" className="flex items-center gap-1 overflow-x-auto py-0.5">
            {STATIONS.map((st) => {
              const active = activeStage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStage(st.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs md:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </nav>

          {/* Right Perimeter Scoreboard & Utility Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'teams' ? (
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTeam('team1')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold tabular-nums whitespace-nowrap cursor-pointer ${
                    activeTeam === 'team1'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Team 1: {scores.team1} ★
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTeam('team2')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold tabular-nums whitespace-nowrap cursor-pointer ${
                    activeTeam === 'team2'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  Team 2: {scores.team2} ★
                </button>
              </div>
            ) : (
              <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs md:text-sm font-extrabold tabular-nums flex items-center gap-1.5 whitespace-nowrap">
                <Star className="w-4 h-4 fill-amber-500 text-amber-600" />
                Score: {scores.solo}
                {scores.streak >= 2 && (
                  <span className="text-blue-700 ml-1">· {scores.streak}x Streak</span>
                )}
              </div>
            )}

            <select
              aria-label="Native speaker voice"
              value={voiceName}
              onChange={(e) => {
                const next = e.target.value as NativeVoiceName;
                setVoiceName(next);
                nativeVoice.setVoiceName(next);
              }}
              className="h-9 sm:h-10 px-2 rounded-xl border border-slate-200 bg-white text-[11px] sm:text-xs font-bold text-slate-700 cursor-pointer max-w-[96px] sm:max-w-none"
            >
              <option value="Kore">Kore</option>
              <option value="Puck">Puck</option>
              <option value="Zephyr">Zephyr</option>
              <option value="Fenrir">Fenrir</option>
            </select>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleMute();
              }}
              aria-label={muted ? 'Unmute sound [M]' : 'Mute sound [M]'}
              className="h-10 w-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setGameState((curr) => (curr === 'playing' ? 'paused' : 'playing'));
              }}
              aria-label="Pause menu [Esc]"
              className="h-10 w-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Active Stage Workspace */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 md:px-6 py-6">
        {activeStage === 0 && (
          <Stage1Transport
            onAward={handleAward}
            solvedIds={solvedTransport}
            onMarkSolved={(id) => setSolvedTransport((prev) => (prev.includes(id) ? prev : [...prev, id]))}
          />
        )}
        {activeStage === 1 && (
          <Stage2DirectionsBuzzer
            mode={mode}
            onAwardToTeam={handleAwardToTeam}
            solvedIds={solvedDirections}
            onMarkSolved={(id) => setSolvedDirections((prev) => (prev.includes(id) ? prev : [...prev, id]))}
          />
        )}
        {activeStage === 2 && (
          <Stage3Imperatives
            onAward={handleAward}
            solvedIds={solvedImperatives}
            onMarkSolved={(id) => setSolvedImperatives((prev) => (prev.includes(id) ? prev : [...prev, id]))}
          />
        )}
        {activeStage === 3 && <Stage4Obligations onAward={handleAward} />}
        {activeStage === 4 && (
          <Stage5ListeningPencilGrab
            mode={mode}
            onAwardToTeam={handleAwardToTeam}
            solvedIds={solvedPencilGrab}
            onMarkSolved={(id) => setSolvedPencilGrab((prev) => (prev.includes(id) ? prev : [...prev, id]))}
          />
        )}
        {activeStage === 5 && (
          <Stage6TownDash3D
            paused={gameState !== 'playing'}
            onAward={handleAward}
            resetSignal={arcadeResetSignal}
            onEndGame={(summary) => {
              setArcadeSummary(summary);
              setGameState('gameover');
            }}
          />
        )}
        {activeStage === 6 && <Stage7MapProjectRubric onAward={handleAward} />}
      </main>

      {/* Pause Modal */}
      {gameState === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl p-7 w-full max-w-md space-y-5 shadow-xl animate-pop-in">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Unit A7 · Getting Around
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Lesson Paused</h2>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-500">Transport &amp; Signs</div>
                <div className="text-xl font-extrabold text-slate-900 tabular-nums">
                  {solvedTransport.length + solvedDirections.length}/18
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-500">Grammar &amp; Audio</div>
                <div className="text-xl font-extrabold text-slate-900 tabular-nums">
                  {solvedImperatives.length + solvedPencilGrab.length}/10
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setGameState('playing')}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Resume Lesson
              </button>
              <button
                type="button"
                onClick={handleRestartAll}
                className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restart All Scores
              </button>
              <button
                type="button"
                onClick={() => setGameState('title')}
                className="w-full py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm cursor-pointer"
              >
                Return to Title Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Arcade Victory / Game Over Modal */}
      {gameState === 'gameover' && arcadeSummary && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={arcadeSummary.won ? 'Town Dash Victory' : 'Town Dash Game Over'}
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl p-7 w-full max-w-md space-y-5 shadow-xl animate-pop-in">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                  arcadeSummary.won ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                <Award className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Town Dash Arcade
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  {arcadeSummary.won ? 'All 5 Missions Cleared!' : 'Out of Safety Hearts!'}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-500">Run Score</div>
                <div className="text-xl font-extrabold text-slate-900 tabular-nums">
                  {arcadeSummary.score}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-500">Missions</div>
                <div className="text-xl font-extrabold text-slate-900 tabular-nums">
                  {arcadeSummary.missionsCleared}/5
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-500">Hearts Left</div>
                <div className="text-xl font-extrabold text-slate-900 tabular-nums">
                  {arcadeSummary.heartsLeft}/3
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  setArcadeSummary(null);
                  setArcadeResetSignal((n) => n + 1);
                  setGameState('playing');
                }}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  setArcadeSummary(null);
                  setActiveStage(6);
                  setGameState('playing');
                }}
                className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm cursor-pointer"
              >
                Continue to Town Map Project →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
