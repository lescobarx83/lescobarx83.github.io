import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  IonContent,
  IonIcon,
  IonPage,
  IonToast,
  useIonRouter,
} from "@ionic/react";
import {
  addOutline,
  checkmarkCircle,
  refreshOutline,
  saveOutline,
  trashOutline,
  ellipseOutline,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";
import ProfessorHeader from "../components/ProfessorHeader";
import { getApiUrl } from "../config/api";
import "./QuizPreview.css";

interface QuizAnswerDraft {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface QuizQuestionDraft {
  id: string;
  text: string;
  topic: string;
  points: number;
  allowMultipleSelection: boolean;
  hint?: string;
  answers: QuizAnswerDraft[];
}

interface GeneratedQuizDraft {
  quizName: string;
  subject: string;
  gradeLevel?: string;
  language?: string;
  topicName?: string;
  questions: QuizQuestionDraft[];
}

const QuizPreview: React.FC = () => {
  const { t } = useTranslation();
  const router = useIonRouter();
  const [quizName, setQuizName] = useState("");
  const [subject, setSubject] = useState("Math");
  const [gradeLevel, setGradeLevel] = useState("7");
  const [topicName, setTopicName] = useState("");
  const [questions, setQuestions] = useState<QuizQuestionDraft[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("generatedQuiz");
      if (!raw) return;
      const parsed: GeneratedQuizDraft = JSON.parse(raw);
      setQuizName(parsed.quizName || "");
      setSubject(parsed.subject || "Math");
      setGradeLevel(parsed.gradeLevel || "7");
      setTopicName(parsed.topicName || parsed.questions?.[0]?.topic || parsed.subject || "Math");
      setQuestions(Array.isArray(parsed.questions) ? parsed.questions : []);
    } catch {
      // ignore corrupted draft
    }
  }, []);

  const totalPoints = useMemo(
    () => questions.reduce((acc, q) => acc + (Number(q.points) || 0), 0),
    [questions]
  );

  // Explicit id argument fixes stale closure bug from ArenAI-main
  const deleteQuestionById = (questionId: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== questionId));
  };

  const updateQuestionField = (
    questionId: string,
    patch: Partial<QuizQuestionDraft>
  ) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, ...patch } : q))
    );
  };

  const updateAnswerText = (questionId: string, answerId: string, text: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? {
              ...q,
              answers: q.answers.map((a) => (a.id === answerId ? { ...a, text } : a)),
            }
          : q
      )
    );
  };

  const toggleCorrectAnswer = (questionId: string, answerId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        return {
          ...q,
          answers: q.answers.map((a) =>
            q.allowMultipleSelection
              ? a.id === answerId
                ? { ...a, isCorrect: !a.isCorrect }
                : a
              : { ...a, isCorrect: a.id === answerId }
          ),
        };
      })
    );
  };

  const handleAddQuestion = () => {
    const uid = `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    setQuestions((prev) => [
      ...prev,
      {
        id: uid,
        text: t("quizPreview.newQuestionDefault"),
        topic: topicName || subject,
        points: 10,
        allowMultipleSelection: false,
        answers: [0, 1, 2, 3].map((i) => ({
          id: `${uid}-a-${i}`,
          text: `${t("quizPreview.answerDefault")} ${i + 1}`,
          isCorrect: i === 0,
        })),
      },
    ]);
  };

  const handleSave = async () => {
    if (!questions.length) return;
    setSaving(true);
    try {
      const resp = await fetch(getApiUrl("/api/quizzes"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizName: quizName.trim() || `${subject} Quiz`,
          subject,
          gradeLevel,
          topicName: topicName || questions[0]?.topic || subject,
          questions,
        }),
      });
      if (!resp.ok) throw new Error("save failed");
      setToastMsg(t("quizPreview.savedToast"));
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = setTimeout(() => {
        router.push("/page/ai-quiz-generator", "none", "push");
      }, 650);
    } catch {
      setToastMsg(t("quizGenerator.errorToast"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <IonPage>
      <ProfessorHeader
        pageTitle={t("quizPreview.title")}
        skipTranslation={true}
        showBackButton={true}
        onBack={() => router.push("/page/ai-quiz-generator", "back", "pop")}
      />

      <IonContent className="quiz-preview-content">
        <div className="preview-container">
          <div className="qp-header-card">
            <div className="qp-title-row">
              <input
                type="text"
                className="qp-name-input"
                value={quizName}
                onChange={(e) => setQuizName(e.target.value)}
                placeholder={t("quizPreview.enterName")}
                aria-label={t("quizPreview.enterName")}
              />
              <span className="qp-points-pill">
                {t("quizPreview.totalPoints")}: {totalPoints}
              </span>
            </div>
            <div className="qp-meta-row">
              <span>{subject}</span>
              <span>·</span>
              <span>{t("quizGenerator.gradeOption", { grade: gradeLevel })}</span>
              <span>·</span>
              <span>{questions.length} {t("quizGenerator.itemsLabel")}</span>
            </div>
          </div>

          {questions.length === 0 ? (
            <div className="qp-question-card" style={{ textAlign: "center", padding: "36px 20px" }}>
              <p style={{ marginBottom: "16px", opacity: 0.85 }}>{t("quizPreview.emptyDraft")}</p>
              <button
                type="button"
                className="qp-primary-btn"
                onClick={() => router.push("/page/ai-quiz-generator", "back", "replace")}
              >
                <IonIcon icon={refreshOutline} /> {t("quizPreview.regenerate")}
              </button>
            </div>
          ) : (
          <div className="qp-questions-list">
            {questions.map((q, idx) => (
              <div key={q.id} className="qp-question-card">
                <div className="qp-q-top">
                  <span className="qp-q-badge">
                    {t("quizPreview.questionLabel")} {idx + 1} · {q.topic}
                  </span>
                  <div className="qp-q-controls">
                    <label className="qp-pts-label">
                      <span>{t("quizPreview.pointsRange")}:</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={q.points}
                        onChange={(e) =>
                          updateQuestionField(q.id, {
                            points: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      className="qp-delete-btn"
                      onClick={() => deleteQuestionById(q.id)}
                      aria-label={t("common.delete", "Delete")}
                    >
                      <IonIcon icon={trashOutline} />
                    </button>
                  </div>
                </div>

                <textarea
                  className="qp-q-input"
                  rows={2}
                  value={q.text}
                  onChange={(e) => updateQuestionField(q.id, { text: e.target.value })}
                  aria-label={t("quizPreview.editQuestion")}
                />

                <div className="qp-answers-grid">
                  {q.answers.map((ans) => (
                    <div
                      key={ans.id}
                      className={`qp-answer-row ${ans.isCorrect ? "is-correct" : ""}`}
                    >
                      <button
                        type="button"
                        className="qp-correct-toggle"
                        onClick={() => toggleCorrectAnswer(q.id, ans.id)}
                        aria-label={t("quizPreview.correctAnswer")}
                        aria-pressed={ans.isCorrect}
                      >
                        <IonIcon icon={ans.isCorrect ? checkmarkCircle : ellipseOutline} />
                      </button>
                      <input
                        type="text"
                        value={ans.text}
                        onChange={(e) => updateAnswerText(q.id, ans.id, e.target.value)}
                        aria-label={t("quizPreview.editAnswer")}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          )}

          <button type="button" className="qp-add-btn" onClick={handleAddQuestion}>
            <IonIcon icon={addOutline} /> {t("quizPreview.addQuestion")}
          </button>

          <div className="preview-footer">
            <button
              type="button"
              className="qp-secondary-btn"
              onClick={() => router.push("/page/ai-quiz-generator", "back", "replace")}
            >
              <IonIcon icon={refreshOutline} /> {t("quizPreview.regenerate")}
            </button>
            <button
              type="button"
              className="qp-primary-btn"
              onClick={handleSave}
              disabled={saving || questions.length === 0}
            >
              <IonIcon icon={saveOutline} /> {t("quizPreview.save")}
            </button>
          </div>
        </div>
      </IonContent>

      <IonToast
        isOpen={Boolean(toastMsg)}
        message={toastMsg || ""}
        duration={2500}
        position="top"
        onDidDismiss={() => setToastMsg(null)}
      />
    </IonPage>
  );
};

export default QuizPreview;
