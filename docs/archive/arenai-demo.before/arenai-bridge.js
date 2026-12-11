/**
 * ArenAI Standalone Live Bridge (arenai/Demo/dist/arenai-bridge.js)
 * Connects compiled React/Ionic UI views (Main_Student, Leaderboard, TeacherAdmin,
 * StudentSection, CreateTask, Quiz, Chatbot, ProfessorChat, Login) to the live
 * SQLite-backed store in localStorage.arenai_standalone_db_v1 and optional
 * session-only Ollama / Gemini AI endpoints.
 */
(function initArenaiBridge() {
  const DB_NS = 'arenai_standalone_db_v1';
  const SUBJECT_TOPICS = {
    Math: ['Algebra', 'Geometry', 'Calculus', 'Statistics'],
    Science: ['Biology', 'Chemistry', 'Physics'],
    'Social Studies': ['History', 'Geography'],
    SocialStudies: ['History', 'Geography'],
    Spanish: ['Vocab', 'Grammar']
  };

  function readDb() {
    try {
      return JSON.parse(localStorage.getItem(DB_NS) || '{}');
    } catch {
      return {};
    }
  }

  function writeDb(db) {
    try {
      localStorage.setItem(DB_NS, JSON.stringify(db));
    } catch {}
  }

  function getActiveUser() {
    try {
      return JSON.parse(localStorage.getItem('userData') || 'null');
    } catch {
      return null;
    }
  }

  function getLang() {
    const attr = document.documentElement.getAttribute('lang');
    if (attr === 'es' || attr === 'en') return attr;
    try {
      return localStorage.getItem('i18nextLng') === 'es' ? 'es' : 'en';
    } catch {
      return 'en';
    }
  }

  function getUserTopicList(db, userId) {
    if (db.studentProgressMap && Array.isArray(db.studentProgressMap[String(userId)])) {
      return db.studentProgressMap[String(userId)];
    }
    return Array.isArray(db.topicScores) ? db.topicScores : [];
  }

  function ensureUserTopicList(db, userId) {
    const key = String(userId || 999);
    if (!db.studentProgressMap || typeof db.studentProgressMap !== 'object') {
      db.studentProgressMap = {};
    }
    if (!Array.isArray(db.studentProgressMap[key])) {
      db.studentProgressMap[key] = Array.isArray(db.topicScores)
        ? db.topicScores.map((t) => ({ ...t, id_user: Number(key) }))
        : [];
    }
    return db.studentProgressMap[key];
  }

  function getSubjectTopics(subjectKey, fallbackObj) {
    const db = readDb();
    const user = getActiveUser();
    const userId = user?.id || user?.id_user || 999;
    const rows = getUserTopicList(db, userId);
    if (!rows.length || !fallbackObj || !Array.isArray(fallbackObj.topics)) {
      return fallbackObj;
    }
    const normalizedSubj = subjectKey === 'SocialStudies' ? 'Social Studies' : subjectKey;
    const relevant = rows.filter(
      (r) => String(r.subject_name).toLowerCase() === String(normalizedSubj).toLowerCase()
    );
    if (!relevant.length) return fallbackObj;

    return {
      ...fallbackObj,
      topics: fallbackObj.topics.map((t) => {
        const match = relevant.find(
          (r) => String(r.topic_name).toLowerCase() === String(t.name).toLowerCase()
        );
        return match ? { ...t, percentage: Number(match.score) } : t;
      })
    };
  }

  function getLeaderboard() {
    const db = readDb();
    const users = Array.isArray(db.users) ? db.users.filter((u) => u.role === 'student') : [];
    if (!users.length) return null;

    const profiles = db.studentProfilesMap || {};
    const ranked = users.map((u) => {
      const prof = profiles[String(u.id_user)] || {};
      const topics = getUserTopicList(db, u.id_user);
      const quizAvg = topics.length
        ? Math.round(topics.reduce((acc, row) => acc + Number(row.score || 0), 0) / topics.length)
        : 78;
      const battlesWon = Number(prof.battlesWon ?? 4);
      const util = Number(prof.utilizationIndex ?? 75);
      const streak = Number(prof.winStreak ?? 2);
      const arenaScore = battlesWon * 220 + streak * 85;
      const totalScore = Math.round(arenaScore + quizAvg * 20 + util * 15);
      const mascot = String(prof.mascotType || '').toLowerCase().includes('sloth') ? 'SL' : 'AR';
      const displayName = u.last_name ? `${u.name} ${u.last_name}` : u.name || u.username;

      return {
        id: u.id_user,
        username: u.username,
        name: displayName,
        avatar: mascot,
        stats: {
          arena: arenaScore,
          quiz: quizAvg,
          utilization: util
        },
        totalScore
      };
    });

    return ranked.sort((a, b) => b.totalScore - a.totalScore).slice(0, 12);
  }

  function resolveSectionStudents(grade, sectionNum, subject) {
    const db = readDb();
    const users = Array.isArray(db.users) ? db.users.filter((u) => u.role === 'student') : [];
    if (!users.length) return null;

    const sections = Array.isArray(db.sections) ? db.sections : [];
    const targetSec = sections.find(
      (s) => String(s.grade) === String(grade) && String(s.name) === String(sectionNum)
    );
    const links = Array.isArray(db.userSections) ? db.userSections : [];
    let enrolled = [];
    if (targetSec) {
      const idSet = new Set(
        links
          .filter((l) => Number(l.id_section) === Number(targetSec.id_section))
          .map((l) => Number(l.id_user))
      );
      enrolled = users.filter((u) => idSet.has(Number(u.id_user)));
    }
    if (!enrolled.length) {
      enrolled = users.slice(0, 6);
    }

    const subjNorm = subject === 'SocialStudies' ? 'Social Studies' : (subject || 'Math');
    const attKey = `${grade}-${sectionNum}-${subjNorm}`;
    const savedAtt = (db.attendanceMap && db.attendanceMap[attKey]) || {};

    return enrolled.map((u) => {
      const displayName = u.last_name ? `${u.name} ${u.last_name}` : (u.name || u.username);
      const topics = getUserTopicList(db, u.id_user).filter(
        (t) => String(t.subject_name).toLowerCase() === String(subjNorm).toLowerCase()
      );
      const score = topics.length
        ? Math.round(topics.reduce((a, b) => a + Number(b.score || 0), 0) / topics.length)
        : 80;
      return {
        id: String(u.id_user),
        username: displayName,
        rawUsername: u.username,
        score,
        attendance: savedAtt[u.username] || 'present'
      };
    });
  }

  function saveTeacherRoster(grade, sectionNum, subject, rows) {
    if (!Array.isArray(rows)) return;
    const db = readDb();
    const subjNorm = subject === 'SocialStudies' ? 'Social Studies' : (subject || 'Math');
    const attKey = `${grade}-${sectionNum}-${subjNorm}`;
    if (!db.attendanceMap || typeof db.attendanceMap !== 'object') {
      db.attendanceMap = {};
    }
    db.attendanceMap[attKey] = db.attendanceMap[attKey] || {};

    rows.forEach((row) => {
      const uid = Number(row.id);
      const userObj = (db.users || []).find((u) => Number(u.id_user) === uid || u.name === row.username);
      const uname = userObj ? userObj.username : (row.rawUsername || row.username);
      db.attendanceMap[attKey][uname] = row.attendance || 'present';

      if (userObj && typeof row.score === 'number') {
        const list = ensureUserTopicList(db, userObj.id_user);
        let updated = false;
        list.forEach((t) => {
          if (String(t.subject_name).toLowerCase() === String(subjNorm).toLowerCase()) {
            t.score = Math.max(0, Math.min(100, Math.round(row.score)));
            updated = true;
          }
        });
        if (!updated) {
          list.push({
            id_user: userObj.id_user,
            id_topic: 1,
            topic_name: (SUBJECT_TOPICS[subjNorm] && SUBJECT_TOPICS[subjNorm][0]) || 'Algebra',
            subject_name: subjNorm,
            score: Math.max(0, Math.min(100, Math.round(row.score)))
          });
        }
        if (Number(userObj.id_user) === 999 && Array.isArray(db.topicScores)) {
          db.topicScores.forEach((t) => {
            if (String(t.subject_name).toLowerCase() === String(subjNorm).toLowerCase()) {
              t.score = Math.max(0, Math.min(100, Math.round(row.score)));
            }
          });
        }
      }
    });

    writeDb(db);
  }

  function recordQuizCompletion(subjectKey, accuracyPct) {
    const db = readDb();
    const user = getActiveUser();
    const uid = Number(user?.id || user?.id_user || 999);
    const subjNorm = subjectKey === 'SocialStudies' ? 'Social Studies' : (subjectKey || 'Math');
    const scoreVal = Math.max(0, Math.min(100, Math.round(Number(accuracyPct) || 75)));

    const list = ensureUserTopicList(db, uid);
    list.forEach((t) => {
      if (String(t.subject_name).toLowerCase() === String(subjNorm).toLowerCase()) {
        t.score = Math.min(100, Math.round((Number(t.score || 60) + scoreVal) / 2));
      }
    });
    if (uid === 999 && Array.isArray(db.topicScores)) {
      db.topicScores.forEach((t) => {
        if (String(t.subject_name).toLowerCase() === String(subjNorm).toLowerCase()) {
          t.score = Math.min(100, Math.round((Number(t.score || 60) + scoreVal) / 2));
        }
      });
    }
    if (db.studentProfilesMap && db.studentProfilesMap[String(uid)]) {
      const p = db.studentProfilesMap[String(uid)];
      p.utilizationIndex = Math.min(100, Number(p.utilizationIndex || 75) + 3);
    }
    if (db.battleStats) {
      db.battleStats.utilizationIndex = Math.min(100, Number(db.battleStats.utilizationIndex || 75) + 3);
    }
    writeDb(db);
  }

  function saveCreatedTask(task) {
    if (!task) return;
    const db = readDb();
    if (!Array.isArray(db.assignments)) db.assignments = [];
    const nextId = db.assignments.reduce((m, a) => Math.max(m, Number(a.id_assignment || 0)), 100) + 1;
    const isQuiz = task.taskType === 'quiz';
    const subj = (task.quizData && task.quizData.subject) || 'Math';
    const topics = (task.quizData && Array.isArray(task.quizData.selectedTopics) && task.quizData.selectedTopics.join(', ')) || '';
    const titleText = isQuiz
      ? `Quiz: ${subj}${topics ? ' (' + topics + ')' : ''}`
      : `Note: ${String((task.requirementData && task.requirementData.note) || 'Classroom task').slice(0, 60)}`;

    db.assignments.unshift({
      id_assignment: nextId,
      title_en: titleText,
      title_es: titleText,
      id_section: Number((task.selectedRecipients && task.selectedRecipients[0]) || 101) || 101,
      id_topic: 1,
      due_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      completion_rate: 0,
      avg_score: 0,
      task_type: task.taskType || 'quiz'
    });
    writeDb(db);
  }

  function recoverPassword() {
    const lang = getLang();
    return lang === 'es'
      ? 'Modo Demo Autónomo activo: usa student / test, leo / ArenAI123, professor / test o admin / ArenAIAdmin123 (también desde Controles Demo).'
      : 'Standalone Demo Mode active: sign in with student / test, leo / ArenAI123, professor / test, or admin / ArenAIAdmin123 (or 1-click Demo Controls).';
  }

  function buildDbContextSummary(isProf, userId, isEn) {
    const db = readDb();
    const assignments = Array.isArray(db.assignments) ? db.assignments : [];
    const students = (db.users || []).filter((u) => u.role === 'student');
    const topics = getUserTopicList(db, userId);

    if (isProf) {
      const activeSections = (db.sections || []).length;
      const pendingAssign = assignments.slice(0, 3).map((a) => (isEn ? a.title_en : a.title_es)).join(', ');
      return isEn
        ? `Live cohort snapshot: ${students.length} students across ${activeSections} sections. Recent assignments: ${pendingAssign || 'None'}.`
        : `Resumen en vivo del grupo: ${students.length} estudiantes en ${activeSections} secciones. Tareas recientes: ${pendingAssign || 'Ninguna'}.`;
    }

    const weakest = [...topics].sort((a, b) => Number(a.score) - Number(b.score)).slice(0, 2);
    const weakText = weakest.map((w) => `${w.topic_name} (${w.score}%)`).join(', ');
    const streak = (db.battleStats && db.battleStats.winStreak) || 0;
    return isEn
      ? `Your SQLite telemetry: Win streak ${streak}, lowest mastery topics: ${weakText || 'Geometry (45%), Statistics (60%)'}.`
      : `Tu progreso real en SQLite: Racha de ${streak} victorias, temas por reforzar: ${weakText || 'Geometry (45%), Statistics (60%)'}.`;
  }

  async function enhancedAiReply(payload, fallbackFn) {
    const prompt = String(payload?.prompt || '').trim();
    const role = String(payload?.userData?.role || 'student').toLowerCase();
    const isProf = role === 'professor' || role === 'teacher' || role === 'admin';
    const isEn = String(payload?.context?.language || getLang()).toLowerCase().startsWith('en');
    const userId = payload?.userData?.id || payload?.userData?.id_user || 999;

    // 1. Optional Local Ollama endpoint (configured by user in sessionStorage)
    let ollamaUrl = '';
    let ollamaModel = 'qwen2.5:7b';
    let geminiKey = '';
    try {
      ollamaUrl = sessionStorage.getItem('arenai_ollama_url') || '';
      ollamaModel = sessionStorage.getItem('arenai_ollama_model') || 'qwen2.5:7b';
      geminiKey = sessionStorage.getItem('arenai_gemini_key') || '';
    } catch {}

    const sysPrompt = isProf
      ? `You are ArenAI Curricular Assistant for a professor. ${buildDbContextSummary(true, userId, isEn)} Reply concisely in ${isEn ? 'English' : 'Spanish'} with actionable classroom diagnostics or lesson plans.`
      : `You are Aren (${payload?.agentConfig?.type || 'capybara'}), a Socratic tutor. ${buildDbContextSummary(false, userId, isEn)} Never give the final answer directly; guide step by step with concise questions in ${isEn ? 'English' : 'Spanish'}.`;

    if (ollamaUrl) {
      try {
        const res = await fetch(`${ollamaUrl.replace(/\/+$/, '')}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: ollamaModel,
            stream: false,
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: prompt }
            ]
          })
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.message?.content || data?.response;
          if (text) return `${text}\n\n[Live Ollama: ${ollamaModel}]`;
        }
      } catch {}
    }

    if (geminiKey) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: sysPrompt }] },
              contents: [{ role: 'user', parts: [{ text: prompt }] }]
            })
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return `${text}\n\n[Live Gemini API]`;
        }
      } catch {}
    }

    // 2. Context-aware offline SQLite engine
    const low = prompt.toLowerCase();
    const wantsProgress = /(progreso|reforz|tema|nota|score|mastery|weak|study|asignaci|tarea|quiz|clase|cohort|alumn|estudiant|progress|diagnostic)/i.test(low);
    if (wantsProgress) {
      const snapshot = buildDbContextSummary(isProf, userId, isEn);
      if (isProf) {
        return isEn
          ? `${snapshot}\n\nRecommendation: Prioritize a 15-minute targeted Socratic review on Geometry and Statistics, or assign a new 5-question quiz in /create-task.`
          : `${snapshot}\n\nRecomendación: Prioriza un repaso socrático de 15 minutos en Geometría y Estadística, o asigna una nueva tarea en /create-task.`;
      }
      return isEn
        ? `${snapshot}\n\nWhich of those weak topics do you want to tackle first with guided step-by-step practice?`
        : `${snapshot}\n\n¿Cuál de esos temas quieres practicar paso a paso primero sin que te dé la respuesta directa?`;
    }

    return fallbackFn();
  }

  window.__arenaiBridge = {
    getSubjectTopics,
    getLeaderboard,
    getTeacherRoster: resolveSectionStudents,
    getSectionStudents: resolveSectionStudents,
    saveTeacherRoster,
    saveCreatedTask,
    recordQuizCompletion,
    recoverPassword,
    enhancedAiReply
  };
})();
