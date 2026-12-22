import {
  IonApp,
  IonRouterOutlet,
  IonSplitPane,
  setupIonicReact,
} from "@ionic/react";
import { IonReactHashRouter } from "@ionic/react-router";
import { Redirect, Route } from "react-router-dom";
import { useState, useEffect } from "react";
import ProfessorSidebar from "./components/ProfessorSidebar";
import StudentSidebar from "./components/StudentSidebar";
import Page from "./pages/Page";
import Chat from "./pages/Chatbot";
import Login from "./pages/Login";
import Register from "./pages/Register";
import RegisterStudent from "./pages/RegisterStudent";
import Class_Creation from "./pages/Class_Creation";
import CreateTask from "./pages/CreateTask";
import StudentSectionPage from "./pages/StudentScores";
import StudentDetail from "./pages/StudentDetail";
import Quiz from "./pages/Quiz";
import PersonalityQuiz from "./pages/PersonalityQuiz";
import Main_Prof from "./pages/Main_Prof";
import Main_Student from "./pages/Main_Student";
import Class_Join from "./pages/Class_Join";
import BattleMinigame from "./pages/BattleMinigame";
import BattleLobby from "./components/BattleLobby";
import SubjectDetail from "./pages/SubjectDetail";
import StudentProfile from "./pages/StudentProfile";
import CharacterDetail from "./pages/CharacterDetail";
import StudentSettings from "./pages/StudentSettings";
import Achievements from "./pages/Achievements";
import Leaderboard from "./pages/Leaderboard";
import Shop from "./pages/Shop";
import Clan from "./pages/Clan";
import Help from "./pages/Help";
import ProfessorAdmin from "./pages/ProfessorAdmin";
import ProfessorProfile from "./pages/ProfessorProfile";
import ProfessorChat from "./pages/ProfessorChat";
import ProfessorSettings from "./pages/ProfessorSettings";
import TopicDetail from "./pages/TopicDetail";
import ProfessorTopicDetail from "./pages/ProfessorTopicDetail";
import AIQuizGenerator from "./pages/AIQuizGenerator";
import QuizPreview from "./pages/QuizPreview";
import StartClassSession from "./pages/StartClassSession";
import { ThemeProvider } from "./context/ThemeContext";
import { AvatarProvider } from "./context/AvatarContext";
import { SoundProvider } from "./context/SoundContext";
import { ProfilePictureProvider } from "./context/ProfilePictureContext";

/* Core CSS required for Ionic components to work properly */
import "@ionic/react/css/core.css";

/* Basic CSS for apps built with Ionic */
import "@ionic/react/css/normalize.css";
import "@ionic/react/css/structure.css";
import "@ionic/react/css/typography.css";
import "./theme/shared.css";

/* Optional CSS utils */
import "@ionic/react/css/padding.css";
import "@ionic/react/css/float-elements.css";
import "@ionic/react/css/text-alignment.css";
import "@ionic/react/css/text-transformation.css";
import "@ionic/react/css/flex-utils.css";
import "@ionic/react/css/display.css";

import "@ionic/react/css/palettes/dark.class.css";
import "./theme/variables.css";
import "./theme/desktop.css";
import "./i18n";

setupIonicReact();

