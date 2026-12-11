import React, { useState, useEffect } from "react";
import { IonIcon } from "@ionic/react";
import { chevronBack, chevronForward } from "ionicons/icons";
import { useTranslation } from "react-i18next";
import "./CalendarSelector.css";

interface CalendarSelectorProps {
  onDateSelect?: (date: Date) => void;
  title?: string;
  activeWeekdays?: number[];
}

const WEEKDAY_LABELS: Record<string, string[]> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  es: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"],
  zh: ["日", "一", "二", "三", "四", "五", "六"],
};

const CalendarSelector: React.FC<CalendarSelectorProps> = ({
  onDateSelect,
  title,
  activeWeekdays = [],
}) => {
  const { i18n, t } = useTranslation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekDates, setWeekDates] = useState<Date[]>([]);

  const langBase = (i18n.language || "en").split("-")[0];
  const resolvedTitle = title || t("mainStudent.classSchedule", "Class Schedule");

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

  const isSelected = (date: Date) => {
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    );
  };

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
        <div className="cs-nav-btn" onClick={handlePrevWeek}>
          <IonIcon icon={chevronBack} />
        </div>
        <span className="cs-month-year">{formatMonthYear(currentDate)}</span>
        <div className="cs-nav-btn" onClick={handleNextWeek}>
          <IonIcon icon={chevronForward} />
        </div>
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
            return (
              <div
                key={index}
                className={`cs-date-cell ${isSelected(date) ? "selected" : ""}`}
                onClick={() => handleDateClick(date)}
              >
                {date.getDate()}
                {(isSelected(date) || hasClass) && <div className="cs-dot"></div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export { CalendarSelector };
