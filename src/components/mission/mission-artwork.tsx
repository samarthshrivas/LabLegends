import { HEART_CIRCULATION_MODEL_ID } from "@/domain/experiments/biology/heart-circulation";
import { GENETICS_MODEL_ID } from "@/domain/experiments/biology/mendelian-genetics";
import { OSMOSIS_MODEL_ID } from "@/domain/experiments/biology/osmosis";
import { PHOTOSYNTHESIS_MODEL_ID } from "@/domain/experiments/biology/photosynthesis";
import { TITRATION_MODEL_ID } from "@/domain/experiments/chemistry/acid-base-titration";
import { DILUTION_MODEL_ID } from "@/domain/experiments/chemistry/dilution";
import { ELECTROLYSIS_MODEL_ID } from "@/domain/experiments/chemistry/electrolysis";
import { REACTION_RATE_MODEL_ID } from "@/domain/experiments/chemistry/reaction-rate";
import { NEWTONS_SECOND_LAW_MODEL_ID } from "@/domain/experiments/physics/newtons-second-law";
import { OHMS_LAW_MODEL_ID } from "@/domain/experiments/physics/ohms-law";
import { PROJECTILE_MOTION_MODEL_ID } from "@/domain/experiments/physics/projectile-motion";
import { REFLECTION_MODEL_ID } from "@/domain/experiments/physics/reflection-of-light";
import { cn } from "@/lib/utils";
import type { Subject } from "@/types/domain";

function ThumbnailGrid() {
  return (
    <g stroke="var(--stage-grid)" strokeWidth="1">
      <line x1="0" y1="46" x2="320" y2="46" />
      <line x1="80" y1="0" x2="80" y2="92" />
      <line x1="160" y1="0" x2="160" y2="92" />
      <line x1="240" y1="0" x2="240" y2="92" />
    </g>
  );
}

