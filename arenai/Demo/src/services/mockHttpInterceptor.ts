import { localDb, StoredUser } from "./localDb";
import { generateLocalAiResponse, AiChatRequestPayload } from "./localAiEngine";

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

function parseUserFromAuthHeader(authHeader: string | null): StoredUser | undefined {
  if (!authHeader) return localDb.findUserByIdentifier("professor");
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (token === "dev-test-token-prof") {
    return localDb.findUserByIdentifier("professor");
  }
  if (token === "dev-test-token-student") {
    return localDb.findUserByIdentifier("student");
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
  return localDb.findUserByIdentifier("professor");
}

function formatUserResponse(user: StoredUser) {
  return {
    id: user.id_user,
    id_user: user.id_user,
    username: user.username,
    email: user.email,
    role: user.role,
    name: user.name,
    lastName: user.last_name,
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

    return jsonResponse({ status: "ok", standalone: true }, 200);
  };
}
