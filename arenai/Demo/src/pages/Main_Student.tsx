import React, { useState, useEffect, useCallback } from "react";
import { useAvatar } from "../context/AvatarContext";
import {
  IonContent,
  IonPage,
  IonIcon,
  useIonRouter,
  IonSkeletonText,
} from "@ionic/react";
import {
  trophyOutline,
  settingsOutline,
  homeOutline,
  americanFootballOutline,
  globeOutline,
  gridOutline,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";
import "./Main_Student.css";
import StudentHeader from "../components/StudentHeader";
import AnimatedMascot from "../components/AnimatedMascot";
import TopicBubble from "../components/TopicBubble";
import TopicGlobeView from "../components/TopicGlobeView";
import { CalendarSelector } from "../components/CalendarSelector";
import { useAnimatedScore } from "../hooks/useAnimatedScore";
import { studentService } from "../services/studentService";
import { localDb, subscribeDbHydration } from "../services/localDb";
import { TopicProgress } from "../types/student";
import { getSubjectKey } from "../utils/subjectUtils";
import PageTransition from "../components/PageTransition";

const DAY_PREFIX_MAP: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

const Main_Student: React.FC = () => {
  const router = useIonRouter();
  const { t, i18n } = useTranslation();
  const { getAvatarAssets } = useAvatar();
  const avatarAssets = getAvatarAssets();

  const [overallPerformance, setOverallPerformance] = useState(0);
  const animatedOverall = useAnimatedScore(overallPerformance, 750);
  const [selectedSubject, setSelectedSubject] = useState(() => {
    return localStorage.getItem("selectedSubject") || "Math";
  });
  const [topics, setTopics] = useState<TopicProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [scheduleTitle, setScheduleTitle] = useState<string>("");

  const [viewMode, setViewMode] = useState<"rec" | "que">("rec");
  const [topicDisplayMode, setTopicDisplayMode] = useState<"2d" | "3d">("2d");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  useEffect(() => {
    localStorage.setItem("selectedSubject", selectedSubject);
  }, [selectedSubject]);

  const calculateOverallPerformance = (currentTopics: TopicProgress[]) => {
    if (!currentTopics || currentTopics.length === 0) return 0;
    const sum = currentTopics.reduce((total, topic) => total + topic.percentage, 0);
    return Math.round(sum / currentTopics.length);
  };

  const loadSubjectAndSchedule = useCallback(async () => {
    try {
      const [subjectData] = await Promise.all([
        studentService.getSubjectDetails(selectedSubject),
        studentService.getWeeks(),
        studentService.getStudentStats(),
      ]);
      const today = new Date();
      const isToday =
        selectedDate.getFullYear() === today.getFullYear() &&
        selectedDate.getMonth() === today.getMonth() &&
        selectedDate.getDate() === today.getDate();
      const dayDelta = isToday
        ? 0
        : -Math.min(8, Math.max(-4, (today.getDay() - selectedDate.getDay()) * 2));
      const adjustedTopics = subjectData.topics.map((tp, idx) => ({
        ...tp,
        percentage: isToday
          ? tp.percentage
          : Math.max(20, Math.min(100, tp.percentage + dayDelta + ((idx % 2) === 0 ? 1 : -1))),
      }));
      setTopics(adjustedTopics);
      setOverallPerformance(calculateOverallPerformance(adjustedTopics));

      const db = localDb.getDb();
      const sessions = db.classSessions || [];
      const dayCode = DAY_PREFIX_MAP[selectedDate.getDay()] || "Mon";
      const isEs = (i18n.language || "en").startsWith("es");
      const matchedSession =
        sessions.find((s) => s.schedule_slot?.startsWith(dayCode)) || sessions[0];
      if (matchedSession) {
        const sTitle = isEs ? matchedSession.title_es : matchedSession.title_en;
        setScheduleTitle(`${sTitle} (${matchedSession.schedule_slot})`);
      } else {
        setScheduleTitle(t("mainStudent.classSchedule"));
      }
    } catch (error) {
      console.error("Failed to load student dashboard data", error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedSubject, selectedDate, i18n.language, t]);

  useEffect(() => {
    loadSubjectAndSchedule();
    return subscribeDbHydration(loadSubjectAndSchedule);
  }, [loadSubjectAndSchedule]);

  const getColorForPercentage = (percentage: number) => {
    const p = Math.max(0, Math.min(100, percentage)) / 100;
    const startColor = { r: 255, g: 82, b: 82 };
    const endColor = { r: 120, g: 184, b: 176 };
    const r = Math.round(startColor.r + (endColor.r - startColor.r) * p);
    const g = Math.round(startColor.g + (endColor.g - startColor.g) * p);
    const b = Math.round(startColor.b + (endColor.b - startColor.b) * p);
    return `rgb(${r}, ${g}, ${b})`;
  };

  const normalizedSubjectKey =
    selectedSubject === "Social Studies" ? "SocialStudies" : selectedSubject;
  const currentStudyRecommendation = t(
    `mainStudent.recommendationsText.${normalizedSubjectKey}`
  );

  const questionKeys = ["q1", "q2", "q3", "q4", "q5"];
  const currentQuestion = t(
    `mainStudent.studentQuestions.${questionKeys[currentQuestionIndex]}`
  );

  const handleNextQuestion = () => {
    setCurrentQuestionIndex((prev) => (prev + 1) % 5);
  };

  const handlePrevQuestion = () => {
    setCurrentQuestionIndex((prev) => (prev - 1 + 5) % 5);
  };

  const navigateTo = (path: string) => {
    router.push(path, "forward", "push");
  };

  return (
    <IonPage className="main-student-page">
      <StudentHeader
        showSubject={true}
        selectedSubject={selectedSubject}
        onSubjectChange={setSelectedSubject}
      />

      <IonContent fullscreen class="student-page-content">
        <PageTransition variant="fade">
          <div className="ms-container">
            {isLoading ? (
              <div style={{ padding: "20px" }}>
                <IonSkeletonText
                  animated
                  style={{ width: "100%", height: "50px", borderRadius: "12px", marginBottom: "20px" }}
                />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
                  <IonSkeletonText animated style={{ width: "40%", height: "30px", borderRadius: "20px" }} />
                  <IonSkeletonText animated style={{ width: "70px", height: "70px", borderRadius: "50%" }} />
                </div>
                <IonSkeletonText animated style={{ width: "100%", height: "120px", borderRadius: "15px" }} />
              </div>
            ) : (
              <>
                <div className="ms-week-selector">
                  <CalendarSelector
                    onDateSelect={(date: Date) => setSelectedDate(date)}
                    title={scheduleTitle || t("mainStudent.classSchedule")}
                    activeWeekdays={[1, 2, 3, 4, 5]}
                  />
                </div>

                <div className="ms-stats-row">
                  <div className="ms-your-math-pill">
                    {t("mainStudent.yourSubject", {
                      subject: t(getSubjectKey(selectedSubject)),
                    })}
                  </div>
                  <div
                    className="ms-progress-circle"
                    style={{
                      border: `6px solid ${getColorForPercentage(Math.round(animatedOverall ?? 0))}`,
                      boxShadow: `inset 0 0 0 3px white`,
                      color: "white",
                      width: "70px",
                      height: "70px",
                      borderRadius: "50%",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      fontWeight: "bold",
                      fontSize: "18px",
                      backgroundColor: "var(--ion-color-secondary)",
                    }}
                  >
                    {Math.round(animatedOverall ?? 0)}%
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "8px" }}>
                  <div className="view-mode-toggle" role="group" aria-label={t("topicGlobe.toggle3D")}>
                    <button
                      type="button"
                      className={`view-mode-btn ${topicDisplayMode === "2d" ? "active" : ""}`}
                      onClick={() => setTopicDisplayMode("2d")}
                      aria-pressed={topicDisplayMode === "2d"}
                    >
                      <IonIcon icon={gridOutline} /> {t("topicGlobe.toggle2D")}
                    </button>
                    <button
                      type="button"
                      className={`view-mode-btn ${topicDisplayMode === "3d" ? "active" : ""}`}
                      onClick={() => setTopicDisplayMode("3d")}
                      aria-pressed={topicDisplayMode === "3d"}
                    >
                      <IonIcon icon={globeOutline} /> {t("topicGlobe.toggle3D")}
                    </button>
                  </div>
                </div>

                {topicDisplayMode === "3d" ? (
                  <TopicGlobeView
                    mode="student"
                    selectedSubject={selectedSubject}
                    onTopicClick={(topicId) => navigateTo(`/page/topic/${topicId}`)}
                  />
                ) : (
                <div className="ms-topics-scroll-container">
                  <div className="ms-topics-track">
                    {topics.map((topic, index) => (
                      <TopicBubble
                        key={topic.id_topic || index}
                        topic={topic}
                        getColorForPercentage={(p) => (p < 60 ? "#FFC107" : "#78B8B0")}
                        onTopicClick={(tp) => {
                          const targetId = tp.id_topic ?? tp.id;
                          if (targetId) {
                            navigateTo(`/page/topic/${targetId}`);
                          } else {
                            navigateTo(`/subject/${normalizedSubjectKey}`);
                          }
                        }}
                      />
                    ))}
                  </div>
                </div>
                )}

                <div className="ms-bottom-section">
                  <div className="ms-switch-container">
                    <div
                      className="ms-switch-bg"
                      style={{
                        transform: viewMode === "rec" ? "translateX(0)" : "translateX(100%)",
                      }}
                    ></div>
                    <div
                      className={`ms-switch-option ${viewMode === "rec" ? "active" : ""}`}
                      onClick={() => setViewMode("rec")}
                    >
                      {t("mainStudent.recommendations")}
                    </div>
                    <div
                      className={`ms-switch-option ${viewMode === "que" ? "active" : ""}`}
                      onClick={() => setViewMode("que")}
                    >
                      {t("mainStudent.questions")}
                    </div>
                  </div>

                  <div className="ms-info-display">
                    {viewMode === "rec" ? (
                      <>
                        <div className="ms-info-title">
                          {t("mainStudent.studyRecommendation")}
                        </div>
                        <div className="ms-info-content">{currentStudyRecommendation}</div>
                      </>
                    ) : (
                      <>
                        <div className="ms-info-title">
                          {t("mainStudent.popularQuestions")}
                        </div>
                        <div className="ms-question-carousel">
                          <div className="ms-carousel-arrow" onClick={handlePrevQuestion}>
                            &lt;
                          </div>
                          <div className="ms-info-content" style={{ padding: "0 10px" }}>
                            {currentQuestion}
                          </div>
                          <div className="ms-carousel-arrow" onClick={handleNextQuestion}>
                            &gt;
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </PageTransition>
      </IonContent>

      <div className="student-bottom-nav">
        <div className="student-nav-btn" onClick={() => navigateTo("/page/student")}>
          <IonIcon icon={homeOutline} />
        </div>
        <div className="student-nav-btn" onClick={() => navigateTo("/quiz")}>
          <IonIcon icon={trophyOutline} />
        </div>

        <div className="student-mascot-container">
          <AnimatedMascot
            openSrc={avatarAssets.open}
            closedSrc={avatarAssets.closed}
            winkSrc={avatarAssets.wink}
            className="student-mascot-image"
            onClick={() => navigateTo("/chat")}
          />
        </div>

        <div className="student-nav-btn" onClick={() => navigateTo("/battlelobby")}>
          <IonIcon icon={americanFootballOutline} />
        </div>
        <div className="student-nav-btn" onClick={() => navigateTo("/settings")}>
          <IonIcon icon={settingsOutline} />
        </div>
      </div>
    </IonPage>
  );
};

export default Main_Student;
