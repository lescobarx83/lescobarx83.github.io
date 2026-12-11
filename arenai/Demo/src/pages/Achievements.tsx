import React, { useState, useEffect, useCallback } from 'react';
import {
    IonPage,
    IonContent,
    IonIcon,
    useIonRouter
} from '@ionic/react';
import { arrowBack, trophy, lockClosed } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import PageTransition from '../components/PageTransition';
import './Achievements.css';
import { Achievement } from '../types/student';
import { localDb, subscribeDbHydration } from '../services/localDb';

const Achievements: React.FC = () => {
    const { t } = useTranslation();
    const router = useIonRouter();
    const [filter, setFilter] = useState<'all' | 'study' | 'combat' | 'social'>('all');
    const [achievements, setAchievements] = useState<Achievement[]>([]);

    const computeAchievements = useCallback(() => {
        const uid = localDb.getActiveUserId();
        const db = localDb.getDb();
        const prof = localDb.getStudentProfile(uid);
        const user = localDb.findUserById(uid);
        const scores = (db.studentProgressMap && db.studentProgressMap[String(uid)]) || db.topicScores || [];
        const mathBest = scores
            .filter((s) => s.subject_name === 'Math')
            .reduce((m, s) => Math.max(m, Number(s.score || 0)), 0);
        const quizzesCompleted = Number(prof.quizzesCompleted ?? 3);
        const battlesWon = Number(prof.battlesWon ?? db.battleStats?.battlesWon ?? 0);
        const streak = Number(prof.winStreak ?? db.battleStats?.winStreak ?? 0);
        const clanMembers = db.clanState?.members?.length || 5;

        const list: Achievement[] = [
            {
                id: 'first_login',
                category: 'social',
                icon: '👋',
                maxProgress: 1,
                currentProgress: user?.first_login ? 0 : 1,
                rewardValue: 50,
                rewardType: 'XP',
            },
            {
                id: 'math_wizard',
                category: 'study',
                icon: '📐',
                maxProgress: 1,
                currentProgress: mathBest >= 85 ? 1 : 0,
                rewardValue: 200,
                rewardType: 'XP',
            },
            {
                id: 'battle_champion',
                category: 'combat',
                icon: '⚔️',
                maxProgress: 5,
                currentProgress: Math.min(5, battlesWon),
                rewardValue: 100,
                rewardType: 'Coins',
            },
            {
                id: 'quiz_master',
                category: 'study',
                icon: '🧠',
                maxProgress: 10,
                currentProgress: Math.min(10, quizzesCompleted),
                rewardValue: 300,
                rewardType: 'XP',
            },
            {
                id: 'bookworm',
                category: 'study',
                icon: '📚',
                maxProgress: 10,
                currentProgress: Math.min(10, scores.length + 2),
                rewardValue: 150,
                rewardType: 'XP',
            },
            {
                id: 'streak_master',
                category: 'study',
                icon: '🔥',
                maxProgress: 7,
                currentProgress: Math.min(7, streak),
                rewardValue: 500,
                rewardType: 'Coins',
            },
            {
                id: 'social_butterfly',
                category: 'social',
                icon: '🦋',
                maxProgress: 5,
                currentProgress: Math.min(5, clanMembers),
                rewardValue: 100,
                rewardType: 'XP',
            },
        ];
        setAchievements(list);
    }, []);

    useEffect(() => {
        computeAchievements();
        return subscribeDbHydration(computeAchievements);
    }, [computeAchievements]);

    const filteredList = filter === 'all'
        ? achievements
        : achievements.filter((a) => a.category === filter);

    const totalScore = achievements.reduce((acc, curr) => {
        return curr.currentProgress >= curr.maxProgress ? acc + curr.rewardValue : acc;
    }, 0);

    return (
        <IonPage className="achievements-page">
            <IonContent fullscreen className="student-page-content">
                <PageTransition>
                    <div className="ach-content">
                        <div className="ach-header">
                            <button
                                className="ach-back-btn"
                                onClick={() => router.goBack()}
                                style={{
                                    background: 'var(--ion-card-background)',
                                    border: 'none',
                                    borderRadius: '50%',
                                    width: '40px',
                                    height: '40px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                                    color: 'var(--ion-color-dark)',
                                    cursor: 'pointer'
                                }}
                            >
                                <IonIcon icon={arrowBack} />
                            </button>

                            <div className="ach-total-score">
                                <IonIcon icon={trophy} />
                                <span>{totalScore} pts</span>
                            </div>
                        </div>

                        <h1 className="ach-title">{t('achievements.pageTitle')}</h1>

                        <div className="ach-filters">
                            {(['all', 'study', 'combat', 'social'] as const).map((cat) => (
                                <button
                                    key={cat}
                                    className={`ach-filter-btn ${filter === cat ? 'active' : ''}`}
                                    onClick={() => setFilter(cat)}
                                    data-cat={cat}
                                >
                                    {t(`achievements.filters.${cat}`)}
                                </button>
                            ))}
                        </div>

                        <div className="ach-list">
                            {filteredList.map((item) => {
                                const isUnlocked = item.currentProgress >= item.maxProgress;
                                const percent = Math.min(100, (item.currentProgress / item.maxProgress) * 100);

                                return (
                                    <div
                                        key={item.id}
                                        className={`student-card ach-card ${isUnlocked ? 'unlocked' : 'locked'}`}
                                        data-cat={item.category}
                                    >
                                        <div className="ach-icon-wrapper">
                                            {isUnlocked ? item.icon : <IonIcon icon={lockClosed} />}
                                        </div>

                                        <div className="ach-info">
                                            <h3 className="ach-name">{t(`achievements.items.${item.id}.title`)}</h3>
                                            <p className="ach-desc">{t(`achievements.items.${item.id}.description`)}</p>

                                            <div className="ach-progress-container">
                                                <div className="ach-progress-fill" style={{ width: `${percent}%` }}></div>
                                            </div>

                                            <div className="ach-progress-text">
                                                <span>{isUnlocked ? t('achievements.ui.unlocked') : t('achievements.ui.progress')}</span>
                                                <span>{item.currentProgress} / {item.maxProgress}</span>
                                            </div>
                                        </div>

                                        {isUnlocked && (
                                            <div className="ach-reward-badge">
                                                +{item.rewardValue} {item.rewardType}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </PageTransition>
            </IonContent>
        </IonPage>
    );
};

export default Achievements;
