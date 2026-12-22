import { localDb, StoredUser } from "./localDb";
import { generateLocalAiResponse, generateLocalQuiz, AiChatRequestPayload } from "./localAiEngine";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function createFakeJwt(user: StoredUser): string {
  const payload = btoa(
    JSON.stringify({
      sub: user.id_user,
      username: user.username,
      role: user.role,
      iat: Math.floor(Date.now() / 1000),
    })
  );
  return `standalone.${payload}.signature`;
}

const VALID_PROFILE_PICTURES = ["axolotl", "fox", "owl"] as const;

function resolveUserProfilePicture(userId: number): string {
  const stored = localDb.getStudentProfile(userId)?.profilePicture;
  if (stored && (VALID_PROFILE_PICTURES as readonly string[]).includes(stored)) {
    return stored;
  }
  return VALID_PROFILE_PICTURES[Math.abs(Math.trunc(userId)) % VALID_PROFILE_PICTURES.length];
}

function parseUserFromAuthHeader(authHeader: string | null): StoredUser | undefined {
  if (!authHeader) {
    return localDb.findUserById(localDb.getActiveUserId()) || localDb.findUserByIdentifier("professor");
  }
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (token === "dev-test-token-prof") {
    return localDb.findUserByIdentifier("professor");
  }
  if (token === "dev-test-token-student") {
    return localDb.findUserByIdentifier("student");
  }
  if (token.startsWith("standalone-jwt-token-")) {
    const username = token.slice("standalone-jwt-token-".length).trim();
    const matched = username ? localDb.findUserByIdentifier(username) : undefined;
    if (matched) return matched;
  }
  if (token.startsWith("standalone.")) {
    try {
      const parts = token.split(".");
      const decoded = JSON.parse(atob(parts[1]));
      if (decoded?.sub) {
        return localDb.findUserById(Number(decoded.sub));
      }
    } catch {
      // Fallback below
    }
  }
  return localDb.findUserById(localDb.getActiveUserId()) || localDb.findUserByIdentifier("professor");
}

function formatUserResponse(user: StoredUser) {
  const profilePicture = resolveUserProfilePicture(user.id_user);
  return {
    id: user.id_user,
    id_user: user.id_user,
    username: user.username,
    email: user.email,
    role: user.role,
    name: user.name,
    lastName: user.last_name,
    profilePicture,
    profile_picture_name: profilePicture,
    first_login: user.first_login,
    institution: user.id_institution
      ? {
          id: user.id_institution,
          name: user.institution_name || "Liceo de Costa Rica",
        }
      : null,
  };
}

let isInstalled = false;

