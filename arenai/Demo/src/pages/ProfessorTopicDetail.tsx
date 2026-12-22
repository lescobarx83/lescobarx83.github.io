import React, { useState, useEffect, useCallback } from "react";
import { IonPage, IonContent, IonIcon, IonSpinner, useIonRouter } from "@ionic/react";
import {
  analyticsOutline,
  sparklesOutline,
  trendingUpOutline,
  peopleOutline,
} from "ionicons/icons";
import { useParams, useLocation } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useTranslation } from "react-i18next";
import { getApiUrl } from "../config/api";
import { getSubjectKey } from "../utils/subjectUtils";
import ProfessorHeader from "../components/ProfessorHeader";
import TopicConnectionsGraph, {
  TopicRelationNode,
} from "../components/TopicConnectionsGraph";
import PageTransition from "../components/PageTransition";
import { subscribeDbHydration } from "../services/localDb";
import "./TopicDetail.css";

interface ClassTopicProfile {
  id_topic: number;
  name: string;
  description: string;
  subject_name: string;
  subject_color?: string;
  permanent_score: number;
  session_score?: number | null;
  student_count?: number;
  ai_summary: string | null;
  relations: TopicRelationNode[];
  history: Array<{ id_class?: number; class_name?: string; score: number; date: string }>;
}

const ProfessorTopicDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const router = useIonRouter();
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const search = new URLSearchParams(location.search);
  const grade = search.get("grade") || "7";
  const section = search.get("section") || search.get("sectionNumber") || "1";
  const classId = search.get("classId") || "";

  const [data, setData] = useState<ClassTopicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchClassTopic = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const qs = new URLSearchParams({
        grade,
        sectionNumber: section,
        ...(classId ? { classId } : {}),
      });
      const token = localStorage.getItem("authToken");
      const resp = await fetch(
        getApiUrl(`/api/topics/class/${id}?${qs.toString()}`),
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (!resp.ok) throw new Error("Failed to load class topic");
      setData(await resp.json());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id, grade, section, classId, i18n.language]);

  useEffect(() => {
    fetchClassTopic();
    return subscribeDbHydration(fetchClassTopic);
  }, [fetchClassTopic]);

  const chartData = data
    ? [
        ...data.history
          .slice()
          .reverse()
          .map((h) => ({ name: h.date.slice(5), score: Math.round(h.score) })),
        { name: t("topicDetail.nowLabel"), score: Math.round(data.permanent_score) },
      ]
    : [];

  const queryForLinks = `grade=${encodeURIComponent(grade)}&section=${encodeURIComponent(section)}`;

  return (
    <IonPage className="topic-detail-page">
      <ProfessorHeader
        pageTitle={data?.name || t("topicDetail.pageTitle")}
        skipTranslation={Boolean(data?.name)}
        showBackButton={true}
        onBack={() =>
          router.canGoBack() ? router.goBack() : router.push("/page/professor", "back", "pop")
        }
      />

      <IonContent className="td-content">
        <PageTransition variant="fade">
          <div className="td-scroll-container">
            {loading ? (
              <div className="td-state-box">
                <IonSpinner name="crescent" />
                <p>{t("topicDetail.loading")}</p>
              </div>
            ) : error || !data ? (
              <div className="td-state-box">
                <p>{t("topicDetail.error")}</p>
              </div>
            ) : (
              <>
                <div className="td-hero-card">
                  <div className="td-hero-left">
                    <span
                      className="td-subject-pill"
                      style={{
                        backgroundColor: data.subject_color || "var(--ion-color-primary)",
                      }}
                    >
                      {t(getSubjectKey(data.subject_name))} · {grade}-{section}
                    </span>
                    <h1 className="td-topic-title">{data.name}</h1>
                    <p className="td-topic-desc">{data.description}</p>
                    {typeof data.student_count === "number" && (
                      <div className="td-meta-inline">
                        <IonIcon icon={peopleOutline} />
                        <span>
                          {data.student_count} {t("professor.sidebar.students")}
                        </span>
                      </div>
                    )}
                  </div>
                  <div
                    className="td-score-ring"
                    style={
                      {
                        "--td-pct": `${Math.round(data.permanent_score)}%`,
                        "--td-col":
                          data.permanent_score >= 80
                            ? "#10b981"
                            : data.permanent_score >= 60
                              ? "#fbbf24"
                              : "#f43f5e",
                      } as React.CSSProperties
                    }
                  >
                    <div className="td-score-inner">
                      <span className="td-score-val">{Math.round(data.permanent_score)}%</span>
                      <span className="td-score-lbl">{t("topicDetail.permanentMastery")}</span>
                    </div>
                  </div>
                </div>

                <div className="td-card">
                  <h2 className="td-card-title">
                    <IonIcon icon={sparklesOutline} />
                    {t("topicDetail.insightTitle")}
                  </h2>
                  <p className="td-ai-text">{data.ai_summary || t("topicDetail.insightPlaceholder")}</p>
                </div>

                <div className="td-grid-2">
                  <div className="td-card">
                    <h2 className="td-card-title">
                      <IonIcon icon={trendingUpOutline} />
                      {t("topicDetail.historyTitle")}
                    </h2>
                    {chartData.length > 1 ? (
                      <div className="td-chart-box">
                        <ResponsiveContainer width="100%" height={240} minWidth={240} minHeight={220}>
                          <AreaChart data={chartData}>
                            <defs>
                              <linearGradient id="tdProfScore" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.55} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.04} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Area
                              type="monotone"
                              dataKey="score"
                              stroke="#3b82f6"
                              strokeWidth={3}
                              fill="url(#tdProfScore)"
                              isAnimationActive={!prefersReducedMotion}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <p className="td-empty-note">{t("topicDetail.noHistoryYet")}</p>
                    )}
                  </div>

                  <div className="td-card">
                    <h2 className="td-card-title">
                      <IonIcon icon={analyticsOutline} />
                      {t("topicDetail.connectionsTitle")}
                    </h2>
                    <TopicConnectionsGraph
                      heroName={data.name}
                      heroScore={data.permanent_score}
                      relations={data.relations}
                      subjectColor={data.subject_color}
                      roleMode="professor"
                      queryString={queryForLinks}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </PageTransition>
      </IonContent>
    </IonPage>
  );
};

export default ProfessorTopicDetail;
