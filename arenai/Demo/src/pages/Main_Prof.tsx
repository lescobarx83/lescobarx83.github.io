import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  personOutline,
  calendarOutline,
  closeOutline,
  playCircleOutline,
  sparklesOutline,
  radioOutline,
  globeOutline,
  gridOutline,
} from 'ionicons/icons';
import './Main_Prof.css';
import ProfessorMenu from '../components/ProfessorMenu';
import ProfessorTopicBubble, { ProfessorTopicItem } from '../components/ProfessorTopicBubble';
import TopicGlobeView from '../components/TopicGlobeView';
import { CalendarSelector } from '../components/CalendarSelector';
import DailyScheduleView, { DailySession } from '../components/DailyScheduleView';
import { useAnimatedScore } from '../hooks/useAnimatedScore';
import { useTranslation } from 'react-i18next';
import { localDb, subscribeDbHydration, StoredLiveSession } from '../services/localDb';
import { computeSectionDiagnostics, SectionDiagnostics } from '../services/professorAnalytics';

const getRingChartColor = (percentage: number) => {
  if (percentage >= 80) return '#4CAF50';
  if (percentage >= 70) return '#90beab';
  if (percentage >= 60) return '#FFC107';
  return '#F44336';
};

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseSlotTime(slot: string, fallback: string): string {
  const m = slot?.match(/(\d{1,2}:\d{2})/);
  return m ? m[1] : fallback;
}

