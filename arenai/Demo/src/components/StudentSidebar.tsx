import React, { useEffect, useState } from "react";
import {
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonMenu,
  IonMenuToggle,
  IonNote,
} from "@ionic/react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import {
  homeOutline,
  homeSharp,
  schoolOutline,
  schoolSharp,
  trophyOutline,
  trophySharp,
  ribbonOutline,
  ribbonSharp,
  happyOutline,
  happySharp,
  cartOutline,
  cartSharp,
  settingsOutline,
  settingsSharp,
  helpCircleOutline,
  helpCircleSharp,
  exitOutline,
  exitSharp,
  peopleOutline,
  peopleSharp,
  analyticsOutline,
  timeOutline,
  americanFootballOutline,
  americanFootballSharp,
  personOutline,
  personSharp,
  medalOutline,
  medalSharp,
  sparklesOutline,
  sparklesSharp,
} from "ionicons/icons";
import { AppPage } from "../types/user";
import { getUserData } from "../utils/userUtils";
import AnimatedMascot from "./AnimatedMascot";
import { useAvatar } from "../context/AvatarContext";
import { localDb, subscribeDbHydration } from "../services/localDb";
import "./StudentSidebar.css";

const appPages: AppPage[] = [
  {
    titleKey: "sidebar.mainMenu",
    url: "/page/student",
    iosIcon: homeOutline,
    mdIcon: homeSharp,
  },
  {
    titleKey: "sidebar.chat",
    url: "/chat",
    iosIcon: schoolOutline,
    mdIcon: schoolSharp,
  },
  {
    titleKey: "sidebar.quiz",
    url: "/quiz",
    iosIcon: trophyOutline,
    mdIcon: trophySharp,
  },
  {
    titleKey: "sidebar.personalityQuiz",
    url: "/personality-quiz",
    iosIcon: happyOutline,
    mdIcon: happySharp,
  },
  {
    titleKey: "sidebar.leaderboard",
    url: "/leaderboard",
    iosIcon: ribbonOutline,
    mdIcon: ribbonSharp,
  },
  {
    titleKey: "sidebar.battle",
    url: "/battlelobby",
    iosIcon: americanFootballOutline,
    mdIcon: americanFootballSharp,
  },
  {
    titleKey: "sidebar.shop",
    url: "/shop",
    iosIcon: cartOutline,
    mdIcon: cartSharp,
  },
  {
    titleKey: "sidebar.clan",
    url: "/clan",
    iosIcon: peopleOutline,
    mdIcon: peopleSharp,
  },
  {
    titleKey: "sidebar.achievements",
    url: "/achievements",
    iosIcon: medalOutline,
    mdIcon: medalSharp,
  },
  {
    titleKey: "sidebar.companionDeck",
    url: "/character-detail",
    iosIcon: sparklesOutline,
    mdIcon: sparklesSharp,
  },
];

const settingsPages: AppPage[] = [
  {
    titleKey: "sidebar.profile",
    url: "/profile",
    iosIcon: personOutline,
    mdIcon: personSharp,
  },
  {
    titleKey: "sidebar.settings",
    url: "/settings",
    iosIcon: settingsOutline,
    mdIcon: settingsSharp,
  },
  {
    titleKey: "sidebar.help",
    url: "/help",
    iosIcon: helpCircleOutline,
    mdIcon: helpCircleSharp,
  },
  {
    titleKey: "sidebar.logout",
    url: "/login",
    iosIcon: exitOutline,
    mdIcon: exitSharp,
  },
];

interface StudentSidebarProps {
  onLogout: () => void;
}

function calcularIndiceUtilizacion({
  tiempoDeUso,
  actividadesCompletadas,
}: {
  tiempoDeUso: number;
  actividadesCompletadas: number;
}) {
  const usoLog = Math.log1p(tiempoDeUso) * 15;
  const actividadesPeso = Math.pow(actividadesCompletadas, 1.5) * 6;
  const bonus =
    (tiempoDeUso > 60 ? 10 : 0) + (actividadesCompletadas >= 5 ? 8 : 0);
  return Math.round(usoLog + actividadesPeso + bonus);
}

const META_DIARIA = 100;