/** Crisp architectural SVG apparatus preview tailored to each of the 12 simulations. */
export function MissionArtwork({
  experimentModelId,
  subject,
  className,
}: {
  experimentModelId: string;
  subject: Subject;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 320 92"
      aria-hidden="true"
      className={cn("block h-auto w-full bg-[var(--stage-surface)]", className)}
    >
      <ThumbnailGrid />

      {experimentModelId === OHMS_LAW_MODEL_ID ? (
        <g>
          <path
            d="M 62 72 L 62 24 L 106 24 M 120 24 L 258 24 L 258 72 L 222 72 M 186 72 L 62 72"
            fill="none"
            stroke="var(--physics)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="106" y1="14" x2="106" y2="34" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="120" y1="18" x2="120" y2="30" stroke="var(--physics)" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M 164 24 L 172 16 L 180 32 L 188 16 L 196 32 L 204 16 L 212 24"
            fill="none"
            stroke="var(--gold)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="118" cy="72" r="8" fill="var(--gold)" fillOpacity="0.24" stroke="var(--gold)" strokeWidth="1.5" />
          <circle cx="204" cy="72" r="14" fill="var(--panel)" stroke="var(--line-strong)" strokeWidth="1.5" />
          <line x1="204" y1="73" x2="213" y2="65" stroke="var(--gold)" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : experimentModelId === NEWTONS_SECOND_LAW_MODEL_ID ? (
        <g>
          <line x1="28" y1="72" x2="292" y2="72" stroke="var(--line-strong)" strokeWidth="2" />
          {[56, 108, 160, 212, 264].map((x) => (
            <line key={x} x1={x} y1="72" x2={x} y2="78" stroke="var(--line-strong)" strokeWidth="1.25" />
          ))}
          <rect x="78" y="42" width="76" height="22" rx="4" fill="var(--panel)" stroke="var(--physics)" strokeWidth="1.75" />
          <rect x="92" y="28" width="22" height="14" rx="2" fill="var(--physics)" fillOpacity="0.25" stroke="var(--physics)" />
          <rect x="118" y="28" width="22" height="14" rx="2" fill="var(--physics)" fillOpacity="0.25" stroke="var(--physics)" />
          <circle cx="94" cy="68" r="5" fill="var(--panel-strong)" stroke="var(--line-strong)" strokeWidth="1.5" />
          <circle cx="138" cy="68" r="5" fill="var(--panel-strong)" stroke="var(--line-strong)" strokeWidth="1.5" />
          <line x1="162" y1="52" x2="246" y2="52" stroke="var(--gold)" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="246,46 260,52 246,58" fill="var(--gold)" />
        </g>
      ) : experimentModelId === PROJECTILE_MOTION_MODEL_ID ? (
        <g>
          <line x1="28" y1="76" x2="292" y2="76" stroke="var(--line-strong)" strokeWidth="1.5" />
          <path d="M 48 76 Q 160 -2 272 76" fill="none" stroke="var(--physics)" strokeWidth="2.25" strokeLinecap="round" />
          <path d="M 48 76 Q 138 22 222 76" fill="none" stroke="var(--line-strong)" strokeDasharray="3 3" />
          <line x1="48" y1="76" x2="86" y2="44" stroke="var(--gold)" strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="76" r="4" fill="var(--physics)" />
          <circle cx="160" cy="37" r="4.5" fill="var(--gold)" />
          <circle cx="272" cy="76" r="4" fill="var(--positive)" />
        </g>
      ) : experimentModelId === REFLECTION_MODEL_ID ? (
        <g>
          <path d="M 106 72 A 54 54 0 0 1 214 72" fill="none" stroke="var(--line-strong)" strokeWidth="1.25" />
          <line x1="160" y1="14" x2="160" y2="72" stroke="var(--ink-faint)" strokeDasharray="3 3" strokeWidth="1.25" />
          <path d="M 134 50 A 34 34 0 0 1 186 50" fill="none" stroke="var(--physics)" strokeOpacity="0.45" />
          <line x1="82" y1="22" x2="160" y2="72" stroke="var(--physics)" strokeWidth="2.25" strokeLinecap="round" />
          <line x1="160" y1="72" x2="238" y2="22" stroke="var(--positive)" strokeWidth="2.25" strokeLinecap="round" />
          <rect x="64" y="72" width="192" height="6" rx="2" fill="var(--panel-strong)" stroke="var(--physics)" strokeWidth="1.25" />
          <circle cx="160" cy="72" r="3.5" fill="var(--gold)" />
        </g>
      ) : experimentModelId === DILUTION_MODEL_ID ? (
        <g>
          {/* Concentrated sample -> diluted calibrated beaker */}
          <rect x="64" y="34" width="38" height="44" rx="4" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="1.5" />
          <rect x="67" y="48" width="32" height="27" rx="2" fill="var(--chemistry)" fillOpacity="0.65" />
          <line x1="118" y1="56" x2="152" y2="56" stroke="var(--line-strong)" strokeWidth="1.75" strokeLinecap="round" />
          <polygon points="152,52 162,56 152,60" fill="var(--line-strong)" />
          <rect x="180" y="18" width="74" height="60" rx="5" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="1.5" />
          <rect x="183" y="36" width="68" height="39" rx="3" fill="var(--chemistry)" fillOpacity="0.28" />
          {[28, 42, 56, 68].map((y) => (
            <line key={y} x1="184" y1={y} x2="196" y2={y} stroke="var(--line-strong)" strokeWidth="1.25" />
          ))}
        </g>
      ) : experimentModelId === TITRATION_MODEL_ID ? (
        <g>
          {/* Burette + Erlenmeyer + S-curve */}
          <rect x="74" y="14" width="12" height="30" rx="2" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="1.25" />
          <path
            d="M 73 48 L 87 48 L 87 56 L 106 76 Q 108 80 102 80 L 58 80 Q 52 80 54 76 L 73 56 Z"
            fill="var(--stage-indicator-endpoint)"
            fillOpacity="0.48"
            stroke="var(--line-strong)"
            strokeWidth="1.5"
          />
          <path
            d="M 142 74 C 188 72, 198 66, 206 46 C 214 26, 224 20, 276 18"
            fill="none"
            stroke="var(--chemistry)"
            strokeWidth="2.25"
            strokeLinecap="round"
          />
          <line x1="206" y1="14" x2="206" y2="78" stroke="var(--line-strong)" strokeDasharray="3 3" />
          <circle cx="206" cy="46" r="4.5" fill="var(--gold)" />
        </g>
      ) : experimentModelId === REACTION_RATE_MODEL_ID ? (
        <g>
          {/* Vessel + thermometer + hotplate */}
          <rect x="64" y="68" width="96" height="8" rx="3" fill="var(--gold)" fillOpacity="0.35" stroke="var(--gold)" strokeWidth="1.25" />
          <rect x="74" y="20" width="76" height="48" rx="6" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="1.5" />
          <rect x="77" y="36" width="70" height="29" rx="4" fill="var(--chemistry)" fillOpacity="0.22" />
          <circle cx="96" cy="50" r="4" fill="var(--chemistry)" />
          <circle cx="116" cy="44" r="3.5" fill="var(--gold)" />
          <circle cx="132" cy="54" r="4" fill="var(--primary)" />
          <rect x="184" y="20" width="12" height="54" rx="6" fill="var(--panel)" stroke="var(--line-strong)" strokeWidth="1.5" />
          <rect x="188" y="34" width="4" height="36" rx="2" fill="var(--negative)" />
          <path d="M 224 68 Q 240 30 278 22" fill="none" stroke="var(--chemistry)" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : experimentModelId === ELECTROLYSIS_MODEL_ID ? (
        <g>
          <rect x="122" y="12" width="76" height="18" rx="4" fill="var(--panel)" stroke="var(--gold)" strokeWidth="1.25" />
          <path d="M 122 21 L 106 21 L 106 38 M 198 21 L 214 21 L 214 38" fill="none" stroke="var(--line-strong)" strokeWidth="1.5" />
          <rect x="78" y="34" width="164" height="46" rx="6" fill="var(--stage-electrolyte)" fillOpacity="0.16" stroke="var(--line-strong)" strokeWidth="1.5" />
          <rect x="98" y="38" width="14" height="36" rx="2" fill="var(--panel-strong)" stroke="var(--chemistry)" strokeWidth="1.5" />
          <rect x="208" y="38" width="14" height="36" rx="2" fill="var(--panel-strong)" stroke="var(--primary)" strokeWidth="1.5" />
          <rect x="202" y="42" width="6" height="30" rx="1" fill="var(--stage-copper)" />
          <circle cx="144" cy="52" r="5" fill="var(--stage-electrolyte)" />
          <circle cx="174" cy="64" r="4.5" fill="var(--chemistry)" />
        </g>
      ) : experimentModelId === PHOTOSYNTHESIS_MODEL_ID ? (
        <g>
          <rect x="64" y="14" width="108" height="8" rx="4" fill="var(--panel-strong)" stroke="var(--gold)" strokeWidth="1.25" />
          <polygon points="74,22 162,22 182,76 54,76" fill="var(--gold)" fillOpacity="0.12" />
          <path d="M 74 68 C 80 42, 114 28, 162 34 C 154 62, 122 76, 74 68 Z" fill="var(--biology)" fillOpacity="0.34" stroke="var(--biology)" strokeWidth="1.75" />
          <path d="M 76 67 Q 116 50 158 35" fill="none" stroke="var(--ink)" strokeOpacity="0.4" strokeWidth="1.25" />
          <rect x="202" y="30" width="76" height="7" rx="3.5" fill="var(--panel-strong)" />
          <rect x="202" y="30" width="58" height="7" rx="3.5" fill="var(--gold)" />
          <rect x="202" y="50" width="76" height="7" rx="3.5" fill="var(--panel-strong)" />
          <rect x="202" y="50" width="38" height="7" rx="3.5" fill="var(--biology)" />
        </g>
      ) : experimentModelId === OSMOSIS_MODEL_ID ? (
        <g>
          <polygon
            points="98,26 202,26 222,52 202,78 98,78 78,52"
            fill="var(--biology)"
            fillOpacity="0.12"
            stroke="var(--biology)"
            strokeWidth="1.75"
          />
          <ellipse cx="150" cy="52" rx="46" ry="18" fill="var(--biology)" fillOpacity="0.22" stroke="var(--biology)" strokeDasharray="3 2" />
          <ellipse cx="150" cy="52" rx="24" ry="10" fill="var(--primary)" fillOpacity="0.22" />
          <line x1="50" y1="52" x2="88" y2="52" stroke="var(--primary)" strokeWidth="1.75" strokeLinecap="round" />
          <polygon points="86,48 94,52 86,56" fill="var(--primary)" />
          <line x1="252" y1="52" x2="214" y2="52" stroke="var(--primary)" strokeWidth="1.75" strokeLinecap="round" />
          <polygon points="216,48 208,52 216,56" fill="var(--primary)" />
        </g>
      ) : experimentModelId === HEART_CIRCULATION_MODEL_ID ? (
        <g>
          {/* Stylized 4-chamber heart schematic */}
          <path d="M 102 46 Q 102 20 156 20 L 156 76 Q 112 72 102 46 Z" fill="var(--stage-blood-deox)" fillOpacity="0.28" stroke="var(--stage-blood-deox)" strokeWidth="1.5" />
          <path d="M 218 46 Q 218 20 164 20 L 164 76 Q 208 72 218 46 Z" fill="var(--stage-blood-ox)" fillOpacity="0.28" stroke="var(--stage-blood-ox)" strokeWidth="1.5" />
          <line x1="106" y1="46" x2="214" y2="46" stroke="var(--line-strong)" strokeWidth="1.25" />
          <path d="M 62 46 L 100 46" fill="none" stroke="var(--stage-blood-deox)" strokeWidth="2" strokeLinecap="round" />
          <path d="M 220 46 L 258 46" fill="none" stroke="var(--stage-blood-ox)" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : experimentModelId === GENETICS_MODEL_ID ? (
        <g>
          <rect x="64" y="18" width="88" height="56" rx="5" fill="var(--panel)" stroke="var(--line-strong)" strokeWidth="1.25" />
          <line x1="108" y1="18" x2="108" y2="74" stroke="var(--line-strong)" />
          <line x1="64" y1="46" x2="152" y2="46" stroke="var(--line-strong)" />
          <circle cx="86" cy="32" r="7" fill="var(--accent)" />
          <circle cx="130" cy="32" r="7" fill="var(--accent)" />
          <circle cx="86" cy="60" r="7" fill="var(--accent)" />
          <circle cx="130" cy="60" r="7" fill="var(--stage-flower-white)" stroke="var(--stage-flower-white-stroke)" />
          <circle cx="204" cy="46" r="14" fill="var(--accent)" fillOpacity="0.26" stroke="var(--accent)" strokeWidth="1.5" />
          <circle cx="244" cy="46" r="14" fill="var(--stage-flower-white)" stroke="var(--stage-flower-white-stroke)" strokeWidth="1.5" />
        </g>
      ) : (
        <circle
          cx="160"
          cy="46"
          r="20"
          fill={subject === "physics" ? "var(--physics)" : subject === "chemistry" ? "var(--chemistry)" : "var(--biology)"}
          fillOpacity="0.25"
        />
      )}
    </svg>
  );
}
