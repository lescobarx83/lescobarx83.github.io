import React, { useState, useEffect, useCallback } from 'react';
import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonBackButton,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonButton,
  IonSegment,
  IonSegmentButton,
  IonIcon,
  IonRange,
  IonChip,
  IonGrid,
  IonRow,
  IonCol,
  useIonToast,
} from '@ionic/react';
import {
  schoolOutline,
  documentTextOutline,
  clipboardOutline,
  addCircleOutline,
  createOutline,
  chevronDownOutline,
  chevronUpOutline,
  bookOutline,
} from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import { localDb, subscribeDbHydration, StoredAssignment } from '../services/localDb';
import './CreateTask.css';

const TOPICS_BY_SUBJECT: { [key: string]: string[] } = {
  Math: ['Algebra', 'Geometry', 'Calculus', 'Statistics', 'Trigonometry', 'Linear Systems'],
  Science: ['Cell Biology', 'Chemical Bonding', 'Newtonian Mechanics', 'Thermodynamics', 'Genetics'],
  'Social Studies': ['Costa Rican History', 'Civic Institutions', 'World Geography', 'Macroeconomics'],
  Spanish: ['Morphosyntax', 'Argumentative Essay', 'Latin American Literature', 'Reading Comprehension', 'Rhetoric'],
};

