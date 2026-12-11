import React, { useState } from "react";
import { useAvatar } from "../context/AvatarContext";
import {
  IonContent,
  IonPage,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonGrid,
  IonRow,
  IonCol,
  IonIcon,
  IonCard,
  IonCardContent,
} from "@ionic/react";
import { person, key, eye, eyeOff } from "ionicons/icons";
import { useHistory } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "./Login.css";
import { getApiUrl } from "../config/api";
import AnimatedMascot from "../components/AnimatedMascot";
import ThemeSelectionModal from "../components/ThemeSelectionModal";
import { Theme } from "../context/ThemeContext";

interface LoginProps {
  onLogin: (role: "professor" | "student", userData?: any) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const { t } = useTranslation();
  const { getAvatarAssets } = useAvatar();
  const avatarAssets = getAvatarAssets();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [pendingUser, setPendingUser] = useState<{
    role: "professor" | "student";
    data: any;
  } | null>(null);
  const history = useHistory();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    setIsLoading(true);

    if (!username.trim() || !password.trim()) {
      setError(t("login.missingCreds"));
      setIsLoading(false);
      return;
    }

    // Dev bypasses preserved for compatibility
    if (username === "student" && password === "test") {
      const dummyStudent = {
        id: 999,
        id_user: 999,
        username: "student",
        email: "student@test.com",
        role: "student",
        name: "Test Student",
        first_login: false,
      };
      localStorage.setItem("authToken", "dev-test-token-student");
      localStorage.setItem("userRole", "student");
      localStorage.setItem("userData", JSON.stringify(dummyStudent));
      completeLogin("student", dummyStudent, "/page/student");
      setIsLoading(false);
      return;
    }

    if (username === "professor" && password === "test") {
      const dummyProf = {
        id: 888,
        id_user: 888,
        username: "professor",
        email: "prof@test.com",
        role: "professor",
        name: "Test Professor",
      };
      localStorage.setItem("authToken", "dev-test-token-prof");
      localStorage.setItem("userRole", "professor");
      localStorage.setItem("userData", JSON.stringify(dummyProf));
      completeLogin("professor", dummyProf, "/page/professor");
      setIsLoading(false);
      return;
    }

