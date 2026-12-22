/**
 * ArenAI Standalone Live Bridge (arenai/Demo/public/arenai-bridge.js)
 * Connects React/Ionic UI views to the SQLite-backed store in
 * localStorage.arenai_standalone_db_v1 and optional session-only Ollama / Gemini AI endpoints.
 */
(function initArenaiBridge() {
  const DB_NS = 'arenai_standalone_db_v1';

  const SUBJECT_TOPICS = {
    Math: ['Algebra', 'Geometry', 'Calculus', 'Statistics', 'Trigonometry', 'Linear Systems'],
    Science: ['Cell Biology', 'Chemical Bonding', 'Newtonian Mechanics', 'Thermodynamics', 'Genetics'],
    'Social Studies': ['Costa Rican History', 'Civic Institutions', 'World Geography', 'Macroeconomics'],
    SocialStudies: ['Costa Rican History', 'Civic Institutions', 'World Geography', 'Macroeconomics'],
    Spanish: ['Morphosyntax', 'Argumentative Essay', 'Latin American Literature', 'Reading Comprehension', 'Rhetoric']
  };

  const TOPIC_ALIASES = {
    biology: ['cell biology', 'genetics'],
    chemistry: ['chemical bonding'],
    physics: ['newtonian mechanics', 'thermodynamics'],
    history: ['costa rican history'],
    geography: ['world geography'],
    vocab: ['reading comprehension', 'latin american literature'],
    grammar: ['morphosyntax', 'argumentative essay']
  };

  const TOPIC_ICONS = {
    Algebra: '∑',
    Geometry: '📐',
    Calculus: '∫',
    Statistics: '📊',
    Trigonometry: '△',
    'Linear Systems': '⊞',
    'Cell Biology': '🧬',
    'Chemical Bonding': '🧪',
    'Newtonian Mechanics': '⚛️',
    Thermodynamics: '🔥',
    Genetics: '🧬',
    'Costa Rican History': '📜',
    'Civic Institutions': '🏛️',
    'World Geography': '🗺️',
    Macroeconomics: '📈',
    Morphosyntax: '📝',
    'Argumentative Essay': '✍️',
    'Latin American Literature': '📚',
    'Reading Comprehension': '📖',
    Rhetoric: '🗣️'
  };

  function readDb() {
    try {
      return JSON.parse(localStorage.getItem(DB_NS) || '{}') || {};
    } catch {
      return {};
    }
  }

  function writeDb(db) {
    try {
      localStorage.setItem(DB_NS, JSON.stringify(db));
      if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
        window.dispatchEvent(new CustomEvent('arenai-db-updated'));
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  function getActiveUser() {
    try {
      return JSON.parse(localStorage.getItem('userData') || 'null');
    } catch {
      return null;
    }
  }

  function getActiveUserId() {
    const user = getActiveUser();
    return Number(user?.id || user?.id_user || 999);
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

  function normalizeSubject(subjectKey) {
    if (!subjectKey) return 'Math';
    const raw = String(subjectKey).trim();
    if (raw === 'SocialStudies' || raw.toLowerCase() === 'socialstudies' || raw.toLowerCase() === 'social studies') {
      return 'Social Studies';
    }
    if (raw.toLowerCase() === 'math' || raw.toLowerCase() === 'mathematics' || raw.toLowerCase() === 'matemáticas') {
      return 'Math';
    }
    if (raw.toLowerCase() === 'science' || raw.toLowerCase() === 'ciencias') {
      return 'Science';
    }
    if (raw.toLowerCase() === 'spanish' || raw.toLowerCase() === 'español') {
      return 'Spanish';
    }
    return raw;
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

  function matchScoreForTopic(rows, topicName) {
    const low = String(topicName || '').trim().toLowerCase();
    const direct = rows.find((r) => String(r.topic_name || '').toLowerCase() === low);
    if (direct) return Number(direct.score);
    const aliases = TOPIC_ALIASES[low];
    if (aliases) {
      const matched = rows.filter((r) => aliases.includes(String(r.topic_name || '').toLowerCase()));
      if (matched.length) {
        return Math.round(matched.reduce((sum, r) => sum + Number(r.score || 0), 0) / matched.length);
      }
    }
    return null;
  }

  function getTopics(subjectKey) {
    const db = readDb();
    const userId = getActiveUserId();
    const userScores = getUserTopicList(db, userId);
    const allTopics = Array.isArray(db.topics) ? db.topics : [];
    const normSubj = subjectKey ? normalizeSubject(subjectKey) : null;
    const filtered = normSubj
      ? allTopics.filter((t) => normalizeSubject(t.subject_name).toLowerCase() === normSubj.toLowerCase())
      : allTopics;

    return filtered.map((t) => {
      const score = matchScoreForTopic(userScores, t.name_en);
      return {
        ...t,
        score: score !== null ? score : 70
      };
    });
  }

  function getTopicRelations(topicId) {
    const db = readDb();
    const relations = Array.isArray(db.topicRelations) ? db.topicRelations : [];
    if (topicId === undefined || topicId === null) return relations;
    const tid = Number(topicId);
    return relations.filter(
      (r) => Number(r.id_father_topic) === tid || Number(r.id_son_topic) === tid
    );
  }

  function getTopicResources(topicIdOrSubject) {
    const db = readDb();
    const resources = Array.isArray(db.topicResources) ? db.topicResources : [];
    if (topicIdOrSubject === undefined || topicIdOrSubject === null) return resources;

    if (typeof topicIdOrSubject === 'number' || /^\d+$/.test(String(topicIdOrSubject))) {
      const tid = Number(topicIdOrSubject);
      return resources.filter((r) => Number(r.id_topic) === tid);
    }

    const normSubj = normalizeSubject(String(topicIdOrSubject));
    const topicIds = new Set(
      (Array.isArray(db.topics) ? db.topics : [])
        .filter((t) => normalizeSubject(t.subject_name).toLowerCase() === normSubj.toLowerCase())
        .map((t) => Number(t.id_topic))
    );
    return resources.filter((r) => topicIds.has(Number(r.id_topic)));
  }

  function getQuizzes(subjectKey) {
    const db = readDb();
    const quizzes = Array.isArray(db.quizzes) ? db.quizzes : [];
    if (!subjectKey) return quizzes;
    const normSubj = normalizeSubject(subjectKey).toLowerCase();
    return quizzes.filter((q) => normalizeSubject(q.subject_name).toLowerCase() === normSubj);
  }

  function getSubjectTopics(subjectKey, fallbackObj) {
    const db = readDb();
    const userId = getActiveUserId();
    const rows = getUserTopicList(db, userId);
    const normalizedSubj = normalizeSubject(subjectKey);
    const relevant = rows.filter(
      (r) => normalizeSubject(r.subject_name).toLowerCase() === normalizedSubj.toLowerCase()
    );

    if (!fallbackObj || !Array.isArray(fallbackObj.topics) || !fallbackObj.topics.length) {
      const sqlTopics = getTopics(normalizedSubj);
      if (!sqlTopics.length) return fallbackObj || { name: normalizedSubj, key: subjectKey, topics: [] };
      const lang = getLang();
      return {
        name: normalizedSubj,
        key: subjectKey === 'Social Studies' ? 'SocialStudies' : subjectKey,
        topics: sqlTopics.map((t) => ({
          id_topic: t.id_topic,
          name: lang === 'es' ? t.name_es : t.name_en,
          name_en: t.name_en,
          name_es: t.name_es,
          nameKey: `mainStudent.topics.${t.name_en}`,
          percentage: t.score,
          difficulty: t.difficulty,
          grade_level: t.grade_level,
          icon: TOPIC_ICONS[t.name_en] || '📘'
        }))
      };
    }

    if (!relevant.length) return fallbackObj;

    return {
      ...fallbackObj,
      topics: fallbackObj.topics.map((t) => {
        const matched = matchScoreForTopic(relevant, t.name);
        return matched !== null ? { ...t, percentage: matched } : t;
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
        mascotType: prof.mascotType || 'capybara',
        learningStyle: prof.learningStyle || 'Visual',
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

    const subjNorm = normalizeSubject(subject || 'Math');
    const attKey = `${grade}-${sectionNum}-${subjNorm}`;
    const savedAtt = (db.attendanceMap && db.attendanceMap[attKey]) || {};

    return enrolled.map((u) => {
      const displayName = u.last_name ? `${u.name} ${u.last_name}` : u.name || u.username;
      const topics = getUserTopicList(db, u.id_user).filter(
        (t) => normalizeSubject(t.subject_name).toLowerCase() === subjNorm.toLowerCase()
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
    const subjNorm = normalizeSubject(subject || 'Math');
    const attKey = `${grade}-${sectionNum}-${subjNorm}`;
    if (!db.attendanceMap || typeof db.attendanceMap !== 'object') {
      db.attendanceMap = {};
    }
    db.attendanceMap[attKey] = db.attendanceMap[attKey] || {};

    rows.forEach((row) => {
      const uid = Number(row.id);
      const userObj = (db.users || []).find((u) => Number(u.id_user) === uid || u.name === row.username);
      const uname = userObj ? userObj.username : row.rawUsername || row.username;
      db.attendanceMap[attKey][uname] = row.attendance || 'present';

      if (userObj && typeof row.score === 'number') {
        const list = ensureUserTopicList(db, userObj.id_user);
        let updated = false;
        list.forEach((t) => {
          if (normalizeSubject(t.subject_name).toLowerCase() === subjNorm.toLowerCase()) {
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
            if (normalizeSubject(t.subject_name).toLowerCase() === subjNorm.toLowerCase()) {
              t.score = Math.max(0, Math.min(100, Math.round(row.score)));
            }
          });
        }
      }
    });

    writeDb(db);
  }

  function ensureShopEntry(db, userId) {
    const key = String(userId || 999);
    if (!db.shopState || typeof db.shopState !== 'object') {
      db.shopState = {};
    }
    if (!db.shopState[key]) {
      db.shopState[key] = {
        gold: 1250,
        gems: 350,
        ownedIds: [1],
        equippedFrame: null
      };
    }
    return db.shopState[key];
  }

  function getShopState(userId) {
    const db = readDb();
    const uid = userId || getActiveUserId();
    return ensureShopEntry(db, uid);
  }

  function saveShopState(userId, nextState) {
    const db = readDb();
    const uid = userId || getActiveUserId();
    const cur = ensureShopEntry(db, uid);
    db.shopState[String(uid)] = {
      ...cur,
      ...(nextState || {})
    };
    writeDb(db);
    return db.shopState[String(uid)];
  }

  function recordQuizCompletion(subjectKey, accuracyPct, topicName) {
    const db = readDb();
    const uid = getActiveUserId();
    const subjNorm = normalizeSubject(subjectKey || 'Math');
    const scoreVal = Math.max(0, Math.min(100, Math.round(Number(accuracyPct) || 75)));

    const list = ensureUserTopicList(db, uid);
    const todayIso = new Date().toISOString().slice(0, 10);
    let matchedAny = false;
    list.forEach((t) => {
      const sameSubj = normalizeSubject(t.subject_name).toLowerCase() === subjNorm.toLowerCase();
      const sameTopic = !topicName || String(t.topic_name).toLowerCase() === String(topicName).toLowerCase();
      if (sameSubj && sameTopic) {
        t.score = Math.min(100, Math.round((Number(t.score || 60) + scoreVal) / 2));
        t.last_updated = todayIso;
        matchedAny = true;
      }
    });

    if (!matchedAny) {
      const subjectTopics = Array.isArray(db.topics)
        ? db.topics.filter((t) => normalizeSubject(t.subject_name).toLowerCase() === subjNorm.toLowerCase())
        : [];
      const targetTopic =
        (topicName && subjectTopics.find((t) => t.name_en.toLowerCase() === String(topicName).toLowerCase())) ||
        subjectTopics[0];
      if (targetTopic) {
        list.push({
          id_user: uid,
          id_topic: targetTopic.id_topic,
          topic_name: targetTopic.name_en,
          subject_name: subjNorm,
          score: scoreVal,
          last_updated: todayIso
        });
      }
    }

    if (uid === 999 && Array.isArray(db.topicScores)) {
      db.topicScores.forEach((t) => {
        if (normalizeSubject(t.subject_name).toLowerCase() === subjNorm.toLowerCase()) {
          t.score = Math.min(100, Math.round((Number(t.score || 60) + scoreVal) / 2));
        }
      });
    }
    if (!db.studentProfilesMap || typeof db.studentProfilesMap !== 'object') {
      db.studentProfilesMap = {};
    }
    if (!db.studentProfilesMap[String(uid)]) {
      db.studentProfilesMap[String(uid)] = {
        learningStyle: 'Visual',
        mascotType: 'capybara',
        winStreak: 0,
        utilizationIndex: 60,
        battlesPlayed: 0,
        battlesWon: 0,
        quizzesCompleted: 0
      };
    }
    const p = db.studentProfilesMap[String(uid)];
    p.utilizationIndex = Math.min(100, Number(p.utilizationIndex || 75) + 3);
    p.quizzesCompleted = Number(p.quizzesCompleted || 0) + 1;

    if (db.battleStats) {
      db.battleStats.utilizationIndex = Math.min(100, Number(db.battleStats.utilizationIndex || 75) + 3);
    }

    const histTarget = list.find((t) => normalizeSubject(t.subject_name).toLowerCase() === subjNorm.toLowerCase() && (!topicName || String(t.topic_name).toLowerCase() === String(topicName).toLowerCase()));
    if (histTarget && histTarget.id_topic) {
      if (!db.topicHistory || typeof db.topicHistory !== 'object') db.topicHistory = {};
      const hk = `${uid}_${histTarget.id_topic}`;
      if (!Array.isArray(db.topicHistory[hk])) db.topicHistory[hk] = [];
      db.topicHistory[hk].unshift({ date: todayIso, score: scoreVal, source: 'quiz' });
      db.topicHistory[hk] = db.topicHistory[hk].slice(0, 16);
    }

    const shop = ensureShopEntry(db, uid);
    shop.gold = Number(shop.gold || 0) + (scoreVal >= 80 ? 75 : 35);

    writeDb(db);
  }

  function recordBattleMatch(matchInfo) {
    const info = matchInfo || {};
    const db = readDb();
    const uid = Number(info.id_player_one || getActiveUserId());
    const didWin = Boolean(info.didWin);
    const subjNorm = normalizeSubject(info.subject_name || info.subject || 'Math');
    const xpDelta = Number.isFinite(Number(info.xpGained))
      ? Math.max(0, Math.round(Number(info.xpGained)))
      : (didWin ? 100 : (info.isDraw ? 50 : 25));

    if (!Array.isArray(db.battleHistory)) db.battleHistory = [];
    const roomCode = String(info.room_code || `ROOM-${uid}-${Date.now()}`);
    const opponentId = Number(info.id_player_two || (uid === 201 ? 202 : 201));
    const winnerId = Number(info.id_winner || (didWin ? uid : opponentId));
    const defaultTopic = (SUBJECT_TOPICS[subjNorm] && SUBJECT_TOPICS[subjNorm][0]) || 'Algebra';

    if (!db.battleHistory.some((b) => b.room_code === roomCode)) {
      db.battleHistory.unshift({
        room_code: roomCode,
        subject_name: subjNorm,
        topic_name: String(info.topic_name || defaultTopic),
        id_player_one: uid,
        id_player_two: opponentId,
        id_winner: winnerId,
        rounds_played: Math.max(1, Number(info.rounds_played) || 5),
        avg_delta_ms: Math.max(150, Number(info.avg_delta_ms) || 1050),
        critical_hits: Math.max(0, Number(info.critical_hits) || 1),
        sudden_death_triggered: info.sudden_death_triggered ? 1 : 0,
        played_at: String(info.played_at || new Date().toISOString().slice(0, 19).replace('T', ' '))
      });
    }

    if (!db.studentProfilesMap || typeof db.studentProfilesMap !== 'object') {
      db.studentProfilesMap = {};
    }
    const prev = db.studentProfilesMap[String(uid)] || {
      learningStyle: 'Visual',
      mascotType: 'capybara',
      winStreak: 0,
      utilizationIndex: 50,
      battlesPlayed: 0,
      battlesWon: 0
    };
    const prevWon = Number(prev.battlesWon || 0);
    const prevUtil = Number(prev.utilizationIndex || 50);
    const baseXp = typeof prev.xp === 'number' && Number.isFinite(prev.xp)
      ? prev.xp
      : Math.max(0, prevWon * 120 + prevUtil * 15);
    const nextPlayed = Number(prev.battlesPlayed || 0) + 1;
    const nextWon = prevWon + (didWin ? 1 : 0);
    const nextStats = {
      ...prev,
      battlesPlayed: nextPlayed,
      battlesWon: nextWon,
      winStreak: didWin ? Number(prev.winStreak || 0) + 1 : 0,
      utilizationIndex: Math.min(100, prevUtil + (didWin ? 10 : 2)),
      xp: Math.max(0, Math.round(baseXp + xpDelta)),
      winRate: nextPlayed > 0 ? Math.round((nextWon / nextPlayed) * 100) : 0
    };
    db.studentProfilesMap[String(uid)] = nextStats;

    if (!db.battleStats || uid === 999) {
      db.battleStats = {
        winStreak: nextStats.winStreak,
        utilizationIndex: nextStats.utilizationIndex,
        battlesPlayed: nextStats.battlesPlayed,
        battlesWon: nextStats.battlesWon
      };
    }

    const battleTopicName = String(info.topic_name || defaultTopic);
    const topicList = getUserTopicList(db, uid);
    const histMatch = topicList.find((t) =>
      normalizeSubject(t.subject_name).toLowerCase() === subjNorm.toLowerCase() &&
      String(t.topic_name).toLowerCase() === battleTopicName.toLowerCase()
    ) || (Array.isArray(db.topics) ? db.topics.find((t) =>
      normalizeSubject(t.subject_name).toLowerCase() === subjNorm.toLowerCase() &&
      (String(t.name_en || '').toLowerCase() === battleTopicName.toLowerCase() ||
       String(t.name_es || '').toLowerCase() === battleTopicName.toLowerCase())
    ) : null);
    if (histMatch && histMatch.id_topic) {
      if (!db.topicHistory || typeof db.topicHistory !== 'object') db.topicHistory = {};
      const hk = `${uid}_${histMatch.id_topic}`;
      if (!Array.isArray(db.topicHistory[hk])) db.topicHistory[hk] = [];
      const todayIso = new Date().toISOString().slice(0, 10);
      const battleScore = Math.max(0, Math.min(100, didWin ? Math.max(85, Number(histMatch.score || 80) + 4) : Math.max(40, Number(histMatch.score || 60) - 2)));
      db.topicHistory[hk].unshift({ date: todayIso, score: battleScore, source: 'battle' });
      db.topicHistory[hk] = db.topicHistory[hk].slice(0, 16);
    }

    const shop = ensureShopEntry(db, uid);
    shop.gold = Number(shop.gold || 0) + (didWin ? 60 : 20);
    if (didWin) shop.gems = Number(shop.gems || 0) + 10;

    writeDb(db);
    return nextStats;
  }

  function updateStudentProfile(userId, patch) {
    const db = readDb();
    const uid = Number(userId || getActiveUserId());
    if (!db.studentProfilesMap || typeof db.studentProfilesMap !== 'object') {
      db.studentProfilesMap = {};
    }
    const prev = db.studentProfilesMap[String(uid)] || {
      learningStyle: 'Visual',
      mascotType: 'capybara',
      winStreak: 0,
      utilizationIndex: 50,
      battlesPlayed: 0,
      battlesWon: 0
    };
    const next = { ...prev };
    if (patch && patch.learningStyle) {
      const low = String(patch.learningStyle)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      if (low.includes('log')) next.learningStyle = 'Logico';
      else if (low.includes('kin')) next.learningStyle = 'Kinestesico';
      else if (low.includes('sig') || low.includes('mean')) next.learningStyle = 'Significativo';
      else next.learningStyle = 'Visual';
    }
    if (patch && patch.mascotType) {
      next.mascotType = String(patch.mascotType).toLowerCase().includes('sloth') ? 'sloth' : 'capybara';
    }
    if (patch && typeof patch.profilePicture === 'string') {
      const trimmedPic = patch.profilePicture.trim();
      if (trimmedPic === 'axolotl' || trimmedPic === 'fox' || trimmedPic === 'owl') {
        next.profilePicture = trimmedPic;
        try {
          const pfpMapRaw = localStorage.getItem('arenai_profile_pictures_v1');
          const pfpMap = pfpMapRaw ? JSON.parse(pfpMapRaw) : {};
          if (pfpMap && typeof pfpMap === 'object') {
            pfpMap[String(uid)] = trimmedPic;
            localStorage.setItem('arenai_profile_pictures_v1', JSON.stringify(pfpMap));
          }
        } catch {
          // ignore storage errors
        }
      }
    }
    if (patch && typeof patch.xp === 'number' && Number.isFinite(patch.xp)) {
      next.xp = Math.max(0, Math.round(patch.xp));
    }
    if (patch && typeof patch.mascotName === 'string' && patch.mascotName.trim()) {
      next.mascotName = patch.mascotName.trim();
    }
    if (patch && Array.isArray(patch.quizHistory)) {
      next.quizHistory = patch.quizHistory;
    }
    if (patch && typeof patch.first_login === 'boolean' && Array.isArray(db.users)) {
      const u = db.users.find((x) => Number(x.id_user) === uid);
      if (u) u.first_login = patch.first_login;
    }
    db.studentProfilesMap[String(uid)] = next;
    writeDb(db);
    return next;
  }

  function getProfessorProfile(userId) {
    const db = readDb();
    const uid = String(userId || getActiveUserId());
    const map = db.professorProfilesMap || {};
    return (
      map[uid] || {
        department: 'Docencia General',
        specialty: 'Tutoría Adaptativa ArenAI',
        academic_degree: 'Lic. Educación',
        office_hours: 'Lunes a Viernes 14:00–16:00'
      }
    );
  }

  function getClanState() {
    const db = readDb();
    if (db.clanState && typeof db.clanState === 'object') {
      return db.clanState;
    }
    const students = (Array.isArray(db.users) ? db.users : [])
      .filter((u) => u.role === 'student')
      .slice(0, 6);
    const profiles = db.studentProfilesMap || {};
    const members = students.map((u, idx) => {
      const prof = profiles[String(u.id_user)] || {};
      const trophies = Number(prof.battlesWon || 4) * 90 + Number(prof.utilizationIndex || 70) * 5;
      return {
        id: u.id_user,
        name: u.last_name ? `${u.name} ${u.last_name}` : u.name || u.username,
        role: idx === 0 ? 'Líder' : idx === 1 ? 'Veterano' : 'Miembro',
        avatar: String(prof.mascotType || '').includes('sloth') ? '🦥' : '🦫',
        online: idx < 3,
        trophies
      };
    });

    const initialClan = {
      name: 'Los Eruditos',
      name_en: 'The Scholars',
      level: 5,
      xp: 2450,
      nextLevelXp: 3000,
      notice_en: 'Remember to complete the Math Socratic sprint before Friday!',
      notice_es: '¡Recuerden completar la misión de matemáticas antes del viernes!',
      members,
      messages: [
        { id: 1, sender: members[0]?.name || 'Sofia V.', avatar: '🦫', text: '¿Alguien revisó la guía de Álgebra?', isMe: false },
        { id: 2, sender: members[1]?.name || 'Leonardo E.', avatar: '🦫', text: 'Sí, despeja primero la variable antes de dividir.', isMe: false }
      ]
    };
    db.clanState = initialClan;
    writeDb(db);
    return initialClan;
  }

  function saveClanState(nextClan) {
    const db = readDb();
    db.clanState = nextClan;
    writeDb(db);
    return db.clanState;
  }

  function getChatHistory(key) {
    const db = readDb();
    if (!db.chatHistory || typeof db.chatHistory !== 'object') return [];
    return Array.isArray(db.chatHistory[key]) ? db.chatHistory[key] : [];
  }

  function saveChatHistory(key, messages) {
    const db = readDb();
    if (!db.chatHistory || typeof db.chatHistory !== 'object') {
      db.chatHistory = {};
    }
    db.chatHistory[key] = Array.isArray(messages) ? messages.slice(-60) : [];
    writeDb(db);
  }

  function getSupportTickets() {
    const db = readDb();
    return Array.isArray(db.supportTickets) ? db.supportTickets : [];
  }

  function addSupportTicket(ticket) {
    const db = readDb();
    if (!Array.isArray(db.supportTickets)) db.supportTickets = [];
    const created = {
      id: Date.now(),
      username: String(ticket?.username || getActiveUser()?.username || 'guest'),
      role: String(ticket?.role || getActiveUser()?.role || 'student'),
      subject: String(ticket?.subject || 'General Inquiry'),
      message: String(ticket?.message || ''),
      createdAt: new Date().toISOString()
    };
    db.supportTickets.unshift(created);
    writeDb(db);
    return created;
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
    const prof = (db.studentProfilesMap && db.studentProfilesMap[String(userId)]) || {};

    if (isProf) {
      const activeSections = (db.sections || []).length;
      const pendingAssign = assignments.slice(0, 3).map((a) => (isEn ? a.title_en : a.title_es)).join(', ');
      return isEn
        ? `Live cohort snapshot: ${students.length} students across ${activeSections} sections. Recent assignments: ${pendingAssign || 'None'}.`
        : `Resumen en vivo del grupo: ${students.length} estudiantes en ${activeSections} secciones. Tareas recientes: ${pendingAssign || 'Ninguna'}.`;
    }

    const weakest = [...topics].sort((a, b) => Number(a.score) - Number(b.score)).slice(0, 2);
    const weakText = weakest.map((w) => `${w.topic_name} (${w.score}%)`).join(', ');
    const streak = prof.winStreak ?? (db.battleStats && db.battleStats.winStreak) ?? 0;
    const style = prof.learningStyle || 'Visual';
    return isEn
      ? `Your SQLite telemetry (${style} style): Win streak ${streak}, lowest mastery topics: ${weakText || 'Geometry (45%), Statistics (60%)'}.`
      : `Tu progreso real en SQLite (estilo ${style}): Racha de ${streak} victorias, temas por reforzar: ${weakText || 'Geometry (45%), Statistics (60%)'}.`;
  }

  async function enhancedAiReply(payload, fallbackFn) {
    const prompt = String(payload?.prompt || '').trim();
    const role = String(payload?.userData?.role || 'student').toLowerCase();
    const isProf = role === 'professor' || role === 'teacher' || role === 'admin';
    const isEn = String(payload?.context?.language || getLang()).toLowerCase().startsWith('en');
    const userId = payload?.userData?.id || payload?.userData?.id_user || getActiveUserId();

    let ollamaUrl = '';
    let ollamaModel = 'qwen2.5:7b';
    let geminiKey = '';
    try {
      ollamaUrl = sessionStorage.getItem('arenai_ollama_url') || '';
      ollamaModel = sessionStorage.getItem('arenai_ollama_model') || 'qwen2.5:7b';
      geminiKey = sessionStorage.getItem('arenai_gemini_key') || '';
    } catch {
      // Ignore sessionStorage restriction
    }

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
      } catch {
        // Fallback cleanly to offline engine
      }
    }

    if (geminiKey) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite-001:generateContent?key=${encodeURIComponent(geminiKey)}`,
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
      } catch {
        // Fallback cleanly to offline engine
      }
    }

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

    return typeof fallbackFn === 'function' ? fallbackFn() : buildDbContextSummary(isProf, userId, isEn);
  }

  window.__arenaiBridge = {
    getSubjectTopics,
    getTopics,
    getTopicRelations,
    getTopicResources,
    getQuizzes,
    getLeaderboard,
    getTeacherRoster: resolveSectionStudents,
    getSectionStudents: resolveSectionStudents,
    saveTeacherRoster,
    saveCreatedTask,
    recordQuizCompletion,
    recordBattleMatch,
    updateStudentProfile,
    getProfessorProfile,
    getShopState,
    saveShopState,
    getClanState,
    saveClanState,
    getChatHistory,
    saveChatHistory,
    getSupportTickets,
    addSupportTicket,
    recoverPassword,
    enhancedAiReply
  };
})();
