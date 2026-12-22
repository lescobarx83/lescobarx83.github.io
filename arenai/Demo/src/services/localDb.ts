export interface StoredInstitution {
  id_institution: number;
  name_institution: string;
  score_average: number;
}

export interface StoredSection {
  id_section: number;
  name: string;
  grade: string;
  id_institution: number;
  join_code?: string;
}

export interface StoredUser {
  id_user: number;
  username: string;
  email: string;
  password_hash: string;
  name: string;
  last_name: string | null;
  phone_number: string | null;
  id_institution: number | null;
  institution_name: string | null;
  role: "student" | "professor";
  first_login: boolean;
}

export interface StoredUserSection {
  id_user: number;
  id_section: number;
  role_in_section: "student" | "professor";
}

export interface StoredTopicScore {
  id_user: number;
  id_topic: number;
  topic_name: string;
  subject_name: string;
  score: number | null;
  last_updated?: string;
}

export interface StoredQuizAttempt {
  id_attempt?: string;
  subject_name: string;
  topic_name?: string;
  accuracy_pct: number;
  correct_count?: number;
  total_questions?: number;
  xp_gained?: number;
  completed_at: string;
}

export interface TopicHistoryPoint {
  id_class?: number;
  class_name?: string;
  date: string;
  score: number;
  source?: "quiz" | "battle" | "session" | "seed";
}

export interface StoredClassTemplate {
  id: number;
  name: string;
  subject_id?: number;
  subject_name: string;
  grade: string;
  section: string;
  topic_ids?: number[];
  description?: string;
  created_at?: string;
}

export interface StoredLiveSession {
  id: number;
  template_id?: number;
  name: string;
  subject_name: string;
  grade: string;
  section: string;
  id_section?: number;
  id_professor?: number;
  id_topic?: number;
  started_at: string;
  status: "running" | "finished";
}

export interface StoredStudentProfile {
  learningStyle: string;
  mascotType: string;
  mascotName?: string;
  profilePicture?: string;
  xp?: number;
  winStreak: number;
  utilizationIndex: number;
  battlesPlayed: number;
  battlesWon: number;
  quizzesCompleted?: number;
  quizHistory?: StoredQuizAttempt[];
}

export interface StoredProfessorProfile {
  department: string;
  specialty: string;
  academic_degree: string;
  office_hours: string;
}

export interface StoredTopic {
  id_topic: number;
  id_subject: number;
  subject_name: string;
  name_en: string;
  name_es: string;
  grade_level: string;
  difficulty: string;
}

export interface StoredTopicRelation {
  id_father_topic: number;
  id_son_topic: number;
  correlation_coefficient: number;
}

export interface StoredTopicResource {
  id_resource: number;
  id_topic: number;
  title_en: string;
  title_es: string;
  resource_type: string;
  summary_en: string;
  summary_es: string;
  duration_min: number;
}

export interface StoredClassSession {
  id_class: number;
  title_en: string;
  title_es: string;
  id_section: number;
  id_classroom: number;
  id_professor?: number;
  id_subject: number;
  id_topic?: number;
  schedule_slot: string;
  modality: string;
  attendance_pct: number;
  status?: "scheduled" | "running" | "finished";
  start_time?: string;
  end_time?: string;
  score_average?: number;
}

export interface StoredAssignment {
  id_assignment: number;
  title_en: string;
  title_es: string;
  id_section: number;
  id_topic: number;
  due_date: string;
  completion_rate: number;
  avg_score: number;
  task_type?: string;
}

export interface StoredQuizQuestion {
  id_question: number;
  prompt_en: string;
  prompt_es: string;
  correct_option: string;
  options_en: string[];
  options_es: string[];
  correct_index: number;
  socratic_hint_en: string;
  socratic_hint_es: string;
}

export interface StoredQuiz {
  id_quiz: number;
  title_en: string;
  title_es: string;
  subject_name: string;
  topic_name: string;
  time_limit_min: number;
  questions: StoredQuizQuestion[];
}

export interface StoredBattleRecord {
  room_code: string;
  subject_name: string;
  topic_name: string;
  id_player_one: number;
  id_player_two: number;
  id_winner: number;
  rounds_played: number;
  avg_delta_ms: number;
  critical_hits: number;
  sudden_death_triggered: number;
  played_at: string;
}

