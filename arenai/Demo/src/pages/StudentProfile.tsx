import React, { useState, useEffect, useCallback } from "react";
import {
  IonPage,
  IonContent,
  IonIcon,
  useIonRouter,
  IonProgressBar,
  IonAlert,
} from "@ionic/react";
import {
  ribbonOutline,
  flame,
  trophyOutline,
  pencilOutline,
  shieldCheckmark,
  arrowForward,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";
import StudentHeader from "../components/StudentHeader";
import AnimatedMascot from "../components/AnimatedMascot";
import { useAvatar } from "../context/AvatarContext";
import PageTransition from "../components/PageTransition";
import { getUserData } from "../utils/userUtils";
import { localDb, subscribeDbHydration } from "../services/localDb";
import { studentService } from "../services/studentService";
import "./StudentProfile.css";

const StudentProfile: React.FC = () => {
  const { t } = useTranslation();
  const router = useIonRouter();
  const { currentAvatar, getAvatarAssets } = useAvatar();
  const avatarAssets = getAvatarAssets();

  const [currentUser, setCurrentUser] = useState(() => getUserData());
  const [stats, setStats] = useState({
    level: 8,
    xp: 2450,
    nextLevelXp: 3000,
    streak: 5,
    accuracy: 82,
    wins: 12,
  });

  const [avatarNames, setAvatarNames] = useState<Record<string, string>>({
    capybara: "Aren",
    sloth: "Flash",
  });
  const [isEditingName, setIsEditingName] = useState(false);

  const loadStats = useCallback(async () => {
    setCurrentUser(getUserData());
    const live = await studentService.getStudentStats();
    const xp = live.points;
    const nextLevelXp = (live.level + 1) * 300;
    setStats({
      level: live.level,
      xp,
      nextLevelXp,
      streak: live.streak,
      accuracy: live.overallPerformance,
      wins: live.battlesWon ?? 0,
    });
  }, []);

  useEffect(() => {
    const storedNames = localStorage.getItem("avatar_names");
    if (storedNames) {
      try {
        setAvatarNames(JSON.parse(storedNames));
      } catch {
        // Ignore
      }
    }
    loadStats();
    return subscribeDbHydration(loadStats);
  }, [loadStats]);

  const currentName = avatarNames[currentAvatar] || (currentAvatar === "sloth" ? "Flash" : "Aren");

  const handleSaveName = (newName: string) => {
    if (newName && newName.trim()) {
      const updatedNames = { ...avatarNames, [currentAvatar]: newName.trim() };
      setAvatarNames(updatedNames);
      localStorage.setItem("avatar_names", JSON.stringify(updatedNames));
      localStorage.setItem("avatarName", newName.trim());
    }
    setIsEditingName(false);
  };

  const xpPercentage = Math.min(1, stats.xp / Math.max(1, stats.nextLevelXp));
  const db = localDb.getDb();
  const uid = localDb.getActiveUserId();
  const userScores = (db.studentProgressMap && db.studentProgressMap[String(uid)]) || db.topicScores || [];
  const hasHighMath = userScores.some((s) => s.subject_name === "Math" && Number(s.score) >= 85);
  const hasHighScience = userScores.some((s) => s.subject_name === "Science" && Number(s.score) >= 75);

  const badges = [
    { id: "math_wizard", name: t("profile.badgeItems.math_wizard"), icon: "📐", unlocked: hasHighMath, rarity: "rare" },
    { id: "science_whiz", name: t("profile.badgeItems.science_whiz"), icon: "🧬", unlocked: hasHighScience, rarity: "common" },
    { id: "early_bird", name: t("profile.badgeItems.early_bird"), icon: "🌅", unlocked: !currentUser.first_login, rarity: "common" },
    { id: "streak_master", name: t("profile.badgeItems.streak_master"), icon: "🔥", unlocked: stats.streak >= 5, rarity: "epic" },
    { id: "quiz_master", name: t("profile.badgeItems.quiz_master"), icon: "🏆", unlocked: stats.wins >= 10, rarity: "legendary" },
    { id: "bookworm", name: t("profile.badgeItems.bookworm"), icon: "📚", unlocked: userScores.length >= 4, rarity: "rare" },
  ];

  const displayPartnerName = currentUser.lastName
    ? `${currentUser.name} ${currentUser.lastName}`
    : currentUser.name;

  return (
    <IonPage className="profile-page-premium">
      <StudentHeader pageTitle="Æ" showNotch={false} />

      <IonContent fullscreen className="student-page-content profile-content-premium">
        <PageTransition>
          <div className="profile-hero-card">
            <div className="profile-bg-pattern"></div>

            <div className="avatar-section">
              <div
                className="avatar-frame-premium"
                onClick={() => router.push("/character-detail")}
              >
                <div className="avatar-glow"></div>
                <AnimatedMascot
                  openSrc={avatarAssets.open}
                  closedSrc={avatarAssets.closed}
                  winkSrc={avatarAssets.wink}
                  className="main-avatar-img"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    position: "absolute",
                    top: 0,
                    left: 0,
                  }}
                />
                <div className="edit-btn-circle">
                  <IonIcon icon={pencilOutline} />
                </div>
              </div>
            </div>

            <div className="player-identity">
              <h1 className="player-name">
                {currentName}
                <IonIcon
                  icon={pencilOutline}
                  onClick={() => setIsEditingName(true)}
                  style={{
                    marginLeft: "10px",
                    cursor: "pointer",
                    fontSize: "0.6em",
                    opacity: 0.7,
                    verticalAlign: "middle",
                  }}
                />
              </h1>
              <div className="player-title-badge">
                {t("profile.partner")}: {displayPartnerName}
              </div>
            </div>

            <IonAlert
              isOpen={isEditingName}
              onDidDismiss={() => setIsEditingName(false)}
              header={t("profile.nameAlertTitle")}
              inputs={[
                {
                  name: "name",
                  type: "text",
                  placeholder: t("profile.namePlaceholder", {
                    name: currentAvatar === "sloth" ? "Flash" : "Aren",
                  }),
                  value: currentName,
                },
              ]}
              buttons={[
                {
                  text: t("ui.cancel"),
                  role: "cancel",
                  handler: () => setIsEditingName(false),
                },
                {
                  text: t("ui.save"),
                  handler: (data) => handleSaveName(data.name),
                },
              ]}
            />

            <div className="xp-status-container">
              <div className="xp-labels">
                <span>{t("profile.lvl")} {stats.level}</span>
                <span>{t("profile.friendshipLevel")}: {stats.xp}</span>
              </div>
              <IonProgressBar value={xpPercentage} className="xp-progress-bar"></IonProgressBar>
            </div>
          </div>

          <div className="profile-stats-deck">
            <div className="stat-item-premium blue">
              <div className="stat-icon-circle">
                <IonIcon icon={trophyOutline} />
              </div>
              <div className="stat-info">
                <span className="stat-num">{stats.wins}</span>
                <span className="stat-lbl">{t("profile.wins")}</span>
              </div>
            </div>
            <div className="stat-item-premium fire">
              <div className="stat-icon-circle">
                <IonIcon icon={flame} />
              </div>
              <div className="stat-info">
                <span className="stat-num">{stats.streak}</span>
                <span className="stat-lbl">{t("profile.streak")}</span>
              </div>
            </div>
            <div className="stat-item-premium green">
              <div className="stat-icon-circle">
                <IonIcon icon={shieldCheckmark} />
              </div>
              <div className="stat-info">
                <span className="stat-num">{stats.accuracy}%</span>
                <span className="stat-lbl">{t("profile.accuracy")}</span>
              </div>
            </div>
          </div>

          <div className="badges-section-premium">
            <div
              className="badges-header clickable"
              onClick={() => router.push("/achievements")}
            >
              <h3>
                <IonIcon icon={ribbonOutline} /> {t("profile.badges")}
              </h3>
              <div className="badges-header-right">
                <span className="badges-count">
                  {badges.filter((b) => b.unlocked).length}/{badges.length}
                </span>
                <IonIcon icon={arrowForward} className="header-arrow" />
              </div>
            </div>

            <div className="badges-grid-premium">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`badge-card-premium ${badge.unlocked ? "unlocked" : "locked"} ${badge.rarity}`}
                >
                  <div className="badge-shine"></div>
                  <div className="badge-icon-premium">{badge.icon}</div>
                  <div className="badge-name">{badge.name}</div>
                </div>
              ))}
            </div>
          </div>
        </PageTransition>
      </IonContent>
    </IonPage>
  );
};

export default StudentProfile;
