import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { useTranslation } from 'react-i18next';
import { getSubjectKey, SUBJECT_OPTIONS } from '../utils/subjectUtils';
import './StudentMenu.css';

interface StudentMenuProps {
  selectedSubject: string;
  onSubjectChange: (subject: string) => void;
  variant?: 'default' | 'header';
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

const StudentMenu: React.FC<StudentMenuProps> = ({
  selectedSubject,
  onSubjectChange,
  variant = 'default',
}) => {
  const { t } = useTranslation();
  const subjects = SUBJECT_OPTIONS;

  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [triggerRect, setTriggerRect] = useState<DOMRect | null>(null);

  const subjectRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSelectClick = (type: string) => {
    const rect = subjectRef.current?.getBoundingClientRect() || null;
    setTriggerRect(rect);
    setActiveDropdown(activeDropdown === type ? null : type);
  };

  const handleOptionClick = (type: string, value: string) => {
    if (type === 'subject') {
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

  const displayLabel = SUBJECT_OPTIONS.includes(selectedSubject)
    ? t(getSubjectKey(selectedSubject))
    : selectedSubject;

  return (
    <>
      <div
        className={`student-menu-container ${variant === 'header' ? 'header-variant' : ''}`}
        ref={containerRef}
      >
        <div className="subject-selector">
          <div className="dropdown-wrapper">
            <div
              ref={subjectRef}
              className="dropdown-trigger subject-trigger"
              onClick={() => handleSelectClick('subject')}
            >
              {displayLabel}
            </div>
          </div>
        </div>
      </div>

      {activeDropdown === 'subject' && (
        <DropdownPortal
          triggerRect={triggerRect}
          type="subject"
          onOptionClick={handleOptionClick}
        >
          <DropdownOptions>
            {subjects.map((subject) => (
              <DropdownOption key={subject} value={subject}>
                {t(getSubjectKey(subject))}
              </DropdownOption>
            ))}
          </DropdownOptions>
        </DropdownPortal>
      )}
    </>
  );
};

export default StudentMenu;
