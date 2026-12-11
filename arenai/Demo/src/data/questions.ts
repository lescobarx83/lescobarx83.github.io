export interface Question {
    id: number;
    question: string;
    options: string[];
    correctAnswer: number;
    hint?: string;
}

export const BattleQuestions: Question[] = [
    {
        id: 1,
        question: "¿Cuál fue el año en que Costa Rica abolió su ejército?",
        options: ["A. 1948", "B. 1821", "C. 1856", "D. 1921"],
        correctAnswer: 0,
    },
    {
        id: 2,
        question: "¿Quién fue el presidente que eliminó el ejército costarricense?",
        options: [
            "A. Juan Rafael Mora Porras",
            "B. José Figueres Ferrer",
            "C. Ricardo Jiménez Oreamuno",
            "D. Cleto González Víquez",
        ],
        correctAnswer: 1,
    },
    {
        id: 3,
        question: "¿Contra quiénes luchó Costa Rica en la Batalla de Rivas?",
        options: [
            "A. España",
            "B. Nicaragua",
            "C. Los filibusteros de William Walker",
            "D. México",
        ],
        correctAnswer: 2,
    },
    {
        id: 4,
        question: "¿Cuál es el ave nacional de Costa Rica?",
        options: ["A. Yigüirro", "B. Lapa Roja", "C. Tucán", "D. Quetzal"],
        correctAnswer: 0,
    },
    {
        id: 5,
        question: "¿Cuándo se celebra la independencia de Costa Rica?",
        options: [
            "A. 15 de setiembre",
            "B. 11 de abril",
            "C. 25 de julio",
            "D. 1 de mayo",
        ],
        correctAnswer: 0,
    },
    {
        id: 6,
        question: "¿Cuál es el volcán más alto de Costa Rica?",
        options: ["A. Irazú", "B. Poás", "C. Arenal", "D. Turrialba"],
        correctAnswer: 0,
    },
    {
        id: 7,
        question: "¿Qué símbolo nacional representa el trabajo?",
        options: [
            "A. La Carreta",
            "B. El Yigüirro",
            "C. La Guaria Morada",
            "D. La Antorcha",
        ],
        correctAnswer: 0,
    },
    {
        id: 8,
        question: "¿Cuál es la flor nacional de Costa Rica?",
        options: ["A. Guaria Morada", "B. Rosa", "C. Girasol", "D. Orquídea"],
        correctAnswer: 0,
    },
    {
        id: 9,
        question: "¿Qué celebramos el 25 de julio?",
        options: [
            "A. Anexión del Partido de Nicoya",
            "B. Independencia",
            "C. Batalla de Rivas",
            "D. Día de la Madre",
        ],
        correctAnswer: 0,
    },
    {
        id: 10,
        question: "¿Cuál es la moneda oficial de Costa Rica?",
        options: ["A. Colón", "B. Dólar", "C. Peso", "D. Real"],
        correctAnswer: 0,
    },
];

export const BattleQuestionsEn: Question[] = [
    {
        id: 1,
        question: "In which year did Costa Rica abolish its standing army?",
        options: ["A. 1948", "B. 1821", "C. 1856", "D. 1921"],
        correctAnswer: 0,
    },
    {
        id: 2,
        question: "Which leader declared the abolition of the Costa Rican army?",
        options: [
            "A. Juan Rafael Mora Porras",
            "B. José Figueres Ferrer",
            "C. Ricardo Jiménez Oreamuno",
            "D. Cleto González Víquez",
        ],
        correctAnswer: 1,
    },
    {
        id: 3,
        question: "Who did Costa Rica fight against at the Battle of Rivas (1856)?",
        options: [
            "A. Spain",
            "B. Nicaragua",
            "C. William Walker's filibusters",
            "D. Mexico",
        ],
        correctAnswer: 2,
    },
    {
        id: 4,
        question: "What is the national bird of Costa Rica?",
        options: ["A. Yigüirro (Clay-colored thrush)", "B. Scarlet Macaw", "C. Toucan", "D. Quetzal"],
        correctAnswer: 0,
    },
    {
        id: 5,
        question: "When is Costa Rica's Independence Day celebrated?",
        options: [
            "A. September 15",
            "B. April 11",
            "C. July 25",
            "D. May 1",
        ],
        correctAnswer: 0,
    },
    {
        id: 6,
        question: "What is the highest volcano in Costa Rica?",
        options: ["A. Irazú", "B. Poás", "C. Arenal", "D. Turrialba"],
        correctAnswer: 0,
    },
    {
        id: 7,
        question: "Which national symbol of Costa Rica represents labor and heritage?",
        options: [
            "A. The Painted Oxcart (La Carreta)",
            "B. The Yigüirro",
            "C. Guaria Morada",
            "D. The Torch",
        ],
        correctAnswer: 0,
    },
    {
        id: 8,
        question: "What is the national flower of Costa Rica?",
        options: ["A. Guaria Morada", "B. Rose", "C. Sunflower", "D. Tulip"],
        correctAnswer: 0,
    },
    {
        id: 9,
        question: "What historical event is celebrated on July 25 in Costa Rica?",
        options: [
            "A. Annexation of Nicoya",
            "B. Independence Day",
            "C. Battle of Rivas",
            "D. Constitution Day",
        ],
        correctAnswer: 0,
    },
    {
        id: 10,
        question: "What is the official currency of Costa Rica?",
        options: ["A. Colón", "B. Dollar", "C. Peso", "D. Real"],
        correctAnswer: 0,
    },
];

