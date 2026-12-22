export interface ClassTemplateDTO {
  id_class_template: number;
  name_template: string;
  description: string;
  subject_name: string;
  grade: string;
  section: string;
  id_subject: number;
  id_section?: number;
  id_topic?: number;
  topic_name?: string;
  duration_min: number;
  modality: string;
}

export interface LiveClassSessionDTO {
  id: number;
  template_id?: number;
  name: string;
  subject_name: string;
  grade: string;
  section: string;
  id_section?: number;
  id_professor?: number;
  id_topic?: number;
  started_at: string;
  status: "running" | "finished";
}
