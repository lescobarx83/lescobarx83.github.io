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
