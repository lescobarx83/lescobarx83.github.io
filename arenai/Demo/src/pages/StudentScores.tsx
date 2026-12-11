import React, { useState, useEffect, useCallback } from 'react';
import {
  IonPage,
  IonContent,
  IonCard,
  IonCardContent,
  IonText,
  IonHeader,
  IonToolbar,
  IonIcon,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  useIonRouter,
  IonBackButton,
  IonButtons,
} from '@ionic/react';
import { trophyOutline, chevronForward } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import { localDb, subscribeDbHydration } from '../services/localDb';
import './StudentScores.css';

interface RosterRow {
  id: string;
  username: string;
  rawUsername?: string;
  score: number;
}

const StudentSectionPage: React.FC = () => {
  const { t } = useTranslation();
  const router = useIonRouter();

  const [selectedSection, setSelectedSection] = useState('1');
  const [selectedGrade, setSelectedGrade] = useState('7');
  const [selectedSubject, setSelectedSubject] = useState('Math');
  const [currentStudents, setCurrentStudents] = useState<RosterRow[]>([]);

  const loadRoster = useCallback(() => {
    const bridge = (window as any).__arenaiBridge;
    if (bridge?.getTeacherRoster) {
      const rows = bridge.getTeacherRoster(selectedGrade, selectedSection, selectedSubject);
      if (Array.isArray(rows) && rows.length > 0) {
        setCurrentStudents(rows);
        return;
      }
    }
    const db = localDb.getDb();
    const students = (db.users || []).filter((u) => u.role === 'student').slice(0, 8);
    setCurrentStudents(
      students.map((u) => ({
        id: String(u.id_user),
        username: u.last_name ? `${u.name} ${u.last_name}` : u.name || u.username,
        rawUsername: u.username,
        score: 80,
      }))
    );
  }, [selectedGrade, selectedSection, selectedSubject]);

  useEffect(() => {
    loadRoster();
    return subscribeDbHydration(loadRoster);
  }, [loadRoster]);

  const handleStudentClick = (student: RosterRow) => {
    const encodedUsername = encodeURIComponent(student.rawUsername || student.username);
    const encodedSubject = encodeURIComponent(selectedSubject);
    router.push(`/teacher-student-detail/${encodedUsername}/${encodedSubject}`);
  };

  const getScoreClass = (score: number) => {
    if (score >= 85) return 'score-high';
    if (score >= 70) return 'score-medium';
    return 'score-low';
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const averageScore =
    currentStudents.length > 0
      ? Math.round(
          currentStudents.reduce((sum, s) => sum + s.score, 0) / currentStudents.length
        )
      : 0;

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton
              defaultHref="/page/professor"
              className="back-button"
              text=""
              icon={chevronForward}
              style={{ transform: 'rotate(180deg)', color: 'var(--ion-color-primary)' }}
            />
          </IonButtons>
          <div className="header-brand">
            <span className="brand-text">{t('professor.studentScores.title')}</span>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="student-scores-content">
        <div className="dashboard-container">
          <div className="section-header">
            <div className="header-controls">
              <IonItem lines="none" className="filter-item">
                <IonLabel>{t('professor.studentScores.grade')}</IonLabel>
                <IonSelect
                  value={selectedGrade}
                  placeholder={t('professor.studentScores.selectGrade')}
                  onIonChange={(e) => setSelectedGrade(e.detail.value)}
                  interface="popover"
                >
                  {['7', '8', '9', '10', '11'].map((g) => (
                    <IonSelectOption key={g} value={g}>
                      {g}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </IonItem>

              <IonItem lines="none" className="filter-item">
                <IonLabel>{t('professor.studentScores.section')}</IonLabel>
                <IonSelect
                  value={selectedSection}
                  placeholder={t('professor.studentScores.selectSection')}
                  onIonChange={(e) => setSelectedSection(e.detail.value)}
                  interface="popover"
                >
                  <IonSelectOption value="1">1</IonSelectOption>
                  <IonSelectOption value="2">2</IonSelectOption>
                </IonSelect>
              </IonItem>

              <IonItem lines="none" className="filter-item">
                <IonLabel>{t('professor.studentScores.subject')}</IonLabel>
                <IonSelect
                  value={selectedSubject}
                  onIonChange={(e) => setSelectedSubject(e.detail.value)}
                  interface="popover"
                >
                  <IonSelectOption value="Math">
                    {t('professor.dashboard.subjects.Math')}
                  </IonSelectOption>
                  <IonSelectOption value="Science">
                    {t('professor.dashboard.subjects.Science')}
                  </IonSelectOption>
                  <IonSelectOption value="Social Studies">
                    {t('professor.dashboard.subjects.SocialStudies')}
                  </IonSelectOption>
                  <IonSelectOption value="Spanish">
                    {t('professor.dashboard.subjects.Spanish')}
                  </IonSelectOption>
                </IonSelect>
              </IonItem>
            </div>
          </div>

          <div className="average-score-bubble">
            <IonText>
              <h2>
                <IonIcon icon={trophyOutline} className="average-icon" />
                {t('professor.studentScores.averageScore')}: {averageScore}%
              </h2>
            </IonText>
          </div>

          <div className="student-score-grid">
            {currentStudents.map((student) => (
              <IonCard
                key={student.id}
                className="student-bubble-card"
                onClick={() => handleStudentClick(student)}
              >
                <IonCardContent>
                  <div className="student-info">
                    <div className="student-avatar">{getInitials(student.username)}</div>
                    <div className="student-name">{student.username}</div>
                  </div>
                  <div className={`student-score ${getScoreClass(student.score)}`}>
                    {student.score}%
                  </div>
                </IonCardContent>
              </IonCard>
            ))}
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default StudentSectionPage;
