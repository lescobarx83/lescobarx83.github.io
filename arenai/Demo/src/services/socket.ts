import { localDb } from "./localDb";

type EventCallback = (...args: any[]) => void;

export interface SimulatedLobbyRoom {
  roomId: string;
  hostUserId: number;
  hostName: string;
  hostUsername: string;
  hostAvatar: "capybara" | "sloth";
  hostProfilePic: string;
  subjectName: "Math" | "Science" | "Social Studies" | "Spanish";
  topicName: string;
  schoolId: number;
  schoolName: string;
  sectionId: number;
  sectionLabel: string;
  status: "open" | "waiting";
  winStreak: number;
  isUserHosted?: boolean;
}

interface ActiveRoomState {
  roomId: string;
  subject: string;
  playerHealth: number;
  botHealth: number;
  currentQuestionIndex: number;
  roundStartTime: number;
  roundStarted: boolean;
  totalDeltaMs: number;
  deltaCount: number;
  criticalHits: number;
  suddenDeathTriggered: boolean;
  playerAnswer?: { time: number; correct: boolean };
  botAnswer?: { time: number; correct: boolean };
  botThinkTimer?: ReturnType<typeof setTimeout> | null;
  suddenDeathTimer?: ReturnType<typeof setTimeout> | null;
  nextRoundTimer?: ReturnType<typeof setTimeout> | null;
  opponent: {
    id: number;
    name: string;
    username?: string;
    avatar: string;
    profilePicture: string;
    section?: string;
    school?: string;
  };
}

const VALID_PIC_IDS = ["axolotl", "fox", "owl"] as const;
const SUBJECTS: Array<"Math" | "Science" | "Social Studies" | "Spanish"> = [
  "Math",
  "Science",
  "Social Studies",
  "Spanish",
];

function getProfilePicForUser(userId: number, profiles: Record<string, any>): string {
  const stored = profiles[String(userId)]?.profilePicture;
  if (stored && (VALID_PIC_IDS as readonly string[]).includes(stored)) return stored;
  return VALID_PIC_IDS[Math.abs(Math.trunc(userId)) % VALID_PIC_IDS.length];
}

const FALLBACK_OPPONENTS = [
  { id: 201, name: "Valeria Mora", username: "valeria_m", avatar: "capybara", profilePicture: "axolotl" },
  { id: 202, name: "Diego Quesada", username: "diego_q", avatar: "sloth", profilePicture: "fox" },
  { id: 203, name: "Camila Rojas", username: "camila_r", avatar: "capybara", profilePicture: "owl" },
  { id: 204, name: "Mateo Salas", username: "mateo_s", avatar: "sloth", profilePicture: "axolotl" },
  { id: 205, name: "Lucía Chaves", username: "lucia_c", avatar: "capybara", profilePicture: "fox" },
];

function resolveOpponent(friendQuery?: string): ActiveRoomState["opponent"] {
  const db = localDb.getDb();
  const activeId = localDb.getActiveUserId();
  const students = (db.users || []).filter(
    (u) => u.role === "student" && u.id_user !== activeId
  );
  const profiles = db.studentProfilesMap || {};

  if (friendQuery && friendQuery.trim()) {
    const q = friendQuery.trim().toLowerCase();
    const match = students.find(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        `${u.name} ${u.last_name || ""}`.toLowerCase().includes(q)
    );
    if (match) {
      const prof = profiles[String(match.id_user)];
      return {
        id: match.id_user,
        name: match.last_name ? `${match.name} ${match.last_name}` : match.name,
        username: match.username,
        avatar: prof?.mascotType === "sloth" ? "sloth" : "capybara",
        profilePicture: getProfilePicForUser(match.id_user, profiles),
        school: match.institution_name || undefined,
      };
    }
    return {
      id: 201,
      name: friendQuery.trim(),
      username: friendQuery.trim().toLowerCase().replace(/\s+/g, "_"),
      avatar: "sloth",
      profilePicture: "fox",
    };
  }

  if (students.length > 0) {
    const pick = students[Math.floor(Math.random() * students.length)];
    const prof = profiles[String(pick.id_user)];
    return {
      id: pick.id_user,
      name: pick.last_name ? `${pick.name} ${pick.last_name}` : pick.name,
      username: pick.username,
      avatar: prof?.mascotType === "sloth" ? "sloth" : "capybara",
      profilePicture: getProfilePicForUser(pick.id_user, profiles),
      school: pick.institution_name || undefined,
    };
  }

  return FALLBACK_OPPONENTS[Math.floor(Math.random() * FALLBACK_OPPONENTS.length)];
}

