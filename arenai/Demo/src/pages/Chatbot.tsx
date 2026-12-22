import {
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonList,
  IonPage,
  IonTextarea,
  IonToast,
  IonToolbar,
  IonFooter,
} from "@ionic/react";
import { micOutline, send, stopCircleOutline } from "ionicons/icons";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useAvatar } from "../context/AvatarContext";
import { useProfilePicture } from "../context/ProfilePictureContext";
import { useVoiceInput } from "../hooks/useVoiceInput";
import "./Chatbot.css";
import StudentHeader from "../components/StudentHeader";
import AnimatedMascot from "../components/AnimatedMascot";
import { getApiUrl } from "../config/api";
import { studentService } from "../services/studentService";
import { localDb } from "../services/localDb";
import { getUserData } from "../utils/userUtils";

interface Message {
  id: number;
  text: string;
  isUser: boolean;
  timestamp: string;
  displayedText?: string;
  isTyping?: boolean;
}

const Chat: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { getAvatarAssets, currentAvatar } = useAvatar();
  const { getProfilePicPath } = useProfilePicture();
  const avatarAssets = getAvatarAssets();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [selectedSubject, setSelectedSubject] = useState(() => {
    return localStorage.getItem("selectedSubject") || "Math";
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLIonContentElement>(null);
  const typingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const messageIdCounter = useRef(1);

  const [currentTopics, setCurrentTopics] = useState<string[]>([]);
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

  const userContext = getUserData();
  const effectiveRole = localStorage.getItem("userRole") || userContext.role || "student";
  const uid = userContext.id || userContext.id_user || 999;
  const historyKey = `${uid}_${effectiveRole}_${selectedSubject}`;

  useEffect(() => {
    localStorage.setItem("selectedSubject", selectedSubject);
  }, [selectedSubject]);

  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const subjectData = await studentService.getSubjectDetails(selectedSubject);
        if (subjectData?.topics) {
          setCurrentTopics(subjectData.topics.map((tp) => tp.name_en || tp.name));
        }
      } catch (err) {
        console.error("Error fetching topics for context", err);
      }
    };
    fetchTopics();
  }, [selectedSubject]);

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
      setMessages(
        saved.map((m) => ({
          ...m,
          displayedText: m.text,
          isTyping: false,
        }))
      );
      return;
    }

    const welcomeText = t("chat.welcome");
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
      startTypewriterEffect(initialMessage.id, initialMessage.text, 25);
    }, 250);

    return () => clearTimeout(timer);
  }, [historyKey, i18n.language]);

  useEffect(() => {
    return () => {
      if (typingIntervalRef.current) {
        clearInterval(typingIntervalRef.current);
      }
    };
  }, []);

  const startTypewriterEffect = (
    messageId: number,
    fullText: string,
    speed: number = 22
  ) => {
    let currentText = "";
    let charIndex = 0;

    if (typingIntervalRef.current) {
      clearInterval(typingIntervalRef.current);
    }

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
        if (typingIntervalRef.current) {
          clearInterval(typingIntervalRef.current);
        }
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
      if (contentRef.current) {
        contentRef.current.scrollToBottom(100);
      }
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

    const avatarName = localStorage.getItem("avatarName") || "Aren";
    const storedAvatarType = localStorage.getItem("selected_avatar");
    const effectiveAvatarType = storedAvatarType || currentAvatar || "capybara";
    const profile = localDb.getStudentProfile(Number(uid));
    const learningStyle =
      localStorage.getItem("personalityQuizResult") || profile.learningStyle || "Visual";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          userData: {
            id: uid,
            id_user: uid,
            name: userContext.name,
            role: effectiveRole,
          },
          context: {
            subject: selectedSubject,
            level: "Secondary / Diversified",
            currentTopics: currentTopics.join(", "),
            learningStyle,
            language: (i18n.language || "en").split("-")[0],
          },
          agentConfig: {
            name: avatarName,
            type: effectiveAvatarType,
          },
        }),
      });

      if (!response.ok) throw new Error("AI response failed");

      const data = await response.json();
      const botResponse = data.response || t("chat.serverError");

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
      console.error("Chat error:", error);
      const errText = t("chat.error");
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
        pageTitle="chat.title"
        showSubject={true}
        selectedSubject={selectedSubject}
        onSubjectChange={setSelectedSubject}
      />

      <IonContent ref={contentRef} className="chat-content">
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
                    <AnimatedMascot
                      className="bot-avatar-image"
                      openSrc={avatarAssets.open}
                      closedSrc={avatarAssets.closed}
                      winkSrc={avatarAssets.wink}
                    />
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

                {message.isUser && shouldShowAvatar(index) && (
                  <div className="avatar-container">
                    <img
                      className="user-avatar-image"
                      src={getProfilePicPath()}
                      alt={userContext.name || t("sidebar.student")}
                    />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </IonList>
        </div>
      </IonContent>

      <IonFooter className="chat-footer">
        <IonToolbar>
          {(isListening || voiceState === "processing") && (
            <div
              className={`voice-status-chip ${voiceState === "processing" ? "processing" : ""}`}
              aria-live="polite"
            >
              <span className="voice-status-dot" />
              <span>
                {voiceState === "processing"
                  ? t("chat.voice.processing")
                  : interimTranscript
                  ? `${t("chat.voice.listening")}: ${interimTranscript}`
                  : t("chat.voice.listening")}
              </span>
            </div>
          )}
          <IonItem lines="none" className="input-container">
            <IonTextarea
              rows={1}
              autoGrow={true}
              value={inputMessage}
              placeholder={t("chat.placeholder")}
              onIonInput={(e) => setInputMessage(e.detail.value!)}
              onKeyPress={handleKeyPress}
              className="message-input"
            />

            <div slot="end" className="chat-input-actions">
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

export default Chat;
