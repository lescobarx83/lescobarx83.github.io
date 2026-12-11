import React, { useState, useEffect } from 'react';
import {
  IonContent,
  IonPage,
  IonGrid,
  IonRow,
  IonCol,
  IonCard,
  IonCardContent,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonIcon,
  IonSelect,
  IonSelectOption,
} from '@ionic/react';
import { person, key, business, arrowBack, eye, eyeOff } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import './RegisterStudent.css';
import { useHistory } from 'react-router-dom';
import { getApiUrl } from '../config/api';
import { localDb, subscribeDbHydration, StoredSection } from '../services/localDb';

const RegisterStudent: React.FC = () => {
  const { t } = useTranslation();
  const [sections, setSections] = useState<StoredSection[]>([]);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    institution: 'Liceo de Costa Rica',
    sectionId: '101'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);
  const [formError, setFormError] = useState('');
  const history = useHistory();

  useEffect(() => {
    const loadSections = () => {
      const secs = localDb.getDb().sections || [];
      setSections(secs);
    };
    loadSections();
    return subscribeDbHydration(loadSections);
  }, []);

  const validatePassword = (password: string) => {
    const errors: string[] = [];
    if (password.length < 8) errors.push(t('register.errMinLen'));
    if (!/(?=.*[a-z])/.test(password)) errors.push(t('register.errLower'));
    if (!/(?=.*[A-Z])/.test(password)) errors.push(t('register.errUpper'));
    return errors;
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFormError('');
    if (field === 'password') {
      setPasswordErrors(validatePassword(value));
    }
  };

  const handleRegister = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFormError('');

    if (!formData.username.trim() || !formData.password || !formData.institution.trim() || !formData.sectionId.trim()) {
      setFormError(t('registerStudent.errFillAll'));
      return;
    }

    const pwErrors = validatePassword(formData.password);
    if (pwErrors.length > 0) {
      setFormError(`${t('register.passwordRequirements')} ${pwErrors.join(', ')}`);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setFormError(t('register.passwordsMismatch'));
      return;
    }

    setIsLoading(true);

    try {
      const resp = await fetch(getApiUrl('/api/auth/register-student'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username.trim(),
          password: formData.password,
          institution: formData.institution.trim(),
          sectionId: formData.sectionId.trim(),
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => null);
        setFormError(err?.error || t('register.errFailed'));
        setIsLoading(false);
        return;
      }

      const data = await resp.json();
      if (data.token) {
        try {
          localStorage.setItem('authToken', data.token);
          localStorage.setItem('userRole', 'student');
          if (data.user) localStorage.setItem('userData', JSON.stringify(data.user));
          window.dispatchEvent(new Event('arenai-auth-change'));
        } catch {
          // Ignore storage error
        }
      }

      setIsLoading(false);
      history.replace('/page/student');
    } catch (error) {
      console.error('Student register error', error);
      setFormError(t('register.errServer'));
      setIsLoading(false);
    }
  };

  return (
    <IonPage>
      <IonContent fullscreen class="register-content">
        <div className="register-container">
          <IonGrid>
            <IonRow class="ion-justify-content-center">
              <IonCol size="12" size-md="8" size-lg="6" size-xl="4">
                <div className="brand-section">
                  <IonButton
                    fill="clear"
                    className="back-button"
                    onClick={() => history.push('/login')}
                  >
                    <IonIcon icon={arrowBack} slot="start" />
                    {t('register.backToLogin')}
                  </IonButton>

                  <IonText>
                    <h1 className="brand-title">{t('registerStudent.title')}</h1>
                  </IonText>
                  <IonText>
                    <p className="brand-subtitle">{t('registerStudent.subtitle')}</p>
                  </IonText>
                </div>

                <IonCard className="register-card">
                  <IonCardContent>
                    <form onSubmit={handleRegister}>
                      {formError && (
                        <div style={{ color: '#dc2626', textAlign: 'center', marginBottom: 12, fontSize: '0.9rem', fontWeight: 600 }}>
                          {formError}
                        </div>
                      )}

                      <div className="input-section">
                        <IonText><h3 className="input-label">{t('registerStudent.username')}</h3></IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={person} slot="start" className="input-icon" />
                          <IonInput
                            type="text"
                            placeholder={t('registerStudent.usernamePlaceholder')}
                            value={formData.username}
                            onIonInput={(e) => handleInputChange('username', e.detail.value!)}
                            className="custom-input"
                            required
                          />
                        </IonItem>
                      </div>

                      <div className="input-section">
                        <IonText><h3 className="input-label">{t('register.password')}</h3></IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={key} slot="start" className="input-icon" />
                          <IonInput
                            type={showPassword ? "text" : "password"}
                            placeholder={t('register.passwordPlaceholder')}
                            value={formData.password}
                            onIonInput={(e) => handleInputChange('password', e.detail.value!)}
                            className="custom-input"
                            required
                          />
                          <IonButton
                            fill="clear"
                            slot="end"
                            className="password-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            <IonIcon icon={showPassword ? eyeOff : eye} />
                          </IonButton>
                        </IonItem>
                        {passwordErrors.length > 0 && (
                          <div className="password-requirements">
                            <IonText>
                              <p className="requirements-title">{t('register.passwordRequirements')}</p>
                              <ul className="requirements-list">
                                {passwordErrors.map((err, index) => (
                                  <li key={index} className="requirement-error">{err}</li>
                                ))}
                              </ul>
                            </IonText>
                          </div>
                        )}
                      </div>

                      <div className="input-section">
                        <IonText><h3 className="input-label">{t('register.confirmPassword')}</h3></IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={key} slot="start" className="input-icon" />
                          <IonInput
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder={t('register.confirmPasswordPlaceholder')}
                            value={formData.confirmPassword}
                            onIonInput={(e) => handleInputChange('confirmPassword', e.detail.value!)}
                            className="custom-input"
                            required
                          />
                          <IonButton
                            fill="clear"
                            slot="end"
                            className="password-toggle"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          >
                            <IonIcon icon={showConfirmPassword ? eyeOff : eye} />
                          </IonButton>
                        </IonItem>
                        {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                          <IonText>
                            <p className="password-error">{t('register.passwordsMismatch')}</p>
                          </IonText>
                        )}
                      </div>

                      <div className="input-section">
                        <IonText><h3 className="input-label">{t('registerStudent.institution')}</h3></IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={business} slot="start" className="input-icon" />
                          <IonInput
                            type="text"
                            placeholder={t('registerStudent.institutionPlaceholder')}
                            value={formData.institution}
                            onIonInput={(e) => handleInputChange('institution', e.detail.value!)}
                            className="custom-input"
                            required
                          />
                        </IonItem>
                      </div>

                      <div className="input-section">
                        <IonText><h3 className="input-label">{t('registerStudent.section')}</h3></IonText>
                        {sections.length > 0 && (
                          <IonItem className="input-item" lines="none" style={{ marginBottom: 8 }}>
                            <IonSelect
                              value={formData.sectionId}
                              placeholder={t('registerStudent.sectionPlaceholder')}
                              onIonChange={(e) => handleInputChange('sectionId', String(e.detail.value))}
                            >
                              {sections.map((sec) => (
                                <IonSelectOption key={sec.id_section} value={String(sec.id_section)}>
                                  {sec.grade}-{sec.name} ({sec.join_code || `ID ${sec.id_section}`})
                                </IonSelectOption>
                              ))}
                            </IonSelect>
                          </IonItem>
                        )}
                        <IonItem className="input-item" lines="none">
                          <IonInput
                            type="text"
                            placeholder={t('registerStudent.sectionPlaceholder')}
                            value={formData.sectionId}
                            onIonInput={(e) => handleInputChange('sectionId', String(e.detail.value))}
                            className="custom-input"
                            required
                          />
                        </IonItem>
                      </div>
                    </form>
                  </IonCardContent>
                </IonCard>

                <div className="buttons-container">
                  <IonButton
                    type="submit"
                    expand="block"
                    className="register-button"
                    onClick={handleRegister}
                    disabled={isLoading}
                  >
                    {isLoading ? t('register.creating') : t('register.signUp')}
                  </IonButton>

                  <IonButton
                    expand="block"
                    fill="outline"
                    className="back-login-button"
                    onClick={() => history.push('/login')}
                    disabled={isLoading}
                  >
                    {t('register.backToLogin')}
                  </IonButton>
                </div>
              </IonCol>
            </IonRow>
          </IonGrid>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default RegisterStudent;
