import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { IonIcon } from "@ionic/react";
import { pauseOutline, playOutline, globeOutline, warningOutline } from "ionicons/icons";
import { localDb, subscribeDbHydration } from "../services/localDb";
import { useTheme } from "../context/ThemeContext";
import "./TopicGlobe.css";

export interface TopicGlobeNode {
  id: number;
  name: string;
  subjectName: string;
  score: number;
  gradeLevel: string;
  difficulty: string;
  subjectColor: string;
}

export interface TopicGlobeEdge {
  sourceId: number;
  targetId: number;
  correlation: number;
}

interface TopicGlobeViewProps {
  mode: "student" | "professor";
  selectedSubject: string;
  grade?: string;
  section?: string;
  onTopicClick: (topicId: number) => void;
}

const SUBJECT_COLORS: Record<string, string> = {
  Math: "#0f5449",
  Science: "#1b4332",
  "Social Studies": "#8c5319",
  Spanish: "#6b21a8",
};

// Strictly lazy-loaded — zero static Three.js / R3F / Drei imports in this module
const TopicGlobeCanvas = React.lazy(() => import("./TopicGlobeCanvas"));

function isWebGLAvailable(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const opts = { failIfMajorPerformanceCaveat: false };
    const gl = canvas.getContext("webgl2", opts) || canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts);
    return Boolean(gl);
  } catch {
    return false;
  }
}

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function getScoreColor(score: number): string {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#eab308";
  return "#ef4444";
}

function normalizeSubject(subj: string): string {
  if (subj === "SocialStudies") return "Social Studies";
  return subj || "Math";
}

