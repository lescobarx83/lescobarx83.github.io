import React from "react";
import { useTranslation } from "react-i18next";
import { useAnimatedScore } from "../hooks/useAnimatedScore";
import { TopicProgress } from "../types/student";

interface TopicBubbleProps {
  topic: TopicProgress;
  onTopicClick: (topic: TopicProgress) => void;
  getColorForPercentage?: (p: number) => string;
}

const defaultColor = (p: number) => {
  if (p >= 80) return "#4CAF50";
  if (p >= 60) return "#78B8B0";
  return "#FFC107";
};

export const TopicBubble: React.FC<TopicBubbleProps> = ({
  topic,
  onTopicClick,
  getColorForPercentage = defaultColor,
}) => {
  const { t } = useTranslation();
  const animated = useAnimatedScore(topic.percentage, 700);
  const pct = Math.max(0, Math.min(100, Math.round(animated ?? 0)));
  const fillColor = getColorForPercentage(pct);
  const label = t(topic.nameKey, topic.name);

  return (
    <button
      type="button"
      className="ms-topic-btn"
      onClick={() => onTopicClick(topic)}
      aria-label={`${label}: ${pct}%`}
    >
      <div className="ms-topic-fill-box">
        <div
          className="ms-topic-fill"
          style={{
            height: `${pct}%`,
            backgroundColor: fillColor,
          }}
        />
        <div className="ms-topic-icon">{topic.icon || "•"}</div>
        <span className="ms-topic-percentage-badge">{pct}%</span>
      </div>
      <span className="ms-topic-label">{label}</span>
    </button>
  );
};

export default TopicBubble;
