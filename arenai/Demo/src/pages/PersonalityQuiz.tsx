import React, { useState, useEffect, useRef } from "react";
import { IonPage, IonContent, useIonRouter } from "@ionic/react";
import { useTranslation } from "react-i18next";
import StudentHeader from "../components/StudentHeader";
import { localDb } from "../services/localDb";
import "./PersonalityQuiz.css";

interface QuizQuestion {
  type: string;
  question: string;
  options: string[];
  hint: string;
  learningType: string[];
}

interface QuizResult {
  type: string;
  title: string;
  description: string;
  traits: string[];
  recommendations: string[];
}

const PersonalityQuiz: React.FC = () => {
  const router = useIonRouter();
  const { t } = useTranslation();
  const contentRef = useRef<HTMLIonContentElement>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [savedResultType, setSavedResultType] = useState<string | null>(null);

  const questions = t("personalityQuiz.questions", {
    returnObjects: true,
  }) as QuizQuestion[];
  const learningTypes = t("personalityQuiz.results", {
    returnObjects: true,
  }) as { [key: string]: QuizResult };

  const currentQuestion = questions[currentQuestionIndex];
  const totalQuestions = questions.length;
  const progressPercentage = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  useEffect(() => {
    const saved = localStorage.getItem("personalityQuizResult");
    if (saved && learningTypes && learningTypes[saved]) {
      setSavedResultType(saved);
      setShowResults(true);
    } else if (saved && learningTypes && !learningTypes[saved]) {
      localStorage.removeItem("personalityQuizResult");
    }
  }, [learningTypes]);

  useEffect(() => {
    if (showResults && contentRef.current) {
      contentRef.current.scrollToTop(300);
    }
  }, [showResults]);

  const calculateResultType = (currentAnswers: number[]): string => {
    const typeCounts: { [key: string]: number } = {};

    currentAnswers.forEach((answerIndex, questionIndex) => {
      if (answerIndex !== undefined && questions[questionIndex]) {
        const learningType = questions[questionIndex].learningType[answerIndex];
        if (learningType) {
          typeCounts[learningType] = (typeCounts[learningType] || 0) + 1;
        }
      }
    });

    let dominantType = "significant";
    let maxCount = 0;

    Object.entries(typeCounts).forEach(([type, count]) => {
      if (count > maxCount && learningTypes[type]) {
        maxCount = count;
        dominantType = type;
      }
    });

    const totalAnswers = currentAnswers.filter((a) => a !== undefined).length;
    if (maxCount < totalAnswers * 0.25) {
      dominantType = "significant";
    }

    return dominantType;
  };

  const handleOptionSelect = (optionIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = optionIndex;
    setAnswers(newAnswers);

    if (currentQuestionIndex < totalQuestions - 1) {
      setTimeout(() => {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
      }, 250);
    } else {
      setTimeout(() => {
        setShowResults(true);
      }, 250);
    }
  };

  useEffect(() => {
    if (showResults && !savedResultType && answers.length > 0) {
      const type = calculateResultType(answers);
      localStorage.setItem("personalityQuizResult", type);
      const uid = localDb.getActiveUserId();
      const bridge = (window as any).__arenaiBridge;
      if (bridge?.updateStudentProfile) {
        bridge.updateStudentProfile(uid, { learningStyle: type, first_login: false });
      } else {
        localDb.updateStudentProfile(uid, { learningStyle: type, first_login: false });
      }
      try {
        const rawUser = localStorage.getItem("userData");
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          parsed.first_login = false;
          localStorage.setItem("userData", JSON.stringify(parsed));
          window.dispatchEvent(new Event("arenai-auth-change"));
        }
      } catch {
        // Ignore storage error
      }
    }
  }, [showResults, answers, savedResultType]);

  const getResult = (): QuizResult => {
    if (savedResultType && learningTypes[savedResultType]) {
      return learningTypes[savedResultType];
    }
    const type = calculateResultType(answers);
    if (learningTypes[type]) {
      return learningTypes[type];
    }
    return learningTypes.significant || Object.values(learningTypes)[0];
  };

  const restartQuiz = () => {
    localStorage.removeItem("personalityQuizResult");
    setSavedResultType(null);
    setCurrentQuestionIndex(0);
    setAnswers([]);
    setShowResults(false);
  };

  if (!questions || questions.length === 0 || !learningTypes) {
    return (
      <IonPage>
        <StudentHeader pageTitle="personalityQuiz.title" showNotch={false} />
        <IonContent fullscreen ref={contentRef}>
          <div className="personality-quiz-container">
            <div className="personality-loading-container">
              <p>{t("personalityQuiz.loading")}</p>
            </div>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  if (showResults) {
    const result = getResult();

    return (
      <IonPage>
        <StudentHeader pageTitle="personalityQuiz.title" showNotch={false} />
        <IonContent fullscreen ref={contentRef}>
          <div className="personality-quiz-container">
            <div className="personality-results-card">
              <div className="personality-results-content">
                <div className="personality-results-icon">✨</div>
                <h2 className="personality-results-title">{result.title}</h2>
                <p className="personality-results-description">{result.description}</p>

                <div className="personality-traits-container">
                  <h3 className="personality-traits-title">
                    {t("personalityQuiz.ui.yourTraits")}
                  </h3>
                  <ul className="personality-traits-list">
                    {result.traits.map((trait, index) => (
                      <li key={index} className="personality-trait-item">
                        <span className="personality-trait-bullet">✓</span>
                        {trait}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="personality-traits-container personality-recommendations">
                  <h3 className="personality-traits-title">
                    {t("personalityQuiz.ui.recommendations")}
                  </h3>
                  <ul className="personality-traits-list">
                    {result.recommendations.map((rec, index) => (
                      <li key={index} className="personality-trait-item">
                        <span className="personality-trait-bullet">💡</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>

                <button className="personality-restart-button" onClick={restartQuiz}>
                  {t("personalityQuiz.ui.restart")}
                </button>

                <button
                  className="personality-exit-button"
                  onClick={() => router.push("/page/student", "back")}
                >
                  {t("personalityQuiz.ui.exit")}
                </button>
              </div>
            </div>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <StudentHeader pageTitle="personalityQuiz.title" showNotch={false} />
      <IonContent fullscreen ref={contentRef}>
        <div className="personality-quiz-container">
          <div className="personality-question-card-container">
            <main className="personality-quiz-content">
              <div className="personality-progress-circle">
                <svg
                  className="personality-progress-svg"
                  width="120"
                  height="120"
                  viewBox="0 0 120 120"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="rgba(var(--ion-color-primary-rgb), 0.1)"
                    stroke="rgba(var(--ion-color-primary-rgb), 0.2)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke="var(--ion-color-primary)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 54}`}
                    strokeDashoffset={`${2 * Math.PI * 54 * (1 - progressPercentage / 100)}`}
                    transform="rotate(-90 60 60)"
                    className="progress-stroke"
                  />
                </svg>
                <div className="personality-progress-text">
                  <span className="personality-progress-current">
                    {currentQuestionIndex + 1}/{totalQuestions}
                  </span>
                  <span className="personality-progress-label">
                    {t("personalityQuiz.ui.progress")}
                  </span>
                </div>
              </div>

              <div className="personality-question-visual-icon">
                {currentQuestionIndex % 5 === 0
                  ? "🤔"
                  : currentQuestionIndex % 5 === 1
                    ? "💡"
                    : currentQuestionIndex % 5 === 2
                      ? "✨"
                      : currentQuestionIndex % 5 === 3
                        ? "🎯"
                        : "🚀"}
              </div>

              <h2 className="personality-question-text">{currentQuestion.question}</h2>

              <div className="personality-options-container">
                {currentQuestion.options.map((option, index) => (
                  <button
                    key={index}
                    className={`personality-option-button ${
                      answers[currentQuestionIndex] === index ? "selected" : ""
                    }`}
                    onClick={() => handleOptionSelect(index)}
                  >
                    {option}
                  </button>
                ))}
              </div>

              {currentQuestion.hint && (
                <p className="personality-question-hint">💡 {currentQuestion.hint}</p>
              )}

              {currentQuestionIndex > 0 && (
                <button
                  className="personality-nav-button prev-button"
                  onClick={() => setCurrentQuestionIndex(currentQuestionIndex - 1)}
                >
                  {t("personalityQuiz.ui.previous")}
                </button>
              )}
            </main>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default PersonalityQuiz;
