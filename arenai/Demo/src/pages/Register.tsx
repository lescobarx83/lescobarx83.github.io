import React, { useState } from 'react';
import {
  IonContent,
  IonPage,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonGrid,
  IonRow,
  IonCol,
  IonIcon,
  IonCard,
  IonCardContent,
  IonSearchbar
} from '@ionic/react';
import { person, mail, key, eye, eyeOff, arrowBack, call, business, school, chevronDown, chevronUp } from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Register.css';
import { getApiUrl } from '../config/api';

const Register: React.FC = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    institution: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isInstitutionLocked, setIsInstitutionLocked] = useState(false);
  const [showMEPSelector, setShowMEPSelector] = useState(false);
  const [isMEPSelectorOpen, setIsMEPSelectorOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);
  const [formError, setFormError] = useState('');
  const history = useHistory();

  const mepInstitutions = [
    "Liceo de Costa Rica",
    "Colegio Superior de Señoritas",
    "Liceo de Heredia",
    "Liceo de San José",
    "Colegio de San Luis Gonzaga",
    "Liceo de Cartago",
    "Colegio de Alajuela",
    "Liceo de Puntarenas",
    "Colegio de Limón",
    "Liceo de Guanacaste",
    "Colegio Técnico Profesional de Purral",
    "Liceo Experimental Bilingüe de Grecia",
    "Colegio Científico de Costa Rica",
    "Liceo Napoleón Quesada Salazar",
    "Colegio de Santa Cruz",
    "Liceo de Aserrí",
    "Colegio de San Ramón",
    "Liceo de San Carlos",
    "Colegio de Pérez Zeledón",
    "Liceo de Turrialba"
  ];

  const domainToInstitution: { [key: string]: string } = {
    'mep.go.cr': 'Ministerio de Educación Pública (MEP)',
    'stpaul.com': 'Colegio San Paul',
    'ulacit.ed.cr': 'ULACIT',
    'ucr.ac.cr': 'Universidad de Costa Rica',
    'itcr.ac.cr': 'Tecnológico de Costa Rica',
    'una.ac.cr': 'Universidad Nacional',
    'uned.ac.cr': 'Universidad Estatal a Distancia',
    'ulatina.ac.cr': 'Universidad Latina',
    'fidelitas.ac.cr': 'Universidad Fidélitas',
    'uam.ac.cr': 'Universidad Americana'
  };

  const filteredInstitutions = mepInstitutions.filter(institution =>
    institution.toLowerCase().includes(searchText.toLowerCase())
  );

  const validatePassword = (password: string) => {
    const errors: string[] = [];
    if (password.length < 8) errors.push(t('register.errMinLen'));
    if (!/(?=.*[a-z])/.test(password)) errors.push(t('register.errLower'));
    if (!/(?=.*[A-Z])/.test(password)) errors.push(t('register.errUpper'));
    return errors;
  };

  const handleInputChange = (field: string, value: string) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);
    setFormError('');

    if (field === 'password') {
      setPasswordErrors(validatePassword(value));
    }

    if (field === 'email') {
      const domain = value.split('@')[1];
      if (domain && domainToInstitution[domain]) {
        if (domain === 'mep.go.cr') {
          setShowMEPSelector(true);
          setIsInstitutionLocked(false);
          if (!formData.institution) {
            setFormData(prev => ({ ...prev, institution: '' }));
          }
        } else {
          setFormData(prev => ({ ...prev, institution: domainToInstitution[domain] }));
          setIsInstitutionLocked(true);
          setShowMEPSelector(false);
          setIsMEPSelectorOpen(false);
        }
      } else if (domain) {
        setIsInstitutionLocked(false);
        setShowMEPSelector(false);
        setIsMEPSelectorOpen(false);
      } else {
        setIsInstitutionLocked(false);
        setShowMEPSelector(false);
        setIsMEPSelectorOpen(false);
        setFormData(prev => ({ ...prev, institution: '' }));
      }
    }
  };

  const handleInstitutionSelect = (institution: string) => {
    setFormData(prev => ({ ...prev, institution }));
    setIsMEPSelectorOpen(false);
    setSearchText('');
  };

  const toggleMEPSelector = () => {
    if (showMEPSelector) {
      setIsMEPSelectorOpen(!isMEPSelectorOpen);
      setSearchText('');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setIsLoading(true);

    const pwErrors = validatePassword(formData.password);
    if (pwErrors.length > 0) {
      setFormError(`${t('register.passwordRequirements')} ${pwErrors.join(', ')}`);
      setIsLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setFormError(t('register.passwordsMismatch'));
      setIsLoading(false);
      return;
    }

    if (formData.email.endsWith('@mep.go.cr') && !formData.institution) {
      setFormError(t('register.errSelectMep'));
      setIsLoading(false);
      return;
    }

    if (!formData.institution.trim()) {
      setFormError(t('register.errEnterInst'));
      setIsLoading(false);
      return;
    }

    try {
      const resp = await fetch(getApiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phoneNumber: formData.phone,
          institution: formData.institution,
          password: formData.password,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => null);
        setFormError(err?.message || t('register.errFailed'));
        setIsLoading(false);
        return;
      }

      const data = await resp.json();
      if (data.token) {
        try {
          localStorage.setItem('authToken', data.token);
          localStorage.setItem('userRole', 'professor');
          if (data.user) localStorage.setItem('userData', JSON.stringify(data.user));
          window.dispatchEvent(new Event('arenai-auth-change'));
        } catch {
          // Ignore storage error
        }
      }

      setIsLoading(false);
      history.replace('/page/professor');
    } catch (error) {
      console.error('Register error', error);
      setFormError(t('register.errServer'));
      setIsLoading(false);
    }
  };

  const handleBackToLogin = () => {
    history.push('/login');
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
                    onClick={handleBackToLogin}
                  >
                    <IonIcon icon={arrowBack} slot="start" />
                    {t('register.backToLogin')}
                  </IonButton>

                  <IonText>
                    <h1 className="brand-title">{t('register.title')}</h1>
                  </IonText>
                  <IonText>
                    <p className="brand-subtitle">{t('register.subtitle')}</p>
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
                        <IonText><h3 className="input-label">{t('register.firstName')}</h3></IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={person} slot="start" className="input-icon" />
                          <IonInput
                            type="text"
                            placeholder={t('register.firstNamePlaceholder')}
                            value={formData.firstName}
                            onIonInput={(e) => handleInputChange('firstName', e.detail.value!)}
                            className="custom-input"
                            required
                          />
                        </IonItem>
                      </div>

                      <div className="input-section">
                        <IonText><h3 className="input-label">{t('register.lastName')}</h3></IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={person} slot="start" className="input-icon" />
                          <IonInput
                            type="text"
                            placeholder={t('register.lastNamePlaceholder')}
                            value={formData.lastName}
                            onIonInput={(e) => handleInputChange('lastName', e.detail.value!)}
                            className="custom-input"
                            required
                          />
                        </IonItem>
                      </div>

                      <div className="input-section">
                        <IonText><h3 className="input-label">{t('register.email')}</h3></IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={mail} slot="start" className="input-icon" />
                          <IonInput
                            type="email"
                            placeholder={t('register.emailPlaceholder')}
                            value={formData.email}
                            onIonInput={(e) => handleInputChange('email', e.detail.value!)}
                            className="custom-input"
                            required
                          />
                        </IonItem>
                      </div>

                      <div className="input-section">
                        <IonText><h3 className="input-label">{t('register.phone')}</h3></IonText>
                        <IonItem className="input-item" lines="none">
                          <IonIcon icon={call} slot="start" className="input-icon" />
                          <IonInput
                            type="tel"
                            placeholder={t('register.phonePlaceholder')}
                            value={formData.phone}
                            onIonInput={(e) => handleInputChange('phone', e.detail.value!)}
                            className="custom-input"
                            required
                          />
                        </IonItem>
                      </div>

                      <div className="input-section">
                        <IonText>
                          <h3 className="input-label">
                            {t('register.institution')}
                            {isInstitutionLocked && (
                              <span className="auto-filled-badge">{t('register.autoFilled')}</span>
                            )}
                            {showMEPSelector && (
                              <span className="mep-selector-badge">{t('register.selectFromMep')}</span>
                            )}
                          </h3>
                        </IonText>

                        {showMEPSelector ? (
                          <div className="mep-selector-container">
                            <IonItem
                              className="institution-selector-item"
                              button
                              detail={false}
                              onClick={toggleMEPSelector}
                            >
                              <IonIcon icon={business} slot="start" className="input-icon" />
                              <IonText>
                                <p className="institution-display">
                                  {formData.institution || t('register.selectInstitution')}
                                </p>
                              </IonText>
                              <IonIcon
                                icon={isMEPSelectorOpen ? chevronUp : chevronDown}
                                slot="end"
                                className="selector-arrow"
                              />
                            </IonItem>

                            {isMEPSelectorOpen && (
                              <div className="mep-selector-dropdown">
                                <IonSearchbar
                                  value={searchText}
                                  onIonInput={(e) => setSearchText(e.detail.value!)}
                                  placeholder={t('register.searchMep')}
                                  className="institution-searchbar"
                                />

                                <div className="institution-list">
                                  {filteredInstitutions.slice(0, 10).map((institution, index) => (
                                    <IonItem
                                      key={index}
                                      button
                                      detail={false}
                                      className="institution-item"
                                      onClick={() => handleInstitutionSelect(institution)}
                                    >
                                      <IonIcon icon={school} slot="start" className="institution-icon" />
                                      <IonText>
                                        <p className="institution-name">{institution}</p>
                                      </IonText>
                                    </IonItem>
                                  ))}
                                  {filteredInstitutions.length === 0 && (
                                    <IonText>
                                      <p className="no-results">{t('register.noInstitutions')}</p>
                                    </IonText>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <IonItem className="input-item" lines="none">
                            <IonIcon icon={business} slot="start" className="input-icon" />
                            <IonInput
                              type="text"
                              placeholder={
                                isInstitutionLocked
                                  ? t('register.instAutoPlaceholder')
                                  : t('register.instManualPlaceholder')
                              }
                              value={formData.institution}
                              onIonInput={(e) => !isInstitutionLocked && handleInputChange('institution', e.detail.value!)}
                              className="custom-input"
                              required
                              readonly={isInstitutionLocked}
                            />
                          </IonItem>
                        )}

                        {isInstitutionLocked && (
                          <IonText>
                            <p className="institution-hint">{t('register.autoDetectedHint')}</p>
                          </IonText>
                        )}
                        {showMEPSelector && !formData.institution && (
                          <IonText>
                            <p className="institution-hint">{t('register.mepHint')}</p>
                          </IonText>
                        )}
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
                    onClick={handleBackToLogin}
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

export default Register;
