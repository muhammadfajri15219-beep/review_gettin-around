import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, FileText, Hand, Headphones, Pause, Play, ShieldOff, Timer, Unlock, Volume2 } from 'lucide-react';
import {
  AUDIO_TRANSCRIPT_LINES,
  LISTENING_ACTIVITY_5,
  PENCIL_GRAB_QUESTIONS,
  VIDEO_REVIEW_QUESTIONS,
} from '../data/unitA7Data';
import {
  checkListeningFeeling,
  evaluatePencilGrab,
  type ClassroomMode,
  type PencilGrabAction,
  type TeamId,
} from '../game/curriculumLogic';
import { nativeVoice } from '../utils/nativeVoice';
import { soundFx } from '../utils/soundFx';

interface Stage5ListeningPencilGrabProps {
  mode: ClassroomMode;
  onAwardToTeam: (team: TeamId, points: number) => void;
  solvedIds: string[];
  onMarkSolved: (id: string) => void;
}

export function Stage5ListeningPencilGrab({
  mode,
  onAwardToTeam,
  solvedIds,
  onMarkSolved,
}: Stage5ListeningPencilGrabProps) {
  const mediaRef = useRef<HTMLVideoElement | null>(null);
  const [isPlayingMedia, setIsPlayingMedia] = useState(false);
  const [playsUsed, setPlaysUsed] = useState(0);
  const [unlimitedPlays, setUnlimitedPlays] = useState(false);
  const [pairTimerSec, setPairTimerSec] = useState(30);
  const [pairTimerRunning, setPairTimerRunning] = useState(false);

  const [feelingInput, setFeelingInput] = useState('');
  const [feelingSolved, setFeelingSolved] = useState(false);
  const [feelingFeedback, setFeelingFeedback] = useState<string | null>(null);

  const [pgIdx, setPgIdx] = useState(0);
  const [pencilState, setPencilState] = useState<'center' | 'team1' | 'team2' | 'missed'>('center');
  const [pgFeedback, setPgFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [revealedReviews, setRevealedReviews] = useState<string[]>([]);

  const currentQuestion = PENCIL_GRAB_QUESTIONS[pgIdx] ?? PENCIL_GRAB_QUESTIONS[0];

  useEffect(() => {
    if (!pairTimerRunning) return;
    if (pairTimerSec <= 0) {
      setPairTimerRunning(false);
      soundFx.playTick();
      return;
    }
    const id = window.setInterval(() => {
      setPairTimerSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [pairTimerRunning, pairTimerSec]);

  const handleToggleAudio = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (el.paused) {
      if (!unlimitedPlays && playsUsed >= 2 && el.currentTime < 1) {
        return;
      }
      if (el.currentTime < 1) {
        setPlaysUsed((c) => c + 1);
      }
      el.play().catch(() => {});
      setIsPlayingMedia(true);
    } else {
      el.pause();
      setIsPlayingMedia(false);
    }
  };

  const handleCheckFeeling = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkListeningFeeling(feelingInput)) {
      soundFx.playCorrect();
      if (!feelingSolved) {
        setFeelingSolved(true);
        onAwardToTeam('team1', 15);
      }
      setFeelingFeedback(`Correct! ${LISTENING_ACTIVITY_5.answerKey}`);
    } else {
      soundFx.playWrong();
      setFeelingFeedback('Listen closely to Adit at the beginning and end — how did they feel?');
    }
  };

  const triggerPencilGrab = (team: TeamId, action: PencilGrabAction) => {
    const res = evaluatePencilGrab(currentQuestion.id, action);
    if (action === 'grab') {
      soundFx.playGrab();
      setPencilState(res.correct ? team : 'missed');
    } else {
      if (res.correct) soundFx.playCorrect();
      else soundFx.playWrong();
      setPencilState('center');
    }

    if (res.correct) {
      soundFx.playCorrect();
      if (!solvedIds.includes(currentQuestion.id)) {
        onMarkSolved(currentQuestion.id);
        onAwardToTeam(team, res.pointsDelta);
      }
    } else {
      soundFx.playWrong();
      onAwardToTeam(team, res.pointsDelta);
    }

    setPgFeedback({
      ok: res.correct,
      msg: `${mode === 'teams' ? (team === 'team1' ? 'Team 1: ' : 'Team 2: ') : ''}${res.explanation}`,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ' || e.key.toLowerCase() === 'q') {
        e.preventDefault();
        triggerPencilGrab('team1', 'grab');
      } else if (e.key.toLowerCase() === 'p' && mode === 'teams') {
        triggerPencilGrab('team2', 'grab');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const playLimitReached = !unlimitedPlays && playsUsed >= 2 && !isPlayingMedia;

  return (
    <div className="space-y-6">
      {/* Pre-listening + Audio Player */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-blue-600 mb-1">
              Pre-Listening &amp; Listening Task · Audio Recording (Activity 5)
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Lesson Learned: Safety Rules in Crowded Places
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Pre-listening prompt: &ldquo;Think about places you might go with your family, like a train station or a park. What safety rules should you follow?&rdquo;
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 font-mono tabular-nums">
              Plays: {playsUsed}/{unlimitedPlays ? '∞' : '2'}
            </span>
            <button
              type="button"
              onClick={() => setUnlimitedPlays((u) => !u)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              {unlimitedPlays ? '2-Play Cap Off' : 'Teacher Unlock'}
            </button>
          </div>
        </div>

        {/* Real Media Player for Runner_C_A.7_Lesson_learned_3e974c1f.mp4 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center bg-slate-50 border border-slate-200 rounded-2xl p-4">
          <div className="lg:col-span-5">
            <video
              ref={mediaRef}
              src="/assets/aistudio/Runner_C_A.7_Lesson_learned_3e974c1f.mp4"
              controls
              preload="metadata"
              onPlay={() => setIsPlayingMedia(true)}
              onPause={() => setIsPlayingMedia(false)}
              onEnded={() => setIsPlayingMedia(false)}
              className="w-full rounded-xl bg-slate-900 aspect-video"
            />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={playLimitReached}
                onClick={handleToggleAudio}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                {isPlayingMedia ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isPlayingMedia
                  ? 'Pause Recording'
                  : playLimitReached
                    ? '2 Plays Used (Unlock to Replay)'
                    : 'Play Audio Recording'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPairTimerSec(30);
                  setPairTimerRunning((r) => !r);
                }}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold flex items-center gap-2 tabular-nums cursor-pointer"
              >
                <Timer className="w-4 h-4 text-amber-600" />
                30s Pair Talk: {pairTimerSec}s
              </button>

              <button
                type="button"
                onClick={() => setShowTranscript((s) => !s)}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                {showTranscript ? 'Hide Transcript' : 'Show Transcript'}
              </button>
            </div>

            {/* Activity 5 Question */}
            <form onSubmit={handleCheckFeeling} className="space-y-2">
              <label htmlFor="feeling-input" className="block text-sm font-bold text-slate-900">
                <Headphones className="w-4 h-4 inline mr-1.5 text-blue-600" />
                Activity 5: {LISTENING_ACTIVITY_5.question}
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="feeling-input"
                  type="text"
                  value={feelingInput}
                  onChange={(e) => setFeelingInput(e.target.value)}
                  placeholder="Type how they felt (e.g. They were glad and relieved)..."
                  className="flex-1 min-w-[220px] px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
                >
                  Check Answer
                </button>
              </div>
              {feelingFeedback && (
                <div
                  className={`text-sm font-medium p-3 rounded-xl ${
                    feelingSolved ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'
                  }`}
                >
                  {feelingFeedback}
                </div>
              )}
            </form>
          </div>
        </div>

        {showTranscript && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 max-h-60 overflow-y-auto">
            {AUDIO_TRANSCRIPT_LINES.map((line, i) => (
              <p key={i} className="text-sm text-slate-700">
                <span className="font-bold text-slate-900">{line.speaker}:</span> {line.text}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Activity 6: The Pencil Grab Arena */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-amber-600 mb-1">
              Post-Listening Game · Pencil Grab Arena (Activity 6)
            </div>
            <h3 className="text-xl font-bold text-slate-900">
              True = GRAB the Pencil! · False = HANDS OFF! ({solvedIds.length}/{PENCIL_GRAB_QUESTIONS.length})
            </h3>
            <p className="text-sm text-slate-600">
              Read the statement. If it is TRUE, grab the center pencil fastest! If it is FALSE, choose &ldquo;Don&apos;t Grab (False)&rdquo;.
            </p>
          </div>

          <div className="flex gap-1.5">
            {PENCIL_GRAB_QUESTIONS.map((q, idx) => {
              const solved = solvedIds.includes(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setPgIdx(idx);
                    setPencilState('center');
                    setPgFeedback(null);
                  }}
                  className={`w-9 h-9 rounded-lg font-bold text-sm border cursor-pointer ${
                    idx === pgIdx
                      ? 'bg-slate-900 text-white border-slate-900'
                      : solved
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {q.letter.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Statement Banner */}
        <div className="p-6 rounded-2xl bg-slate-900 text-white text-center space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Statement 6.{currentQuestion.letter}
          </div>
          <div className="text-2xl md:text-3xl font-extrabold">
            &ldquo;{currentQuestion.statement}&rdquo;
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => nativeVoice.speak(currentQuestion.statement).catch(() => {})}
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Read Statement Aloud
            </button>
          </div>
        </div>

        {/* Interactive Center Pencil Stage */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          {/* Team 1 Controls */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => triggerPencilGrab('team1', 'grab')}
              className="w-full py-4 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
            >
              <Hand className="w-5 h-5" />
              {mode === 'teams' ? 'Team 1: GRAB! [Q]' : 'TRUE · GRAB PENCIL [Space]'}
            </button>
            <button
              type="button"
              onClick={() => triggerPencilGrab('team1', 'hold')}
              className="w-full py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldOff className="w-4 h-4" />
              {mode === 'teams' ? "Team 1: Don't Grab (False)" : "FALSE · Don't Grab"}
            </button>
          </div>

          {/* Animated Center Pencil SVG */}
          <div className="flex flex-col items-center justify-center py-4 bg-amber-50/70 border border-amber-200 rounded-2xl overflow-hidden">
            <svg
              viewBox="0 0 200 72"
              className={`w-48 h-20 transition-transform duration-200 ${
                pencilState === 'team1'
                  ? '-translate-x-10 -rotate-12 scale-105'
                  : pencilState === 'team2'
                    ? 'translate-x-10 rotate-12 scale-105'
                    : pencilState === 'missed'
                      ? 'rotate-6 opacity-60'
                      : ''
              }`}
              aria-hidden="true"
            >
              <rect x="30" y="26" width="120" height="20" rx="2" fill="#F59E0B" stroke="#0F172A" strokeWidth="2.5" />
              <line x1="30" y1="33" x2="150" y2="33" stroke="#FCD34D" strokeWidth="3" />
              <polygon points="150,26 178,36 150,46" fill="#FDE68A" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
              <polygon points="168,32.5 178,36 168,39.5" fill="#0F172A" />
              <rect x="18" y="26" width="12" height="20" fill="#CBD5E1" stroke="#0F172A" strokeWidth="2.5" />
              <rect x="8" y="26" width="10" height="20" rx="3" fill="#FB7185" stroke="#0F172A" strokeWidth="2.5" />
            </svg>
            <div className="text-xs font-bold text-amber-900 mt-1">
              {pencilState === 'center'
                ? 'Pencil on Desk'
                : pencilState === 'missed'
                  ? 'Oops! Wrong Grab!'
                  : `${pencilState === 'team1' ? 'Team 1' : 'Team 2'} Grabbed It!`}
            </div>
          </div>

          {/* Team 2 Controls or Next Question */}
          {mode === 'teams' ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => triggerPencilGrab('team2', 'grab')}
                className="w-full py-4 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-base flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <Hand className="w-5 h-5" />
                Team 2: GRAB! [P]
              </button>
              <button
                type="button"
                onClick={() => triggerPencilGrab('team2', 'hold')}
                className="w-full py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldOff className="w-4 h-4" />
                Team 2: Don&apos;t Grab (False)
              </button>
            </div>
          ) : (
            <div className="flex flex-col justify-center items-center p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <div className="text-xs font-semibold text-slate-500">Quick Keyboard</div>
              <div className="text-sm font-bold text-slate-800">Press Space to Grab</div>
              <button
                type="button"
                onClick={() => {
                  setPgIdx((i) => (i + 1) % PENCIL_GRAB_QUESTIONS.length);
                  setPencilState('center');
                  setPgFeedback(null);
                }}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Next Statement →
              </button>
            </div>
          )}
        </div>

        {pgFeedback && (
          <div
            className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between gap-4 animate-pop-in ${
              pgFeedback.ok
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-rose-50 text-rose-900 border border-rose-200'
            }`}
          >
            <span>{pgFeedback.msg}</span>
            <button
              type="button"
              onClick={() => {
                setPgIdx((i) => (i + 1) % PENCIL_GRAB_QUESTIONS.length);
                setPencilState('center');
                setPgFeedback(null);
              }}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Next →
            </button>
          </div>
        )}

        {/* Quick Review Questions from Lesson Plan */}
        <div className="pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3">
          {VIDEO_REVIEW_QUESTIONS.map((rq) => {
            const open = revealedReviews.includes(rq.id);
            return (
              <div key={rq.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-sm font-bold text-slate-900">
                  Review {rq.letter}: {rq.question}
                </div>
                {open ? (
                  <div className="text-sm text-emerald-800 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {rq.answerKey}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRevealedReviews((prev) => [...prev, rq.id])}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    Reveal Answer Key
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
