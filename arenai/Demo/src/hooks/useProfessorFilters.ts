import { useState, useCallback, useEffect } from "react";
import { localDb, subscribeDbHydration } from "../services/localDb";

export interface ProfessorSectionOption {
  id_section: number;
  grade: string;
  name: string;
  label: string;
  join_code?: string;
}

const STORAGE_GRADE_KEY = "arenai_prof_selected_grade";
const STORAGE_SECTION_KEY = "arenai_prof_selected_section";
const STORAGE_SUBJECT_KEY = "arenai_prof_selected_subject";

export function useProfessorFilters(initialSubject = "Math") {
  const [selectedGrade, setSelectedGradeState] = useState<string>(
    () => localStorage.getItem(STORAGE_GRADE_KEY) || "7"
  );
  const [selectedSection, setSelectedSectionState] = useState<string>(
    () => localStorage.getItem(STORAGE_SECTION_KEY) || "1"
  );
  const [selectedSubject, setSelectedSubjectState] = useState<string>(
    () => localStorage.getItem(STORAGE_SUBJECT_KEY) || initialSubject
  );
  const [sections, setSections] = useState<ProfessorSectionOption[]>([]);

  const loadSections = useCallback(() => {
    const db = localDb.getDb();
    const mapped = (db.sections || []).map((s) => ({
      id_section: Number(s.id_section),
      grade: String(s.grade),
      name: String(s.name),
      label: `${s.grade}-${s.name}`,
      join_code: s.join_code,
    }));
    setSections(mapped);
  }, []);

  useEffect(() => {
    loadSections();
    return subscribeDbHydration(loadSections);
  }, [loadSections]);

  const setSelectedGrade = useCallback((grade: string) => {
    setSelectedGradeState(grade);
    localStorage.setItem(STORAGE_GRADE_KEY, grade);
  }, []);

  const setSelectedSection = useCallback((section: string) => {
    setSelectedSectionState(section);
    localStorage.setItem(STORAGE_SECTION_KEY, section);
  }, []);

  const setSelectedSubject = useCallback((subject: string) => {
    setSelectedSubjectState(subject);
    localStorage.setItem(STORAGE_SUBJECT_KEY, subject);
  }, []);

  return {
    selectedGrade,
    selectedSection,
    selectedSubject,
    sections,
    setSelectedGrade,
    setSelectedSection,
    setSelectedSubject,
  };
}
