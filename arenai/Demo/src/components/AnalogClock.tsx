import React, { useEffect, useRef, useState } from "react";

interface AnalogClockProps {
  size?: number;
  isLive?: boolean;
}

export const AnalogClock: React.FC<AnalogClockProps> = ({ size = 180, isLive = true }) => {
  const [now, setNow] = useState(() => new Date());
  const prevSecRef = useRef<number>(now.getSeconds());
  const cumulativeSecTurnsRef = useRef<number>(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const interval = setInterval(() => {
      setNow(new Date());
    }, prefersReduced ? 1000 : 1000);
    return () => clearInterval(interval);
  }, []);

  const seconds = now.getSeconds();
  if (seconds < prevSecRef.current) {
    // 59 -> 0 wrap: increment full turn so hand continues clockwise without snapping backward
    cumulativeSecTurnsRef.current += 1;
  }
  prevSecRef.current = seconds;

  const minutes = now.getMinutes();
  const hours = now.getHours() % 12;

  const secondAngle = (cumulativeSecTurnsRef.current * 60 + seconds) * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = hours * 30 + minutes * 0.5;

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const handTransition = prefersReduced ? "none" : "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)";

  const markers = Array.from({ length: 12 }, (_, idx) => {
    const angle = idx * 30;
    const isQuarter = idx % 3 === 0;
    return (
      <line
        key={idx}
        x1="100"
        y1={isQuarter ? "16" : "20"}
        x2="100"
        y2="29"
        stroke={isQuarter ? "var(--ion-color-primary)" : "var(--ion-text-color)"}
        strokeOpacity={isQuarter ? 1 : 0.45}
        strokeWidth={isQuarter ? 3.5 : 2}
        strokeLinecap="round"
        transform={`rotate(${angle} 100 100)`}
      />
    );
  });

  return (
    <div
      className="analog-clock-wrapper"
      style={{ width: size, height: size, margin: "0 auto" }}
      role="img"
      aria-label={now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
    >
      <svg viewBox="0 0 200 200" width={size} height={size}>
        <circle
          cx="100"
          cy="100"
          r="92"
          fill="var(--ion-card-background, #ffffff)"
          stroke={isLive ? "var(--ion-color-primary)" : "var(--arenai-border-subtle, #ccc)"}
          strokeWidth="6"
        />
        <circle
          cx="100"
          cy="100"
          r="84"
          fill="none"
          stroke="var(--ion-color-primary)"
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />
        {markers}
        {/* Hour hand */}
        <line
          x1="100"
          y1="100"
          x2="100"
          y2="56"
          stroke="var(--ion-text-color)"
          strokeWidth="5.5"
          strokeLinecap="round"
          style={{
            transformOrigin: "100px 100px",
            transform: `rotate(${hourAngle}deg)`,
            transition: handTransition,
          }}
        />
        {/* Minute hand */}
        <line
          x1="100"
          y1="100"
          x2="100"
          y2="40"
          stroke="var(--ion-color-primary)"
          strokeWidth="3.8"
          strokeLinecap="round"
          style={{
            transformOrigin: "100px 100px",
            transform: `rotate(${minuteAngle}deg)`,
            transition: handTransition,
          }}
        />
        {/* Second hand */}
        <line
          x1="100"
          y1="112"
          x2="100"
          y2="30"
          stroke="#d93025"
          strokeWidth="2"
          strokeLinecap="round"
          style={{
            transformOrigin: "100px 100px",
            transform: `rotate(${secondAngle}deg)`,
            transition: handTransition,
          }}
        />
        <circle cx="100" cy="100" r="5" fill="var(--ion-color-primary)" />
        <circle cx="100" cy="100" r="2.2" fill="#d93025" />
      </svg>
    </div>
  );
};

export default AnalogClock;
