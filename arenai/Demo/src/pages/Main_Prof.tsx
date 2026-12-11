import React, { useState, useEffect, useCallback } from 'react';
import {
  IonContent,
  IonHeader,
  IonPage,
  IonToolbar,
  IonButton,
  IonIcon,
  IonMenuButton,
  useIonRouter,
} from '@ionic/react';
import {
  chevronBack,
  chevronForward,
  menu,
  trendingUp,
  alertCircle,
  bulb,
  homeOutline,
  peopleOutline,
  add,
  chatbubblesOutline,
  personOutline
} from 'ionicons/icons';
import './Main_Prof.css';
import ProfessorMenu from '../components/ProfessorMenu';
import { useTranslation } from 'react-i18next';
import { localDb, subscribeDbHydration } from '../services/localDb';

const getPerformanceClass = (percentage: number) => {
  if (percentage >= 80) return 'excellent';
  if (percentage >= 70) return 'good';
  if (percentage >= 60) return 'average';
  return 'poor';
};

const getRingChartColor = (percentage: number) => {
  if (percentage >= 80) return '#4CAF50';
  if (percentage >= 70) return '#90beab';
  if (percentage >= 60) return '#FFC107';
  return '#F44336';
};

const Main_Prof: React.FC = () => {
  const router = useIonRouter();
  const { t, i18n } = useTranslation();
  const [currentWeekIndex, setCurrentWeekIndex] = useState(0);
  const [overallPerformance, setOverallPerformance] = useState(82);
  const [selectedGrade, setSelectedGrade] = useState('7');
  const [selectedSection, setSelectedSection] = useState('1');
  const [selectedSubject, setSelectedSubject] = useState('Math');
  const [topics, setTopics] = useState<Array<{ name: string; percentage: number }>>([]);

  const isEs = (i18n.language || 'en').startsWith('es');

  const weeksData = [
    { number: 1, name: t('professor.dashboard.weeks.week1') },
    { number: 2, name: t('professor.dashboard.weeks.week2') },
    { number: 3, name: t('professor.dashboard.weeks.week3') },
    { number: 4, name: t('professor.dashboard.weeks.week4') },
    { number: 5, name: t('professor.dashboard.weeks.week5') },
    { number: 6, name: t('professor.dashboard.weeks.week6') },
    { number: 7, name: t('professor.dashboard.weeks.week7') },
    { number: 8, name: t('professor.dashboard.weeks.week8') },
    { number: 9, name: t('professor.dashboard.weeks.week9') },
    { number: 10, name: t('professor.dashboard.weeks.week10') },
    { number: 11, name: t('professor.dashboard.weeks.week11') },
    { number: 12, name: t('professor.dashboard.weeks.week12') },
  ];

  const computeCohortTopics = useCallback(() => {
    const db = localDb.getDb();
    const sections = db.sections || [];
    const targetSec = sections.find(
      (s) => String(s.grade) === String(selectedGrade) && String(s.name) === String(selectedSection)
    );
    const links = db.userSections || [];
    const enrolledIds = new Set<number>();
    if (targetSec) {
      links.forEach((l) => {
        if (Number(l.id_section) === Number(targetSec.id_section) && l.role_in_section === 'student') {
          enrolledIds.add(Number(l.id_user));
        }
      });
    }

    const subjNorm = selectedSubject === 'SocialStudies' ? 'Social Studies' : selectedSubject;
    const allTopics = (db.topics || []).filter(
      (tp) => tp.subject_name.toLowerCase() === subjNorm.toLowerCase()
    );

    const progressMap = db.studentProgressMap || {};
    const relevantScores: Array<{ topic_name: string; score: number }> = [];

    const userIdsToAggregate =
      enrolledIds.size > 0
        ? Array.from(enrolledIds)
        : (db.users || []).filter((u) => u.role === 'student').map((u) => u.id_user);

    userIdsToAggregate.forEach((uid) => {
      const list = progressMap[String(uid)] || [];
      list.forEach((row) => {
        if (String(row.subject_name).toLowerCase() === subjNorm.toLowerCase() && row.score !== null) {
          relevantScores.push({ topic_name: row.topic_name, score: Number(row.score) });
        }
      });
    });

    let computed: Array<{ name: string; percentage: number }> = [];

    if (allTopics.length > 0) {
      computed = allTopics.map((tp) => {
        const matched = relevantScores.filter(
          (r) => r.topic_name.toLowerCase() === tp.name_en.toLowerCase()
        );
        const avg = matched.length
          ? Math.round(matched.reduce((a, b) => a + b.score, 0) / matched.length)
          : 74;
        return {
          name: t(`professor.dashboard.topics.${tp.name_en}`, isEs ? tp.name_es : tp.name_en),
          percentage: avg,
        };
      });
    } else {
      // Fallback before SQLite finishes first-ever load
      const fallbackMap: Record<string, Array<{ key: string; pct: number }>> = {
        Math: [
          { key: 'Algebra', pct: 85 },
          { key: 'Geometry', pct: 65 },
          { key: 'Calculus', pct: 92 },
          { key: 'Statistics', pct: 74 },
        ],
        Science: [
          { key: 'Cell Biology', pct: 78 },
          { key: 'Chemical Bonding', pct: 71 },
          { key: 'Newtonian Mechanics', pct: 76 },
        ],
        'Social Studies': [
          { key: 'Costa Rican History', pct: 82 },
          { key: 'Civic Institutions', pct: 77 },
          { key: 'World Geography', pct: 73 },
        ],
        Spanish: [
          { key: 'Morphosyntax', pct: 81 },
          { key: 'Argumentative Essay', pct: 84 },
          { key: 'Reading Comprehension', pct: 88 },
        ],
      };
      const items = fallbackMap[subjNorm] || fallbackMap.Math;
      computed = items.map((i) => ({
        name: t(`professor.dashboard.topics.${i.key}`, i.key),
        percentage: i.pct,
      }));
    }

    setTopics(computed);
    if (computed.length > 0) {
      const sum = computed.reduce((acc, cur) => acc + cur.percentage, 0);
      setOverallPerformance(Math.round(sum / computed.length));
    } else {
      setOverallPerformance(0);
    }
  }, [selectedGrade, selectedSection, selectedSubject, isEs, t]);

  useEffect(() => {
    computeCohortTopics();
    return subscribeDbHydration(computeCohortTopics);
  }, [computeCohortTopics]);

  const currentWeek = weeksData[currentWeekIndex];
  const subjectKey = selectedSubject === 'Social Studies' ? 'SocialStudies' : selectedSubject;
  const currentEnforceText = t(`professor.dashboard.insights.enforce.${subjectKey}`);
  const currentClassRecommendation = t(`professor.dashboard.insights.recommendation.${subjectKey}`);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <div className="header-content">
            <IonMenuButton slot="start" className="menu-button enlarged-menu">
              <IonIcon icon={menu} />
            </IonMenuButton>

            <div className="header-center">
              <ProfessorMenu
                selectedGrade={selectedGrade}
                selectedSection={selectedSection}
                selectedSubject={selectedSubject}
                onGradeChange={setSelectedGrade}
                onSectionChange={setSelectedSection}
                onSubjectChange={setSelectedSubject}
              />
            </div>

            <div className="header-brand">
              <div className="brand-text">
                <div className="arenai">ArenAI</div>
                <div className="teacher">{t('professor.dashboard.teacherLabel')}</div>
              </div>
            </div>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen class="main-prof-content">
        <div className="dashboard-container">
          <div className="prof-card performance-overview-card">
            <div className="performance-info">
              <span className="subject-badge">
                {t(`professor.dashboard.subjects.${subjectKey}`, selectedSubject)} • {selectedGrade}-{selectedSection}
              </span>
              <h1 className="performance-headline">
                {overallPerformance}% {t('professor.dashboard.performance')}
              </h1>
              <p className="performance-subtext">
                {t('professor.dashboard.average')} <strong>+3%</strong> {t('professor.dashboard.compared')}.
              </p>

              <div className="week-nav-minimal">
                <IonButton
                  fill="clear"
                  size="small"
                  className="week-nav-btn"
                  onClick={() => currentWeekIndex > 0 && setCurrentWeekIndex(currentWeekIndex - 1)}
                  disabled={currentWeekIndex === 0}
                >
                  <IonIcon icon={chevronBack} />
                </IonButton>
                <div className="week-nav-text">{currentWeek.name}</div>
                <IonButton
                  fill="clear"
                  size="small"
                  className="week-nav-btn"
                  onClick={() =>
                    currentWeekIndex < weeksData.length - 1 &&
                    setCurrentWeekIndex(currentWeekIndex + 1)
                  }
                  disabled={currentWeekIndex === weeksData.length - 1}
                >
                  <IonIcon icon={chevronForward} />
                </IonButton>
              </div>
            </div>

            <div className="circle-wrapper">
              <div
                className="performance-ring-chart"
                style={
                  {
                    '--percentage': `${overallPerformance}%`,
                    '--ring-color': getRingChartColor(overallPerformance),
                  } as React.CSSProperties
                }
              >
                <div className="ring-center">
                  <h2 className="performance-percentage">{overallPerformance}%</h2>
                </div>
              </div>
            </div>
          </div>

          <div className="topics-section">
            <div className="prof-card-header" style={{ border: 'none', paddingLeft: 0 }}>
              <h3 className="prof-card-title">
                <IonIcon icon={trendingUp} color="primary" /> {t('professor.dashboard.classTopics')}
              </h3>
            </div>

            <div className="topics-scroll-container">
              {topics.map((topic, index) => (
                <div key={index} className="topic-mini-card">
                  <div className="topic-mini-header">{topic.name}</div>
                  <div className={`topic-mini-stat ${getPerformanceClass(topic.percentage)}`}>
                    {topic.percentage}%
                  </div>
                  <div className="mini-progress">
                    <div
                      className="mini-progress-bar"
                      style={{
                        width: `${topic.percentage}%`,
                        backgroundColor: getRingChartColor(topic.percentage),
                      }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="insights-grid">
            <div className="prof-card">
              <div className="prof-card-header">
                <h3 className="prof-card-title">
                  <IonIcon icon={bulb} /> {t('professor.dashboard.excellentProgress')}
                </h3>
              </div>
              <div className="prof-card-content">
                <div className="insight-content">
                  <div className="insight-text-box">
                    <p>{currentClassRecommendation}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="prof-card">
              <div className="prof-card-header">
                <h3 className="prof-card-title">
                  <IonIcon icon={alertCircle} /> {t('professor.dashboard.needsAttention')}
                </h3>
              </div>
              <div className="prof-card-content">
                <div className="insight-content">
                  <div className="insight-text-box">
                    <p>{currentEnforceText}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </IonContent>

      <div className="prof-bottom-nav">
        <div className="prof-nav-btn active">
          <IonIcon icon={homeOutline} />
          <span className="nav-label">{t('sidebar.mainMenu')}</span>
        </div>
        <div className="prof-nav-btn" onClick={() => router.push('/student-section')}>
          <IonIcon icon={peopleOutline} />
          <span className="nav-label">{t('professor.sidebar.students')}</span>
        </div>

        <div className="prof-nav-fab-container">
          <div className="prof-nav-fab" onClick={() => router.push('/create-task')}>
            <IonIcon icon={add} />
          </div>
        </div>

        <div className="prof-nav-btn" onClick={() => router.push('/professor-chat')}>
          <IonIcon icon={chatbubblesOutline} />
          <span className="nav-label">{t('sidebar.chat')}</span>
        </div>
        <div className="prof-nav-btn" onClick={() => router.push('/professor-profile')}>
          <IonIcon icon={personOutline} />
          <span className="nav-label">{t('sidebar.account')}</span>
        </div>
      </div>
    </IonPage>
  );
};

export default Main_Prof;