const App: React.FC = () => {
  const [userRole, setUserRole] = useState<"professor" | "student" | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const syncAuth = () => {
      const role = localStorage.getItem("userRole") as "professor" | "student" | null;
      const dataStr = localStorage.getItem("userData");
      setUserRole(role || null);
      if (dataStr) {
        try {
          setUserData(JSON.parse(dataStr));
        } catch {
          setUserData(null);
        }
      } else {
        setUserData(null);
      }
    };

    syncAuth();
    setIsLoading(false);

    window.addEventListener("arenai-auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("arenai-auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  const handleLogin = (role: "professor" | "student", data?: any) => {
    setUserRole(role);
    localStorage.setItem("userRole", role);
    if (data) {
      setUserData(data);
      localStorage.setItem("userData", JSON.stringify(data));
    }
    window.dispatchEvent(new CustomEvent("arenai-auth-change"));
  };

  const handleLogout = () => {
    setUserRole(null);
    setUserData(null);
    localStorage.removeItem("userData");
    localStorage.removeItem("userRole");
    localStorage.removeItem("authToken");
    window.dispatchEvent(new CustomEvent("arenai-auth-change"));
  };

  const renderSidebar = () => {
    if (!userRole) return null;
    switch (userRole) {
      case "professor":
        return <ProfessorSidebar key="professor" onLogout={handleLogout} />;
      case "student":
        return <StudentSidebar key="student" onLogout={handleLogout} />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <IonApp>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: "100dvh",
          }}
        >
          <p>Loading...</p>
        </div>
      </IonApp>
    );
  }

  return (
    <IonApp>
      <ProfilePictureProvider>
      <AvatarProvider>
        <ThemeProvider>
          <SoundProvider>
            <IonReactHashRouter>
              <IonSplitPane contentId="main" disabled={!userRole}>
                {renderSidebar()}
                <IonRouterOutlet id="main">
                  <Route path="/" exact={true}>
                    {userRole ? (
                      <Redirect
                        to={
                          userRole === "student"
                            ? userData?.first_login
                              ? "/personality-quiz"
                              : "/page/student"
                            : "/page/professor"
                        }
                      />
                    ) : (
                      <Redirect to="/login" />
                    )}
                  </Route>

                  {/* Authentication Routes */}
                  <Route path="/login" exact={true}>
                    {userRole ? (
                      <Redirect
                        to={
                          userRole === "student"
                            ? userData?.first_login
                              ? "/personality-quiz"
                              : "/page/student"
                            : "/page/professor"
                        }
                      />
                    ) : (
                      <Login onLogin={handleLogin} />
                    )}
                  </Route>

                  <Route path="/Register" exact={true}>
                    <Register />
                  </Route>
                  <Route path="/register" exact={true}>
                    <Register />
                  </Route>
                  <Route path="/register-student" exact={true}>
                    <RegisterStudent />
                  </Route>

                  {/* Main Dashboard Routes */}
                  <Route path="/page/professor" exact={true}>
                    {userRole === "professor" ? <Main_Prof /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/page/professor/main" exact={true}>
                    {userRole === "professor" ? <Main_Prof /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/page/student" exact={true}>
                    {userRole === "student" ? <Main_Student /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/page/student/main" exact={true}>
                    {userRole === "student" ? <Main_Student /> : <Redirect to="/login" />}
                  </Route>

                  {/* Student Routes */}
                  <Route path="/leaderboard" exact={true}>
                    {userRole === "student" ? <Leaderboard /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/shop" exact={true}>
                    {userRole === "student" ? <Shop /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/clan" exact={true}>
                    {userRole === "student" ? <Clan /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/settings" exact={true}>
                    {userRole === "student" ? <StudentSettings /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/quiz" exact={true}>
                    {userRole === "student" ? <Quiz /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/personality-quiz" exact={true}>
                    {userRole === "student" ? <PersonalityQuiz /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/battleminigame" exact={true}>
                    {userRole === "student" ? <BattleMinigame /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/battlelobby" exact={true}>
                    {userRole === "student" ? <BattleLobby /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/subject/:name" exact={true}>
                    {userRole === "student" ? <SubjectDetail /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/page/topic/:id" exact={true}>
                    {userRole === "student" ? (
                      <TopicDetail />
                    ) : userRole === "professor" ? (
                      <ProfessorTopicDetail />
                    ) : (
                      <Redirect to="/login" />
                    )}
                  </Route>
                  <Route path="/page/class-topic/:id" exact={true}>
                    {userRole === "professor" ? (
                      <ProfessorTopicDetail />
                    ) : (
                      <Redirect to="/login" />
                    )}
                  </Route>
                  <Route path="/profile" exact={true}>
                    {userRole === "student" ? <StudentProfile /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/character-detail" exact={true}>
                    {userRole === "student" ? <CharacterDetail /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/achievements" exact={true}>
                    {userRole === "student" ? <Achievements /> : <Redirect to="/login" />}
                  </Route>

                  {/* Shared Routes */}
                  <Route path="/chat" exact={true}>
                    {userRole ? <Chat /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/help" exact={true}>
                    {userRole ? <Help /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/folder/:name" exact={true}>
                    {userRole ? <Page /> : <Redirect to="/login" />}
                  </Route>

                  {/* Professor Routes */}
                  <Route path="/class-creation" exact={true}>
                    {userRole === "professor" ? <Class_Creation /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/create-task" exact={true}>
                    {userRole === "professor" ? <CreateTask /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/student-section" exact={true}>
                    {userRole === "professor" ? <StudentSectionPage /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/teacher-student-detail/:username/:subject" exact={true}>
                    {userRole === "professor" ? <StudentDetail /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/teacher-admin" exact={true}>
                    {userRole === "professor" ? <ProfessorAdmin /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/professor-profile" exact={true}>
                    {userRole === "professor" ? <ProfessorProfile /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/professor-chat" exact={true}>
                    {userRole === "professor" ? <ProfessorChat /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/professor-settings" exact={true}>
                    {userRole === "professor" ? <ProfessorSettings /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/page/ai-quiz-generator" exact={true}>
                    {userRole === "professor" ? <AIQuizGenerator /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/page/quiz-preview" exact={true}>
                    {userRole === "professor" ? <QuizPreview /> : <Redirect to="/login" />}
                  </Route>
                  <Route path="/start-class-session" exact={true}>
                    {userRole === "professor" ? <StartClassSession /> : <Redirect to="/login" />}
                  </Route>

                  {/* Join by Code or QR */}
                  <Route path="/join/:code?" exact={true}>
                    <Class_Join />
                  </Route>
                </IonRouterOutlet>
              </IonSplitPane>
            </IonReactHashRouter>
          </SoundProvider>
        </ThemeProvider>
      </AvatarProvider>
      </ProfilePictureProvider>
    </IonApp>
  );
};

export default App;
