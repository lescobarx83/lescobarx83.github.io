import React from "react";
import {
  IonHeader,
  IonToolbar,
  IonButtons,
  IonMenuButton,
  IonIcon,
} from "@ionic/react";
import { menu, arrowBack } from "ionicons/icons";
import { useTranslation } from "react-i18next";
import "./ProfessorHeader.css";

interface ProfessorHeaderProps {
  pageTitle?: string;
  skipTranslation?: boolean;
  showBackButton?: boolean;
  onBack?: () => void;
  notchContent?: React.ReactNode;
}

const ProfessorHeader: React.FC<ProfessorHeaderProps> = ({
  pageTitle,
  skipTranslation = false,
  showBackButton = false,
  onBack,
  notchContent,
}) => {
  const { t } = useTranslation();
  const subtitle = pageTitle
    ? skipTranslation
      ? pageTitle
      : t(pageTitle)
    : t("professor.dashboard.teacherLabel", "Professor");

  return (
    <IonHeader className="professor-header-container">
      <IonToolbar color="primary" className="professor-toolbar">
        <div className="ph-content">
          <IonButtons slot="start" className="ph-btn-group">
            {showBackButton && onBack ? (
              <button
                type="button"
                className="ph-icon-btn"
                onClick={onBack}
                aria-label={t("common.back", "Back")}
              >
                <IonIcon icon={arrowBack} />
              </button>
            ) : (
              <IonMenuButton className="ph-menu-btn">
                <IonIcon icon={menu} />
              </IonMenuButton>
            )}
          </IonButtons>

          <div className="ph-brand-container">
            <div className="ph-brand-name">ArenAI</div>
            <div className="ph-brand-sub">{subtitle}</div>
          </div>
        </div>
      </IonToolbar>
      {notchContent && (
        <div className="ph-notch-container">
          <div className="ph-notch">{notchContent}</div>
        </div>
      )}
    </IonHeader>
  );
};

export default ProfessorHeader;
