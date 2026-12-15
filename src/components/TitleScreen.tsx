import { useEffect } from 'react';
import { ShieldAlert, ShieldCheck, User, Users, Volume2, VolumeX } from 'lucide-react';
import type { ClassroomMode } from '../game/curriculumLogic';
import { nativeVoice } from '../utils/nativeVoice';
import { Title3DScene } from './Title3DScene';

interface TitleScreenProps {
  mode: ClassroomMode;
  onModeChange: (mode: ClassroomMode) => void;
  onStartQuest: (initialStage?: number) => void;
  muted: boolean;
  onToggleMute: () => void;
}

const CLASS_RULES_MUST = [
  'We must speak English and listen carefully.',
  'We must raise hands and take turns politely.',
  'We must cheer for our team and play fairly.',
];

const CLASS_RULES_MUSTNT = [
  "We mustn't shout or press the buzzer early.",
  "We mustn't interrupt when a friend is speaking.",
  "We mustn't run around or leave litter in class.",
];

export function TitleScreen({
  mode,
  onModeChange,
  onStartQuest,
  muted,
  onToggleMute,
}: TitleScreenProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (document.activeElement instanceof HTMLButtonElement) return;
        e.preventDefault();
        onStartQuest(0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onStartQuest]);

  const handleSpeakRules = () => {
    const speech = [
      'Classroom Rules for Unit A7.',
      ...CLASS_RULES_MUST,
      ...CLASS_RULES_MUSTNT,
    ].join(' ');
    nativeVoice.speak(speech).catch(() => {});
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between p-6 sm:p-8 md:px-14 md:py-10">
      <Title3DScene />

      {/* Readability gradient scrim on left side only (no backdrop-filter over WebGL) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-gradient-to-r from-[#F4F7FB]/95 via-[#F4F7FB]/80 to-transparent"
      />

      {/* Top utility corner: Mute toggle only */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="text-sm font-semibold text-slate-700 tracking-tight">
          English Academy · Runner C · Lesson A7
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound & voice' : 'Mute sound & voice'}
          className="h-11 w-11 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Left-third negative space composition with title lockup, classroom rules, mode & CTAs */}
      <main className="relative z-10 max-w-xl my-auto py-4">
        <svg
          viewBox="0 0 540 152"
          className="w-full max-w-[460px] h-auto mb-3"
          role="img"
          aria-label="Unit A7: Getting Around"
        >
          {/* Ribbon Bookmark Crest */}
          <path d="M4 10 H88 V66 L46 54 L4 66 Z" fill="#F59E0B" stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
          <text
            x="46"
            y="30"
            textAnchor="middle"
            fill="#0F172A"
            fontSize="13"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            UNIT
          </text>
          <text
            x="46"
            y="50"
            textAnchor="middle"
            fill="#0F172A"
            fontSize="22"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            A7
          </text>

          {/* Compass Marker */}
          <circle cx="122" cy="36" r="22" fill="#2563EB" stroke="#0F172A" strokeWidth="3" />
          <polygon points="122,20 128,36 122,52 116,36" fill="#FFFFFF" />
          <polygon points="122,20 128,36 122,36" fill="#F59E0B" />

          {/* Title Lockup */}
          <text
            x="4"
            y="116"
            fill="#0F172A"
            fontSize="54"
            fontWeight="800"
            letterSpacing="-1.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Getting Around
          </text>
          <rect x="4" y="132" width="210" height="7" rx="3.5" fill="#2563EB" />
          <rect x="224" y="132" width="64" height="7" rx="3.5" fill="#F59E0B" />
        </svg>

        <p className="text-sm md:text-base text-slate-800 leading-relaxed mb-4 max-w-md font-medium">
          3D interactive transport lab, native English speaker audio, classroom buzzer showdown, Pencil Grab game, and 3D Town Dash.
        </p>

        {/* Classroom Rules Card (Must & Mustn't) */}
        <section
          aria-label="Classroom Rules"
          className="mb-5 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm max-w-xl"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">
                Classroom Rules (Aturan Kelas)
              </h2>
              <p className="text-xs text-slate-500">
                Ikuti aturan Must &amp; Mustn&apos;t sebelum mulai bermain di kelas
              </p>
            </div>
            <button
              type="button"
              onClick={handleSpeakRules}
              className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-blue-800 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Listen Rules
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                We Must (Wajib)
              </div>
              <ul className="space-y-1 text-xs text-slate-800 font-medium">
                {CLASS_RULES_MUST.map((rule) => (
                  <li key={rule} className="leading-snug">
                    • {rule}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-800">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                We Mustn&apos;t (Dilarang)
              </div>
              <ul className="space-y-1 text-xs text-slate-800 font-medium">
                {CLASS_RULES_MUSTNT.map((rule) => (
                  <li key={rule} className="leading-snug">
                    • {rule}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Classroom Mode Toggle */}
        <div className="mb-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Classroom Mode
          </div>
          <div className="inline-flex flex-wrap p-1 bg-white border border-slate-200 rounded-xl shadow-sm gap-1">
            <button
              type="button"
              onClick={() => onModeChange('teams')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'teams'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Users className="w-4 h-4" />
              2-Team Classroom Battle
            </button>
            <button
              type="button"
              onClick={() => onModeChange('solo')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'solo'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <User className="w-4 h-4" />
              Solo Explorer
            </button>
          </div>
        </div>

        {/* Primary & Secondary CTAs (<= 3 actions total) */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={() => onStartQuest(0)}
            className="px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base shadow-sm transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start 3D Lesson Quest
          </button>
          <button
            type="button"
            onClick={() => onStartQuest(5)}
            className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-semibold text-base shadow-sm transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Play 3D Town Dash
          </button>
        </div>
      </main>

      {/* Single flat borderless control-hint line */}
      <footer className="relative z-10 text-xs md:text-sm text-slate-600 font-medium">
        Enter/Space Start · 1–7 Switch Stages · A/L Buzz · Space Grab Pencil · WASD/Arrows Drive 3D · Esc Pause
      </footer>
    </div>
  );
}
