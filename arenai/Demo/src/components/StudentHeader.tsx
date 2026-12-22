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
import StudentMenu from "./StudentMenu";
import { getSubjectKey } from "../utils/subjectUtils";
import "./StudentHeader.css";

interface StudentHeaderProps {
  pageTitle?: string;
  showSubject?: boolean;
  selectedSubject?: string;
  onSubjectChange?: (subject: string) => void;
  showNotch?: boolean;
  showBackButton?: boolean;
  onBack?: () => void;
  notchContent?: React.ReactNode;
  skipTranslation?: boolean;
}

const StudentHeader: React.FC<StudentHeaderProps> = ({
  pageTitle,
  showSubject = false,
  selectedSubject = "Math",
  onSubjectChange,
  showNotch = true,
  showBackButton = false,
  onBack,
  notchContent,
  skipTranslation = false,
}) => {
  const { t } = useTranslation();

  const subtitle = pageTitle
    ? skipTranslation
      ? pageTitle
      : t(pageTitle)
    : t("sidebar.student");

  return (
    <IonHeader className="student-header-container">
      <IonToolbar color="primary" className="student-toolbar">
        <div className="sh-content">
          <IonButtons slot="start" className="sh-menu-btn-container">
            {showBackButton && onBack ? (
              <button
                type="button"
                className="sh-menu-btn sh-back-btn"
                onClick={onBack}
                aria-label={t("common.back", "Back")}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "inherit",
                  padding: "6px 10px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                <IonIcon icon={arrowBack} style={{ fontSize: "24px" }} />
              </button>
            ) : (
              <IonMenuButton className="sh-menu-btn">
                <IonIcon icon={menu} />
              </IonMenuButton>
            )}
          </IonButtons>
        </div>
      </IonToolbar>

      {/* Brand / Title - Moved outside Toolbar for Z-Index control */}
      <div className="sh-brand-container-absolute">
        <div className="sh-brand-name">ArenAI</div>
        <div className="sh-brand-sub">{subtitle}</div>
      </div>

      {/* Notch / Subject Pill - Moved outside Toolbar to avoid clipping */}
      {showNotch && (
        <div className="sh-notch-container">
          <div className="sh-notch">
            {notchContent ? (
              <div className="sh-custom-notch">{notchContent}</div>
            ) : showSubject ? (
              <div className="sh-subject-display">
                {onSubjectChange ? (
                  <StudentMenu
                    selectedSubject={t(getSubjectKey(selectedSubject))}
                    onSubjectChange={onSubjectChange}
                    variant="header"
                  />
                ) : (
                  <span className="sh-subject-text">
                    {t(getSubjectKey(selectedSubject))}
                  </span>
                )}
              </div>
            ) : (
              <div className="sh-notch-decoration"></div>
            )}
          </div>
        </div>
      )}
    </IonHeader>
  );
};

export default StudentHeader;
