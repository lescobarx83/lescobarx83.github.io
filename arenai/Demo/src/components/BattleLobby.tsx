import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  refreshOutline,
  addCircleOutline,
} from "ionicons/icons";
import { socketService, SimulatedLobbyRoom } from "../services/socket";
import { useTranslation } from "react-i18next";
import { useAvatar } from "../context/AvatarContext";
import {
  useProfilePicture,
  getProfilePicturePath,
} from "../context/ProfilePictureContext";
import { getFrontSprite } from "../utils/avatarUtils";
import StudentHeader from "../components/StudentHeader";
import "./BattleLobby.css";
import "../pages/Main_Student.css";
import { studentService } from "../services/studentService";
import { StudentStats } from "../types/student";
import { localDb, subscribeDbHydration } from "../services/localDb";
import { getUserData } from "../utils/userUtils";
import { getSubjectKey } from "../utils/subjectUtils";
import PageTransition from "../components/PageTransition";

const BattleLobby: React.FC = () => {
  const { t, i18n } = useTranslation();
  const history = useHistory();
  const { currentAvatar } = useAvatar();
  const { currentProfilePic } = useProfilePicture();

  const [battleType, setBattleType] = useState<"quick" | "friend">("quick");
  const [quickScope, setQuickScope] = useState<"global" | "school" | "section">("global");
  const [friendName, setFriendName] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [hostedRoomId, setHostedRoomId] = useState<string | null>(null);
  const [openRooms, setOpenRooms] = useState<SimulatedLobbyRoom[]>([]);
  const [filterBySubject, setFilterBySubject] = useState(false);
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

    const handleGamesList = (games: SimulatedLobbyRoom[]) => {
      if (Array.isArray(games)) setOpenRooms(games);
    };

    const handleGameCreated = (data: { roomId: string }) => {
      setHostedRoomId(data.roomId);
      setIsSearching(true);
    };

    const handleMatchFound = (data: { roomId: string; opponent: any; subject?: string }) => {
      setIsSearching(false);
      setHostedRoomId(null);
      history.push({
        pathname: "/battleminigame",
        state: {
          roomId: data.roomId,
          opponent: data.opponent,
          myAvatar: currentAvatar,
          subject: data.subject || selectedSubject,
        },
      });
    };

    if (socket) {
      socket.on("games_list", handleGamesList);
      socket.on("games_list_update", handleGamesList);
      socket.on("game_created", handleGameCreated);
      socket.on("match_found", handleMatchFound);
      socket.emit("get_games", { language: i18n.language || "en" });
    }

    return () => {
      if (socket) {
        socket.off("games_list", handleGamesList);
        socket.off("games_list_update", handleGamesList);
        socket.off("game_created", handleGameCreated);
        socket.off("match_found", handleMatchFound);
      }
    };
  }, [history, currentAvatar, selectedSubject, i18n.language]);

  const currentUser = getUserData();
  const activeDb = localDb.getDb();
  const activeUid = localDb.getActiveUserId();
  const activeSchoolId = Number(currentUser.institution?.id || 1);
  const mySectionIds = useMemo(() => {
    return new Set(
      (activeDb.userSections || [])
        .filter((us) => Number(us.id_user) === Number(activeUid))
        .map((us) => Number(us.id_section))
    );
  }, [activeDb.userSections, activeUid]);

  const filteredRooms = useMemo(() => {
    return openRooms.filter((room) => {
      if (filterBySubject && room.subjectName.toLowerCase() !== selectedSubject.toLowerCase()) {
        return false;
      }
      if (battleType === "friend") {
        if (!friendName.trim()) return true;
        const q = friendName.trim().toLowerCase();
        return (
          room.hostName.toLowerCase().includes(q) ||
          room.hostUsername.toLowerCase().includes(q)
        );
      }
      if (quickScope === "school") return room.schoolId === activeSchoolId;
      if (quickScope === "section") {
        return mySectionIds.size === 0 || mySectionIds.has(room.sectionId);
      }
      return true;
    });
  }, [
    openRooms,
    battleType,
    quickScope,
    friendName,
    filterBySubject,
    selectedSubject,
    activeSchoolId,
    mySectionIds,
  ]);

  const handleStartBattle = () => {
    if (isSearching) return;
    const mySection = (activeDb.sections || []).find((s) => mySectionIds.has(s.id_section));
    setIsSearching(true);
    socketService.socket?.emit("create_game", {
      name: currentUser.name || currentUser.username || "Student",
      username: currentUser.username || "student",
      avatar: currentAvatar,
      profilePic: currentProfilePic,
      schoolId: activeSchoolId,
      schoolName: currentUser.institution?.name || "Liceo de Costa Rica",
      sectionId: mySection?.id_section || 1,
      sectionLabel: mySection ? `${mySection.grade}-${mySection.name}` : "7-1",
      subjectName: selectedSubject,
      language: i18n.language || "en",
      friendName: battleType === "friend" ? friendName : undefined,
    });
  };

  const handleJoinRoom = (roomId: string) => {
    if (isSearching) return;
    setIsSearching(true);
    socketService.socket?.emit("join_game", { roomId });
  };

  const handleCancelSearch = () => {
    socketService.socket?.emit("cancel_game", { roomId: hostedRoomId || undefined });
    setHostedRoomId(null);
    setIsSearching(false);
  };

  const handleRefreshRooms = () => {
    socketService.socket?.emit("get_games", { language: i18n.language || "en" });
  };

  const handleNavigation = (path: string) => {
    history.replace(path);
  };

  const lobbySprite = getFrontSprite(currentAvatar);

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
                <img src={lobbySprite} alt={currentAvatar} className="mascot-img-lg" />
                <div className="happiness-bar-container">
                  <div
                    className="happiness-fill"
                    style={{ width: stats ? `${stats.happiness * 100}%` : "0%" }}
                  />
                </div>
              </div>
            </div>

            <div className="lobby-card opponent-section-card">
              <div className="section-header-pill">{t("battleLobby.opponent")}</div>

              <div className="battle-type-toggle">
                <button
                  type="button"
                  className={`toggle-opt ${battleType === "quick" ? "selected" : ""}`}
                  onClick={() => setBattleType("quick")}
                >
                  {t("battleLobby.quickBattle")}
                </button>
                <span className="toggle-sep">/</span>
                <button
                  type="button"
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

            {/* Simulated Live Open Rooms Table */}
            <div className="lobby-card lobby-list-container">
              <div className="lobby-list-toolbar">
                <div className="lobby-live-badge">
                  <span className="live-dot" aria-hidden="true" />
                  <span>{t("battleLobby.openRoomsCount", { count: filteredRooms.length })}</span>
                </div>
                <div className="lobby-list-actions">
                  <button
                    type="button"
                    className={`lobby-chip-btn ${filterBySubject ? "active" : ""}`}
                    onClick={() => setFilterBySubject((v) => !v)}
                  >
                    {t(getSubjectKey(selectedSubject))}
                  </button>
                  <button
                    type="button"
                    className="lobby-icon-btn"
                    onClick={handleRefreshRooms}
                    aria-label={t("common.refresh", "Refresh")}
                  >
                    <IonIcon icon={refreshOutline} />
                  </button>
                  <button
                    type="button"
                    className="lobby-create-btn"
                    onClick={handleStartBattle}
                    disabled={isSearching}
                  >
                    <IonIcon icon={addCircleOutline} />
                    <span>{t("battleLobby.createRoom")}</span>
                  </button>
                </div>
              </div>

              <div className="lobby-table-wrapper">
                <div className="lobby-table-header">
                  <span>{t("battleLobby.lobbyHost")}</span>
                  <span>{t("battleLobby.lobbySubject")}</span>
                  <span className="hide-xs">{t("battleLobby.lobbySchool")}</span>
                  <span>{t("battleLobby.lobbySection")}</span>
                </div>

                <div className="lobby-table-body">
                  {filteredRooms.length === 0 ? (
                    <div className="lobby-empty-state">
                      {t("battleLobby.noGamesAvailable")}
                    </div>
                  ) : (
                    filteredRooms.map((room) => (
                      <button
                        key={room.roomId}
                        type="button"
                        className={`lobby-table-row ${room.isUserHosted ? "is-hosted" : ""}`}
                        onClick={() =>
                          room.isUserHosted ? handleCancelSearch() : handleJoinRoom(room.roomId)
                        }
                        disabled={isSearching && !room.isUserHosted}
                      >
                        <div className="col-host">
                          <img
                            src={getProfilePicturePath(room.hostProfilePic)}
                            alt={room.hostName}
                            className="room-host-avatar"
                          />
                          <div className="room-host-meta">
                            <span className="room-host-name">{room.hostName}</span>
                            <span className="room-host-streak">🔥 {room.winStreak}</span>
                          </div>
                        </div>
                        <div className="col-subject">
                          <span className="room-subject-name">
                            {t(getSubjectKey(room.subjectName))}
                          </span>
                          <span className="room-topic-name">{room.topicName}</span>
                        </div>
                        <div className="col-school hide-xs">{room.schoolName}</div>
                        <div className="col-section">
                          <span className="room-section-pill">{room.sectionLabel}</span>
                          <span className="room-join-tag">
                            {room.isUserHosted
                              ? t("battleLobby.cancel")
                              : t("battleLobby.joinRoom")}
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="status-bar-reserved">
              {isSearching && (
                <div className="active-status fade-in">
                  <div className="spinner-mini"></div>
                  <span className="status-text">{t("battleLobby.findingMatch")}</span>
                  <button type="button" className="cancel-link" onClick={handleCancelSearch}>
                    {t("battleLobby.cancel")}
                  </button>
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
