import React, { useState, useEffect, useCallback } from 'react';
import {
  IonContent,
  IonHeader,
  IonPage,
  IonToolbar,
  IonButton,
  IonIcon,
  IonList,
  IonItem,
  IonLabel,
  IonToggle,
  IonSelect,
  IonSelectOption,
  IonBackButton,
  IonButtons,
  IonModal,
  IonInput,
  IonToast,
  useIonRouter,
} from '@ionic/react';
import {
  person,
  createOutline,
  moonOutline,
  notificationsOutline,
  helpCircleOutline,
  logOutOutline,
  chevronForward,
  colorPaletteOutline,
  checkmarkCircle,
} from 'ionicons/icons';
import { useTheme, THEME_REGISTRY } from '../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import { getUserData, saveUserData } from '../utils/userUtils';
import { localDb, subscribeDbHydration } from '../services/localDb';
import './ProfessorProfile.css';

const ProfessorProfile: React.FC = () => {
  const { theme, isDark, setTheme, setDarkMode } = useTheme();
  const { t } = useTranslation();
  const router = useIonRouter();

  const [profUser, setProfUser] = useState(() => getUserData());
  const [profMeta, setProfMeta] = useState(() => localDb.getProfessorProfile());
  const [showEditModal, setShowEditModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    department: '',
    specialty: '',
    office_hours: '',
  });

  const loadProfile = useCallback(() => {
    const u = getUserData();
    const uid = Number(u.id || u.id_user || 888);
    const meta = localDb.getProfessorProfile(uid);
    setProfUser(u);
    setProfMeta(meta);
    const fullName = u.lastName ? `${u.name} ${u.lastName}` : u.name;
    setEditForm({
      name: fullName,
      department: meta.department,
      specialty: meta.specialty,
      office_hours: meta.office_hours,
    });
  }, []);

  useEffect(() => {
    loadProfile();
    return subscribeDbHydration(loadProfile);
  }, [loadProfile]);

  const handleSaveProfile = () => {
    const uid = Number(profUser.id || profUser.id_user || 888);
    const parts = editForm.name.trim().split(/\s+/);
    const first = parts[0] || profUser.name;
    const last = parts.slice(1).join(' ') || null;

    localDb.updateProfessorProfile(uid, {
      name: editForm.name.trim(),
      department: editForm.department.trim(),
      specialty: editForm.specialty.trim(),
      office_hours: editForm.office_hours.trim(),
    });
    saveUserData({ ...profUser, name: first, lastName: last });
    setShowEditModal(false);
    setShowToast(true);
    loadProfile();
  };

  const handleLogout = () => {
    localStorage.removeItem('userRole');
    localStorage.removeItem('userData');
    localStorage.removeItem('authToken');
    window.dispatchEvent(new Event('arenai-auth-change'));
    router.push('/login', 'root', 'replace');
  };

  const displayName = profUser.lastName ? `${profUser.name} ${profUser.lastName}` : profUser.name;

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
              style={{ transform: 'rotate(180deg)' }}
            />
          </IonButtons>
          <div className="header-brand">
            <span className="brand-text">{t('professor.profile.title')}</span>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="prof-profile-content">
        <div className="profile-container">
          <div className="profile-card">
            <div className="profile-avatar-large">
              <IonIcon icon={person} />
            </div>
            <h2 className="profile-name">{displayName}</h2>
            <p className="profile-title">{profMeta.specialty || t('professor.profile.role')}</p>
            <p className="profile-email">{profUser.email}</p>
            <p style={{ fontSize: '0.82rem', opacity: 0.75, margin: '4px 0 14px' }}>
              {profMeta.department} · {profMeta.office_hours}
            </p>

            <IonButton fill="outline" className="edit-profile-btn" onClick={() => setShowEditModal(true)}>
              <IonIcon slot="start" icon={createOutline} />
              {t('professor.profile.editProfile')}
            </IonButton>
          </div>

          <div className="settings-section">
            <h3 className="settings-section-title">{t('professor.profile.appearance')}</h3>
            <IonList className="settings-list">
              <IonItem className="settings-item" lines="full">
                <IonIcon icon={moonOutline} slot="start" />
                <IonLabel>{t('settings.darkMode')}</IonLabel>
                <IonToggle
                  slot="end"
                  checked={isDark}
                  color="primary"
                  onIonChange={(e) => setDarkMode(!!e.detail.checked)}
                />
              </IonItem>
              <IonItem className="settings-item" lines="none">
                <IonIcon icon={colorPaletteOutline} slot="start" />
                <IonLabel>{t('professor.profile.theme')}</IonLabel>
                <IonSelect
                  value={theme}
                  interface="popover"
                  onIonChange={(e) => setTheme(e.detail.value)}
                  className="theme-select"
                >
                  {THEME_REGISTRY.map((info) => (
                    <IonSelectOption key={info.id} value={info.id}>
                      {info.emoji} {t(info.nameKey)}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </IonItem>
            </IonList>
          </div>

          <div className="settings-section">
            <h3 className="settings-section-title">{t('professor.profile.notifications')}</h3>
            <IonList className="settings-list">
              <IonItem className="settings-item" lines="full">
                <IonIcon icon={notificationsOutline} slot="start" />
                <IonLabel>{t('professor.profile.classAlerts')}</IonLabel>
                <IonToggle slot="end" checked={true} color="primary" />
              </IonItem>
              <IonItem className="settings-item" lines="none">
                <IonIcon icon={moonOutline} slot="start" />
                <IonLabel>{t('professor.profile.dnd')}</IonLabel>
                <IonToggle slot="end" checked={false} color="primary" />
              </IonItem>
            </IonList>
          </div>

          <div className="settings-section">
            <h3 className="settings-section-title">{t('professor.profile.support')}</h3>
            <IonList className="settings-list">
              <IonItem
                className="settings-item"
                button
                detail={true}
                lines="none"
                onClick={() => router.push('/help')}
              >
                <IonIcon icon={helpCircleOutline} slot="start" />
                <IonLabel>{t('professor.profile.helpCenter')}</IonLabel>
              </IonItem>
            </IonList>
          </div>

          <IonButton expand="block" fill="outline" className="logout-btn" onClick={handleLogout}>
            <IonIcon slot="start" icon={logOutOutline} />
            {t('professor.profile.logout')}
          </IonButton>
        </div>

        <IonModal isOpen={showEditModal} onDidDismiss={() => setShowEditModal(false)}>
          <div style={{ padding: 24 }}>
            <h2 style={{ marginTop: 0 }}>{t('professor.profile.editModal.title')}</h2>
            <IonList>
              <IonItem>
                <IonLabel position="stacked">{t('professor.profile.editModal.name')}</IonLabel>
                <IonInput
                  value={editForm.name}
                  onIonInput={(e) => setEditForm({ ...editForm, name: String(e.detail.value || '') })}
                />
              </IonItem>
              <IonItem>
                <IonLabel position="stacked">{t('professor.profile.editModal.department')}</IonLabel>
                <IonInput
                  value={editForm.department}
                  onIonInput={(e) => setEditForm({ ...editForm, department: String(e.detail.value || '') })}
                />
              </IonItem>
              <IonItem>
                <IonLabel position="stacked">{t('professor.profile.editModal.specialty')}</IonLabel>
                <IonInput
                  value={editForm.specialty}
                  onIonInput={(e) => setEditForm({ ...editForm, specialty: String(e.detail.value || '') })}
                />
              </IonItem>
              <IonItem>
                <IonLabel position="stacked">{t('professor.profile.editModal.officeHours')}</IonLabel>
                <IonInput
                  value={editForm.office_hours}
                  onIonInput={(e) => setEditForm({ ...editForm, office_hours: String(e.detail.value || '') })}
                />
              </IonItem>
            </IonList>
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <IonButton expand="block" fill="outline" onClick={() => setShowEditModal(false)} style={{ flex: 1 }}>
                {t('ui.cancel')}
              </IonButton>
              <IonButton expand="block" onClick={handleSaveProfile} style={{ flex: 1 }}>
                {t('professor.profile.editModal.save')}
              </IonButton>
            </div>
          </div>
        </IonModal>

        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={t('professor.profile.editModal.saved')}
          duration={2000}
          color="success"
          icon={checkmarkCircle}
        />
      </IonContent>
    </IonPage>
  );
};

export default ProfessorProfile;
