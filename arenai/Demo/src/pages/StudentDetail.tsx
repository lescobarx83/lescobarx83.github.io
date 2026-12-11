import React, { useState, useEffect, useCallback } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonContent,
  IonButtons,
  IonBackButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonGrid,
  IonRow,
  IonCol,
  IonIcon,
  IonModal,
  IonButton,
} from '@ionic/react';
import { useParams } from 'react-router-dom';
import {
  trophyOutline,
  gameControllerOutline,
  ribbonOutline,
  timeOutline,
  closeOutline,
  checkmarkCircleOutline,
  warningOutline,
  arrowBack,
} from 'ionicons/icons';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { localDb, subscribeDbHydration } from '../services/localDb';
import './StudentDetail.css';

interface StudentDetailParams {
  username: string;
  subject: string;
}

interface SubjectFeedback {
  subject: string;
  label: string;
  score: number;
  color: string;
  strengths: string[];
  improvements: string[];
}

const SUBJECT_COLORS: Record<string, string> = {
  Math: '#3b82f6',
  Science: '#10b981',
  'Social Studies': '#f59e0b',
  Spanish: '#ec4899',
};

const StudentDetail: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { username } = useParams<StudentDetailParams>();
  const decodedQuery = decodeURIComponent(username || '');
  const isEs = (i18n.language || 'en').startsWith('es');

  const [selectedSubject, setSelectedSubject] = useState<SubjectFeedback | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [studentDisplayName, setStudentDisplayName] = useState(decodedQuery);
  const [studentStats, setStudentStats] = useState({
    overallScore: 82,
    quizzesCompleted: 6,
    battlesWon: 8,
    totalBattles: 12,
    utilIndex: 82,
    classRank: 3,
  });
  const [subjectFeedback, setSubjectFeedback] = useState<SubjectFeedback[]>([]);
  const [barData, setBarData] = useState<Array<{ topic: string; score: number }>>([]);
  const [lineData, setLineData] = useState<Array<{ label: string; score: number }>>([]);

  const loadStudentAnalytics = useCallback(() => {
    const db = localDb.getDb();
    const users = (db.users || []).filter((u) => u.role === 'student');
    const qLower = decodedQuery.trim().toLowerCase();
    const matchedUser =
      users.find(
        (u) =>
          u.username.toLowerCase() === qLower ||
          u.name.toLowerCase() === qLower ||
          `${u.name} ${u.last_name || ''}`.trim().toLowerCase() === qLower
      ) || users[0];

    const uid = matchedUser?.id_user || 999;
    const displayName = matchedUser
      ? matchedUser.last_name
        ? `${matchedUser.name} ${matchedUser.last_name}`
        : matchedUser.name
      : decodedQuery;
    setStudentDisplayName(displayName);

    const prof = localDb.getStudentProfile(uid);
    const topicRows =
      (db.studentProgressMap && db.studentProgressMap[String(uid)]) || db.topicScores || [];

    const avgAll = topicRows.length
      ? Math.round(topicRows.reduce((s, r) => s + Number(r.score || 0), 0) / topicRows.length)
      : prof.utilizationIndex || 78;

    const lb = (window as any).__arenaiBridge?.getLeaderboard?.() || [];
    const rankIdx = lb.findIndex((e: any) => Number(e.id) === Number(uid));

    setStudentStats({
      overallScore: avgAll,
      quizzesCompleted: prof.quizzesCompleted ?? Math.max(2, topicRows.length),
      battlesWon: prof.battlesWon ?? 4,
      totalBattles: Math.max(prof.battlesWon ?? 4, prof.battlesPlayed ?? 6),
      utilIndex: prof.utilizationIndex ?? 75,
      classRank: rankIdx >= 0 ? rankIdx + 1 : 2,
    });

    const subjects: Array<'Math' | 'Science' | 'Social Studies' | 'Spanish'> = [
      'Math',
      'Science',
      'Social Studies',
      'Spanish',
    ];

    const feedbackList: SubjectFeedback[] = subjects.map((subj) => {
      const sRows = topicRows.filter(
        (r) => String(r.subject_name).toLowerCase() === subj.toLowerCase()
      );
      const score = sRows.length
        ? Math.round(sRows.reduce((a, b) => a + Number(b.score || 0), 0) / sRows.length)
        : Math.max(55, Math.min(96, avgAll - (subj === 'Science' ? 3 : subj === 'Spanish' ? -4 : 0)));

      const strongTopics = sRows.filter((r) => Number(r.score) >= 75).map((r) => r.topic_name);
      const weakTopics = sRows.filter((r) => Number(r.score) < 75).map((r) => r.topic_name);

      const subjKey = subj === 'Social Studies' ? 'SocialStudies' : subj;
      const label = t(`professor.dashboard.subjects.${subjKey}`, subj);

      return {
        subject: subj,
        label,
        score,
        color: SUBJECT_COLORS[subj],
        strengths: strongTopics.length
          ? strongTopics.map((tp) =>
              isEs
                ? `Buen dominio en ${tp} según telemetría de SQLite`
                : `Strong mastery in ${tp} from SQLite telemetry`
            )
          : [
              isEs
                ? `Participación constante en ${label}`
                : `Consistent engagement in ${label}`,
            ],
        improvements: weakTopics.length
          ? weakTopics.map((tp) =>
              isEs
                ? `Reforzar ${tp} con práctica socrática guiada`
                : `Reinforce ${tp} with guided Socratic practice`
            )
          : [
              isEs
                ? `Mantener ritmo en evaluaciones cronometradas de ${label}`
                : `Maintain speed in timed ${label} assessments`,
            ],
      };
    });
    setSubjectFeedback(feedbackList);

    const bars = topicRows.length
      ? topicRows.slice(0, 6).map((r) => ({ topic: r.topic_name, score: Number(r.score || 0) }))
      : feedbackList.map((f) => ({ topic: f.label, score: f.score }));
    setBarData(bars);

    setLineData([
      { label: isEs ? 'Sem 1' : 'Wk 1', score: Math.max(40, avgAll - 12) },
      { label: isEs ? 'Sem 2' : 'Wk 2', score: Math.max(45, avgAll - 7) },
      { label: isEs ? 'Sem 3' : 'Wk 3', score: Math.max(50, avgAll - 3) },
      { label: isEs ? 'Actual' : 'Now', score: avgAll },
    ]);
  }, [decodedQuery, isEs, t]);

  useEffect(() => {
    loadStudentAnalytics();
    return subscribeDbHydration(loadStudentAnalytics);
  }, [loadStudentAnalytics]);

  const pieData = subjectFeedback.map((item) => ({
    name: item.label,
    subjectId: item.subject,
    value: item.score,
    color: item.color,
  }));

  const handlePieClick = (data: any) => {
    const clicked = subjectFeedback.find(
      (s) => s.label === data.name || s.subject === data.subjectId
    );
    if (clicked) {
      setSelectedSubject(clicked);
      setShowModal(true);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="header-content">
            <IonButtons slot="start">
              <IonBackButton
                defaultHref="/student-section"
                text={t('professor.studentDetail.back')}
                style={{ color: 'white' }}
                icon={arrowBack}
              />
            </IonButtons>
            <div className="header-brand">
              <div className="brand-text">
                <div className="arenai">ArenAI</div>
                <div className="teacher">{t('professor.dashboard.teacherLabel')}</div>
              </div>
            </div>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent className="student-detail-content">
        <div className="student-detail-container">
          <div className="student-header-card-enhanced">
            <div className="student-rank-badge">
              <IonIcon icon={trophyOutline} className="rank-trophy" />
              <div className="rank-number">#{studentStats.classRank}</div>
              <div className="rank-label">{t('professor.studentDetail.classRank')}</div>
            </div>
            <div className="student-main-info">
              <div className="student-avatar-large">
                {studentDisplayName
                  .split(/\s+/)
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <h1 className="student-name-large">{studentDisplayName}</h1>
            </div>
            <div className="student-overall-score">
              <div className="score-circle">
                <div className="score-value">{studentStats.overallScore}</div>
                <div className="score-label">{t('professor.studentDetail.overall')}</div>
              </div>
            </div>
          </div>

          <IonGrid className="stats-grid">
            <IonRow>
              <IonCol size="6" size-md="3">
                <IonCard className="stat-card">
                  <IonCardContent>
                    <IonIcon icon={trophyOutline} className="stat-icon quiz-icon" />
                    <div className="stat-value">{studentStats.quizzesCompleted}</div>
                    <div className="stat-label">{t('professor.studentDetail.quizzesDone')}</div>
                  </IonCardContent>
                </IonCard>
              </IonCol>
              <IonCol size="6" size-md="3">
                <IonCard className="stat-card">
                  <IonCardContent>
                    <IonIcon icon={gameControllerOutline} className="stat-icon battle-icon" />
                    <div className="stat-value">
                      {studentStats.battlesWon}/{studentStats.totalBattles}
                    </div>
                    <div className="stat-label">{t('professor.studentDetail.battlesWon')}</div>
                  </IonCardContent>
                </IonCard>
              </IonCol>
              <IonCol size="6" size-md="3">
                <IonCard className="stat-card">
                  <IonCardContent>
                    <IonIcon icon={ribbonOutline} className="stat-icon rank-icon" />
                    <div className="stat-value">#{studentStats.classRank}</div>
                    <div className="stat-label">{t('professor.studentDetail.classRank')}</div>
                  </IonCardContent>
                </IonCard>
              </IonCol>
              <IonCol size="6" size-md="3">
                <IonCard className="stat-card">
                  <IonCardContent>
                    <IonIcon icon={timeOutline} className="stat-icon time-icon" />
                    <div className="stat-value">{studentStats.utilIndex}</div>
                    <div className="stat-label">{t('professor.studentDetail.studyTime')}</div>
                  </IonCardContent>
                </IonCard>
              </IonCol>
            </IonRow>
          </IonGrid>

          <IonGrid>
            <IonRow>
              <IonCol size="12">
                <IonCard className="chart-card">
                  <IonCardHeader>
                    <IonCardTitle>{t('professor.studentDetail.subjectPerformance')}</IonCardTitle>
                    <p className="chart-subtitle">{t('professor.studentDetail.clickFeedback')}</p>
                  </IonCardHeader>
                  <IonCardContent>
                    <ResponsiveContainer width="100%" height={320}>
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={(entry) => `${entry.name}`}
                          outerRadius={75}
                          fill="#8884d8"
                          dataKey="value"
                          onClick={(data) => data && handlePieClick(data)}
                          style={{ cursor: 'pointer' }}
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} style={{ cursor: 'pointer' }} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${value}%`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </IonCardContent>
                </IonCard>
              </IonCol>

              <IonCol size="12">
                <IonCard className="chart-card">
                  <IonCardHeader>
                    <IonCardTitle>{t('professor.studentDetail.weeklyScores')}</IonCardTitle>
                  </IonCardHeader>
                  <IonCardContent>
                    <ResponsiveContainer width="100%" height={320}>
                      <BarChart data={barData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="topic" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip formatter={(value) => `${value}%`} />
                        <Bar dataKey="score" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </IonCardContent>
                </IonCard>
              </IonCol>

              <IonCol size="12">
                <IonCard className="chart-card">
                  <IonCardHeader>
                    <IonCardTitle>{t('professor.studentDetail.progressTime')}</IonCardTitle>
                  </IonCardHeader>
                  <IonCardContent>
                    <ResponsiveContainer width="100%" height={260}>
                      <LineChart data={lineData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="label" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip formatter={(value) => `${value}%`} />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="#10b981"
                          strokeWidth={3}
                          dot={{ r: 5 }}
                          activeDot={{ r: 7 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </IonCardContent>
                </IonCard>
              </IonCol>
            </IonRow>
          </IonGrid>
        </div>

        <IonModal
          isOpen={showModal}
          onDidDismiss={() => setShowModal(false)}
          initialBreakpoint={0.75}
          breakpoints={[0, 0.5, 0.75, 0.95]}
        >
          <div
            style={{
              padding: '24px',
              background: selectedSubject?.color || '#667eea',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: '700' }}>
              {selectedSubject?.label} - {selectedSubject?.score}%
            </h2>
            <IonButton fill="clear" onClick={() => setShowModal(false)}>
              <IonIcon icon={closeOutline} slot="icon-only" style={{ color: 'white', fontSize: '28px' }} />
            </IonButton>
          </div>

          <div style={{ padding: '24px', background: 'white', minHeight: '60vh', overflowY: 'auto' }}>
            {selectedSubject && (
              <>
                <div
                  style={{
                    marginBottom: '24px',
                    background: '#f0fdf4',
                    padding: '20px',
                    borderRadius: '12px',
                    border: '2px solid #10b981',
                  }}
                >
                  <h3
                    style={{
                      color: '#10b981',
                      fontSize: '1.2rem',
                      marginBottom: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <IonIcon icon={checkmarkCircleOutline} style={{ fontSize: '1.6rem' }} />
                    {t('professor.studentDetail.strengths')}
                  </h3>
                  {selectedSubject.strengths.map((strength, index) => (
                    <div
                      key={index}
                      style={{
                        background: 'rgba(16, 185, 129, 0.1)',
                        padding: '12px',
                        marginBottom: '8px',
                        borderRadius: '8px',
                        borderLeft: '4px solid #10b981',
                      }}
                    >
                      <p style={{ margin: 0, color: '#065f46', fontSize: '0.95rem', lineHeight: '1.5' }}>
                        {strength}
                      </p>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    marginBottom: '24px',
                    background: '#fffbeb',
                    padding: '20px',
                    borderRadius: '12px',
                    border: '2px solid #f59e0b',
                  }}
                >
                  <h3
                    style={{
                      color: '#f59e0b',
                      fontSize: '1.2rem',
                      marginBottom: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <IonIcon icon={warningOutline} style={{ fontSize: '1.6rem' }} />
                    {t('professor.studentDetail.improvements')}
                  </h3>
                  {selectedSubject.improvements.map((improvement, index) => (
                    <div
                      key={index}
                      style={{
                        background: 'rgba(245, 158, 11, 0.1)',
                        padding: '12px',
                        marginBottom: '8px',
                        borderRadius: '8px',
                        borderLeft: '4px solid #f59e0b',
                      }}
                    >
                      <p style={{ margin: 0, color: '#92400e', fontSize: '0.95rem', lineHeight: '1.5' }}>
                        {improvement}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default StudentDetail;
