import React, { useState, useEffect, useCallback } from "react";
import {
  IonContent,
  IonPage,
  IonButton,
  IonGrid,
  IonRow,
  IonCol,
  IonText,
  IonIcon,
  IonModal,
  IonCard,
  IonCardContent,
  useIonRouter,
} from "@ionic/react";
import { arrowForward, bulbOutline } from "ionicons/icons";
import { useTranslation } from "react-i18next";
import "./Quiz.css";
import StudentHeader from "../components/StudentHeader";
import { getUserData } from "../utils/userUtils";
import PageTransition from "../components/PageTransition";
import { useSound } from "../context/SoundContext";
import { triggerConfetti } from "../utils/confettiUtils";
import { QuizQuestionBanks, getQuizQuestions, Question } from "../data/questions";
import { subscribeDbHydration } from "../services/localDb";
import { getSubjectKey } from "../utils/subjectUtils";

const Quiz: React.FC = () => {
  const { t, i18n } = useTranslation();
  const router = useIonRouter();
  const { playSuccess } = useSound();

  const currentUser = getUserData();

  const resolveBankKey = (sub: string | null): keyof typeof QuizQuestionBanks => {
    if (sub === "Math") return "Math";
    if (sub === "Science") return "Science";
    if (sub === "Spanish") return "Spanish";
    if (sub === "SocialStudies" || sub === "Social Studies") return "SocialStudies";
    return "Math";
  };

  const [selectedSubject, setSelectedSubject] = useState<keyof typeof QuizQuestionBanks>(() =>
    resolveBankKey(localStorage.getItem("selectedSubject"))
  );
  const [activeQuestions, setActiveQuestions] = useState<Question[]>(() =>
    getQuizQuestions(resolveBankKey(localStorage.getItem("selectedSubject")), i18n.language || "en")
  );
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [showPointsAnimation, setShowPointsAnimation] = useState(false);
  const [animationPoints, setAnimationPoints] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [correctAnswers, setCorrectAnswers] = useState(0);

  const reloadQuestions = useCallback(() => {
    const subKey = resolveBankKey(localStorage.getItem("selectedSubject"));
    setSelectedSubject(subKey);
    const qs = getQuizQuestions(subKey, i18n.language || "en");
    setActiveQuestions(qs);
  }, [i18n.language]);

  useEffect(() => {
    reloadQuestions();
    return subscribeDbHydration(reloadQuestions);
  }, [reloadQuestions]);

  const activeQuestionList = activeQuestions.length ? activeQuestions : QuizQuestionBanks.Math;
  const currentQ = activeQuestionList[Math.min(currentQuestion, activeQuestionList.length - 1)];

  const handleAnswerSelect = (answerIndex: number) => {
    if (isAnswered) return;

    const endTime = Date.now();
    const timeTaken = (endTime - startTime) / 1000;
    const isCorrect = answerIndex === currentQ.correctAnswer;

    setSelectedAnswer(answerIndex);
    setIsAnswered(true);

    const nextCorrect = isCorrect ? correctAnswers + 1 : correctAnswers;
    if (isCorrect) {
      setCorrectAnswers(nextCorrect);
    }

    let pointsEarned = 0;
    if (isCorrect) {
      if (timeTaken < 5) pointsEarned = 150;
      else if (timeTaken < 10) pointsEarned = 125;
      else if (timeTaken < 15) pointsEarned = 110;
      else pointsEarned = 100;

      setAnimationPoints(pointsEarned);
      setShowPointsAnimation(true);

      setTimeout(() => {
        setScore((prev) => prev + pointsEarned);
      }, 300);
    } else {
      setScore((prev) => Math.max(0, prev - 25));
    }

    setTimeout(() => {
      if (currentQuestion < activeQuestionList.length - 1) {
        setCurrentQuestion((prev) => prev + 1);
        setSelectedAnswer(null);
        setIsAnswered(false);
        setShowHint(false);
        setStartTime(Date.now());
        setShowPointsAnimation(false);
      } else {
        const accuracyPct = Math.round((nextCorrect / activeQuestionList.length) * 100);
        const bridge = (window as any).__arenaiBridge;
        if (bridge?.recordQuizCompletion) {
          bridge.recordQuizCompletion(
            selectedSubject === "SocialStudies" ? "Social Studies" : selectedSubject,
            accuracyPct
          );
        }
        setShowResults(true);
        playSuccess();
        triggerConfetti();
      }
    }, 1200);
  };

  const getButtonColor = (index: number) => {
    if (!isAnswered) return "";
    if (index === currentQ.correctAnswer) return "correct";
    if (index === selectedAnswer && index !== currentQ.correctAnswer) return "incorrect";
    return "";
  };

  const getQuestionText = () => {
    return currentQ.question.replace("{name}", currentUser.name || "Student");
  };

  const getScoreRating = () => {
    const percentage = (correctAnswers / activeQuestionList.length) * 100;
    if (percentage >= 90) return { text: t("quiz.rating.perfect"), color: "#4CAF50" };
    if (percentage >= 80) return { text: t("quiz.rating.awesome"), color: "#2196F3" };
    if (percentage >= 70) return { text: t("quiz.rating.veryGood"), color: "#FF9800" };
    if (percentage >= 60) return { text: t("quiz.rating.goodJob"), color: "#9C27B0" };
    return { text: t("quiz.rating.keepPracticing"), color: "#F44336" };
  };

  const calculatePerformancePercentage = () => {
    return Math.round((correctAnswers / activeQuestionList.length) * 100);
  };

  const getRingChartColor = (percentage: number) => {
    if (percentage >= 80) return "#4CAF50";
    if (percentage >= 70) return "#2196F3";
    if (percentage >= 60) return "#FF9800";
    return "#F44336";
  };

  const handleBackToMenu = () => {
    setShowResults(false);
    router.push("/page/student", "back", "pop");
  };

  const displaySubject = t(getSubjectKey(selectedSubject === "SocialStudies" ? "Social Studies" : selectedSubject));

  return (
    <IonPage>
      <StudentHeader pageTitle="quiz.title" showNotch={false} />

      <IonContent fullscreen className="quiz-content">
        <PageTransition variant="fade">
          <div className="quiz-container">
            <div
              className="quiz-stats-bar"
              style={{
                backgroundColor: "var(--ion-card-background)",
                borderColor: "var(--ion-color-primary)",
              }}
            >
              <div className="stat-box">
                <div className="stat-number">
                  {currentQuestion + 1}/{activeQuestionList.length}
                </div>
                <div className="stat-label">{t("quiz.questions")}</div>
              </div>
              <div className="stat-box">
                <div className="stat-number">{score} pts</div>
                <div className="stat-label">{t("quiz.points")}</div>
              </div>
              <div className="stat-box">
                <div className="stat-number">{t("quiz.firstPlace")}</div>
                <div className="stat-label">{t("quiz.place")}</div>
              </div>
            </div>

            <div className="image-section">
              <img
                src="assets/capybara_sprite_normal.png"
                alt="ArenAI Capybara"
                className="quiz-image"
              />
              <div className="character-name-hexagon">
                <IonText>
                  <p className="character-name">Aren</p>
                </IonText>
              </div>
            </div>

            <div className="question-section">
              <div className="question-card">
                <IonText>
                  <h2 className="question-title">{getQuestionText()}</h2>
                </IonText>
                {currentQ.hint && (
                  <div style={{ marginTop: 8 }}>
                    <IonButton
                      size="small"
                      fill="clear"
                      onClick={() => setShowHint((v) => !v)}
                    >
                      <IonIcon icon={bulbOutline} slot="start" />
                      {t("quiz.hintBtn")}
                    </IonButton>
                    {showHint && (
                      <p style={{ fontSize: "0.85rem", opacity: 0.9, margin: "4px 0 0" }}>
                        {currentQ.hint}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="options-section">
              <IonGrid>
                <IonRow>
                  {currentQ.options.map((option, index) => (
                    <IonCol size="12" key={index}>
                      <IonButton
                        expand="block"
                        className={`option-button ${getButtonColor(index)}`}
                        onClick={() => handleAnswerSelect(index)}
                        disabled={isAnswered}
                      >
                        {option}
                      </IonButton>
                    </IonCol>
                  ))}
                </IonRow>
              </IonGrid>
            </div>

            {showPointsAnimation && (
              <div className="points-animation">+{animationPoints} pts!</div>
            )}
          </div>
        </PageTransition>

        <IonModal isOpen={showResults} className="results-modal">
          <div className="results-container">
            <IonCard className="results-card">
              <IonCardContent>
                <div className="score-rating-section">
                  <IonText>
                    <h2
                      className="score-rating"
                      style={{ color: getScoreRating().color }}
                    >
                      {getScoreRating().text}
                    </h2>
                  </IonText>
                  <IonText>
                    <p className="congratulations-text">
                      {t("quiz.congrats", {
                        name: currentUser.name,
                        score: score,
                      })}
                    </p>
                  </IonText>
                </div>

                <div className="performance-section">
                  <div className="circle-wrapper">
                    <div
                      className="performance-ring-chart"
                      style={
                        {
                          "--percentage": `${calculatePerformancePercentage()}%`,
                          "--ring-color": getRingChartColor(
                            calculatePerformancePercentage()
                          ),
                        } as React.CSSProperties
                      }
                    >
                      <div className="ring-center">
                        <IonText>
                          <h2 className="performance-percentage">
                            {calculatePerformancePercentage()}%
                          </h2>
                        </IonText>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="topics-section">
                  <IonText>
                    <h3 className="topics-title">{t("quiz.topicsToReinforce")}</h3>
                  </IonText>
                  <div className="topics-grid">
                    <div className="topic-item">
                      <IonText>
                        <p className="topic-name">{displaySubject}</p>
                      </IonText>
                    </div>
                  </div>
                </div>

                <div className="action-section">
                  <IonButton
                    expand="block"
                    className="menu-button-primary"
                    onClick={handleBackToMenu}
                  >
                    <IonIcon icon={arrowForward} slot="end" />
                    {t("quiz.backToMenu")}
                  </IonButton>
                </div>
              </IonCardContent>
            </IonCard>
          </div>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default Quiz;
