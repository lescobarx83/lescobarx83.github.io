export interface StudentStats {
    winRate: number;
    streak: number;
    happiness: number; // 0.0 to 1.0
    overallPerformance: number;
    level: number;
    points: number;
    battlesPlayed?: number;
    battlesWon?: number;
    quizzesCompleted?: number;
    learningStyle?: string;
}

export interface TopicProgress {
    id?: number;
    id_topic?: number;
    aiSummary?: string;
    name: string; // e.g., "Algebra"
    name_en?: string;
    name_es?: string;
    nameKey: string; // Translation key
    percentage: number;
    icon: string;
    difficulty?: string;
    grade_level?: string;
}

export interface SubjectData {
    name: string;
    key: string; // Translation key prefix, e.g., "Math"
    topics: TopicProgress[];
}

export interface Achievement {
    id: string;
    category: 'study' | 'combat' | 'social';
    icon: string;
    maxProgress: number;
    currentProgress: number;
    rewardValue: number;
    rewardType: 'XP' | 'Coins';
    unlocked?: boolean;
    name?: string;
    rarity?: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface LeaderboardEntry {
    id: number | string;
    username?: string;
    name: string;
    avatar: string;
    mascotType?: string;
    learningStyle?: string;
    stats: {
        arena: number;
        quiz: number;
        utilization: number;
    };
    totalScore: number;
}

export interface WeekData {
    number: number;
    nameKey: string;
}