export const QuizQuestionBanks: Record<'SocialStudies' | 'Math' | 'Science' | 'Spanish', Question[]> = {
    SocialStudies: [
        {
            id: 1,
            question: "Oye {name}, ¿en qué año se abolió el ejército en Costa Rica?",
            options: ["A. 1948", "B. 1821", "C. 1856", "D. 1921"],
            correctAnswer: 0,
        },
        {
            id: 2,
            question: "{name}, ¿cuál es la flor nacional?",
            options: ["A. Guaria Morada", "B. Rosa", "C. Girasol", "D. Margarita"],
            correctAnswer: 0,
        },
        {
            id: 3,
            question: "{name}, ¿quién quemó el Mesón de Guerra?",
            options: [
                "A. Juan Santamaría",
                "B. Juan Mora Porras",
                "C. Pancha Carrasco",
                "D. José María Castro",
            ],
            correctAnswer: 0,
        },
        {
            id: 4,
            question: "{name}, ¿dónde está el Parque Nacional Manuel Antonio?",
            options: ["A. Puntarenas", "B. Guanacaste", "C. Limón", "D. San José"],
            correctAnswer: 0,
        },
        {
            id: 5,
            question: "{name}, ¿cuál es el volcán más alto?",
            options: ["A. Irazú", "B. Arenal", "C. Poás", "D. Turrialba"],
            correctAnswer: 0,
        },
        {
            id: 6,
            question: "{name}, ¿cuándo es la independencia?",
            options: [
                "A. 15 Septiembre",
                "B. 11 Abril",
                "C. 25 Julio",
                "D. 12 Octubre",
            ],
            correctAnswer: 0,
        },
        {
            id: 7,
            question: "{name}, ¿dónde está el Teatro Nacional?",
            options: ["A. San José", "B. Cartago", "C. Heredia", "D. Alajuela"],
            correctAnswer: 0,
        },
        {
            id: 8,
            question: "{name}, ¿año de la Constitución actual?",
            options: ["A. 1949", "B. 1950", "C. 1821", "D. 1871"],
            correctAnswer: 0,
        },
    ],
    Math: [
        {
            id: 1,
            question: "Oye {name}, ¿cuánto es 15 + 27?",
            options: ["A. 42", "B. 32", "C. 52", "D. 45"],
            correctAnswer: 0,
        },
        {
            id: 2,
            question: "{name}, ¿cuál es la raíz cuadrada de 144?",
            options: ["A. 10", "B. 11", "C. 12", "D. 13"],
            correctAnswer: 2,
        },
        {
            id: 3,
            question: "{name}, simplifica: 3x + 2x - x",
            options: ["A. 4x", "B. 5x", "C. 2x", "D. 3x"],
            correctAnswer: 0,
        },
        {
            id: 4,
            question: "{name}, ¿cuánto es 8 × 7?",
            options: ["A. 54", "B. 56", "C. 58", "D. 64"],
            correctAnswer: 1,
        },
        {
            id: 5,
            question: "{name}, convierte 0.5 a fracción",
            options: ["A. 1/3", "B. 1/2", "C. 1/4", "D. 2/3"],
            correctAnswer: 1,
        },
        {
            id: 6,
            question: "{name}, ¿cuál es el perímetro de un cuadrado de lado 5?",
            options: ["A. 15", "B. 20", "C. 25", "D. 10"],
            correctAnswer: 1,
        },
    ],
    Science: [
        {
            id: 1,
            question: "{name}, ¿cuál es el planeta rojo?",
            options: ["A. Venus", "B. Marte", "C. Júpiter", "D. Saturno"],
            correctAnswer: 1,
        },
        {
            id: 2,
            question: "{name}, ¿qué gas respiramos?",
            options: ["A. Nitrógeno", "B. Oxígeno", "C. Helio", "D. Carbono"],
            correctAnswer: 1,
        },
        {
            id: 3,
            question: "{name}, ¿cuál es el órgano principal del sistema circulatorio?",
            options: ["A. Pulmón", "B. Cerebro", "C. Corazón", "D. Hígado"],
            correctAnswer: 2,
        },
        {
            id: 4,
            question: "{name}, ¿fórmula del agua?",
            options: ["A. CO2", "B. H2O", "C. O2", "D. NaCl"],
            correctAnswer: 1,
        },
        {
            id: 5,
            question: "{name}, ¿qué parte de la planta hace fotosíntesis?",
            options: ["A. Raíz", "B. Tallo", "C. Hoja", "D. Flor"],
            correctAnswer: 2,
        },
    ],
    Spanish: [
        {
            id: 1,
            question: "{name}, sinónimo de 'feliz'",
            options: ["A. Triste", "B. Contento", "C. Enojado", "D. Cansado"],
            correctAnswer: 1,
        },
        {
            id: 2,
            question: "{name}, antónimo de 'grande'",
            options: ["A. Enorme", "B. Pequeño", "C. Alto", "D. Gigante"],
            correctAnswer: 1,
        },
        {
            id: 3,
            question: "{name}, ¿qué es un verbo?",
            options: ["A. Acción", "B. Cualidad", "C. Nombre", "D. Lugar"],
            correctAnswer: 0,
        },
        {
            id: 4,
            question: "{name}, autor de Don Quijote",
            options: ["A. Lope de Vega", "B. Cervantes", "C. Góngora", "D. Quevedo"],
            correctAnswer: 1,
        },
        {
            id: 5,
            question: "{name}, autor de 'Cocorí'",
            options: ["A. Carmen Lyra", "B. Joaquín Gutiérrez", "C. Carlos Luis Fallas", "D. Fabián Dobles"],
            correctAnswer: 1,
        },
    ],
};

