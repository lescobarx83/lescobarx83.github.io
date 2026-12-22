import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  IonPage,
  IonContent,
  IonIcon,
  useIonRouter,
  useIonViewWillEnter,
  IonAccordion,
  IonAccordionGroup,
  IonItem,
  IonLabel,
  IonModal,
  IonToast,
} from "@ionic/react";
import {
  flame,
  trophyOutline,
  pencilOutline,
  checkmarkCircle,
  ribbonOutline,
  chevronForwardOutline,
  statsChartOutline,
  schoolOutline,
  rocketOutline,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";
import StudentHeader from "../components/StudentHeader";
import AnimatedMascot from "../components/AnimatedMascot";
import { useAvatar } from "../context/AvatarContext";
import {
  useProfilePicture,
  PROFILE_PICTURES,
} from "../context/ProfilePictureContext";
import PageTransition from "../components/PageTransition";
import { getUserData } from "../utils/userUtils";
import {
  localDb,
  subscribeDbHydration,
  StoredTopicScore,
} from "../services/localDb";
import { studentService } from "../services/studentService";
import { getSubjectKey, SUBJECT_OPTIONS } from "../utils/subjectUtils";
import "./StudentProfile.css";

export interface ProfileSubjectStats {
  subjectKey: string;
  translationKey: string;
  topicsAssessed: number;
  mastery: number;
  highestScore: number;
  topicsMastered: number;
}

function normalizeSubjectName(raw?: string): string {
  const s = String(raw || "").trim();
  if (s === "SocialStudies" || s.toLowerCase() === "social studies") {
    return "Social Studies";
  }
  return s;
}

function deriveSubjectStats(userScores: StoredTopicScore[]): ProfileSubjectStats[] {
  return SUBJECT_OPTIONS.map((subjectKey) => {
    const rows = userScores.filter(
      (r) =>
        normalizeSubjectName(r.subject_name).toLowerCase() ===
        subjectKey.toLowerCase()
    );
    const validScores = rows
      .map((r) => Number(r.score))
      .filter((n) => Number.isFinite(n));
    const topicsAssessed = validScores.length;
    const mastery =
      topicsAssessed > 0
        ? Math.round(
            validScores.reduce((acc, v) => acc + v, 0) / topicsAssessed
          )
        : 0;
    const highestScore =
      topicsAssessed > 0 ? Math.round(Math.max(...validScores)) : 0;
    const topicsMastered = validScores.filter((v) => v >= 80).length;

    return {
      subjectKey,
      translationKey: getSubjectKey(subjectKey),
      topicsAssessed,
      mastery,
      highestScore,
      topicsMastered,
    };
  });
}

const StudentProfile: React.FC = () => {
  const { t } = useTranslation();
  const router = useIonRouter();
  const { currentAvatar, getAvatarAssets } = useAvatar();
  const avatarAssets = getAvatarAssets();
  const { currentProfilePic, setProfilePic, getProfilePicPath } =
    useProfilePicture();

  const [currentUser, setCurrentUser] = useState(() => getUserData());
  const [userScores, setUserScores] = useState<StoredTopicScore[]>([]);
  const [stats, setStats] = useState({
    level: 1,
    xp: 0,
    currentLevelFloorXp: 0,
    nextLevelXp: 300,
    streak: 0,
    wins: 0,
    winRate: 0,
    avgMastery: 0,
  });
  const [showPicturePicker, setShowPicturePicker] = useState(false);
  const [showUpdatedToast, setShowUpdatedToast] = useState(false);

  const loadProfileData = useCallback(async () => {
    setCurrentUser(getUserData());
    const db = localDb.getDb();
    const uid = localDb.getActiveUserId();
    const strictScores = db.studentProgressMap
      ? (db.studentProgressMap[String(uid)] ?? [])
      : (db.topicScores || []).filter((r) => Number(r.id_user) === Number(uid));
    setUserScores(strictScores);

    const live = await studentService.getStudentStats();
    const xp = Math.max(0, Math.round(live.points));
    const level = Math.max(1, Math.floor(xp / 300) + 1);
    const currentLevelFloorXp = (level - 1) * 300;
    const nextLevelXp = level * 300;

    setStats({
      level,
      xp,
      currentLevelFloorXp,
      nextLevelXp,
      streak: live.streak,
      wins: live.battlesWon ?? 0,
      winRate: live.winRate ?? 0,
      avgMastery: live.overallPerformance ?? 0,
    });
  }, []);

  useEffect(() => {
    loadProfileData();
    return subscribeDbHydration(loadProfileData);
  }, [loadProfileData]);

  useIonViewWillEnter(() => {
    loadProfileData();
  });

  const subjectStats = useMemo(
    () => deriveSubjectStats(userScores),
    [userScores]
  );
  const assessedSubjects = useMemo(
    () => subjectStats.filter((s) => s.topicsAssessed > 0),
    [subjectStats]
  );
  const bestSubject = useMemo(
    () =>
      assessedSubjects.reduce<ProfileSubjectStats | null>((best, curr) => {
        if (!best) return curr;
        if (curr.mastery !== best.mastery) {
          return curr.mastery > best.mastery ? curr : best;
        }
        if (curr.topicsAssessed !== best.topicsAssessed) {
          return curr.topicsAssessed > best.topicsAssessed ? curr : best;
        }
        return curr.highestScore > best.highestScore ? curr : best;
      }, null),
    [assessedSubjects]
  );

  const xpFillPct = Math.max(
    0,
    Math.min(
      100,
      Math.round(((stats.xp - stats.currentLevelFloorXp) / 300) * 100)
    )
  );

  const hasHighMath = userScores.some(
    (s) => s.subject_name === "Math" && Number(s.score) >= 85
  );
  const hasHighScience = userScores.some(
    (s) => s.subject_name === "Science" && Number(s.score) >= 75
  );
  const badges = [
    {
      id: "math_wizard",
      name: t("profile.badgeItems.math_wizard"),
      icon: "📐",
      unlocked: hasHighMath,
    },
    {
      id: "science_whiz",
      name: t("profile.badgeItems.science_whiz"),
      icon: "🧬",
      unlocked: hasHighScience,
    },
    {
      id: "early_bird",
      name: t("profile.badgeItems.early_bird"),
      icon: "🌅",
      unlocked: !currentUser.first_login,
    },
    {
      id: "streak_master",
      name: t("profile.badgeItems.streak_master"),
      icon: "🔥",
      unlocked: stats.streak >= 5,
    },
    {
      id: "quiz_master",
      name: t("profile.badgeItems.quiz_master"),
      icon: "🏆",
      unlocked: stats.wins >= 10,
    },
    {
      id: "bookworm",
      name: t("profile.badgeItems.bookworm"),
      icon: "📚",
      unlocked: userScores.length >= 4,
    },
  ];
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const displayName = currentUser.lastName
    ? `${currentUser.name} ${currentUser.lastName}`
    : currentUser.name;
  const activeCompanionLabel =
    currentAvatar === "sloth" ? t("avatars.sloth") : t("avatars.capybara");

  const handleSelectPicture = (picId: string) => {
    setProfilePic(picId);
    setShowPicturePicker(false);
    setShowUpdatedToast(true);
  };

  return (
    <IonPage className="profile-page-premium">
      <StudentHeader pageTitle="sidebar.profile" showNotch={false} />

      <IonContent className="student-page-content profile-content-premium">
        <PageTransition>
          <div className="profile-hero-card">
            <div className="profile-bg-pattern" aria-hidden="true" />

            <div className="avatar-section-centered">
              <button
                type="button"
                className="avatar-picker-trigger"
                onClick={() => setShowPicturePicker(true)}
                aria-label={t("profile.changePictureAria")}
              >
                <img
                  src={getProfilePicPath()}
                  alt={t("profile.pictureAlt", { name: displayName })}
                  className="main-avatar-img"
                />
                <span className="edit-icon-badge" aria-hidden="true">
                  <IonIcon icon={pencilOutline} />
                </span>
              </button>
            </div>

            <div className="player-identity-centered">
              <h1>{displayName}</h1>
              <div className="identity-meta-row">
                <span className="identity-level-pill">
                  {t("profile.levelBadge", { level: stats.level })}
                </span>
                <span className="identity-handle">@{currentUser.username}</span>
              </div>

              <div className="xp-progress-container">
                <div
                  className="xp-progress-bar"
                  role="progressbar"
                  aria-valuenow={stats.xp}
                  aria-valuemin={stats.currentLevelFloorXp}
                  aria-valuemax={stats.nextLevelXp}
                  aria-label={t("profile.xpProgressAria")}
                >
                  <div
                    className="xp-progress-fill"
                    style={{ width: `${xpFillPct}%` }}
                  />
                </div>
                <div className="xp-text-detail">
                  {t("profile.xpProgressText", {
                    current: stats.xp,
                    next: stats.nextLevelXp,
                  })}
                </div>
              </div>
            </div>

            <div className="quick-stats-scroll">
              <div className="quick-stat-item">
                <div className="qs-icon fire" aria-hidden="true">
                  <IonIcon icon={flame} />
                </div>
                <div className="qs-data">
                  <span className="qs-value">{stats.streak}</span>
                  <span className="qs-label">{t("profile.streak")}</span>
                </div>
              </div>

              <div className="quick-stat-item">
                <div className="qs-icon blue" aria-hidden="true">
                  <IonIcon icon={trophyOutline} />
                </div>
                <div className="qs-data">
                  <span className="qs-value">{stats.wins}</span>
                  <span className="qs-label">{t("profile.wins")}</span>
                </div>
              </div>

              <div className="quick-stat-item">
                <div className="qs-icon purple" aria-hidden="true">
                  <IonIcon icon={statsChartOutline} />
                </div>
                <div className="qs-data">
                  <span className="qs-value">{stats.winRate}%</span>
                  <span className="qs-label">{t("profile.winRate")}</span>
                </div>
              </div>

              <div className="quick-stat-item">
                <div className="qs-icon gold" aria-hidden="true">
                  <IonIcon icon={schoolOutline} />
                </div>
                <div className="qs-data">
                  <span className="qs-value">{stats.avgMastery}%</span>
                  <span className="qs-label">{t("profile.avgMastery")}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="profile-content-container">
            {bestSubject ? (
              <div className="stats-highlight-card stat-card-gold">
                <div className="highlight-icon glass-bg" aria-hidden="true">
                  <IonIcon icon={trophyOutline} />
                </div>
                <div className="highlight-info">
                  <span className="highlight-label">
                    {t("profile.stats.bestSubject")}
                  </span>
                  <span className="highlight-value">
                    {t(bestSubject.translationKey)}
                  </span>
                  <span className="highlight-sub">
                    {t("profile.stats.averageDetail", {
                      score: bestSubject.mastery,
                    })}
                  </span>
                </div>
                <span className="highlight-badge">
                  {t("profile.stats.topicsCount", {
                    count: bestSubject.topicsAssessed,
                  })}
                </span>
              </div>
            ) : (
              <div className="stats-highlight-card stat-card-empty">
                <div className="highlight-icon" aria-hidden="true">
                  <IonIcon icon={rocketOutline} />
                </div>
                <div className="highlight-info">
                  <span className="highlight-label">
                    {t("profile.stats.bestSubject")}
                  </span>
                  <span className="highlight-value">
                    {t("profile.stats.emptyBestTitle")}
                  </span>
                  <span className="highlight-sub">
                    {t("profile.stats.emptyBestDesc")}
                  </span>
                </div>
                <button
                  type="button"
                  className="empty-cta-btn"
                  onClick={() => router.push("/quiz")}
                >
                  {t("profile.stats.startQuizCta")}
                </button>
              </div>
            )}

            <IonAccordionGroup
              className="parent-category-accordion"
              value="subjects-category"
            >
              <IonAccordion
                value="subjects-category"
                className="parent-accordion-card"
              >
                <IonItem slot="header" lines="none" className="category-header">
                  <div className="category-header-content">
                    <span className="category-title">
                      {t("profile.stats.learningStats")}
                    </span>
                    <span className="category-badge">
                      {assessedSubjects.length}/{subjectStats.length}
                    </span>
                  </div>
                </IonItem>

                <div slot="content" className="category-content">
                  <IonAccordionGroup className="subject-accordion-group">
                    {subjectStats.map((stat) => (
                      <IonAccordion
                        key={stat.subjectKey}
                        value={stat.subjectKey}
                        className="subject-accordion"
                      >
                        <IonItem
                          slot="header"
                          lines="none"
                          className="accordion-header-item"
                        >
                          <IonLabel>
                            <div className="ms-top-header">
                              <span className="ms-subject-title">
                                {t(stat.translationKey)}
                              </span>
                              <span className="ms-score-badge">
                                {stat.topicsAssessed > 0
                                  ? `${stat.mastery}%`
                                  : "—"}
                              </span>
                            </div>
                            <div className="mini-progress-bar">
                              <div
                                className="mini-progress-fill"
                                style={{ width: `${stat.mastery}%` }}
                              />
                            </div>
                          </IonLabel>
                        </IonItem>

                        <div slot="content" className="accordion-content">
                          <div className="stat-detail-row">
                            <div className="sd-item">
                              <span className="sd-val">
                                {stat.topicsAssessed}
                              </span>
                              <span className="sd-lbl">
                                {t("profile.stats.topicsAssessed")}
                              </span>
                            </div>
                            <div className="sd-item">
                              <span className="sd-val">
                                {stat.topicsAssessed > 0
                                  ? `${stat.mastery}%`
                                  : "—"}
                              </span>
                              <span className="sd-lbl">
                                {t("profile.stats.avgMastery")}
                              </span>
                            </div>
                            <div className="sd-item">
                              <span className="sd-val">
                                {stat.topicsAssessed > 0
                                  ? `${stat.highestScore}%`
                                  : "—"}
                              </span>
                              <span className="sd-lbl">
                                {t("profile.stats.highestScore")}
                              </span>
                            </div>
                          </div>
                        </div>
                      </IonAccordion>
                    ))}
                  </IonAccordionGroup>
                </div>
              </IonAccordion>
            </IonAccordionGroup>

            <div className="profile-shortcuts-grid">
              <button
                type="button"
                className="profile-shortcut-card companion-shortcut"
                onClick={() => router.push("/character-detail")}
              >
                <div className="shortcut-mascot-wrap" aria-hidden="true">
                  <AnimatedMascot
                    openSrc={avatarAssets.open}
                    closedSrc={avatarAssets.closed}
                    winkSrc={avatarAssets.wink}
                    className="shortcut-mascot-img"
                  />
                </div>
                <div className="shortcut-info">
                  <span className="shortcut-title">
                    {t("profile.companionCard.title")}
                  </span>
                  <span className="shortcut-sub">
                    {t("profile.companionCard.subtitle", {
                      companion: activeCompanionLabel,
                    })}
                  </span>
                </div>
                <IonIcon
                  icon={chevronForwardOutline}
                  className="shortcut-arrow"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                className="profile-shortcut-card achievements-shortcut"
                onClick={() => router.push("/achievements")}
              >
                <div className="shortcut-ach-top">
                  <div className="shortcut-ach-title-row">
                    <IonIcon
                      icon={ribbonOutline}
                      className="shortcut-ach-icon"
                      aria-hidden="true"
                    />
                    <span className="shortcut-title">
                      {t("profile.badges")}
                    </span>
                  </div>
                  <div className="shortcut-ach-meta">
                    <span className="category-badge">
                      {unlockedCount}/{badges.length}
                    </span>
                    <IonIcon
                      icon={chevronForwardOutline}
                      className="shortcut-arrow"
                      aria-hidden="true"
                    />
                  </div>
                </div>
                <span className="shortcut-sub">
                  {t("profile.achievementsCard.subtitle")}
                </span>
                <div className="compact-badges-row" aria-hidden="true">
                  {badges.map((badge) => (
                    <span
                      key={badge.id}
                      className={`compact-badge-chip ${
                        badge.unlocked ? "unlocked" : "locked"
                      }`}
                      title={badge.name}
                    >
                      {badge.icon}
                    </span>
                  ))}
                </div>
              </button>
            </div>
          </div>
        </PageTransition>
      </IonContent>

      <IonModal
        isOpen={showPicturePicker}
        onDidDismiss={() => setShowPicturePicker(false)}
        className="profile-pic-picker-modal"
      >
        <div className="picker-modal-content">
          <h2 className="picker-modal-title">{t("profile.choosePicture")}</h2>
          <div
            className="picker-grid"
            role="radiogroup"
            aria-label={t("profile.choosePicture")}
          >
            {PROFILE_PICTURES.map((pic) => {
              const isSelected = currentProfilePic === pic.id;
              return (
                <button
                  type="button"
                  key={pic.id}
                  role="radio"
                  aria-checked={isSelected}
                  className={`picker-item ${isSelected ? "selected" : ""}`}
                  onClick={() => handleSelectPicture(pic.id)}
                >
                  <div className="picker-img-wrap">
                    <img src={pic.path} alt={t(pic.nameKey)} />
                    {isSelected && (
                      <span className="selected-badge" aria-hidden="true">
                        <IonIcon icon={checkmarkCircle} />
                      </span>
                    )}
                  </div>
                  <span className="picker-item-name">{t(pic.nameKey)}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="picker-close-btn"
            onClick={() => setShowPicturePicker(false)}
          >
            {t("ui.cancel")}
          </button>
        </div>
      </IonModal>

      <IonToast
        isOpen={showUpdatedToast}
        onDidDismiss={() => setShowUpdatedToast(false)}
        message={t("profile.pictureUpdated")}
        duration={1800}
        color="success"
        icon={checkmarkCircle}
      />
    </IonPage>
  );
};

export default StudentProfile;
