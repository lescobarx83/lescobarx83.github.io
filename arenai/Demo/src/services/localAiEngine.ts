import { QuizQuestionBanks, QuizQuestionBanksEn, BattleQuestions, BattleQuestionsEn } from "../data/questions";
import { localDb } from "./localDb";

export interface AiChatRequestPayload {
  prompt: string;
  userData?: {
    id?: number;
    id_user?: number;
    name?: string;
    role?: string;
  };
  context?: {
    subject?: string;
    level?: string;
    currentTopics?: string;
    learningStyle?: string;
    language?: string;
  };
  agentConfig?: {
    name?: string;
    type?: string;
  };
}

function evaluateSimpleMath(prompt: string, isEnglish: boolean): string | null {
  const cleaned = prompt.replace(/,/g, ".").replace(/x/gi, "*");
  const match = cleaned.match(/(-?\d+(?:\.\d+)?)\s*([\+\-\*\/])\s*(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const a = parseFloat(match[1]);
  const op = match[2];
  const b = parseFloat(match[3]);
  if (isNaN(a) || isNaN(b)) return null;
  let res: number;
  switch (op) {
    case "+":
      res = a + b;
      break;
    case "-":
      res = a - b;
      break;
    case "*":
      res = a * b;
      break;
    case "/":
      if (b === 0) return null;
      res = Number((a / b).toFixed(2));
      break;
    default:
      return null;
  }
  return isEnglish
    ? `${a} ${op === "*" ? "×" : op} ${b} (hint: decompose ${a} and ${b}; check whether your estimate lands near ${res})`
    : `${a} ${op === "*" ? "×" : op} ${b} (pista: descompón ${a} y ${b}, verifica si tu resultado se acerca a ${res})`;
}

export function generateLocalAiResponse(payload: AiChatRequestPayload): string {
  const promptText = (payload.prompt || "").trim();
  const lower = promptText.toLowerCase();

  const rawName = payload.userData?.name || "Student";
  const firstName = rawName.split(" ")[0] || rawName;
  const rawRole = String(payload.userData?.role || "student").toLowerCase().trim();
  const isProfessor =
    rawRole === "professor" ||
    rawRole === "teacher" ||
    rawRole === "admin" ||
    rawRole === "docente";

  const lang = String(payload.context?.language || "en").toLowerCase();
  const isEnglish = lang.startsWith("en");

  const agentName = payload.agentConfig?.name || "Aren";
  const animalType = String(payload.agentConfig?.type || "capybara").toLowerCase();
  const animalEmoji = animalType.includes("sloth") ? "🦥" : "🦫";
  const subject = payload.context?.subject || "Math";
  const style = payload.context?.learningStyle || "Visual";

  // 1. PROFESSOR ASSISTANT ENGINE
  if (isProfessor) {
    if (isEnglish) {
      if (lower.includes("plan") || lower.includes("lesson") || lower.includes("class")) {
        return `Professor ${firstName}, here is a structured 45-minute lesson plan proposal:\n\n1. **Diagnostic Warm-up (10 min):** Quick 3-question interactive poll in ArenAI to measure baseline understanding.\n2. **Guided Modeling (15 min):** Present the core concept using visual diagrams and 2 real-world examples.\n3. **Collaborative Arena Practice (15 min):** Pair students in the 1v1 Battle Minigame or assign a targeted 5-question adaptive quiz.\n4. **Closure & Analytics Review (5 min):** Check the topic mastery heatmap on your dashboard to identify students scoring below 70% for reinforcement.`;
      }
      if (lower.includes("quiz") || lower.includes("eval") || lower.includes("grade") || lower.includes("score")) {
        return `Professor ${firstName}, based on the current section metrics, I recommend:\n\n• **Targeted Reinforcement:** Focus the next assessment on low-mastery topics such as **Geometry** and **Statistics**.\n• **Actionable Step:** Use **Create Task (+)** to assign a 5-to-10 question quiz focused on those subtopics.`;
      }
      return `Hello Professor ${firstName}. As your ArenAI Academic Assistant, I can help structure lesson plans, design targeted quizzes for low-performing topics, or analyze cohort engagement metrics. What topic or section would you like to prepare today?`;
    }

    if (lower.includes("plan") || lower.includes("lección") || lower.includes("leccion") || lower.includes("clase")) {
      return `Profesor(a) ${firstName}, aquí tiene una estructura de lección de 45 minutos optimizada para su sección:\n\n1. **Activación Diagnóstica (10 min):** Pregunta detonadora en pizarra conectando el tema con un caso cotidiano.\n2. **Modelado Práctico (15 min):** Resolución paso a paso destacando los errores comunes detectados.\n3. **Práctica Gamificada en ArenAI (15 min):** Activar un Quiz adaptativo o duelo 1v1 en el Lobby de Batalla.\n4. **Cierre y Analítica (5 min):** Revisión de barras de dominio por tema para asignar refuerzo a quienes estén por debajo del 70%.`;
    }

    if (lower.includes("calific") || lower.includes("nota") || lower.includes("rendimiento") || lower.includes("estudiante") || lower.includes("bajo")) {
      return `Profesor(a) ${firstName}, revisando las métricas de su grupo:\n\n• **Áreas de Atención Inmediata:** Priorice repaso en **Geometría** y **Estadística**.\n• **Recomendación:** Desde **Crear Tarea (+)** puede asignar un Quiz personalizado enfocado en esos subtemas.`;
    }

    if (lower.includes("quiz") || lower.includes("examen") || lower.includes("tarea") || lower.includes("pregunt")) {
      return `Profesor(a) ${firstName}, aquí tiene 3 preguntas modelo listas para su evaluación:\n\n1. **Conceptual:** *¿Qué relación existe entre la pendiente de una función lineal y su razón de cambio?*\n2. **Procedimental:** *Si 3x + 2x - x = 24, ¿cuál es el valor de x y cómo se comprueba?*\n3. **Aplicación:** *Diseñe un ejemplo donde el teorema de Pitágoras calcule una distancia real.*`;
    }

    return `Estimado(a) Profesor(a) ${firstName}, estoy listo para asistirle con **planes de lección**, **bancos de preguntas** y **analítica de rendimiento por sección**. ¿Qué materia desea preparar hoy?`;
  }

  // 2. STUDENT SOCRATIC TUTOR ENGINE (AREN)
  const mathHint = evaluateSimpleMath(promptText, isEnglish);
  if (mathHint) {
    return isEnglish
      ? `${animalEmoji} Great math challenge, ${firstName}! As a Socratic tutor, I won't spoil the answer, so let's analyze **${mathHint}**.\n\n✏️ **Step in your notebook:** If you break down tens and units first, what intermediate value do you get?`
      : `${animalEmoji} ¡Excelente reto matemático, ${firstName}! Como buen tutor socrático no te daré la respuesta directa, analicemos **${mathHint}**.\n\n✏️ **Paso en tu cuaderno:** Si separas decenas y unidades primero, ¿qué valor obtienes en el primer paso?`;
  }

  if (isEnglish) {
    if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey") || lower.includes("who are you")) {
      return `${animalEmoji} Hi ${firstName}! I'm **${agentName}**, your Socratic companion (${style} style). We're currently studying **${subject}**.\n\nMy goal is to guide you step by step so you master concepts for Quizzes and 1v1 Battles. What problem are you working on?`;
    }
    if (lower.includes("algebra") || lower.includes("equation") || lower.includes("solve") || /\bx\b/.test(lower)) {
      return `${animalEmoji} Algebra works like a balanced scale, ${firstName}! ⚖️\n\n1. Identify which operation is affecting the variable (addition, subtraction, multiplication?).\n2. Which *inverse* operation would you apply to both sides to isolate the variable? Tell me your first step!`;
    }
    if (lower.includes("geometr") || lower.includes("triangle") || lower.includes("area") || lower.includes("perimeter")) {
      return `${animalEmoji} Let's visualize Geometry, ${firstName}! 📐\n\n• **Perimeter** is walking around the outer boundary (sum of sides).\n• **Area** is the surface enclosed inside.\n\nSketch the shape and list which side lengths or angles you already know!`;
    }
    if (lower.includes("science") || lower.includes("bio") || lower.includes("cell") || lower.includes("chem") || lower.includes("phys") || lower.includes("newton")) {
      return `${animalEmoji} Awesome science question, ${firstName}! 🧬⚛️\n\nIn Science, trace **inputs -> mechanism -> output**. What enters the system first, and what energy or matter transformation happens next?`;
    }
    if (lower.includes("history") || lower.includes("costa rica") || lower.includes("1856") || lower.includes("1948") || lower.includes("social")) {
      return `${animalEmoji} Let's explore Social Studies, ${firstName}! 📜🗺️\n\nTo analyze any historical milestone (like Costa Rica's 1856 campaign or 1948 reform), ask:\n1. What conflict or social need existed?\n2. Which institutional decision changed the country afterward?\nWhich angle should we inspect first?`;
    }
    if (lower.includes("spanish") || lower.includes("verb") || lower.includes("noun") || lower.includes("essay") || lower.includes("metaphor")) {
      return `${animalEmoji} Great Spanish & Rhetoric question, ${firstName}! 📝\n\nTest the word or clause inside a short sentence: does it name a concept (noun), describe a trait (adjective), or express action (verb)? What role does it play in your example?`;
    }
    return `${animalEmoji} Thoughtful question about **${subject}**, ${firstName}! Let's tackle it Socratic-style (${style} focus):\n\n1. **Given data:** What clues are already inside "${promptText}"?\n2. **Connection:** Which topic (${payload.context?.currentTopics || subject}) does it resemble?\n3. **Your hypothesis:** What first step would you try in your notebook?`;
  }

  if (lower.includes("hola") || lower.includes("buenas") || lower.includes("hey") || lower.includes("quien eres") || lower.includes("quién eres")) {
    return `${animalEmoji} ¡Hola, ${firstName}! Soy **${agentName}**, tu compañero de estudio (${style}) en **${subject}**.\n\nMi misión es guiarte paso a paso con el método socrático. ¿Qué tema o ejercicio tienes en tu cuaderno ahora mismo?`;
  }
  if (lower.includes("algebra") || lower.includes("álgebra") || lower.includes("ecuaci") || lower.includes("despej") || /\bx\b/.test(lower)) {
    return `${animalEmoji} ¡El Álgebra es como una balanza en equilibrio, ${firstName}! ⚖️\n\n1. Anota qué operación afecta a la incógnita.\n2. ¿Qué operación *inversa* aplicarías en ambos lados para despejarla? ¡Cuéntame tu primer paso!`;
  }
  if (lower.includes("geometr") || lower.includes("triangulo") || lower.includes("triángulo") || lower.includes("area") || lower.includes("área") || lower.includes("perimetro") || lower.includes("perímetro")) {
    return `${animalEmoji} ¡Visualicemos la Geometría, ${firstName}! 📐\n\n• **Perímetro** = borde exterior.\n• **Área** = superficie interior.\nDibuja la figura y dime qué medidas ya conoces.`;
  }
  if (lower.includes("ciencia") || lower.includes("biolog") || lower.includes("celula") || lower.includes("célula") || lower.includes("quimica") || lower.includes("química") || lower.includes("fisica") || lower.includes("física")) {
    return `${animalEmoji} ¡Gran pregunta científica, ${firstName}! 🧬🔬\n\nBusca la relación entre **causa, proceso y energía**. ¿Qué entra al sistema al inicio y qué se transforma al final?`;
  }
  if (lower.includes("historia") || lower.includes("costa rica") || lower.includes("1856") || lower.includes("1948") || lower.includes("social")) {
    return `${animalEmoji} ¡Analicemos Estudios Sociales, ${firstName}! 📜🗺️\n\nPreguntémonos:\n1. ¿Qué conflicto o necesidad enfrentaba el país?\n2. ¿Qué decisiones institucionales transformaron la sociedad?\n¿Cuál analizamos primero?`;
  }
  if (lower.includes("español") || lower.includes("verbo") || lower.includes("sustantivo") || lower.includes("sinonimo") || lower.includes("antonimo") || lower.includes("metáfora")) {
    return `${animalEmoji} ¡Excelente consulta de Español, ${firstName}! 📝\n\nPrueba la palabra en una oración corta: ¿nombra (sustantivo), describe (adjetivo) o indica acción (verbo)?`;
  }

  return `${animalEmoji} ¡Qué buena pregunta sobre **${subject}**, ${firstName}! Dividámoslo en 3 pasos:\n\n1. **Datos:** ¿Qué pistas da "${promptText}"?\n2. **Conexión:** ¿A qué tema (${payload.context?.currentTopics || subject}) se parece?\n3. **Tu hipótesis:** ¿Cuál sería tu primer paso?`;
}

export interface GenerateQuizRequest {
  subject: string;
  level?: string;
  topics: Array<{ id?: number; name: string }>;
  questionCount: number;
  language?: string;
  customPrompt?: string;
}

export interface GeneratedQuizQuestion {
  id: string;
  text: string;
  topic: string;
  topicId?: number;
  points: number;
  allowMultipleSelection: boolean;
  hint: string;
  answers: Array<{ id: string; text: string; isCorrect: boolean }>;
}

function mapSubjectBankKey(subj: string): keyof typeof QuizQuestionBanks {
  const low = (subj || "").toLowerCase();
  if (low.includes("sci")) return "Science";
  if (low.includes("span")) return "Spanish";
  if (low.includes("social")) return "SocialStudies";
  return "Math";
}

export function generateLocalQuiz(params: GenerateQuizRequest): { questions: GeneratedQuizQuestion[] } {
  const isEs = (params.language || "en").toLowerCase().startsWith("es");
  const count = Math.max(1, Math.min(30, Number(params.questionCount) || 5));
  const bankKey = mapSubjectBankKey(params.subject);
  const subjDisplay = bankKey === "SocialStudies" ? "Social Studies" : bankKey;
  const grade = params.level || "7";
  const selectedTopics =
    params.topics && params.topics.length > 0
      ? params.topics
      : [{ id: undefined, name: subjDisplay }];
  const focusHint = (params.customPrompt || "").trim();

  const pool: GeneratedQuizQuestion[] = [];
  const seen = new Set<string>();
  const pushUnique = (q: GeneratedQuizQuestion) => {
    const sig = q.text.trim().toLowerCase();
    if (seen.has(sig)) return;
    seen.add(sig);
    pool.push(q);
  };

  // 1. Existing SQLite quizzes for this subject
  const db = localDb.getDb();
  (db.quizzes || [])
    .filter((qz) => qz.subject_name.toLowerCase() === subjDisplay.toLowerCase())
    .forEach((qz, qzIdx) => {
      (qz.questions || []).forEach((q, qi) => {
        const text = isEs ? q.prompt_es : q.prompt_en;
        const opts = isEs ? q.options_es : q.options_en;
        if (!text || !Array.isArray(opts) || opts.length < 2) return;
        const correctIdx = Number(q.correct_index) || 0;
        const matchedTopic = selectedTopics[qi % selectedTopics.length];
        pushUnique({
          id: `sql-${qzIdx}-${qi}-${q.id_question}`,
          text,
          topic: matchedTopic?.name || qz.topic_name || subjDisplay,
          topicId: matchedTopic?.id,
          points: 10,
          allowMultipleSelection: false,
          hint: isEs ? q.socratic_hint_es : q.socratic_hint_en,
          answers: opts.map((opt, oi) => ({
            id: `sql-a-${qzIdx}-${qi}-${oi}`,
            text: opt.replace(/^[A-F]\.\s*/, ""),
            isCorrect: oi === correctIdx,
          })),
        });
      });
    });

  // 2. Curated question banks from questions.ts
  const bank = isEs ? QuizQuestionBanks[bankKey] : QuizQuestionBanksEn[bankKey];
  (bank || []).forEach((item, idx) => {
    const matchedTopic = selectedTopics[idx % selectedTopics.length];
    const cleanText = item.question.replace(/\{name\},?\s*/g, "");
    pushUnique({
      id: `bank-${idx}-${item.id}`,
      text: cleanText,
      topic: matchedTopic?.name || subjDisplay,
      topicId: matchedTopic?.id,
      points: 10,
      allowMultipleSelection: false,
      hint:
        item.hint ||
        (isEs
          ? `Repasa los fundamentos de ${matchedTopic?.name || subjDisplay} antes de responder.`
          : `Review the core rules of ${matchedTopic?.name || subjDisplay} before selecting.`),
      answers: item.options.map((opt, oi) => ({
        id: `bank-a-${idx}-${oi}`,
        text: opt.replace(/^[A-F]\.\s*/, ""),
        isCorrect: oi === item.correctAnswer,
      })),
    });
  });

  if (bankKey === "SocialStudies") {
    const bq = isEs ? BattleQuestions : BattleQuestionsEn;
    bq.forEach((item, idx) => {
      const matchedTopic = selectedTopics[idx % selectedTopics.length];
      pushUnique({
        id: `battle-${idx}-${item.id}`,
        text: item.question,
        topic: matchedTopic?.name || subjDisplay,
        topicId: matchedTopic?.id,
        points: 10,
        allowMultipleSelection: false,
        hint: isEs
          ? "Conecta el evento histórico con su impacto institucional en Costa Rica."
          : "Connect the historical milestone with its institutional impact in Costa Rica.",
        answers: item.options.map((opt, oi) => ({
          id: `battle-a-${idx}-${oi}`,
          text: opt.replace(/^[A-F]\.\s*/, ""),
          isCorrect: oi === item.correctAnswer,
        })),
      });
    });
  }

  // 3. Synthesize curriculum-grounded items from db.topics + db.topicResources + customPrompt
  let synthIdx = 0;
  while (pool.length < count && synthIdx < 60) {
    const topicObj = selectedTopics[synthIdx % selectedTopics.length];
    const tName = topicObj.name || subjDisplay;
    const matchedDbTopic = (db.topics || []).find(
      (tp) =>
        (topicObj.id && Number(tp.id_topic) === Number(topicObj.id)) ||
        tp.name_en.toLowerCase() === tName.toLowerCase() ||
        tp.name_es.toLowerCase() === tName.toLowerCase()
    );
    const res = matchedDbTopic
      ? (db.topicResources || []).find((r) => Number(r.id_topic) === Number(matchedDbTopic.id_topic))
      : undefined;
    const variant = synthIdx % 4;
    const focusClause = focusHint ? (isEs ? ` (${focusHint})` : ` (${focusHint})`) : "";

    let text = "";
    let answers: Array<{ id: string; text: string; isCorrect: boolean }> = [];
    let hint = "";

    if (variant === 0 && res) {
      text = isEs
        ? `[${grade}.°] Según el enfoque de "${res.title_es}" en ${tName}, ¿cuál estrategia describe mejor el dominio del concepto${focusClause}?`
        : `[Grade ${grade}] Based on "${res.title_en}" for ${tName}, which strategy best demonstrates mastery${focusClause}?`;
      answers = isEs
        ? [
            { id: `s-${synthIdx}-0`, text: "Conectar el principio central con ejemplos verificables y pasos ordenados", isCorrect: true },
            { id: `s-${synthIdx}-1`, text: "Memorizar una única fórmula sin comprobar condiciones", isCorrect: false },
            { id: `s-${synthIdx}-2`, text: "Ignorar las relaciones con temas previos de la unidad", isCorrect: false },
            { id: `s-${synthIdx}-3`, text: "Responder al azar sin analizar los datos dados", isCorrect: false },
          ]
        : [
            { id: `s-${synthIdx}-0`, text: "Link the core principle to verifiable examples and ordered steps", isCorrect: true },
            { id: `s-${synthIdx}-1`, text: "Memorize one isolated rule without checking constraints", isCorrect: false },
            { id: `s-${synthIdx}-2`, text: "Ignore prerequisite connections within the unit", isCorrect: false },
            { id: `s-${synthIdx}-3`, text: "Guess without examining the provided data", isCorrect: false },
          ];
      hint = isEs ? res.summary_es : res.summary_en;
    } else if (variant === 1) {
      const a = 3 + (synthIdx % 5);
      const b = 4 + synthIdx;
      const expected = a * b;
      text = isEs
        ? `[${grade}.° · ${tName}] En un ejercicio de verificación rápida${focusClause}, si ${a} grupos tienen ${b} elementos cada uno, ¿cuál es el total?`
        : `[Grade ${grade} · ${tName}] In a quick verification check${focusClause}, if ${a} equal groups each contain ${b} units, what is the total?`;
      answers = [
        { id: `s-${synthIdx}-0`, text: String(expected), isCorrect: true },
        { id: `s-${synthIdx}-1`, text: String(expected + a), isCorrect: false },
        { id: `s-${synthIdx}-2`, text: String(expected - b), isCorrect: false },
        { id: `s-${synthIdx}-3`, text: String(a + b), isCorrect: false },
      ];
      hint = isEs
        ? `Multiplica el número de grupos (${a}) por los elementos en cada grupo (${b}).`
        : `Multiply the number of groups (${a}) by units per group (${b}).`;
    } else if (variant === 2) {
      text = isEs
        ? `[${grade}.° · ${tName}] ¿Cuál es el primer paso recomendado al resolver un problema nuevo de ${tName}${focusClause}?`
        : `[Grade ${grade} · ${tName}] What is the recommended first step when tackling a new ${tName} problem${focusClause}?`;
      answers = isEs
        ? [
            { id: `s-${synthIdx}-0`, text: "Identificar los datos conocidos, la incógnita y la regla aplicable", isCorrect: true },
            { id: `s-${synthIdx}-1`, text: "Saltar directamente a la conclusión final", isCorrect: false },
            { id: `s-${synthIdx}-2`, text: "Omitir la comprobación de unidades o contexto", isCorrect: false },
            { id: `s-${synthIdx}-3`, text: "Descartar los prerrequisitos de la lección anterior", isCorrect: false },
          ]
        : [
            { id: `s-${synthIdx}-0`, text: "Identify given data, target unknown, and applicable rule", isCorrect: true },
            { id: `s-${synthIdx}-1`, text: "Jump straight to the final numeric choice", isCorrect: false },
            { id: `s-${synthIdx}-2`, text: "Skip checking units or contextual constraints", isCorrect: false },
            { id: `s-${synthIdx}-3`, text: "Discard prerequisites from earlier units", isCorrect: false },
          ];
      hint = isEs
        ? `En el método socrático, primero se delimitan los datos y luego se plantea una hipótesis.`
        : `In the Socratic method, list what is given before proposing a solution hypothesis.`;
    } else {
      text = isEs
        ? `[${grade}.° · ${tName}] Al revisar un error común en ${tName}${focusClause}, ¿qué acción fortalece mejor el aprendizaje?`
        : `[Grade ${grade} · ${tName}] When reviewing a common mistake in ${tName}${focusClause}, which action builds mastery best?`;
      answers = isEs
        ? [
            { id: `s-${synthIdx}-0`, text: "Explicar por qué falló el paso y reintentar con un caso similar", isCorrect: true },
            { id: `s-${synthIdx}-1`, text: "Ocultar la retroalimentación y avanzar sin corregir", isCorrect: false },
            { id: `s-${synthIdx}-2`, text: "Copiar la respuesta sin justificar el proceso", isCorrect: false },
            { id: `s-${synthIdx}-3`, text: "Evitar practicar el tema nuevamente", isCorrect: false },
          ]
        : [
            { id: `s-${synthIdx}-0`, text: "Explain why the step failed and retry on a similar case", isCorrect: true },
            { id: `s-${synthIdx}-1`, text: "Hide feedback and advance without correction", isCorrect: false },
            { id: `s-${synthIdx}-2`, text: "Copy the answer key without justifying reasoning", isCorrect: false },
            { id: `s-${synthIdx}-3`, text: "Avoid revisiting the topic altogether", isCorrect: false },
          ];
      hint = isEs
        ? "Analizar la causa del error consolida la comprensión conceptual."
        : "Diagnosing why an error occurred strengthens long-term conceptual transfer.";
    }

    pushUnique({
      id: `synth-${synthIdx}-${Date.now()}`,
      text,
      topic: tName,
      topicId: matchedDbTopic?.id_topic || topicObj.id,
      points: 10,
      allowMultipleSelection: false,
      hint,
      answers,
    });
    synthIdx += 1;
  }

  return { questions: pool.slice(0, count) };
}