export interface StoredShopState {
  gold: number;
  gems: number;
  ownedIds: number[];
  equippedFrame?: number | null;
}

export interface StoredClanState {
  name: string;
  name_en?: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  notice_en: string;
  notice_es: string;
  members: Array<{
    id: number;
    name: string;
    role: string;
    avatar: string;
    online: boolean;
    trophies: number;
  }>;
  messages: Array<{
    id: number;
    sender: string;
    avatar: string;
    text: string;
    isMe: boolean;
  }>;
}

export interface StoredSupportTicket {
  id: number;
  username: string;
  role: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface StandaloneDatabaseSchema {
  institutions: StoredInstitution[];
  sections: StoredSection[];
  users: StoredUser[];
  userSections: StoredUserSection[];
  topicScores: StoredTopicScore[];
  studentProgressMap?: Record<string, StoredTopicScore[]>;
  studentProfilesMap?: Record<string, StoredStudentProfile>;
  professorProfilesMap?: Record<string, StoredProfessorProfile>;
  assignments?: StoredAssignment[];
  classSessions?: StoredClassSession[];
  topics?: StoredTopic[];
  topicRelations?: StoredTopicRelation[];
  topicResources?: StoredTopicResource[];
  quizzes?: StoredQuiz[];
  battleHistory?: StoredBattleRecord[];
  attendanceMap?: Record<string, Record<string, "present" | "absent" | "late">>;
  shopState?: Record<string, StoredShopState>;
  clanState?: StoredClanState;
  chatHistory?: Record<string, any[]>;
  supportTickets?: StoredSupportTicket[];
  quizHistory?: StoredQuizAttempt[];
  topicHistory?: Record<string, TopicHistoryPoint[]>;
  classTemplates?: StoredClassTemplate[];
  activeClassSession?: StoredLiveSession | null;
  battleStats: {
    winStreak: number;
    utilizationIndex: number;
    battlesPlayed: number;
    battlesWon: number;
  };
}

const DB_STORAGE_KEY = "arenai_standalone_db_v1";
const PFP_BACKUP_KEY = "arenai_profile_pictures_v1";
const VALID_PFP_IDS = new Set(["axolotl", "fox", "owl"]);

function readPfpBackupMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PFP_BACKUP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writePfpBackup(userId: number, pictureId: string): void {
  if (!VALID_PFP_IDS.has(pictureId)) return;
  try {
    const map = readPfpBackupMap();
    map[String(userId)] = pictureId;
    localStorage.setItem(PFP_BACKUP_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

const INITIAL_SEED: StandaloneDatabaseSchema = {
  institutions: [
    { id_institution: 1, name_institution: "Liceo de Costa Rica", score_average: 84.5 },
    { id_institution: 2, name_institution: "Colegio Científico de Costa Rica", score_average: 91.2 },
    { id_institution: 3, name_institution: "Ministerio de Educación Pública (MEP)", score_average: 82.0 },
  ],
  sections: [
    { id_section: 1, name: "1", grade: "7", id_institution: 1, join_code: "AREN-701" },
    { id_section: 2, name: "2", grade: "7", id_institution: 1, join_code: "AREN-702" },
    { id_section: 101, name: "1", grade: "10", id_institution: 1, join_code: "AREN-101" },
    { id_section: 102, name: "2", grade: "10", id_institution: 2, join_code: "AREN-102" },
  ],
  users: [
    {
      id_user: 1,
      username: "admin",
      email: "admin@arenai.edu.cr",
      password_hash: "ArenAIAdmin123",
      name: "Leonardo",
      last_name: "Escobar",
      phone_number: "8888-0000",
      id_institution: 1,
      institution_name: "Liceo de Costa Rica",
      role: "professor",
      first_login: false,
    },
    {
      id_user: 888,
      username: "professor",
      email: "prof@test.com",
      password_hash: "test",
      name: "Test Professor",
      last_name: "ArenAI",
      phone_number: "8888-1111",
      id_institution: 1,
      institution_name: "Liceo de Costa Rica",
      role: "professor",
      first_login: false,
    },
    {
      id_user: 999,
      username: "student",
      email: "student@test.com",
      password_hash: "test",
      name: "Test Student",
      last_name: "ArenAI",
      phone_number: null,
      id_institution: 1,
      institution_name: "Liceo de Costa Rica",
      role: "student",
      first_login: false,
    },
    {
      id_user: 2,
      username: "leo",
      email: "leo@students.arenai",
      password_hash: "ArenAI123",
      name: "Leonardo Escobar",
      last_name: null,
      phone_number: null,
      id_institution: 1,
      institution_name: "Liceo de Costa Rica",
      role: "student",
      first_login: false,
    },
    {
      id_user: 3,
      username: "nuevo",
      email: "nuevo@students.arenai",
      password_hash: "ArenAI123",
      name: "Estudiante Nuevo",
      last_name: null,
      phone_number: null,
      id_institution: 1,
      institution_name: "Liceo de Costa Rica",
      role: "student",
      first_login: true,
    },
  ],
  userSections: [
    { id_user: 1, id_section: 1, role_in_section: "professor" },
    { id_user: 888, id_section: 1, role_in_section: "professor" },
    { id_user: 999, id_section: 1, role_in_section: "student" },
    { id_user: 2, id_section: 1, role_in_section: "student" },
    { id_user: 3, id_section: 101, role_in_section: "student" },
  ],
  topicScores: [
    { id_user: 999, id_topic: 1, topic_name: "Algebra", subject_name: "Math", score: 85 },
    { id_user: 999, id_topic: 2, topic_name: "Geometry", subject_name: "Math", score: 45 },
    { id_user: 999, id_topic: 3, topic_name: "Calculus", subject_name: "Math", score: 92 },
    { id_user: 999, id_topic: 4, topic_name: "Statistics", subject_name: "Math", score: 60 },
  ],
  battleStats: {
    winStreak: 5,
    utilizationIndex: 82,
    battlesPlayed: 14,
    battlesWon: 12,
  },
};

function loadDb(): StandaloneDatabaseSchema {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(INITIAL_SEED));
      return structuredClone(INITIAL_SEED);
    }
    const parsed = JSON.parse(raw) as StandaloneDatabaseSchema;
    if (!parsed.users || !parsed.sections || !parsed.institutions) {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(INITIAL_SEED));
      return structuredClone(INITIAL_SEED);
    }
    if (!parsed.battleStats) {
      parsed.battleStats = { ...INITIAL_SEED.battleStats };
    }
    return parsed;
  } catch {
    return structuredClone(INITIAL_SEED);
  }
}

