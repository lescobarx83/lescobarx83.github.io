import React, { useState, useEffect, useCallback } from 'react';
import { IonPage, IonContent, IonIcon, IonModal, IonButton } from '@ionic/react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  bookOutline,
  calculatorOutline,
  flaskOutline,
  globeOutline,
  languageOutline,
  chevronDownOutline,
  chevronForwardOutline,
  bulbOutline,
  documentTextOutline,
  videocamOutline,
  closeOutline,
  gitBranchOutline
} from 'ionicons/icons';
import StudentHeader from '../components/StudentHeader';
import PageTransition from '../components/PageTransition';
import { subscribeDbHydration } from '../services/localDb';
import './SubjectDetail.css';

const SUBJECT_ICONS: { [key: string]: string } = {
  Math: calculatorOutline,
  Science: flaskOutline,
  SocialStudies: globeOutline,
  'Social Studies': globeOutline,
  Spanish: languageOutline,
  History: bookOutline
};

const SubjectDetail: React.FC = () => {
  const { name } = useParams<{ name: string }>();
  const rawName = decodeURIComponent(name || 'Math');
  const subjectKey =
    rawName === 'Social Studies' || rawName.toLowerCase() === 'socialstudies'
      ? 'SocialStudies'
      : rawName;
  const bridgeSubject = subjectKey === 'SocialStudies' ? 'Social Studies' : subjectKey;

  const { t, i18n } = useTranslation();
  const [expandedTopic, setExpandedTopic] = useState<string | null>('topic-0');
  const [sqlTopics, setSqlTopics] = useState<any[]>([]);
  const [topicRelations, setTopicRelations] = useState<any[]>([]);
  const [topicResources, setTopicResources] = useState<any[]>([]);
  const [activeResourceModal, setActiveResourceModal] = useState<any | null>(null);

  const isEs = (i18n.language || 'en').startsWith('es');
  const subjectName = t(`mainStudent.subjects.${subjectKey}`, rawName);
  const subjectIcon = SUBJECT_ICONS[subjectKey] || bookOutline;

  const hydrateFromBridge = useCallback(() => {
    const bridge = (window as any).__arenaiBridge;
    if (bridge?.getTopics) {
      setSqlTopics(bridge.getTopics(bridgeSubject) || []);
    }
    if (bridge?.getTopicRelations) {
      setTopicRelations(bridge.getTopicRelations() || []);
    }
    if (bridge?.getTopicResources) {
      setTopicResources(bridge.getTopicResources(bridgeSubject) || []);
    }
  }, [bridgeSubject]);

  useEffect(() => {
    hydrateFromBridge();
    return subscribeDbHydration(hydrateFromBridge);
  }, [hydrateFromBridge]);

  const rawTopics = t(`subjectDetail.topics.${subjectKey}`, { returnObjects: true });
  const guideList: any[] = Array.isArray(rawTopics) ? rawTopics : [];

  // Merge SQLite topics with guide entries
  const mergedTopics = guideList.map((guideTopic, idx) => {
    const matchedSql =
      sqlTopics.find((st) =>
        guideTopic.title.toLowerCase().includes(String(st.name_en || '').toLowerCase()) ||
        String(st.name_en || '').toLowerCase().includes(guideTopic.title.toLowerCase()) ||
        String(st.name_es || '').toLowerCase().includes(guideTopic.title.toLowerCase())
      ) || sqlTopics[idx];

    const tid = matchedSql?.id_topic;
    const rels = tid
      ? topicRelations.filter((r) => Number(r.id_son_topic) === Number(tid) || Number(r.id_father_topic) === Number(tid))
      : [];
    const resource =
      (tid && topicResources.find((r) => Number(r.id_topic) === Number(tid))) ||
      topicResources[idx] ||
      null;

    return {
      ...guideTopic,
      id_topic: tid,
      score: matchedSql?.score ?? null,
      difficulty: matchedSql?.difficulty || null,
      prerequisitesCount: rels.length,
      resource,
    };
  });

  const toggleTopic = (topicId: string) => {
    setExpandedTopic((prev) => (prev === topicId ? null : topicId));
  };

  return (
    <IonPage>
      <StudentHeader pageTitle={subjectName} showNotch={false} />
      <IonContent fullscreen className="subject-detail-content">
        <PageTransition>
          <div className="sd-container">
            <div
              className="sd-header-card"
              style={{
                background: `var(--theme-${subjectKey.toLowerCase()}-gradient, linear-gradient(135deg, var(--ion-color-primary) 0%, var(--ion-color-secondary) 100%))`
              }}
            >
              <div className="sd-header-icon">
                <IonIcon icon={subjectIcon} />
              </div>
              <div className="sd-header-text">
                <h1>{subjectName}</h1>
                <p>{t('subjectDetail.companionSubtitle')}</p>
              </div>
            </div>

            <div className="sd-topics-list">
              <h3>{t('subjectDetail.topicsTitle')}</h3>

              {mergedTopics.length > 0 ? (
                mergedTopics.map((topic: any, index: number) => (
                  <div
                    key={index}
                    className={`sd-topic-card ${expandedTopic === `topic-${index}` ? 'expanded' : ''}`}
                  >
                    <div
                      className="sd-topic-header"
                      onClick={() => toggleTopic(`topic-${index}`)}
                    >
                      <div className="sd-topic-title">
                        <span className="sd-topic-number">{index + 1}</span>
                        <span>{topic.title}</span>
                        {topic.score !== null && (
                          <span
                            style={{
                              marginLeft: 8,
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 12,
                              background: 'rgba(var(--ion-color-primary-rgb), 0.14)',
                              color: 'var(--ion-color-primary)',
                            }}
                          >
                            {t('subjectDetail.mastery')}: {topic.score}%
                          </span>
                        )}
                      </div>
                      <IonIcon
                        icon={
                          expandedTopic === `topic-${index}`
                            ? chevronDownOutline
                            : chevronForwardOutline
                        }
                        className="sd-expand-icon"
                      />
                    </div>

                    {expandedTopic === `topic-${index}` && (
                      <div className="sd-topic-content">
                        <div className="sd-section">
                          <h4>
                            <IonIcon icon={bulbOutline} /> {t('subjectDetail.keyConcepts')}
                          </h4>
                          <ul>
                            {topic.concepts &&
                              topic.concepts.map((concept: string, i: number) => (
                                <li key={i}>{concept}</li>
                              ))}
                          </ul>
                        </div>

                        <div className="sd-section">
                          <h4>
                            <IonIcon icon={documentTextOutline} /> {t('subjectDetail.formulas')}
                          </h4>
                          <div className="sd-formulas-box">
                            {topic.formulas &&
                              topic.formulas.map((formula: string, i: number) => (
                                <div key={i} className="sd-formula-item">
                                  {formula}
                                </div>
                              ))}
                          </div>
                        </div>

                        {topic.prerequisitesCount > 0 && (
                          <div style={{ fontSize: '0.85rem', opacity: 0.85, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <IonIcon icon={gitBranchOutline} />
                            <span>
                              {t('subjectDetail.prerequisites')}: {topic.prerequisitesCount} ({topic.difficulty || 'Core'})
                            </span>
                          </div>
                        )}

                        <div className="sd-actions">
                          <button
                            className="sd-action-btn secondary"
                            onClick={() =>
                              setActiveResourceModal(
                                topic.resource || {
                                  title_en: `${topic.title} — Study Guide`,
                                  title_es: `${topic.title} — Guía de Estudio`,
                                  resource_type: 'Interactive Guide',
                                  summary_en: (topic.concepts || []).join('. '),
                                  summary_es: (topic.concepts || []).join('. '),
                                  duration_min: 8,
                                }
                              )
                            }
                          >
                            <IonIcon icon={videocamOutline} /> {t('subjectDetail.findVideo')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="sd-empty-state">
                  <p>{t('subjectDetail.noData')}</p>
                </div>
              )}
            </div>
          </div>
        </PageTransition>

        <IonModal
          isOpen={!!activeResourceModal}
          onDidDismiss={() => setActiveResourceModal(null)}
          initialBreakpoint={0.5}
          breakpoints={[0, 0.5, 0.75]}
        >
          {activeResourceModal && (
            <div style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--ion-color-primary)' }}>
                  {t('subjectDetail.studyResources')} · {activeResourceModal.resource_type} · {activeResourceModal.duration_min} {t('subjectDetail.minutes')}
                </span>
                <IonButton fill="clear" onClick={() => setActiveResourceModal(null)}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </div>
              <h2 style={{ marginTop: 0 }}>
                {isEs ? activeResourceModal.title_es : activeResourceModal.title_en}
              </h2>
              <p style={{ lineHeight: 1.6, opacity: 0.9 }}>
                {isEs ? activeResourceModal.summary_es : activeResourceModal.summary_en}
              </p>
              <IonButton expand="block" onClick={() => setActiveResourceModal(null)} style={{ marginTop: 20 }}>
                {t('subjectDetail.close')}
              </IonButton>
            </div>
          )}
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default SubjectDetail;
