import React, { useState } from "react";
import { IonPage, IonContent, IonIcon, useIonRouter } from "@ionic/react";
import { arrowBack, heart, flash, ribbon, checkmarkCircle } from "ionicons/icons";
import { useTranslation } from "react-i18next";
import { useAvatar } from "../context/AvatarContext";
import "./CharacterDetail.css";

interface RadarStats {
  logic: number;
  creativity: number;
  focus: number;
  memory: number;
  speed: number;
}

const RadarChart: React.FC<{ stats: RadarStats }> = ({ stats }) => {
  const size = 100;
  const center = 100;
  const p = {
    logic: stats.logic / 100,
    creativity: stats.creativity / 100,
    focus: stats.focus / 100,
    memory: stats.memory / 100,
    speed: stats.speed / 100,
  };

  const p1 = { x: center, y: center - size * p.logic };
  const p2 = {
    x: center + size * p.creativity * Math.cos((Math.PI * -18) / 180),
    y: center + size * p.creativity * Math.sin((Math.PI * -18) / 180),
  };
  const p3 = {
    x: center + size * p.focus * Math.cos((Math.PI * 54) / 180),
    y: center + size * p.focus * Math.sin((Math.PI * 54) / 180),
  };
  const p4 = {
    x: center + size * p.memory * Math.cos((Math.PI * 126) / 180),
    y: center + size * p.memory * Math.sin((Math.PI * 126) / 180),
  };
  const p5 = {
    x: center + size * p.speed * Math.cos((Math.PI * 198) / 180),
    y: center + size * p.speed * Math.sin((Math.PI * 198) / 180),
  };

  const points = `${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y} ${p4.x},${p4.y} ${p5.x},${p5.y}`;

  return (
    <svg viewBox="0 0 200 200" className="cd-radar-svg">
      <polygon points="100,0 195,69 159,181 41,181 5,69" className="radar-bg" />
      <polygon points={points} className="radar-shape" />
    </svg>
  );
};

const CharacterDetail: React.FC = () => {
  const { t } = useTranslation();
  const router = useIonRouter();
  const { currentAvatar, setAvatar } = useAvatar();
  const [previewAvatar, setPreviewAvatar] = useState<string>(currentAvatar);

  const AVATAR_OPTIONS = [
    {
      id: "capybara",
      name: t("characterDetail.capybaraName"),
      icon: "assets/profile_picture_capybara_eyes_open.png",
      lore: t("characterDetail.capybaraLore"),
    },
    {
      id: "sloth",
      name: t("characterDetail.slothName"),
      icon: "assets/profile_picture_sloth_eyes_open.png",
      lore: t("characterDetail.slothLore"),
    },
  ];

  const handleBack = () => {
    router.goBack();
  };

  const handleEquip = () => {
    setAvatar(previewAvatar as "capybara" | "sloth");
  };

  const getData = (id: string, field: string) => {
    if (field === "title") return AVATAR_OPTIONS.find((a) => a.id === id)?.name || id;
    if (field === "lore") return AVATAR_OPTIONS.find((a) => a.id === id)?.lore || "";
    if (field === "origin") return t("characterDetail.world");
    if (field === "affiliation") return t("characterDetail.affiliation");
    return id;
  };

  const getStats = (id: string): RadarStats => {
    if (id === "sloth") {
      return { logic: 70, creativity: 30, focus: 90, memory: 80, speed: 10 };
    }
    return { logic: 60, creativity: 80, focus: 50, memory: 60, speed: 60 };
  };

  const THEME_MAP: { [key: string]: string } = {
    capybara: "cryo",
    sloth: "dendro",
  };

  const currentTheme = THEME_MAP[previewAvatar] || "cryo";
  const stats = getStats(previewAvatar);

  return (
    <IonPage className="character-detail-page" data-theme={currentTheme}>
      <div className="cd-background">
        <div className="cd-nebula"></div>
        <div className="cd-stars-1"></div>
        <div className="cd-stars-2"></div>
      </div>

      <IonContent fullscreen className="cd-content-wrapper">
        <div className="cd-content">
          <div className="cd-header">
            <button className="cd-back-btn" onClick={handleBack}>
              <IonIcon icon={arrowBack} />
              {t("ui.back")}
            </button>
          </div>

          <div className="cd-title-overlay">
            <h1 className="cd-char-title-big">{getData(previewAvatar, "title")}</h1>
            <div className="cd-char-subtitle-big">
              <span className="cd-stars">★★★★★</span>
              <span>{getData(previewAvatar, "origin")}</span>
            </div>
          </div>

          <div className="cd-main-grid">
            <div className="cd-left-panel">
              <div className="cd-element-bg">
                <IonIcon icon={flash} />
              </div>

              <img
                src={AVATAR_OPTIONS.find((a) => a.id === previewAvatar)?.icon}
                alt={previewAvatar}
                className="cd-character-img"
              />
            </div>

            <div className="cd-right-panel">
              <div className="cd-story-section">
                <p className="cd-story-text">"{getData(previewAvatar, "lore")}"</p>
              </div>

              <div className="cd-attributes-grid">
                <div className="cd-attr-box">
                  <span className="cd-attr-label">{t("avatars.attributes.affiliation")}</span>
                  <span className="cd-attr-value">
                    <IonIcon icon={ribbon} />
                    {getData(previewAvatar, "affiliation")}
                  </span>
                </div>
                <div className="cd-attr-box">
                  <span className="cd-attr-label">{t("avatars.actions.friendship")}</span>
                  <span className="cd-attr-value" style={{ color: "#FF5252" }}>
                    <IonIcon icon={heart} />
                    {t("characterDetail.levelShort", { level: 5 })}
                  </span>
                </div>
              </div>

              <div className="cd-radar-container">
                <span className="cd-chart-title">{t("characterDetail.combatStats")}</span>
                <RadarChart stats={stats} />
              </div>

              <button
                className={`cd-equip-btn ${currentAvatar === previewAvatar ? "equipped" : ""}`}
                onClick={handleEquip}
                style={{
                  marginTop: "20px",
                  width: "100%",
                  padding: "12px",
                  borderRadius: "8px",
                  border: "none",
                  background: currentAvatar === previewAvatar ? "#4CAF50" : "#FFC107",
                  color: "#fff",
                  fontWeight: "bold",
                  fontSize: "1rem",
                  cursor: "pointer",
                }}
              >
                {currentAvatar === previewAvatar ? (
                  <>
                    <IonIcon icon={checkmarkCircle} /> {t("ui.equipped")}
                  </>
                ) : (
                  t("ui.equip")
                )}
              </button>

              <div style={{ height: "20px" }}></div>
            </div>
          </div>

          <div className="cd-bottom-bar">
            <div className="cd-avatar-list centered">
              {AVATAR_OPTIONS.map((opt) => (
                <div
                  key={opt.id}
                  className={`cd-avatar-thumb ${previewAvatar === opt.id ? "active" : ""}`}
                  onClick={() => setPreviewAvatar(opt.id)}
                >
                  <img
                    src={opt.icon}
                    alt={opt.id}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "6px",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default CharacterDetail;
