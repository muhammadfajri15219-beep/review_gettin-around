import { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, RotateCcw, Volume2, Zap } from 'lucide-react';
import { DIRECTION_PAIRS } from '../data/unitA7Data';
import { checkDirectionMatch, type ClassroomMode, type TeamId } from '../game/curriculumLogic';
import { nativeVoice } from '../utils/nativeVoice';
import { soundFx } from '../utils/soundFx';
import { DirectionSignIcon } from './TransportArt';

interface Stage2DirectionsBuzzerProps {
  mode: ClassroomMode;
  onAwardToTeam: (team: TeamId, points: number) => void;
  solvedIds: string[];
  onMarkSolved: (id: string) => void;
}

export function Stage2DirectionsBuzzer({
  mode,
  onAwardToTeam,
  solvedIds,
  onMarkSolved,
}: Stage2DirectionsBuzzerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [buzzedTeam, setBuzzedTeam] = useState<TeamId | null>(null);
  const [lockedTeam, setLockedTeam] = useState<TeamId | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const currentPair = DIRECTION_PAIRS[currentIndex] ?? DIRECTION_PAIRS[0];

  // Ordered a-f descriptions matching workbook page 17
  const descriptionChoices = useMemo(() => {
    return [...DIRECTION_PAIRS]
      .sort((a, b) => a.matchLetter.localeCompare(b.matchLetter))
      .map((d) => ({ letter: d.matchLetter, text: d.description }));
  }, []);

  const handleBuzz = (team: TeamId) => {
    if (buzzedTeam !== null || lockedTeam === team) return;
    soundFx.playBuzz(team === 'team1' ? 1 : 2);
    setBuzzedTeam(team);
    setFeedback(null);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'a') {
        handleBuzz('team1');
      } else if (key === 'l' && mode === 'teams') {
        handleBuzz('team2');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleSelectDescription = (letter: string) => {
    const answeringTeam: TeamId = buzzedTeam ?? 'team1';
    const ok = checkDirectionMatch(currentPair.id, letter);

    if (ok) {
      soundFx.playCorrect();
      nativeVoice.speak(`${currentPair.word}. ${currentPair.description}`).catch(() => {});
      if (!solvedIds.includes(currentPair.id)) {
        onMarkSolved(currentPair.id);
        onAwardToTeam(answeringTeam, 15);
      }
      setFeedback({
        ok: true,
        msg: `Correct! ${currentPair.number}. ${currentPair.word} → ${letter.toUpperCase()}. ${currentPair.description}`,
      });
      setBuzzedTeam(null);
      setLockedTeam(null);
      window.setTimeout(() => {
        setFeedback(null);
        setCurrentIndex((idx) => (idx + 1) % DIRECTION_PAIRS.length);
      }, 1100);
    } else {
      soundFx.playWrong();
      if (mode === 'teams' && buzzedTeam) {
        setLockedTeam(buzzedTeam);
        setBuzzedTeam(null);
        setFeedback({
          ok: false,
          msg: `${buzzedTeam === 'team1' ? 'Team 1' : 'Team 2'} missed! The other team can buzz in to steal!`,
        });
      } else {
        setFeedback({
          ok: false,
          msg: `Not quite! Think carefully about what "${currentPair.word}" means.`,
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-blue-600 mb-1">
            Vocabulary Reinforcement · Buzzer Showdown (Activity 2)
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Match the Direction Words with the Descriptions ({solvedIds.length}/{DIRECTION_PAIRS.length})
          </h2>
          <p className="text-sm text-slate-600">
            {mode === 'teams'
              ? 'Fastest pair presses their buzzer (Key [A] for Team 1 · Key [L] for Team 2) to answer. Wrong answer lets the other team steal!'
              : 'Press the buzzer or click a matching description (a–f) for the revealed direction sign.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setBuzzedTeam(null);
            setLockedTeam(null);
            setFeedback(null);
          }}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Buzzers
        </button>
      </div>

      {/* Round Progress Selector */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        {DIRECTION_PAIRS.map((pair, idx) => {
          const isSolved = solvedIds.includes(pair.id);
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={pair.id}
              type="button"
              onClick={() => {
                setCurrentIndex(idx);
                setBuzzedTeam(null);
                setLockedTeam(null);
                setFeedback(null);
              }}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                isCurrent
                  ? 'bg-white border-blue-600 ring-2 ring-blue-100'
                  : isSolved
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <DirectionSignIcon symbol={pair.symbol} className="w-8 h-8 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {pair.number}. {pair.word}
                </div>
                <div className="text-xs text-slate-500">
                  {isSolved ? `Matched (${pair.matchLetter})` : 'Waiting'}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Buzzer Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Active Sign + Team Buzzers */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-5">
              <DirectionSignIcon symbol={currentPair.symbol} className="w-20 h-20 shrink-0" />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Question {currentPair.number} of 6
                </div>
                <div className="text-3xl font-extrabold text-slate-900 mt-1">
                  {currentPair.word}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => nativeVoice.speak(currentPair.word).catch(() => {})}
              aria-label={`Pronounce ${currentPair.word}`}
              className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-blue-800 flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Volume2 className="w-4 h-4" />
              Speak
            </button>
          </div>

          {/* Physical-Style Buzzers */}
          {mode === 'teams' ? (
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                disabled={lockedTeam === 'team1' || (buzzedTeam !== null && buzzedTeam !== 'team1')}
                onClick={() => handleBuzz('team1')}
                className={`py-6 px-4 rounded-2xl border-2 font-extrabold text-base flex flex-col items-center gap-2 transition-transform active:scale-95 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  buzzedTeam === 'team1'
                    ? 'bg-blue-600 border-blue-800 text-white shadow-md scale-[1.02]'
                    : 'bg-blue-50 border-blue-300 text-blue-900 hover:bg-blue-100'
                }`}
              >
                <Bell className="w-7 h-7" />
                <span>Team 1 Buzz</span>
                <span className="text-xs font-mono opacity-80">Key [A]</span>
              </button>

              <button
                type="button"
                disabled={lockedTeam === 'team2' || (buzzedTeam !== null && buzzedTeam !== 'team2')}
                onClick={() => handleBuzz('team2')}
                className={`py-6 px-4 rounded-2xl border-2 font-extrabold text-base flex flex-col items-center gap-2 transition-transform active:scale-95 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  buzzedTeam === 'team2'
                    ? 'bg-amber-500 border-amber-700 text-slate-950 shadow-md scale-[1.02]'
                    : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                }`}
              >
                <Bell className="w-7 h-7" />
                <span>Team 2 Buzz</span>
                <span className="text-xs font-mono opacity-80">Key [L]</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleBuzz('team1')}
              className={`w-full py-5 rounded-2xl border-2 font-extrabold text-base flex items-center justify-center gap-3 transition-transform active:scale-95 cursor-pointer ${
                buzzedTeam === 'team1'
                  ? 'bg-blue-600 border-blue-800 text-white'
                  : 'bg-blue-50 border-blue-300 text-blue-900 hover:bg-blue-100'
              }`}
            >
              <Zap className="w-5 h-5" />
              {buzzedTeam === 'team1' ? 'Buzzed In! Pick description on the right →' : 'Press Buzzer [A] or Pick Description'}
            </button>
          )}

          {buzzedTeam && (
            <div className="p-3 rounded-xl bg-slate-900 text-white text-sm font-semibold text-center animate-pop-in">
              {mode === 'teams'
                ? `${buzzedTeam === 'team1' ? 'Team 1' : 'Team 2'} buzzed first! Choose the matching description.`
                : 'Ready! Choose the matching description.'}
            </div>
          )}

          {feedback && (
            <div
              className={`p-4 rounded-xl text-sm font-medium flex items-start gap-2 animate-pop-in ${
                feedback.ok
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border border-rose-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{feedback.msg}</span>
            </div>
          )}
        </div>

        {/* Right: Workbook Descriptions a-f */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <div className="text-sm font-bold text-slate-900 mb-2">
            Descriptions (Workbook a–f)
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {descriptionChoices.map((choice) => {
              const disabled = mode === 'teams' && !buzzedTeam;
              return (
                <button
                  key={choice.letter}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectDescription(choice.letter)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border transition-all flex items-center gap-3 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                    disabled
                      ? 'bg-slate-50 border-slate-200 text-slate-500'
                      : 'bg-slate-50 border-slate-200 hover:bg-blue-50 hover:border-blue-400 text-slate-900'
                  }`}
                >
                  <span className="w-8 h-8 rounded-lg bg-slate-900 text-white text-sm font-bold flex items-center justify-center shrink-0">
                    {choice.letter}
                  </span>
                  <span className="text-sm md:text-base font-medium">{choice.text}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
