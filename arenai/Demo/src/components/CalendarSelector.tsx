import React, { useState, useEffect } from "react";
import { IonIcon } from "@ionic/react";
import { chevronBack, chevronForward } from "ionicons/icons";
import { useTranslation } from "react-i18next";
import "./CalendarSelector.css";

interface CalendarSelectorProps {
  onDateSelect?: (date: Date) => void;
  title?: string;
  activeWeekdays?: number[];
  sessionMarkers?: Record<string, number>;
  selectedDateValue?: Date;
}

const WEEKDAY_LABELS: Record<string, string[]> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  es: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"],
  zh: ["日", "一", "二", "三", "四", "五", "六"],
};

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const CalendarSelector: React.FC<CalendarSelectorProps> = ({
  onDateSelect,
  title,
  activeWeekdays = [],
  sessionMarkers,
  selectedDateValue,
}) => {
  const { i18n, t } = useTranslation();
  const [currentDate, setCurrentDate] = useState(selectedDateValue || new Date());
  const [selectedDate, setSelectedDate] = useState(selectedDateValue || new Date());
  const [weekDates, setWeekDates] = useState<Date[]>([]);

  const langBase = (i18n.language || "en").split("-")[0];
  const resolvedTitle = title || t("mainStudent.classSchedule", "Class Schedule");

  useEffect(() => {
    if (selectedDateValue) {
      setSelectedDate(selectedDateValue);
      setCurrentDate(selectedDateValue);
    }
  }, [selectedDateValue]);

  useEffect(() => {
    generateWeek(currentDate);
  }, [currentDate]);

  const generateWeek = (baseDate: Date) => {
    const startOfWeek = new Date(baseDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day;
    startOfWeek.setDate(diff);

    const week = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      week.push(d);
    }
    setWeekDates(week);
  };

  const handlePrevWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() - 7);
    setCurrentDate(newDate);
  };

  const handleNextWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() + 7);
    setCurrentDate(newDate);
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    if (onDateSelect) {
      onDateSelect(date);
    }
  };

  const isSameDay = (a: Date, b: Date) =>
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear();

  const isSelected = (date: Date) => isSameDay(date, selectedDate);
  const isToday = (date: Date) => isSameDay(date, new Date());

  const formatMonthYear = (date: Date) => {
    const locale = langBase === "es" ? "es-ES" : langBase === "zh" ? "zh-CN" : "en-US";
    const formatted = date.toLocaleDateString(locale, { month: "long", year: "numeric" });
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  };

  const days = WEEKDAY_LABELS[langBase] || WEEKDAY_LABELS.en;

  return (
    <div className="calendar-selector-container">
      <div className="cs-top-header">
        <div className="cs-subject-pill">{resolvedTitle}</div>
      </div>

      <div className="cs-month-nav">
        <button
          type="button"
          className="cs-nav-btn"
          onClick={handlePrevWeek}
          aria-label={t("calendar.prevWeek", "Previous week")}
        >
          <IonIcon icon={chevronBack} />
        </button>
        <span className="cs-month-year">{formatMonthYear(currentDate)}</span>
        <button
          type="button"
          className="cs-nav-btn"
          onClick={handleNextWeek}
          aria-label={t("calendar.nextWeek", "Next week")}
        >
          <IonIcon icon={chevronForward} />
        </button>
      </div>

      <div className="cs-body">
        <div className="cs-days-row">
          {days.map((day) => (
            <div key={day} className="cs-day-label">
              {day}
            </div>
          ))}
        </div>
        <div className="cs-dates-row">
          {weekDates.map((date, index) => {
            const hasClass = activeWeekdays.includes(date.getDay());
            const dateKey = toDateKey(date);
            const markerCount = sessionMarkers ? (sessionMarkers[dateKey] || 0) : 0;
            const selected = isSelected(date);
            const today = isToday(date);
            return (
              <button
                type="button"
                key={index}
                className={`cs-date-cell ${selected ? "selected" : ""} ${today ? "today" : ""}`}
                onClick={() => handleDateClick(date)}
                aria-pressed={selected}
                aria-label={`${date.toLocaleDateString(langBase === "es" ? "es-CR" : "en-US")}${
                  markerCount ? ` (${markerCount})` : ""
                }`}
              >
                {date.getDate()}
                {(selected || hasClass || markerCount > 0) && (
                  <div className={`cs-dot ${markerCount > 0 && !selected ? "marker" : ""}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export { CalendarSelector };
