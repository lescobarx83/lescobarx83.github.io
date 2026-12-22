import React, { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import "./DailyScheduleView.css";

export interface DailySession {
  id_class: number;
  name_session: string;
  start_time: string | null;
  end_time: string | null;
  status: string;
  name_template?: string;
  attendance_pct?: number;
  score_average?: number | null;
}

interface DailyScheduleViewProps {
  date: Date;
  sessions: DailySession[];
  onSessionSelect: (session: DailySession) => void;
  selectedSessionId?: number;
}

const TOTAL_HEIGHT = 720; // 30px per hour across 24h

function timeToMinutes(val: string | null, fallbackHour: number): number {
  if (!val) return fallbackHour * 60;
  const hhmm = val.match(/(\d{1,2}):(\d{2})/);
  if (hhmm) {
    return Math.min(23 * 60 + 59, Math.max(0, Number(hhmm[1]) * 60 + Number(hhmm[2])));
  }
  const d = new Date(val);
  if (!Number.isNaN(d.getTime())) return d.getHours() * 60 + d.getMinutes();
  return fallbackHour * 60;
}

export const DailyScheduleView: React.FC<DailyScheduleViewProps> = ({
  date,
  sessions,
  onSessionSelect,
  selectedSessionId,
}) => {
  const { t, i18n } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      // Auto-scroll to 07:00 school start
      scrollRef.current.scrollTop = Math.round((7 / 24) * TOTAL_HEIGHT);
    }
  }, [date]);

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  const nowTopPct = ((now.getHours() * 60 + now.getMinutes()) / (24 * 60)) * 100;

  return (
    <div className="ds-wrapper">
      <div className="ds-date-heading">
        {date.toLocaleDateString((i18n.language || "en").startsWith("es") ? "es-CR" : "en-US", {
          weekday: "long",
          month: "short",
          day: "numeric",
        })}
      </div>

      {sessions.length === 0 ? (
        <div className="ds-empty-notice">{t("professor.dashboard.noSessionsDay")}</div>
      ) : null}

      <div className="ds-scroll-area" ref={scrollRef}>
        <div className="ds-timeline-grid" style={{ height: `${TOTAL_HEIGHT}px` }}>
          {hours.map((h) => (
            <div
              key={h}
              className="ds-hour-row"
              style={{ top: `${(h / 24) * 100}%`, height: `${100 / 24}%` }}
            >
              <span className="ds-hour-label">{String(h).padStart(2, "0")}:00</span>
              <div className="ds-hour-line" />
            </div>
          ))}

          {isToday && (
            <div className="ds-current-time-line" style={{ top: `${nowTopPct}%` }}>
              <span className="ds-current-time-dot" />
            </div>
          )}

          {sessions.map((sess, idx) => {
            const startMin = timeToMinutes(sess.start_time, 8 + idx * 2);
            const endMin = Math.max(startMin + 50, timeToMinutes(sess.end_time, 9 + idx * 2));
            const topPct = (startMin / (24 * 60)) * 100;
            const heightPct = Math.max(4.5, ((endMin - startMin) / (24 * 60)) * 100);
            const isRunning = sess.status === "running";
            const isSelected = selectedSessionId === sess.id_class;

            return (
              <button
                type="button"
                key={sess.id_class}
                className={`ds-session-block ${isRunning ? "running" : ""} ${
                  isSelected ? "selected" : ""
                }`}
                style={{ top: `${topPct}%`, height: `${heightPct}%` }}
                onClick={() => onSessionSelect(sess)}
              >
                <div className="ds-session-top">
                  <span className="ds-session-title">{sess.name_session}</span>
                  {isRunning && (
                    <span className="ds-running-badge">{t("professor.dashboard.liveSession")}</span>
                  )}
                </div>
                <span className="ds-session-meta">
                  {sess.start_time || ""}
                  {sess.end_time ? ` – ${sess.end_time}` : ""}
                  {typeof sess.attendance_pct === "number" ? ` · ${Math.round(sess.attendance_pct)}%` : ""}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DailyScheduleView;
