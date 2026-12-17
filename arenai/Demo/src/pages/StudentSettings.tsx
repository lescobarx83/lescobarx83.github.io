import React from "react";
import { useSound } from "../context/SoundContext";
import {
  IonContent,
  IonPage,
  IonList,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonButton,
  IonToggle,
} from "@ionic/react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";
import StudentHeader from "../components/StudentHeader";
import PageTransition from "../components/PageTransition";
import "./StudentSettings.css";

const StudentSettings: React.FC = () => {
  const { theme, isDark, setTheme, setDarkMode, availableThemes } = useTheme();
  const { t, i18n } = useTranslation();
  const { isMuted, toggleMute } = useSound();

  const handleThemeChange = (e: CustomEvent) => {
    setTheme(e.detail.value);
  };

  const handleLanguageChange = (e: CustomEvent) => {
    const lang = String(e.detail.value || "en");
    i18n.changeLanguage(lang);
    try {
      localStorage.setItem("i18nextLng", lang);
      if (lang === "en" || lang === "es") {
        localStorage.setItem("portfolio_lang", lang);
      }
      document.documentElement.setAttribute("lang", lang);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <IonPage>
      <StudentHeader pageTitle="settings.title" showNotch={false} />

      <IonContent className="student-page-content student-settings-content">
        <PageTransition variant="fade">
          <IonList inset>
            <IonItem>
              <IonLabel>{isDark ? (i18n.language?.startsWith("es") ? "Modo Oscuro" : "Dark Mode") : (i18n.language?.startsWith("es") ? "Modo Claro / Oscuro" : "Dark Mode")}</IonLabel>
              <IonToggle
                checked={isDark}
                onIonChange={(e) => setDarkMode(!!e.detail.checked)}
              />
            </IonItem>

            <IonItem>
              <IonLabel>{t("settings.theme")}</IonLabel>
              <IonSelect value={theme} onIonChange={handleThemeChange}>
                {availableThemes.map((themeName) => (
                  <IonSelectOption key={themeName} value={themeName}>
                    {themeName === "original-alter"
                      ? "Dark (Obsidian)"
                      : themeName.charAt(0).toUpperCase() + themeName.slice(1)}
                  </IonSelectOption>
                ))}
              </IonSelect>
            </IonItem>

            <IonItem>
              <IonLabel>{t("settings.language")}</IonLabel>
              <IonSelect
                value={(i18n.language || "en").split("-")[0]}
                onIonChange={handleLanguageChange}
              >
                <IonSelectOption value="en">English</IonSelectOption>
                <IonSelectOption value="es">Español</IonSelectOption>
                <IonSelectOption value="zh">中文</IonSelectOption>
              </IonSelect>
            </IonItem>

            <IonItem>
              <IonLabel>{t("settings.sounds")}</IonLabel>
              <IonToggle checked={!isMuted} onIonChange={toggleMute} />
            </IonItem>
          </IonList>

          <div className="theme-preview-section">
            <h2>{t("settings.themePreview")}</h2>
            <p>{t("settings.previewDesc")}</p>

            <div className="preview-container">
              <h1 style={{ color: "var(--ion-color-primary)" }}>
                {t("settings.primaryTitle")}
              </h1>
              <p style={{ color: "var(--ion-text-color)" }}>
                {t("settings.standardText")}
              </p>

              <div className="button-group">
                <IonButton color="primary">{t("settings.primaryButton")}</IonButton>
                <IonButton color="secondary">{t("settings.secondaryButton")}</IonButton>
                <IonButton color="tertiary">{t("settings.tertiaryButton")}</IonButton>
              </div>

              <IonCard color="primary">
                <IonCardHeader>
                  <IonCardTitle>{t("settings.primaryCard")}</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>{t("settings.cardDesc")}</IonCardContent>
              </IonCard>

              <IonButton fill="outline">{t("settings.outlineButton")}</IonButton>

              <IonList>
                <IonItem>
                  <IonLabel>
                    <h2>{t("settings.listItem")}</h2>
                    <p>{t("settings.listDesc")}</p>
                  </IonLabel>
                </IonItem>
              </IonList>
            </div>
          </div>
        </PageTransition>
      </IonContent>
    </IonPage>
  );
};

export default StudentSettings;
