import React from 'react';

export function TransportIllustration({ id, className = 'w-full h-24' }: { id: string; className?: string }) {
  switch (id) {
    case 'car':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#EFF6FF" />
          <rect y="70" width="160" height="26" fill="#CBD5E1" />
          <line x1="8" y1="83" x2="152" y2="83" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="14 10" />
          <path d="M24 56 L36 34 C40 28 48 26 62 26 L98 26 C112 26 118 32 126 42 L138 46 C142 48 144 52 144 58 L144 64 L20 64 L20 58 C20 57 22 56 24 56 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M44 42 L52 31 L82 31 L82 42 Z" fill="#BFDBFE" stroke="#0F172A" strokeWidth="2" />
          <path d="M88 31 L104 31 L115 42 L88 42 Z" fill="#BFDBFE" stroke="#0F172A" strokeWidth="2" />
          <line x1="22" y1="53" x2="142" y2="53" stroke="#DC2626" strokeWidth="3" />
          <circle cx="44" cy="65" r="11" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="44" cy="65" r="5" fill="#E2E8F0" />
          <circle cx="118" cy="65" r="11" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="118" cy="65" r="5" fill="#E2E8F0" />
          <rect x="136" y="49" width="7" height="5" rx="1.5" fill="#F59E0B" />
        </svg>
      );
    case 'motorbike':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#ECFEFF" />
          <rect y="72" width="160" height="24" fill="#CBD5E1" />
          <circle cx="42" cy="64" r="14" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
          <circle cx="42" cy="64" r="6" fill="#94A3B8" />
          <circle cx="118" cy="64" r="14" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
          <circle cx="118" cy="64" r="6" fill="#94A3B8" />
          <path d="M42 64 L66 44 L94 44 L106 32 L118 64" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M50 42 C60 36 86 38 96 48 L112 52 L106 60 L54 58 Z" fill="#0284C7" stroke="#0F172A" strokeWidth="2.5" />
          <path d="M54 38 L78 38 C82 38 84 42 82 44 L54 44 Z" fill="#78350F" stroke="#0F172A" strokeWidth="2" />
          <circle cx="113" cy="36" r="8" fill="#FBBF24" stroke="#0F172A" strokeWidth="2.5" />
          <path d="M100 24 L112 24" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'bicycle':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#F0FDF4" />
          <rect y="74" width="160" height="22" fill="#CBD5E1" />
          <circle cx="42" cy="60" r="16" fill="none" stroke="#0F172A" strokeWidth="3.5" />
          <circle cx="42" cy="60" r="3" fill="#0F172A" />
          <circle cx="118" cy="60" r="16" fill="none" stroke="#0F172A" strokeWidth="3.5" />
          <circle cx="118" cy="60" r="3" fill="#0F172A" />
          <path d="M42 60 L68 60 L96 36 L62 36 Z" fill="none" stroke="#059669" strokeWidth="3.5" strokeLinejoin="round" />
          <line x1="68" y1="60" x2="60" y2="28" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <line x1="53" y1="28" x2="67" y2="28" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
          <line x1="118" y1="60" x2="96" y2="28" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <path d="M96 28 L106 28 C110 28 110 33 106 33" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="68" cy="60" r="5" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );
    case 'bus':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#FEF2F2" />
          <rect y="72" width="160" height="24" fill="#CBD5E1" />
          <rect x="18" y="20" width="124" height="48" rx="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
          <rect x="18" y="48" width="124" height="16" fill="#DC2626" />
          <rect x="26" y="26" width="22" height="18" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <rect x="53" y="26" width="22" height="18" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <rect x="80" y="26" width="22" height="18" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <rect x="107" y="26" width="27" height="18" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <circle cx="44" cy="68" r="10" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="44" cy="68" r="4" fill="#E2E8F0" />
          <circle cx="116" cy="68" r="10" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="116" cy="68" r="4" fill="#E2E8F0" />
        </svg>
      );
    case 'train':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#FFFBEB" />
          <line x1="0" y1="74" x2="160" y2="74" stroke="#475569" strokeWidth="4" />
          <line x1="0" y1="80" x2="160" y2="80" stroke="#94A3B8" strokeWidth="2" strokeDasharray="8 6" />
          <path d="M16 24 L126 24 C138 24 144 38 144 52 L144 68 L16 68 Z" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="16" y="54" width="128" height="10" fill="#DC2626" />
          <rect x="16" y="24" width="120" height="8" fill="#F59E0B" />
          <rect x="26" y="36" width="18" height="14" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <rect x="50" y="36" width="18" height="14" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <rect x="74" y="36" width="18" height="14" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <path d="M104 36 L128 36 L136 50 L104 50 Z" fill="#93C5FD" stroke="#0F172A" strokeWidth="2" />
          <circle cx="38" cy="70" r="6" fill="#1E293B" />
          <circle cx="64" cy="70" r="6" fill="#1E293B" />
          <circle cx="102" cy="70" r="6" fill="#1E293B" />
          <circle cx="126" cy="70" r="6" fill="#1E293B" />
        </svg>
      );
    case 'subway':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#1E293B" />
          <path d="M14 96 C14 34 38 14 80 14 C122 14 146 34 146 96" fill="#334155" stroke="#475569" strokeWidth="3" />
          <rect x="0" y="72" width="160" height="24" fill="#475569" />
          <rect x="0" y="72" width="160" height="4" fill="#FACC15" />
          <rect x="38" y="26" width="84" height="48" rx="12" fill="#E2E8F0" stroke="#0F172A" strokeWidth="2.5" />
          <rect x="48" y="34" width="28" height="20" rx="3" fill="#0EA5E9" stroke="#0F172A" strokeWidth="2" />
          <rect x="84" y="34" width="28" height="20" rx="3" fill="#0EA5E9" stroke="#0F172A" strokeWidth="2" />
          <circle cx="52" cy="64" r="4" fill="#FDE047" />
          <circle cx="108" cy="64" r="4" fill="#FDE047" />
          <rect x="66" y="28" width="28" height="5" rx="2" fill="#2563EB" />
        </svg>
      );
    case 'tuk-tuk':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#EEF2FF" />
          <rect y="72" width="160" height="24" fill="#CBD5E1" />
          <path d="M30 64 L30 28 C30 22 36 18 44 18 L100 18 C110 18 118 28 122 44 L132 52 L132 64 Z" fill="#DC2626" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M36 22 L100 22 L110 38 L36 38 Z" fill="#1D4ED8" stroke="#0F172A" strokeWidth="2" />
          <rect x="42" y="38" width="28" height="18" rx="2" fill="#FDE047" stroke="#0F172A" strokeWidth="2" />
          <path d="M98 30 L114 30 L120 44 L98 44 Z" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <circle cx="46" cy="66" r="10" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="46" cy="66" r="4" fill="#E2E8F0" />
          <circle cx="116" cy="66" r="10" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="116" cy="66" r="4" fill="#E2E8F0" />
          <circle cx="131" cy="52" r="4" fill="#FBBF24" stroke="#0F172A" strokeWidth="1.5" />
        </svg>
      );
    case 'minibus':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#F8FAFC" />
          <rect y="72" width="160" height="24" fill="#CBD5E1" />
          <path d="M24 30 C24 24 30 20 38 20 L114 20 C124 20 132 28 136 42 L138 64 L24 64 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="32" y="28" width="22" height="16" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <rect x="59" y="28" width="22" height="16" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <rect x="86" y="28" width="22" height="16" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <path d="M113 28 L126 28 L131 44 L113 44 Z" fill="#93C5FD" stroke="#0F172A" strokeWidth="2" />
          <line x1="26" y1="53" x2="136" y2="53" stroke="#2563EB" strokeWidth="3" />
          <circle cx="48" cy="66" r="10" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="48" cy="66" r="4" fill="#E2E8F0" />
          <circle cx="114" cy="66" r="10" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="114" cy="66" r="4" fill="#E2E8F0" />
        </svg>
      );
    case 'walk':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#F1F5F9" />
          <rect y="64" width="160" height="32" fill="#475569" />
          <rect x="14" y="70" width="22" height="18" fill="#F8FAFC" />
          <rect x="50" y="70" width="22" height="18" fill="#F8FAFC" />
          <rect x="86" y="70" width="22" height="18" fill="#F8FAFC" />
          <rect x="122" y="70" width="22" height="18" fill="#F8FAFC" />
          <circle cx="78" cy="22" r="8" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" />
          <path d="M78 30 L74 52 L60 72" fill="none" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M74 52 L92 70" fill="none" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M76 36 L60 48" fill="none" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
          <path d="M76 36 L94 44" fill="none" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="58" cy="74" rx="8" ry="4" fill="#1E293B" />
          <ellipse cx="94" cy="72" rx="8" ry="4" fill="#1E293B" />
        </svg>
      );
    case 'boat':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#E0F2FE" />
          <path d="M0 68 Q20 62 40 68 T80 68 T120 68 T160 68 L160 96 L0 96 Z" fill="#0284C7" />
          <path d="M22 54 L138 54 L122 72 L34 72 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="34" y="60" width="90" height="6" fill="#DC2626" />
          <rect x="46" y="34" width="66" height="20" rx="3" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.5" />
          <rect x="54" y="39" width="12" height="9" rx="1" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="72" y="39" width="12" height="9" rx="1" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="90" y="39" width="14" height="9" rx="1" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="70" y="22" width="16" height="12" rx="2" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );
    case 'aeroplane':
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#DBEAFE" />
          <circle cx="30" cy="24" r="10" fill="#FFFFFF" opacity="0.8" />
          <circle cx="42" cy="24" r="13" fill="#FFFFFF" opacity="0.8" />
          <circle cx="128" cy="74" r="11" fill="#FFFFFF" opacity="0.7" />
          <path d="M24 54 L118 36 C132 34 142 38 144 43 C145 48 134 52 120 55 L34 64 L22 58 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M26 56 L18 38 L32 36 L44 52 Z" fill="#1D4ED8" stroke="#0F172A" strokeWidth="2" />
          <path d="M72 47 L52 72 L70 72 L96 45 Z" fill="#CBD5E1" stroke="#0F172A" strokeWidth="2" />
          <circle cx="62" cy="49" r="2.2" fill="#0F172A" />
          <circle cx="72" cy="47" r="2.2" fill="#0F172A" />
          <circle cx="82" cy="45" r="2.2" fill="#0F172A" />
          <circle cx="92" cy="43" r="2.2" fill="#0F172A" />
        </svg>
      );
    case 'tram':
    default:
      return (
        <svg viewBox="0 0 160 96" className={className} aria-hidden="true">
          <rect width="160" height="96" rx="10" fill="#ECFDF5" />
          <line x1="0" y1="16" x2="160" y2="16" stroke="#64748B" strokeWidth="2" />
          <path d="M80 16 L70 28 L90 28 Z" fill="none" stroke="#0F172A" strokeWidth="2" />
          <rect y="74" width="160" height="22" fill="#CBD5E1" />
          <line x1="0" y1="78" x2="160" y2="78" stroke="#475569" strokeWidth="3" />
          <rect x="44" y="28" width="72" height="46" rx="8" fill="#059669" stroke="#0F172A" strokeWidth="2.5" />
          <rect x="52" y="35" width="56" height="22" rx="3" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          <rect x="64" y="62" width="32" height="6" rx="2" fill="#FDE047" />
          <circle cx="52" cy="65" r="4" fill="#FFFFFF" />
          <circle cx="108" cy="65" r="4" fill="#FFFFFF" />
        </svg>
      );
  }
}

