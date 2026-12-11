import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { useTranslation } from 'react-i18next';
import { localDb, subscribeDbHydration } from '../services/localDb';
import './ProfessorMenu.css';

interface ProfessorMenuProps {
  selectedGrade: string;
  selectedSection: string;
  selectedSubject: string;
  onGradeChange: (grade: string) => void;
  onSectionChange: (section: string) => void;
  onSubjectChange: (subject: string) => void;
}

interface DropdownPortalProps {
  children: React.ReactNode;
  triggerRect: DOMRect | null;
  type: string;
  onOptionClick: (type: string, value: string) => void;
}

const DropdownPortal: React.FC<DropdownPortalProps> = ({
  children,
  triggerRect,
  type,
  onOptionClick,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !triggerRect) return null;

  const dropdownStyle: React.CSSProperties = {
    position: 'fixed',
    top: triggerRect.bottom + 4,
    left: triggerRect.left,
    zIndex: 9999,
  };

  const childrenWithProps = React.Children.map(children, (child) =>
    React.isValidElement(child)
      ? React.cloneElement(child, {
          _portalType: type,
          _onOptionClick: onOptionClick,
        } as any)
      : child
  );

  return ReactDOM.createPortal(
    <div className={`dropdown-portal ${type}-portal`} style={dropdownStyle}>
      {childrenWithProps}
    </div>,
    document.body
  );
};

interface DropdownOptionsProps {
  children: React.ReactNode;
  _portalType?: string;
  _onOptionClick?: (type: string, value: string) => void;
}

const DropdownOptions: React.FC<DropdownOptionsProps> = ({
  children,
  _portalType,
  _onOptionClick,
}) => {
  const handleOptionClick = (value: string) => {
    if (_portalType && _onOptionClick) {
      _onOptionClick(_portalType, value);
    }
  };

  const childrenWithClick = React.Children.map(children, (child) =>
    React.isValidElement(child)
      ? React.cloneElement(child, {
          _onOptionClick: handleOptionClick,
        } as any)
      : child
  );

  return <div className="dropdown-options">{childrenWithClick}</div>;
};

interface DropdownOptionProps {
  children: React.ReactNode;
  onClick?: () => void;
  _onOptionClick?: (value: string) => void;
  value?: string;
}

const DropdownOption: React.FC<DropdownOptionProps> = ({
  children,
  onClick,
  _onOptionClick,
  value,
}) => {
  const handleClick = () => {
    if (_onOptionClick && value) {
      _onOptionClick(value);
    } else if (onClick) {
      onClick();
    }
  };

  return (
    <div className="dropdown-option" onClick={handleClick}>
      {children}
    </div>
  );
};

const ProfessorMenu: React.FC<ProfessorMenuProps> = ({
  selectedGrade,
  selectedSection,
  selectedSubject,
  onGradeChange,
  onSectionChange,
  onSubjectChange,
}) => {
  const { t } = useTranslation();
  const [grades, setGrades] = useState<string[]>(['7', '8', '9', '10', '11']);
  const [sections, setSections] = useState<string[]>(['1', '2']);

  useEffect(() => {
    const syncSections = () => {
      const dbSecs = localDb.getDb().sections || [];
      if (dbSecs.length > 0) {
        const gSet = Array.from(new Set(dbSecs.map((s) => String(s.grade)))).sort(
          (a, b) => Number(a) - Number(b)
        );
        const sSet = Array.from(new Set(dbSecs.map((s) => String(s.name)))).sort(
          (a, b) => Number(a) - Number(b)
        );
        if (gSet.length) setGrades(gSet);
        if (sSet.length) setSections(sSet);
      }
    };
    syncSections();
    return subscribeDbHydration(syncSections);
  }, []);

  const subjects = [
    { id: 'Math', label: t('professor.dashboard.subjects.Math') },
    { id: 'Science', label: t('professor.dashboard.subjects.Science') },
    { id: 'Social Studies', label: t('professor.dashboard.subjects.SocialStudies') },
    { id: 'Spanish', label: t('professor.dashboard.subjects.Spanish') },
  ];

  const selectedSubjectLabel =
    subjects.find((s) => s.id === selectedSubject)?.label || selectedSubject;

  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [triggerRects, setTriggerRects] = useState<{ [key: string]: DOMRect | null }>({
    grade: null,
    section: null,
    subject: null,
  });

  const gradeRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const subjectRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSelectClick = (type: string) => {
    const refs = { grade: gradeRef, section: sectionRef, subject: subjectRef };
    const rect = refs[type as keyof typeof refs]?.current?.getBoundingClientRect() || null;

    setTriggerRects((prev) => ({
      ...prev,
      [type]: rect,
    }));

    setActiveDropdown(activeDropdown === type ? null : type);
  };

  const handleOptionClick = (type: string, value: string) => {
    if (type === 'grade') {
      onGradeChange(value);
    } else if (type === 'section') {
      onSectionChange(value);
    } else if (type === 'subject') {
      onSubjectChange(value);
    }
    setActiveDropdown(null);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        const target = event.target as HTMLElement;
        if (!target.closest('.dropdown-portal')) {
          setActiveDropdown(null);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <div className="professor-menu-container" ref={containerRef}>
        <div className="class-selectors">
          <div className="dropdown-wrapper">
            <div
              ref={gradeRef}
              className="dropdown-trigger"
              onClick={() => handleSelectClick('grade')}
            >
              {selectedGrade}
            </div>
          </div>

          <span className="divider">-</span>

          <div className="dropdown-wrapper">
            <div
              ref={sectionRef}
              className="dropdown-trigger"
              onClick={() => handleSelectClick('section')}
            >
              {selectedSection}
            </div>
          </div>

          <span className="divider">:</span>

          <div className="dropdown-wrapper">
            <div
              ref={subjectRef}
              className="dropdown-trigger subject-trigger"
              onClick={() => handleSelectClick('subject')}
            >
              {selectedSubjectLabel}
            </div>
          </div>
        </div>
      </div>

      {activeDropdown === 'grade' && (
        <DropdownPortal
          triggerRect={triggerRects.grade}
          type="grade"
          onOptionClick={handleOptionClick}
        >
          <DropdownOptions>
            {grades.map((grade) => (
              <DropdownOption key={grade} value={grade}>
                {grade}
              </DropdownOption>
            ))}
          </DropdownOptions>
        </DropdownPortal>
      )}

      {activeDropdown === 'section' && (
        <DropdownPortal
          triggerRect={triggerRects.section}
          type="section"
          onOptionClick={handleOptionClick}
        >
          <DropdownOptions>
            {sections.map((section) => (
              <DropdownOption key={section} value={section}>
                {section}
              </DropdownOption>
            ))}
          </DropdownOptions>
        </DropdownPortal>
      )}

      {activeDropdown === 'subject' && (
        <DropdownPortal
          triggerRect={triggerRects.subject}
          type="subject"
          onOptionClick={handleOptionClick}
        >
          <DropdownOptions>
            {subjects.map((sub) => (
              <DropdownOption key={sub.id} value={sub.id}>
                {sub.label}
              </DropdownOption>
            ))}
          </DropdownOptions>
        </DropdownPortal>
      )}
    </>
  );
};

export default ProfessorMenu;