function buildSimulatedRooms(activeUserId: number, language = "en"): SimulatedLobbyRoom[] {
  const db = localDb.getDb();
  const isEs = language.startsWith("es");
  const students = (db.users || []).filter(
    (u) => u.role === "student" && u.id_user !== activeUserId
  );
  const profiles = db.studentProfilesMap || {};
  const sections = db.sections || [];
  const userSections = db.userSections || [];
  const topics = db.topics || [];
  const institutions = db.institutions || [];

  const activeUser = (db.users || []).find((u) => u.id_user === activeUserId);
  const activeSchoolId = activeUser?.id_institution || 1;
  const activeSectionIds = new Set(
    userSections
      .filter((us) => us.id_user === activeUserId)
      .map((us) => Number(us.id_section))
  );

  // Prioritize classmates and schoolmates so all 3 scope tabs populate meaningfully
  const sortedStudents = [...students].sort((a, b) => {
    const aInSec = userSections.some(
      (us) => us.id_user === a.id_user && activeSectionIds.has(Number(us.id_section))
    );
    const bInSec = userSections.some(
      (us) => us.id_user === b.id_user && activeSectionIds.has(Number(us.id_section))
    );
    if (aInSec !== bInSec) return aInSec ? -1 : 1;
    const aSchool = a.id_institution === activeSchoolId;
    const bSchool = b.id_institution === activeSchoolId;
    if (aSchool !== bSchool) return aSchool ? -1 : 1;
    return a.id_user - b.id_user;
  });

  const picked = sortedStudents.slice(0, 8);
  return picked.map((st, idx) => {
    const prof = profiles[String(st.id_user)];
    const secLink = userSections.find((us) => us.id_user === st.id_user);
    const sec = secLink
      ? sections.find((s) => Number(s.id_section) === Number(secLink.id_section))
      : sections[idx % Math.max(1, sections.length)];
    const subjectName = SUBJECTS[idx % SUBJECTS.length];
    const subjTopics = topics.filter(
      (tp) => tp.subject_name.toLowerCase() === subjectName.toLowerCase()
    );
    const topicObj = subjTopics[idx % Math.max(1, subjTopics.length)];
    const schoolObj = institutions.find(
      (inst) => Number(inst.id_institution) === Number(st.id_institution)
    );

    return {
      roomId: `SIM-${st.id_user}-${idx + 1}`,
      hostUserId: st.id_user,
      hostName: st.last_name ? `${st.name} ${st.last_name}` : st.name,
      hostUsername: st.username,
      hostAvatar: prof?.mascotType === "sloth" ? "sloth" : "capybara",
      hostProfilePic: getProfilePicForUser(st.id_user, profiles),
      subjectName,
      topicName: topicObj
        ? isEs
          ? topicObj.name_es
          : topicObj.name_en
        : subjectName,
      schoolId: Number(st.id_institution || 1),
      schoolName: schoolObj?.name_institution || st.institution_name || "Liceo de Costa Rica",
      sectionId: Number(sec?.id_section || 1),
      sectionLabel: sec ? `${sec.grade}-${sec.name}` : "7-1",
      status: "open",
      winStreak: Number(prof?.winStreak || 0),
    };
  });
}

export class StandaloneBattleSocket {
  public id: string = "player_local_socket";
  public connected: boolean = true;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private rooms: Map<string, ActiveRoomState> = new Map();
  private openGames: SimulatedLobbyRoom[] = [];
  private pendingMatchTimer: ReturnType<typeof setTimeout> | null = null;
  private lobbyLang: string = "en";