export const QuizQuestionBanksEn: Record<keyof typeof QuizQuestionBanks, Question[]> = {
    SocialStudies: [
        {
            id: 1,
            question: "Hey {name}, in which year did Costa Rica abolish its standing army?",
            options: ["A. 1948", "B. 1821", "C. 1856", "D. 1921"],
            correctAnswer: 0,
        },
        {
            id: 2,
            question: "{name}, what is the national flower of Costa Rica?",
            options: ["A. Guaria Morada", "B. Rose", "C. Sunflower", "D. Daisy"],
            correctAnswer: 0,
        },
        {
            id: 3,
            question: "{name}, who burned the Mesón de Guerra in 1856?",
            options: ["A. Juan Santamaría", "B. Juan Mora Porras", "C. Pancha Carrasco", "D. José María Castro"],
            correctAnswer: 0,
        },
        {
            id: 4,
            question: "{name}, in which province is Manuel Antonio National Park located?",
            options: ["A. Puntarenas", "B. Guanacaste", "C. Limón", "D. San José"],
            correctAnswer: 0,
        },
        {
            id: 5,
            question: "{name}, what is the highest volcano in Costa Rica?",
            options: ["A. Irazú", "B. Arenal", "C. Poás", "D. Turrialba"],
            correctAnswer: 0,
        },
        {
            id: 6,
            question: "{name}, when is Costa Rica's Independence Day?",
            options: ["A. September 15", "B. April 11", "C. July 25", "D. October 12"],
            correctAnswer: 0,
        },
    ],
    Math: [
        {
            id: 1,
            question: "Hey {name}, what is 15 + 27?",
            options: ["A. 42", "B. 32", "C. 52", "D. 45"],
            correctAnswer: 0,
        },
        {
            id: 2,
            question: "{name}, what is the square root of 144?",
            options: ["A. 10", "B. 11", "C. 12", "D. 13"],
            correctAnswer: 2,
        },
        {
            id: 3,
            question: "{name}, simplify: 3x + 2x - x",
            options: ["A. 4x", "B. 5x", "C. 2x", "D. 3x"],
            correctAnswer: 0,
        },
        {
            id: 4,
            question: "{name}, what is 8 × 7?",
            options: ["A. 54", "B. 56", "C. 58", "D. 64"],
            correctAnswer: 1,
        },
        {
            id: 5,
            question: "{name}, convert 0.5 to a reduced fraction",
            options: ["A. 1/3", "B. 1/2", "C. 1/4", "D. 2/3"],
            correctAnswer: 1,
        },
        {
            id: 6,
            question: "{name}, what is the perimeter of a square with side length 5?",
            options: ["A. 15", "B. 20", "C. 25", "D. 10"],
            correctAnswer: 1,
        },
    ],
    Science: [
        {
            id: 1,
            question: "{name}, which planet is known as the Red Planet?",
            options: ["A. Venus", "B. Mars", "C. Jupiter", "D. Saturn"],
            correctAnswer: 1,
        },
        {
            id: 2,
            question: "{name}, which gas is essential for human respiration?",
            options: ["A. Nitrogen", "B. Oxygen", "C. Helium", "D. Argon"],
            correctAnswer: 1,
        },
        {
            id: 3,
            question: "{name}, what is the primary organ of the circulatory system?",
            options: ["A. Lung", "B. Brain", "C. Heart", "D. Liver"],
            correctAnswer: 2,
        },
        {
            id: 4,
            question: "{name}, what is the chemical formula of water?",
            options: ["A. CO2", "B. H2O", "C. O2", "D. NaCl"],
            correctAnswer: 1,
        },
        {
            id: 5,
            question: "{name}, which part of a plant performs photosynthesis?",
            options: ["A. Root", "B. Stem", "C. Leaf", "D. Flower"],
            correctAnswer: 2,
        },
    ],
    Spanish: [
        {
            id: 1,
            question: "{name}, what is a Spanish synonym for 'feliz' (happy)?",
            options: ["A. Triste", "B. Contento", "C. Enojado", "D. Cansado"],
            correctAnswer: 1,
        },
        {
            id: 2,
            question: "{name}, what is the Spanish antonym of 'grande' (big)?",
            options: ["A. Enorme", "B. Pequeño", "C. Alto", "D. Gigante"],
            correctAnswer: 1,
        },
        {
            id: 3,
            question: "{name}, in grammar, what does a verb express?",
            options: ["A. Action or state", "B. Quality", "C. Noun", "D. Place"],
            correctAnswer: 0,
        },
        {
            id: 4,
            question: "{name}, who authored Don Quixote?",
            options: ["A. Lope de Vega", "B. Miguel de Cervantes", "C. Góngora", "D. Quevedo"],
            correctAnswer: 1,
        },
        {
            id: 5,
            question: "{name}, who wrote the Costa Rican classic 'Cocorí'?",
            options: ["A. Carmen Lyra", "B. Joaquín Gutiérrez", "C. Carlos Luis Fallas", "D. Fabián Dobles"],
            correctAnswer: 1,
        },
    ],
};