const Main_Prof: React.FC = () => {
  const router = useIonRouter();
  const { t, i18n } = useTranslation();
  const [currentWeekIndex, setCurrentWeekIndex] = useState(11);
  const [overallPerformance, setOverallPerformance] = useState(82);
  const animatedOverall = useAnimatedScore(overallPerformance, 750);
  const [selectedGrade, setSelectedGrade] = useState('7');
  const [selectedSection, setSelectedSection] = useState('1');
  const [selectedSubject, setSelectedSubject] = useState('Math');
  const [topics, setTopics] = useState<ProfessorTopicItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [focusedSession, setFocusedSession] = useState<DailySession | null>(null);
  const [activeLiveSession, setActiveLiveSession] = useState<StoredLiveSession | null>(null);
  const [diagnostics, setDiagnostics] = useState<SectionDiagnostics | null>(null);
  const [dailySessions, setDailySessions] = useState<DailySession[]>([]);
  const [topicDisplayMode, setTopicDisplayMode] = useState<'2d' | '3d'>('2d');
  const [dbTick, setDbTick] = useState(0);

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

    // Latest week (index 11) matches exact SQLite scores; earlier weeks show progression curve
    const weekOffset = -(11 - currentWeekIndex);
    const applyCurve = (base: number, idx: number) => {
      if (currentWeekIndex === 11) return base;
      const jitter = ((idx + currentWeekIndex) % 3) - 1;
      return Math.max(25, Math.min(100, Math.round(base + weekOffset * 1.4 + jitter * 2)));
    };

    let computed: ProfessorTopicItem[] = [];

    if (allTopics.length > 0) {
      computed = allTopics.map((tp, idx) => {
        const matched = relevantScores.filter(
          (r) => r.topic_name.toLowerCase() === tp.name_en.toLowerCase()
        );
        const avg = matched.length
          ? Math.round(matched.reduce((a, b) => a + b.score, 0) / matched.length)
          : 74;
        return {
          id_topic: tp.id_topic,
          name: t(`professor.dashboard.topics.${tp.name_en}`, isEs ? tp.name_es : tp.name_en),
          percentage: applyCurve(avg, idx),
        };
      });
    } else {
      const fallbackMap: Record<string, Array<{ id_topic: number; key: string; pct: number }>> = {
        Math: [
          { id_topic: 1, key: 'Algebra', pct: 85 },
          { id_topic: 2, key: 'Geometry', pct: 65 },
          { id_topic: 3, key: 'Calculus', pct: 92 },
          { id_topic: 4, key: 'Statistics', pct: 74 },
        ],
        Science: [
          { id_topic: 7, key: 'Cell Biology', pct: 78 },
          { id_topic: 8, key: 'Chemical Bonding', pct: 71 },
          { id_topic: 9, key: 'Newtonian Mechanics', pct: 76 },
        ],
        'Social Studies': [
          { id_topic: 12, key: 'Costa Rican History', pct: 82 },
          { id_topic: 13, key: 'Civic Institutions', pct: 77 },
          { id_topic: 14, key: 'World Geography', pct: 73 },
        ],
        Spanish: [
          { id_topic: 16, key: 'Morphosyntax', pct: 81 },
          { id_topic: 17, key: 'Argumentative Essay', pct: 84 },
          { id_topic: 19, key: 'Reading Comprehension', pct: 88 },
        ],
      };
      const items = fallbackMap[subjNorm] || fallbackMap.Math;
      computed = items.map((i, idx) => ({
        id_topic: i.id_topic,
        name: t(`professor.dashboard.topics.${i.key}`, i.key),
        percentage: applyCurve(i.pct, idx),
      }));
    }

    setTopics(computed);
    if (focusedSession && typeof focusedSession.score_average === 'number') {
      setOverallPerformance(Math.round(focusedSession.score_average));
    } else if (computed.length > 0) {
      const sum = computed.reduce((acc, cur) => acc + cur.percentage, 0);
      setOverallPerformance(Math.round(sum / computed.length));
    } else {
      setOverallPerformance(0);
    }

    // Live diagnostics powered by SQLite cohort scores + relations + attendance
    const diag = computeSectionDiagnostics(
      db,
      selectedGrade,
      selectedSection,
      subjNorm,
      i18n.language || 'en'
    );
    setDiagnostics(diag);

    // Live session banner
    const live = db.activeClassSession;
    setActiveLiveSession(live && live.status === 'running' ? live : null);

    // Daily schedule sessions mapped from db.classSessions + optional active live session
    const matchingClasses = (db.classSessions || []).filter((cs) =>
      targetSec ? Number(cs.id_section) === Number(targetSec.id_section) : true
    );
    const mappedSessions: DailySession[] = matchingClasses.slice(0, 6).map((cs, idx) => ({
      id_class: cs.id_class,
      name_session: isEs ? cs.title_es : cs.title_en,
      start_time: cs.start_time || parseSlotTime(cs.schedule_slot, `${String(8 + idx * 2).padStart(2, '0')}:00`),
      end_time: cs.end_time || `${String(9 + idx * 2).padStart(2, '0')}:20`,
      status: cs.status || 'finished',
      attendance_pct: cs.attendance_pct,
      score_average: typeof cs.score_average === 'number' ? cs.score_average : diag.averageScore,
    }));
    const todayKey = toLocalDateKey(new Date());
    if (live && live.status === 'running' && toLocalDateKey(selectedDate) === todayKey) {
      const liveStart = live.started_at ? live.started_at.slice(11, 16) : '09:30';
      mappedSessions.unshift({
        id_class: live.id,
        name_session: live.name,
        start_time: liveStart,
        end_time: null,
        status: 'running',
        attendance_pct: 94,
        score_average: diag.averageScore,
      });
    }
    setDailySessions(mappedSessions);
  }, [selectedGrade, selectedSection, selectedSubject, currentWeekIndex, isEs, t, i18n.language, selectedDate, focusedSession]);

  useEffect(() => {
    computeCohortTopics();
    return subscribeDbHydration(() => {
      setDbTick((x) => x + 1);
      computeCohortTopics();
    });
  }, [computeCohortTopics]);

  const sessionMarkers = useMemo(() => {
    const markers: Record<string, number> = {};
    const db = localDb.getDb();
    const count = Math.max(1, Math.min(3, (db.classSessions || []).length || 1));
    const base = new Date();
    for (let offset = -3; offset <= 3; offset += 2) {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      markers[toLocalDateKey(d)] = offset === 0 && db.activeClassSession?.status === 'running' ? count + 1 : 1;
    }
    return markers;
  }, [dbTick, activeLiveSession]);

  const currentWeek = weeksData[currentWeekIndex];
  const subjectKey = selectedSubject === 'Social Studies' ? 'SocialStudies' : selectedSubject;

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
                onGradeChange={(g) => {
                  setFocusedSession(null);
                  setSelectedGrade(g);
                }}
                onSectionChange={(s) => {
                  setFocusedSession(null);
                  setSelectedSection(s);
                }}
                onSubjectChange={(subj) => {
                  setFocusedSession(null);
                  setSelectedSubject(subj);
                }}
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
          {activeLiveSession && (
            <button
              type="button"
              className="live-session-banner"
              onClick={() => router.push('/start-class-session', 'forward', 'push')}
            >
              <span className="live-session-pill">
                <IonIcon icon={radioOutline} /> {t('professor.dashboard.liveSession')}
              </span>
              <span className="live-session-name">
                {activeLiveSession.name} · {activeLiveSession.grade}-{activeLiveSession.section}
              </span>
              <IonIcon icon={chevronForward} className="live-session-arrow" />
            </button>
          )}

          {focusedSession && (
            <div className="session-focus-bar">
              <span>
                {t('professor.dashboard.selectSession')}: <strong>{focusedSession.name_session}</strong>
              </span>
              <button
                type="button"
                className="exit-review-pill"
                onClick={() => setFocusedSession(null)}
              >
                <IonIcon icon={closeOutline} /> {t('professor.dashboard.exitReview')}
              </button>
            </div>
          )}

          <div className="prof-card performance-overview-card">
            <div className="performance-info">
              <span className="subject-badge">
                {t(`professor.dashboard.subjects.${subjectKey}`, selectedSubject)} • {selectedGrade}-{selectedSection}
              </span>
              <h1 className="performance-headline">
                {Math.round(animatedOverall ?? 0)}% {t('professor.dashboard.performance')}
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
                    '--percentage': `${Math.round(animatedOverall ?? 0)}%`,
                    '--ring-color': getRingChartColor(Math.round(animatedOverall ?? 0)),
                  } as React.CSSProperties
                }
              >
                <div className="ring-center">
                  <h2 className="performance-percentage">{Math.round(animatedOverall ?? 0)}%</h2>
                </div>
              </div>
            </div>
          </div>

          <div className="prof-schedule-row">
            <CalendarSelector
              title={t('professor.dashboard.classSchedule')}
              activeWeekdays={[1, 3, 5]}
              sessionMarkers={sessionMarkers}
              selectedDateValue={selectedDate}
              onDateSelect={(date) => {
                setSelectedDate(date);
                setShowScheduleModal(true);
              }}
            />
            <div className="prof-quick-actions-row">
              <button
                type="button"
                className="prof-action-btn"
                onClick={() => setShowScheduleModal(true)}
              >
                <IonIcon icon={calendarOutline} /> {t('professor.dashboard.viewSchedule')}
              </button>
              <button
                type="button"
                className="prof-action-btn primary"
                onClick={() => router.push('/start-class-session', 'forward', 'push')}
              >
                <IonIcon icon={playCircleOutline} /> {t('professor.dashboard.launchLiveClass')}
              </button>
              <button
                type="button"
                className="prof-action-btn secondary"
                onClick={() => router.push('/page/ai-quiz-generator', 'forward', 'push')}
              >
                <IonIcon icon={sparklesOutline} /> {t('professor.dashboard.generateAiQuiz')}
              </button>
            </div>
          </div>

          <div className="topics-section">
            <div className="prof-card-header" style={{ border: 'none', paddingLeft: 0, flexWrap: 'wrap', gap: '10px' }}>
              <h3 className="prof-card-title">
                <IonIcon icon={trendingUp} color="primary" /> {t('professor.dashboard.classTopics')}
              </h3>
              <div className="view-mode-toggle" role="group" aria-label={t('topicGlobe.toggle3D')}>
                <button
                  type="button"
                  className={`view-mode-btn ${topicDisplayMode === '2d' ? 'active' : ''}`}
                  onClick={() => setTopicDisplayMode('2d')}
                  aria-pressed={topicDisplayMode === '2d'}
                >
                  <IonIcon icon={gridOutline} /> {t('topicGlobe.toggle2D')}
                </button>
                <button
                  type="button"
                  className={`view-mode-btn ${topicDisplayMode === '3d' ? 'active' : ''}`}
                  onClick={() => setTopicDisplayMode('3d')}
                  aria-pressed={topicDisplayMode === '3d'}
                >
                  <IonIcon icon={globeOutline} /> {t('topicGlobe.toggle3D')}
                </button>
              </div>
            </div>

            {topicDisplayMode === '3d' ? (
              <TopicGlobeView
                mode="professor"
                selectedSubject={selectedSubject}
                grade={selectedGrade}
                section={selectedSection}
                onTopicClick={(topicId) =>
                  router.push(
                    `/page/class-topic/${topicId}?grade=${selectedGrade}&section=${selectedSection}`,
                    'forward',
                    'push'
                  )
                }
              />
            ) : (
            <div className="topics-scroll-container">
              {topics.map((topic, index) => (
                <ProfessorTopicBubble
                  key={topic.id_topic || index}
                  topic={topic}
                  onTopicClick={(tp) => {
                    if (tp.id_topic) {
                      router.push(
                        `/page/class-topic/${tp.id_topic}?grade=${selectedGrade}&section=${selectedSection}`,
                        'forward',
                        'push'
                      );
                    }
                  }}
                />
              ))}
            </div>
            )}
          </div>

          {diagnostics && (
            <div className="ms-topic-summary-container prof-card">
              <div className="prof-card-header">
                <h3 className="prof-card-title">
                  <IonIcon icon={sparklesOutline} /> {t('professor.dashboard.aiDiagnosticsTitle')}
                </h3>
                <span className="ms-students-pill">
                  {diagnostics.studentCount} {t('professor.dashboard.studentsAnalyzed')}
                </span>
              </div>
              <div className="prof-card-content">
                <p className="ms-summary-lead">{diagnostics.summary}</p>
                <div className="insights-grid">
                  <div className="ms-summary-column">
                    <h4 className="ms-summary-heading">
                      <IonIcon icon={alertCircle} /> {t('professor.dashboard.keyIssues')}
                    </h4>
                    <div className="ms-summary-tags">
                      {diagnostics.keyIssues.map((issue, idx) => (
                        <span key={idx} className="ms-summary-tag issue">
                          {issue}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="ms-summary-column">
                    <h4 className="ms-summary-heading">
                      <IonIcon icon={bulb} /> {t('professor.dashboard.recommendedActions')}
                    </h4>
                    <div className="ms-summary-tags">
                      {diagnostics.recommendations.map((rec, idx) => (
                        <span key={idx} className="ms-summary-tag action">
                          {rec}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="ms-summary-cta-row">
                  <button
                    type="button"
                    className="prof-action-btn secondary"
                    onClick={() => router.push('/page/ai-quiz-generator', 'forward', 'push')}
                  >
                    <IonIcon icon={sparklesOutline} /> {t('professor.dashboard.generateAiQuiz')}
                  </button>
                  <button
                    type="button"
                    className="prof-action-btn primary"
                    onClick={() => router.push('/start-class-session', 'forward', 'push')}
                  >
                    <IonIcon icon={playCircleOutline} /> {t('professor.dashboard.launchLiveClass')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {showScheduleModal && (
          <div
            className="ms-timeline-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={t('professor.dashboard.classSchedule')}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowScheduleModal(false);
            }}
          >
            <div className="ms-timeline-popup">
              <div className="ms-timeline-popup-header">
                <h3>{t('professor.dashboard.classSchedule')}</h3>
                <button
                  type="button"
                  className="ms-timeline-close-btn"
                  onClick={() => setShowScheduleModal(false)}
                  aria-label={t('common.close', 'Close')}
                >
                  <IonIcon icon={closeOutline} />
                </button>
              </div>
              <DailyScheduleView
                date={selectedDate}
                sessions={dailySessions}
                selectedSessionId={focusedSession?.id_class}
                onSessionSelect={(sess) => {
                  setFocusedSession(sess);
                  setShowScheduleModal(false);
                }}
              />
            </div>
          </div>
        )}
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
