import { useEffect, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Sparkles, Timer, Volume2 } from 'lucide-react';
import { TRANSPORT_ITEMS, type TransportCategory } from '../data/unitA7Data';
import { checkTransportLabel } from '../game/curriculumLogic';
import { nativeVoice } from '../utils/nativeVoice';
import { soundFx } from '../utils/soundFx';
import { TransportIllustration } from './TransportArt';
import { Vehicle3DPreview } from './Vehicle3DPreview';

interface Stage1TransportProps {
  onAward: (points: number) => void;
  solvedIds: string[];
  onMarkSolved: (id: string) => void;
}

export function Stage1Transport({ onAward, solvedIds, onMarkSolved }: Stage1TransportProps) {
  const [warmerRunning, setWarmerRunning] = useState(false);
  const [warmerSeconds, setWarmerSeconds] = useState(120);
  const [warmerWords, setWarmerWords] = useState<string[]>([]);
  const [wordDraft, setWordDraft] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(TRANSPORT_ITEMS[0].id);
  const [guessInput, setGuessInput] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | TransportCategory>('all');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [practiceMode, setPracticeMode] = useState<'choices' | 'typing'>('choices');

  useEffect(() => {
    if (!warmerRunning) return;
    if (warmerSeconds <= 0) {
      setWarmerRunning(false);
      soundFx.playVictory();
      return;
    }
    const id = window.setInterval(() => {
      setWarmerSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [warmerRunning, warmerSeconds]);

  const selectedItem = TRANSPORT_ITEMS.find((t) => t.id === selectedId) ?? TRANSPORT_ITEMS[0];
  const filteredItems =
    filterCat === 'all' ? TRANSPORT_ITEMS : TRANSPORT_ITEMS.filter((t) => t.category === filterCat);

  const handleAddBrainstorm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = wordDraft.trim();
    if (!cleaned) return;
    setWarmerWords((prev) => [cleaned, ...prev]);
    setWordDraft('');
    soundFx.playGrab();
    onAward(5);
  };

  const handlePickOption = (label: string) => {
    if (!selectedItem) return;
    const isCorrect = checkTransportLabel(selectedItem.id, label);
    if (isCorrect) {
      soundFx.playCorrect();
      nativeVoice.speak(`${selectedItem.label}. ${selectedItem.exampleSentence}`).catch(() => {});
      if (!solvedIds.includes(selectedItem.id)) {
        onMarkSolved(selectedItem.id);
        onAward(10);
      }
      setFeedback({ ok: true, msg: `Correct! "${selectedItem.label}" — ${selectedItem.exampleSentence}` });
      setGuessInput('');
      // Auto-advance to next unsolved
      const nextUnsolved = TRANSPORT_ITEMS.find(
        (t) => t.id !== selectedItem.id && !solvedIds.includes(t.id)
      );
      if (nextUnsolved) {
        window.setTimeout(() => {
          setSelectedId(nextUnsolved.id);
          setFeedback(null);
        }, 900);
      }
    } else {
      soundFx.playWrong();
      setFeedback({ ok: false, msg: `Not quite! Clue: ${selectedItem.clue}` });
    }
  };

  const handleTypingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handlePickOption(guessInput);
  };

  // Generate 4 deterministic options for selected card
  const getOptionsForItem = (targetId: string) => {
    const idx = TRANSPORT_ITEMS.findIndex((t) => t.id === targetId);
    const distractors = [
      TRANSPORT_ITEMS[(idx + 3) % TRANSPORT_ITEMS.length],
      TRANSPORT_ITEMS[(idx + 5) % TRANSPORT_ITEMS.length],
      TRANSPORT_ITEMS[(idx + 8) % TRANSPORT_ITEMS.length],
    ];
    const pool = [TRANSPORT_ITEMS[idx], ...distractors];
    // Deterministic shuffle based on index
    return pool.sort((a, b) => ((a.id.charCodeAt(0) + idx) % 7) - ((b.id.charCodeAt(0) + idx) % 7));
  };

  const mins = String(Math.floor(warmerSeconds / 60)).padStart(2, '0');
  const secs = String(warmerSeconds % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      {/* Warmer 2-Minute Brainstorm Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-blue-600 mb-1">
            Warmer (Lesson Plan · 2-Minute Brainstorm)
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            What do you remember from Unit A: Getting Around?
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Students shout out transportation, directions, or must/mustn&apos;t words before opening the book.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-slate-100 font-mono text-lg font-bold text-slate-900 tabular-nums flex items-center gap-2">
            <Timer className="w-4 h-4 text-blue-600" />
            {mins}:{secs}
          </div>
          <button
            type="button"
            onClick={() => setWarmerRunning((r) => !r)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4" />
            {warmerRunning ? 'Pause Timer' : 'Start 2:00'}
          </button>
          <button
            type="button"
            onClick={() => {
              setWarmerRunning(false);
              setWarmerSeconds(120);
            }}
            aria-label="Reset warmer timer"
            className="h-10 w-10 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Brainstorm Word Wall */}
      <form onSubmit={handleAddBrainstorm} className="flex flex-wrap items-center gap-3">
        <label htmlFor="warmer-word" className="sr-only">
          Add remembered vocabulary or grammar word
        </label>
        <input
          id="warmer-word"
          type="text"
          value={wordDraft}
          onChange={(e) => setWordDraft(e.target.value)}
          placeholder="Type a word students remembered (e.g. subway, turn left, must)..."
          className="flex-1 min-w-[240px] px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
        >
          Add to Board (+5 ★)
        </button>
        {warmerWords.length > 0 && (
          <div className="w-full flex flex-wrap gap-2 pt-1 text-sm text-slate-700">
            {warmerWords.map((w, idx) => (
              <span key={`${w}-${idx}`} className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-medium">
                {w}
              </span>
            ))}
          </div>
        )}
      </form>

      {/* Workbook Activity 1 Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Activity 1: Label the Pictures ({solvedIds.length}/{TRANSPORT_ITEMS.length} Solved)
          </h3>
          <p className="text-sm text-slate-600">
            Select any picture card below and label the mode of transportation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 bg-white border border-slate-200 rounded-xl gap-1">
            {(['all', 'land', 'water', 'air'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap cursor-pointer ${
                  filterCat === cat ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex p-1 bg-white border border-slate-200 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setPracticeMode('choices')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                practiceMode === 'choices' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Quick Choices
            </button>
            <button
              type="button"
              onClick={() => setPracticeMode('typing')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                practiceMode === 'typing' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Spelling Mode
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Active Labeling Challenge + 12-Picture Workbook Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Active Challenge Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-blue-700">
              Picture {selectedItem.letter.toUpperCase()} · {selectedItem.category.toUpperCase()}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const text = solvedIds.includes(selectedItem.id)
                    ? `${selectedItem.label}. ${selectedItem.exampleSentence}`
                    : selectedItem.clue;
                  nativeVoice.speak(text).catch(() => {});
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-blue-800 flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {solvedIds.includes(selectedItem.id) ? 'Pronounce Word' : 'Hear Clue'}
              </button>
              {solvedIds.includes(selectedItem.id) && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Labeled
                </span>
              )}
            </div>
          </div>

          <Vehicle3DPreview vehicleId={selectedItem.id} className="w-full h-56 rounded-xl border border-slate-200" />

          <p className="text-sm text-slate-600">{selectedItem.clue}</p>

          {practiceMode === 'choices' ? (
            <div className="grid grid-cols-2 gap-2.5">
              {getOptionsForItem(selectedItem.id).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickOption(opt.label)}
                  className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-400 text-sm font-bold text-slate-900 transition-colors cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : (
            <form onSubmit={handleTypingSubmit} className="flex gap-2">
              <label htmlFor="transport-spelling" className="sr-only">
                Type transportation name
              </label>
              <input
                id="transport-spelling"
                type="text"
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                placeholder="Type the vehicle name..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer"
              >
                Check
              </button>
            </form>
          )}

          {feedback && (
            <div
              className={`p-3.5 rounded-xl text-sm font-medium flex items-start gap-2 animate-pop-in ${
                feedback.ok
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-amber-50 text-amber-900 border border-amber-200'
              }`}
            >
              <Sparkles className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{feedback.msg}</span>
            </div>
          )}
        </div>

        {/* 12 Workbook Cards Grid */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {filteredItems.map((item) => {
            const isSolved = solvedIds.includes(item.id);
            const isSelected = item.id === selectedItem.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  setFeedback(null);
                }}
                className={`text-left p-2.5 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white border-blue-600 ring-2 ring-blue-100'
                    : isSolved
                      ? 'bg-emerald-50/60 border-emerald-200 hover:border-emerald-400'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                    {item.letter}
                  </span>
                  {isSolved && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                </div>
                <TransportIllustration id={item.id} className="w-full h-20 rounded-lg" />
                <div className="mt-2 px-1 py-1 rounded-md bg-slate-100 text-center text-xs font-bold text-slate-900 truncate">
                  {isSolved ? item.label : '________'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
