import React, { useState, useEffect, useRef } from "react";
import {
  IonContent,
  IonPage,
  IonIcon,
  IonButton,
  IonText,
  IonGrid,
  IonRow,
  IonCol,
  useIonViewWillLeave,
  useIonViewWillEnter,
} from "@ionic/react";
import { close } from "ionicons/icons";
import { useTranslation } from "react-i18next";
import { useLocation, useHistory } from "react-router-dom";
import { socketService } from "../services/socket";
import StudentHeader from "../components/StudentHeader";
import BattleResultModal from "../components/BattleResultModal";
import { useProfilePicture } from "../context/ProfilePictureContext";
import { getFrontSprite, getBackSprite } from "../utils/avatarUtils";
import "./BattleMinigame.css";
import { getBattleQuestions, Question } from "../data/questions";
import { getUserData } from "../utils/userUtils";

interface BattlePlayer {
  id: string;
  name: string;
  avatarName: string;
  profilePicture?: string;
  health: number;
  maxHealth: number;
  score: number;
}

function resolveBattleSprite(avatarName: string, side: "front" | "back"): string {
  return side === "front" ? getFrontSprite(avatarName) : getBackSprite(avatarName);
}

const BattleMinigame: React.FC = () => {
  const { t, i18n } = useTranslation();
  const location = useLocation<{
    roomId?: string;
    opponent?: any;
    myAvatar?: string;
    subject?: string;
  }>();
  const history = useHistory();
  const roomId = location.state?.roomId || "default_standalone_room";
  const battleSubject = location.state?.subject || localStorage.getItem("selectedSubject") || "Math";

  const questions: Question[] = getBattleQuestions(i18n.language || "en", battleSubject);
  const currentUser = getUserData();
  const { currentProfilePic } = useProfilePicture();

  const [player, setPlayer] = useState<BattlePlayer>({
    id: "me",
    name: (currentUser.name || "Student").split(" ")[0],
    avatarName: location.state?.myAvatar || localStorage.getItem("user_avatar") || "capybara",
    profilePicture: currentProfilePic,
    health: 100,
    maxHealth: 100,
    score: 0,
  });

  const [opponent, setOpponent] = useState<BattlePlayer>({
    id: "op",
    name: location.state?.opponent?.name || "Bot",
    avatarName: location.state?.opponent?.avatar || "capybara",
    profilePicture: location.state?.opponent?.profilePicture || "axolotl",
    health: 100,
    maxHealth: 100,
    score: 0,
  });

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [showDamageAnimation, setShowDamageAnimation] = useState(false);
  const [damageAmount, setDamageAmount] = useState(0);
  const [damageTarget, setDamageTarget] = useState<"player" | "opponent">("opponent");
  const [showResults, setShowResults] = useState(false);
  const [winner, setWinner] = useState<"player" | "opponent" | "draw" | null>(null);
  const [showQuestionPopup, setShowQuestionPopup] = useState(false);
  const [progress, setProgress] = useState(0);
  const [playerAttackAnimation, setPlayerAttackAnimation] = useState(false);
  const [opponentAttackAnimation, setOpponentAttackAnimation] = useState(false);
  const [playerHitAnimation, setPlayerHitAnimation] = useState(false);
  const [opponentHitAnimation, setOpponentHitAnimation] = useState(false);
  const [scrollingTextPosition, setScrollingTextPosition] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [showCritical, setShowCritical] = useState(false);
  const [winStreak, setWinStreak] = useState(0);
  const [winRate, setWinRate] = useState(0);
  const [xpGained, setXpGained] = useState(0);
  const [utilizationIndex, setUtilizationIndex] = useState(0);
  const [disconnectMessage, setDisconnectMessage] = useState("");

  const scrollingTextRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const hitSoundRef = useRef<HTMLAudioElement | null>(null);
  const criticalSoundRef = useRef<HTMLAudioElement | null>(null);

  const playHitSound = () => {
    if (hitSoundRef.current) {
      hitSoundRef.current.currentTime = 0;
      hitSoundRef.current.play().catch(() => {});
    }
  };

  const playCriticalSound = () => {
    if (criticalSoundRef.current) {
      criticalSoundRef.current.currentTime = 0;
      criticalSoundRef.current.play().catch(() => {});
    }
  };

  const resetRound = () => {
    setSelectedAnswer(null);
    setIsAnswered(false);
    setShowDamageAnimation(false);
    setPlayerAttackAnimation(false);
    setOpponentAttackAnimation(false);
    setPlayerHitAnimation(false);
    setOpponentHitAnimation(false);
  };

  const handleServerRoundResult = (data: {
    winnerId: string;
    damage: number;
    isCritical?: boolean;
  }) => {
    const myId = socketService.socket?.id;
    const isMeWinner = data.winnerId === myId;
    const isDraw = data.winnerId === "draw";

    setDamageAmount(data.damage);
    setShowQuestionPopup(false);
    setProgress(0);

    if (data.isCritical) {
      setShowCritical(true);
      playCriticalSound();
      setTimeout(() => setShowCritical(false), 2500);
    }

    if (isMeWinner) {
      setPlayerAttackAnimation(true);
      setDamageTarget("opponent");
      setTimeout(() => playHitSound(), 300);
      setTimeout(() => {
        setShowDamageAnimation(true);
        setOpponentHitAnimation(true);
        setOpponent((prev) => ({ ...prev, health: Math.max(0, prev.health - data.damage) }));
        setPlayer((prev) => ({ ...prev, score: prev.score + 100 }));
      }, 600);
    } else if (!isDraw) {
      setOpponentAttackAnimation(true);
      setDamageTarget("player");
      setTimeout(() => playHitSound(), 300);
      setTimeout(() => {
        setShowDamageAnimation(true);
        setPlayerHitAnimation(true);
        setPlayer((prev) => ({ ...prev, health: Math.max(0, prev.health - data.damage) }));
      }, 600);
    }

    setTimeout(() => {
      setPlayerAttackAnimation(false);
      setOpponentAttackAnimation(false);
      setPlayerHitAnimation(false);
      setOpponentHitAnimation(false);
      setShowDamageAnimation(false);
    }, 2500);
  };

  useEffect(() => {
    if (!roomId) return;
    socketService.connect();
    const socket = socketService.socket;

    if (socket) {
      socket.on("round_start", (data: { questionIndex: number }) => {
        setTimeout(() => {
          setCurrentQuestion(data.questionIndex % questions.length);
          resetRound();
          showQuestion();
          setIsTimerActive(false);
          setShowCritical(false);
        }, 500);
      });

      socket.on("opponent_answered", () => {
        setIsTimerActive(true);
      });

      socket.on("round_result", (data: { winnerId: string; damage: number; isCritical?: boolean }) => {
        setIsTimerActive(false);
        handleServerRoundResult(data);
      });

      socket.on(
        "game_over",
        (data: {
          winnerId: string;
          reason?: string;
          xpGained?: number;
          stats?: { winStreak: number; utilizationIndex: number; winRate?: number };
        }) => {
          setIsTimerActive(false);
          if (data.reason === "disconnect") {
            setDisconnectMessage(t("battle.opponentDisconnected"));
          }
          if (typeof data.xpGained === "number") {
            setXpGained(data.xpGained);
          }
          if (data.stats) {
            setWinStreak(data.stats.winStreak);
            setUtilizationIndex(data.stats.utilizationIndex);
            if (typeof data.stats.winRate === "number") {
              setWinRate(data.stats.winRate);
            }
          }
          setTimeout(() => {
            setWinner(
              data.winnerId === socket.id
                ? "player"
                : data.winnerId === "draw"
                  ? "draw"
                  : "opponent"
            );
            setShowResults(true);
          }, 1500);
        }
      );

      socket.on("game_error", () => {
        history.replace("/page/student");
      });

      socket.emit("check_game_status", { roomId });
    }

    const handleBeforeUnload = () => {
      socketService.disconnect();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (socket) {
        socket.off("round_start");
        socket.off("opponent_answered");
        socket.off("round_result");
        socket.off("game_over");
        socket.off("game_error");
      }
    };
  }, [roomId]);

  useEffect(() => {
    const bgm = new Audio("assets/battlesong.mp3");
    bgm.loop = true;
    bgm.volume = 0;
    bgmRef.current = bgm;

    const hit = new Audio("assets/hit-sound.mp3");
    hit.volume = 0.6;
    hitSoundRef.current = hit;

    const critical = new Audio("assets/critical-hit-sound.mp3");
    critical.volume = 0.7;
    criticalSoundRef.current = critical;

    bgm.play().catch(() => {});

    const MAX_VOLUME = 0.3;
    const fadeIn = setInterval(() => {
      if (bgm.volume < MAX_VOLUME) {
        bgm.volume = Math.min(MAX_VOLUME, bgm.volume + 0.05);
      } else {
        clearInterval(fadeIn);
      }
    }, 500);

    return () => {
      clearInterval(fadeIn);
      bgm.pause();
      bgmRef.current = null;
      hitSoundRef.current = null;
      criticalSoundRef.current = null;
    };
  }, []);

  useIonViewWillLeave(() => {
    if (bgmRef.current) {
      bgmRef.current.pause();
      bgmRef.current.currentTime = 0;
    }
  });

  useIonViewWillEnter(() => {
    if (bgmRef.current && bgmRef.current.paused) {
      bgmRef.current.play().catch(() => {});
    }
  });

  useEffect(() => {
    const scrollText = () => {
      setScrollingTextPosition((prev) => {
        const textWidth = scrollingTextRef.current?.scrollWidth || 0;
        const containerWidth = scrollingTextRef.current?.parentElement?.offsetWidth || 0;
        if (textWidth > containerWidth) {
          const newPosition = prev - 0.5;
          if (newPosition < -textWidth) return containerWidth;
          return newPosition;
        }
        return 0;
      });
    };
    animationRef.current = requestAnimationFrame(function animate() {
      scrollText();
      animationRef.current = requestAnimationFrame(animate);
    });
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [currentQuestion]);

  useEffect(() => {
    if (!isAnswered && showQuestionPopup) {
      const duration = 8000;
      const interval = 50;
      const increment = 100 / (duration / interval);
      const progressTimer = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(progressTimer);
            return 100;
          }
          return prev + increment;
        });
      }, interval);
      const timer = setTimeout(() => {
        setShowQuestionPopup(false);
        clearInterval(progressTimer);
      }, duration);
      return () => {
        clearTimeout(timer);
        clearInterval(progressTimer);
      };
    }
  }, [currentQuestion, isAnswered, showQuestionPopup]);

  const showQuestion = () => {
    setShowQuestionPopup(true);
    setProgress(0);
  };

  const closeQuestion = () => {
    setShowQuestionPopup(false);
    setProgress(0);
  };

  const activeQ = questions[currentQuestion % questions.length] || questions[0];

  const handleAnswerSelect = (answerIndex: number) => {
    if (isAnswered) return;
    setSelectedAnswer(answerIndex);
    setIsAnswered(true);
    setShowQuestionPopup(false);

    if (roomId) {
      const isCorrect = answerIndex === activeQ.correctAnswer;
      socketService.socket?.emit("submit_answer", { roomId, correct: isCorrect });
    }
  };

  const getButtonColor = (index: number) => {
    if (!isAnswered) return "";
    const isCorrect = index === activeQ.correctAnswer;
    if (index === selectedAnswer) return isCorrect ? "correct" : "incorrect";
    if (index === activeQ.correctAnswer) return "correct";
    return "";
  };

  const getHealthBarColor = (health: number, maxHealth: number) => {
    const percentage = (health / maxHealth) * 100;
    if (percentage > 60) return "#4CAF50";
    if (percentage > 30) return "#FF9800";
    return "#F44336";
  };

  const handleBackToMenu = () => {
    setShowResults(false);
    history.replace("/battlelobby");
  };

  return (
    <IonPage>
      <StudentHeader pageTitle="battle.title" />

      <IonContent fullscreen={false} className="battle-content">
        <div className="battle-container">
          <div className="battle-section enemy-section">
            <div className="character-container">
              <div className="health-bar enemy-health">
                <div className="character-name-row">
                  <span className="character-name">{opponent.name}</span>
                </div>
                <div className="health-bar-container">
                  <div
                    className="health-bar-fill"
                    style={{
                      width: `${(opponent.health / opponent.maxHealth) * 100}%`,
                      backgroundColor: getHealthBarColor(opponent.health, opponent.maxHealth),
                    }}
                  ></div>
                </div>
                <div className="hp-row">
                  <span className="hp-text">
                    {t("battle.hp")}: {opponent.health}/{opponent.maxHealth}
                  </span>
                </div>
              </div>
              <div className="avatar-wrapper">
                <img
                  src={resolveBattleSprite(opponent.avatarName, "front")}
                  alt={opponent.avatarName}
                  className={`avatar-image ${
                    opponentAttackAnimation
                      ? "enemy-attack-animation"
                      : opponentHitAnimation
                        ? "damage-animation"
                        : ""
                  }`}
                />
              </div>
            </div>
          </div>

          <div className="battle-section player-section">
            <div className="character-container">
              <div className="avatar-wrapper">
                <img
                  src={resolveBattleSprite(player.avatarName, "back")}
                  alt={player.avatarName}
                  className={`avatar-image ${
                    playerAttackAnimation
                      ? "player-attack-animation"
                      : playerHitAnimation
                        ? "damage-animation"
                        : ""
                  }`}
                />
              </div>
              <div className="health-bar player-health">
                <div className="character-name-row">
                  <span className="character-name">{player.name}</span>
                </div>
                <div className="health-bar-container">
                  <div
                    className="health-bar-fill"
                    style={{
                      width: `${(player.health / player.maxHealth) * 100}%`,
                      backgroundColor: getHealthBarColor(player.health, player.maxHealth),
                    }}
                  ></div>
                </div>
                <div className="hp-row">
                  <span className="hp-text">
                    {t("battle.hp")}: {player.health}/{player.maxHealth}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="timer-bar-container">
            <div className={`timer-bar-fill ${isTimerActive ? "active" : ""}`}></div>
          </div>

          <div className="section-separator"></div>

          {showCritical && (
            <div className="critical-text-overlay">{t("battle.critical")}</div>
          )}

          <div className="options-section">
            <IonGrid>
              <IonRow>
                {activeQ.options.map((option, index) => (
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

          <div className="bottom-question-bar" onClick={showQuestion}>
            <div className="bottom-bar-content">
              <div className="scrolling-text-container">
                <div
                  ref={scrollingTextRef}
                  className="scrolling-text"
                  style={{ transform: `translateX(${scrollingTextPosition}px)` }}
                >
                  {activeQ.question}
                </div>
              </div>
            </div>
          </div>

          {showQuestionPopup && (
            <div className="question-popup-overlay">
              <div className="question-popup">
                <div className="question-header">
                  <IonButton fill="clear" className="close-button" onClick={closeQuestion}>
                    <IonIcon icon={close} />
                  </IonButton>
                </div>
                <div className="question-content">
                  <IonText>
                    <h2 className="question-text">{activeQ.question}</h2>
                  </IonText>
                </div>
                <div className="progress-container">
                  <div className="progress-bar" style={{ width: `${progress}%` }}></div>
                </div>
              </div>
            </div>
          )}

          {showDamageAnimation && (
            <div className={`damage-popup ${damageTarget}`}>-{damageAmount}</div>
          )}
        </div>

        <BattleResultModal
          isOpen={showResults}
          winnerId={winner === "player" ? "me" : winner === "opponent" ? "opponent" : "draw"}
          myId="me"
          players={{
            me: { name: player.name, profilePicture: currentProfilePic },
            opponent: { name: opponent.name, profilePicture: opponent.profilePicture },
          }}
          battleStats={{ winRate, streak: winStreak }}
          xpGained={xpGained || (winner === "player" ? 100 : winner === "draw" ? 50 : 25)}
          disconnectMessage={disconnectMessage || undefined}
          onDismiss={() => setShowResults(false)}
        />
        <span style={{ display: "none" }}>{utilizationIndex}</span>
      </IonContent>
    </IonPage>
  );
};

export default BattleMinigame;
