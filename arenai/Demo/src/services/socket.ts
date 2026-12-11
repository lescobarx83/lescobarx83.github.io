import { localDb } from "./localDb";

type EventCallback = (...args: any[]) => void;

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
    avatar: string;
  };
}

const FALLBACK_OPPONENTS = [
  { id: 201, name: "Valeria Mora", avatar: "capybara" },
  { id: 202, name: "Diego Quesada", avatar: "sloth" },
  { id: 203, name: "Camila Rojas", avatar: "capybara" },
  { id: 204, name: "Mateo Salas", avatar: "sloth" },
  { id: 205, name: "Lucía Chaves", avatar: "capybara" },
];

function resolveOpponent(friendQuery?: string): { id: number; name: string; avatar: string } {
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
        avatar: prof?.mascotType === "sloth" ? "sloth" : "capybara",
      };
    }
    return {
      id: 201,
      name: friendQuery.trim(),
      avatar: "sloth",
    };
  }

  if (students.length > 0) {
    const pick = students[Math.floor(Math.random() * students.length)];
    const prof = profiles[String(pick.id_user)];
    return {
      id: pick.id_user,
      name: pick.last_name ? `${pick.name} ${pick.last_name}` : pick.name,
      avatar: prof?.mascotType === "sloth" ? "sloth" : "capybara",
    };
  }

  return FALLBACK_OPPONENTS[Math.floor(Math.random() * FALLBACK_OPPONENTS.length)];
}

export class StandaloneBattleSocket {
  public id: string = "player_local_socket";
  public connected: boolean = true;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private rooms: Map<string, ActiveRoomState> = new Map();
  private pendingMatchTimer: ReturnType<typeof setTimeout> | null = null;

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

  private handleJoinQueue(data?: { name?: string; avatar?: string; friendName?: string; subject?: string }): void {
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
      const uid = localDb.getActiveUserId();
      const bridge = (window as any).__arenaiBridge;
      let updatedStats = { winStreak: 0, utilizationIndex: 50 };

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
        });
        updatedStats = { winStreak: res.winStreak, utilizationIndex: res.utilizationIndex };
      } else {
        updatedStats = localDb.recordBattleOutcome(didPlayerWin);
      }

      room.nextRoundTimer = setTimeout(() => {
        this.emitToClient("game_over", {
          winnerId: finalWinnerId,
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
