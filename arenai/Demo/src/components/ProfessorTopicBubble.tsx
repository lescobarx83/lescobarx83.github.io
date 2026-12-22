import React from "react";
import { useAnimatedScore } from "../hooks/useAnimatedScore";

export interface ProfessorTopicItem {
  id_topic?: number;
  name: string;
  percentage: number;
}

interface ProfessorTopicBubbleProps {
  topic: ProfessorTopicItem;
  onTopicClick: (topic: ProfessorTopicItem) => void;
}

const getPerformanceClass = (percentage: number) => {
  if (percentage >= 80) return "excellent";
  if (percentage >= 70) return "good";
  if (percentage >= 60) return "average";
  return "poor";
};

const getRingChartColor = (percentage: number) => {
  if (percentage >= 80) return "#4CAF50";
  if (percentage >= 70) return "#90beab";
  if (percentage >= 60) return "#FFC107";
  return "#F44336";
};

export const ProfessorTopicBubble: React.FC<ProfessorTopicBubbleProps> = ({
  topic,
  onTopicClick,
}) => {
  const animated = useAnimatedScore(topic.percentage, 700);
  const pct = Math.max(0, Math.min(100, Math.round(animated ?? 0)));

  return (
    <button
      type="button"
      className="topic-mini-card topic-mini-card-btn"
      onClick={() => onTopicClick(topic)}
      aria-label={`${topic.name}: ${pct}%`}
    >
      <div className="topic-mini-header">{topic.name}</div>
      <div className={`topic-mini-stat ${getPerformanceClass(pct)}`}>{pct}%</div>
      <div className="mini-progress">
        <div
          className="mini-progress-bar"
          style={{
            width: `${pct}%`,
            backgroundColor: getRingChartColor(pct),
          }}
        />
      </div>
    </button>
  );
};

export default ProfessorTopicBubble;
