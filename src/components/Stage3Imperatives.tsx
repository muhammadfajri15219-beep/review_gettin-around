import { useEffect, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Volume2, Wrench } from 'lucide-react';
import { IMPERATIVE_ITEMS } from '../data/unitA7Data';
import { checkImperativeRepair } from '../game/curriculumLogic';
import { nativeVoice } from '../utils/nativeVoice';
import { soundFx } from '../utils/soundFx';

interface Stage3ImperativesProps {
  onAward: (points: number) => void;
  solvedIds: string[];
  onMarkSolved: (id: string) => void;
}

export function Stage3Imperatives({ onAward, solvedIds, onMarkSolved }: Stage3ImperativesProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedTokenIdx, setSelectedTokenIdx] = useState<number | null>(null);
  const [raceRunning, setRaceRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const currentItem = IMPERATIVE_ITEMS[activeIdx] ?? IMPERATIVE_ITEMS[0];

  useEffect(() => {
    if (!raceRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [raceRunning]);

  useEffect(() => {
    if (solvedIds.length === IMPERATIVE_ITEMS.length && raceRunning) {
      setRaceRunning(false);
      soundFx.playVictory();
    }
  }, [solvedIds.length, raceRunning]);

  const handleTokenClick = (tokenIdx: number) => {
    if (!raceRunning && solvedIds.length === 0) {
      setRaceRunning(true);
    }
    setSelectedTokenIdx(tokenIdx);
    if (tokenIdx === currentItem.mistakeIndex) {
      soundFx.playGrab();
      setFeedback({
        ok: true,
        msg: `Spot on! "${currentItem.tokens[tokenIdx]}" is the mistake. Now choose how to fix it.`,
      });
    } else {
      soundFx.playWrong();
      setFeedback({
        ok: false,
        msg: `"${currentItem.tokens[tokenIdx]}" is okay. Look for an -ing verb, "Does", or extra "to".`,
      });
    }
  };

  const handlePickReplacement = (replacement: string) => {
    if (selectedTokenIdx === null) return;
    const result = checkImperativeRepair(currentItem.id, selectedTokenIdx, replacement);
    if (result.fullySolved) {
      soundFx.playCorrect();
      nativeVoice.speak(currentItem.correctedSentence).catch(() => {});
      if (!solvedIds.includes(currentItem.id)) {
        onMarkSolved(currentItem.id);
        onAward(15);
      }
      setFeedback({
        ok: true,
        msg: `Fixed! "${currentItem.correctedSentence}" — ${currentItem.grammarTip}`,
      });
      window.setTimeout(() => {
        const next = IMPERATIVE_ITEMS.find(
          (i) => i.id !== currentItem.id && !solvedIds.includes(i.id)
        );
        if (next) {
          setActiveIdx(IMPERATIVE_ITEMS.indexOf(next));
          setSelectedTokenIdx(null);
          setFeedback(null);
        }
      }, 1200);
    } else {
      soundFx.playWrong();
      setFeedback({
        ok: false,
        msg: `Not that fix! Remember: ${currentItem.grammarTip}`,
      });
    }
  };

  const tokenIsCorrect = selectedTokenIdx === currentItem.mistakeIndex;
  const isCurrentSolved = solvedIds.includes(currentItem.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-blue-600 mb-1">
            Grammar Drilling 1 · Imperative Fix-It Race (Activity 3)
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Find the Mistakes and Correct Them ({solvedIds.length}/{IMPERATIVE_ITEMS.length})
          </h2>
          <p className="text-sm text-slate-600">
            Step 1: Click the wrong word in the sentence. Step 2: Pick the correct imperative fix!
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 font-mono text-base font-bold text-slate-900 tabular-nums">
            {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:{String(elapsedSec % 60).padStart(2, '0')}
          </div>
          <button
            type="button"
            onClick={() => setRaceRunning((r) => !r)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            {raceRunning ? 'Pause Race' : 'Start Race'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRaceRunning(false);
              setElapsedSec(0);
              setSelectedTokenIdx(null);
              setFeedback(null);
            }}
            aria-label="Reset race timer"
            className="h-10 w-10 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sentence Selector Tabs a-e */}
      <div className="flex flex-wrap gap-2">
        {IMPERATIVE_ITEMS.map((item, idx) => {
          const solved = solvedIds.includes(item.id);
          const active = idx === activeIdx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveIdx(idx);
                setSelectedTokenIdx(null);
                setFeedback(null);
              }}
              className={`px-4 py-2.5 rounded-xl border text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : solved
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>Sentence {item.letter.toUpperCase()}</span>
              {solved && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
            </button>
          );
        })}
      </div>

      {/* Main Repair Workshop */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-slate-500">
            Workbook 3.{currentItem.letter}
          </span>
          {isCurrentSolved && (
            <span className="text-sm font-bold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Corrected
            </span>
          )}
        </div>

        {isCurrentSolved ? (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Corrected Imperative Sentence
              </div>
              <button
                type="button"
                onClick={() => nativeVoice.speak(currentItem.correctedSentence).catch(() => {})}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-300 text-xs font-bold text-emerald-900 flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Listen
              </button>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">
              {currentItem.correctedSentence}
            </div>
            <div className="text-sm text-emerald-900">{currentItem.grammarTip}</div>
          </div>
        ) : (
          <>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                1. Click the mistake word in this sentence:
              </div>
              <div className="flex flex-wrap gap-2.5">
                {currentItem.tokens.map((tok, tIdx) => {
                  const isPicked = selectedTokenIdx === tIdx;
                  const isRightSpot = isPicked && tIdx === currentItem.mistakeIndex;
                  const isWrongSpot = isPicked && tIdx !== currentItem.mistakeIndex;
                  return (
                    <button
                      key={`${currentItem.id}-${tIdx}`}
                      type="button"
                      onClick={() => handleTokenClick(tIdx)}
                      className={`px-4 py-3 rounded-xl border-2 text-lg md:text-xl font-bold transition-all cursor-pointer ${
                        isRightSpot
                          ? 'bg-amber-100 border-amber-500 text-amber-950 scale-105'
                          : isWrongSpot
                            ? 'bg-rose-50 border-rose-400 text-rose-900'
                            : 'bg-slate-50 border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-slate-900'
                      }`}
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>
            </div>

            {tokenIsCorrect && (
              <div className="pt-2 space-y-3 animate-pop-in">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-blue-600" />
                  2. Choose the correct repair:
                </div>
                <div className="flex flex-wrap gap-3">
                  {currentItem.replacementOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handlePickReplacement(opt)}
                      className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-base font-bold transition-transform active:scale-95 cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {feedback && (
          <div
            className={`p-4 rounded-xl text-sm font-medium animate-pop-in ${
              feedback.ok
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-amber-50 text-amber-900 border border-amber-200'
            }`}
          >
            {feedback.msg}
          </div>
        )}
      </div>

      {/* Quick Answer Reference List */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {IMPERATIVE_ITEMS.map((item) => {
          const solved = solvedIds.includes(item.id);
          return (
            <div
              key={item.id}
              className={`p-3.5 rounded-xl border text-xs ${
                solved ? 'bg-emerald-50/70 border-emerald-200 text-slate-900' : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              <div className="font-bold mb-1">3.{item.letter}</div>
              <div>{solved ? item.correctedSentence : item.incorrectSentence}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