  public on(event: string, callback: EventCallback): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    if (event === "connect" && this.connected) {
      setTimeout(() => callback(), 10);
    }
    return this;
  }

  public off(event: string, callback?: EventCallback): this {
    if (!callback) {
      this.listeners.delete(event);
    } else {
      this.listeners.get(event)?.delete(callback);
    }
    return this;
  }

  private emitToClient(event: string, payload?: any): void {
    const callbacks = this.listeners.get(event);
    if (!callbacks) return;
    callbacks.forEach((cb) => {
      try {
        cb(payload);
      } catch (err) {
        console.error(`[StandaloneSocket] Error in '${event}' handler:`, err);
      }
    });
  }

  public emit(event: string, data?: any): this {
    switch (event) {
      case "get_games":
        this.handleGetGames(data);
        break;
      case "create_game":
        this.handleCreateGame(data);
        break;
      case "join_game":
        this.handleJoinGame(data);
        break;
      case "cancel_game":
        this.handleCancelGame(data);
        break;
      case "join_queue":
        this.handleJoinQueue(data);
        break;
      case "check_game_status":
        this.handleCheckGameStatus(data);
        break;
      case "submit_answer":
        this.handleSubmitAnswer(data);
        break;
      default:
        break;
    }
    return this;
  }

  public disconnect(): void {
    if (this.pendingMatchTimer) {
      clearTimeout(this.pendingMatchTimer);
      this.pendingMatchTimer = null;
    }
    this.rooms.forEach((room) => this.clearRoomTimers(room));
  }

  private clearRoomTimers(room: ActiveRoomState): void {
    if (room.botThinkTimer) {
      clearTimeout(room.botThinkTimer);
      room.botThinkTimer = null;
    }
    if (room.suddenDeathTimer) {
      clearTimeout(room.suddenDeathTimer);
      room.suddenDeathTimer = null;
    }
    if (room.nextRoundTimer) {
      clearTimeout(room.nextRoundTimer);
      room.nextRoundTimer = null;
    }
  }

  private ensureOpenGames(language?: string): void {
    if (language) this.lobbyLang = language;
    const uid = localDb.getActiveUserId();
    const userHosted = this.openGames.filter((g) => g.isUserHosted);
    const simulated = buildSimulatedRooms(uid, this.lobbyLang);
    this.openGames = [...userHosted, ...simulated];
  }

  private handleGetGames(data?: { language?: string }): void {
    this.ensureOpenGames(data?.language);
    this.emitToClient("games_list", this.openGames);
  }

  private handleCreateGame(data?: {
    name?: string;
    username?: string;
    avatar?: "capybara" | "sloth";
    profilePic?: string;
    schoolId?: number;
    schoolName?: string;
    sectionId?: number;
    sectionLabel?: string;
    subjectName?: "Math" | "Science" | "Social Studies" | "Spanish";
    topicName?: string;
    language?: string;
    friendName?: string;
  }): void {
    if (this.pendingMatchTimer) {
      clearTimeout(this.pendingMatchTimer);
      this.pendingMatchTimer = null;
    }
    const uid = localDb.getActiveUserId();
    const roomId = `HOST-${uid}-${Date.now()}`;
    const subjectName = data?.subjectName || "Math";
    const hostedRoom: SimulatedLobbyRoom = {
      roomId,
      hostUserId: uid,
      hostName: data?.name || "Student",
      hostUsername: data?.username || "student",
      hostAvatar: data?.avatar === "sloth" ? "sloth" : "capybara",
      hostProfilePic: data?.profilePic || "axolotl",
      subjectName,
      topicName: data?.topicName || subjectName,
      schoolId: Number(data?.schoolId || 1),
      schoolName: data?.schoolName || "Liceo de Costa Rica",
      sectionId: Number(data?.sectionId || 1),
      sectionLabel: data?.sectionLabel || "7-1",
      status: "waiting",
      winStreak: localDb.getStudentProfile(uid).winStreak || 0,
      isUserHosted: true,
    };

    this.ensureOpenGames(data?.language);
    this.openGames = [hostedRoom, ...this.openGames.filter((g) => !g.isUserHosted)];
    this.emitToClient("game_created", { roomId, game: hostedRoom });
    this.emitToClient("games_list_update", this.openGames);

    const opponent = resolveOpponent(data?.friendName);
    const activeRoom: ActiveRoomState = {
      roomId,
      subject: subjectName,
      playerHealth: 100,
      botHealth: 100,
      currentQuestionIndex: 0,
      roundStartTime: Date.now(),
      roundStarted: false,
      totalDeltaMs: 0,
      deltaCount: 0,
      criticalHits: 0,
      suddenDeathTriggered: false,
      opponent,
    };
    this.rooms.set(roomId, activeRoom);

    this.pendingMatchTimer = setTimeout(() => {
      this.openGames = this.openGames.filter((g) => g.roomId !== roomId);
      this.emitToClient("games_list_update", this.openGames);
      this.emitToClient("match_found", {
        roomId,
        opponent,
        subject: subjectName,
      });
    }, 1800);
  }

  private handleJoinGame(data?: { roomId?: string }): void {
    const roomId = data?.roomId;
    if (!roomId) {
      this.emitToClient("game_error", { message: "Missing roomId" });
      return;
    }
    if (this.pendingMatchTimer) {
      clearTimeout(this.pendingMatchTimer);
      this.pendingMatchTimer = null;
    }

    const found = this.openGames.find((g) => g.roomId === roomId);
    if (!found) {
      this.emitToClient("game_error", { message: "Room no longer available" });
      return;
    }

    const opponent: ActiveRoomState["opponent"] = {
      id: found.hostUserId,
      name: found.hostName,
      username: found.hostUsername,
      avatar: found.hostAvatar,
      profilePicture: found.hostProfilePic,
      section: found.sectionLabel,
      school: found.schoolName,
    };

    const activeRoom: ActiveRoomState = {
      roomId: found.roomId,
      subject: found.subjectName,
      playerHealth: 100,
      botHealth: 100,
      currentQuestionIndex: 0,
      roundStartTime: Date.now(),
      roundStarted: false,
      totalDeltaMs: 0,
      deltaCount: 0,
      criticalHits: 0,
      suddenDeathTriggered: false,
      opponent,
    };

    this.rooms.set(found.roomId, activeRoom);
    this.openGames = this.openGames.filter((g) => g.roomId !== found.roomId);
    this.emitToClient("games_list_update", this.openGames);
    this.emitToClient("match_found", {
      roomId: found.roomId,
      opponent,
      subject: found.subjectName,
    });
  }

  private handleCancelGame(data?: { roomId?: string }): void {
    if (this.pendingMatchTimer) {
      clearTimeout(this.pendingMatchTimer);
      this.pendingMatchTimer = null;
    }
    if (data?.roomId) {
      this.rooms.delete(data.roomId);
      this.openGames = this.openGames.filter((g) => g.roomId !== data.roomId);
    } else {
      this.openGames = this.openGames.filter((g) => !g.isUserHosted);
    }
    this.emitToClient("games_list_update", this.openGames);
  }

  private handleJoinQueue(data?: {
    name?: string;
    avatar?: string;
    friendName?: string;
    subject?: string;
  }): void {
    if (this.pendingMatchTimer) {
      clearTimeout(this.pendingMatchTimer);
    }

    const opponent = resolveOpponent(data?.friendName);
    const uid = localDb.getActiveUserId();
    const roomId = `ROOM-${uid}-${Date.now()}`;

    const newRoom: ActiveRoomState = {
      roomId,
      subject: data?.subject || localStorage.getItem("selectedSubject") || "Math",
      playerHealth: 100,
      botHealth: 100,
      currentQuestionIndex: 0,
      roundStartTime: Date.now(),
      roundStarted: false,
      totalDeltaMs: 0,
      deltaCount: 0,
      criticalHits: 0,
      suddenDeathTriggered: false,
      opponent,
    };

    this.rooms.set(roomId, newRoom);

    this.pendingMatchTimer = setTimeout(() => {
      this.emitToClient("match_found", {
        roomId,
        opponent,
        subject: newRoom.subject,
      });
    }, 1200);
  }

  private handleCheckGameStatus(data?: { roomId?: string }): void {
    const roomId = data?.roomId || "default_standalone_room";
    let room = this.rooms.get(roomId);

    if (!room) {
      const opponent = resolveOpponent();
      room = {
        roomId,
        subject: localStorage.getItem("selectedSubject") || "Math",
        playerHealth: 100,
        botHealth: 100,
        currentQuestionIndex: 0,
        roundStartTime: Date.now(),
        roundStarted: false,
        totalDeltaMs: 0,
        deltaCount: 0,
        criticalHits: 0,
        suddenDeathTriggered: false,
        opponent,
      };
      this.rooms.set(roomId, room);
    }

    if (!room.roundStarted) {
      room.roundStarted = true;
      this.startRound(room, 0);
    }
  }

  private startRound(room: ActiveRoomState, questionIndex: number): void {
    this.clearRoomTimers(room);
    room.currentQuestionIndex = questionIndex;
    room.roundStartTime = Date.now();
    room.playerAnswer = undefined;
    room.botAnswer = undefined;

    this.emitToClient("round_start", { questionIndex });

    const botDelayMs = 4200 + Math.floor(Math.random() * 3000);
    room.botThinkTimer = setTimeout(() => {
      if (!this.rooms.has(room.roomId)) return;
      if (room.botAnswer) return;

      const timeTaken = (Date.now() - room.roundStartTime) / 1000;
      const botIsCorrect = Math.random() < 0.65;
      room.botAnswer = { time: timeTaken, correct: botIsCorrect };
      room.suddenDeathTriggered = true;

      this.emitToClient("opponent_answered", {});

      if (room.playerAnswer) {
        this.resolveRound(room);
      } else {
        room.suddenDeathTimer = setTimeout(() => {
          this.resolveRound(room);
        }, 8000);
      }
    }, botDelayMs);
  }

  private handleSubmitAnswer(data?: { roomId?: string; correct?: boolean }): void {
    const roomId = data?.roomId || "default_standalone_room";
    const room = this.rooms.get(roomId);
    if (!room || room.playerAnswer) return;

    const timeTaken = (Date.now() - room.roundStartTime) / 1000;
    room.playerAnswer = {
      time: timeTaken,
      correct: Boolean(data?.correct),
    };

    this.emitToClient("opponent_answered", {});

    if (room.botAnswer) {
      this.resolveRound(room);
    } else {
      if (room.botThinkTimer) clearTimeout(room.botThinkTimer);
      const remainingBotMs = 900 + Math.floor(Math.random() * 600);
      room.botThinkTimer = setTimeout(() => {
        const botTime = (Date.now() - room.roundStartTime) / 1000;
        const botIsCorrect = Math.random() < 0.62;
        room.botAnswer = { time: botTime, correct: botIsCorrect };
        this.resolveRound(room);
      }, remainingBotMs);
    }
  }

  private resolveRound(room: ActiveRoomState): void {
    this.clearRoomTimers(room);

    const p1Res = room.playerAnswer || { time: 9.99, correct: false };
    const p2Res = room.botAnswer || { time: 9.99, correct: false };
    room.totalDeltaMs += Math.round(Math.abs(p1Res.time - p2Res.time) * 1000);
    room.deltaCount += 1;

    let roundWinnerId = "draw";
    let damageDealt = 0;
    let isCritical = false;

    if (p1Res.correct && p2Res.correct) {
      roundWinnerId = p1Res.time <= p2Res.time ? this.id : "bot_opponent";
      damageDealt = Math.floor(Math.random() * 4) + 12;
      isCritical = false;
    } else if (p1Res.correct) {
      roundWinnerId = this.id;
      damageDealt = Math.floor(Math.random() * 6) + 30;
      isCritical = true;
    } else if (p2Res.correct) {
      roundWinnerId = "bot_opponent";
      damageDealt = Math.floor(Math.random() * 6) + 25;
      isCritical = true;
    }

    if (isCritical) room.criticalHits += 1;

    if (roundWinnerId === this.id) {
      room.botHealth = Math.max(0, room.botHealth - damageDealt);
    } else if (roundWinnerId === "bot_opponent") {
      room.playerHealth = Math.max(0, room.playerHealth - damageDealt);
    }

    this.emitToClient("round_result", {
      winnerId: roundWinnerId,
      damage: damageDealt,
      isCritical,
    });

    const isGameOver = room.playerHealth <= 0 || room.botHealth <= 0;

    if (isGameOver) {
      const finalWinnerId = room.botHealth <= 0 ? this.id : "bot_opponent";
      const didPlayerWin = finalWinnerId === this.id;
      const xpGained = didPlayerWin ? 100 : finalWinnerId === "draw" ? 50 : 25;
      const uid = localDb.getActiveUserId();
      const bridge = (window as any).__arenaiBridge;
      let updatedStats = {
        winStreak: 0,
        utilizationIndex: 50,
        battlesPlayed: 1,
        battlesWon: didPlayerWin ? 1 : 0,
        winRate: didPlayerWin ? 100 : 0,
      };

      if (bridge?.recordBattleMatch) {
        const res = bridge.recordBattleMatch({
          room_code: room.roomId,
          subject_name: room.subject,
          id_player_one: uid,
          id_player_two: room.opponent.id || 201,
          id_winner: didPlayerWin ? uid : room.opponent.id || 201,
          rounds_played: room.currentQuestionIndex + 1,
          avg_delta_ms: room.deltaCount ? Math.round(room.totalDeltaMs / room.deltaCount) : 950,
          critical_hits: room.criticalHits,
          sudden_death_triggered: room.suddenDeathTriggered,
          didWin: didPlayerWin,
          xpGained,
        });
        const bp = Number(res.battlesPlayed ?? 1);
        const bw = Number(res.battlesWon ?? (didPlayerWin ? 1 : 0));
        updatedStats = {
          winStreak: Number(res.winStreak ?? 0),
          utilizationIndex: Number(res.utilizationIndex ?? 50),
          battlesPlayed: bp,
          battlesWon: bw,
          winRate: Number(res.winRate ?? (bp > 0 ? Math.round((bw / bp) * 100) : 0)),
        };
      } else {
        const res = localDb.recordBattleOutcome(didPlayerWin);
        const prof = localDb.getStudentProfile(uid);
        const prevXp =
          typeof prof.xp === "number" && Number.isFinite(prof.xp)
            ? prof.xp
            : Math.max(0, (prof.battlesWon || 0) * 120 + (prof.utilizationIndex || 50) * 15);
        localDb.updateStudentProfile(uid, { xp: prevXp + xpGained });
        const bp = Number(prof.battlesPlayed ?? 1);
        const bw = Number(prof.battlesWon ?? (didPlayerWin ? 1 : 0));
        updatedStats = {
          winStreak: res.winStreak,
          utilizationIndex: res.utilizationIndex,
          battlesPlayed: bp,
          battlesWon: bw,
          winRate: bp > 0 ? Math.round((bw / bp) * 100) : 0,
        };
      }

      room.nextRoundTimer = setTimeout(() => {
        this.emitToClient("game_over", {
          winnerId: finalWinnerId,
          xpGained,
          stats: updatedStats,
        });
        this.rooms.delete(room.roomId);
      }, 2000);
    } else {
      room.nextRoundTimer = setTimeout(() => {
        this.startRound(room, room.currentQuestionIndex + 1);
      }, 3000);
    }
  }
}

class SocketService {
  public socket: StandaloneBattleSocket | null = null;

  connect() {
    if (!this.socket) {
      this.socket = new StandaloneBattleSocket();
    }
    this.socket.connected = true;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  get id() {
    return this.socket?.id || "player_local_socket";
  }
}

export const socketService = new SocketService();
