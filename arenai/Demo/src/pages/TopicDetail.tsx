import React, { useState, useEffect, useCallback } from "react";
import {
  IonPage,
  IonContent,
  IonIcon,
  IonSpinner,
  useIonRouter,
} from "@ionic/react";
import {
  analyticsOutline,
  sparklesOutline,
  bookOutline,
  trendingUpOutline,
} from "ionicons/icons";
import { useParams } from "react-router-dom";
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
import StudentHeader from "../components/StudentHeader";
import TopicConnectionsGraph, {
  TopicRelationNode,
} from "../components/TopicConnectionsGraph";
import PageTransition from "../components/PageTransition";
import { subscribeDbHydration } from "../services/localDb";
import "./TopicDetail.css";

interface TopicHistoryEntry {
  id_class?: number;
  class_name?: string;
  score: number;
  date: string;
}

interface TopicMasteryProfile {
  id_topic: number;
  name: string;
  description: string;
  subject_name: string;
  subject_color?: string;
  permanent_score: number;
  ai_summary: string | null;
  relations: TopicRelationNode[];
  history: TopicHistoryEntry[];
  resources?: Array<{
    id_resource: number;
    title: string;
    resource_type: string;
    summary: string;
    duration_min: number;
  }>;
}

const TopicDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const router = useIonRouter();
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const [data, setData] = useState<TopicMasteryProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [displayedSummary, setDisplayedSummary] = useState("");

  const fetchTopic = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const token = localStorage.getItem("authToken");
      const resp = await fetch(getApiUrl(`/api/topics/${id}`), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) throw new Error("Failed to load topic");
      const json: TopicMasteryProfile = await resp.json();
      setData(json);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id, i18n.language]);

  useEffect(() => {
    fetchTopic();
    return subscribeDbHydration(fetchTopic);
  }, [fetchTopic]);

  useEffect(() => {
    const fullText = data?.ai_summary || t("topicDetail.insightPlaceholder");
    if (prefersReducedMotion) {
      setDisplayedSummary(fullText);
      return;
    }
    setDisplayedSummary("");
    let idx = 0;
    const timer = setInterval(() => {
      idx += 2;
      if (idx >= fullText.length) {
        setDisplayedSummary(fullText);
        clearInterval(timer);
      } else {
        setDisplayedSummary(fullText.slice(0, idx));
      }
    }, 18);
    return () => clearInterval(timer);
  }, [data?.ai_summary, prefersReducedMotion, t]);

  const chartData = data
    ? [
        ...data.history
          .slice()
          .reverse()
          .map((h) => ({
            name: h.date.slice(5),
            score: Math.round(h.score),
          })),
        { name: t("topicDetail.nowLabel"), score: Math.round(data.permanent_score) },
      ]
    : [];

  return (
    <IonPage className="topic-detail-page">
      <StudentHeader
        pageTitle={data?.name || t("topicDetail.pageTitle")}
        skipTranslation={Boolean(data?.name)}
        showNotch={false}
        showBackButton={true}
        onBack={() =>
          router.canGoBack() ? router.goBack() : router.push("/page/student", "back", "pop")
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
                      {t(getSubjectKey(data.subject_name))}
                    </span>
                    <h1 className="td-topic-title">{data.name}</h1>
                    <p className="td-topic-desc">{data.description}</p>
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
                      <span className="td-score-lbl">{t("topicDetail.masteryLabel")}</span>
                    </div>
                  </div>
                </div>

                <div className="td-card">
                  <h2 className="td-card-title">
                    <IonIcon icon={sparklesOutline} />
                    {t("topicDetail.insightTitle")}
                  </h2>
                  <p className="td-ai-text">{displayedSummary}</p>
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
                              <linearGradient id="tdColorScore" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#78B8B0" stopOpacity={0.6} />
                                <stop offset="95%" stopColor="#78B8B0" stopOpacity={0.05} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Area
                              type="monotone"
                              dataKey="score"
                              stroke="#78B8B0"
                              strokeWidth={3}
                              fill="url(#tdColorScore)"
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
                      roleMode="student"
                    />
                  </div>
                </div>

                {data.resources && data.resources.length > 0 && (
                  <div className="td-card">
                    <h2 className="td-card-title">
                      <IonIcon icon={bookOutline} />
                      {t("topicDetail.descriptionTitle")}
                    </h2>
                    <div className="td-resources-list">
                      {data.resources.map((res) => (
                        <div key={res.id_resource} className="td-resource-item">
                          <div className="td-res-header">
                            <strong>{res.title}</strong>
                            <span className="td-res-badge">
                              {res.resource_type} · {res.duration_min} min
                            </span>
                          </div>
                          <p>{res.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </PageTransition>
      </IonContent>
    </IonPage>
  );
};

export default TopicDetail;