    try {
      const resp = await fetch(getApiUrl("/api/auth/login"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ identifier: username, password }),
      });

      if (!resp.ok) {
        const errBody = await resp.json().catch(() => null);
        setError(errBody?.message || t("login.invalidCreds"));
        setIsLoading(false);
        return;
      }

      const data = await resp.json();

      if (data.token) {
        try {
          localStorage.setItem("authToken", data.token);
        } catch {
          // Ignore storage error
        }
      }

      const role = (data.user?.role ?? "student") as "professor" | "student";
      if (role === "student") {
        const isFirstLogin = !!data.user?.first_login;
        if (isFirstLogin) {
          localStorage.setItem("userRole", "student");
          setPendingUser({ role, data: data.user });
          setShowThemeModal(true);
          setIsLoading(false);
        } else {
          completeLogin(role, data.user, "/page/student");
          setIsLoading(false);
        }
      } else {
        completeLogin(role, data.user, "/page/professor");
        setIsLoading(false);
      }
    } catch (err) {
      console.error("Login error", err);
      setError(t("login.serverUnreachable"));
      setIsLoading(false);
    }
  };

  const completeLogin = (
    role: "professor" | "student",
    userData: any,
    targetPath?: string
  ) => {
    onLogin(role, userData);
    setUsername("");
    setPassword("");
    const redirectPath = targetPath || (role === "student" ? "/page/student" : "/page/professor");
    history.replace(redirectPath);
  };

  const handleThemeSelection = async (_theme: Theme) => {
    if (pendingUser) {
      setShowThemeModal(false);
      try {
        const token = localStorage.getItem("authToken");
        await fetch(
          getApiUrl(`/api/students/${pendingUser.data.id}/onboarding`),
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ first_login: true }),
          }
        );
      } catch (err) {
        console.error("Failed to update user onboarding status", err);
      }

      const updatedUser = { ...pendingUser.data, first_login: false };
      completeLogin(pendingUser.role, updatedUser, "/personality-quiz");
    }
  };

  const handleTeacherLogin = () => {
    history.push("/register");
  };

  const handleStudentRegister = () => {
    history.push("/register-student");
  };

  const handleForgotPassword = () => {
    setError("");
    const bridge = (window as any).__arenaiBridge;
    const msg = bridge?.recoverPassword
      ? bridge.recoverPassword()
      : t("login.serverUnreachable");
    setInfoMsg(msg);
  };

  return (
    <IonPage>
      <IonContent fullscreen class="login-content">
        <div className="login-container">
          <IonGrid>
            <IonRow class="ion-justify-content-center">
              <IonCol size="12" size-md="8" size-lg="6" size-xl="4">
                <div className="brand-section">
                  <IonText>
                    <h1 className="brand-title">Aren AI</h1>
                  </IonText>
                  <div className="logo-container">
                    <AnimatedMascot
                      openSrc={avatarAssets.open}
                      closedSrc={avatarAssets.closed}
                      winkSrc={avatarAssets.wink}
                      className="logo-image"
                    />
                  </div>
                  <IonText>
                    <p className="brand-subtitle">{t("login.subtitle")}</p>
                  </IonText>
                </div>

                <IonCard className="login-card">
                  <IonCardContent>
                    <form onSubmit={handleLogin}>
                      {error && (
                        <div
                          className="error-message"
                          style={{
                            color: "#dc2626",
                            textAlign: "center",
                            marginBottom: "15px",
                            fontSize: "0.9rem",
                            fontWeight: 600,
                          }}
                        >
                          {error}
                        </div>
                      )}
                      {infoMsg && (
                        <div
                          className="info-message"
                          style={{
                            color: "var(--ion-color-primary)",
                            textAlign: "center",
                            marginBottom: "15px",
                            fontSize: "0.85rem",
                            lineHeight: 1.4,
                          }}
                        >
                          {infoMsg}
                        </div>
                      )}

                      <div className="input-section">
                        <IonText>
                          <h3 className="input-label">{t("login.username")}</h3>
                        </IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={person} slot="start" className="input-icon" />
                          <IonInput
                            type="text"
                            placeholder={t("login.usernamePlaceholder")}
                            value={username}
                            onIonInput={(e) => setUsername(e.detail.value!)}
                            className="custom-input"
                            required
                          />
                        </IonItem>
                      </div>

                      <div className="input-section">
                        <IonText>
                          <h3 className="input-label">{t("login.password")}</h3>
                        </IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={key} slot="start" className="input-icon" />
                          <IonInput
                            type={showPassword ? "text" : "password"}
                            placeholder={t("login.passwordPlaceholder")}
                            value={password}
                            onIonInput={(e) => setPassword(e.detail.value!)}
                            className="custom-input"
                            required
                          />
                          <IonButton
                            fill="clear"
                            slot="end"
                            className="password-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            <IonIcon icon={showPassword ? eyeOff : eye} />
                          </IonButton>
                        </IonItem>
                      </div>

                      <div className="forgot-password-section">
                        <IonButton
                          fill="clear"
                          className="forgot-password-link"
                          onClick={handleForgotPassword}
                        >
                          {t("login.forgotPassword")}
                        </IonButton>
                      </div>
                    </form>
                  </IonCardContent>
                </IonCard>

                <div className="buttons-container">
                  <IonButton
                    type="submit"
                    expand="block"
                    className="login-button"
                    onClick={handleLogin}
                    disabled={isLoading}
                  >
                    {isLoading ? t("login.loggingIn") : t("login.loginBtn")}
                  </IonButton>

                  <IonButton
                    expand="block"
                    fill="outline"
                    className="teacher-button"
                    onClick={handleTeacherLogin}
                    disabled={isLoading}
                  >
                    {t("login.areYouTeacher")}
                  </IonButton>

                  <IonButton
                    expand="block"
                    fill="outline"
                    className="teacher-button"
                    onClick={handleStudentRegister}
                    disabled={isLoading}
                    style={{ marginTop: 8 }}
                  >
                    {t("login.areYouStudent")}
                  </IonButton>
                </div>
              </IonCol>
            </IonRow>
          </IonGrid>
        </div>
      </IonContent>

      <ThemeSelectionModal
        isOpen={showThemeModal}
        onDismiss={() => setShowThemeModal(false)}
        onThemeSelected={handleThemeSelection}
      />
    </IonPage>
  );
};

export default Login;
