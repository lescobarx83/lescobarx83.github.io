import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  IonContent,
  IonPage,
  IonIcon,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonInput,
} from '@ionic/react';
import { people, send, shield, star } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import StudentHeader from '../components/StudentHeader';
import PageTransition from '../components/PageTransition';
import { localDb, subscribeDbHydration, StoredClanState } from '../services/localDb';
import { getUserData } from '../utils/userUtils';
import './Clan.css';

const Clan: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [segment, setSegment] = useState<'hub' | 'chat' | 'members'>('hub');
  const [chatInput, setChatInput] = useState('');
  const [clanState, setClanState] = useState<StoredClanState | null>(null);
  const [battleCount, setBattleCount] = useState(12);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isEs = (i18n.language || 'en').startsWith('es');

  const loadClan = useCallback(() => {
    const bridge = (window as any).__arenaiBridge;
    const state: StoredClanState | null = bridge?.getClanState ? bridge.getClanState() : null;
    const db = localDb.getDb();
    setBattleCount(Array.isArray(db.battleHistory) ? db.battleHistory.length : 12);

    if (state) {
      setClanState(state);
      return;
    }

    const students = (db.users || []).filter((u) => u.role === 'student').slice(0, 6);
    const profiles = db.studentProfilesMap || {};
    const members = students.map((u, idx) => {
      const prof = profiles[String(u.id_user)];
      return {
        id: u.id_user,
        name: u.last_name ? `${u.name} ${u.last_name}` : u.name || u.username,
        role: idx === 0 ? 'leader' : idx === 1 ? 'veteran' : 'member',
        avatar: prof?.mascotType === 'sloth' ? '🦥' : '🦫',
        online: idx < 3,
        trophies: (prof?.battlesWon || 4) * 90 + (prof?.utilizationIndex || 70) * 5,
      };
    });

    setClanState({
      name: 'Los Eruditos',
      name_en: 'The Scholars',
      level: 5,
      xp: 2450,
      nextLevelXp: 3000,
      notice_en: 'Remember to complete the Math Socratic sprint before Friday!',
      notice_es: '¡Recuerden completar la misión de matemáticas antes del viernes!',
      members,
      messages: [
        { id: 1, sender: members[0]?.name || 'Sofía V.', avatar: '🦫', text: '¿Alguien revisó la guía de Álgebra?', isMe: false },
      ],
    });
  }, []);

  useEffect(() => {
    loadClan();
    return subscribeDbHydration(loadClan);
  }, [loadClan]);

  const handleSendMessage = () => {
    if (!chatInput.trim() || !clanState) return;
    const user = getUserData();
    const newMsg = {
      id: Date.now(),
      sender: user.name || user.username || 'Student',
      avatar: localStorage.getItem('user_avatar') === 'sloth' ? '🦥' : '🦫',
      text: chatInput.trim(),
      isMe: true,
    };
    const nextClan: StoredClanState = {
      ...clanState,
      messages: [...(clanState.messages || []), newMsg],
    };
    setClanState(nextClan);
    const bridge = (window as any).__arenaiBridge;
    if (bridge?.saveClanState) {
      bridge.saveClanState(nextClan);
    }
    setChatInput('');
    setTimeout(() => {
      if (scrollRef.current) scrollRef.current.scrollTo(0, 99999);
    }, 80);
  };

  const localizeRole = (role: string) => {
    const low = role.toLowerCase();
    if (low.includes('líder') || low.includes('leader')) return t('clan.roles.leader');
    if (low.includes('veteran')) return t('clan.roles.veteran');
    if (low.includes('nuevo') || low.includes('new')) return t('clan.roles.recruit');
    return t('clan.roles.member');
  };

  const clanName = clanState ? (isEs ? clanState.name : clanState.name_en || 'The Scholars') : 'The Scholars';
  const clanNotice = clanState ? (isEs ? clanState.notice_es : clanState.notice_en) : '';
  const members = clanState?.members || [];
  const messages = clanState?.messages || [];

  return (
    <IonPage className="clan-page">
      <StudentHeader pageTitle="sidebar.clan" showNotch={false} />

      <IonContent fullscreen className="student-page-content">
        <PageTransition>
          <div className="clan-embedded" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
            <div
              className="clan-header-card"
              style={{ marginBottom: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
            >
              <IonIcon icon={shield} className="clan-header-bg-icon" />
              <div className="clan-top-row">
                <div className="clan-emblem">🦉</div>
                <div className="clan-info-text">
                  <div className="clan-level-badge">
                    {t('clan.level', { level: clanState?.level || 5 })}
                  </div>
                  <h1>{clanName}</h1>
                </div>
              </div>
              <div className="clan-stats">
                <span>
                  <IonIcon icon={people} /> {members.length}/20
                </span>
                <span>
                  <IonIcon icon={star} /> {clanState?.xp || 2450} XP
                </span>
              </div>
            </div>

            <div
              className="clan-tabs"
              style={{
                background: 'var(--ion-card-background)',
                padding: '10px 20px',
                borderBottom: '1px solid var(--ion-border-color, rgba(0,0,0,0.08))',
              }}
            >
              <IonSegment
                mode="ios"
                value={segment}
                onIonChange={(e) => setSegment(e.detail.value as any)}
                className="custom-segment"
              >
                <IonSegmentButton value="hub">
                  <IonLabel>{t('clan.hub')}</IonLabel>
                </IonSegmentButton>
                <IonSegmentButton value="chat">
                  <IonLabel>{t('clan.chat')}</IonLabel>
                </IonSegmentButton>
                <IonSegmentButton value="members">
                  <IonLabel>{t('clan.members')}</IonLabel>
                </IonSegmentButton>
              </IonSegment>
            </div>

            <div className="clan-content-area" style={{ flex: 1, position: 'relative' }}>
              {segment === 'hub' && (
                <div className="hub-content slide-in" style={{ padding: '20px' }}>
                  <div className="clan-notice">
                    <strong>📢 {t('clan.noticeLabel')}</strong> {clanNotice}
                  </div>

                  <h3 className="section-title" style={{ paddingLeft: 0 }}>
                    {t('clan.questsTitle')}
                  </h3>

                  <div className="quest-card">
                    <div className="quest-header">
                      <div className="quest-title">{t('clan.collectiveWisdom')}</div>
                      <div className="quest-reward">💰 500 {t('clan.gold')}</div>
                    </div>
                    <div className="quest-progress-track">
                      <div className="quest-fill" style={{ width: '75%' }}></div>
                    </div>
                    <div className="quest-numbers">
                      <span>{t('clan.collectiveGoal')}</span>
                      <span>75/100</span>
                    </div>
                  </div>

                  <div className="quest-card">
                    <div className="quest-header">
                      <div className="quest-title">{t('clan.arenaWarriors')}</div>
                      <div className="quest-reward">💎 50 {t('clan.gems')}</div>
                    </div>
                    <div className="quest-progress-track">
                      <div
                        className="quest-fill"
                        style={{ width: `${Math.min(100, Math.round((battleCount / 50) * 100))}%` }}
                      ></div>
                    </div>
                    <div className="quest-numbers">
                      <span>{t('clan.arenaGoal')}</span>
                      <span>{Math.min(50, battleCount)}/50</span>
                    </div>
                  </div>
                </div>
              )}

              {segment === 'chat' && (
                <div className="chat-container slide-in" style={{ height: '100%' }}>
                  <div className="chat-scroll-area" ref={scrollRef} style={{ padding: '20px' }}>
                    {messages.map((msg) => (
                      <div key={msg.id} className={`chat-bubble ${msg.isMe ? 'me' : ''}`}>
                        <div className="chat-avatar">{msg.avatar}</div>
                        <div className="chat-box">
                          {!msg.isMe && <div className="chat-sender">{msg.sender}</div>}
                          {msg.text}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div
                    className="chat-input-bar"
                    style={{
                      padding: '10px 20px',
                      background: 'var(--ion-background-color)',
                      position: 'sticky',
                      bottom: 0,
                      borderTop: '1px solid var(--ion-border-color, rgba(0,0,0,0.08))',
                    }}
                  >
                    <IonInput
                      className="chat-input"
                      placeholder={t('clan.writeMessage')}
                      value={chatInput}
                      onIonInput={(e) => setChatInput(e.detail.value!)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    />
                    <div className="btn-send" onClick={handleSendMessage}>
                      <IonIcon icon={send} />
                    </div>
                  </div>
                </div>
              )}

              {segment === 'members' && (
                <div className="member-list slide-in" style={{ padding: '20px' }}>
                  {members.map((member) => (
                    <div key={member.id} className="member-item">
                      <div className="member-avatar">
                        {member.avatar}
                        <div
                          className={`status-indicator ${
                            member.online ? 'status-online' : 'status-offline'
                          }`}
                        ></div>
                      </div>
                      <div className="member-details">
                        <h3>{member.name}</h3>
                        <div className="member-role">{localizeRole(member.role)}</div>
                      </div>
                      <div className="member-actions">
                        <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--ion-color-medium)' }}>
                          🏆 {member.trophies}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </PageTransition>
      </IonContent>
    </IonPage>
  );
};

export default Clan;
