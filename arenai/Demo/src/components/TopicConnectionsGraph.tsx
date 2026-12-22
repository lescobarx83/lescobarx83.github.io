import React, { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useIonRouter } from "@ionic/react";
import { useTranslation } from "react-i18next";
import "./TopicConnectionsGraph.css";

export interface TopicRelationNode {
  id_topic: number;
  name: string;
  type: "father" | "son";
  correlation_coefficient: number | null;
  score: number | null;
  subject_color?: string;
}

interface TopicConnectionsGraphProps {
  heroName: string;
  heroScore: number;
  relations: TopicRelationNode[];
  subjectColor?: string;
  roleMode?: "student" | "professor";
  queryString?: string;
}

const getMasteryColor = (score: number | null) => {
  if (score === null || score === undefined) return "#94a3b8";
  if (score >= 85) return "#10b981";
  if (score >= 70) return "#34d399";
  if (score >= 55) return "#fbbf24";
  if (score >= 40) return "#fcd34d";
  return "#f43f5e";
};

const TopicConnectionsGraph: React.FC<TopicConnectionsGraphProps> = ({
  heroName,
  heroScore,
  relations,
  subjectColor,
  roleMode = "student",
  queryString = "",
}) => {
  const router = useIonRouter();
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const fathers = useMemo(
    () => relations.filter((r) => r.type === "father"),
    [relations]
  );
  const sons = useMemo(
    () => relations.filter((r) => r.type === "son"),
    [relations]
  );

  const width = 420;
  const height = 480;
  const heroX = width / 2;
  const heroY = height / 2;
  const heroRadius = 50;
  const satelliteRadius = 26;
  const heroColor = getMasteryColor(heroScore);

  const getSatelliteX = (count: number, index: number) => {
    const padding = 64;
    if (count <= 1) return heroX;
    const span = width - padding * 2;
    return padding + (span / (count - 1)) * index;
  };

  const getSatelliteY = (type: "father" | "son", index: number) => {
    const baseMargin = 86;
    const stagger = index % 2 === 0 ? 0 : 42;
    return type === "father" ? baseMargin + stagger : height - baseMargin - stagger;
  };

  const navigateToTopic = (idTopic: number) => {
    if (roleMode === "professor") {
      router.push(
        `/page/class-topic/${idTopic}${queryString ? `?${queryString}` : ""}`,
        "forward",
        "push"
      );
    } else {
      router.push(`/page/topic/${idTopic}`, "forward", "push");
    }
  };

  return (
    <div className="tc-graph-wrapper">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="tc-svg-canvas"
        role="img"
        aria-label={t("topicDetail.connectionsTitle")}
      >
        <defs>
          <filter id="tc-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {fathers.map((rel, idx) => (
            <linearGradient
              key={`gf-${rel.id_topic}`}
              id={`tc-grad-f-${idx}`}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor={getMasteryColor(rel.score)} />
              <stop offset="100%" stopColor={heroColor} />
            </linearGradient>
          ))}
          {sons.map((rel, idx) => (
            <linearGradient
              key={`gs-${rel.id_topic}`}
              id={`tc-grad-s-${idx}`}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor={heroColor} />
              <stop offset="100%" stopColor={getMasteryColor(rel.score)} />
            </linearGradient>
          ))}
        </defs>

        {/* Father edges (Prerequisites -> Hero) */}
        {fathers.map((rel, idx) => {
          const sx = getSatelliteX(fathers.length, idx);
          const sy = getSatelliteY("father", idx);
          const strength = Math.max(0.35, Math.min(1, rel.correlation_coefficient ?? 0.72));
          const strokeWidth = 3 + strength * 9;
          const opacity = 0.35 + strength * 0.55;
          return (
            <g key={`ef-${rel.id_topic}`}>
              <motion.line
                x1={sx}
                y1={sy}
                x2={heroX}
                y2={heroY}
                stroke={`url(#tc-grad-f-${idx})`}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                filter={strength > 0.78 ? "url(#tc-glow)" : undefined}
                initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.7, delay: idx * 0.08 }}
              />
              {!prefersReducedMotion && (
                <motion.line
                  x1={sx}
                  y1={sy}
                  x2={heroX}
                  y2={heroY}
                  stroke="#ffffff"
                  strokeWidth={2}
                  strokeDasharray="8 18"
                  strokeOpacity={0.75}
                  initial={{ strokeDashoffset: 26 }}
                  animate={{ strokeDashoffset: -26 }}
                  transition={{
                    repeat: Infinity,
                    duration: Math.max(1.1, 2.2 - strength),
                    ease: "linear",
                  }}
                />
              )}
            </g>
          );
        })}

        {/* Son edges (Hero -> Next Steps) */}
        {sons.map((rel, idx) => {
          const sx = getSatelliteX(sons.length, idx);
          const sy = getSatelliteY("son", idx);
          const strength = Math.max(0.35, Math.min(1, rel.correlation_coefficient ?? 0.72));
          const strokeWidth = 3 + strength * 9;
          const opacity = 0.35 + strength * 0.55;
          return (
            <g key={`es-${rel.id_topic}`}>
              <motion.line
                x1={heroX}
                y1={heroY}
                x2={sx}
                y2={sy}
                stroke={`url(#tc-grad-s-${idx})`}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                filter={strength > 0.78 ? "url(#tc-glow)" : undefined}
                initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.7, delay: idx * 0.08 }}
              />
              {!prefersReducedMotion && (
                <motion.line
                  x1={heroX}
                  y1={heroY}
                  x2={sx}
                  y2={sy}
                  stroke="#ffffff"
                  strokeWidth={2}
                  strokeDasharray="8 18"
                  strokeOpacity={0.75}
                  initial={{ strokeDashoffset: 0 }}
                  animate={{ strokeDashoffset: -26 }}
                  transition={{
                    repeat: Infinity,
                    duration: Math.max(1.1, 2.2 - strength),
                    ease: "linear",
                  }}
                />
              )}
            </g>
          );
        })}

        {/* Satellite Father Nodes */}
        {fathers.map((rel, idx) => {
          const sx = getSatelliteX(fathers.length, idx);
          const sy = getSatelliteY("father", idx);
          const col = getMasteryColor(rel.score);
          return (
            <g
              key={`nf-${rel.id_topic}`}
              className="tc-node-clickable"
              role="button"
              tabIndex={0}
              aria-label={`${rel.name} (${rel.score ?? "—"}%)`}
              onClick={() => navigateToTopic(rel.id_topic)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigateToTopic(rel.id_topic);
                }
              }}
            >
              <motion.circle
                cx={sx}
                cy={sy}
                r={satelliteRadius}
                fill={col}
                stroke="#ffffff"
                strokeWidth={3}
                initial={prefersReducedMotion ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.35, delay: 0.15 + idx * 0.06 }}
              />
              <text x={sx} y={sy + 4} textAnchor="middle" className="tc-score-text">
                {rel.score !== null ? `${Math.round(rel.score)}%` : "—"}
              </text>
              <foreignObject x={sx - 66} y={sy - 64} width={132} height={36}>
                <div className="tc-label-content">
                  <span className="tc-label-name">{rel.name}</span>
                  <span className="tc-label-role">
                    {t("topicDetail.prerequisite")} · r={((rel.correlation_coefficient ?? 0.72)).toFixed(2)}
                  </span>
                </div>
              </foreignObject>
            </g>
          );
        })}

        {/* Satellite Son Nodes */}
        {sons.map((rel, idx) => {
          const sx = getSatelliteX(sons.length, idx);
          const sy = getSatelliteY("son", idx);
          const col = getMasteryColor(rel.score);
          return (
            <g
              key={`ns-${rel.id_topic}`}
              className="tc-node-clickable"
              role="button"
              tabIndex={0}
              aria-label={`${rel.name} (${rel.score ?? "—"}%)`}
              onClick={() => navigateToTopic(rel.id_topic)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigateToTopic(rel.id_topic);
                }
              }}
            >
              <motion.circle
                cx={sx}
                cy={sy}
                r={satelliteRadius}
                fill={col}
                stroke="#ffffff"
                strokeWidth={3}
                initial={prefersReducedMotion ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.35, delay: 0.15 + idx * 0.06 }}
              />
              <text x={sx} y={sy + 4} textAnchor="middle" className="tc-score-text">
                {rel.score !== null ? `${Math.round(rel.score)}%` : "—"}
              </text>
              <foreignObject x={sx - 66} y={sy + 30} width={132} height={36}>
                <div className="tc-label-content">
                  <span className="tc-label-name">{rel.name}</span>
                  <span className="tc-label-role">
                    {t("topicDetail.nextStep")} · r={((rel.correlation_coefficient ?? 0.72)).toFixed(2)}
                  </span>
                </div>
              </foreignObject>
            </g>
          );
        })}

        {/* Hero Center Node */}
        <motion.g
          initial={prefersReducedMotion ? false : { scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 14, stiffness: 200 }}
        >
          {subjectColor && (
            <circle
              cx={heroX}
              cy={heroY}
              r={heroRadius + 8}
              fill="none"
              stroke={subjectColor}
              strokeWidth={3}
              strokeDasharray="6 4"
              opacity={0.75}
            />
          )}
          <circle
            cx={heroX}
            cy={heroY}
            r={heroRadius}
            fill={heroColor}
            stroke="#ffffff"
            strokeWidth={4}
            filter="url(#tc-glow)"
          />
          <text x={heroX} y={heroY + 2} textAnchor="middle" className="tc-hero-score">
            {Math.round(heroScore)}%
          </text>
          <foreignObject x={heroX - 75} y={heroY + 56} width={150} height={32}>
            <div className="tc-hero-label">{heroName}</div>
          </foreignObject>
        </motion.g>
      </svg>

      <div className="tc-legend">
        <span className="tc-legend-item">
          <span className="tc-legend-dot" style={{ background: "#10b981" }} />
          ≥85%
        </span>
        <span className="tc-legend-item">
          <span className="tc-legend-dot" style={{ background: "#fbbf24" }} />
          55–84%
        </span>
        <span className="tc-legend-item">
          <span className="tc-legend-dot" style={{ background: "#f43f5e" }} />
          &lt;55%
        </span>
        <span className="tc-legend-item">{t("topicDetail.legendCorrelation")}</span>
      </div>
    </div>
  );
};

export default TopicConnectionsGraph;
