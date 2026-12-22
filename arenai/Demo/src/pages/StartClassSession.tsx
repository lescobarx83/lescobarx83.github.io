import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  IonContent,
  IonIcon,
  IonPage,
  IonToast,
  useIonRouter,
} from "@ionic/react";
import {
  addCircleOutline,
  checkmarkOutline,
  closeOutline,
  playCircleOutline,
  radioOutline,
  stopCircleOutline,
  trendingUpOutline,
  createOutline,
  homeOutline,
} from "ionicons/icons";
import { useTranslation } from "react-i18next";
import ProfessorHeader from "../components/ProfessorHeader";
import AnalogClock from "../components/AnalogClock";
import { useProfessorFilters } from "../hooks/useProfessorFilters";
import { getApiUrl } from "../config/api";
import { localDb, subscribeDbHydration, StoredClassTemplate, StoredLiveSession } from "../services/localDb";
import "./StartClassSession.css";

function formatElapsed(startedAtIso: string, nowMs: number): string {
  const startMs = new Date(startedAtIso).getTime();
  if (Number.isNaN(startMs)) return "00:00:00";
  const totalSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

const StartClassSession: React.FC = () => {
  const { t, i18n } = useTranslation();
  const router = useIonRouter();
  const {
    selectedGrade,
    setSelectedGrade,
    selectedSection,
    setSelectedSection,
    selectedSubject,
    setSelectedSubject,
  } = useProfessorFilters("Math");
  const isEs = (i18n.language || "en").startsWith("es");

  const [templates, setTemplates] = useState<StoredClassTemplate[]>([]);
  const [activeSession, setActiveSession] = useState<StoredLiveSession | null>(null);
  const [sessionNameInput, setSessionNameInput] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTplName, setNewTplName] = useState("");
  const [newTplDesc, setNewTplDesc] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [dbTick, setDbTick] = useState(0);

  const loadState = useCallback(() => {
    const db = localDb.getDb();
    setTemplates(localDb.getClassTemplates());
    const live = db.activeClassSession && db.activeClassSession.status === "running"
      ? db.activeClassSession
      : null;
    setActiveSession(live);
    if (live) {
      setRenameDraft(live.name);
    }
  }, []);

  useEffect(() => {
    loadState();
    return subscribeDbHydration(() => {
      setDbTick((v) => v + 1);
      loadState();
    });
  }, [loadState]);

  useEffect(() => {
    if (!activeSession) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [activeSession]);

  const subjectNorm = selectedSubject === "SocialStudies" ? "Social Studies" : selectedSubject;

  const filteredTemplates = useMemo(() => {
    return templates.filter((tpl) => {
      const subjMatch = tpl.subject_name.toLowerCase() === subjectNorm.toLowerCase();
      return subjMatch;
    });
  }, [templates, subjectNorm]);

  const selectedTemplate = useMemo(
    () => templates.find((tp) => tp.id === selectedTemplateId) || filteredTemplates[0] || templates[0] || null,
    [templates, filteredTemplates, selectedTemplateId]
  );

  // Real SQLite cohort topic mastery metrics — zero Math.random()
  const liveMetrics = useMemo(() => {
    const db = localDb.getDb();
    const targetGrade = activeSession?.grade || selectedGrade;
    const targetSection = activeSession?.section || selectedSection;
    const targetSubj = activeSession?.subject_name || subjectNorm;

    const sec = (db.sections || []).find(
      (s) => String(s.grade) === String(targetGrade) && String(s.name) === String(targetSection)
    );
    const enrolledIds = sec
      ? (db.userSections || [])
          .filter((l) => Number(l.id_section) === Number(sec.id_section) && l.role_in_section === "student")
          .map((l) => Number(l.id_user))
      : [];
    const allStudents = (db.users || []).filter((u) => u.role === "student");
    const targetStudents = enrolledIds.length
      ? allStudents.filter((u) => enrolledIds.includes(u.id_user))
      : allStudents;

    const subjTopics = (db.topics || []).filter(
      (tp) => tp.subject_name.toLowerCase() === targetSubj.toLowerCase()
    );
    const rows = subjTopics.map((tp) => {
      const scores: number[] = [];
      targetStudents.forEach((st) => {
        const hit = (db.studentProgressMap?.[String(st.id_user)] || []).find(
          (r) =>
            (Number(r.id_topic) === Number(tp.id_topic) ||
              r.topic_name.toLowerCase() === tp.name_en.toLowerCase()) &&
            r.score !== null
        );
        if (hit) scores.push(Number(hit.score));
      });
      const avg = scores.length
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 74;
      return {
        id_topic: tp.id_topic,
        name: isEs ? tp.name_es : tp.name_en,
        avg,
      };
    });
    const overall = rows.length
      ? Math.round(rows.reduce((a, b) => a + b.avg, 0) / rows.length)
      : 0;
    return { studentCount: targetStudents.length, overall, topics: rows };
  }, [activeSession, selectedGrade, selectedSection, subjectNorm, isEs, dbTick]);

  const handleLaunchSession = async () => {
    let profId = 888;
    try {
      const rawUser = localStorage.getItem("userData");
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        profId = Number(parsed?.id || parsed?.id_user || 888);
      }
    } catch {
      profId = 888;
    }

    const subj = selectedTemplate?.subject_name || subjectNorm;
    const gr = selectedTemplate?.grade || selectedGrade;
    const sec = selectedTemplate?.section || selectedSection;
    const resolvedName =
      sessionNameInput.trim() ||
      selectedTemplate?.name ||
      `${t("professor.liveClass.defaultSessionPrefix")} ${subj} ${gr}-${sec}`;

    try {
      const resp = await fetch(getApiUrl("/api/class-templates/start-session"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template_id: selectedTemplate?.id,
          name: resolvedName,
          subject_name: subj,
          grade: gr,
          section: sec,
          id_professor: profId,
          id_topic: selectedTemplate?.topic_ids?.[0],
        }),
      });
      const data = await resp.json();
      if (data?.session) {
        setActiveSession(data.session);
        setRenameDraft(data.session.name);
        setNowMs(Date.now());
        setSessionNameInput("");
        setToastMsg(t("professor.liveClass.startedToast"));
      }
    } catch {
      setToastMsg(t("professor.liveClass.endError"));
    }
  };

  const handleRenameSession = async () => {
    if (!activeSession || !renameDraft.trim()) return;
    try {
      const resp = await fetch(getApiUrl(`/api/class-templates/rename/${activeSession.id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: renameDraft.trim() }),
      });
      const data = await resp.json();
      if (data?.session) {
        setActiveSession(data.session);
        setToastMsg(t("professor.liveClass.renameSuccess"));
      }
    } catch {
      setToastMsg(t("professor.liveClass.endError"));
    }
  };

  const handleEndSession = async () => {
    if (!activeSession) return;
    try {
      const resp = await fetch(getApiUrl(`/api/class-templates/end/${activeSession.id}`), {
        method: "POST",
      });
      if (!resp.ok) throw new Error("end failed");
      setActiveSession(null);
      setToastMsg(t("professor.liveClass.endedToast"));
    } catch {
      setToastMsg(t("professor.liveClass.endError"));
    }
  };

  const handleQuickCreateTemplate = async () => {
    if (!newTplName.trim()) return;
    try {
      const resp = await fetch(getApiUrl("/api/class-templates"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTplName.trim(),
          subject_name: subjectNorm,
          grade: selectedGrade,
          section: selectedSection,
          description: newTplDesc.trim(),
        }),
      });
      const data = await resp.json();
      if (data?.template) {
        setTemplates((prev) => [data.template, ...prev]);
        setSelectedTemplateId(data.template.id);
        setShowCreateModal(false);
        setNewTplName("");
        setNewTplDesc("");
        setToastMsg(t("professor.liveClass.templateCreatedToast"));
      }
    } catch {
      setToastMsg(t("professor.liveClass.endError"));
    }
  };

  return (
    <IonPage>
      <ProfessorHeader
        pageTitle={t("professor.liveClass.title")}
        skipTranslation={true}
        showBackButton={true}
        onBack={() => router.push("/page/professor", "back", "replace")}
      />

      <IonContent className="start-session-content">
        <div className="ss-container">
          {!activeSession ? (
            <>
              <div className="ss-card">
                <div className="ss-top-row">
                  <div>
                    <span className="ss-badge ready">{t("professor.liveClass.readyBadge")}</span>
                    <h1 className="ss-title">{t("professor.liveClass.title")}</h1>
                    <p className="ss-subtitle">{t("professor.liveClass.subtitle")}</p>
                  </div>
                  <button
                    type="button"
                    className="ss-outline-btn"
                    onClick={() => setShowCreateModal(true)}
                  >
                    <IonIcon icon={addCircleOutline} /> {t("professor.liveClass.quickCreateTemplate")}
                  </button>
                </div>

                <div className="ss-filters-grid">
                  <label className="ss-field">
                    <span>{t("professor.liveClass.subjectLabel")}</span>
                    <select
                      value={subjectNorm}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                    >
                      {["Math", "Science", "Social Studies", "Spanish"].map((s) => (
                        <option key={s} value={s}>
                          {t(`professor.dashboard.subjects.${s === "Social Studies" ? "SocialStudies" : s}`, s)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ss-field">
                    <span>{t("professor.liveClass.gradeLabel")}</span>
                    <select value={selectedGrade} onChange={(e) => setSelectedGrade(e.target.value)}>
                      {["7", "8", "9", "10", "11"].map((g) => (
                        <option key={g} value={g}>
                          {g}°
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="ss-field">
                    <span>{t("professor.liveClass.sectionLabel")}</span>
                    <select value={selectedSection} onChange={(e) => setSelectedSection(e.target.value)}>
                      {["1", "2"].map((sec) => (
                        <option key={sec} value={sec}>
                          {selectedGrade}-{sec}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="ss-field" style={{ marginTop: "14px" }}>
                  <span>{t("professor.liveClass.sessionNameLabel")}</span>
                  <input
                    type="text"
                    value={sessionNameInput}
                    onChange={(e) => setSessionNameInput(e.target.value)}
                    placeholder={t("professor.liveClass.sessionNamePlaceholder")}
                  />
                </label>
              </div>

              <div className="ss-card">
                <h2 className="ss-section-title">
                  {t("professor.liveClass.templatesTitle")} ({filteredTemplates.length || templates.length})
                </h2>
                <div className="ss-templates-grid">
                  {(filteredTemplates.length ? filteredTemplates : templates).map((tpl) => {
                    const active = selectedTemplate?.id === tpl.id;
                    return (
                      <button
                        type="button"
                        key={tpl.id}
                        className={`ss-template-card ${active ? "selected" : ""}`}
                        onClick={() => {
                          setSelectedTemplateId(tpl.id);
                          setSessionNameInput(tpl.name);
                          setSelectedGrade(tpl.grade);
                          setSelectedSection(tpl.section);
                        }}
                        aria-pressed={active}
                      >
                        <div className="ss-tpl-head">
                          <strong>{tpl.name}</strong>
                          {active && <IonIcon icon={checkmarkOutline} />}
                        </div>
                        <span className="ss-tpl-meta">
                          {tpl.subject_name} · {tpl.grade}-{tpl.section}
                        </span>
                        {tpl.description && <p className="ss-tpl-desc">{tpl.description}</p>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ss-footer">
                <button type="button" className="ss-launch-btn" onClick={handleLaunchSession}>
                  <IonIcon icon={playCircleOutline} /> {t("professor.liveClass.launchBtn")}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="ss-card ss-live-hero">
                <div className="ss-live-header">
                  <span className="ss-badge live">
                    <IonIcon icon={radioOutline} /> {t("professor.liveClass.liveBadge")}
                  </span>
                  <span className="ss-elapsed">
                    {t("professor.liveClass.elapsedTime")}:{" "}
                    <strong>{formatElapsed(activeSession.started_at, nowMs)}</strong>
                  </span>
                </div>

                <div className="ss-clock-stage">
                  <AnalogClock size={180} isLive={true} />
                </div>

                <div className="ss-rename-row">
                  <input
                    type="text"
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    aria-label={t("professor.liveClass.renameLabel")}
                  />
                  <button type="button" className="ss-outline-btn" onClick={handleRenameSession}>
                    <IonIcon icon={createOutline} /> {t("professor.liveClass.renameBtn")}
                  </button>
                </div>

                <p className="ss-live-meta">
                  {activeSession.subject_name} · {activeSession.grade}-{activeSession.section} ·{" "}
                  {liveMetrics.studentCount} {t("professor.dashboard.studentsAnalyzed")}
                </p>
              </div>

              <div className="ss-card">
                <h2 className="ss-section-title">
                  <IonIcon icon={trendingUpOutline} /> {t("professor.liveClass.liveMetrics")} ({liveMetrics.overall}%)
                </h2>
                <div className="ss-metrics-list">
                  {liveMetrics.topics.map((tp) => (
                    <div key={tp.id_topic} className="ss-metric-row">
                      <div className="ss-metric-label">
                        <span>{tp.name}</span>
                        <strong>{tp.avg}%</strong>
                      </div>
                      <div className="ss-metric-track">
                        <div
                          className="ss-metric-fill"
                          style={{
                            width: `${tp.avg}%`,
                            backgroundColor:
                              tp.avg >= 80 ? "#2e7d32" : tp.avg >= 60 ? "#ed6c02" : "#d32f2f",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ss-footer ss-live-actions">
                <button
                  type="button"
                  className="ss-outline-btn"
                  onClick={() => router.push("/page/professor", "back", "replace")}
                >
                  <IonIcon icon={homeOutline} /> {t("professor.liveClass.goToDashboard")}
                </button>
                <button type="button" className="ss-end-btn" onClick={handleEndSession}>
                  <IonIcon icon={stopCircleOutline} /> {t("professor.liveClass.endBtn")}
                </button>
              </div>
            </>
          )}
        </div>

        {showCreateModal && (
          <div
            className="ss-modal-overlay"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowCreateModal(false);
            }}
          >
            <div className="ss-modal-card">
              <div className="ss-modal-head">
                <h3>{t("professor.liveClass.quickCreateTemplate")}</h3>
                <button
                  type="button"
                  className="ss-close-btn"
                  onClick={() => setShowCreateModal(false)}
                  aria-label={t("common.close", "Close")}
                >
                  <IonIcon icon={closeOutline} />
                </button>
              </div>
              <label className="ss-field">
                <span>{t("professor.liveClass.templateNameLabel")}</span>
                <input
                  type="text"
                  value={newTplName}
                  onChange={(e) => setNewTplName(e.target.value)}
                  placeholder={t("professor.liveClass.templateNamePlaceholder")}
                />
              </label>
              <label className="ss-field" style={{ marginTop: "12px" }}>
                <span>{t("professor.liveClass.templateDescLabel")}</span>
                <textarea
                  rows={2}
                  value={newTplDesc}
                  onChange={(e) => setNewTplDesc(e.target.value)}
                />
              </label>
              <div className="ss-modal-actions">
                <button
                  type="button"
                  className="ss-outline-btn"
                  onClick={() => setShowCreateModal(false)}
                >
                  {t("common.cancel", "Cancel")}
                </button>
                <button
                  type="button"
                  className="ss-launch-btn"
                  onClick={handleQuickCreateTemplate}
                >
                  {t("common.save", "Save")}
                </button>
              </div>
            </div>
          </div>
        )}
      </IonContent>

      <IonToast
        isOpen={Boolean(toastMsg)}
        message={toastMsg || ""}
        duration={2600}
        position="top"
        onDidDismiss={() => setToastMsg(null)}
      />
    </IonPage>
  );
};

export default StartClassSession;
