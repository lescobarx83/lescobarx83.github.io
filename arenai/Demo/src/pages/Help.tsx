import React, { useState, useEffect, useCallback } from 'react';
import {
  IonContent,
  IonPage,
  IonHeader,
  IonToolbar,
  IonButtons,
  IonMenuButton,
  IonBackButton,
  IonTitle,
  IonIcon,
  IonAccordion,
  IonAccordionGroup,
  IonItem,
  IonLabel,
  IonInput,
  IonTextarea,
  IonButton,
  IonToast,
} from '@ionic/react';
import { helpCircle, mail, search, book, checkmarkCircle, send } from 'ionicons/icons';
import { useTranslation } from 'react-i18next';
import { getUserData } from '../utils/userUtils';
import { subscribeDbHydration } from '../services/localDb';
import './Help.css';

interface FaqItem {
  question: string;
  answer: string;
}

const Help: React.FC = () => {
  const { t } = useTranslation();
  const [searchText, setSearchText] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastColor, setToastColor] = useState<'success' | 'warning'>('success');
  const [contactForm, setContactForm] = useState({ subject: '', message: '' });
  const [ticketCount, setTicketCount] = useState(0);

  const loadTickets = useCallback(() => {
    const bridge = (window as any).__arenaiBridge;
    const list = bridge?.getSupportTickets ? bridge.getSupportTickets() : [];
    setTicketCount(Array.isArray(list) ? list.length : 0);
  }, []);

  useEffect(() => {
    loadTickets();
    return subscribeDbHydration(loadTickets);
  }, [loadTickets]);

  const rawFaqs = t('help.faqs', { returnObjects: true });
  const faqs: FaqItem[] = Array.isArray(rawFaqs) ? rawFaqs : [];

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchText.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchText.toLowerCase())
  );

  const handleContactSubmit = () => {
    if (!contactForm.subject.trim() || !contactForm.message.trim()) {
      setToastMsg(t('help.toastEmpty'));
      setToastColor('warning');
      setShowToast(true);
      return;
    }

    const user = getUserData();
    const role = localStorage.getItem('userRole') || user.role || 'student';
    const bridge = (window as any).__arenaiBridge;
    if (bridge?.addSupportTicket) {
      bridge.addSupportTicket({
        username: user.username,
        role,
        subject: contactForm.subject.trim(),
        message: contactForm.message.trim(),
      });
    }

    setContactForm({ subject: '', message: '' });
    loadTickets();
    setToastMsg(t('help.toastSuccess'));
    setToastColor('success');
    setShowToast(true);
  };

  const role = localStorage.getItem('userRole');
  const defaultBack = role === 'professor' ? '/page/professor' : '/page/student';

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
            <IonBackButton defaultHref={defaultBack} />
          </IonButtons>
          <IonTitle>{t('help.title')}</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="help-page-content">
        <div className="help-hero">
          <IonIcon icon={helpCircle} className="help-hero-icon" />
          <h1>{t('help.heroTitle')}</h1>
          <div className="search-bar-container">
            <IonIcon icon={search} className="search-icon" />
            <input
              type="text"
              placeholder={t('help.searchPlaceholder')}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
        </div>

        <div className="help-section">
          <div className="section-header">
            <IonIcon icon={book} />
            <h2>{t('help.faqTitle')}</h2>
          </div>

          <IonAccordionGroup className="faq-accordion">
            {filteredFaqs.map((faq, index) => (
              <IonAccordion value={index.toString()} key={index}>
                <IonItem slot="header" color="light">
                  <IonLabel className="faq-question">{faq.question}</IonLabel>
                </IonItem>
                <div className="ion-padding" slot="content">
                  <p className="faq-answer">{faq.answer}</p>
                </div>
              </IonAccordion>
            ))}
            {filteredFaqs.length === 0 && (
              <div className="no-results">
                {t('help.noResults', { query: searchText })}
              </div>
            )}
          </IonAccordionGroup>
        </div>

        <div className="help-section contact-section">
          <div className="section-header">
            <IonIcon icon={mail} />
            <h2>{t('help.contactTitle')}</h2>
          </div>
          <p className="contact-desc">
            {t('help.contactDesc')} ({t('help.ticketsCount', { count: ticketCount })})
          </p>

          <div className="contact-form">
            <IonItem className="input-item">
              <IonLabel position="stacked">{t('help.subjectLabel')}</IonLabel>
              <IonInput
                value={contactForm.subject}
                placeholder={t('help.subjectPlaceholder')}
                onIonInput={(e) => setContactForm({ ...contactForm, subject: String(e.detail.value || '') })}
              />
            </IonItem>
            <IonItem className="input-item">
              <IonLabel position="stacked">{t('help.messageLabel')}</IonLabel>
              <IonTextarea
                rows={4}
                value={contactForm.message}
                placeholder={t('help.messagePlaceholder')}
                onIonInput={(e) => setContactForm({ ...contactForm, message: String(e.detail.value || '') })}
              />
            </IonItem>

            <IonButton expand="block" className="btn-send-help" onClick={handleContactSubmit}>
              {t('help.sendBtn')} <IonIcon slot="end" icon={send} />
            </IonButton>
          </div>
        </div>

        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={toastMsg}
          duration={3000}
          position="bottom"
          color={toastColor}
          icon={checkmarkCircle}
        />
      </IonContent>
    </IonPage>
  );
};

export default Help;
