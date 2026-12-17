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
      value: stats[axis.key],
    };
  });

  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <svg viewBox="0 0 220 220" className="cd-radar-svg" aria-hidden="true">
      <defs>
        <radialGradient id="cdRadarFill" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="var(--cd-primary)" stopOpacity="0.52" />
          <stop offset="100%" stopColor="var(--cd-secondary)" stopOpacity="0.16" />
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
          <circle cx={pt.x} cy={pt.y} r="3.6" className="radar-vertex" />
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
    const rotateY = (px - 0.5) * 16;
    const rotateX = (0.5 - py) * 14;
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
      {/* Endfield Technical Grid + Master Duel Orbital Field */}
      <div className="cd-background" aria-hidden="true">
        <div className="cd-grid-plane"></div>
        <div className="cd-nebula"></div>
        <div className="cd-scan-beam" key={`scan-${pulseCount}`}></div>
      </div>

      <IonContent fullscreen className="cd-content-wrapper">
        <div className="cd-shell">
          {/* Top Tactical Telemetry Header */}
          <header className="cd-topbar">
            <button type="button" className="cd-back-btn" onClick={handleBack}>
              <IonIcon icon={arrowBack} />
              <span>{t("ui.back")}</span>
            </button>

            <div className="cd-telemetry-strip">
              <span className="cd-code-chip">{t(activeOp.codeKey)}</span>
              <span className="cd-telemetry-sep" aria-hidden="true">/</span>
              <span className="cd-sector-tag">PROTO // SOCRATIC-V2</span>
            </div>
          </header>

          {/* Main 2-Column Command Deck */}
          <div className="cd-stage-grid">
            {/* LEFT: Interactive 3D Master Duel Foil Card & Reticle Stage */}
            <section className="cd-left-panel" aria-label={t(activeOp.nameKey)}>
              <div className="cd-reticle-wrap" key={`reticle-${pulseCount}`} aria-hidden="true">
                <svg viewBox="0 0 320 320" className="cd-orbital-svg">
                  <circle cx="160" cy="160" r="144" className="cd-ring-outer" />
                  <circle cx="160" cy="160" r="118" className="cd-ring-inner" />
                  <polygon
                    points="160,12 308,160 160,308 12,160"
                    className="cd-ring-diamond"
                  />
                </svg>
              </div>

              <div
                ref={cardRef}
                className={`cd-duel-card ${pulseCount > 0 ? "is-pulsing" : ""}`}
                onPointerMove={handleCardPointerMove}
                onPointerLeave={handleCardPointerLeave}
              >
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
                  <div className="cd-corner-tick tl" aria-hidden="true"></div>
                  <div className="cd-corner-tick tr" aria-hidden="true"></div>
                  <div className="cd-corner-tick bl" aria-hidden="true"></div>
                  <div className="cd-corner-tick br" aria-hidden="true"></div>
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

            {/* RIGHT: Endfield Tactical Dossier Panel */}
            <section className="cd-right-panel">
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

              {/* Identity & Bond Sync Bar */}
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

              {/* Segmented Dossier Switcher */}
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
                  {t("characterDetail.tabSkills")}
                </button>
              </div>

              {/* Tab Content */}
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

              {/* Heavy Chamfered Deploy CTA */}
              <button
                type="button"
                className={`cd-equip-btn ${isEquipped ? "equipped" : ""}`}
                onClick={handleDeploy}
              >
                {isEquipped && <IonIcon icon={checkmarkCircle} />}
                <span>
                  {isEquipped
                    ? t("characterDetail.equippedBtn")
                    : t("characterDetail.deployBtn")}
                </span>
              </button>
            </section>
          </div>

          {/* Bottom Deck Selector Strip */}
          <footer className="cd-bottom-bar">
            <span className="cd-deck-caption">{t("characterDetail.deckHeader")}</span>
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