function getSqliteQuizQuestions(subject: string | undefined, lang: string): Question[] {
    const bridge = (window as any).__arenaiBridge;
    if (!bridge?.getQuizzes) return [];
    const quizzes = bridge.getQuizzes(subject);
    if (!Array.isArray(quizzes)) return [];

    const isEs = lang.startsWith("es");
    const out: Question[] = [];
    quizzes.forEach((qz: any) => {
        (qz.questions || []).forEach((q: any) => {
            const opts = isEs ? q.options_es : q.options_en;
            if (Array.isArray(opts) && opts.length >= 2) {
                out.push({
                    id: 1000 + Number(q.id_question || out.length),
                    question: isEs ? q.prompt_es : q.prompt_en,
                    options: opts,
                    correctAnswer: Number(q.correct_index) || 0,
                    hint: isEs ? q.socratic_hint_es : q.socratic_hint_en,
                });
            }
        });
    });
    return out;
}

export function getQuizQuestions(subject: keyof typeof QuizQuestionBanks, lang: string): Question[] {
    const isEs = lang.startsWith("es");
    const bridgeSubject = subject === "SocialStudies" ? "Social Studies" : subject;
    const sqliteQs = getSqliteQuizQuestions(bridgeSubject, lang);
    const bank = isEs ? QuizQuestionBanks[subject] : QuizQuestionBanksEn[subject];
    return [...sqliteQs, ...(bank || QuizQuestionBanksEn.Math)];
}

export function getBattleQuestions(lang: string, subject?: string): Question[] {
    const isEs = lang.startsWith("es");
    const sqliteQs = getSqliteQuizQuestions(subject, lang);
    const fallback = isEs ? BattleQuestions : BattleQuestionsEn;
    return sqliteQs.length > 0 ? [...sqliteQs, ...fallback] : fallback;
}