const StudentSidebar: React.FC<StudentSidebarProps> = ({ onLogout }) => {
  const { t } = useTranslation();
  const { getAvatarAssets } = useAvatar();
  const avatarAssets = getAvatarAssets();
  const location = useLocation();

  const [currentUser, setCurrentUser] = useState(() => getUserData());
  const [tiempoDeUso, setTiempoDeUso] = useState<number>(12);
  const [actividadesCompletadas, setActividadesCompletadas] = useState<number>(3);
  const [storedUtilIndex, setStoredUtilIndex] = useState<number>(82);
  const [showFormulaInfo, setShowFormulaInfo] = useState(false);

  const syncStats = () => {
    setCurrentUser(getUserData());
    const uid = localDb.getActiveUserId();
    const prof = localDb.getStudentProfile(uid);
    const activities = Math.max(
      1,
      (prof.battlesPlayed || 0) + (prof.quizzesCompleted || 0)
    );
    setActividadesCompletadas(activities);
    setStoredUtilIndex(prof.utilizationIndex || 50);
  };

  useEffect(() => {
    syncStats();
    const unsub = subscribeDbHydration(syncStats);
    const interval = setInterval(() => {
      setTiempoDeUso((prev) => prev + 1);
    }, 60000);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [location.pathname]);

  const handleLogout = () => {
    onLogout();
  };

  const calculatedIndex = calcularIndiceUtilizacion({
    tiempoDeUso,
    actividadesCompletadas,
  });
  const indiceUtilizacion = Math.max(storedUtilIndex, Math.min(100, calculatedIndex));
  const progreso = Math.min(100, Math.round((indiceUtilizacion / META_DIARIA) * 100));

  return (
    <IonMenu contentId="main" id="student-menu">
      <IonContent>
        <div className="student-menu-header">
          <div
            className="sidebar-mascot-wrapper"
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: "5px",
              marginLeft: "0",
            }}
          >
            <AnimatedMascot
              openSrc={avatarAssets.open}
              closedSrc={avatarAssets.closed}
              winkSrc={avatarAssets.wink}
              className="sidebar-mascot-img"
              style={{ width: "120px", height: "120px", objectFit: "contain" }}
            />
          </div>
          <div className="student-info">
            <div className="student-details">
              <IonLabel className="student-name">{currentUser.name}</IonLabel>
              <IonNote className="student-email">{currentUser.email}</IonNote>
              <IonNote className="student-username">@{currentUser.username}</IonNote>
              <IonNote className="student-role">{t("sidebar.student")}</IonNote>
            </div>
          </div>
        </div>

        <IonList id="main-list" lines="none">
          <IonListHeader>{t("sidebar.learning")}</IonListHeader>
          {appPages.map((appPage, index) => (
            <IonMenuToggle key={index} autoHide={false}>
              <IonItem
                className={location.pathname === appPage.url ? "selected" : ""}
                routerLink={appPage.url}
                routerDirection="none"
                lines="none"
                detail={false}
              >
                <IonIcon
                  aria-hidden="true"
                  slot="start"
                  ios={appPage.iosIcon}
                  md={appPage.mdIcon}
                />
                <IonLabel>{t(appPage.titleKey)}</IonLabel>
              </IonItem>
            </IonMenuToggle>
          ))}
        </IonList>

        <IonList id="settings-list" lines="none">
          <IonListHeader>{t("sidebar.account")}</IonListHeader>
          {settingsPages.map((appPage, index) => {
            const isLogout = appPage.titleKey === "sidebar.logout";
            return (
              <IonMenuToggle key={index} autoHide={false}>
                <IonItem
                  className={location.pathname === appPage.url ? "selected" : ""}
                  routerLink={appPage.url}
                  routerDirection="none"
                  lines="none"
                  detail={false}
                  onClick={isLogout ? handleLogout : undefined}
                >
                  <IonIcon
                    aria-hidden="true"
                    slot="start"
                    ios={appPage.iosIcon}
                    md={appPage.mdIcon}
                  />
                  <IonLabel>{t(appPage.titleKey)}</IonLabel>
                </IonItem>
              </IonMenuToggle>
            );
          })}
        </IonList>

        <div className="sidebar-usage-info">
          <div className="usage-row">
            <IonIcon icon={analyticsOutline} className="usage-icon" />
            <span className="usage-label">{t("sidebar.utilizationIndex")}</span>
            <span className="usage-value">{indiceUtilizacion}</span>
            <button
              className="usage-help-btn"
              aria-label={t("sidebar.howCalculated")}
              onClick={() => setShowFormulaInfo(true)}
              tabIndex={0}
            >
              <IonIcon icon={helpCircleOutline} />
            </button>
          </div>
          <div className="usage-progress-bar">
            <div className="usage-progress-inner" style={{ width: `${progreso}%` }} />
          </div>
          <div className="usage-progress-label"></div>
          <div className="usage-row">
            <IonIcon icon={timeOutline} className="usage-icon" />
            <span className="usage-label">{t("sidebar.timeUsed")}</span>
            <span className="usage-value">{tiempoDeUso} min</span>
          </div>
          {showFormulaInfo && (
            <div
              className="usage-formula-tooltip"
              onClick={() => setShowFormulaInfo(false)}
            >
              <strong>{t("sidebar.formulaTitle")}</strong>
              <div>
                {t("sidebar.formulaBody")}
                <br />
                <br />
                <b>{t("sidebar.formulaBonus")}</b>
                <br />
                <b>{t("sidebar.formulaGoal", { goal: META_DIARIA })}</b>
                <br />
                <b>{t("sidebar.formulaProgress")}</b>
              </div>
              <div className="usage-formula-close">{t("sidebar.close")}</div>
            </div>
          )}
        </div>

        <div className="student-menu-footer">
          <IonNote className="app-version">ArenAI v1.0.0</IonNote>
        </div>
      </IonContent>
    </IonMenu>
  );
};

export default StudentSidebar;
