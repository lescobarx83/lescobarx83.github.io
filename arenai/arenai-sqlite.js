/**
 * ArenAI Browser SQLite WASM Runtime + IndexedDB Persistence + Standalone DB Sync
 * Loads ./data/arenai.sqlite via local ./lib/sql-wasm.js, persists mutations in IndexedDB,
 * syncs institutions/sections/users/scores into localStorage.arenai_standalone_db_v1
 * for /arenai/Demo/dist/, and powers the interactive SQLite Workbench UI.
 */
(function initArenaiSqliteWorkbench() {
  const DB_SEED_URL = './data/arenai.sqlite';
  const IDB_NAME = 'arenai_sqlite_idb';
  const IDB_STORE = 'blobs';
  const IDB_NAMESPACE = 'arenai_sqlite_v1';
  const STANDALONE_STORAGE_NS = 'arenai_standalone_db_v1';

  const PRESET_QUERIES = {
    classes: {
      sql: `SELECT c.id_class AS ID,
       CASE WHEN '{{LANG}}'='es' THEN c.title_es ELSE c.title_en END AS Class,
       s.grade || '-' || s.name AS Section,
       r.room_code || ' · ' || r.room_name AS Classroom,
       u.name || COALESCE(' ' || u.last_name, '') AS Professor,
       CASE WHEN '{{LANG}}'='es' THEN sub.name_es ELSE sub.name_en END AS Subject,
       CASE WHEN '{{LANG}}'='es' THEN t.name_es ELSE t.name_en END AS Topic,
       c.schedule_slot AS Schedule,
       c.modality AS Modality,
       c.attendance_pct || '%' AS Attendance
FROM class_session c
JOIN section s ON s.id_section = c.id_section
JOIN classroom r ON r.id_classroom = c.id_classroom
JOIN user u ON u.id_user = c.id_professor
JOIN subject sub ON sub.id_subject = c.id_subject
JOIN topic t ON t.id_topic = c.id_topic
ORDER BY c.id_class;`
    },
    students: {
      sql: `SELECT u.id_user AS ID,
       u.username AS Username,
       u.name || COALESCE(' ' || u.last_name, '') AS Student,
       u.institution_name AS Institution,
       COALESCE(s.grade || '-' || s.name, 'N/A') AS Section,
       sp.learning_style AS CognitiveStyle,
       sp.mascot_type AS Mascot,
       sp.win_streak AS WinStreak,
       sp.utilization_index AS UtilIndex,
       sp.battles_won || '/' || sp.battles_played AS W_L
FROM user u
JOIN student_profile sp ON sp.id_student = u.id_user
LEFT JOIN user_section us ON us.id_user = u.id_user AND us.role_in_section = 'student'
LEFT JOIN section s ON s.id_section = us.id_section
WHERE u.role = 'student'
ORDER BY sp.utilization_index DESC, u.id_user;`
    },
    professors: {
      sql: `SELECT u.id_user AS ID,
       u.username AS Username,
       u.name || COALESCE(' ' || u.last_name, '') AS Professor,
       u.email AS Email,
       u.institution_name AS Institution,
       pp.department AS Department,
       pp.specialty AS Specialty,
       COUNT(DISTINCT c.id_class) AS ActiveClasses
FROM user u
JOIN professor_profile pp ON pp.id_professor = u.id_user
LEFT JOIN class_session c ON c.id_professor = u.id_user
WHERE u.role = 'professor'
GROUP BY u.id_user
ORDER BY ActiveClasses DESC, u.id_user;`
    },
    curriculum: {
      sql: `SELECT t.id_topic AS ID,
       CASE WHEN '{{LANG}}'='es' THEN sub.name_es ELSE sub.name_en END AS Subject,
       CASE WHEN '{{LANG}}'='es' THEN t.name_es ELSE t.name_en END AS Topic,
       t.grade_level AS Grade,
       t.difficulty AS Level,
       COALESCE((SELECT GROUP_CONCAT(
         CASE WHEN '{{LANG}}'='es' THEN tf.name_es ELSE tf.name_en END || ' (' || printf('%.2f', rel.correlation_coefficient) || ')',
         ', '
       ) FROM topic_father_son_relation rel JOIN topic tf ON tf.id_topic = rel.id_father_topic WHERE rel.id_son_topic = t.id_topic), 'Root Topic') AS Prerequisites
FROM topic t
JOIN subject sub ON sub.id_subject = t.id_subject
ORDER BY sub.id_subject, t.id_topic;`
    },
    quizzes: {
      sql: `SELECT a.id_assignment AS ID,
       CASE WHEN '{{LANG}}'='es' THEN a.title_es ELSE a.title_en END AS Assignment,
       s.grade || '-' || s.name AS Section,
       CASE WHEN '{{LANG}}'='es' THEN t.name_es ELSE t.name_en END AS Topic,
       u.name || COALESCE(' ' || u.last_name, '') AS Professor,
       a.due_date AS DueDate,
       a.completion_rate || '%' AS Completed,
       printf('%.1f', a.avg_score) AS AvgScore
FROM assignment a
JOIN section s ON s.id_section = a.id_section
JOIN topic t ON t.id_topic = a.id_topic
JOIN user u ON u.id_user = a.id_professor
ORDER BY a.due_date;`
    },
    battles: {
      sql: `SELECT b.room_code AS Room,
       CASE WHEN '{{LANG}}'='es' THEN sub.name_es ELSE sub.name_en END AS Subject,
       CASE WHEN '{{LANG}}'='es' THEN t.name_es ELSE t.name_en END AS Topic,
       p1.username AS Player1,
       p2.username AS Player2,
       w.username AS Winner,
       b.rounds_played AS Rounds,
       b.avg_delta_ms || ' ms' AS AvgDelta,
       b.critical_hits AS Crits,
       CASE WHEN b.sudden_death_triggered = 1 THEN 'YES (8s)' ELSE 'NO' END AS SuddenDeath,
       b.played_at AS PlayedAt
FROM battle_minigame b
JOIN subject sub ON sub.id_subject = b.id_subject
JOIN topic t ON t.id_topic = b.id_topic
JOIN user p1 ON p1.id_user = b.id_player_one
JOIN user p2 ON p2.id_user = b.id_player_two
JOIN user w ON w.id_user = b.id_winner
ORDER BY b.played_at DESC;`
    }
  };

  const UI_TEXT = {
    en: {
      status_loading: 'Loading arenai.sqlite (WASM)...',
      status_ready_idb: 'SQLite WASM ready · Loaded persistent state from IndexedDB & synced to Demo/dist',
      status_ready_seed: 'SQLite WASM ready · Loaded Git seed (arenai/data/arenai.sqlite) & synced to Demo/dist',
      status_error_select: 'Read-only console supports SELECT, PRAGMA, or WITH queries. Use the forms above to insert data.',
      status_inserted_student: 'Created student "{username}" in SQLite, saved to IndexedDB, and synced to Demo/dist.',
      status_inserted_section: 'Created section {grade}-{section} ({room}) in SQLite, saved to IndexedDB, and synced to Demo/dist.',
      status_reconciled: 'Synced {n} new change(s) from Demo/dist app back into SQLite + IndexedDB.',
      status_reset: 'Restored fresh Git seed database (arenai/data/arenai.sqlite).',
      no_rows: 'Query returned 0 rows.',
      rows_count: '{n} row(s) returned',
      btn_run: 'Run Query',
      btn_export: 'Download .sqlite',
      btn_reset: 'Restore Git Seed',
      btn_add_student: 'Add Student to SQLite',
      btn_add_section: 'Add Section & Room'
    },
    es: {
      status_loading: 'Cargando arenai.sqlite (WASM)...',
      status_ready_idb: 'SQLite WASM listo · Estado persistente cargado desde IndexedDB y sincronizado con Demo/dist',
      status_ready_seed: 'SQLite WASM listo · Semilla de Git (arenai/data/arenai.sqlite) cargada y sincronizada con Demo/dist',
      status_error_select: 'La consola solo permite consultas SELECT, PRAGMA o WITH. Usa los formularios superiores para insertar registros.',
      status_inserted_student: 'Estudiante "{username}" creado en SQLite, guardado en IndexedDB y sincronizado con Demo/dist.',
      status_inserted_section: 'Sección {grade}-{section} ({room}) creada en SQLite, guardada en IndexedDB y sincronizada con Demo/dist.',
      status_reconciled: 'Sincronizado(s) {n} cambio(s) desde Demo/dist hacia SQLite + IndexedDB.',
      status_reset: 'Base de datos restaurada desde la semilla original en Git (arenai/data/arenai.sqlite).',
      no_rows: 'La consulta devolvió 0 filas.',
      rows_count: '{n} fila(s) devuelta(s)',
      btn_run: 'Ejecutar SQL',
      btn_export: 'Descargar .sqlite',
      btn_reset: 'Restaurar Semilla Git',
      btn_add_student: 'Agregar Estudiante en SQLite',
      btn_add_section: 'Agregar Sección y Aula'
    }
  };

  function getLang() {
    return document.documentElement.getAttribute('lang') === 'es' ? 'es' : 'en';
  }

  function t(key, vars) {
    const lang = getLang();
    let msg = (UI_TEXT[lang] && UI_TEXT[lang][key]) || UI_TEXT.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        msg = msg.replace('{' + k + '}', String(vars[k]));
      });
    }
    return msg;
  }

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        resolve(null);
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }

  async function idbGetBlob() {
    const idb = await openIdb();
    if (!idb) return null;
    return new Promise((resolve) => {
      try {
        const tx = idb.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(IDB_NAMESPACE);
        req.onsuccess = () => resolve(req.result ? new Uint8Array(req.result) : null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  async function idbSaveBlob(uint8Arr) {
    const idb = await openIdb();
    if (!idb) return;
    return new Promise((resolve) => {
      try {
        const tx = idb.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(uint8Arr, IDB_NAMESPACE);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  function execToObjects(db, sql, params) {
    const res = params ? db.exec(sql, params) : db.exec(sql);
    if (!res.length) return [];
    const { columns, values } = res[0];
    return values.map((row) => {
      const obj = {};
      columns.forEach((col, idx) => {
        obj[col] = row[idx];
      });
      return obj;
    });
  }

  function safeParseJsonArray(raw) {
    if (Array.isArray(raw)) return raw;
    try {
      const parsed = JSON.parse(String(raw || '[]'));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function normalizeLearningStyle(raw) {
    const low = String(raw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
    if (!low) return null;
    if (low === 'visual') return 'Visual';
    if (low === 'logico' || low === 'logical') return 'Logico';
    if (low === 'kinestesico' || low === 'kinesthetic') return 'Kinestesico';
    if (low === 'significativo' || low === 'meaningful') return 'Significativo';
    return null;
  }

  function normalizeMascotType(raw) {
    const low = String(raw || '').trim().toLowerCase();
    if (!low) return null;
    if (low.includes('sloth') || low.includes('perezoso')) return 'sloth';
    if (low.includes('capy') || low.includes('capi')) return 'capybara';
    return null;
  }

  function syncSqliteToLocalStorage(db) {
    try {
      let prevPayload = {};
      try {
        prevPayload = JSON.parse(localStorage.getItem(STANDALONE_STORAGE_NS) || '{}') || {};
      } catch {
        prevPayload = {};
      }

      const institutions = execToObjects(db, 'SELECT id_institution, name_institution, score_average FROM institution ORDER BY id_institution');
      const sections = execToObjects(db, 'SELECT id_section, name, grade, id_institution, join_code FROM section ORDER BY id_section');
      const users = execToObjects(db, 'SELECT id_user, username, email, password_hash, name, last_name, phone_number, id_institution, institution_name, role, first_login FROM user ORDER BY id_user').map((u) => ({
        ...u,
        first_login: Boolean(u.first_login)
      }));
      const userSections = execToObjects(db, 'SELECT id_user, id_section, role_in_section FROM user_section');
      const allTopicScores = execToObjects(db, 'SELECT id_user, id_topic, topic_name, subject_name, score FROM student_topic_score ORDER BY id_user, id_topic');
      const topicScores = allTopicScores.filter((r) => Number(r.id_user) === 999);
      const studentProgressMap = {};
      allTopicScores.forEach((r) => {
        const key = String(r.id_user);
        if (!studentProgressMap[key]) studentProgressMap[key] = [];
        studentProgressMap[key].push(r);
      });
      const allProfiles = execToObjects(db, 'SELECT id_student, learning_style, mascot_type, win_streak, utilization_index, battles_played, battles_won FROM student_profile');
      const studentProfilesMap = {};
      allProfiles.forEach((p) => {
        studentProfilesMap[String(p.id_student)] = {
          learningStyle: p.learning_style,
          mascotType: p.mascot_type,
          winStreak: p.win_streak,
          utilizationIndex: p.utilization_index,
          battlesPlayed: p.battles_played,
          battlesWon: p.battles_won
        };
      });
      const profProfiles = execToObjects(db, 'SELECT id_professor, department, specialty, academic_degree, office_hours FROM professor_profile ORDER BY id_professor');
      const professorProfilesMap = {};
      profProfiles.forEach((p) => {
        professorProfilesMap[String(p.id_professor)] = {
          department: p.department,
          specialty: p.specialty,
          academic_degree: p.academic_degree,
          office_hours: p.office_hours
        };
      });
      const assignments = execToObjects(db, 'SELECT id_assignment, title_en, title_es, id_section, id_topic, due_date, completion_rate, avg_score FROM assignment ORDER BY id_assignment');
      const classSessions = execToObjects(db, 'SELECT id_class, title_en, title_es, id_section, id_classroom, id_subject, schedule_slot, modality, attendance_pct FROM class_session ORDER BY id_class');
      const topics = execToObjects(
        db,
        `SELECT t.id_topic, t.id_subject, s.name_en AS subject_name, t.name_en, t.name_es, t.grade_level, t.difficulty
         FROM topic t
         JOIN subject s ON s.id_subject = t.id_subject
         ORDER BY t.id_topic`
      );
      const topicRelations = execToObjects(
        db,
        'SELECT id_father_topic, id_son_topic, correlation_coefficient FROM topic_father_son_relation ORDER BY id_father_topic, id_son_topic'
      );
      const topicResources = execToObjects(
        db,
        'SELECT id_resource, id_topic, title_en, title_es, resource_type, summary_en, summary_es, duration_min FROM topic_resource ORDER BY id_resource'
      );
      const quizRows = execToObjects(
        db,
        `SELECT q.id_quiz, q.title_en, q.title_es, s.name_en AS subject_name, t.name_en AS topic_name, q.time_limit_min
         FROM quiz q
         JOIN subject s ON s.id_subject = q.id_subject
         JOIN topic t ON t.id_topic = q.id_topic
         ORDER BY q.id_quiz`
      );
      const questionRows = execToObjects(
        db,
        'SELECT id_question, id_quiz, prompt_en, prompt_es, correct_option, options_en, options_es, correct_index, socratic_hint_en, socratic_hint_es FROM quiz_question ORDER BY id_quiz, id_question'
      );
      const questionsByQuiz = {};
      questionRows.forEach((q) => {
        const qKey = String(q.id_quiz);
        if (!questionsByQuiz[qKey]) questionsByQuiz[qKey] = [];
        questionsByQuiz[qKey].push({
          id_question: q.id_question,
          prompt_en: q.prompt_en,
          prompt_es: q.prompt_es,
          correct_option: q.correct_option,
          options_en: safeParseJsonArray(q.options_en),
          options_es: safeParseJsonArray(q.options_es),
          correct_index: Number(q.correct_index) || 0,
          socratic_hint_en: q.socratic_hint_en,
          socratic_hint_es: q.socratic_hint_es
        });
      });
      const quizzes = quizRows.map((qz) => ({
        id_quiz: qz.id_quiz,
        title_en: qz.title_en,
        title_es: qz.title_es,
        subject_name: qz.subject_name,
        topic_name: qz.topic_name,
        time_limit_min: qz.time_limit_min,
        questions: questionsByQuiz[String(qz.id_quiz)] || []
      }));
      const battleHistory = execToObjects(
        db,
        `SELECT b.room_code, s.name_en AS subject_name, t.name_en AS topic_name,
                b.id_player_one, b.id_player_two, b.id_winner, b.rounds_played,
                b.avg_delta_ms, b.critical_hits, b.sudden_death_triggered, b.played_at
         FROM battle_minigame b
         JOIN subject s ON s.id_subject = b.id_subject
         JOIN topic t ON t.id_topic = b.id_topic
         ORDER BY b.id_battle DESC`
      );
      const profile999 = allProfiles.find((p) => Number(p.id_student) === 999);

      const payload = {
        institutions,
        sections,
        users,
        userSections,
        topicScores,
        studentProgressMap,
        studentProfilesMap,
        professorProfilesMap,
        assignments,
        classSessions,
        topics,
        topicRelations,
        topicResources,
        quizzes,
        battleHistory,
        battleStats: profile999
          ? {
              winStreak: profile999.win_streak,
              utilizationIndex: profile999.utilization_index,
              battlesPlayed: profile999.battles_played,
              battlesWon: profile999.battles_won
            }
          : { winStreak: 5, utilizationIndex: 82, battlesPlayed: 14, battlesWon: 12 }
      };

      // Preserve client-only simulation collections if already present
      ['attendanceMap', 'shopState', 'clanState', 'chatHistory', 'supportTickets'].forEach((clientKey) => {
        if (prevPayload && prevPayload[clientKey] !== undefined) {
          payload[clientKey] = prevPayload[clientKey];
        }
      });

      localStorage.setItem(STANDALONE_STORAGE_NS, JSON.stringify(payload));
    } catch (err) {
      console.warn('[ArenAI SQLite] Failed syncing to localStorage:', err);
    }
  }

  let SQLMod = null;
  let dbInstance = null;
  let activePreset = 'classes';

  const statusEl = document.getElementById('sqliteStatusMsg');
  const kpiEls = {
    institutions: document.getElementById('sqlKpiInstitutions'),
    classrooms: document.getElementById('sqlKpiClassrooms'),
    sections: document.getElementById('sqlKpiSections'),
    users: document.getElementById('sqlKpiUsers'),
    topics: document.getElementById('sqlKpiTopics'),
    classes: document.getElementById('sqlKpiClasses'),
    battles: document.getElementById('sqlKpiBattles')
  };
  const sqlTextarea = document.getElementById('sqliteQueryInput');
  const runBtn = document.getElementById('sqliteRunBtn');
  const exportBtn = document.getElementById('sqliteExportBtn');
  const resetBtn = document.getElementById('sqliteResetBtn');
  const presetBtns = document.querySelectorAll('[data-sql-preset]');
  const resultHead = document.getElementById('sqliteResultHead');
  const resultBody = document.getElementById('sqliteResultBody');
  const resultMeta = document.getElementById('sqliteResultMeta');
  const addStudentForm = document.getElementById('sqliteAddStudentForm');
  const addSectionForm = document.getElementById('sqliteAddSectionForm');

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function updateKpis() {
    if (!dbInstance) return;
    const countOf = (tbl) => {
      const r = dbInstance.exec(`SELECT COUNT(*) FROM "${tbl}"`);
      return r[0]?.values?.[0]?.[0] ?? 0;
    };
    if (kpiEls.institutions) kpiEls.institutions.textContent = String(countOf('institution'));
    if (kpiEls.classrooms) kpiEls.classrooms.textContent = String(countOf('classroom'));
    if (kpiEls.sections) kpiEls.sections.textContent = String(countOf('section'));
    if (kpiEls.users) kpiEls.users.textContent = String(countOf('user'));
    if (kpiEls.topics) kpiEls.topics.textContent = `${countOf('subject')} / ${countOf('topic')}`;
    if (kpiEls.classes) kpiEls.classes.textContent = String(countOf('class_session'));
    if (kpiEls.battles) kpiEls.battles.textContent = String(countOf('battle_minigame'));
  }

  function renderQueryResult(sql) {
    if (!dbInstance || !resultHead || !resultBody) return;
    const trimmed = String(sql || '').trim();
    if (!/^(SELECT|PRAGMA|WITH)\b/i.test(trimmed)) {
      setStatus(t('status_error_select'));
      return;
    }

    try {
      const results = dbInstance.exec(trimmed);
      resultHead.innerHTML = '';
      resultBody.innerHTML = '';

      if (!results.length || !results[0].values.length) {
        if (resultMeta) resultMeta.textContent = t('no_rows');
        return;
      }

      const { columns, values } = results[0];
      const trHead = document.createElement('tr');
      columns.forEach((col) => {
        const th = document.createElement('th');
        th.setAttribute('scope', 'col');
        th.textContent = col;
        trHead.appendChild(th);
      });
      resultHead.appendChild(trHead);

      values.forEach((row) => {
        const tr = document.createElement('tr');
        row.forEach((val) => {
          const td = document.createElement('td');
          td.textContent = val === null || val === undefined ? 'NULL' : String(val);
          tr.appendChild(td);
        });
        resultBody.appendChild(tr);
      });

      if (resultMeta) resultMeta.textContent = t('rows_count', { n: values.length });
    } catch (err) {
      if (resultMeta) resultMeta.textContent = err instanceof Error ? err.message : String(err);
    }
  }

  function applyPreset(presetKey) {
    const def = PRESET_QUERIES[presetKey];
    if (!def) return;
    activePreset = presetKey;
    presetBtns.forEach((btn) => {
      const isMatch = btn.getAttribute('data-sql-preset') === presetKey;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });
    const compiledSql = def.sql.replace(/\{\{LANG\}\}/g, getLang());
    if (sqlTextarea) sqlTextarea.value = compiledSql;
    renderQueryResult(compiledSql);
  }

  async function loadSeedBinary() {
    const resp = await fetch(`${DB_SEED_URL}?v=${Date.now()}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${DB_SEED_URL}`);
    return new Uint8Array(await resp.arrayBuffer());
  }

  async function persistAndSync() {
    if (!dbInstance) return;
    const bin = dbInstance.export();
    await idbSaveBlob(bin);
    syncSqliteToLocalStorage(dbInstance);
    updateKpis();
  }

  async function reconcileFromLocalStorage() {
    if (!dbInstance) return 0;
    let lsPayload = null;
    try {
      lsPayload = JSON.parse(localStorage.getItem(STANDALONE_STORAGE_NS) || 'null');
    } catch {
      lsPayload = null;
    }
    if (!lsPayload) return 0;

    let changes = 0;

    if (Array.isArray(lsPayload.users)) {
      lsPayload.users.forEach((u) => {
        const uname = String(u.username || '').trim();
        if (!uname) return;
        const found = dbInstance.exec('SELECT id_user FROM user WHERE lower(username) = lower(?)', [uname]);
        if (!found.length || !found[0].values.length) {
          const role = u.role === 'professor' ? 'professor' : 'student';
          const email = String(u.email || `${uname}@arenai.local`);
          dbInstance.run(
            `INSERT INTO user (username, email, password_hash, name, last_name, phone_number, id_institution, institution_name, role, first_login)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              uname,
              email,
              String(u.password_hash || 'ArenAI123'),
              String(u.name || uname),
              u.last_name || null,
              u.phone_number || null,
              Number(u.id_institution) || 1,
              String(u.institution_name || 'Liceo de Costa Rica'),
              role,
              u.first_login ? 1 : 0
            ]
          );
          const insertedId = dbInstance.exec('SELECT last_insert_rowid()')[0].values[0][0];
          if (role === 'student') {
            dbInstance.run(
              `INSERT OR IGNORE INTO student_profile (id_student, learning_style, mascot_type, win_streak, utilization_index, battles_played, battles_won)
               VALUES (?, 'Visual', 'capybara', 0, 50, 0, 0)`,
              [insertedId]
            );
          } else {
            dbInstance.run(
              `INSERT OR IGNORE INTO professor_profile (id_professor, department, specialty, academic_degree, office_hours)
               VALUES (?, 'Docencia General', 'Tutoría Adaptativa ArenAI', 'Lic. Educación', 'Horario Flexible')`,
              [insertedId]
            );
          }
          changes += 1;
        }
      });
    }

    if (Array.isArray(lsPayload.sections)) {
      lsPayload.sections.forEach((s) => {
        const grade = String(s.grade || '').trim();
        const name = String(s.name || '').trim();
        if (!grade || !name) return;
        const found = dbInstance.exec('SELECT id_section FROM section WHERE grade = ? AND name = ?', [grade, name]);
        if (!found.length || !found[0].values.length) {
          const maxSec = dbInstance.exec('SELECT COALESCE(MAX(id_section), 120) + 1 FROM section')[0].values[0][0];
          dbInstance.run(
            `INSERT INTO section (id_section, name, grade, id_institution, id_classroom, join_code, academic_year)
             VALUES (?, ?, ?, ?, 1, ?, 2026)`,
            [maxSec, name, grade, Number(s.id_institution) || 1, `AREN-${grade}${name}${maxSec}`]
          );
          changes += 1;
        }
      });
    }

    if (lsPayload.battleStats && typeof lsPayload.battleStats.winStreak === 'number') {
      const curStats = dbInstance.exec('SELECT win_streak, utilization_index, battles_played, battles_won FROM student_profile WHERE id_student = 999');
      if (curStats.length && curStats[0].values.length) {
        const [ws, ui, bp, bw] = curStats[0].values[0];
        const nextWs = Number(lsPayload.battleStats.winStreak);
        const nextUi = Number(lsPayload.battleStats.utilizationIndex ?? ui);
        const nextBp = Number(lsPayload.battleStats.battlesPlayed ?? bp);
        const nextBw = Number(lsPayload.battleStats.battlesWon ?? bw);
        if (nextWs !== ws || nextUi !== ui || nextBp !== bp || nextBw !== bw) {
          dbInstance.run(
            'UPDATE student_profile SET win_streak = ?, utilization_index = ?, battles_played = ?, battles_won = ? WHERE id_student = 999',
            [nextWs, nextUi, nextBp, nextBw]
          );
          changes += 1;
        }
      }
    }

    if (Array.isArray(lsPayload.assignments)) {
      lsPayload.assignments.forEach((a) => {
        const titleEn = String(a.title_en || '').trim();
        if (!titleEn) return;
        const found = dbInstance.exec('SELECT id_assignment FROM assignment WHERE title_en = ?', [titleEn]);
        if (!found.length || !found[0].values.length) {
          const maxA = dbInstance.exec('SELECT COALESCE(MAX(id_assignment), 100) + 1 FROM assignment')[0].values[0][0];
          dbInstance.run(
            `INSERT INTO assignment (id_assignment, title_en, title_es, id_section, id_topic, id_professor, due_date, completion_rate, avg_score)
             VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`,
            [
              maxA,
              titleEn,
              String(a.title_es || titleEn),
              Number(a.id_section) || 101,
              Number(a.id_topic) || 1,
              String(a.due_date || '2026-12-20'),
              Number(a.completion_rate) || 0,
              Number(a.avg_score) || 0
            ]
          );
          changes += 1;
        }
      });
    }

    if (lsPayload.studentProgressMap && typeof lsPayload.studentProgressMap === 'object') {
      Object.entries(lsPayload.studentProgressMap).forEach(([uidStr, list]) => {
        const uid = Number(uidStr);
        if (!uid || !Array.isArray(list)) return;
        list.forEach((item) => {
          const tName = String(item.topic_name || '');
          const nextScore = Math.max(0, Math.min(100, Math.round(Number(item.score))));
          if (!tName || Number.isNaN(nextScore)) return;
          const existing = dbInstance.exec(
            'SELECT score FROM student_topic_score WHERE id_user = ? AND lower(topic_name) = lower(?)',
            [uid, tName]
          );
          if (existing.length && existing[0].values.length) {
            if (Number(existing[0].values[0][0]) !== nextScore) {
              dbInstance.run(
                'UPDATE student_topic_score SET score = ? WHERE id_user = ? AND lower(topic_name) = lower(?)',
                [nextScore, uid, tName]
              );
              changes += 1;
            }
          }
        });
      });
    }

    if (lsPayload.studentProfilesMap && typeof lsPayload.studentProfilesMap === 'object') {
      Object.entries(lsPayload.studentProfilesMap).forEach(([uidStr, prof]) => {
        const uid = Number(uidStr);
        if (!uid || !prof || typeof prof !== 'object') return;
        const curRow = dbInstance.exec(
          'SELECT learning_style, mascot_type FROM student_profile WHERE id_student = ?',
          [uid]
        );
        if (!curRow.length || !curRow[0].values.length) return;
        const [curStyle, curMascot] = curRow[0].values[0];
        const nextStyle = normalizeLearningStyle(prof.learningStyle) || curStyle;
        const nextMascot = normalizeMascotType(prof.mascotType) || curMascot;
        if (nextStyle !== curStyle || nextMascot !== curMascot) {
          dbInstance.run(
            'UPDATE student_profile SET learning_style = ?, mascot_type = ? WHERE id_student = ?',
            [nextStyle, nextMascot, uid]
          );
          changes += 1;
        }
      });
    }

    if (Array.isArray(lsPayload.battleHistory)) {
      lsPayload.battleHistory.forEach((b) => {
        const roomCode = String((b && b.room_code) || '').trim();
        if (!roomCode) return;
        const exists = dbInstance.exec('SELECT id_battle FROM battle_minigame WHERE room_code = ?', [roomCode]);
        if (exists.length && exists[0].values.length) return;

        const subjRaw = String(b.subject_name || 'Math').trim();
        const subjNorm = subjRaw === 'SocialStudies' ? 'Social Studies' : subjRaw;
        const subjRes = dbInstance.exec(
          'SELECT id_subject FROM subject WHERE lower(name_en) = lower(?) LIMIT 1',
          [subjNorm]
        );
        const idSubject = subjRes.length && subjRes[0].values.length ? Number(subjRes[0].values[0][0]) : 1;

        const topicRes = b.topic_name
          ? dbInstance.exec('SELECT id_topic FROM topic WHERE lower(name_en) = lower(?) LIMIT 1', [String(b.topic_name).trim()])
          : [];
        const fallbackTopicRes = dbInstance.exec('SELECT id_topic FROM topic WHERE id_subject = ? LIMIT 1', [idSubject]);
        const idTopic =
          topicRes.length && topicRes[0].values.length
            ? Number(topicRes[0].values[0][0])
            : fallbackTopicRes.length && fallbackTopicRes[0].values.length
              ? Number(fallbackTopicRes[0].values[0][0])
              : 1;

        const validUserOr = (candidate, fallbackId) => {
          const cid = Number(candidate);
          if (cid > 0) {
            const uCheck = dbInstance.exec('SELECT id_user FROM user WHERE id_user = ?', [cid]);
            if (uCheck.length && uCheck[0].values.length) return cid;
          }
          return fallbackId;
        };

        const p1 = validUserOr(b.id_player_one, 999);
        const p2 = validUserOr(b.id_player_two, p1 === 201 ? 202 : 201);
        const winner = validUserOr(b.id_winner, Number(b.id_winner) === Number(b.id_player_one) ? p1 : p2);
        const rounds = Math.max(1, Number(b.rounds_played) || 5);
        const avgDelta = Math.max(100, Number(b.avg_delta_ms) || 1100);
        const crits = Math.max(0, Number(b.critical_hits) || 0);
        const suddenDeath = b.sudden_death_triggered ? 1 : 0;
        const playedAt = String(b.played_at || new Date().toISOString().slice(0, 19).replace('T', ' '));

        dbInstance.run(
          `INSERT INTO battle_minigame (room_code, id_subject, id_topic, id_player_one, id_player_two, id_winner, rounds_played, avg_delta_ms, critical_hits, sudden_death_triggered, played_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [roomCode, idSubject, idTopic, p1, p2, winner, rounds, avgDelta, crits, suddenDeath, playedAt]
        );
        changes += 1;

        // Reconcile student_profile battle counters for p1 only if values differ
        const pRow = dbInstance.exec(
          'SELECT battles_played, battles_won, win_streak, utilization_index FROM student_profile WHERE id_student = ?',
          [p1]
        );
        if (pRow.length && pRow[0].values.length) {
          const [curBp, curBw, curWs, curUi] = pRow[0].values[0].map(Number);
          const didWin = winner === p1;
          const spOverride = lsPayload.studentProfilesMap && lsPayload.studentProfilesMap[String(p1)];
          const nextBp =
            spOverride && typeof spOverride.battlesPlayed === 'number' && spOverride.battlesPlayed > curBp
              ? spOverride.battlesPlayed
              : curBp + 1;
          const nextBw =
            spOverride && typeof spOverride.battlesWon === 'number' && spOverride.battlesWon >= curBw
              ? spOverride.battlesWon
              : didWin
                ? curBw + 1
                : curBw;
          const nextWs =
            spOverride && typeof spOverride.winStreak === 'number'
              ? spOverride.winStreak
              : didWin
                ? curWs + 1
                : 0;
          const nextUi =
            spOverride && typeof spOverride.utilizationIndex === 'number'
              ? Math.max(0, Math.min(100, spOverride.utilizationIndex))
              : Math.min(100, curUi + (didWin ? 10 : 2));

          if (nextBp !== curBp || nextBw !== curBw || nextWs !== curWs || nextUi !== curUi) {
            dbInstance.run(
              'UPDATE student_profile SET battles_played = ?, battles_won = ?, win_streak = ?, utilization_index = ? WHERE id_student = ?',
              [nextBp, nextBw, nextWs, nextUi, p1]
            );
          }
        }
      });
    }

    if (changes > 0) {
      await persistAndSync();
      applyPreset(activePreset);
      setStatus(t('status_reconciled', { n: changes }));
    }
    return changes;
  }

  async function bootSqlite() {
    if (typeof window.initSqlJs !== 'function') return;
    setStatus(t('status_loading'));

    try {
      SQLMod = await window.initSqlJs({
        locateFile: (file) => `./lib/${file}`
      });

      let loadedFromIdb = false;
      const savedBlob = await idbGetBlob();
      if (savedBlob && savedBlob.byteLength > 0) {
        try {
          const candidate = new SQLMod.Database(savedBlob);
          candidate.exec('SELECT COUNT(*) FROM class_session');
          dbInstance = candidate;
          loadedFromIdb = true;
        } catch {
          dbInstance = null;
        }
      }

      if (!dbInstance) {
        const seedBlob = await loadSeedBinary();
        dbInstance = new SQLMod.Database(seedBlob);
        await idbSaveBlob(seedBlob);
      }

      await reconcileFromLocalStorage();
      syncSqliteToLocalStorage(dbInstance);
      updateKpis();
      applyPreset(activePreset);
      setStatus(loadedFromIdb ? t('status_ready_idb') : t('status_ready_seed'));
    } catch (err) {
      setStatus(`SQLite WASM init notice: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPreset(btn.getAttribute('data-sql-preset'));
    });
  });

  if (runBtn && sqlTextarea) {
    runBtn.addEventListener('click', () => {
      renderQueryResult(sqlTextarea.value);
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      if (!dbInstance) return;
      const blob = new Blob([dbInstance.export()], { type: 'application/x-sqlite3' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'arenai.sqlite';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', async () => {
      if (!SQLMod) return;
      const seedBlob = await loadSeedBinary();
      if (dbInstance) dbInstance.close();
      dbInstance = new SQLMod.Database(seedBlob);
      await persistAndSync();
      applyPreset(activePreset);
      setStatus(t('status_reset'));
    });
  }

  if (addStudentForm) {
    addStudentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!dbInstance) return;
      const usernameInput = document.getElementById('sqlNewUsername');
      const nameInput = document.getElementById('sqlNewName');
      const sectionSelect = document.getElementById('sqlNewSection');
      const styleSelect = document.getElementById('sqlNewStyle');

      const rawUsername = String(usernameInput?.value || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '');
      const fullName = String(nameInput?.value || '').trim();
      const sectionId = Number(sectionSelect?.value || 1) || 1;
      const style = String(styleSelect?.value || 'Visual');
      if (!rawUsername || !fullName) return;

      const exists = dbInstance.exec('SELECT 1 FROM user WHERE lower(username) = ?', [rawUsername]);
      const finalUsername = exists.length ? `${rawUsername}_${Math.floor(Math.random() * 90 + 10)}` : rawUsername;

      dbInstance.run(
        `INSERT INTO user (username, email, password_hash, name, last_name, phone_number, id_institution, institution_name, role, first_login)
         VALUES (?, ?, 'ArenAI123', ?, NULL, NULL, 1, 'Liceo de Costa Rica', 'student', 0)`,
        [finalUsername, `${finalUsername}@students.arenai`, fullName]
      );
      const newIdRes = dbInstance.exec('SELECT last_insert_rowid()');
      const newId = newIdRes[0].values[0][0];

      dbInstance.run(
        `INSERT INTO student_profile (id_student, learning_style, mascot_type, win_streak, utilization_index, battles_played, battles_won)
         VALUES (?, ?, 'capybara', 1, 70, 1, 1)`,
        [newId, style]
      );
      dbInstance.run('INSERT OR IGNORE INTO user_section (id_user, id_section, role_in_section) VALUES (?, ?, "student")', [newId, sectionId]);

      await persistAndSync();
      applyPreset('students');
      setStatus(t('status_inserted_student', { username: finalUsername }));
      addStudentForm.reset();
    });
  }

  if (addSectionForm) {
    addSectionForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!dbInstance) return;
      const gradeInput = document.getElementById('sqlNewGrade');
      const secInput = document.getElementById('sqlNewSecNum');
      const roomInput = document.getElementById('sqlNewRoomName');

      const grade = String(gradeInput?.value || '10').trim();
      const secNum = String(secInput?.value || '3').trim();
      const roomName = String(roomInput?.value || 'Aula STEM Nueva').trim();

      const maxRoom = dbInstance.exec('SELECT COALESCE(MAX(id_classroom), 8) + 1 FROM classroom')[0].values[0][0];
      const roomCode = `LAB-${maxRoom}01`;
      dbInstance.run(
        `INSERT INTO classroom (id_classroom, id_institution, room_code, room_name, building, capacity, equipment)
         VALUES (?, 1, ?, ?, 'Módulo Interactivo', 30, 'Estaciones ArenAI, Proyector')`,
        [maxRoom, roomCode, roomName]
      );

      const maxSec = dbInstance.exec('SELECT COALESCE(MAX(id_section), 120) + 1 FROM section')[0].values[0][0];
      dbInstance.run(
        `INSERT INTO section (id_section, name, grade, id_institution, id_classroom, join_code, academic_year)
         VALUES (?, ?, ?, 1, ?, ?, 2026)`,
        [maxSec, secNum, grade, maxRoom, `AREN-${grade}${secNum}${maxSec}`]
      );

      dbInstance.run(
        `INSERT INTO class_session (title_en, title_es, id_section, id_classroom, id_professor, id_subject, id_topic, schedule_slot, modality, attendance_pct)
         VALUES (?, ?, ?, ?, 1, 1, 1, 'Fri 14:00–15:20', 'Hybrid Arena', 95)`,
        [`${roomName} Session`, `Sesión en ${roomName}`, maxSec, maxRoom]
      );

      await persistAndSync();
      applyPreset('classes');
      setStatus(t('status_inserted_section', { grade, section: secNum, room: roomCode }));
      addSectionForm.reset();
    });
  }

  // Re-run active localized query when html[lang] switches between EN and ES
  const langObserver = new MutationObserver(() => {
    if (dbInstance) {
      applyPreset(activePreset);
    }
  });
  langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  window.addEventListener('storage', (e) => {
    if (e.key === STANDALONE_STORAGE_NS) {
      reconcileFromLocalStorage();
    }
  });
  window.addEventListener('focus', () => {
    reconcileFromLocalStorage();
  });

  window.arenaiSqlite = {
    reconcile: reconcileFromLocalStorage,
    exec: (sql, params) => (dbInstance ? execToObjects(dbInstance, sql, params) : [])
  };

  bootSqlite();
})();
