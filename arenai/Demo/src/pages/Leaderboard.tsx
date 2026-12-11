import React, { useState, useEffect, useCallback } from 'react';
import {
  IonContent,
  IonPage,
  IonHeader,
  IonToolbar,
  IonButtons,
  IonMenuButton,
  IonTitle,
  IonIcon,
  IonModal,
} from '@ionic/react';
import { trophy, school, statsChart, close } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import PageTransition from '../components/PageTransition';
import { LeaderboardEntry } from '../types/student';
import { localDb, subscribeDbHydration } from '../services/localDb';
import './Leaderboard.css';

function computeLeaderboardFromLocalDb(): LeaderboardEntry[] {
  const bridge = (window as any).__arenaiBridge;
  if (bridge?.getLeaderboard) {
    const res = bridge.getLeaderboard();
    if (Array.isArray(res) && res.length > 0) return res;
  }
  const db = localDb.getDb();
  const users = (db.users || []).filter((u) => u.role === 'student');
  const profiles = db.studentProfilesMap || {};
  return users
    .map((u) => {
      const prof = profiles[String(u.id_user)] || {};
      const topics =
        (db.studentProgressMap && db.studentProgressMap[String(u.id_user)]) ||
        db.topicScores ||
        [];
      const quizAvg = topics.length
        ? Math.round(topics.reduce((acc, r) => acc + Number(r.score || 0), 0) / topics.length)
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
        stats: { arena: arenaScore, quiz: quizAvg, utilization: util },
        totalScore,
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, 12);
}

const Leaderboard: React.FC = () => {
  const { t } = useTranslation();
  const [students, setStudents] = useState<LeaderboardEntry[]>(() => computeLeaderboardFromLocalDb());
  const [selectedStudent, setSelectedStudent] = useState<LeaderboardEntry | null>(null);

  const refreshLeaderboard = useCallback(() => {
    setStudents(computeLeaderboardFromLocalDb());
  }, []);

  useEffect(() => {
    refreshLeaderboard();
    return subscribeDbHydration(refreshLeaderboard);
  }, [refreshLeaderboard]);

  const top3 = students.slice(0, 3);
  const rest = students.slice(3);

  return (
    <IonPage className="leaderboard-page">
      <IonHeader className="ion-no-border">
        <IonToolbar style={{ '--background': 'transparent' }}>
          <IonButtons slot="start">
            <IonMenuButton color="primary" />
          </IonButtons>
          <IonTitle style={{ color: 'var(--ion-color-primary)', fontWeight: '800' }}>
            {t('leaderboard.title')}
          </IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="student-page-content">
        <PageTransition>
          <div className="leaderboard-header-section">
            <h1 className="leaderboard-title">{t('leaderboard.topStudents')}</h1>

            <div className="podium-container">
              {top3[1] && (
                <div className="podium-spot rank-2" onClick={() => setSelectedStudent(top3[1])}>
                  <div className="podium-avatar-wrapper">
                    <div className="podium-avatar">{top3[1].avatar}</div>
                  </div>
                  <div className="podium-base">
                    <div className="podium-rank-num">2</div>
                    <div className="podium-name">{top3[1].name}</div>
                    <div className="podium-score">{top3[1].totalScore} pts</div>
                  </div>
                </div>
              )}

              {top3[0] && (
                <div className="podium-spot rank-1" onClick={() => setSelectedStudent(top3[0])}>
                  <div className="podium-avatar-wrapper">
                    <IonIcon icon={trophy} className="crown-icon" />
                    <div className="podium-avatar">{top3[0].avatar}</div>
                  </div>
                  <div className="podium-base">
                    <div className="podium-rank-num">1</div>
                    <div className="podium-name">{top3[0].name}</div>
                    <div className="podium-score">{top3[0].totalScore} pts</div>
                  </div>
                </div>
              )}

              {top3[2] && (
                <div className="podium-spot rank-3" onClick={() => setSelectedStudent(top3[2])}>
                  <div className="podium-avatar-wrapper">
                    <div className="podium-avatar">{top3[2].avatar}</div>
                  </div>
                  <div className="podium-base">
                    <div className="podium-rank-num">3</div>
                    <div className="podium-name">{top3[2].name}</div>
                    <div className="podium-score">{top3[2].totalScore} pts</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="ranking-list">
            {rest.map((student, idx) => (
              <div key={student.id} className="ranking-item" onClick={() => setSelectedStudent(student)}>
                <div className="ranking-num">{idx + 4}</div>
                <div className="ranking-avatar">{student.avatar}</div>
                <div className="ranking-info">
                  <div className="ranking-name">{student.name}</div>
                  <div className="ranking-detail">
                    {t('leaderboard.level')} {Math.max(1, Math.floor(student.totalScore / 500))} • {student.stats.arena} {t('leaderboard.trophies')}
                  </div>
                </div>
                <div className="ranking-total">{student.totalScore}</div>
              </div>
            ))}
          </div>
        </PageTransition>

        <IonModal
          isOpen={!!selectedStudent}
          onDidDismiss={() => setSelectedStudent(null)}
          initialBreakpoint={0.5}
          breakpoints={[0, 0.5, 0.75]}
        >
          <div className="score-breakdown-sheet">
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <IonIcon icon={close} size="large" onClick={() => setSelectedStudent(null)} />
            </div>
            {selectedStudent && (
              <>
                <div className="breakdown-header">
                  <div className="breakdown-label">
                    {t('leaderboard.totalScoreOf', { name: selectedStudent.name.toUpperCase() })}
                  </div>
                  <div className="breakdown-total-display">{selectedStudent.totalScore}</div>
                </div>

                <div className="breakdown-row">
                  <div className="breakdown-icon-box color-arena">
                    <IonIcon icon={trophy} />
                  </div>
                  <div className="breakdown-bar-container">
                    <div className="breakdown-bar-label">
                      <span>{t('leaderboard.arenaTrophies')}</span>
                      <span className="text-arena">{selectedStudent.stats.arena} pts</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill fill-arena"
                        style={{ width: `${Math.min(100, Math.round(selectedStudent.stats.arena / 50))}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="breakdown-row">
                  <div className="breakdown-icon-box color-quiz">
                    <IonIcon icon={school} />
                  </div>
                  <div className="breakdown-bar-container">
                    <div className="breakdown-bar-label">
                      <span>{t('leaderboard.academicAvg')}</span>
                      <span className="text-quiz">{selectedStudent.stats.quiz}% (x20)</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill fill-quiz" style={{ width: `${selectedStudent.stats.quiz}%` }}></div>
                    </div>
                  </div>
                </div>

                <div className="breakdown-row">
                  <div className="breakdown-icon-box color-util">
                    <IonIcon icon={statsChart} />
                  </div>
                  <div className="breakdown-bar-container">
                    <div className="breakdown-bar-label">
                      <span>{t('leaderboard.utilIndex')}</span>
                      <span className="text-util">{selectedStudent.stats.utilization} (x15)</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill fill-util" style={{ width: `${selectedStudent.stats.utilization}%` }}></div>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '30px', textAlign: 'center', fontSize: '12px', color: '#999' }}>
                  {t('leaderboard.dailyNote')}
                </div>
              </>
            )}
          </div>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default Leaderboard;
