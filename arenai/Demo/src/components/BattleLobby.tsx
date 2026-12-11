import React, { useState, useEffect, useCallback } from "react";
import { useHistory } from "react-router-dom";
import {
  IonPage,
  IonContent,
  IonIcon,
  IonInput,
  IonSegment,
  IonSegmentButton,
} from "@ionic/react";
import {
  trophyOutline,
  homeOutline,
  chatbubbleEllipsesOutline,
  settingsOutline,
  flash,
  globe,
  school,
  searchOutline,
} from "ionicons/icons";
import { socketService } from "../services/socket";
import { useTranslation } from "react-i18next";
import { useAvatar } from "../context/AvatarContext";
import StudentHeader from "../components/StudentHeader";
import "./BattleLobby.css";
import "../pages/Main_Student.css";
import { studentService } from "../services/studentService";
import { StudentStats } from "../types/student";
import { subscribeDbHydration } from "../services/localDb";
import { getUserData } from "../utils/userUtils";
import PageTransition from "../components/PageTransition";

const BattleLobby: React.FC = () => {
  const { t } = useTranslation();
  const history = useHistory();
  const { currentAvatar } = useAvatar();

  const [battleType, setBattleType] = useState<"quick" | "friend">("quick");
  const [quickScope, setQuickScope] = useState<"global" | "school" | "section">("global");
  const [friendName, setFriendName] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(() => {
    return localStorage.getItem("selectedSubject") || "Math";
  });
  const [stats, setStats] = useState<StudentStats | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const data = await studentService.getStudentStats();
      setStats(data);
    } catch (err) {
      console.error("Failed to load battle stats", err);
    }
  }, []);

  useEffect(() => {
    loadStats();
    return subscribeDbHydration(loadStats);
  }, [loadStats]);

  useEffect(() => {
    localStorage.setItem("selectedSubject", selectedSubject);
  }, [selectedSubject]);

  useEffect(() => {
    socketService.connect();
    const socket = socketService.socket;

    const handleMatchFound = (data: { roomId: string; opponent: any }) => {
      setIsSearching(false);
      history.push({
        pathname: "/battleminigame",
        state: {
          roomId: data.roomId,
          opponent: data.opponent,
          myAvatar: currentAvatar,
          subject: selectedSubject,
        },
      });
    };

    if (socket) {
      socket.on("match_found", handleMatchFound);
    }

    return () => {
      if (socket) {
        socket.off("match_found", handleMatchFound);
      }
    };
  }, [history, currentAvatar, selectedSubject]);

  const handleStartBattle = () => {
    if (isSearching) return;
    const currentUser = getUserData();
    setIsSearching(true);
    socketService.socket?.emit("join_queue", {
      name: currentUser.name || currentUser.username || "Student",
      avatar: currentAvatar,
      friendName: battleType === "friend" ? friendName : undefined,
      subject: selectedSubject,
    });
  };

  const handleCancelSearch = () => {
    setIsSearching(false);
  };

  const handleNavigation = (path: string) => {
    history.replace(path);
  };

  const lobbySprite =
    currentAvatar === "sloth"
      ? "assets/profile_picture_sloth_eyes_open.png"
      : "assets/battle_sprite_front_capybara.png";

  return (
    <IonPage className="battle-lobby-page">
      <StudentHeader
        pageTitle="battle.title"
        showSubject={true}
        selectedSubject={selectedSubject}
        onSubjectChange={setSelectedSubject}
      />

      <IonContent className="battle-content">
        <PageTransition variant="fade">
          <div className="battle-container">
            <div className="lobby-card avatar-section-card">
              <div className="avatar-info-col">
                <div className="message-container">
                  <div className="name-tag">{localStorage.getItem("avatarName") || "Aren"}</div>
                  <div className="speech-bubble">
                    {isSearching ? t("battleLobby.lookingStatus") : t("battleLobby.readyStatus")}
                  </div>
                </div>

                <div className="stats-display">
                  <div className="stat-unit">
                    <span className="stat-label">{t("battleLobby.winRate")}</span>
                    <span className="stat-val">{stats ? `${stats.winRate}%` : "--"}</span>
                  </div>
                  <div className="stat-unit">
                    <span className="stat-label">{t("battleLobby.streak")}</span>
                    <span className="stat-val">{stats ? stats.streak : "--"}</span>
                  </div>
                </div>
              </div>

              <div className="avatar-visual-col">
                <img src={lobbySprite} alt="Mascot" className="mascot-img-lg" />
                <div className="happiness-bar-container">
                  <div
                    className="happiness-fill"
                    style={{ width: stats ? `${stats.happiness * 100}%` : "0%" }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="lobby-card opponent-section-card">
              <div className="section-header-pill">{t("battleLobby.opponent")}</div>

              <div className="battle-type-toggle">
                <button
                  className={`toggle-opt ${battleType === "quick" ? "selected" : ""}`}
                  onClick={() => setBattleType("quick")}
                >
                  {t("battleLobby.quickBattle")}
                </button>
                <span className="toggle-sep">/</span>
                <button
                  className={`toggle-opt ${battleType === "friend" ? "selected" : ""}`}
                  onClick={() => setBattleType("friend")}
                >
                  {t("battleLobby.friendBattleBtn")}
                </button>
              </div>

              <div className="battle-options-area">
                {battleType === "quick" && (
                  <div className="quick-scope-selector fade-in">
                    <IonSegment
                      value={quickScope}
                      onIonChange={(e) => setQuickScope(e.detail.value as any)}
                      mode="ios"
                      className="custom-segment"
                    >
                      <IonSegmentButton value="global">
                        <div className="seg-content">
                          <IonIcon icon={globe} /> {t("battleLobby.all")}
                        </div>
                      </IonSegmentButton>
                      <IonSegmentButton value="school">
                        <div className="seg-content">
                          <IonIcon icon={school} /> {t("battleLobby.school")}
                        </div>
                      </IonSegmentButton>
                      <IonSegmentButton value="section">
                        <div className="seg-content">
                          <IonIcon icon={searchOutline} /> {t("battleLobby.classScope")}
                        </div>
                      </IonSegmentButton>
                    </IonSegment>
                  </div>
                )}

                {battleType === "friend" && (
                  <div className="friend-input-area fade-in">
                    <IonInput
                      placeholder={t("battleLobby.enterFriendName")}
                      value={friendName}
                      onIonInput={(e) => setFriendName(String(e.detail.value || ""))}
                      className="friend-input"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="status-bar-reserved">
              {isSearching && (
                <div className="active-status fade-in">
                  <div className="spinner-mini"></div>
                  <span className="status-text">{t("battleLobby.findingMatch")}</span>
                  <span className="cancel-link" onClick={handleCancelSearch}>
                    {t("battleLobby.cancel")}
                  </span>
                </div>
              )}
            </div>
          </div>
        </PageTransition>
      </IonContent>

      <div className="student-bottom-nav">
        <div className="student-nav-btn" onClick={() => handleNavigation("/page/student")}>
          <IonIcon icon={homeOutline} />
        </div>
        <div className="student-nav-btn" onClick={() => handleNavigation("/quiz")}>
          <IonIcon icon={trophyOutline} />
        </div>

        <div
          className={`student-mascot-container battle-start-btn ${isSearching ? "disabled" : ""}`}
          onClick={handleStartBattle}
        >
          <IonIcon icon={flash} className="swords-icon" />
        </div>

        <div className="student-nav-btn" onClick={() => handleNavigation("/chat")}>
          <IonIcon icon={chatbubbleEllipsesOutline} />
        </div>
        <div className="student-nav-btn" onClick={() => handleNavigation("/settings")}>
          <IonIcon icon={settingsOutline} />
        </div>
      </div>
    </IonPage>
  );
};

export default BattleLobby;
