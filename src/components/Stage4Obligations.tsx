import { useState } from 'react';
import { CheckCircle2, Plus, ShieldAlert, ShieldCheck, Trash2, Volume2 } from 'lucide-react';
import { OBLIGATION_PRESETS } from '../data/unitA7Data';
import { validateObligationSentence } from '../game/curriculumLogic';
import { nativeVoice } from '../utils/nativeVoice';
import { soundFx } from '../utils/soundFx';

interface ObligationEntry {
  id: string;
  text: string;
}

interface Stage4ObligationsProps {
  onAward: (points: number) => void;
}

export function Stage4Obligations({ onAward }: Stage4ObligationsProps) {
  const [mustList, setMustList] = useState<ObligationEntry[]>([]);
  const [mustntList, setMustntList] = useState<ObligationEntry[]>([]);
  const [modalChoice, setModalChoice] = useState<'must' | "mustn't">('must');
  const [predicateDraft, setPredicateDraft] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateObligationSentence(modalChoice, predicateDraft);
    if (!check.valid) {
      soundFx.playWrong();
      setFeedback({ ok: false, msg: check.reason });
      return;
    }

    const full = `We ${modalChoice} ${predicateDraft.trim().replace(/\.$/, '')}.`;
    const entry: ObligationEntry = { id: `${Date.now()}`, text: full };
    if (modalChoice === 'must') {
      setMustList((prev) => [...prev, entry]);
    } else {
      setMustntList((prev) => [...prev, entry]);
    }
    setPredicateDraft('');
    soundFx.playCorrect();
    nativeVoice.speak(full).catch(() => {});
    onAward(10);
    setFeedback({ ok: true, msg: check.reason });
  };

  const handleAddPreset = (preset: (typeof OBLIGATION_PRESETS)[number]) => {
    const targetList = preset.type === 'must' ? mustList : mustntList;
    if (targetList.some((x) => x.text === preset.fullSentence)) return;
    const entry: ObligationEntry = { id: preset.id, text: preset.fullSentence };
    if (preset.type === 'must') {
      setMustList((prev) => [...prev, entry]);
    } else {
      setMustntList((prev) => [...prev, entry]);
    }
    soundFx.playGrab();
    nativeVoice.speak(preset.fullSentence).catch(() => {});
    onAward(5);
    setFeedback({ ok: true, msg: `Added obligation: "${preset.fullSentence}"` });
  };

  const removeEntry = (type: 'must' | "mustn't", id: string) => {
    if (type === 'must') {
      setMustList((prev) => prev.filter((item) => item.id !== id));
    } else {
      setMustntList((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const goalMet = mustList.length >= 4 && mustntList.length >= 4;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-blue-600 mb-1">
            Grammar Drilling 2 · Pair Obligation Builder (Activity 4)
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Write Students&apos; Obligations Using Must &amp; Mustn&apos;t
          </h2>
          <p className="text-sm text-slate-600">
            Lesson Plan target: Build at least 4 &ldquo;Must&rdquo; and 4 &ldquo;Mustn&apos;t&rdquo; rules using base verbs (V1).
          </p>
        </div>

        <div className="text-sm font-bold tabular-nums px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-900">
          Must: {mustList.length}/4 · Mustn&apos;t: {mustntList.length}/4
        </div>
      </div>

      {/* Sentence Forge Form */}
      <form
        onSubmit={handleAddCustom}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex p-1 bg-slate-100 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setModalChoice('must')}
              className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer ${
                modalChoice === 'must' ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-white'
              }`}
            >
              We must
            </button>
            <button
              type="button"
              onClick={() => setModalChoice("mustn't")}
              className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer ${
                modalChoice === "mustn't" ? 'bg-rose-600 text-white' : 'text-slate-700 hover:bg-white'
              }`}
            >
              We mustn&apos;t
            </button>
          </div>

          <label htmlFor="obligation-input" className="sr-only">
            Complete the obligation with a base verb phrase
          </label>
          <input
            id="obligation-input"
            type="text"
            value={predicateDraft}
            onChange={(e) => setPredicateDraft(e.target.value)}
            placeholder={
              modalChoice === 'must'
                ? 'e.g. wear a seatbelt in a car / listen to the teacher'
                : 'e.g. talk to strangers / run in the hallway'
            }
            className="flex-1 min-w-[240px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Rule (+10 ★)
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-sm font-medium ${
              feedback.ok
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-amber-50 text-amber-900 border border-amber-200'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* Quick Idea Tiles */}
        <div className="pt-1">
          <div className="text-xs font-semibold text-slate-500 mb-2">
            Quick Idea Deck (Click to add to the table):
          </div>
          <div className="flex flex-wrap gap-2">
            {OBLIGATION_PRESETS.map((preset) => {
              const alreadyAdded =
                (preset.type === 'must' ? mustList : mustntList).some(
                  (x) => x.text === preset.fullSentence
                );
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() => handleAddPreset(preset)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                    preset.type === 'must'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                      : 'bg-rose-50 border-rose-200 text-rose-900 hover:bg-rose-100'
                  }`}
                >
                  + We {preset.type} {preset.phrase}
                </button>
              );
            })}
          </div>
        </div>
      </form>

      {/* Two-Column Workbook Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Must Column */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="bg-emerald-600 text-white px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-base">
              <ShieldCheck className="w-5 h-5" />
              Must (Obligations)
            </div>
            <span className="text-xs font-mono tabular-nums">{mustList.length} / 4+</span>
          </div>
          <div className="p-4 space-y-2.5 min-h-[210px]">
            {[0, 1, 2, 3].map((slotIdx) => {
              const entry = mustList[slotIdx];
              return (
                <div
                  key={`must-slot-${slotIdx}`}
                  className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 min-h-[48px]"
                >
                  <span className="text-sm font-medium text-slate-900">
                    <span className="font-bold text-slate-500 mr-2">{slotIdx + 1}.</span>
                    {entry ? entry.text : 'We must ________________________'}
                  </span>
                  {entry && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => nativeVoice.speak(entry.text).catch(() => {})}
                        aria-label={`Listen to ${entry.text}`}
                        className="text-slate-500 hover:text-blue-600 p-1 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeEntry('must', entry.id)}
                        aria-label={`Remove ${entry.text}`}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {mustList.slice(4).map((entry, extraIdx) => (
              <div
                key={entry.id}
                className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
              >
                <span className="text-sm font-medium text-slate-900">
                  <span className="font-bold text-slate-500 mr-2">{extraIdx + 5}.</span>
                  {entry.text}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => nativeVoice.speak(entry.text).catch(() => {})}
                    aria-label={`Listen to ${entry.text}`}
                    className="text-slate-500 hover:text-blue-600 p-1 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEntry('must', entry.id)}
                    aria-label={`Remove ${entry.text}`}
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mustn't Column */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="bg-rose-600 text-white px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-base">
              <ShieldAlert className="w-5 h-5" />
              Mustn&apos;t (Prohibitions)
            </div>
            <span className="text-xs font-mono tabular-nums">{mustntList.length} / 4+</span>
          </div>
          <div className="p-4 space-y-2.5 min-h-[210px]">
            {[0, 1, 2, 3].map((slotIdx) => {
              const entry = mustntList[slotIdx];
              return (
                <div
                  key={`mustnt-slot-${slotIdx}`}
                  className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 min-h-[48px]"
                >
                  <span className="text-sm font-medium text-slate-900">
                    <span className="font-bold text-slate-500 mr-2">{slotIdx + 1}.</span>
                    {entry ? entry.text : "We mustn't ________________________"}
                  </span>
                  {entry && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => nativeVoice.speak(entry.text).catch(() => {})}
                        aria-label={`Listen to ${entry.text}`}
                        className="text-slate-500 hover:text-blue-600 p-1 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeEntry("mustn't", entry.id)}
                        aria-label={`Remove ${entry.text}`}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {mustntList.slice(4).map((entry, extraIdx) => (
              <div
                key={entry.id}
                className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
              >
                <span className="text-sm font-medium text-slate-900">
                  <span className="font-bold text-slate-500 mr-2">{extraIdx + 5}.</span>
                  {entry.text}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => nativeVoice.speak(entry.text).catch(() => {})}
                    aria-label={`Listen to ${entry.text}`}
                    className="text-slate-500 hover:text-blue-600 p-1 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEntry("mustn't", entry.id)}
                    aria-label={`Remove ${entry.text}`}
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {goalMet && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 font-semibold text-sm flex items-center gap-2 animate-pop-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          Awesome! Both Must and Mustn&apos;t columns have at least 4 student obligations ready to share with the class.
        </div>
      )}
    </div>
  );
}