const TopicGlobeView: React.FC<TopicGlobeViewProps> = ({
  mode,
  selectedSubject,
  grade = "7",
  section = "1",
  onTopicClick,
}) => {
  const { t, i18n } = useTranslation();
  const { isDark } = useTheme();
  const isEs = (i18n.language || "en").startsWith("es");

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const [scope, setScope] = useState<"subject" | "all">("all");
  const [autoRotate, setAutoRotate] = useState<boolean>(() => !prefersReduced);
  const [webglOk, setWebglOk] = useState<boolean>(() => isWebGLAvailable());
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [dbTick, setDbTick] = useState(0);

  useEffect(() => {
    return subscribeDbHydration(() => setDbTick((x) => x + 1));
  }, []);

  const { nodes, edges } = useMemo(() => {
    const db = localDb.getDb();
    const normSubj = normalizeSubject(selectedSubject);
    const allTopics = Array.isArray(db.topics) ? db.topics : [];
    const filteredTopics =
      scope === "all"
        ? allTopics
        : allTopics.filter((tp) => tp.subject_name.toLowerCase() === normSubj.toLowerCase());

    const activeUid = localDb.getActiveUserId();
    const sec = (db.sections || []).find(
      (s) => String(s.grade) === String(grade) && String(s.name) === String(section)
    );
    const enrolledIds = sec
      ? (db.userSections || [])
          .filter((l) => Number(l.id_section) === Number(sec.id_section) && l.role_in_section === "student")
          .map((l) => Number(l.id_user))
      : [];
    const cohortIds = enrolledIds.length
      ? enrolledIds
      : (db.users || []).filter((u) => u.role === "student").map((u) => u.id_user);

    const resolveScore = (topicId: number, topicNameEn: string): number => {
      if (mode === "student") {
        const rows = db.studentProgressMap?.[String(activeUid)] || [];
        const hit = rows.find(
          (r) =>
            (Number(r.id_topic) === Number(topicId) ||
              r.topic_name.toLowerCase() === topicNameEn.toLowerCase()) &&
            r.score !== null
        );
        return hit ? Math.round(Number(hit.score)) : 70;
      }
      const vals: number[] = [];
      cohortIds.forEach((uid) => {
        const hit = (db.studentProgressMap?.[String(uid)] || []).find(
          (r) =>
            (Number(r.id_topic) === Number(topicId) ||
              r.topic_name.toLowerCase() === topicNameEn.toLowerCase()) &&
            r.score !== null
        );
        if (hit) vals.push(Number(hit.score));
      });
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 74;
    };

    const builtNodes: TopicGlobeNode[] = filteredTopics.map((tp) => ({
      id: Number(tp.id_topic),
      name: isEs ? tp.name_es : tp.name_en,
      subjectName: tp.subject_name,
      score: resolveScore(tp.id_topic, tp.name_en),
      gradeLevel: tp.grade_level,
      difficulty: tp.difficulty,
      subjectColor: SUBJECT_COLORS[tp.subject_name] || "#0f5449",
    }));

    const idSet = new Set(builtNodes.map((n) => n.id));
    const rels = localDb.getEnrichedTopicRelations();
    const builtEdges: TopicGlobeEdge[] = rels
      .filter((r) => idSet.has(Number(r.id_father_topic)) && idSet.has(Number(r.id_son_topic)))
      .map((r) => ({
        sourceId: Number(r.id_father_topic),
        targetId: Number(r.id_son_topic),
        correlation: Number(r.correlation_coefficient) || 0.7,
      }));

    return { nodes: builtNodes, edges: builtEdges };
  }, [selectedSubject, scope, mode, grade, section, isEs, dbTick]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  );

  const handleContextLost = useCallback(() => {
    setWebglOk(false);
  }, []);

  const renderConstellationFallback = () => {
    const cx = 210;
    const cy = 150;
    const rx = 155;
    const ry = 105;
    const pos = new Map<number, { x: number; y: number }>();
    nodes.forEach((n, idx) => {
      const angle = (idx / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
      const ringScale = idx % 2 === 0 ? 1 : 0.64;
      pos.set(n.id, {
        x: cx + Math.cos(angle) * rx * ringScale,
        y: cy + Math.sin(angle) * ry * ringScale,
      });
    });

    return (
      <div className="tg-fallback-box" role="region" aria-label={t("topicGlobe.webglFallbackTitle")}>
        <div className="tg-fallback-banner">
          <IonIcon icon={warningOutline} />
          <div>
            <strong>{t("topicGlobe.webglFallbackTitle")}</strong>
            <p>{t("topicGlobe.webglFallbackDesc")}</p>
          </div>
        </div>
        <svg viewBox="0 0 420 300" className="tg-fallback-svg" role="img" aria-label={t("topicGlobe.webglFallbackTitle")}>
          {edges.map((e, i) => {
            const p1 = pos.get(e.sourceId);
            const p2 = pos.get(e.targetId);
            if (!p1 || !p2) return null;
            return (
              <line
                key={i}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={isDark ? "#94a3b8" : "#64748b"}
                strokeOpacity={0.45}
                strokeWidth={1.5}
              />
            );
          })}
          {nodes.map((node) => {
            const p = pos.get(node.id);
            if (!p) return null;
            const color = getScoreColor(node.score);
            return (
              <g
                key={node.id}
                transform={`translate(${p.x}, ${p.y})`}
                className="tg-fallback-node"
                role="button"
                tabIndex={0}
                aria-label={`${node.name} (${node.score}%)`}
                onClick={() => {
                  setSelectedNodeId(node.id);
                  onTopicClick(node.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedNodeId(node.id);
                    onTopicClick(node.id);
                  }
                }}
              >
                <circle r={selectedNodeId === node.id ? 14 : 11} fill={color} stroke="#fff" strokeWidth={2} />
                <text y={22} textAnchor="middle" className="tg-fallback-label">
                  {node.name.length > 14 ? `${node.name.slice(0, 12)}…` : node.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div className="topic-globe-wrapper">
      <div className="tg-toolbar">
        <div className="tg-scope-group" role="group" aria-label={t("topicGlobe.toggle3D")}>
          <button
            type="button"
            className={`tg-pill-btn ${scope === "all" ? "active" : ""}`}
            onClick={() => setScope("all")}
            aria-pressed={scope === "all"}
          >
            <IonIcon icon={globeOutline} /> {t("topicGlobe.scopeAll")}
          </button>
          <button
            type="button"
            className={`tg-pill-btn ${scope === "subject" ? "active" : ""}`}
            onClick={() => setScope("subject")}
            aria-pressed={scope === "subject"}
          >
            {t("topicGlobe.scopeSubject")}
          </button>
        </div>

        {webglOk && (
          <button
            type="button"
            className="tg-pill-btn"
            onClick={() => setAutoRotate((r) => !r)}
            aria-pressed={!autoRotate}
          >
            <IonIcon icon={autoRotate ? pauseOutline : playOutline} />{" "}
            {autoRotate ? t("topicGlobe.pause") : t("topicGlobe.rotate")}
          </button>
        )}
      </div>

      <div className="tg-stage">
        {webglOk ? (
          <WebGLErrorBoundary fallback={renderConstellationFallback()}>
            <Suspense
              fallback={
                <div className="tg-loading-state">
                  <IonIcon icon={globeOutline} />
                  <span>{t("topicGlobe.loading")}</span>
                </div>
              }
            >
              <TopicGlobeCanvas
                nodes={nodes}
                edges={edges}
                autoRotate={autoRotate}
                selectedNodeId={selectedNodeId}
                isDark={isDark}
                onSelectNode={(id) => setSelectedNodeId(id)}
                onTopicClick={onTopicClick}
                onUserInteract={() => setAutoRotate(false)}
                onContextLost={handleContextLost}
              />
            </Suspense>
          </WebGLErrorBoundary>
        ) : (
          renderConstellationFallback()
        )}

        <div className="tg-legend" aria-label={t("topicGlobe.legendTitle")}>
          <span className="tg-legend-title">{t("topicGlobe.legendTitle")}</span>
          <span className="tg-legend-item">
            <i style={{ background: "#22c55e" }} /> {t("topicGlobe.excellent")}
          </span>
          <span className="tg-legend-item">
            <i style={{ background: "#eab308" }} /> {t("topicGlobe.regular")}
          </span>
          <span className="tg-legend-item">
            <i style={{ background: "#ef4444" }} /> {t("topicGlobe.needsFocus")}
          </span>
        </div>
      </div>

      {selectedNode && (
        <div className="tg-selected-bar">
          <div>
            <strong>{selectedNode.name}</strong>
            <span>
              {" "}
              · {t("topicGlobe.selectedScore", { score: selectedNode.score })}
            </span>
          </div>
          <button
            type="button"
            className="tg-open-btn"
            onClick={() => onTopicClick(selectedNode.id)}
          >
            {t("topicGlobe.openTopic")}
          </button>
        </div>
      )}

      <p className="tg-instructions">{t("topicGlobe.instructions")}</p>

      {/* Keyboard-accessible topic focus bar */}
      <div className="tg-chip-bar" role="list">
        {nodes.map((node) => (
          <button
            type="button"
            role="listitem"
            key={node.id}
            className={`tg-topic-chip ${selectedNodeId === node.id ? "selected" : ""}`}
            onClick={() => {
              setSelectedNodeId(node.id);
              onTopicClick(node.id);
            }}
          >
            <i className="tg-chip-dot" style={{ background: getScoreColor(node.score) }} />
            <span>{node.name}</span>
            <strong>{node.score}%</strong>
          </button>
        ))}
      </div>
    </div>
  );
};

export default TopicGlobeView;
