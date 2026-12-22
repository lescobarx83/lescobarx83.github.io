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
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  homeOutline,
  homeSharp,
  peopleOutline,
  peopleSharp,
  createOutline,
  createSharp,
  documentTextOutline,
  settingsOutline,
  settingsSharp,
  helpCircleOutline,
  helpCircleSharp,
  exitOutline,
  exitSharp,
  clipboardOutline,
  glassesOutline,
  sparklesOutline,
  playCircleOutline,
} from "ionicons/icons";
import { getUserData } from "../utils/userUtils";
import { subscribeDbHydration } from "../services/localDb";
import "./ProfessorSidebar.css";

interface AppPage {
  url: string;
  iosIcon: string;
  mdIcon: string;
  titleKey: string;
}

const ProfessorSidebar: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const location = useLocation();
  const { t } = useTranslation();
  const [currentUser, setCurrentUser] = useState(() => getUserData());

  useEffect(() => {
    const sync = () => setCurrentUser(getUserData());
    sync();
    return subscribeDbHydration(sync);
  }, [location.pathname]);

  const appPages: AppPage[] = [
    {
      titleKey: "professor.sidebar.mainMenu",
      url: "/page/professor",
      iosIcon: homeOutline,
      mdIcon: homeSharp,
    },
    {
      titleKey: "professor.sidebar.students",
      url: "/student-section",
      iosIcon: peopleOutline,
      mdIcon: peopleSharp,
    },
    {
      titleKey: "professor.sidebar.createSection",
      url: "/class-creation",
      iosIcon: createOutline,
      mdIcon: createSharp,
    },
    {
      titleKey: "professor.sidebar.createTask",
      url: "/create-task",
      iosIcon: clipboardOutline,
      mdIcon: clipboardOutline,
    },
    {
      titleKey: "professor.sidebar.quizGenerator",
      url: "/page/ai-quiz-generator",
      iosIcon: sparklesOutline,
      mdIcon: sparklesOutline,
    },
    {
      titleKey: "professor.sidebar.startLiveClass",
      url: "/start-class-session",
      iosIcon: playCircleOutline,
      mdIcon: playCircleOutline,
    },
    {
      titleKey: "professor.sidebar.teacherAdmin",
      url: "/teacher-admin",
      iosIcon: documentTextOutline,
      mdIcon: documentTextOutline,
    },
  ];

  const settingsPages: AppPage[] = [
    {
      titleKey: "professor.sidebar.settings",
      url: "/professor-settings",
      iosIcon: settingsOutline,
      mdIcon: settingsSharp,
    },
    {
      titleKey: "professor.sidebar.help",
      url: "/help",
      iosIcon: helpCircleOutline,
      mdIcon: helpCircleSharp,
    },
    {
      titleKey: "professor.sidebar.logout",
      url: "/login",
      iosIcon: exitOutline,
      mdIcon: exitSharp,
    },
  ];

  const displayName = currentUser.lastName
    ? `${currentUser.name} ${currentUser.lastName}`
    : currentUser.name;

  return (
    <IonMenu contentId="main" id="professor-menu">
      <IonContent>
        <div className="professor-menu-header">
          <div className="teacher-avatar-large">
            <IonIcon icon={glassesOutline} />
          </div>
          <div className="teacher-info-column">
            <IonLabel className="teacher-name">{displayName}</IonLabel>
            <IonNote className="teacher-email">{currentUser.email}</IonNote>
            <IonNote className="teacher-username">@{currentUser.username}</IonNote>
            <IonNote className="teacher-role">
              {t("professor.sidebar.professorRole")}
            </IonNote>
          </div>
        </div>

        <IonList id="prof-main-list" lines="none">
          <IonListHeader>{t("professor.sidebar.teaching")}</IonListHeader>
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

        <IonList id="prof-settings-list" lines="none">
          <IonListHeader>{t("professor.sidebar.account")}</IonListHeader>
          {settingsPages.map((appPage, index) => {
            const isLogout = appPage.url === "/login";
            return (
              <IonMenuToggle key={index} autoHide={false}>
                <IonItem
                  className={location.pathname === appPage.url ? "selected" : ""}
                  routerLink={appPage.url}
                  routerDirection="none"
                  lines="none"
                  detail={false}
                  onClick={isLogout ? onLogout : undefined}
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

        <div className="professor-menu-footer">
          <IonNote className="app-version">ArenAI v1.0.0</IonNote>
        </div>
      </IonContent>
    </IonMenu>
  );
};

export default ProfessorSidebar;
