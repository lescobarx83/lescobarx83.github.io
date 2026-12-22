import { StudentStats, SubjectData, WeekData, TopicProgress } from "../types/student";
import { localDb } from "./localDb";

const MOCK_WEEKS: WeekData[] = Array.from({ length: 12 }, (_, i) => ({
    number: i + 1,
    nameKey: `mainStudent.weeks.week${i + 1}`,
}));

const TOPIC_ICON_MAP: Record<string, string> = {
    Algebra: "∑",
    Geometry: "📐",
    Calculus: "∫",
    Statistics: "📊",
    Trigonometry: "△",
    "Linear Systems": "⊞",
    "Cell Biology": "🧬",
    "Chemical Bonding": "🧪",
    "Newtonian Mechanics": "⚛️",
    Thermodynamics: "🔥",
    Genetics: "🧬",
    "Costa Rican History": "📜",
    "Civic Institutions": "🏛️",
    "World Geography": "🗺️",
    Macroeconomics: "📈",
    Morphosyntax: "📝",
    "Argumentative Essay": "✍️",
    "Latin American Literature": "📚",
    "Reading Comprehension": "📖",
    Rhetoric: "🗣️",
    Biology: "🧬",
    Chemistry: "🧪",
    Physics: "⚛️",
    History: "📜",
    Geography: "🗺️",
    Vocab: "🗣️",
    Grammar: "📝",
};

const FALLBACK_SUBJECTS: Record<string, SubjectData> = {
    Math: {
        name: "Math",
        key: "Math",
        topics: [
            { id: 1, id_topic: 1, name: "Algebra", nameKey: "mainStudent.topics.Algebra", percentage: 85, icon: "∑" },
            { id: 2, id_topic: 2, name: "Geometry", nameKey: "mainStudent.topics.Geometry", percentage: 45, icon: "📐" },
            { id: 3, id_topic: 3, name: "Calculus", nameKey: "mainStudent.topics.Calculus", percentage: 92, icon: "∫" },
            { id: 4, id_topic: 4, name: "Statistics", nameKey: "mainStudent.topics.Statistics", percentage: 60, icon: "📊" },
        ]
    },
    Science: {
        name: "Science",
        key: "Science",
        topics: [
            { id: 7, id_topic: 7, name: "Cell Biology", nameKey: "mainStudent.topics.Cell Biology", percentage: 78, icon: "🧬" },
            { id: 8, id_topic: 8, name: "Chemical Bonding", nameKey: "mainStudent.topics.Chemical Bonding", percentage: 68, icon: "🧪" },
            { id: 9, id_topic: 9, name: "Newtonian Mechanics", nameKey: "mainStudent.topics.Newtonian Mechanics", percentage: 72, icon: "⚛️" },
        ]
    },
    "Social Studies": {
        name: "Social Studies",
        key: "SocialStudies",
        topics: [
            { id: 12, id_topic: 12, name: "Costa Rican History", nameKey: "mainStudent.topics.Costa Rican History", percentage: 88, icon: "📜" },
            { id: 13, id_topic: 13, name: "Civic Institutions", nameKey: "mainStudent.topics.Civic Institutions", percentage: 75, icon: "🏛️" },
            { id: 14, id_topic: 14, name: "World Geography", nameKey: "mainStudent.topics.World Geography", percentage: 70, icon: "🗺️" },
        ]
    },
    Spanish: {
        name: "Spanish",
        key: "Spanish",
        topics: [
            { id: 16, id_topic: 16, name: "Morphosyntax", nameKey: "mainStudent.topics.Morphosyntax", percentage: 81, icon: "📝" },
            { id: 17, id_topic: 17, name: "Argumentative Essay", nameKey: "mainStudent.topics.Argumentative Essay", percentage: 84, icon: "✍️" },
            { id: 19, id_topic: 19, name: "Reading Comprehension", nameKey: "mainStudent.topics.Reading Comprehension", percentage: 90, icon: "📖" },
        ]
    }
};

function normalizeSubjectKey(name: string): string {
    if (name === "SocialStudies" || name.toLowerCase() === "social studies") return "Social Studies";
    return name;
}

class StudentService {
    async getStudentStats(): Promise<StudentStats> {
        const uid = localDb.getActiveUserId();
        const db = localDb.getDb();
        const prof = localDb.getStudentProfile(uid);
        const played = prof.battlesPlayed ?? db.battleStats?.battlesPlayed ?? 14;
        const won = prof.battlesWon ?? db.battleStats?.battlesWon ?? 12;
        const streak = prof.winStreak ?? db.battleStats?.winStreak ?? 5;
        const util = prof.utilizationIndex ?? db.battleStats?.utilizationIndex ?? 82;
        const winRate = played > 0 ? Math.round((won / played) * 100) : 0;

        const userScores = db.studentProgressMap
            ? (db.studentProgressMap[String(uid)] ?? [])
            : (db.topicScores || []).filter((r) => Number(r.id_user) === Number(uid));
        const overallPerformance = userScores.length
            ? Math.round(userScores.reduce((acc, r) => acc + Number(r.score || 0), 0) / userScores.length)
            : 0;

        const baseXp = Math.max(0, won * 120 + util * 15);
        const points =
            typeof prof.xp === "number" && Number.isFinite(prof.xp)
                ? Math.max(0, Math.round(prof.xp))
                : baseXp;
        const level = Math.max(1, Math.floor(points / 300) + 1);

        return {
            winRate,
            streak,
            happiness: Math.min(1, Math.max(0.4, util / 100)),
            overallPerformance,
            level,
            points,
            battlesPlayed: played,
            battlesWon: won,
            quizzesCompleted: prof.quizzesCompleted ?? 3,
            learningStyle: prof.learningStyle || "Visual",
        };
    }

    async getWeeks(): Promise<WeekData[]> {
        return [...MOCK_WEEKS];
    }

    async getSubjectDetails(subjectName: string): Promise<SubjectData> {
        const norm = normalizeSubjectKey(subjectName);
        const bridge = (window as any).__arenaiBridge;
        if (bridge?.getTopics) {
            const sqlTopics = bridge.getTopics(norm);
            if (Array.isArray(sqlTopics) && sqlTopics.length > 0) {
                const topics: TopicProgress[] = sqlTopics.map((t: any) => ({
                    id_topic: t.id_topic,
                    name: t.name_en,
                    name_en: t.name_en,
                    name_es: t.name_es,
                    nameKey: `mainStudent.topics.${t.name_en}`,
                    percentage: Number(t.score ?? 70),
                    icon: TOPIC_ICON_MAP[t.name_en] || "📘",
                    difficulty: t.difficulty,
                    grade_level: t.grade_level,
                }));
                return {
                    name: norm,
                    key: norm === "Social Studies" ? "SocialStudies" : norm,
                    topics,
                };
            }
        }
        return FALLBACK_SUBJECTS[norm] || FALLBACK_SUBJECTS["Math"];
    }
}

export const studentService = new StudentService();
