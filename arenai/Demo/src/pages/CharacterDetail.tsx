import React, { useMemo, useRef, useState } from "react";
import { IonPage, IonContent, IonIcon, useIonRouter } from "@ionic/react";
import {
  arrowBack,
  checkmarkCircle,
  flash,
  heart,
  ribbon,
  shieldCheckmarkOutline,
  sparklesOutline,
  pulseOutline,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";
import { AvatarType, useAvatar } from "../context/AvatarContext";
import { useSound } from "../context/SoundContext";
import "./CharacterDetail.css";

interface RadarStats {
  logic: number;
  creativity: number;
  focus: number;
  memory: number;
  speed: number;
}

interface OperatorSpec {
  id: AvatarType;
  theme: "cryo" | "dendro";
  serial: string;
  codeKey: string;
  nameKey: string;
  archetypeKey: string;
  loreKey: string;
  passiveNameKey: string;
  passiveDescKey: string;
  burstNameKey: string;
  burstDescKey: string;
  atk: number;
  def: number;
  syncPct: number;
  level: number;
  sprites: {
    ready: string;
    focus: string;
    ult: string;
  };
  stats: RadarStats;
}

const OPERATORS: OperatorSpec[] = [
  {
    id: "capybara",
    theme: "cryo",
    serial: "NO.01 // SSR",
    codeKey: "characterDetail.capybaraCode",
    nameKey: "characterDetail.capybaraName",
    archetypeKey: "characterDetail.capybaraArchetype",
    loreKey: "characterDetail.capybaraLore",
    passiveNameKey: "characterDetail.capybaraPassiveName",
    passiveDescKey: "characterDetail.capybaraPassiveDesc",
    burstNameKey: "characterDetail.capybaraBurstName",
    burstDescKey: "characterDetail.capybaraBurstDesc",
    atk: 2650,
    def: 2400,
    syncPct: 92,
    level: 5,
    sprites: {
      ready: "assets/profile_picture_capybara_eyes_open.png",
      focus: "assets/profile_picture_capybara_eyes_closed.png",
      ult: "assets/profile_picture_capybara_wink.png",
    },
    stats: { logic: 78, creativity: 86, focus: 68, memory: 74, speed: 82 },
  },
  {
    id: "sloth",
    theme: "dendro",
    serial: "NO.02 // SSR",
    codeKey: "characterDetail.slothCode",
    nameKey: "characterDetail.slothName",
    archetypeKey: "characterDetail.slothArchetype",
    loreKey: "characterDetail.slothLore",
    passiveNameKey: "characterDetail.slothPassiveName",
    passiveDescKey: "characterDetail.slothPassiveDesc",
    burstNameKey: "characterDetail.slothBurstName",
    burstDescKey: "characterDetail.slothBurstDesc",
    atk: 2300,
    def: 2950,
    syncPct: 88,
    level: 5,
    sprites: {
      ready: "assets/profile_picture_sloth_eyes_open.png",
      focus: "assets/profile_picture_sloth_eyes_closed.png",
      ult: "assets/profile_picture_sloth_winking.png",
    },
    stats: { logic: 84, creativity: 58, focus: 96, memory: 92, speed: 44 },
  },
];

const RADAR_AXES: Array<{ key: keyof RadarStats; labelKey: string; angleDeg: number }> = [
  { key: "logic", labelKey: "characterDetail.statLogic", angleDeg: -90 },
  { key: "creativity", labelKey: "characterDetail.statCreativity", angleDeg: -18 },
  { key: "focus", labelKey: "characterDetail.statFocus", angleDeg: 54 },
  { key: "memory", labelKey: "characterDetail.statMemory", angleDeg: 126 },
  { key: "speed", labelKey: "characterDetail.statSpeed", angleDeg: 198 },
];

const FALLING_LEAVES = [
  { left: "6%", delay: "0s", duration: "13s", scale: 1.0, kind: "leaf" },
  { left: "16%", delay: "-4s", duration: "16s", scale: 0.85, kind: "leaf" },
  { left: "27%", delay: "-9s", duration: "14.5s", scale: 1.15, kind: "mote" },
  { left: "39%", delay: "-2s", duration: "17s", scale: 0.9, kind: "leaf" },
  { left: "51%", delay: "-7s", duration: "15s", scale: 1.05, kind: "mote" },
  { left: "64%", delay: "-11s", duration: "13.5s", scale: 0.8, kind: "leaf" },
  { left: "76%", delay: "-3s", duration: "16.5s", scale: 1.1, kind: "leaf" },
  { left: "87%", delay: "-8s", duration: "14s", scale: 0.95, kind: "mote" },
  { left: "94%", delay: "-5s", duration: "15.5s", scale: 0.88, kind: "leaf" },
];

const HabitatBackdrop: React.FC<{ theme: "cryo" | "dendro" }> = ({ theme }) => {
  if (theme === "dendro") {
    return (
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="cd-habitat-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="canopySun" x1="20%" y1="0%" x2="75%" y2="85%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.24" />
            <stop offset="55%" stopColor="#34d399" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#064e3b" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points="180,0 520,0 860,720 340,720" fill="url(#canopySun)" />
        <path d="M0,540 Q280,450 580,520 T1200,490 L1200,720 L0,720 Z" fill="rgba(16, 56, 38, 0.55)" />
        <path d="M0,600 Q340,530 700,590 T1200,560 L1200,720 L0,720 Z" fill="rgba(10, 38, 25, 0.78)" />
        <path
          d="M-20,720 C25,520 35,320 10,0 L125,0 C105,230 120,440 165,720 Z"
          fill="#2a1d13"
          opacity="0.9"
        />
        <path
          d="M85,175 C230,115 410,125 610,70 C470,155 295,180 105,235 Z"
          fill="#352518"
          opacity="0.86"
        />
        <path
          d="M95,295 C215,250 320,265 440,225 C330,290 225,305 110,340 Z"
          fill="#2d1f14"
          opacity="0.8"
        />
        <path
          d="M1220,720 C1175,490 1165,280 1190,0 L1085,0 C1105,240 1095,470 1055,720 Z"
          fill="#23180f"
          opacity="0.86"
        />
        <path
          d="M1110,145 C980,95 840,115 710,75 C850,145 975,160 1095,205 Z"
          fill="#2e2015"
          opacity="0.82"
        />
        <path d="M270,155 Q265,250 280,330" stroke="#4ade80" strokeWidth="3" fill="none" opacity="0.52" />
        <path d="M460,120 Q475,215 455,295" stroke="#34d399" strokeWidth="2.5" fill="none" opacity="0.48" />
        <path d="M890,125 Q880,225 900,310" stroke="#4ade80" strokeWidth="3" fill="none" opacity="0.48" />
        <circle cx="380" cy="130" r="95" fill="#166534" opacity="0.28" />
        <circle cx="540" cy="80" r="115" fill="#15803d" opacity="0.22" />
        <circle cx="820" cy="110" r="100" fill="#166534" opacity="0.24" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 1200 720"
      preserveAspectRatio="xMidYMid slice"
      className="cd-habitat-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="riverGlow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.2" />
          <stop offset="60%" stopColor="#2dd4bf" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#0f3d3e" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="860" cy="190" r="240" fill="url(#riverGlow)" />
      <path d="M0,450 Q320,390 640,445 T1200,425 L1200,720 L0,720 Z" fill="rgba(16, 62, 60, 0.52)" />
      <path d="M0,530 Q380,500 760,535 T1200,515 L1200,720 L0,720 Z" fill="rgba(13, 82, 86, 0.58)" />
      <path d="M180,585 Q340,575 490,585" stroke="#5eead4" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.3" />
      <path d="M620,620 Q810,608 980,620" stroke="#5eead4" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.26" />
      <path d="M0,625 Q260,595 520,645 T1200,635 L1200,720 L0,720 Z" fill="rgba(22, 42, 34, 0.86)" />
      <path d="M-15,720 C20,540 30,310 5,0 L105,0 C90,260 110,480 140,720 Z" fill="#2f2217" opacity="0.86" />
      <path d="M75,160 C210,120 360,135 500,95 C380,160 230,175 88,205 Z" fill="#3a2a1c" opacity="0.82" />
      <path d="M1040,720 Q1055,540 1030,380" stroke="#3f8f6b" strokeWidth="4" fill="none" opacity="0.72" />
      <path d="M1080,720 Q1095,520 1115,350" stroke="#2f7d5b" strokeWidth="4.5" fill="none" opacity="0.72" />
      <path d="M1125,720 Q1140,565 1160,430" stroke="#4da37c" strokeWidth="3.5" fill="none" opacity="0.68" />
      <rect x="1024" y="388" width="12" height="44" rx="6" fill="#6b4423" opacity="0.88" />
      <rect x="1108" y="362" width="13" height="48" rx="6" fill="#6b4423" opacity="0.88" />
    </svg>
  );
};

const FallingLeavesLayer: React.FC<{ theme: "cryo" | "dendro" }> = ({ theme }) => (
  <div className="cd-leaves-layer" aria-hidden="true">
    {FALLING_LEAVES.map((item, idx) => (
      <span
        key={`${theme}-${idx}`}
        className={`cd-leaf-particle cd-kind-${item.kind}`}
        style={
          {
            left: item.left,
            animationDelay: item.delay,
            animationDuration: item.duration,
            "--leaf-scale": item.scale,
          } as React.CSSProperties
        }
      >
        {item.kind === "leaf" ? (
          <svg viewBox="0 0 32 32" width="24" height="24" className="cd-leaf-svg">
            {theme === "dendro" ? (
              <path
                d="M16 3 C25 7 28 17 22 25 C17 30 8 28 5 20 C3 12 8 6 16 3 Z"
                fill="currentColor"
              />
            ) : (
              <path
                d="M27 5 C19 6 11 11 7 19 C5 23 5 27 5 27 C5 27 10 27 15 24 C23 20 26 12 27 5 Z"
                fill="currentColor"
              />
            )}
            <path d="M8 24 Q16 16 24 8" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" fill="none" />
          </svg>
        ) : (
          <span className="cd-firefly-dot"></span>
        )}
      </span>
    ))}
  </div>
);

const CardTimberFrame: React.FC<{ theme: "cryo" | "dendro" }> = ({ theme }) => (
  <svg
    viewBox="0 0 360 440"
    className="cd-timber-frame-svg"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="barkVert" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#3c2616" />
        <stop offset="50%" stopColor="#6c472c" />
        <stop offset="100%" stopColor="#2f1c0e" />
      </linearGradient>
      <linearGradient id="barkHoriz" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#724c30" />
        <stop offset="50%" stopColor="#52341e" />
        <stop offset="100%" stopColor="#2b190d" />
      </linearGradient>
    </defs>

    {/* Four handcrafted wooden log rails forming the frame */}
    <path d="M14,14 Q180,6 346,14 L344,24 Q180,18 16,24 Z" fill="url(#barkHoriz)" />
    <path d="M14,416 Q180,424 346,416 L344,427 Q180,434 16,427 Z" fill="url(#barkHoriz)" />
    <path d="M10,16 Q4,220 10,424 L21,422 Q16,220 21,18 Z" fill="url(#barkVert)" />
    <path d="M339,18 Q344,220 339,422 L350,424 Q356,220 350,16 Z" fill="url(#barkVert)" />

    {/* Wood grain & knot carving lines */}
    <path d="M40,17 Q110,14 155,18" stroke="#9e714c" strokeWidth="1.2" opacity="0.6" fill="none" />
    <path d="M210,17 Q275,20 320,16" stroke="#9e714c" strokeWidth="1.2" opacity="0.6" fill="none" />
    <path d="M14,90 Q17,150 13,200" stroke="#9e714c" strokeWidth="1.2" opacity="0.5" fill="none" />
    <path d="M345,220 Q342,290 347,360" stroke="#9e714c" strokeWidth="1.2" opacity="0.5" fill="none" />
    <path d="M55,421 Q150,426 245,420" stroke="#9e714c" strokeWidth="1.2" opacity="0.55" fill="none" />

    {/* Sprouting corner twigs (ramitas) */}
    <path d="M16,26 C-2,12 4,-2 24,2 C12,8 14,16 24,20" stroke="#5b3b22" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M344,414 C362,428 354,442 332,436 C346,430 344,420 336,416" stroke="#5b3b22" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M344,24 C358,14 362,32 350,46" stroke="#5b3b22" strokeWidth="3" strokeLinecap="round" fill="none" />
    <path d="M14,414 C2,424 2,396 14,386" stroke="#5b3b22" strokeWidth="3" strokeLinecap="round" fill="none" />

    {/* Corner Botanical Leaf & Blossom Clusters tailored to habitat */}
    {theme === "dendro" ? (
      <g>
        {/* Top-left canopy fern & moss leaves */}
        <path d="M22,12 C12,-4 38,-6 44,12 C34,18 24,18 22,12 Z" fill="#22c55e" />
        <path d="M12,28 C-6,22 -4,46 14,48 C20,40 18,32 12,28 Z" fill="#4ade80" />
        <path d="M36,16 C42,4 58,8 56,22 C48,26 39,24 36,16 Z" fill="#16a34a" />
        <circle cx="24" cy="18" r="5" fill="#facc15" />
        <circle cx="24" cy="18" r="2.2" fill="#78350f" />
        {/* Bottom-right trailing vine & leaves */}
        <path d="M316,426 C306,412 328,398 340,414 C334,426 324,432 316,426 Z" fill="#22c55e" />
        <path d="M338,402 C354,394 362,414 344,422 C336,418 334,410 338,402 Z" fill="#4ade80" />
        <path d="M342,374 C354,368 358,386 344,392 Z" fill="#86efac" opacity="0.8" />
        <circle cx="336" cy="418" r="4.5" fill="#facc15" />
      </g>
    ) : (
      <g>
        {/* Top-left wetland reeds, willow & lotus buds */}
        <path d="M18,16 C12,-2 38,-2 40,16 C32,20 22,20 18,16 Z" fill="#2dd4bf" />
        <path d="M14,32 C-4,26 -2,50 16,48 C22,40 18,34 14,32 Z" fill="#14b8a6" />
        <path d="M38,14 C48,2 62,10 54,24 C46,24 40,20 38,14 Z" fill="#5eead4" />
        <circle cx="22" cy="19" r="4.5" fill="#fde047" />
        {/* Bottom-right lily leaf & water reed */}
        <path d="M318,424 C304,410 326,394 342,410 C336,424 326,430 318,424 Z" fill="#14b8a6" />
        <path d="M340,400 C356,394 360,416 344,422 Z" fill="#5eead4" />
        <circle cx="336" cy="417" r="4" fill="#fde047" />
      </g>
    )}
  </svg>
);

const LeafGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" className={className} aria-hidden="true">
    <path
      d="M19 4C12 4 6 9 5 17C5 18 5 19 6 19C7 20 8 20 9 20C17 19 20 12 19 4Z"
      fill="currentColor"
    />
    <path d="M7 18L15 10" stroke="rgba(12,24,18,0.5)" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const TacticalRadarChart: React.FC<{ stats: RadarStats; t: (k: string) => string }> = ({ stats, t }) => {
  const center = 110;
  const maxRadius = 74;

  const ringPoints = (ratio: number) =>
    RADAR_AXES.map((axis) => {
      const rad = (axis.angleDeg * Math.PI) / 180;
      return `${(center + maxRadius * ratio * Math.cos(rad)).toFixed(1)},${(
        center +
        maxRadius * ratio * Math.sin(rad)
      ).toFixed(1)}`;
    }).join(" ");

  const dataPoints = RADAR_AXES.map((axis) => {
    const val = Math.max(0.1, Math.min(1, stats[axis.key] / 100));
    const rad = (axis.angleDeg * Math.PI) / 180;
    return {
      x: center + maxRadius * val * Math.cos(rad),
      y: center + maxRadius * val * Math.sin(rad),
      labelX: center + (maxRadius + 22) * Math.cos(rad),
      labelY: center + (maxRadius + 18) * Math.sin(rad),
      label: t(axis.labelKey),
    };
  });

  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <svg viewBox="0 0 220 220" className="cd-radar-svg" aria-hidden="true">
      <defs>
        <radialGradient id="cdRadarFill" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="var(--cd-primary)" stopOpacity="0.54" />
          <stop offset="100%" stopColor="var(--cd-secondary)" stopOpacity="0.18" />
        </radialGradient>
      </defs>
      {[0.33, 0.66, 1].map((r) => (
        <polygon key={r} points={ringPoints(r)} className="radar-grid-ring" />
      ))}
      {RADAR_AXES.map((axis) => {
        const rad = (axis.angleDeg * Math.PI) / 180;
        return (
          <line
            key={axis.key}
            x1={center}
            y1={center}
            x2={center + maxRadius * Math.cos(rad)}
            y2={center + maxRadius * Math.sin(rad)}
            className="radar-axis-line"
          />
        );
      })}
      <polygon points={polygonStr} className="radar-shape" fill="url(#cdRadarFill)" />
      {dataPoints.map((pt, idx) => (
        <g key={idx}>
          <circle cx={pt.x} cy={pt.y} r="3.8" className="radar-vertex" />
          <text
            x={pt.labelX}
            y={pt.labelY}
            textAnchor="middle"
            dominantBaseline="middle"
            className="radar-axis-label"
          >
            {pt.label}
          </text>
        </g>
      ))}
    </svg>
  );
};

const CharacterDetail: React.FC = () => {
  const { t } = useTranslation();
  const router = useIonRouter();
  const { currentAvatar, setAvatar } = useAvatar();
  const { playClick, playSuccess } = useSound();

  const [previewAvatar, setPreviewAvatar] = useState<AvatarType>(currentAvatar);
  const [pose, setPose] = useState<"ready" | "focus" | "ult">("ready");
  const [activeTab, setActiveTab] = useState<"telemetry" | "skills">("telemetry");
  const [pulseCount, setPulseCount] = useState(0);

  const cardRef = useRef<HTMLDivElement | null>(null);

  const activeOp = useMemo(
    () => OPERATORS.find((op) => op.id === previewAvatar) || OPERATORS[0],
    [previewAvatar]
  );

  const handleBack = () => {
    playClick();
    if (router.canGoBack()) {
      router.goBack();
    } else {
      router.push("/page/student", "back");
    }
  };

  const handleSelectOperator = (id: AvatarType) => {
    if (id !== previewAvatar) {
      playClick();
      setPreviewAvatar(id);
      setPose("ready");
      setPulseCount((c) => c + 1);
    }
  };

  const handleDeploy = () => {
    setAvatar(previewAvatar);
    setPulseCount((c) => c + 1);
    playSuccess();
  };

  const handleTriggerPulse = () => {
    playSuccess();
    setPose((prev) => (prev === "ult" ? "ready" : "ult"));
    setPulseCount((c) => c + 1);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !cardRef.current) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 14;
    const rotateX = (0.5 - py) * 12;
    cardRef.current.style.setProperty("--tilt-x", `${rotateX.toFixed(2)}deg`);
    cardRef.current.style.setProperty("--tilt-y", `${rotateY.toFixed(2)}deg`);
    cardRef.current.style.setProperty("--glare-x", `${(px * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--glare-y", `${(py * 100).toFixed(1)}%`);
  };

  const handleCardPointerLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.setProperty("--tilt-x", "0deg");
    cardRef.current.style.setProperty("--tilt-y", "0deg");
    cardRef.current.style.setProperty("--glare-x", "50%");
    cardRef.current.style.setProperty("--glare-y", "35%");
  };

  const handleDeckKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = OPERATORS.findIndex((o) => o.id === previewAvatar);
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      handleSelectOperator(OPERATORS[(idx + 1) % OPERATORS.length].id);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      handleSelectOperator(OPERATORS[(idx - 1 + OPERATORS.length) % OPERATORS.length].id);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleDeploy();
    }
  };

  const isEquipped = currentAvatar === previewAvatar;

  return (
    <IonPage className="character-detail-page" data-theme={activeOp.theme}>
      {/* Natural Ecosystem Habitat + Falling Leaves */}
      <div className="cd-background" aria-hidden="true">
        <HabitatBackdrop theme={activeOp.theme} />
        <div className="cd-nebula"></div>
        <FallingLeavesLayer theme={activeOp.theme} />
        <div className="cd-scan-beam" key={`scan-${pulseCount}`}></div>
      </div>

      <IonContent fullscreen className="cd-content-wrapper">
        <div className="cd-shell">
          <header className="cd-topbar">
            <button type="button" className="cd-back-btn" onClick={handleBack}>
              <IonIcon icon={arrowBack} />
              <span>{t("ui.back")}</span>
            </button>

            <div className="cd-telemetry-strip">
              <span className="cd-code-chip">
                <LeafGlyph className="cd-inline-leaf" />
                {t(activeOp.codeKey)}
              </span>
              <span className="cd-telemetry-sep" aria-hidden="true">/</span>
              <span className="cd-sector-tag">SANCTUARY // AREN-AI</span>
            </div>
          </header>

          <div className="cd-stage-grid">
            {/* LEFT: Timber-Framed 3D Botanical Collector Card */}
            <section className="cd-left-panel" aria-label={t(activeOp.nameKey)}>
              <div className="cd-reticle-wrap" key={`reticle-${pulseCount}`} aria-hidden="true">
                <svg viewBox="0 0 320 320" className="cd-orbital-svg">
                  <circle cx="160" cy="160" r="144" className="cd-ring-outer" />
                  <circle cx="160" cy="160" r="120" className="cd-ring-inner" />
                </svg>
              </div>

              <div
                ref={cardRef}
                className={`cd-duel-card ${pulseCount > 0 ? "is-pulsing" : ""}`}
                onPointerMove={handleCardPointerMove}
                onPointerLeave={handleCardPointerLeave}
              >
                <CardTimberFrame theme={activeOp.theme} />
                <div className="cd-card-foil" aria-hidden="true"></div>
                <div className="cd-card-glare" aria-hidden="true"></div>

                <div className="cd-card-frame-top">
                  <span className="cd-card-serial">{activeOp.serial}</span>
                  <span className="cd-card-stars" aria-label="5 stars">★★★★★</span>
                </div>

                <div className="cd-card-art-stage">
                  <img
                    src={activeOp.sprites[pose]}
                    alt={t(activeOp.nameKey)}
                    className="cd-character-img"
                  />
                </div>

                <div className="cd-card-frame-bottom">
                  <span className="cd-card-plate-name">{t(activeOp.nameKey)}</span>
                  <span className="cd-card-metrics">
                    ATK/{activeOp.atk} · DEF/{activeOp.def}
                  </span>
                </div>
              </div>

              {/* Expression & Resonance Controls */}
              <div className="cd-stage-controls">
                <div className="cd-pose-group" role="group" aria-label="Companion stance">
                  {(["ready", "focus", "ult"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`cd-pose-btn ${pose === p ? "active" : ""}`}
                      onClick={() => {
                        playClick();
                        setPose(p);
                      }}
                    >
                      {t(`characterDetail.pose${p.charAt(0).toUpperCase() + p.slice(1)}`)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="cd-pulse-btn"
                  onClick={handleTriggerPulse}
                >
                  <IonIcon icon={pulseOutline} />
                  <span>{t("characterDetail.summonBtn")}</span>
                </button>
              </div>
            </section>

            {/* RIGHT: Carved Botanical Dossier Panel */}
            <section className="cd-right-panel">
              {/* Top-Right Vine Ornament SVG */}
              <svg viewBox="0 0 120 70" className="cd-dossier-vine" aria-hidden="true">
                <path d="M120,0 C85,12 60,34 18,38" stroke="#6c472c" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                <path d="M90,18 C82,36 66,46 52,58" stroke="#5b3b22" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                <path d="M74,26 C64,14 48,18 48,30 C58,36 68,34 74,26 Z" fill="var(--cd-primary)" opacity="0.85" />
                <path d="M40,36 C28,24 14,32 18,44 C28,48 38,44 40,36 Z" fill="var(--cd-primary)" opacity="0.72" />
                <path d="M98,10 C92,0 108,-2 114,10 Z" fill="var(--cd-secondary)" opacity="0.9" />
              </svg>

              <div className="cd-dossier-head">
                <div className="cd-badge-row">
                  <span className="cd-rarity-pill">{t("characterDetail.rarityLabel")}</span>
                  <span className="cd-world-pill">
                    <IonIcon icon={flash} />
                    {t("characterDetail.world")}
                  </span>
                </div>
                <h1 className="cd-char-title-big">{t(activeOp.nameKey)}</h1>
                <p className="cd-archetype-line">{t(activeOp.archetypeKey)}</p>
              </div>

              <div className="cd-attributes-grid">
                <div className="cd-attr-box">
                  <span className="cd-attr-label">{t("avatars.attributes.affiliation")}</span>
                  <span className="cd-attr-value">
                    <IonIcon icon={ribbon} />
                    {t("characterDetail.affiliation")}
                  </span>
                </div>
                <div className="cd-attr-box">
                  <span className="cd-attr-label">{t("characterDetail.bondLabel")}</span>
                  <span className="cd-attr-value cd-bond-val">
                    <IonIcon icon={heart} />
                    {t("characterDetail.levelShort", { level: activeOp.level })} ({activeOp.syncPct}%)
                  </span>
                  <div className="cd-sync-track" aria-hidden="true">
                    <div className="cd-sync-fill" style={{ width: `${activeOp.syncPct}%` }}></div>
                  </div>
                </div>
              </div>

              <div className="cd-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "telemetry"}
                  className={`cd-tab-btn ${activeTab === "telemetry" ? "active" : ""}`}
                  onClick={() => {
                    playClick();
                    setActiveTab("telemetry");
                  }}
                >
                  <LeafGlyph className="cd-inline-leaf" />
                  {t("characterDetail.tabTelemetry")}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "skills"}
                  className={`cd-tab-btn ${activeTab === "skills" ? "active" : ""}`}
                  onClick={() => {
                    playClick();
                    setActiveTab("skills");
                  }}
                >
                  <LeafGlyph className="cd-inline-leaf" />
                  {t("characterDetail.tabSkills")}
                </button>
              </div>

              {activeTab === "telemetry" ? (
                <div className="cd-telemetry-panel" role="tabpanel">
                  <div className="cd-radar-container">
                    <span className="cd-chart-title">{t("characterDetail.combatStats")}</span>
                    <TacticalRadarChart stats={activeOp.stats} t={t} />
                  </div>
                  <div className="cd-stat-bars">
                    {RADAR_AXES.map((axis) => {
                      const val = activeOp.stats[axis.key];
                      return (
                        <div key={axis.key} className="cd-stat-row">
                          <div className="cd-stat-row-head">
                            <span>{t(axis.labelKey)}</span>
                            <span className="cd-stat-num">{val}</span>
                          </div>
                          <div className="cd-stat-bar-track">
                            <div className="cd-stat-bar-fill" style={{ width: `${val}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="cd-skills-panel" role="tabpanel">
                  <div className="cd-story-section">
                    <p className="cd-story-text">"{t(activeOp.loreKey)}"</p>
                  </div>

                  <div className="cd-skill-card">
                    <div className="cd-skill-icon">
                      <IonIcon icon={shieldCheckmarkOutline} />
                    </div>
                    <div className="cd-skill-body">
                      <div className="cd-skill-head">
                        <span className="cd-skill-tag">{t("characterDetail.passiveTag")}</span>
                        <h3>{t(activeOp.passiveNameKey)}</h3>
                      </div>
                      <p>{t(activeOp.passiveDescKey)}</p>
                    </div>
                  </div>

                  <div className="cd-skill-card">
                    <div className="cd-skill-icon">
                      <IonIcon icon={sparklesOutline} />
                    </div>
                    <div className="cd-skill-body">
                      <div className="cd-skill-head">
                        <span className="cd-skill-tag">{t("characterDetail.burstTag")}</span>
                        <h3>{t(activeOp.burstNameKey)}</h3>
                      </div>
                      <p>{t(activeOp.burstDescKey)}</p>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                className={`cd-equip-btn ${isEquipped ? "equipped" : ""}`}
                onClick={handleDeploy}
              >
                {isEquipped ? <IonIcon icon={checkmarkCircle} /> : <LeafGlyph className="cd-inline-leaf" />}
                <span>
                  {isEquipped
                    ? t("characterDetail.equippedBtn")
                    : t("characterDetail.deployBtn")}
                </span>
              </button>
            </section>
          </div>

          <footer className="cd-bottom-bar">
            <span className="cd-deck-caption">
              <LeafGlyph className="cd-inline-leaf" />
              {t("characterDetail.deckHeader")}
            </span>
            <div
              className="cd-avatar-list"
              role="listbox"
              aria-label={t("characterDetail.deckHeader")}
              onKeyDown={handleDeckKeyDown}
            >
              {OPERATORS.map((op) => {
                const isSelected = previewAvatar === op.id;
                const isActiveDeck = currentAvatar === op.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`cd-avatar-thumb ${isSelected ? "active" : ""} ${
                      isActiveDeck ? "in-deck" : ""
                    }`}
                    onClick={() => handleSelectOperator(op.id)}
                  >
                    <img src={op.sprites.ready} alt={t(op.nameKey)} />
                    <div className="cd-thumb-meta">
                      <span className="cd-thumb-serial">{op.id === "capybara" ? "OP-01" : "OP-02"}</span>
                      <span className="cd-thumb-name">{t(op.nameKey)}</span>
                    </div>
                    {isActiveDeck && (
                      <span className="cd-deck-pip">{t("characterDetail.deckStatus")}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </footer>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default CharacterDetail;