export function DirectionSignIcon({
  symbol,
  className = 'w-10 h-10',
}: {
  symbol: 'stop' | 'go' | 'straight' | 'left' | 'right' | 'turn';
  className?: string;
}) {
  switch (symbol) {
    case 'stop':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <polygon points="12,3 28,3 37,12 37,28 28,37 12,37 3,28 3,12" fill="#DC2626" stroke="#0F172A" strokeWidth="2" />
          <text x="20" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
            STOP
          </text>
        </svg>
      );
    case 'go':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="17" fill="#059669" stroke="#0F172A" strokeWidth="2" />
          <text x="20" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
            GO
          </text>
        </svg>
      );
    case 'straight':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="6" fill="#2563EB" stroke="#0F172A" strokeWidth="2" />
          <path d="M20 30 L20 11 M13 18 L20 10 L27 18" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'left':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="6" fill="#2563EB" stroke="#0F172A" strokeWidth="2" />
          <path d="M29 20 L11 20 M18 13 L10 20 L18 27" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'right':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="6" fill="#2563EB" stroke="#0F172A" strokeWidth="2" />
          <path d="M11 20 L29 20 M22 13 L30 20 L22 27" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'turn':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="6" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" />
          <path d="M14 29 L14 16 C14 13 17 11 21 11 L28 11 M23 6 L29 11 L23 16" fill="none" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
