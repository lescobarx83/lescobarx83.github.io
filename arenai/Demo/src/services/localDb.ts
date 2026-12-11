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
}

export interface StoredStudentProfile {
  learningStyle: string;
  mascotType: string;
  winStreak: number;
  utilizationIndex: number;
  battlesPlayed: number;
  battlesWon: number;
  quizzesCompleted?: number;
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
  id_subject: number;
  schedule_slot: string;
  modality: string;
  attendance_pct: number;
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
  battleStats: {
    winStreak: number;
    utilizationIndex: number;
    battlesPlayed: number;
    battlesWon: number;
  };
}

const DB_STORAGE_KEY = "arenai_standalone_db_v1";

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

function saveDb(db: StandaloneDatabaseSchema): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.warn("[StandaloneDB] Failed to persist state:", err);
  }
}

export function subscribeDbHydration(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener("arenai-db-hydrated", handler);
  window.addEventListener("arenai-auth-change", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("arenai-db-hydrated", handler);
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
    if (db.studentProfilesMap && db.studentProfilesMap[uid]) {
      return db.studentProfilesMap[uid];
    }
    return {
      learningStyle: "Visual",
      mascotType: "capybara",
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
    const next: StoredStudentProfile = { ...prev, ...patch };
    db.studentProfilesMap[String(userId)] = next;
    if (typeof patch.first_login === "boolean") {
      const u = db.users.find((x) => x.id_user === userId);
      if (u) u.first_login = patch.first_login;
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
};