let isNotifyingDbUpdate = false;

function saveDb(db: StandaloneDatabaseSchema): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    if (!isNotifyingDbUpdate && typeof window !== "undefined") {
      isNotifyingDbUpdate = true;
      try {
        window.dispatchEvent(new CustomEvent("arenai-db-updated"));
      } finally {
        isNotifyingDbUpdate = false;
      }
    }
  } catch (err) {
    console.warn("[StandaloneDB] Failed to persist state:", err);
  }
}

export function subscribeDbHydration(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener("arenai-db-hydrated", handler);
  window.addEventListener("arenai-db-updated", handler);
  window.addEventListener("arenai-auth-change", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("arenai-db-hydrated", handler);
    window.removeEventListener("arenai-db-updated", handler);
    window.removeEventListener("arenai-auth-change", handler);
    window.removeEventListener("storage", handler);
  };
}

export const localDb = {
  getDb(): StandaloneDatabaseSchema {
    return loadDb();
  },

  saveDb(db: StandaloneDatabaseSchema): void {
    saveDb(db);
  },

  getActiveUserId(): number {
    try {
      const raw = localStorage.getItem("userData");
      if (raw) {
        const u = JSON.parse(raw);
        return Number(u?.id || u?.id_user || 999);
      }
    } catch {
      // Ignore
    }
    return 999;
  },

  getStudentProfile(userId?: number): StoredStudentProfile {
    const db = loadDb();
    const uid = String(userId ?? this.getActiveUserId());
    const backup = readPfpBackupMap();
    const backupPic =
      backup[uid] && VALID_PFP_IDS.has(backup[uid]) ? backup[uid] : undefined;
    if (db.studentProfilesMap && db.studentProfilesMap[uid]) {
      const stored = db.studentProfilesMap[uid];
      if (!stored.profilePicture && backupPic) {
        return { ...stored, profilePicture: backupPic };
      }
      return stored;
    }
    return {
      learningStyle: "Visual",
      mascotType: "capybara",
      profilePicture: backupPic,
      winStreak: db.battleStats?.winStreak ?? 5,
      utilizationIndex: db.battleStats?.utilizationIndex ?? 82,
      battlesPlayed: db.battleStats?.battlesPlayed ?? 14,
      battlesWon: db.battleStats?.battlesWon ?? 12,
      quizzesCompleted: 3,
    };
  },

  updateStudentProfile(
    userId: number,
    patch: Partial<StoredStudentProfile> & { first_login?: boolean }
  ): StoredStudentProfile {
    const db = loadDb();
    if (!db.studentProfilesMap) db.studentProfilesMap = {};
    const prev = this.getStudentProfile(userId);
    const { first_login, profilePicture, xp, mascotName, ...rest } = patch;
    const next: StoredStudentProfile = { ...prev, ...rest };
    if (typeof profilePicture === "string") {
      const trimmed = profilePicture.trim();
      if (VALID_PFP_IDS.has(trimmed)) {
        next.profilePicture = trimmed;
        writePfpBackup(userId, trimmed);
      }
    }
    if (typeof xp === "number" && Number.isFinite(xp)) {
      next.xp = Math.max(0, Math.round(xp));
    }
    if (typeof mascotName === "string" && mascotName.trim()) {
      next.mascotName = mascotName.trim();
    }
    db.studentProfilesMap[String(userId)] = next;
    if (typeof first_login === "boolean") {
      const u = db.users.find((x) => x.id_user === userId);
      if (u) u.first_login = first_login;
    }
    saveDb(db);
    return next;
  },

  getProfessorProfile(userId?: number): StoredProfessorProfile {
    const db = loadDb();
    const uid = String(userId ?? this.getActiveUserId());
    if (db.professorProfilesMap && db.professorProfilesMap[uid]) {
      return db.professorProfilesMap[uid];
    }
    return {
      department: "Docencia General",
      specialty: "Tutoría Adaptativa ArenAI",
      academic_degree: "Lic. Educación",
      office_hours: "Lunes a Viernes 14:00–16:00",
    };
  },

  updateProfessorProfile(
    userId: number,
    patch: Partial<StoredProfessorProfile> & { name?: string }
  ): StoredProfessorProfile {
    const db = loadDb();
    if (!db.professorProfilesMap) db.professorProfilesMap = {};
    const prev = this.getProfessorProfile(userId);
    const next: StoredProfessorProfile = {
      department: patch.department ?? prev.department,
      specialty: patch.specialty ?? prev.specialty,
      academic_degree: patch.academic_degree ?? prev.academic_degree,
      office_hours: patch.office_hours ?? prev.office_hours,
    };
    db.professorProfilesMap[String(userId)] = next;
    if (patch.name) {
      const user = db.users.find((u) => u.id_user === userId);
      if (user) {
        const parts = patch.name.trim().split(/\s+/);
        user.name = parts[0] || patch.name;
        user.last_name = parts.slice(1).join(" ") || user.last_name;
      }
    }
    saveDb(db);
    return next;
  },

  findUserByIdentifier(identifier: string): StoredUser | undefined {
    const db = loadDb();
    const clean = identifier.trim().toLowerCase();
    return db.users.find(
      (u) =>
        u.username.toLowerCase() === clean || u.email.toLowerCase() === clean
    );
  },

  findUserById(userId: number): StoredUser | undefined {
    const db = loadDb();
    return db.users.find((u) => u.id_user === userId);
  },

  findOrCreateInstitution(name: string): StoredInstitution {
    const db = loadDb();
    const cleanName = name.trim() || "Liceo de Costa Rica";
    const existing = db.institutions.find(
      (inst) => inst.name_institution.toLowerCase() === cleanName.toLowerCase()
    );
    if (existing) return existing;

    const nextId =
      db.institutions.reduce((max, i) => Math.max(max, i.id_institution), 0) + 1;
    const created: StoredInstitution = {
      id_institution: nextId,
      name_institution: cleanName,
      score_average: 80.0,
    };
    db.institutions.push(created);
    saveDb(db);
    return created;
  },

  createUser(params: {
    username: string;
    email: string;
    passwordHash: string;
    name: string;
    lastName: string | null;
    phoneNumber: string | null;
    idInstitution: number | null;
    institutionName: string | null;
    role: "student" | "professor";
    firstLogin?: boolean;
  }): StoredUser {
    const db = loadDb();
    const nextId =
      db.users.reduce((max, u) => Math.max(max, u.id_user), 1000) + 1;
    const newUser: StoredUser = {
      id_user: nextId,
      username: params.username,
      email: params.email,
      password_hash: params.passwordHash,
      name: params.name,
      last_name: params.lastName,
      phone_number: params.phoneNumber,
      id_institution: params.idInstitution,
      institution_name: params.institutionName,
      role: params.role,
      first_login: params.firstLogin ?? (params.role === "student"),
    };
    db.users.push(newUser);
    if (params.role === "student") {
      if (!db.studentProfilesMap) db.studentProfilesMap = {};
      db.studentProfilesMap[String(nextId)] = {
        learningStyle: "Visual",
        mascotType: "capybara",
        profilePicture: ["axolotl", "fox", "owl"][Math.abs(nextId) % 3],
        xp: 0,
        winStreak: 0,
        utilizationIndex: 50,
        battlesPlayed: 0,
        battlesWon: 0,
        quizzesCompleted: 0,
      };
    } else {
      if (!db.professorProfilesMap) db.professorProfilesMap = {};
      db.professorProfilesMap[String(nextId)] = {
        department: "Docencia General",
        specialty: "Tutoría Adaptativa ArenAI",
        academic_degree: "Lic. Educación",
        office_hours: "Lunes a Viernes 14:00–16:00",
      };
    }
    saveDb(db);
    return newUser;
  },

  updateUserOnboarding(userId: number, firstLogin: boolean): boolean {
    const db = loadDb();
    const user = db.users.find((u) => u.id_user === userId);
    if (!user) return false;
    user.first_login = !firstLogin ? true : false;
    saveDb(db);
    return true;
  },

  createSection(params: {
    sectionNumber: string;
    grade: string;
    institutionId: number;
  }): { conflict: boolean; section?: StoredSection } {
    const db = loadDb();
    const duplicate = db.sections.find(
      (s) =>
        s.id_institution === params.institutionId &&
        s.name === params.sectionNumber &&
        s.grade === params.grade
    );
    if (duplicate) {
      return { conflict: true, section: duplicate };
    }

    const nextId =
      db.sections.reduce((max, s) => Math.max(max, s.id_section), 120) + 1;
    const section: StoredSection = {
      id_section: nextId,
      name: params.sectionNumber,
      grade: params.grade,
      id_institution: params.institutionId,
      join_code: `AREN-${params.grade}${params.sectionNumber}${nextId}`,
    };
    db.sections.push(section);
    saveDb(db);
    return { conflict: false, section };
  },

  ensureSectionForStudent(
    sectionId: number,
    institutionId: number
  ): StoredSection {
    const db = loadDb();
    let sec = db.sections.find((s) => s.id_section === sectionId);
    if (!sec) {
      sec = {
        id_section: sectionId,
        name: String(sectionId),
        grade: "7",
        id_institution: institutionId,
        join_code: `AREN-7${sectionId}`,
      };
      db.sections.push(sec);
      saveDb(db);
    }
    return sec;
  },

  joinSection(
    classCode: string,
    studentId: number
  ): { alreadyJoined: boolean; section: StoredSection } {
    const db = loadDb();
    const cleanCode = classCode.trim();
    const upperCode = cleanCode.toUpperCase();
    const numericId = Number(cleanCode);

    let section = db.sections.find(
      (s) =>
        (s.join_code && s.join_code.toUpperCase() === upperCode) ||
        (!Number.isNaN(numericId) && numericId > 0 && s.id_section === numericId) ||
        s.name === cleanCode
    );

    if (!section) {
      const nextId =
        !Number.isNaN(numericId) && numericId > 0
          ? numericId
          : db.sections.reduce((m, s) => Math.max(m, s.id_section), 120) + 1;
      section = {
        id_section: nextId,
        name: cleanCode || String(nextId),
        grade: "10",
        id_institution: 1,
        join_code: upperCode.startsWith("AREN-") ? upperCode : `AREN-${nextId}`,
      };
      db.sections.push(section);
    }

    const existingLink = db.userSections.find(
      (us) =>
        us.id_user === studentId && us.id_section === section!.id_section
    );
    if (existingLink) {
      saveDb(db);
      return { alreadyJoined: true, section };
    }

    db.userSections.push({
      id_user: studentId,
      id_section: section.id_section,
      role_in_section: "student",
    });
    saveDb(db);
    return { alreadyJoined: false, section };
  },

  recordBattleOutcome(didWin: boolean): {
    winStreak: number;
    utilizationIndex: number;
  } {
    const bridge = (window as any).__arenaiBridge;
    if (bridge?.recordBattleMatch) {
      const nextStats = bridge.recordBattleMatch({
        didWin,
        id_player_one: this.getActiveUserId(),
        subject_name: localStorage.getItem("selectedSubject") || "Math",
      });
      return {
        winStreak: nextStats.winStreak,
        utilizationIndex: nextStats.utilizationIndex,
      };
    }

    const db = loadDb();
    db.battleStats.battlesPlayed += 1;
    if (didWin) {
      db.battleStats.battlesWon += 1;
      db.battleStats.winStreak += 1;
      db.battleStats.utilizationIndex = Math.min(100, db.battleStats.utilizationIndex + 10);
    } else {
      db.battleStats.winStreak = 0;
      db.battleStats.utilizationIndex = Math.min(100, db.battleStats.utilizationIndex + 2);
    }
    saveDb(db);
    return {
      winStreak: db.battleStats.winStreak,
      utilizationIndex: db.battleStats.utilizationIndex,
    };
  },

  getEnrichedTopicRelations(): StoredTopicRelation[] {
    const db = loadDb();
    const base = Array.isArray(db.topicRelations) ? [...db.topicRelations] : [];
    const extra: StoredTopicRelation[] = [
      { id_father_topic: 12, id_son_topic: 14, correlation_coefficient: 0.72 },
      { id_father_topic: 14, id_son_topic: 15, correlation_coefficient: 0.78 },
      { id_father_topic: 13, id_son_topic: 15, correlation_coefficient: 0.75 },
      { id_father_topic: 19, id_son_topic: 16, correlation_coefficient: 0.80 },
      { id_father_topic: 19, id_son_topic: 18, correlation_coefficient: 0.76 },
      { id_father_topic: 17, id_son_topic: 20, correlation_coefficient: 0.86 },
      { id_father_topic: 18, id_son_topic: 20, correlation_coefficient: 0.79 },
      { id_father_topic: 2, id_son_topic: 6, correlation_coefficient: 0.71 },
      { id_father_topic: 6, id_son_topic: 3, correlation_coefficient: 0.80 },
      { id_father_topic: 7, id_son_topic: 8, correlation_coefficient: 0.70 },
      { id_father_topic: 8, id_son_topic: 9, correlation_coefficient: 0.73 },
    ];
    extra.forEach((rel) => {
      if (
        !base.some(
          (r) =>
            Number(r.id_father_topic) === rel.id_father_topic &&
            Number(r.id_son_topic) === rel.id_son_topic
        )
      ) {
        base.push(rel);
      }
    });
    return base;
  },

  appendTopicHistory(
    userId: number,
    topicId: number,
    score: number,
    source: "quiz" | "battle" | "session" | "seed" = "quiz",
    className?: string
  ): void {
    const db = loadDb();
    if (!db.topicHistory) db.topicHistory = {};
    const key = `${userId}_${topicId}`;
    const list = db.topicHistory[key] ? [...db.topicHistory[key]] : [];
    list.unshift({
      date: new Date().toISOString().slice(0, 10),
      score: Math.max(0, Math.min(100, Math.round(score))),
      source,
      class_name: className,
    });
    db.topicHistory[key] = list.slice(0, 16);
    saveDb(db);
  },

  saveGeneratedQuiz(payload: {
    quizName: string;
    subject: string;
    topicName?: string;
    gradeLevel?: string;
    questions: Array<{
      text: string;
      topic?: string;
      points?: number;
      answers: Array<{ text: string; isCorrect: boolean }>;
      hint?: string;
    }>;
  }): StoredQuiz {
    const db = loadDb();
    if (!Array.isArray(db.quizzes)) db.quizzes = [];
    const nextQuizId = db.quizzes.reduce((m, q) => Math.max(m, Number(q.id_quiz) || 0), 100) + 1;
    let qSeq = nextQuizId * 100;
    const subjNorm =
      payload.subject === "SocialStudies" ? "Social Studies" : payload.subject || "Math";
    const storedQuestions: StoredQuizQuestion[] = payload.questions.map((q) => {
      qSeq += 1;
      const letters = ["A", "B", "C", "D", "E", "F"];
      const opts = q.answers.map((a, idx) => {
        const clean = a.text.replace(/^[A-F]\.\s*/, "");
        return `${letters[idx] || String(idx + 1)}. ${clean}`;
      });
      const correctIdx = Math.max(0, q.answers.findIndex((a) => a.isCorrect));
      const hint =
        q.hint ||
        `Break down "${q.topic || subjNorm}" step by step before picking your answer.`;
      return {
        id_question: qSeq,
        prompt_en: q.text,
        prompt_es: q.text,
        correct_option: letters[correctIdx] || "A",
        options_en: opts,
        options_es: opts,
        correct_index: correctIdx,
        socratic_hint_en: hint,
        socratic_hint_es: hint,
      };
    });
    const newQuiz: StoredQuiz = {
      id_quiz: nextQuizId,
      title_en: payload.quizName,
      title_es: payload.quizName,
      subject_name: subjNorm,
      topic_name: payload.topicName || payload.questions[0]?.topic || subjNorm,
      time_limit_min: Math.max(5, Math.ceil(storedQuestions.length * 1.5)),
      questions: storedQuestions,
    };
    db.quizzes.unshift(newQuiz);
    saveDb(db);
    return newQuiz;
  },

  getClassTemplates(): StoredClassTemplate[] {
    const db = loadDb();
    if (Array.isArray(db.classTemplates) && db.classTemplates.length > 0) {
      return db.classTemplates;
    }
    const seedSubjects = [
      { id: 1, name: "Math", topic: "Algebra", grade: "7", sec: "1" },
      { id: 1, name: "Math", topic: "Geometry", grade: "8", sec: "1" },
      { id: 1, name: "Math", topic: "Calculus", grade: "11", sec: "1" },
      { id: 2, name: "Science", topic: "Cell Biology", grade: "7", sec: "2" },
      { id: 2, name: "Science", topic: "Chemical Bonding", grade: "9", sec: "1" },
      { id: 2, name: "Science", topic: "Newtonian Mechanics", grade: "10", sec: "1" },
      { id: 3, name: "Social Studies", topic: "Costa Rican History", grade: "7", sec: "1" },
      { id: 3, name: "Social Studies", topic: "Civic Institutions", grade: "10", sec: "2" },
      { id: 3, name: "Social Studies", topic: "World Geography", grade: "8", sec: "1" },
      { id: 4, name: "Spanish", topic: "Morphosyntax", grade: "9", sec: "1" },
      { id: 4, name: "Spanish", topic: "Argumentative Essay", grade: "11", sec: "2" },
      { id: 4, name: "Spanish", topic: "Reading Comprehension", grade: "7", sec: "1" },
    ];
    const seeded: StoredClassTemplate[] = seedSubjects.map((item, idx) => {
      const matchedTopic = (db.topics || []).find(
        (tp) => tp.name_en.toLowerCase() === item.topic.toLowerCase()
      );
      return {
        id: idx + 1,
        name: `${item.topic} — ${item.grade}-${item.sec}`,
        subject_id: item.id,
        subject_name: item.name,
        grade: item.grade,
        section: item.sec,
        topic_ids: matchedTopic ? [matchedTopic.id_topic] : [],
        description: `Interactive session focusing on ${item.topic} (${item.name}).`,
        created_at: new Date().toISOString(),
      };
    });
    db.classTemplates = seeded;
    saveDb(db);
    return seeded;
  },

  createClassTemplate(payload: {
    name: string;
    subject_name: string;
    grade: string;
    section: string;
    description?: string;
    topic_ids?: number[];
  }): StoredClassTemplate {
    const db = loadDb();
    const list = Array.isArray(db.classTemplates) && db.classTemplates.length > 0
      ? [...db.classTemplates]
      : [...this.getClassTemplates()];
    const nextId = list.reduce((m, t) => Math.max(m, Number(t.id) || 0), 0) + 1;
    const subjIdMap: Record<string, number> = {
      Math: 1,
      Science: 2,
      "Social Studies": 3,
      Spanish: 4,
    };
    const subjNorm =
      payload.subject_name === "SocialStudies" ? "Social Studies" : payload.subject_name || "Math";
    const tpl: StoredClassTemplate = {
      id: nextId,
      name: payload.name.trim(),
      subject_id: subjIdMap[subjNorm] || 1,
      subject_name: subjNorm,
      grade: payload.grade || "7",
      section: payload.section || "1",
      topic_ids: payload.topic_ids || [],
      description: payload.description || `${subjNorm} session template`,
      created_at: new Date().toISOString(),
    };
    list.unshift(tpl);
    db.classTemplates = list;
    saveDb(db);
    return tpl;
  },

  startLiveClassSession(payload: {
    template_id?: number;
    name: string;
    subject_name: string;
    grade: string;
    section: string;
    id_professor?: number;
    id_topic?: number;
  }): StoredLiveSession {
    const db = loadDb();
    const sec = (db.sections || []).find(
      (s) => String(s.grade) === String(payload.grade) && String(s.name) === String(payload.section)
    );
    const live: StoredLiveSession = {
      id: Date.now(),
      template_id: payload.template_id,
      name: payload.name.trim() || `${payload.subject_name} Live`,
      subject_name: payload.subject_name,
      grade: payload.grade,
      section: payload.section,
      id_section: sec?.id_section,
      id_professor: payload.id_professor,
      id_topic: payload.id_topic,
      started_at: new Date().toISOString(),
      status: "running",
    };
    db.activeClassSession = live;
    saveDb(db);
    return live;
  },

  renameLiveClassSession(sessionId: number, newName: string): StoredLiveSession | null {
    const db = loadDb();
    if (db.activeClassSession && Number(db.activeClassSession.id) === Number(sessionId)) {
      db.activeClassSession = {
        ...db.activeClassSession,
        name: newName.trim() || db.activeClassSession.name,
      };
      saveDb(db);
      return db.activeClassSession;
    }
    return null;
  },

  endLiveClassSession(sessionId: number): StoredClassSession | null {
    const db = loadDb();
    const active = db.activeClassSession;
    if (!active || (sessionId && Number(active.id) !== Number(sessionId))) {
      return null;
    }
    const nextClassId =
      (db.classSessions || []).reduce((m, cs) => Math.max(m, Number(cs.id_class) || 0), 50) + 1;
    const subjIdMap: Record<string, number> = {
      Math: 1,
      Science: 2,
      "Social Studies": 3,
      Spanish: 4,
    };
    const startDt = new Date(active.started_at);
    const endDt = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const startStr = `${pad(startDt.getHours())}:${pad(startDt.getMinutes())}`;
    const endStr = `${pad(endDt.getHours())}:${pad(endDt.getMinutes())}`;

    // Compute real cohort avg score from SQLite progress
    const secStudents = (db.userSections || [])
      .filter((us) => active.id_section && Number(us.id_section) === Number(active.id_section) && us.role_in_section === "student")
      .map((us) => us.id_user);
    const ids = secStudents.length
      ? secStudents
      : (db.users || []).filter((u) => u.role === "student").map((u) => u.id_user);
    const vals: number[] = [];
    ids.forEach((uid) => {
      (db.studentProgressMap?.[String(uid)] || []).forEach((row) => {
        if (String(row.subject_name).toLowerCase() === active.subject_name.toLowerCase() && row.score !== null) {
          vals.push(Number(row.score));
        }
      });
    });
    const avgScore = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 78;

    const record: StoredClassSession = {
      id_class: nextClassId,
      title_en: active.name,
      title_es: active.name,
      id_section: active.id_section || 1,
      id_classroom: 1,
      id_professor: active.id_professor,
      id_subject: subjIdMap[active.subject_name] || 1,
      id_topic: active.id_topic,
      schedule_slot: `Today ${startStr}–${endStr}`,
      modality: "Live Arena",
      attendance_pct: 94,
      status: "finished",
      start_time: startStr,
      end_time: endStr,
      score_average: avgScore,
    };
    if (!Array.isArray(db.classSessions)) db.classSessions = [];
    db.classSessions.unshift(record);
    db.activeClassSession = null;
    saveDb(db);
    return record;
  },
};
