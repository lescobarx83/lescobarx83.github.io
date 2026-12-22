import {
  IonButton,
  IonContent,
  IonFooter,
  IonIcon,
  IonItem,
  IonList,
  IonPage,
  IonTextarea,
  IonToast,
  IonToolbar,
} from "@ionic/react";
import { micOutline, send, stopCircleOutline } from "ionicons/icons";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import StudentHeader from "../components/StudentHeader";
import { useVoiceInput } from "../hooks/useVoiceInput";
import { getApiUrl } from "../config/api";
import { getUserData } from "../utils/userUtils";
import "./ProfessorChat.css";

interface Message {
  id: number;
  text: string;
  isUser: boolean;
  timestamp: string;
  displayedText?: string;
  isTyping?: boolean;
}

const ProfessorChat: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const contentRef = useRef<HTMLIonContentElement>(null);
  const typingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const messageIdCounter = useRef(1);
  const [voiceToast, setVoiceToast] = useState<string | null>(null);

  const handleVoiceTranscript = useCallback((transcript: string) => {
    setInputMessage((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
  }, []);

  const handleVoiceError = useCallback(
    (key: string) => {
      setVoiceToast(t(key));
    },
    [t]
  );

  const {
    voiceState,
    isListening,
    interimTranscript,
    toggleListening,
  } = useVoiceInput({
    language: i18n.language,
    onFinalTranscript: handleVoiceTranscript,
    onErrorMessage: handleVoiceError,
  });

  const user = getUserData();
  const uid = user.id || user.id_user || 888;
  const historyKey = `${uid}_professor_assistant`;

  const persistHistory = (nextMsgs: Message[]) => {
    const bridge = (window as any).__arenaiBridge;
    const serializable = nextMsgs.map((m) => ({
      id: m.id,
      text: m.text,
      isUser: m.isUser,
      timestamp: m.timestamp,
      displayedText: m.text,
      isTyping: false,
    }));
    if (bridge?.saveChatHistory) {
      bridge.saveChatHistory(historyKey, serializable);
    }
  };

  useEffect(() => {
    const bridge = (window as any).__arenaiBridge;
    const saved: any[] = bridge?.getChatHistory ? bridge.getChatHistory(historyKey) : [];

    if (Array.isArray(saved) && saved.length > 0) {
      messageIdCounter.current = saved.reduce((m, x) => Math.max(m, Number(x.id) || 0), 1) + 1;
      setMessages(saved.map((m) => ({ ...m, displayedText: m.text, isTyping: false })));
      return;
    }

    const welcomeText = t("mainStudent.aiAssistant.welcome");
    const initialMessage: Message = {
      id: messageIdCounter.current++,
      text: welcomeText,
      isUser: false,
      timestamp: new Date().toISOString(),
      displayedText: "",
      isTyping: true,
    };

    setMessages([initialMessage]);
    const timer = setTimeout(() => {
      startTypewriterEffect(initialMessage.id, initialMessage.text, 24);
    }, 250);

    return () => clearTimeout(timer);
  }, [historyKey, i18n.language]);

  useEffect(() => {
    return () => {
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
    };
  }, []);

  const startTypewriterEffect = (messageId: number, fullText: string, speed: number = 22) => {
    let currentText = "";
    let charIndex = 0;

    if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);

    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId ? { ...msg, displayedText: "", isTyping: true } : msg
      )
    );

    typingIntervalRef.current = setInterval(() => {
      if (charIndex < fullText.length) {
        currentText += fullText.charAt(charIndex);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === messageId ? { ...msg, displayedText: currentText } : msg
          )
        );
        charIndex++;
        scrollToBottom();
      } else {
        if (typingIntervalRef.current) clearInterval(typingIntervalRef.current);
        setMessages((prev) => {
          const updated = prev.map((msg) =>
            msg.id === messageId ? { ...msg, isTyping: false, displayedText: fullText } : msg
          );
          persistHistory(updated);
          return updated;
        });
      }
    }, speed);
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      if (contentRef.current) contentRef.current.scrollToBottom(100);
    }, 50);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const formatTime = (iso: string): string => {
    const d = new Date(iso);
    const locale = (i18n.language || "en").startsWith("es") ? "es-ES" : "en-US";
    return d.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };

  const API_URL = getApiUrl("/ai/chat");

  const handleSendMessage = async () => {
    const trimmed = inputMessage.trim();
    if (!trimmed) return;

    const userMessage: Message = {
      id: messageIdCounter.current++,
      text: trimmed,
      isUser: true,
      timestamp: new Date().toISOString(),
      displayedText: trimmed,
      isTyping: false,
    };

    const nextList = [...messages, userMessage];
    setMessages(nextList);
    persistHistory(nextList);
    setInputMessage("");
    scrollToBottom();

    const storedRole = localStorage.getItem("userRole") || "professor";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          userData: {
            id: uid,
            id_user: uid,
            name: user.name,
            role: storedRole,
          },
          context: {
            level: "Professor Dashboard",
            language: (i18n.language || "en").split("-")[0],
          },
        }),
      });

      if (!response.ok) throw new Error("Server response error");

      const data = await response.json();
      const botResponse = data.response || t("mainStudent.aiAssistant.serverError");

      const botMessage: Message = {
        id: messageIdCounter.current++,
        text: botResponse,
        isUser: false,
        timestamp: new Date().toISOString(),
        displayedText: "",
        isTyping: true,
      };

      setMessages((prev) => [...prev, botMessage]);
      startTypewriterEffect(botMessage.id, botResponse, 20);
    } catch (error) {
      console.error("Professor chat error:", error);
      const errText = t("mainStudent.aiAssistant.error");
      const errorMessage: Message = {
        id: messageIdCounter.current++,
        text: errText,
        isUser: false,
        timestamp: new Date().toISOString(),
        displayedText: "",
        isTyping: true,
      };
      setMessages((prev) => [...prev, errorMessage]);
      startTypewriterEffect(errorMessage.id, errText, 20);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const shouldShowAvatar = (currentIndex: number) => {
    if (currentIndex === 0) return true;
    const currentMessage = messages[currentIndex];
    const previousMessage = messages[currentIndex - 1];
    return currentMessage.isUser !== previousMessage.isUser;
  };

  return (
    <IonPage>
      <StudentHeader
        pageTitle="mainStudent.aiAssistant.title"
        showSubject={false}
        showNotch={false}
      />

      <IonContent ref={contentRef} className="prof-chat-content">
        <div className="messages-container">
          <IonList lines="none" className="message-list">
            {messages.map((message, index) => (
              <div
                key={message.id}
                className={`message-wrapper ${
                  message.isUser ? "user-wrapper" : "bot-wrapper"
                } ${message.isTyping ? "typing" : ""}`}
              >
                {!message.isUser && shouldShowAvatar(index) && (
                  <div className="avatar-container">
                    <div className="bot-avatar-prof">
                      <img
                        src="mascot.png"
                        alt="ArenAI Assistant"
                        onError={(e) => {
                          e.currentTarget.src = "assets/Capy_pfp.png";
                        }}
                      />
                    </div>
                  </div>
                )}

                <div
                  className={`message-bubble ${
                    message.isUser ? "user-bubble" : "bot-bubble"
                  } ${message.isTyping ? "typing-bubble" : ""}`}
                >
                  <div className="message-text">
                    {message.displayedText}
                    {message.isTyping && <span className="typing-cursor">|</span>}
                  </div>
                  <div className="message-timestamp">{formatTime(message.timestamp)}</div>
                </div>
              </div>
            ))}
          </IonList>
        </div>
      </IonContent>

      <IonFooter className="chat-footer-prof">
        <IonToolbar>
          {(isListening || voiceState === "processing") && (
            <div
              className={`prof-voice-chip ${voiceState === "processing" ? "processing" : ""}`}
              aria-live="polite"
            >
              <span className="prof-voice-dot" />
              <span>
                {voiceState === "processing"
                  ? t("chat.voice.processing")
                  : interimTranscript
                  ? `${t("chat.voice.listening")}: ${interimTranscript}`
                  : t("chat.voice.listening")}
              </span>
            </div>
          )}
          <IonItem lines="none" className="input-container-prof">
            <IonTextarea
              rows={1}
              autoGrow={true}
              value={inputMessage}
              placeholder={t("mainStudent.aiAssistant.placeholder")}
              onIonInput={(e) => setInputMessage(e.detail.value!)}
              onKeyPress={handleKeyPress}
              className="message-input-prof"
            />

            <div slot="end" className="prof-input-actions">
              {(isListening || !inputMessage.trim()) && (
                <IonButton
                  fill="clear"
                  className={`mic-btn ${isListening ? "is-listening" : ""}`}
                  onClick={toggleListening}
                  aria-label={isListening ? t("chat.voice.stop") : t("chat.voice.start")}
                  aria-pressed={isListening}
                >
                  <IonIcon icon={isListening ? stopCircleOutline : micOutline} />
                </IonButton>
              )}
              {inputMessage.trim() && (
                <IonButton
                  fill="clear"
                  className="send-btn"
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim()}
                >
                  <IonIcon icon={send} />
                </IonButton>
              )}
            </div>
          </IonItem>
        </IonToolbar>
      </IonFooter>
      <IonToast
        isOpen={Boolean(voiceToast)}
        message={voiceToast || ""}
        duration={3000}
        position="top"
        onDidDismiss={() => setVoiceToast(null)}
      />
    </IonPage>
  );
};

export default ProfessorChat;
