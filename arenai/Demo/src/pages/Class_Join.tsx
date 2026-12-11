import React, { useState, useEffect } from 'react';
import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonGrid,
  IonRow,
  IonCol,
  IonCard,
  IonCardContent,
  IonLabel,
  IonIcon,
} from '@ionic/react';
import { logInOutline, school } from 'ionicons/icons';
import { useHistory, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Class_Join.css';
import { getApiUrl } from '../config/api';

interface RouteParams {
  code?: string;
}

const Class_Join: React.FC = () => {
  const { t } = useTranslation();
  const history = useHistory();
  const { code } = useParams<RouteParams>();
  const [classCode, setClassCode] = useState(code || '');
  const [isLoading, setIsLoading] = useState(false);
  const [joinSuccess, setJoinSuccess] = useState(false);
  const [error, setError] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState<number | null>(null);
  const token = localStorage.getItem('authToken') || localStorage.getItem('token');

  useEffect(() => {
    if (code) setClassCode(code);
    try {
      const userData = localStorage.getItem('userData');
      if (userData) {
        const user = JSON.parse(userData);
        setStudentName(user.name || user.username || '');
        setStudentId(user.id_user || user.id || null);
      }
    } catch {
      setStudentName('');
      setStudentId(null);
    }
  }, [code]);

  const handleJoinClass = async () => {
    setError('');
    if (!studentName.trim() || !studentId) {
      setError(t('classJoin.loginRequired'));
      return;
    }
    if (!classCode.trim()) {
      setError(t('classJoin.codePlaceholder'));
      return;
    }

    setIsLoading(true);
    try {
      const resp = await fetch(getApiUrl('/api/sections/join'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ class_code: classCode.trim(), student_id: studentId }),
      });

      if (resp.status === 409) {
        setError(t('classJoin.alreadyEnrolled'));
        setIsLoading(false);
        return;
      }
      if (!resp.ok) {
        throw new Error(t('classJoin.failed'));
      }
      setJoinSuccess(true);
      setTimeout(() => {
        history.replace('/page/student');
      }, 1200);
    } catch (err: any) {
      setError(err.message || t('classJoin.failed'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{t('classJoin.title')}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen className="class-join-content">
        <div className="class-join-container">
          <IonGrid>
            <IonRow class="ion-justify-content-center">
              <IonCol size="12" size-md="8" size-lg="6" size-xl="4">
                <IonCard className="join-card">
                  <IonCardContent>
                    <IonText>
                      <h2>{t('classJoin.heading')}</h2>
                    </IonText>

                    <div className="input-section">
                      <IonLabel position="stacked">{t('classJoin.yourName')}</IonLabel>
                      <IonItem>
                        <IonInput value={studentName} readonly disabled />
                      </IonItem>
                    </div>

                    <div className="input-section">
                      <IonLabel position="stacked">{t('classJoin.classCode')}</IonLabel>
                      <IonItem>
                        <IonIcon icon={school} slot="start" />
                        <IonInput
                          value={classCode}
                          placeholder={t('classJoin.codePlaceholder')}
                          onIonInput={(e) => setClassCode(String(e.detail.value || ''))}
                          disabled={!!code || isLoading}
                        />
                      </IonItem>
                    </div>

                    {error && (
                      <IonText color="danger">
                        <p>{error}</p>
                      </IonText>
                    )}

                    <div className="button-section">
                      {!studentId ? (
                        <IonButton expand="block" onClick={() => history.push('/login')}>
                          {t('login.loginBtn')}
                        </IonButton>
                      ) : (
                        <IonButton expand="block" onClick={handleJoinClass} disabled={isLoading}>
                          <IonIcon icon={logInOutline} slot="start" />
                          {isLoading ? t('classJoin.joining') : t('classJoin.joinBtn')}
                        </IonButton>
                      )}
                    </div>

                    {joinSuccess && (
                      <IonText color="success">
                        <p>{t('classJoin.success')}</p>
                      </IonText>
                    )}
                  </IonCardContent>
                </IonCard>
              </IonCol>
            </IonRow>
          </IonGrid>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Class_Join;
