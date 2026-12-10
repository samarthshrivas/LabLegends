import type { Subject } from "@/types/domain";

/** Crisp architectural SVG specimen illustration for each landing Subject card. */
export function SubjectArtwork({ subject }: { subject: Subject }) {
  if (subject === "physics") {
    return (
      <svg
        viewBox="0 0 320 112"
        aria-hidden="true"
        className="h-auto w-full rounded-lg border border-line bg-[var(--stage-surface)]"
      >
        <g stroke="var(--stage-grid)" strokeWidth="1">
          <line x1="0" y1="56" x2="320" y2="56" />
          <line x1="80" y1="0" x2="80" y2="112" />
          <line x1="160" y1="0" x2="160" y2="112" />
          <line x1="240" y1="0" x2="240" y2="112" />
        </g>
        {/* Parabolic projectile arc + vector tangents */}
        <line x1="24" y1="90" x2="296" y2="90" stroke="var(--line-strong)" strokeWidth="1.25" />
        <path
          d="M 40 90 Q 160 6 280 90"
          fill="none"
          stroke="var(--physics)"
          strokeWidth="2.25"
          strokeLinecap="round"
        />
        <path d="M 40 90 Q 140 24 236 90" fill="none" stroke="var(--line-strong)" strokeDasharray="3 3" />
        <line x1="40" y1="90" x2="84" y2="52" stroke="var(--gold)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="40" cy="90" r="3.5" fill="var(--physics)" />
        <circle cx="160" cy="48" r="4" fill="var(--gold)" />
        <circle cx="280" cy="90" r="3.5" fill="var(--physics)" />
        <text x="160" y="34" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--ink-faint)" className="numeric">
          APEX · v_y = 0
        </text>
      </svg>
    );
  }

  if (subject === "chemistry") {
    return (
      <svg
        viewBox="0 0 320 112"
        aria-hidden="true"
        className="h-auto w-full rounded-lg border border-line bg-[var(--stage-surface)]"
      >
        <g stroke="var(--stage-grid)" strokeWidth="1">
          <line x1="0" y1="56" x2="320" y2="56" />
          <line x1="106" y1="0" x2="106" y2="112" />
          <line x1="214" y1="0" x2="214" y2="112" />
        </g>
        {/* Minimalist beaker + pH equivalence curve */}
        <path
          d="M 46 24 L 46 88 Q 46 94 52 94 L 100 94 Q 106 94 106 88 L 106 24"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="1.75"
        />
        <rect x="49" y="54" width="54" height="37" rx="3" fill="var(--chemistry)" fillOpacity="0.24" />
        <line x1="50" y1="42" x2="60" y2="42" stroke="var(--line-strong)" />
        <line x1="50" y1="60" x2="64" y2="60" stroke="var(--line-strong)" />
        <line x1="50" y1="78" x2="60" y2="78" stroke="var(--line-strong)" />

        <path
          d="M 142 86 C 186 84, 198 80, 206 56 C 214 32, 226 26, 286 24"
          fill="none"
          stroke="var(--chemistry)"
          strokeWidth="2.25"
          strokeLinecap="round"
        />
        <line x1="206" y1="20" x2="206" y2="92" stroke="var(--line-strong)" strokeDasharray="3 3" />
        <circle cx="206" cy="56" r="4.5" fill="var(--gold)" />
        <text x="234" y="60" fontSize="9" fontWeight="600" fill="var(--ink-faint)" className="numeric">
          pH 7.0 EQ
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 320 112"
      aria-hidden="true"
      className="h-auto w-full rounded-lg border border-line bg-[var(--stage-surface)]"
    >
      <g stroke="var(--stage-grid)" strokeWidth="1">
        <line x1="0" y1="56" x2="320" y2="56" />
        <line x1="106" y1="0" x2="106" y2="112" />
        <line x1="214" y1="0" x2="214" y2="112" />
      </g>
      {/* Stylized plant cell wall + Punnett 2x2 genetic grid */}
      <polygon
        points="46,24 106,24 122,56 106,88 46,88 30,56"
        fill="var(--biology)"
        fillOpacity="0.12"
        stroke="var(--biology)"
        strokeWidth="1.75"
      />
      <ellipse cx="76" cy="56" rx="28" ry="18" fill="var(--biology)" fillOpacity="0.22" stroke="var(--biology)" strokeDasharray="3 2" />
      <circle cx="62" cy="50" r="4" fill="var(--biology)" />
      <circle cx="90" cy="62" r="4" fill="var(--biology)" />

      {/* 2x2 Punnett specimen */}
      <rect x="172" y="24" width="112" height="64" rx="6" fill="var(--panel)" stroke="var(--line-strong)" />
      <line x1="228" y1="24" x2="228" y2="88" stroke="var(--line-strong)" />
      <line x1="172" y1="56" x2="284" y2="56" stroke="var(--line-strong)" />
      <text x="200" y="44" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--biology)" className="numeric">
        PP
      </text>
      <text x="256" y="44" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--biology)" className="numeric">
        Pp
      </text>
      <text x="200" y="76" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--biology)" className="numeric">
        Pp
      </text>
      <text x="256" y="76" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink-soft)" className="numeric">
        pp
      </text>
    </svg>
  );
}