const CreateTask: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [recipientType, setRecipientType] = useState<'class' | 'student'>('class');
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [taskType, setTaskType] = useState<'quiz' | 'requirement'>('quiz');
  const [present] = useIonToast();

  const [subject, setSubject] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [isTopicsExpanded, setIsTopicsExpanded] = useState(false);
  const [questionCount, setQuestionCount] = useState(5);
  const [customPrompt, setCustomPrompt] = useState('');
  const [note, setNote] = useState('');

  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [students, setStudents] = useState<Array<{ id: string; name: string }>>([]);
  const [recentAssignments, setRecentAssignments] = useState<StoredAssignment[]>([]);

  const isEs = (i18n.language || 'en').startsWith('es');

  const hydrateData = useCallback(() => {
    const db = localDb.getDb();
    const secs = (db.sections || []).map((s) => ({
      id: String(s.id_section),
      name: `${isEs ? 'Grado' : 'Grade'} ${s.grade} - ${isEs ? 'Sección' : 'Section'} ${s.name}${s.join_code ? ` (${s.join_code})` : ''}`,
    }));
    setClasses(secs);

    const stus = (db.users || [])
      .filter((u) => u.role === 'student')
      .map((u) => ({
        id: String(u.id_user),
        name: u.last_name ? `${u.name} ${u.last_name}` : u.name || u.username,
      }));
    setStudents(stus);
    setRecentAssignments((db.assignments || []).slice(0, 5));
  }, [isEs]);

  useEffect(() => {
    hydrateData();
    return subscribeDbHydration(hydrateData);
  }, [hydrateData]);

  const subjects = Object.keys(TOPICS_BY_SUBJECT);

  const handleCreateTask = () => {
    if (selectedRecipients.length === 0) {
      present({
        message: t('professor.createTask.alerts.selectRecipient'),
        duration: 2000,
        color: 'danger',
      });
      return;
    }

    if (taskType === 'quiz' && (!subject || selectedTopics.length === 0)) {
      present({
        message: t('professor.createTask.alerts.fillSubjectTopic'),
        duration: 2000,
        color: 'danger',
      });
      return;
    }

    if (taskType === 'requirement' && !note.trim()) {
      present({
        message: t('professor.createTask.alerts.addNote'),
        duration: 2000,
        color: 'danger',
      });
      return;
    }

    const payload = {
      recipientType,
      selectedRecipients,
      taskType,
      quizData: taskType === 'quiz' ? { subject, selectedTopics, questionCount, customPrompt } : null,
      requirementData: taskType === 'requirement' ? { note } : null,
    };

    const bridge = (window as any).__arenaiBridge;
    if (bridge?.saveCreatedTask) {
      bridge.saveCreatedTask(payload);
    }

    hydrateData();
    setSelectedRecipients([]);
    setNote('');
    setCustomPrompt('');

    present({
      message: t('professor.createTask.alerts.success'),
      duration: 2000,
      color: 'success',
    });
  };

  const toggleTopic = (topicKey: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topicKey) ? prev.filter((tp) => tp !== topicKey) : [...prev, topicKey]
    );
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/page/professor" />
          </IonButtons>
          <IonTitle>{t('professor.createTask.title')}</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="create-task-content">
        <div className="create-task-container">
          <section className="form-section">
            <h2 className="section-title">
              <IonIcon icon={schoolOutline} /> {t('professor.createTask.assignTo')}
            </h2>

            <div className="recipient-toggle">
              <IonSegment
                value={recipientType}
                onIonChange={(e) => {
                  setRecipientType(e.detail.value as any);
                  setSelectedRecipients([]);
                }}
              >
                <IonSegmentButton value="class">
                  <IonLabel>{t('professor.createTask.classes')}</IonLabel>
                </IonSegmentButton>
                <IonSegmentButton value="student">
                  <IonLabel>{t('professor.createTask.students')}</IonLabel>
                </IonSegmentButton>
              </IonSegment>
            </div>

            <IonItem className="custom-select-item" lines="none">
              <IonLabel position="stacked">
                {recipientType === 'class'
                  ? t('professor.createTask.selectClasses')
                  : t('professor.createTask.selectStudents')}
              </IonLabel>
              <IonSelect
                multiple={true}
                value={selectedRecipients}
                onIonChange={(e) => setSelectedRecipients(e.detail.value)}
                placeholder={
                  recipientType === 'class'
                    ? t('professor.createTask.chooseClasses')
                    : t('professor.createTask.chooseStudents')
                }
              >
                {recipientType === 'class'
                  ? classes.map((c) => (
                      <IonSelectOption key={c.id} value={c.id}>
                        {c.name}
                      </IonSelectOption>
                    ))
                  : students.map((s) => (
                      <IonSelectOption key={s.id} value={s.id}>
                        {s.name}
                      </IonSelectOption>
                    ))}
              </IonSelect>
            </IonItem>

            <div className="selected-chips">
              {selectedRecipients.map((id) => {
                const item =
                  recipientType === 'class'
                    ? classes.find((c) => c.id === id)
                    : students.find((s) => s.id === id);
                return item ? <IonChip key={id}>{item.name}</IonChip> : null;
              })}
            </div>
          </section>

          <section className="form-section">
            <h2 className="section-title">
              <IonIcon icon={createOutline} /> {t('professor.createTask.taskType')}
            </h2>

            <div className="task-type-cards">
              <div
                className={`type-card ${taskType === 'quiz' ? 'selected' : ''}`}
                onClick={() => setTaskType('quiz')}
              >
                <div className="card-icon">
                  <IonIcon icon={clipboardOutline} />
                </div>
                <h3>{t('professor.createTask.quiz')}</h3>
                <p>{t('professor.createTask.quizDesc')}</p>
              </div>

              <div
                className={`type-card ${taskType === 'requirement' ? 'selected' : ''}`}
                onClick={() => setTaskType('requirement')}
              >
                <div className="card-icon">
                  <IonIcon icon={documentTextOutline} />
                </div>
                <h3>{t('professor.createTask.requirement')}</h3>
                <p>{t('professor.createTask.requirementDesc')}</p>
              </div>
            </div>
          </section>

          <section className="form-section input-area">
            {taskType === 'quiz' ? (
              <div className="quiz-form fade-in">
                <h3 className="subsection-title">{t('professor.createTask.quizDetails')}</h3>

                <IonGrid className="no-padding-start">
                  <IonRow>
                    <IonCol size="12">
                      <IonItem className="custom-input-item" lines="none">
                        <IonLabel position="stacked">{t('professor.createTask.subject')}</IonLabel>
                        <IonSelect
                          value={subject}
                          onIonChange={(e) => {
                            setSubject(e.detail.value);
                            setSelectedTopics([]);
                            setIsTopicsExpanded(true);
                          }}
                          placeholder={t('professor.createTask.subject')}
                        >
                          {subjects.map((s) => {
                            const key = s === 'Social Studies' ? 'SocialStudies' : s;
                            return (
                              <IonSelectOption key={s} value={s}>
                                {t(`professor.dashboard.subjects.${key}`, s)}
                              </IonSelectOption>
                            );
                          })}
                        </IonSelect>
                      </IonItem>
                    </IonCol>

                    {subject && TOPICS_BY_SUBJECT[subject] && (
                      <IonCol size="12">
                        <div className="topics-expandable-container">
                          <div
                            className="topics-header"
                            onClick={() => setIsTopicsExpanded(!isTopicsExpanded)}
                          >
                            <div className="topics-label">
                              <IonIcon icon={bookOutline} className="topic-icon" />
                              <span>
                                {t('professor.createTask.selectTopics')} ({selectedTopics.length})
                              </span>
                            </div>
                            <IonIcon icon={isTopicsExpanded ? chevronUpOutline : chevronDownOutline} />
                          </div>

                          {isTopicsExpanded && (
                            <div className="topics-list fade-in-fast">
                              {TOPICS_BY_SUBJECT[subject].map((topicKey) => (
                                <div
                                  key={topicKey}
                                  className={`topic-checkbox-item ${
                                    selectedTopics.includes(topicKey) ? 'selected' : ''
                                  }`}
                                  onClick={() => toggleTopic(topicKey)}
                                >
                                  <div
                                    className={`checkbox-circle ${
                                      selectedTopics.includes(topicKey) ? 'checked' : ''
                                    }`}
                                  >
                                    {selectedTopics.includes(topicKey) && (
                                      <div className="inner-dot"></div>
                                    )}
                                  </div>
                                  <span className="topic-name">
                                    {t(`professor.dashboard.topics.${topicKey}`, topicKey)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </IonCol>
                    )}
                  </IonRow>
                </IonGrid>

                <div className="range-container">
                  <IonLabel>
                    {t('professor.createTask.questionCount')}: {questionCount}
                  </IonLabel>
                  <IonRange
                    min={1}
                    max={20}
                    pin={true}
                    value={questionCount}
                    onIonChange={(e) => setQuestionCount(e.detail.value as number)}
                    color="secondary"
                  >
                    <IonLabel slot="start">1</IonLabel>
                    <IonLabel slot="end">20</IonLabel>
                  </IonRange>
                </div>

                <IonItem className="custom-input-item" lines="none">
                  <IonLabel position="stacked">{t('professor.createTask.customPrompt')}</IonLabel>
                  <IonTextarea
                    rows={3}
                    value={customPrompt}
                    onIonInput={(e) => setCustomPrompt(String(e.detail.value || ''))}
                    placeholder={t('professor.createTask.customPromptPlaceholder')}
                  />
                </IonItem>
              </div>
            ) : (
              <div className="requirement-form fade-in">
                <h3 className="subsection-title">{t('professor.createTask.requirementDetails')}</h3>
                <IonItem className="custom-input-item" lines="none">
                  <IonLabel position="stacked">{t('professor.createTask.description')}</IonLabel>
                  <IonTextarea
                    rows={6}
                    value={note}
                    onIonInput={(e) => setNote(String(e.detail.value || ''))}
                    placeholder={t('professor.createTask.descriptionPlaceholder')}
                  />
                </IonItem>
              </div>
            )}
          </section>

          <div className="action-button-container">
            <IonButton expand="block" className="create-button" onClick={handleCreateTask}>
              <IonIcon slot="start" icon={addCircleOutline} />
              {t('professor.createTask.createBtn')}
            </IonButton>
          </div>

          {recentAssignments.length > 0 && (
            <section className="form-section" style={{ marginTop: 20 }}>
              <h3 className="subsection-title">{t('professor.createTask.recentTasks')}</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
                {recentAssignments.map((a) => (
                  <li
                    key={a.id_assignment}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: 'var(--ion-card-background)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.9rem',
                    }}
                  >
                    <span>{isEs ? a.title_es : a.title_en}</span>
                    <span style={{ opacity: 0.7 }}>{a.due_date}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default CreateTask;
