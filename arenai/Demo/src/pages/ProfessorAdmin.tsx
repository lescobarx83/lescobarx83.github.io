import React, { useState, useEffect, useCallback } from 'react';
import {
  IonPage,
  IonContent,
  IonHeader,
  IonToolbar,
  IonMenuButton,
  IonIcon,
  IonButton,
  IonToast,
} from '@ionic/react';
import { menu, saveOutline, checkmarkCircle } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import ProfessorMenu from '../components/ProfessorMenu';
import { localDb, subscribeDbHydration } from '../services/localDb';
import './ProfessorAdmin.css';

interface StudentData {
  id: string;
  username: string;
  rawUsername?: string;
  score: number;
  attendance: 'present' | 'absent' | 'late';
}

const ProfessorAdmin: React.FC = () => {
  const { t } = useTranslation();
  const [selectedSection, setSelectedSection] = useState('1');
  const [selectedGrade, setSelectedGrade] = useState('7');
  const [selectedSubject, setSelectedSubject] = useState('Math');
  const [students, setStudents] = useState<StudentData[]>([]);
  const [showToast, setShowToast] = useState(false);

  const loadRoster = useCallback(() => {
    const bridge = (window as any).__arenaiBridge;
    if (bridge?.getTeacherRoster) {
      const rows = bridge.getTeacherRoster(selectedGrade, selectedSection, selectedSubject);
      if (Array.isArray(rows) && rows.length > 0) {
        setStudents(rows);
        return;
      }
    }
    const db = localDb.getDb();
    const list = (db.users || []).filter((u) => u.role === 'student').slice(0, 6);
    setStudents(
      list.map((u) => ({
        id: String(u.id_user),
        username: u.last_name ? `${u.name} ${u.last_name}` : u.name || u.username,
        rawUsername: u.username,
        score: 80,
        attendance: 'present',
      }))
    );
  }, [selectedGrade, selectedSection, selectedSubject]);

  useEffect(() => {
    loadRoster();
    return subscribeDbHydration(loadRoster);
  }, [loadRoster]);

  const handleAttendanceChange = (id: string, status: 'present' | 'absent' | 'late') => {
    setStudents((prev) =>
      prev.map((student) => (student.id === id ? { ...student, attendance: status } : student))
    );
  };

  const handleScoreChange = (id: string, newScore: string) => {
    const score = parseInt(newScore, 10);
    if (!isNaN(score) && score >= 0 && score <= 100) {
      setStudents((prev) =>
        prev.map((student) => (student.id === id ? { ...student, score } : student))
      );
    }
  };

  const handleSave = () => {
    const bridge = (window as any).__arenaiBridge;
    if (bridge?.saveTeacherRoster) {
      bridge.saveTeacherRoster(selectedGrade, selectedSection, selectedSubject, students);
    }
    setShowToast(true);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'high';
    if (score >= 70) return 'medium';
    return 'low';
  };

  const subjKey = selectedSubject === 'Social Studies' ? 'SocialStudies' : selectedSubject;
  const localizedSubj = t(`professor.dashboard.subjects.${subjKey}`, selectedSubject);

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
                <div className="teacher">{t('professor.dashboard.adminLabel')}</div>
              </div>
            </div>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent className="admin-content">
        <div className="admin-container">
          <div className="admin-header-section">
            <h1 className="admin-title">{t('professor.admin.title')}</h1>
            <p className="admin-subtitle">
              {t('professor.admin.subtitle', {
                subject: localizedSubj,
                grade: selectedGrade,
                section: selectedSection,
              })}
            </p>
          </div>

          <div className="admin-grid">
            {students.map((student) => (
              <div key={student.id} className="student-admin-card">
                <div className="admin-card-content">
                  <div className="student-admin-header">
                    <div className="admin-avatar">{getInitials(student.username)}</div>
                    <div className="admin-student-info">
                      <h3>{student.username}</h3>
                      <span className="admin-student-id">ID: {student.id.padStart(4, '0')}</span>
                    </div>
                  </div>

                  <div className="admin-controls">
                    <div className="control-group">
                      <span className="control-label">{t('professor.admin.attendance')}</span>
                      <div className="attendance-toggles">
                        <button
                          className={`attendance-btn present ${student.attendance === 'present' ? 'active' : ''}`}
                          onClick={() => handleAttendanceChange(student.id, 'present')}
                        >
                          {t('professor.admin.present')}
                        </button>
                        <button
                          className={`attendance-btn late ${student.attendance === 'late' ? 'active' : ''}`}
                          onClick={() => handleAttendanceChange(student.id, 'late')}
                        >
                          {t('professor.admin.late')}
                        </button>
                        <button
                          className={`attendance-btn absent ${student.attendance === 'absent' ? 'active' : ''}`}
                          onClick={() => handleAttendanceChange(student.id, 'absent')}
                        >
                          {t('professor.admin.absent')}
                        </button>
                      </div>
                    </div>

                    <div className="control-group">
                      <span className="control-label">{t('professor.admin.currentGrade')}</span>
                      <div className="grade-input-container">
                        <input
                          type="number"
                          className="grade-input"
                          value={student.score}
                          onChange={(e) => handleScoreChange(student.id, e.target.value)}
                          min="0"
                          max="100"
                        />
                        <span className={`grade-badge ${getScoreColor(student.score)}`}>
                          {student.score >= 85
                            ? t('professor.admin.excellent')
                            : student.score >= 70
                              ? t('professor.admin.good')
                              : t('professor.admin.needsWork')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="save-fab">
          <IonButton className="save-btn" onClick={handleSave}>
            <IonIcon slot="start" icon={saveOutline} />
            {t('professor.admin.saveChanges')}
          </IonButton>
        </div>

        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={t('professor.admin.savedToast')}
          duration={2000}
          position="bottom"
          color="success"
          icon={checkmarkCircle}
        />
      </IonContent>
    </IonPage>
  );
};

export default ProfessorAdmin;
