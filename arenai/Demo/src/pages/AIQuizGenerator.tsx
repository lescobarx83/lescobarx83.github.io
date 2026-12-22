import React, { useEffect, useMemo, useState } from "react";
import {
  IonContent,
  IonIcon,
  IonPage,
  IonToast,
  useIonRouter,
} from "@ionic/react";
import {
  sparklesOutline,
  checkmarkCircleOutline,
  searchOutline,
  addCircleOutline,
  documentTextOutline,
  eyeOutline,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";
import ProfessorHeader from "../components/ProfessorHeader";
import { useProfessorFilters } from "../hooks/useProfessorFilters";
import { getApiUrl } from "../config/api";
import { localDb, subscribeDbHydration, StoredQuiz } from "../services/localDb";
import "./AIQuizGenerator.css";

interface SubjectOption {
  id_subject: number;
  name: string;
}

interface TopicOption {
  id_topic: number;
  name: string;
  grade_level: string;
  difficulty: string;
}

const AIQuizGenerator: React.FC = () => {
  const { t, i18n } = useTranslation();
  const router = useIonRouter();
  const { selectedGrade, setSelectedGrade, selectedSubject, setSelectedSubject } =
    useProfessorFilters("Math");
  const isEs = (i18n.language || "en").startsWith("es");

  const [subjects, setSubjects] = useState<SubjectOption[]>([
    { id_subject: 1, name: "Math" },
    { id_subject: 2, name: "Science" },
    { id_subject: 3, name: "Social Studies" },
    { id_subject: 4, name: "Spanish" },
  ]);
  const [topics, setTopics] = useState<TopicOption[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [questionCount, setQuestionCount] = useState(6);
  const [customPrompt, setCustomPrompt] = useState("");
  const [quizTitle, setQuizTitle] = useState("");
  const [savedQuizzes, setSavedQuizzes] = useState<StoredQuiz[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genStage, setGenStage] = useState<0 | 1 | 2 | 3>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeSubjectObj = useMemo(() => {
    const norm = selectedSubject === "SocialStudies" ? "Social Studies" : selectedSubject;
    return subjects.find((s) => s.name.toLowerCase() === norm.toLowerCase()) || subjects[0];
  }, [subjects, selectedSubject]);

  useEffect(() => {
    fetch(getApiUrl("/api/subjects"))
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.subjects) && data.subjects.length) {
          setSubjects(data.subjects);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!activeSubjectObj) return;
    fetch(getApiUrl(`/api/subjects/${activeSubjectObj.id_subject}/topics`))
      .then((r) => r.json())
      .then((data) => {
        const list: TopicOption[] = Array.isArray(data?.topics) ? data.topics : [];
        setTopics(list);
        setSelectedTopicIds(list.slice(0, 2).map((tp) => tp.id_topic));
      })
      .catch(() => {
        const db = localDb.getDb();
        const fallback = (db.topics || [])
          .filter((tp) => Number(tp.id_subject) === Number(activeSubjectObj.id_subject))
          .map((tp) => ({
            id_topic: tp.id_topic,
            name: isEs ? tp.name_es : tp.name_en,
            grade_level: tp.grade_level,
            difficulty: tp.difficulty,
          }));
        setTopics(fallback);
        setSelectedTopicIds(fallback.slice(0, 2).map((tp) => tp.id_topic));
      });
  }, [activeSubjectObj, isEs]);

  useEffect(() => {
    const loadSaved = () => {
      const db = localDb.getDb();
      setSavedQuizzes(Array.isArray(db.quizzes) ? db.quizzes : []);
    };
    loadSaved();
    return subscribeDbHydration(loadSaved);
  }, []);

  const filteredTopics = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter((tp) => tp.name.toLowerCase().includes(q));
  }, [topics, searchTerm]);

  const toggleTopic = (id: number) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    const chosen = topics.filter((tp) => selectedTopicIds.includes(tp.id_topic));
    if (chosen.length === 0) {
      setToastMsg(t("quizGenerator.selectTopicWarning"));
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) =>
      prefersReduced ? Promise.resolve() : new Promise((res) => setTimeout(res, ms));

    setIsGenerating(true);
    setGenStage(1);
    await wait(420);
    setGenStage(2);

    const subjName = activeSubjectObj?.name || "Math";
    const resolvedTitle =
      quizTitle.trim() ||
      `${subjName}: ${chosen[0].name} (${selectedGrade}°)`;

    try {
      const resp = await fetch(getApiUrl("/ai/generate-quiz"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subjName,
          level: selectedGrade,
          topics: chosen.map((tp) => ({ id: tp.id_topic, name: tp.name })),
          questionCount,
          language: i18n.language || "en",
          customPrompt,
        }),
      });
      await wait(420);
      setGenStage(3);
      const data = await resp.json();
      const questions = data?.data?.questions || [];
      await wait(360);

      sessionStorage.setItem(
        "generatedQuiz",
        JSON.stringify({
          quizName: resolvedTitle,
          subject: subjName,
          gradeLevel: selectedGrade,
          language: i18n.language || "en",
          topicName: chosen[0].name,
          questions,
        })
      );
      setIsGenerating(false);
      setGenStage(0);
      router.push("/page/quiz-preview", "forward", "push");
    } catch {
      setIsGenerating(false);
      setGenStage(0);
      setToastMsg(t("quizGenerator.errorToast"));
    }
  };

  const handlePreviewSaved = async (qz: StoredQuiz) => {
    try {
      const resp = await fetch(getApiUrl(`/api/quizzes/${qz.id_quiz}/full`));
      const data = await resp.json();
      if (data?.quiz) {
        sessionStorage.setItem("generatedQuiz", JSON.stringify(data.quiz));
        router.push("/page/quiz-preview", "forward", "push");
      }
    } catch {
      setToastMsg(t("quizGenerator.errorToast"));
    }
  };

  const progressPct = genStage === 1 ? 35 : genStage === 2 ? 75 : genStage === 3 ? 100 : 0;

  return (
    <IonPage>
      <ProfessorHeader
        pageTitle={t("quizGenerator.title")}
        skipTranslation={true}
        showBackButton={true}
        onBack={() => router.push("/page/professor", "back", "replace")}
      />

      <IonContent className="quiz-gen-content">
        <div className="quiz-container">
          <div className="qg-card">
            <h1 className="qg-heading">
              <IonIcon icon={sparklesOutline} /> {t("quizGenerator.title")}
            </h1>
            <p className="qg-subtitle">{t("quizGenerator.subtitle")}</p>

            <div className="qg-grid-2">
              <label className="qg-field">
                <span>{t("quizGenerator.quizTitleLabel")}</span>
                <input
                  type="text"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  placeholder={t("quizGenerator.quizTitlePlaceholder")}
                />
              </label>

              <label className="qg-field">
                <span>{t("quizGenerator.subjectLabel")}</span>
                <select
                  value={activeSubjectObj?.name || "Math"}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                >
                  {subjects.map((s) => (
                    <option key={s.id_subject} value={s.name}>
                      {t(`professor.dashboard.subjects.${s.name === "Social Studies" ? "SocialStudies" : s.name}`, s.name)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="qg-field">
                <span>{t("quizGenerator.gradeLabel")}</span>
                <select
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(e.target.value)}
                >
                  {["7", "8", "9", "10", "11"].map((g) => (
                    <option key={g} value={g}>
                      {t("quizGenerator.gradeOption", { grade: g })}
                    </option>
                  ))}
                </select>
              </label>

              <label className="qg-field">
                <span>{t("quizGenerator.questionCountLabel")}: <strong>{questionCount}</strong></span>
                <input
                  type="range"
                  min={5}
                  max={30}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="qg-topics-section">
              <div className="qg-topics-header">
                <span>{t("quizGenerator.topicsLabel")} ({selectedTopicIds.length})</span>
                <div className="qg-search-box">
                  <IonIcon icon={searchOutline} />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t("quizGenerator.searchPlaceholder")}
                  />
                </div>
              </div>
              <div className="qg-topic-chips">
                {filteredTopics.map((tp) => {
                  const active = selectedTopicIds.includes(tp.id_topic);
                  return (
                    <button
                      type="button"
                      key={tp.id_topic}
                      className={`qg-topic-chip ${active ? "selected" : ""}`}
                      onClick={() => toggleTopic(tp.id_topic)}
                      aria-pressed={active}
                    >
                      <IonIcon icon={active ? checkmarkCircleOutline : addCircleOutline} />
                      <span>{tp.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="qg-field qg-prompt-field">
              <span>{t("quizGenerator.customPromptLabel")}</span>
              <textarea
                rows={3}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder={t("quizGenerator.customPromptPlaceholder")}
              />
            </label>

            <button
              type="button"
              className="qg-generate-btn"
              onClick={handleGenerate}
              disabled={isGenerating}
            >
              <IonIcon icon={sparklesOutline} /> {t("quizGenerator.generateBtn")}
            </button>
          </div>

          <div className="qg-card">
            <h2 className="qg-subheading">
              <IonIcon icon={documentTextOutline} /> {t("quizGenerator.savedQuizzes")} ({savedQuizzes.length})
            </h2>
            <div className="qg-saved-list">
              {savedQuizzes.map((qz) => (
                <div key={qz.id_quiz} className="qg-saved-row">
                  <div className="qg-saved-info">
                    <strong>{isEs ? qz.title_es : qz.title_en}</strong>
                    <span>
                      {qz.subject_name} · {qz.topic_name} · {qz.questions?.length || 0} {t("quizGenerator.itemsLabel")}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="qg-preview-btn"
                    onClick={() => handlePreviewSaved(qz)}
                  >
                    <IonIcon icon={eyeOutline} /> {t("quizGenerator.previewBtn")}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {isGenerating && (
          <div className="quiz-loading-overlay" role="dialog" aria-modal="true">
            <div className="quiz-loading-modal">
              <IonIcon icon={sparklesOutline} className="qlm-icon" />
              <h3>{t("quizGenerator.generatingTitle")}</h3>
              <p className="qlm-stage-text">
                {genStage === 1 && t("quizGenerator.step1")}
                {genStage === 2 &&
                  t("quizGenerator.step2", { count: questionCount, grade: selectedGrade })}
                {genStage === 3 && t("quizGenerator.step3")}
              </p>
              <div className="qlm-progress-track">
                <div className="qlm-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
              <span className="qlm-pct">{progressPct}%</span>
            </div>
          </div>
        )}
      </IonContent>

      <IonToast
        isOpen={Boolean(toastMsg)}
        message={toastMsg || ""}
        duration={2800}
        position="top"
        onDidDismiss={() => setToastMsg(null)}
      />
    </IonPage>
  );
};

export default AIQuizGenerator;