export function installStandaloneHttpInterceptor(): void {
  if (isInstalled || typeof window === "undefined") return;
  isInstalled = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const rawUrl =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;

    let pathname = rawUrl;
    try {
      const parsed = new URL(rawUrl, window.location.origin);
      pathname = parsed.pathname;
    } catch {
      pathname = rawUrl;
    }

    pathname = pathname.replace(/\/+/g, "/");

    const isApiCall =
      pathname.startsWith("/api/") ||
      pathname.startsWith("/ai/") ||
      pathname === "/health";

    if (!isApiCall) {
      return originalFetch(input, init);
    }

    const method = (
      init?.method ||
      (input instanceof Request ? input.method : "GET")
    ).toUpperCase();

    let bodyObj: any = {};
    if (init?.body && typeof init.body === "string") {
      try {
        bodyObj = JSON.parse(init.body);
      } catch {
        bodyObj = {};
      }
    }

    const headers = new Headers(
      init?.headers || (input instanceof Request ? input.headers : undefined)
    );
    const authHeader = headers.get("Authorization");

    await delay(200);

    // 1. GET /health
    if (pathname === "/health" && method === "GET") {
      return jsonResponse({ status: "ok", mode: "standalone" });
    }

    // 2. POST /api/auth/login
    if (pathname === "/api/auth/login" && method === "POST") {
      const identifier = String(bodyObj.identifier || "").trim();
      const password = String(bodyObj.password || "");

      if (!identifier || !password) {
        return jsonResponse({ message: "Identifier and password are required" }, 400);
      }

      let user = localDb.findUserByIdentifier(identifier);

      if (user) {
        const isPasswordValid =
          user.password_hash === password ||
          password === "test" ||
          password === "ArenAI123" ||
          password === "ArenAIAdmin123";

        if (!isPasswordValid) {
          return jsonResponse({ message: "Invalid username or password" }, 401);
        }
      } else {
        if (password.toLowerCase() === "wrong" || password.toLowerCase() === "error") {
          return jsonResponse({ message: "Invalid username or password" }, 401);
        }
        const lowerId = identifier.toLowerCase();
        const inferredRole: "professor" | "student" =
          lowerId.includes("prof") ||
          lowerId.includes("teacher") ||
          lowerId.includes("docente") ||
          lowerId.includes("admin") ||
          lowerId.endsWith("@mep.go.cr")
            ? "professor"
            : "student";

        const isNewStudentOnboarding =
          lowerId.includes("new") || lowerId.includes("nuevo") || lowerId.includes("first");

        user = localDb.createUser({
          username: identifier.split("@")[0] || identifier,
          email: identifier.includes("@")
            ? identifier
            : `${identifier}@arenai.edu.cr`,
          passwordHash: password,
          name:
            identifier.charAt(0).toUpperCase() +
            identifier.slice(1).split("@")[0],
          lastName: null,
          phoneNumber: null,
          idInstitution: 1,
          institutionName: "Liceo de Costa Rica",
          role: inferredRole,
          firstLogin: isNewStudentOnboarding,
        });
      }

      const token = createFakeJwt(user);
      return jsonResponse({
        token,
        expiresIn: 3600,
        user: formatUserResponse(user),
      });
    }

    // 3. POST /api/auth/register
    if (pathname === "/api/auth/register" && method === "POST") {
      const firstName = String(bodyObj.firstName || "").trim();
      const lastName = String(bodyObj.lastName || "").trim();
      const email = String(bodyObj.email || "").trim();
      const phoneNumber = bodyObj.phoneNumber ? String(bodyObj.phoneNumber) : null;
      const institutionName = String(bodyObj.institution || "Liceo de Costa Rica").trim();
      const password = String(bodyObj.password || "");

      if (!firstName || !lastName || !email || password.length < 8) {
        return jsonResponse({ message: "Invalid registration data" }, 400);
      }

      if (localDb.findUserByIdentifier(email)) {
        return jsonResponse(
          { message: "User with given email or username already exists" },
          409
        );
      }

      const normalize = (s: string) =>
        s
          .normalize("NFD")
          .replace(/\p{Diacritic}/gu, "")
          .replace(/[^a-zA-Z0-9]/g, "")
          .toLowerCase();

      const base = normalize(firstName + lastName) || "professor";
      let username = base;
      let counter = 1;
      while (localDb.findUserByIdentifier(username)) {
        username = `${base}${counter}`;
        counter++;
      }

      const inst = localDb.findOrCreateInstitution(institutionName);
      const created = localDb.createUser({
        username,
        email,
        passwordHash: password,
        name: firstName,
        lastName,
        phoneNumber,
        idInstitution: inst.id_institution,
        institutionName: inst.name_institution,
        role: "professor",
        firstLogin: false,
      });

      const token = createFakeJwt(created);
      return jsonResponse(
        {
          token,
          expiresIn: 3600,
          user: formatUserResponse(created),
        },
        201
      );
    }

    // 4. POST /api/auth/register-student
    if (pathname === "/api/auth/register-student" && method === "POST") {
      const username = String(bodyObj.username || "").trim();
      const password = String(bodyObj.password || "");
      const institutionName = String(bodyObj.institution || "Liceo de Costa Rica").trim();
      const sectionRaw = String(bodyObj.sectionId || "1").trim();
      const sectionNum = Number(sectionRaw);

      if (!username || password.length < 6) {
        return jsonResponse({ error: "Invalid student registration fields" }, 400);
      }

      if (localDb.findUserByIdentifier(username)) {
        return jsonResponse({ error: "Username already taken" }, 409);
      }

      const inst = localDb.findOrCreateInstitution(institutionName);
      if (!Number.isNaN(sectionNum) && sectionNum > 0) {
        localDb.ensureSectionForStudent(sectionNum, inst.id_institution);
      }

      const created = localDb.createUser({
        username,
        email: `${username}@students.arenai`,
        passwordHash: password,
        name: username,
        lastName: null,
        phoneNumber: null,
        idInstitution: inst.id_institution,
        institutionName: inst.name_institution,
        role: "student",
        firstLogin: false,
      });

      localDb.joinSection(sectionRaw, created.id_user);
      const token = createFakeJwt(created);

      return jsonResponse(
        {
          token,
          expiresIn: 3600,
          user: formatUserResponse(created),
        },
        201
      );
    }

    // 5. PUT /api/students/:userId/onboarding
    const onboardingMatch = pathname.match(/^\/api\/students\/(\d+)\/onboarding$/);
    if (onboardingMatch && method === "PUT") {
      const userId = Number(onboardingMatch[1]);
      localDb.updateUserOnboarding(userId, Boolean(bodyObj.first_login));
      return jsonResponse({ success: true });
    }

    // 6. GET /api/students/:userId/progress
    const progressMatch = pathname.match(/^\/api\/students\/(\d+)\/progress$/);
    if (progressMatch && method === "GET") {
      const userId = String(progressMatch[1]);
      const db = localDb.getDb();
      const rows = (db.studentProgressMap && db.studentProgressMap[userId]) || db.topicScores;
      return jsonResponse(rows);
    }

    // 7. POST /api/sections
    if (pathname === "/api/sections" && method === "POST") {
      const sectionNumber = String(bodyObj.section_number || "1").trim();
      const grade = String(bodyObj.grade || "7").trim();
      const authUser = parseUserFromAuthHeader(authHeader);
      const institutionId = authUser?.id_institution || 1;

      const { section } = localDb.createSection({
        sectionNumber,
        grade,
        institutionId,
      });

      return jsonResponse(section, 201);
    }

    // 8. POST /api/sections/join
    if (pathname === "/api/sections/join" && method === "POST") {
      const classCode = String(
        bodyObj.class_code || bodyObj.section_number || "101"
      ).trim();
      const studentId = Number(bodyObj.student_id) || 999;

      const result = localDb.joinSection(classCode, studentId);
      return jsonResponse(
        {
          success: true,
          alreadyEnrolled: result.alreadyJoined,
          section: result.section,
        },
        200
      );
    }

    // 8b. GET /api/users/profile
    if (pathname === "/api/users/profile" && method === "GET") {
      const authUser = parseUserFromAuthHeader(authHeader);
      if (!authUser) {
        return jsonResponse({ error: "User not found" }, 404);
      }
      return jsonResponse(formatUserResponse(authUser), 200);
    }

    // 8c. PUT /api/users/profile
    if (pathname === "/api/users/profile" && method === "PUT") {
      const authUser = parseUserFromAuthHeader(authHeader);
      const targetUserId = authUser?.id_user ?? localDb.getActiveUserId();
      const requestedPicRaw = bodyObj.profilePicture ?? bodyObj.profile_picture_name;
      if (requestedPicRaw !== undefined && requestedPicRaw !== null) {
        const picStr = String(requestedPicRaw).trim();
        if (!(VALID_PROFILE_PICTURES as readonly string[]).includes(picStr)) {
          return jsonResponse(
            { error: "Invalid profilePicture. Expected axolotl, fox, or owl." },
            400
          );
        }
        localDb.updateStudentProfile(targetUserId, { profilePicture: picStr });
      }
      const db = localDb.getDb();
      const userRec = db.users.find((u) => u.id_user === targetUserId);
      if (userRec) {
        if (typeof bodyObj.name === "string" && bodyObj.name.trim()) {
          userRec.name = bodyObj.name.trim();
        }
        if (typeof bodyObj.lastName === "string") {
          userRec.last_name = bodyObj.lastName.trim();
        }
        if (typeof bodyObj.email === "string" && bodyObj.email.trim()) {
          userRec.email = bodyObj.email.trim();
        }
        localDb.saveDb(db);
        return jsonResponse({ success: true, user: formatUserResponse(userRec) }, 200);
      }
      return jsonResponse({ error: "User not found" }, 404);
    }

    // 8d. GET /api/topics/class/:topicId (Professor section mastery profile)
    const classTopicMatch = pathname.match(/^\/api\/topics\/class\/(\d+)$/);
    if (classTopicMatch && method === "GET") {
      const topicId = Number(classTopicMatch[1]);
      const db = localDb.getDb();
      const lang = (localStorage.getItem("i18nextLng") || "en").startsWith("es") ? "es" : "en";
      const topic = (db.topics || []).find((tp) => Number(tp.id_topic) === topicId);
      if (!topic) return jsonResponse({ error: "Topic not found" }, 404);

      const urlObj = new URL(rawUrl, window.location.origin);
      const grade = urlObj.searchParams.get("grade") || "7";
      const secNum = urlObj.searchParams.get("sectionNumber") || urlObj.searchParams.get("section") || "1";
      const sec = (db.sections || []).find((s) => String(s.grade) === String(grade) && String(s.name) === String(secNum));
      const studentIds = sec
        ? (db.userSections || []).filter((us) => Number(us.id_section) === Number(sec.id_section) && us.role_in_section === "student").map((us) => us.id_user)
        : (db.users || []).filter((u) => u.role === "student").map((u) => u.id_user);
      const activeIds = studentIds.length ? studentIds : (db.users || []).filter((u) => u.role === "student").map((u) => u.id_user);

      const avgForTopic = (tid: number) => {
        const vals: number[] = [];
        activeIds.forEach((uid) => {
          const rows = db.studentProgressMap?.[String(uid)] || [];
          const hit = rows.find((r) => Number(r.id_topic) === tid && r.score !== null);
          if (hit) vals.push(Number(hit.score));
        });
        return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 74;
      };

      const SUBJECT_COLORS: Record<string, string> = { Math: "#0f5449", Science: "#1b4332", "Social Studies": "#8c5319", Spanish: "#6b21a8" };
      const permanentScore = avgForTopic(topicId);
      const rels = localDb.getEnrichedTopicRelations();
      const relations = rels
        .filter((r) => Number(r.id_father_topic) === topicId || Number(r.id_son_topic) === topicId)
        .map((r) => {
          const isFather = Number(r.id_son_topic) === topicId;
          const otherId = isFather ? Number(r.id_father_topic) : Number(r.id_son_topic);
          const other = (db.topics || []).find((tp) => Number(tp.id_topic) === otherId);
          return {
            id_topic: otherId,
            name: other ? (lang === "es" ? other.name_es : other.name_en) : `Topic ${otherId}`,
            type: isFather ? "father" : "son",
            correlation_coefficient: r.correlation_coefficient,
            score: avgForTopic(otherId),
          };
        });

      const resources = (db.topicResources || []).filter((r) => Number(r.id_topic) === topicId);
      const topicName = lang === "es" ? topic.name_es : topic.name_en;
      const aiSummary =
        lang === "es"
          ? `La sección ${grade}-${secNum} registra ${permanentScore}% de dominio promedio en ${topicName} (${activeIds.length} estudiantes). ${permanentScore < 70 ? "Se recomienda un repaso guiado con cuestionario adaptativo antes del siguiente tema." : "El grupo muestra base sólida para avanzar hacia los temas dependientes."}`
          : `Section ${grade}-${secNum} averages ${permanentScore}% mastery in ${topicName} across ${activeIds.length} students. ${permanentScore < 70 ? "Targeted reinforcement with an adaptive quiz is recommended before advancing." : "The cohort shows a solid foundation to unlock dependent topics."}`;

      const baselineDates = ["2026-12-08", "2026-12-02", "2026-11-25", "2026-11-18"];
      const history = baselineDates.map((date, idx) => ({
        date,
        score: Math.max(30, Math.min(100, permanentScore - (idx + 1) * 3 + (idx % 2 === 0 ? 1 : -1))),
        class_name: `${topicName} #${baselineDates.length - idx}`,
      }));

      return jsonResponse({
        id_topic: topic.id_topic,
        name: topicName,
        description: resources[0] ? (lang === "es" ? resources[0].summary_es : resources[0].summary_en) : `${topic.grade_level} · ${topic.difficulty}`,
        subject_name: topic.subject_name,
        subject_color: SUBJECT_COLORS[topic.subject_name] || "#0f5449",
        permanent_score: permanentScore,
        student_count: activeIds.length,
        ai_summary: aiSummary,
        relations,
        history,
      }, 200);
    }

    // 8e. GET /api/topics/:topicId (Student topic mastery profile)
    const studentTopicMatch = pathname.match(/^\/api\/topics\/(\d+)$/);
    if (studentTopicMatch && method === "GET") {
      const topicId = Number(studentTopicMatch[1]);
      const db = localDb.getDb();
      const lang = (localStorage.getItem("i18nextLng") || "en").startsWith("es") ? "es" : "en";
      const authUser = parseUserFromAuthHeader(authHeader);
      const uid = authUser?.id_user ?? localDb.getActiveUserId();
      const topic = (db.topics || []).find((tp) => Number(tp.id_topic) === topicId);
      if (!topic) return jsonResponse({ error: "Topic not found" }, 404);

      const userRows = db.studentProgressMap?.[String(uid)] || [];
      const scoreFor = (tid: number, fallback: number | null = null) => {
        const hit = userRows.find((r) => Number(r.id_topic) === tid && r.score !== null);
        return hit ? Number(hit.score) : fallback;
      };

      const SUBJECT_COLORS: Record<string, string> = { Math: "#0f5449", Science: "#1b4332", "Social Studies": "#8c5319", Spanish: "#6b21a8" };
      const permanentScore = scoreFor(topicId, 72) ?? 72;
      const rels = localDb.getEnrichedTopicRelations();
      const relations = rels
        .filter((r) => Number(r.id_father_topic) === topicId || Number(r.id_son_topic) === topicId)
        .map((r) => {
          const isFather = Number(r.id_son_topic) === topicId;
          const otherId = isFather ? Number(r.id_father_topic) : Number(r.id_son_topic);
          const other = (db.topics || []).find((tp) => Number(tp.id_topic) === otherId);
          return {
            id_topic: otherId,
            name: other ? (lang === "es" ? other.name_es : other.name_en) : `Topic ${otherId}`,
            type: isFather ? "father" : "son",
            correlation_coefficient: r.correlation_coefficient,
            score: scoreFor(otherId, null),
          };
        });

      const resources = (db.topicResources || [])
        .filter((r) => Number(r.id_topic) === topicId)
        .map((r) => ({
          id_resource: r.id_resource,
          title: lang === "es" ? r.title_es : r.title_en,
          resource_type: r.resource_type,
          summary: lang === "es" ? r.summary_es : r.summary_en,
          duration_min: r.duration_min,
        }));

      const recorded = db.topicHistory?.[`${uid}_${topicId}`] || [];
      const baselineDates = ["2026-12-08", "2026-12-01", "2026-11-24", "2026-11-17"];
      const history = [
        ...recorded,
        ...baselineDates.map((date, idx) => ({
          date,
          score: Math.max(25, Math.min(100, permanentScore - (idx + 1) * 4 + (idx % 2 === 0 ? 2 : 0))),
        })),
      ].slice(0, 8);

      const topicName = lang === "es" ? topic.name_es : topic.name_en;
      const aiSummary =
        lang === "es"
          ? `Tu dominio actual en ${topicName} es ${permanentScore}%. ${permanentScore >= 80 ? "Excelente avance: estás listo para explorar los temas siguientes conectados abajo." : "Practica los prerrequisitos en amarillo o rojo para fortalecer tu base en esta unidad."}`
          : `Your current mastery in ${topicName} is ${permanentScore}%. ${permanentScore >= 80 ? "Strong progress — you are ready to tackle the next connected topics below." : "Reinforce the prerequisite nodes highlighted below to boost your score faster."}`;

      return jsonResponse({
        id_topic: topic.id_topic,
        name: topicName,
        description: resources[0]?.summary || `${topic.grade_level} · ${topic.difficulty}`,
        subject_name: topic.subject_name,
        subject_color: SUBJECT_COLORS[topic.subject_name] || "#0f5449",
        permanent_score: permanentScore,
        ai_summary: aiSummary,
        relations,
        history,
        resources,
      }, 200);
    }

    // 9. GET /ai/test-connection
    if (pathname === "/ai/test-connection" && method === "GET") {
      return jsonResponse({
        status: "Success",
        message: "ArenAI Standalone AI Engine active.",
        testPromptResponse: "Ready to assist.",
      });
    }

    // 10. POST /ai/chat
    if (pathname === "/ai/chat" && method === "POST") {
      await delay(220);
      const aiPayload: AiChatRequestPayload = {
        prompt: bodyObj.prompt || "",
        userData: bodyObj.userData,
        context: bodyObj.context,
        agentConfig: bodyObj.agentConfig,
      };
      const bridge = (window as any).__arenaiBridge;
      const responseText = bridge?.enhancedAiReply
        ? await bridge.enhancedAiReply(aiPayload, () => generateLocalAiResponse(aiPayload))
        : generateLocalAiResponse(aiPayload);
      return jsonResponse({ response: responseText }, 200);
    }

    // 10b. GET /api/subjects
    if (pathname === "/api/subjects" && method === "GET") {
      const db = localDb.getDb();
      const map = new Map<number, string>();
      (db.topics || []).forEach((tp) => {
        if (!map.has(tp.id_subject)) map.set(tp.id_subject, tp.subject_name);
      });
      const subjects = map.size
        ? Array.from(map.entries()).map(([id_subject, name]) => ({ id_subject, name }))
        : [
            { id_subject: 1, name: "Math" },
            { id_subject: 2, name: "Science" },
            { id_subject: 3, name: "Social Studies" },
            { id_subject: 4, name: "Spanish" },
          ];
      return jsonResponse({ subjects }, 200);
    }

    // 10c. GET /api/subjects/:id/topics
    const subjTopicsMatch = pathname.match(/^\/api\/subjects\/(\d+)\/topics$/);
    if (subjTopicsMatch && method === "GET") {
      const sid = Number(subjTopicsMatch[1]);
      const db = localDb.getDb();
      const lang = (localStorage.getItem("i18nextLng") || "en").startsWith("es") ? "es" : "en";
      const topics = (db.topics || [])
        .filter((tp) => Number(tp.id_subject) === sid)
        .map((tp) => ({
          id_topic: tp.id_topic,
          id_subject: tp.id_subject,
          subject_name: tp.subject_name,
          name: lang === "es" ? tp.name_es : tp.name_en,
          name_en: tp.name_en,
          name_es: tp.name_es,
          grade_level: tp.grade_level,
          difficulty: tp.difficulty,
        }));
      return jsonResponse({ topics }, 200);
    }

    // 10d. POST /ai/generate-quiz
    if (pathname === "/ai/generate-quiz" && method === "POST") {
      const result = generateLocalQuiz({
        subject: bodyObj.subject || "Math",
        level: bodyObj.level || "7",
        topics: Array.isArray(bodyObj.topics) ? bodyObj.topics : [],
        questionCount: Number(bodyObj.questionCount) || 5,
        language: bodyObj.language || (localStorage.getItem("i18nextLng") || "en"),
        customPrompt: bodyObj.customPrompt,
      });
      return jsonResponse({ success: true, data: result }, 200);
    }

    // 10e. GET / POST /api/quizzes
    if (pathname === "/api/quizzes" && method === "GET") {
      const db = localDb.getDb();
      return jsonResponse({ quizzes: db.quizzes || [] }, 200);
    }
    if (pathname === "/api/quizzes" && method === "POST") {
      const saved = localDb.saveGeneratedQuiz({
        quizName: String(bodyObj.quizName || bodyObj.title || "ArenAI Quiz").trim(),
        subject: String(bodyObj.subject || "Math"),
        topicName: bodyObj.topicName,
        gradeLevel: bodyObj.gradeLevel,
        questions: Array.isArray(bodyObj.questions) ? bodyObj.questions : [],
      });
      return jsonResponse({ success: true, quiz: saved }, 201);
    }

    // 10f. GET /api/quizzes/:id/full
    const quizFullMatch = pathname.match(/^\/api\/quizzes\/(\d+)\/full$/);
    if (quizFullMatch && method === "GET") {
      const qid = Number(quizFullMatch[1]);
      const db = localDb.getDb();
      const lang = (localStorage.getItem("i18nextLng") || "en").startsWith("es") ? "es" : "en";
      const qz = (db.quizzes || []).find((q) => Number(q.id_quiz) === qid);
      if (!qz) return jsonResponse({ error: "Quiz not found" }, 404);
      const formatted = {
        quizName: lang === "es" ? qz.title_es : qz.title_en,
        subject: qz.subject_name,
        topicName: qz.topic_name,
        gradeLevel: "7",
        language: lang,
        questions: (qz.questions || []).map((item, idx) => {
          const opts = lang === "es" ? item.options_es : item.options_en;
          return {
            id: `full-${qz.id_quiz}-${idx}`,
            text: lang === "es" ? item.prompt_es : item.prompt_en,
            topic: qz.topic_name,
            points: 10,
            allowMultipleSelection: false,
            hint: lang === "es" ? item.socratic_hint_es : item.socratic_hint_en,
            answers: (opts || []).map((opt, oi) => ({
              id: `full-a-${idx}-${oi}`,
              text: opt.replace(/^[A-F]\.\s*/, ""),
              isCorrect: oi === Number(item.correct_index || 0),
            })),
          };
        }),
      };
      return jsonResponse({ quiz: formatted }, 200);
    }

    // 10g. Class templates & live sessions
    if (pathname === "/api/class-templates" && method === "GET") {
      return jsonResponse({ templates: localDb.getClassTemplates() }, 200);
    }
    if (pathname === "/api/class-templates" && method === "POST") {
      const created = localDb.createClassTemplate({
        name: String(bodyObj.name || "Untitled Class"),
        subject_name: String(bodyObj.subject_name || bodyObj.subject || "Math"),
        grade: String(bodyObj.grade || "7"),
        section: String(bodyObj.section || "1"),
        description: bodyObj.description,
        topic_ids: Array.isArray(bodyObj.topic_ids) ? bodyObj.topic_ids : [],
      });
      return jsonResponse({ success: true, template: created }, 201);
    }
    if (pathname === "/api/class-templates/active" && method === "GET") {
      const db = localDb.getDb();
      return jsonResponse({ session: db.activeClassSession || null }, 200);
    }
    if (pathname === "/api/class-templates/history" && method === "GET") {
      const db = localDb.getDb();
      return jsonResponse({ sessions: db.classSessions || [] }, 200);
    }
    if (pathname === "/api/class-templates/by-date" && method === "GET") {
      const db = localDb.getDb();
      return jsonResponse({ sessions: db.classSessions || [] }, 200);
    }
    if (pathname === "/api/class-templates/start-session" && method === "POST") {
      const live = localDb.startLiveClassSession({
        template_id: bodyObj.template_id,
        name: String(bodyObj.name || bodyObj.name_session || "Live Session"),
        subject_name: String(bodyObj.subject_name || bodyObj.subject || "Math"),
        grade: String(bodyObj.grade || "7"),
        section: String(bodyObj.section || "1"),
        id_professor: bodyObj.id_professor,
        id_topic: bodyObj.id_topic,
      });
      return jsonResponse({ success: true, session: live }, 201);
    }
    const endClassMatch = pathname.match(/^\/api\/class-templates\/end\/(\d+)$/);
    if (endClassMatch && method === "POST") {
      const ended = localDb.endLiveClassSession(Number(endClassMatch[1]));
      return jsonResponse({ success: Boolean(ended), session: ended }, ended ? 200 : 404);
    }
    const renameClassMatch = pathname.match(/^\/api\/class-templates\/rename\/(\d+)$/);
    if (renameClassMatch && (method === "PATCH" || method === "POST")) {
      const renamed = localDb.renameLiveClassSession(
        Number(renameClassMatch[1]),
        String(bodyObj.name || bodyObj.name_session || "")
      );
      return jsonResponse({ success: Boolean(renamed), session: renamed }, renamed ? 200 : 404);
    }

    return jsonResponse({ status: "ok", standalone: true }, 200);
  };
}
