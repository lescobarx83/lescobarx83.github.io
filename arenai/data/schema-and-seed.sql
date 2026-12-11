-- ArenAI Relational Database Schema & Seed (SQLite 3)
-- Mirrors the 17-table MySQL 8 / openGauss curriculum architecture for standalone WASM execution.

PRAGMA foreign_keys = ON;

CREATE TABLE institution (
  id_institution INTEGER PRIMARY KEY,
  name_institution TEXT NOT NULL,
  province TEXT NOT NULL,
  circuit_code TEXT NOT NULL,
  score_average REAL NOT NULL DEFAULT 80.0
);

CREATE TABLE classroom (
  id_classroom INTEGER PRIMARY KEY,
  id_institution INTEGER NOT NULL REFERENCES institution(id_institution),
  room_code TEXT NOT NULL UNIQUE,
  room_name TEXT NOT NULL,
  building TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  equipment TEXT NOT NULL
);

CREATE TABLE section (
  id_section INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  grade TEXT NOT NULL,
  id_institution INTEGER NOT NULL REFERENCES institution(id_institution),
  id_classroom INTEGER REFERENCES classroom(id_classroom),
  join_code TEXT NOT NULL UNIQUE,
  academic_year INTEGER NOT NULL DEFAULT 2026
);

CREATE TABLE user (
  id_user INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  last_name TEXT,
  phone_number TEXT,
  id_institution INTEGER NOT NULL REFERENCES institution(id_institution),
  institution_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'professor')),
  first_login INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE professor_profile (
  id_professor INTEGER PRIMARY KEY REFERENCES user(id_user),
  department TEXT NOT NULL,
  specialty TEXT NOT NULL,
  academic_degree TEXT NOT NULL,
  office_hours TEXT NOT NULL
);

CREATE TABLE student_profile (
  id_student INTEGER PRIMARY KEY REFERENCES user(id_user),
  learning_style TEXT NOT NULL CHECK (learning_style IN ('Visual', 'Logico', 'Kinestesico', 'Significativo')),
  mascot_type TEXT NOT NULL CHECK (mascot_type IN ('capybara', 'sloth')),
  win_streak INTEGER NOT NULL DEFAULT 0,
  utilization_index INTEGER NOT NULL DEFAULT 50,
  battles_played INTEGER NOT NULL DEFAULT 0,
  battles_won INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE user_section (
  id_user INTEGER NOT NULL REFERENCES user(id_user),
  id_section INTEGER NOT NULL REFERENCES section(id_section),
  role_in_section TEXT NOT NULL CHECK (role_in_section IN ('student', 'professor')),
  PRIMARY KEY (id_user, id_section)
);

CREATE TABLE subject (
  id_subject INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_es TEXT NOT NULL,
  theme_color TEXT NOT NULL
);

CREATE TABLE topic (
  id_topic INTEGER PRIMARY KEY,
  id_subject INTEGER NOT NULL REFERENCES subject(id_subject),
  name_en TEXT NOT NULL,
  name_es TEXT NOT NULL,
  grade_level TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Foundation', 'Intermediate', 'Advanced'))
);

CREATE TABLE topic_father_son_relation (
  id_father_topic INTEGER NOT NULL REFERENCES topic(id_topic),
  id_son_topic INTEGER NOT NULL REFERENCES topic(id_topic),
  correlation_coefficient REAL NOT NULL DEFAULT 0.750,
  PRIMARY KEY (id_father_topic, id_son_topic)
);

CREATE TABLE class_session (
  id_class INTEGER PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_es TEXT NOT NULL,
  id_section INTEGER NOT NULL REFERENCES section(id_section),
  id_classroom INTEGER NOT NULL REFERENCES classroom(id_classroom),
  id_professor INTEGER NOT NULL REFERENCES user(id_user),
  id_subject INTEGER NOT NULL REFERENCES subject(id_subject),
  id_topic INTEGER NOT NULL REFERENCES topic(id_topic),
  schedule_slot TEXT NOT NULL,
  modality TEXT NOT NULL CHECK (modality IN ('In-Person Lab', 'Hybrid Arena', 'Interactive Socratic')),
  attendance_pct INTEGER NOT NULL
);

CREATE TABLE quiz (
  id_quiz INTEGER PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_es TEXT NOT NULL,
  id_subject INTEGER NOT NULL REFERENCES subject(id_subject),
  id_topic INTEGER NOT NULL REFERENCES topic(id_topic),
  id_professor INTEGER NOT NULL REFERENCES user(id_user),
  time_limit_min INTEGER NOT NULL,
  question_count INTEGER NOT NULL
);

CREATE TABLE quiz_question (
  id_question INTEGER PRIMARY KEY,
  id_quiz INTEGER NOT NULL REFERENCES quiz(id_quiz),
  prompt_en TEXT NOT NULL,
  prompt_es TEXT NOT NULL,
  correct_option TEXT NOT NULL,
  options_en TEXT NOT NULL DEFAULT '[]',
  options_es TEXT NOT NULL DEFAULT '[]',
  correct_index INTEGER NOT NULL DEFAULT 0,
  socratic_hint_en TEXT NOT NULL,
  socratic_hint_es TEXT NOT NULL
);

CREATE TABLE topic_resource (
  id_resource INTEGER PRIMARY KEY,
  id_topic INTEGER NOT NULL REFERENCES topic(id_topic),
  title_en TEXT NOT NULL,
  title_es TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  summary_es TEXT NOT NULL,
  duration_min INTEGER NOT NULL
);

CREATE TABLE assignment (
  id_assignment INTEGER PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_es TEXT NOT NULL,
  id_section INTEGER NOT NULL REFERENCES section(id_section),
  id_topic INTEGER NOT NULL REFERENCES topic(id_topic),
  id_professor INTEGER NOT NULL REFERENCES user(id_user),
  due_date TEXT NOT NULL,
  completion_rate INTEGER NOT NULL,
  avg_score REAL NOT NULL
);

CREATE TABLE student_topic_score (
  id_user INTEGER NOT NULL REFERENCES user(id_user),
  id_topic INTEGER NOT NULL REFERENCES topic(id_topic),
  topic_name TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  last_updated TEXT NOT NULL,
  PRIMARY KEY (id_user, id_topic)
);

CREATE TABLE battle_minigame (
  id_battle INTEGER PRIMARY KEY,
  room_code TEXT NOT NULL UNIQUE,
  id_subject INTEGER NOT NULL REFERENCES subject(id_subject),
  id_topic INTEGER NOT NULL REFERENCES topic(id_topic),
  id_player_one INTEGER NOT NULL REFERENCES user(id_user),
  id_player_two INTEGER NOT NULL REFERENCES user(id_user),
  id_winner INTEGER NOT NULL REFERENCES user(id_user),
  rounds_played INTEGER NOT NULL,
  avg_delta_ms INTEGER NOT NULL,
  critical_hits INTEGER NOT NULL,
  sudden_death_triggered INTEGER NOT NULL CHECK (sudden_death_triggered IN (0, 1)),
  played_at TEXT NOT NULL
);

-- 1. Institutions
INSERT INTO institution (id_institution, name_institution, province, circuit_code, score_average) VALUES
  (1, 'Liceo de Costa Rica', 'San José', 'SJ-01', 84.5),
  (2, 'Colegio Científico de Costa Rica', 'Alajuela', 'ALJ-03', 91.2),
  (3, 'Ministerio de Educación Pública (MEP)', 'San José', 'MEP-NAC', 82.0);

-- 2. Classrooms (Aulas y Laboratorios)
INSERT INTO classroom (id_classroom, id_institution, room_code, room_name, building, capacity, equipment) VALUES
  (1, 1, 'A-101', 'Laboratorio de Cómputo & IA', 'Pabellón Norte', 32, '32 Estaciones, Pizarra Interactiva, Red Gigabit'),
  (2, 1, 'A-102', 'Aula de Ciencias Experimentales', 'Pabellón Norte', 30, 'Microscopios Digitales, Sensores Vernier'),
  (3, 1, 'B-201', 'Aula de Matemáticas Avanzadas', 'Edificio Central', 35, 'Proyector 4K, Tabletas Gráficas'),
  (4, 1, 'B-204', 'Seminario de Humanidades & Español', 'Edificio Central', 28, 'Audio Ambiental, Biblioteca Digital'),
  (5, 2, 'STEM-301', 'Laboratorio de Física & Robótica', 'Módulo Científico', 24, 'Kits ARM64, Osciloscopios, Banco Óptico'),
  (6, 2, 'STEM-302', 'Sala de Cálculo & Modelado', 'Módulo Científico', 24, 'Workstations Linux, Pizarra Dual'),
  (7, 3, 'MEP-V01', 'Aula Virtual Síncrona Nacional', 'Plataforma Cloud', 120, 'WebSockets Arena + Tutoría Socrática'),
  (8, 1, 'C-105', 'Sala de Batallas Académicas 1v1', 'Centro de Innovación', 40, 'Modo Sudden Death, Tablero en Vivo');

-- 3. Sections (Secciones)
INSERT INTO section (id_section, name, grade, id_institution, id_classroom, join_code, academic_year) VALUES
  (1, '1', '7', 1, 3, 'AREN-701', 2026),
  (2, '2', '7', 1, 2, 'AREN-702', 2026),
  (3, '1', '8', 1, 1, 'AREN-801', 2026),
  (4, '1', '9', 1, 4, 'AREN-901', 2026),
  (101, '1', '10', 1, 8, 'AREN-101', 2026),
  (102, '2', '10', 2, 5, 'AREN-102', 2026),
  (111, '1', '11', 2, 6, 'AREN-111', 2026),
  (112, '2', '11', 3, 7, 'AREN-112', 2026);

-- 4. Users (4 Professors + 16 Students — preserves Demo/dist seed IDs 1, 888, 999, 2, 3)
INSERT INTO user (id_user, username, email, password_hash, name, last_name, phone_number, id_institution, institution_name, role, first_login) VALUES
  (1, 'admin', 'admin@arenai.edu.cr', 'ArenAIAdmin123', 'Leonardo', 'Escobar', '8888-0000', 1, 'Liceo de Costa Rica', 'professor', 0),
  (888, 'professor', 'prof@test.com', 'test', 'Test Professor', 'ArenAI', '8888-1111', 1, 'Liceo de Costa Rica', 'professor', 0),
  (10, 'svargas', 'svargas@mep.go.cr', 'ArenAIProf10!', 'Sofía', 'Vargas', '8888-2210', 1, 'Liceo de Costa Rica', 'professor', 0),
  (11, 'cmendez', 'cmendez@colegiocientifico.ed.cr', 'ArenAIProf11!', 'Carlos', 'Méndez', '8888-3311', 2, 'Colegio Científico de Costa Rica', 'professor', 0),
  (999, 'student', 'student@test.com', 'test', 'Test Student', 'ArenAI', NULL, 1, 'Liceo de Costa Rica', 'student', 0),
  (2, 'leo', 'leo@students.arenai', 'ArenAI123', 'Leonardo Escobar', NULL, NULL, 1, 'Liceo de Costa Rica', 'student', 0),
  (3, 'nuevo', 'nuevo@students.arenai', 'ArenAI123', 'Estudiante Nuevo', NULL, NULL, 1, 'Liceo de Costa Rica', 'student', 1),
  (201, 'valeria_m', 'valeria.mora@students.arenai', 'ArenAI123', 'Valeria', 'Mora', NULL, 1, 'Liceo de Costa Rica', 'student', 0),
  (202, 'diego_q', 'diego.quesada@students.arenai', 'ArenAI123', 'Diego', 'Quesada', NULL, 1, 'Liceo de Costa Rica', 'student', 0),
  (203, 'camila_r', 'camila.rojas@students.arenai', 'ArenAI123', 'Camila', 'Rojas', NULL, 1, 'Liceo de Costa Rica', 'student', 0),
  (204, 'mateo_s', 'mateo.salas@students.arenai', 'ArenAI123', 'Mateo', 'Salas', NULL, 1, 'Liceo de Costa Rica', 'student', 0),
  (205, 'lucia_c', 'lucia.chaves@students.arenai', 'ArenAI123', 'Lucía', 'Chaves', NULL, 1, 'Liceo de Costa Rica', 'student', 0),
  (206, 'sebastian_a', 'sebastian.araya@students.arenai', 'ArenAI123', 'Sebastián', 'Araya', NULL, 2, 'Colegio Científico de Costa Rica', 'student', 0),
  (207, 'mariana_b', 'mariana.brenes@students.arenai', 'ArenAI123', 'Mariana', 'Brenes', NULL, 2, 'Colegio Científico de Costa Rica', 'student', 0),
  (208, 'gabriel_f', 'gabriel.fallas@students.arenai', 'ArenAI123', 'Gabriel', 'Fallas', NULL, 2, 'Colegio Científico de Costa Rica', 'student', 0),
  (209, 'andrea_j', 'andrea.jimenez@students.arenai', 'ArenAI123', 'Andrea', 'Jiménez', NULL, 2, 'Colegio Científico de Costa Rica', 'student', 0),
  (210, 'tomas_h', 'tomas.hidalgo@students.arenai', 'ArenAI123', 'Tomás', 'Hidalgo', NULL, 1, 'Liceo de Costa Rica', 'student', 0),
  (211, 'paula_n', 'paula.navarro@students.arenai', 'ArenAI123', 'Paula', 'Navarro', NULL, 1, 'Liceo de Costa Rica', 'student', 0),
  (212, 'esteban_v', 'esteban.villalobos@students.arenai', 'ArenAI123', 'Esteban', 'Villalobos', NULL, 3, 'Ministerio de Educación Pública (MEP)', 'student', 0),
  (213, 'isabella_g', 'isabella.guerrero@students.arenai', 'ArenAI123', 'Isabella', 'Guerrero', NULL, 3, 'Ministerio de Educación Pública (MEP)', 'student', 0);

-- 5. Professor Profiles
INSERT INTO professor_profile (id_professor, department, specialty, academic_degree, office_hours) VALUES
  (1, 'Ingeniería & Analítica EdTech', 'Arquitectura de Sistemas IA & Bases de Datos', 'B.Sc. Computer Engineering', 'Lunes & Miércoles 14:00–16:00'),
  (888, 'Evaluación Curricular', 'Matemáticas & Tutoría Adaptativa', 'Lic. Enseñanza de la Matemática', 'Martes & Jueves 10:00–12:00'),
  (10, 'Ciencias Exactas', 'Cálculo, Estadística & Mecánica Clásica', 'M.Sc. Matemática Aplicada', 'Lunes a Viernes 09:00–11:00'),
  (11, 'Ciencias Naturales & STEM', 'Biología Celular, Química & Genética', 'M.Sc. Biotecnología', 'Miércoles & Viernes 13:00–15:30');

-- 6. Student Profiles
INSERT INTO student_profile (id_student, learning_style, mascot_type, win_streak, utilization_index, battles_played, battles_won) VALUES
  (999, 'Visual', 'capybara', 5, 82, 14, 12),
  (2, 'Logico', 'capybara', 8, 91, 22, 19),
  (3, 'Significativo', 'sloth', 0, 15, 0, 0),
  (201, 'Visual', 'capybara', 4, 78, 11, 8),
  (202, 'Kinestesico', 'sloth', 2, 69, 9, 5),
  (203, 'Logico', 'capybara', 6, 86, 16, 13),
  (204, 'Significativo', 'capybara', 1, 64, 7, 4),
  (205, 'Visual', 'sloth', 3, 74, 10, 6),
  (206, 'Logico', 'capybara', 9, 94, 24, 21),
  (207, 'Visual', 'capybara', 7, 89, 18, 15),
  (208, 'Kinestesico', 'sloth', 3, 76, 12, 7),
  (209, 'Significativo', 'capybara', 5, 84, 15, 11),
  (210, 'Logico', 'sloth', 2, 68, 8, 5),
  (211, 'Visual', 'capybara', 4, 80, 13, 9),
  (212, 'Kinestesico', 'capybara', 3, 72, 10, 6),
  (213, 'Significativo', 'sloth', 6, 85, 14, 11);

-- 7. User-Section Assignments
INSERT INTO user_section (id_user, id_section, role_in_section) VALUES
  (1, 1, 'professor'), (1, 101, 'professor'),
  (888, 1, 'professor'), (888, 2, 'professor'),
  (10, 101, 'professor'), (10, 102, 'professor'), (10, 111, 'professor'),
  (11, 2, 'professor'), (11, 102, 'professor'), (11, 112, 'professor'),
  (999, 1, 'student'), (2, 1, 'student'), (2, 101, 'student'), (3, 101, 'student'),
  (201, 1, 'student'), (202, 1, 'student'), (203, 2, 'student'), (204, 2, 'student'),
  (205, 3, 'student'), (206, 102, 'student'), (207, 102, 'student'), (208, 111, 'student'),
  (209, 111, 'student'), (210, 4, 'student'), (211, 101, 'student'), (212, 112, 'student'),
  (213, 112, 'student');

-- 8. Subjects (4 core subjects matching Demo/dist)
INSERT INTO subject (id_subject, code, name_en, name_es, theme_color) VALUES
  (1, 'MATH', 'Math', 'Matemáticas', '#0f5449'),
  (2, 'SCI', 'Science', 'Ciencias', '#1b4332'),
  (3, 'SOC', 'Social Studies', 'Estudios Sociales', '#8c5319'),
  (4, 'ESP', 'Spanish', 'Español', '#6b21a8');

-- 9. Topics (20 topics across the 4 subjects)
INSERT INTO topic (id_topic, id_subject, name_en, name_es, grade_level, difficulty) VALUES
  (1, 1, 'Algebra', 'Álgebra Lineal y Ecuaciones', '7', 'Foundation'),
  (2, 1, 'Geometry', 'Geometría Analítica', '8', 'Intermediate'),
  (3, 1, 'Calculus', 'Cálculo Diferencial', '11', 'Advanced'),
  (4, 1, 'Statistics', 'Estadística y Probabilidad', '10', 'Intermediate'),
  (5, 1, 'Trigonometry', 'Trigonometría Aplicada', '10', 'Intermediate'),
  (6, 1, 'Linear Systems', 'Sistemas de Ecuaciones 3x3', '9', 'Intermediate'),
  (7, 2, 'Cell Biology', 'Biología Celular y Organelas', '7', 'Foundation'),
  (8, 2, 'Chemical Bonding', 'Enlaces Químicos y Estequiometría', '9', 'Intermediate'),
  (9, 2, 'Newtonian Mechanics', 'Dinámica y Leyes de Newton', '10', 'Intermediate'),
  (10, 2, 'Thermodynamics', 'Termodinámica y Entropía', '11', 'Advanced'),
  (11, 2, 'Genetics', 'Genética Molecular y ADN', '10', 'Advanced'),
  (12, 3, 'Costa Rican History', 'Historia Institucional de Costa Rica', '7', 'Foundation'),
  (13, 3, 'Civic Institutions', 'Educación Cívica y Democracia', '9', 'Foundation'),
  (14, 3, 'World Geography', 'Geografía Política y Demografía', '8', 'Intermediate'),
  (15, 3, 'Macroeconomics', 'Economía Política Global', '11', 'Advanced'),
  (16, 4, 'Morphosyntax', 'Morfosintaxis y Oración Compuesta', '8', 'Foundation'),
  (17, 4, 'Argumentative Essay', 'Ensayo Argumentativo Académico', '10', 'Intermediate'),
  (18, 4, 'Latin American Literature', 'Literatura Latinoamericana Contemporánea', '11', 'Intermediate'),
  (19, 4, 'Reading Comprehension', 'Comprensión Lectora Crítica', '7', 'Foundation'),
  (20, 4, 'Rhetoric', 'Retórica y Análisis del Discurso', '11', 'Advanced');

-- 10. Prerequisite Curriculum Graph (topic_father_son_relation)
INSERT INTO topic_father_son_relation (id_father_topic, id_son_topic, correlation_coefficient) VALUES
  (1, 6, 0.880),
  (1, 3, 0.850),
  (2, 5, 0.820),
  (5, 3, 0.790),
  (1, 4, 0.740),
  (7, 11, 0.840),
  (8, 10, 0.760),
  (9, 10, 0.810),
  (12, 13, 0.775),
  (16, 17, 0.830);

-- 11. Class Sessions (Clases activas en aulas reales)
INSERT INTO class_session (id_class, title_en, title_es, id_section, id_classroom, id_professor, id_subject, id_topic, schedule_slot, modality, attendance_pct) VALUES
  (1, 'Linear Equations & Modeling Lab', 'Laboratorio de Ecuaciones Lineales', 1, 1, 888, 1, 1, 'Mon 08:00–09:20', 'Interactive Socratic', 96),
  (2, 'Geometric Transformations in Plane', 'Transformaciones en el Plano', 1, 3, 888, 1, 2, 'Wed 09:40–11:00', 'Hybrid Arena', 92),
  (3, 'Descriptive Statistics & Probability', 'Estadística Descriptiva y Probabilidad', 101, 8, 1, 1, 4, 'Tue 10:00–11:20', 'Hybrid Arena', 98),
  (4, 'Differential Calculus Workshop', 'Taller de Cálculo Diferencial', 111, 6, 10, 1, 3, 'Thu 07:30–09:00', 'In-Person Lab', 95),
  (5, 'Cellular Microscopy & Organelles', 'Microscopía Celular y Organelas', 2, 2, 11, 2, 7, 'Mon 13:00–14:20', 'In-Person Lab', 94),
  (6, 'Newtonian Dynamics Experiments', 'Experimentos de Dinámica de Newton', 102, 5, 10, 2, 9, 'Wed 13:30–15:00', 'In-Person Lab', 97),
  (7, 'DNA Replication & Mendelian Crosses', 'Replicación del ADN y Genética', 102, 5, 11, 2, 11, 'Fri 08:00–09:30', 'Interactive Socratic', 96),
  (8, 'Thermodynamic Cycles Simulation', 'Simulación de Ciclos Termodinámicos', 111, 5, 10, 2, 10, 'Fri 10:00–11:30', 'Hybrid Arena', 91),
  (9, 'Costa Rican Institutional Reform 1948', 'Reforma Institucional de Costa Rica', 1, 4, 1, 3, 12, 'Tue 08:00–09:20', 'Interactive Socratic', 90),
  (10, 'National Civic Democracy Forum', 'Foro Nacional de Educación Cívica', 112, 7, 1, 3, 13, 'Thu 14:00–15:30', 'Hybrid Arena', 89),
  (11, 'Compound Syntax & Style Clinic', 'Clínica de Sintaxis Compuesta', 3, 4, 888, 4, 16, 'Tue 13:00–14:20', 'Interactive Socratic', 93),
  (12, 'Argumentative Essay Socratic Review', 'Revisión Socrática de Ensayo Argumentativo', 101, 4, 888, 4, 17, 'Thu 10:00–11:20', 'Interactive Socratic', 94);

-- 12. Quizzes & Questions
INSERT INTO quiz (id_quiz, title_en, title_es, id_subject, id_topic, id_professor, time_limit_min, question_count) VALUES
  (1, 'Algebra Foundations Sprint', 'Sprint de Fundamentos de Álgebra', 1, 1, 888, 15, 2),
  (2, 'Plane Geometry & Triangles', 'Geometría Plana y Triángulos', 1, 2, 888, 20, 2),
  (3, 'Derivatives & Rate of Change', 'Derivadas y Razón de Cambio', 1, 3, 10, 25, 2),
  (4, 'Probability Distributions Check', 'Control de Probabilidad y Varianza', 1, 4, 1, 20, 2),
  (5, 'Cell Structure Diagnostic', 'Diagnóstico de Estructura Celular', 2, 7, 11, 15, 2),
  (6, 'Newton Laws Arena Challenge', 'Reto Arena: Leyes de Newton', 2, 9, 10, 20, 2),
  (7, 'Costa Rican History Checkpoint', 'Evaluación de Historia Nacional', 3, 12, 1, 15, 2),
  (8, 'Critical Reading & Rhetoric', 'Lectura Crítica y Retórica', 4, 19, 888, 20, 2);

INSERT INTO quiz_question (id_question, id_quiz, prompt_en, prompt_es, correct_option, options_en, options_es, correct_index, socratic_hint_en, socratic_hint_es) VALUES
  (1, 1, 'Solve 3x - 7 = 14 for x.', 'Resuelve 3x - 7 = 14 para x.', 'x = 7', '["x = 5","x = 7","x = 9","x = 21"]', '["x = 5","x = 7","x = 9","x = 21"]', 1, 'Isolate the 3x term first by balancing both sides with +7.', 'Despeja primero 3x sumando 7 en ambos lados de la ecuación.'),
  (2, 1, 'Factor completely: x^2 - 9.', 'Factoriza completamente: x^2 - 9.', '(x - 3)(x + 3)', '["(x - 3)(x + 3)","(x - 9)(x + 1)","(x - 3)^2","x(x - 9)"]', '["(x - 3)(x + 3)","(x - 9)(x + 1)","(x - 3)^2","x(x - 9)"]', 0, 'Notice both terms are perfect squares separated by a minus sign.', 'Observa que ambos términos son cuadrados perfectos en resta.'),
  (3, 2, 'What is the sum of interior angles in any triangle?', '¿Cuánto suman los ángulos internos de cualquier triángulo?', '180°', '["90°","180°","270°","360°"]', '["90°","180°","270°","360°"]', 1, 'Compare a triangle to half of a rectangle divided along its diagonal.', 'Compara un triángulo con la mitad de un rectángulo dividido por su diagonal.'),
  (4, 2, 'Right triangle legs are 6 cm and 8 cm. Find hypotenuse.', 'Catetos de 6 cm y 8 cm: calcula la hipotenusa.', '10 cm', '["12 cm","14 cm","10 cm","48 cm"]', '["12 cm","14 cm","10 cm","48 cm"]', 2, 'Apply the Pythagorean relationship between squares of the two legs.', 'Aplica la relación pitagórica entre los cuadrados de los catetos.'),
  (5, 3, 'Compute d/dx (x^3 + 4x).', 'Calcula d/dx (x^3 + 4x).', '3x^2 + 4', '["3x^2 + 4","x^2 + 4","3x^3 + 4","3x + 4"]', '["3x^2 + 4","x^2 + 4","3x^3 + 4","3x + 4"]', 0, 'Apply the power rule to each term independently.', 'Aplica la regla de la potencia a cada término por separado.'),
  (6, 3, 'What does the first derivative represent geometrically?', '¿Qué representa geométricamente la primera derivada?', 'Instantaneous tangent slope', '["Area under the curve","Midpoint distance","Instantaneous tangent slope","Y-axis intercept"]', '["Área bajo la curva","Distancia del punto medio","Pendiente instantánea tangente","Intersección con el eje Y"]', 2, 'Think about the secant line as the interval approaches zero.', 'Piensa en la recta secante cuando el intervalo tiende a cero.'),
  (7, 4, 'What is the median of [4, 8, 15, 16, 23]?', '¿Cuál es la mediana de [4, 8, 15, 16, 23]?', '15', '["13.2","15","16","8"]', '["13.2","15","16","8"]', 1, 'Check whether the list is already sorted and pick the central element.', 'Verifica si la lista ya está ordenada y ubica el valor central.'),
  (8, 4, 'Two fair coins are tossed: probability of two heads?', 'Al lanzar dos monedas justas, ¿probabilidad de dos escudos?', '0.25 (25%)', '["0.50 (50%)","0.75 (75%)","0.125 (12.5%)","0.25 (25%)"]', '["0.50 (50%)","0.75 (75%)","0.125 (12.5%)","0.25 (25%)"]', 3, 'Count all equally likely pairs in the sample space.', 'Cuenta todos los pares posibles en el espacio muestral.'),
  (9, 5, 'Which organelle synthesizes ATP via cellular respiration?', '¿Qué organela sintetiza ATP mediante respiración celular?', 'Mitochondrion', '["Mitochondrion","Golgi apparatus","Lysosome","Ribosome"]', '["Mitocondria","Aparato de Golgi","Lisosoma","Ribosoma"]', 0, 'Recall which double-membrane organelle is the cell energy hub.', 'Recuerda qué organela de doble membrana produce energía celular.'),
  (10, 5, 'Where is genetic DNA stored in eukaryotic cells?', '¿Dónde se almacena el ADN genético en células eucariotas?', 'Nucleus', '["Cytoplasm","Nucleus","Cell wall","Vacuole"]', '["Citoplasma","Núcleo","Pared celular","Vacuola"]', 1, 'Distinguish membrane-bound compartments from the cytoplasm.', 'Distingue el compartimento con membrana nuclear del citoplasma.'),
  (11, 6, 'If net force doubles on constant mass, what happens to acceleration?', 'Si la fuerza neta se duplica con masa constante, ¿qué pasa con la aceleración?', 'It doubles', '["It halves","It stays constant","It doubles","It quadruples"]', '["Se reduce a la mitad","Permanece constante","Se duplica","Se cuadruplica"]', 2, 'Relate F, m, and a through Newton second law.', 'Relaciona F, m y a mediante la segunda ley de Newton.'),
  (12, 6, 'SI unit of force derived from kg·m/s^2:', 'Unidad SI de fuerza equivalente a kg·m/s^2:', 'Newton (N)', '["Joule (J)","Watt (W)","Pascal (Pa)","Newton (N)"]', '["Julio (J)","Vatio (W)","Pascal (Pa)","Newton (N)"]', 3, 'Named after the physicist who formulated the three laws of motion.', 'Lleva el nombre del físico que formuló las leyes del movimiento.'),
  (13, 7, 'In which year did Costa Rica abolish its standing army?', '¿En qué año abolió Costa Rica su ejército permanente?', '1948', '["1948","1821","1856","1953"]', '["1948","1821","1856","1953"]', 0, 'Look at the constitutional milestone of December 1st.', 'Ubica el hito constitucional del 1 de diciembre.'),
  (14, 7, 'Which institution was created in 1949 to oversee elections?', '¿Qué institución se creó en 1949 para garantizar las elecciones?', 'TSE (Tribunal Supremo de Elecciones)', '["ICE","TSE (Tribunal Supremo de Elecciones)","CCSS","INS"]', '["ICE","TSE (Tribunal Supremo de Elecciones)","CCSS","INS"]', 1, 'It acts as an independent fourth branch for electoral integrity.', 'Funciona como un poder electoral autónomo.'),
  (15, 8, 'What distinguishes a thesis statement from a factual summary?', '¿Qué distingue una tesis argumentativa de un resumen factual?', 'A defensible claim requiring evidence', '["A list of historical dates","A neutral dictionary definition","A defensible claim requiring evidence","A concluding bibliography"]', '["Una lista de fechas históricas","Una definición neutral de diccionario","Una afirmación defendible que requiere evidencia","Una bibliografía final"]', 2, 'Ask whether a reader could reasonably disagree and ask why.', 'Pregúntate si un lector podría debatir la afirmación con evidencia.'),
  (16, 8, 'Identify the rhetorical appeal grounded in data and reasoning:', 'Identifica el recurso retórico basado en datos y razonamiento:', 'Logos', '["Ethos","Pathos","Kairos","Logos"]', '["Ethos","Pathos","Kairos","Logos"]', 3, 'Contrast credibility (ethos) and emotion (pathos) with logic.', 'Contrasta credibilidad (ethos) y emoción (pathos) con lógica.');

-- 12b. Topic Study Resources (topic_resource)
INSERT INTO topic_resource (id_resource, id_topic, title_en, title_es, resource_type, summary_en, summary_es, duration_min) VALUES
  (1, 1, 'Balancing Linear Equations Step-by-Step', 'Despeje de Ecuaciones Lineales Paso a Paso', 'Video Guide', 'Visual walkthrough on isolating variables while keeping algebraic balance across equality signs.', 'Guía visual para despejar variables manteniendo el equilibrio algebraico en ambos lados.', 8),
  (2, 2, 'Pythagorean Theorem & Angle Proofs', 'Teorema de Pitágoras y Ángulos en el Plano', 'Formula Sheet', 'Reference sheet covering triangle interior angle sums, special right triangles, and coordinate distance.', 'Ficha de referencia sobre suma de ángulos internos, triángulos rectángulos y distancia en el plano.', 6),
  (3, 3, 'Power Rule & Tangent Slope Lab', 'Laboratorio de Regla de la Potencia y Tangentes', 'Interactive Lab', 'Guided intuition connecting secant approximations to instantaneous derivatives and polynomial rules.', 'Práctica guiada que conecta rectas secantes con derivadas instantáneas y regla de la potencia.', 12),
  (4, 4, 'Central Tendency & Probability Trees', 'Tendencia Central y Árboles de Probabilidad', 'Socratic Case', 'Worked scenarios comparing mean, median, variance, and compound sample spaces.', 'Casos resueltos comparando media, mediana, varianza y espacios muestrales compuestos.', 10),
  (5, 5, 'Unit Circle & Right-Triangle Ratios', 'Círculo Unitario y Razones Trigonométricas', 'Formula Sheet', 'Sine, cosine, tangent identities and angle conversion table for grade 10 problems.', 'Identidades de seno, coseno y tangente junto con tabla de conversión angular.', 7),
  (6, 7, 'Eukaryotic Organelles & ATP Synthesis', 'Organelas Eucariotas y Síntesis de ATP', 'Video Guide', 'Annotated tour of the nucleus, mitochondrion, ribosomes, and membrane transport mechanisms.', 'Recorrido anotado por núcleo, mitocondria, ribosomas y transporte de membrana.', 9),
  (7, 8, 'Covalent vs. Ionic Bonding Explorer', 'Explorador de Enlaces Covalentes e Iónicos', 'Interactive Lab', 'Electronegativity differences, Lewis structures, and balancing stoichiometric equations.', 'Diferencias de electronegatividad, estructuras de Lewis y balanceo estequiométrico.', 11),
  (8, 9, 'Free-Body Diagrams & Newton Laws', 'Diagramas de Cuerpo Libre y Leyes de Newton', 'Formula Sheet', 'Force decomposition checklist (weight, normal, friction) with F = m·a unit analysis.', 'Lista de verificación para descomponer fuerzas (peso, normal, fricción) con análisis dimensional.', 8),
  (9, 11, 'DNA Replication & Codon Translation', 'Replicación del ADN y Traducción Genética', 'Socratic Case', 'Step-by-step transcription from DNA template strands to mRNA codons and amino acids.', 'Transcripción paso a paso desde hebras molde de ADN hacia codones de ARNm y aminoácidos.', 10),
  (10, 12, '1948 Reform & Costa Rican Institutions', 'Reforma de 1948 e Instituciones Costarricenses', 'Reading Guide', 'Timeline of the Second Republic, army abolition, and creation of autonomous public institutions.', 'Línea temporal de la Segunda República, abolición del ejército y garantías constitucionales.', 9),
  (11, 13, 'Electoral Autonomy & Civic Branches', 'Autonomía Electoral y Poderes de la República', 'Socratic Case', 'Comparative civic map explaining the role of the TSE and democratic checks and balances.', 'Mapa cívico comparativo sobre el papel del TSE y los pesos y contrapesos democráticos.', 8),
  (12, 14, 'World Political Regions & Demographics', 'Regiones Políticas Mundiales y Demografía', 'Interactive Lab', 'Population pyramids, migration corridors, and regional resource distribution indicators.', 'Pirámides poblacionales, corredores migratorios e indicadores de distribución regional.', 10),
  (13, 16, 'Compound Sentence Clauses & Syntax', 'Oración Compuesta y Análisis Sintáctico', 'Formula Sheet', 'Classification chart of coordinated and subordinated clauses with punctuation rules.', 'Tabla clasificatoria de oraciones coordinadas y subordinadas con reglas de puntuación.', 7),
  (14, 17, 'Thesis Statements & Counterarguments', 'Tesis Argumentativas y Contraargumentos', 'Reading Guide', 'Structure blueprint for academic essays using evidence-backed claims and refutation.', 'Plantilla estructural para ensayos académicos con tesis defendible y refutación.', 9),
  (15, 19, 'Critical Reading & Rhetorical Appeals', 'Lectura Crítica y Recursos Retóricos', 'Video Guide', 'Distinguishing ethos, pathos, and logos in editorials and scientific divulgation texts.', 'Diferenciación de ethos, pathos y logos en editoriales y textos de divulgación.', 8);

-- 13. Assignments (Tareas)
INSERT INTO assignment (id_assignment, title_en, title_es, id_section, id_topic, id_professor, due_date, completion_rate, avg_score) VALUES
  (1, 'Linear Systems Problem Set #1', 'Guía de Ecuaciones Lineales #1', 1, 1, 888, '2026-12-18', 92, 86.4),
  (2, 'Pythagorean Geometry Proofs', 'Demostraciones de Geometría Plana', 1, 2, 888, '2026-12-20', 78, 71.5),
  (3, 'Network Telemetry Variance Lab', 'Laboratorio de Varianza y Estadística', 101, 4, 1, 2026-12-22, 88, 84.0),
  (4, 'Limits & Derivatives Practice', 'Práctica de Límites y Derivadas', 111, 3, 10, 2026-12-19, 95, 89.2),
  (5, 'Eukaryotic Cell Atlas', 'Atlas Interactivo de Célula Eucariota', 2, 7, 11, 2026-12-21, 90, 88.1),
  (6, 'Free-Body Diagrams Portfolio', 'Portafolio de Diagramas de Cuerpo Libre', 102, 9, 10, 2026-12-23, 85, 82.7),
  (7, 'DNA Transcription Case Study', 'Estudio de Caso: Transcripción del ADN', 102, 11, 11, 2026-12-26, 81, 87.3),
  (8, '1948 Constitutional Essay', 'Ensayo Histórico Constitución 1949', 1, 12, 1, 2026-12-24, 87, 83.5),
  (9, 'Compound Sentences Workshop', 'Taller de Oración Compuesta', 3, 16, 888, 2026-12-20, 84, 79.8),
  (10, 'Socratic Debate Brief', 'Guía de Debate Socrático', 101, 17, 888, 2026-12-27, 76, 85.1);

-- 14. Student Topic Mastery Scores (includes required Demo/dist ID 999 rows 1–4)
INSERT INTO student_topic_score (id_user, id_topic, topic_name, subject_name, score, last_updated) VALUES
  (999, 1, 'Algebra', 'Math', 85, '2026-12-10'),
  (999, 2, 'Geometry', 'Math', 45, '2026-12-10'),
  (999, 3, 'Calculus', 'Math', 92, '2026-12-10'),
  (999, 4, 'Statistics', 'Math', 60, '2026-12-10'),
  (999, 7, 'Cell Biology', 'Science', 78, '2026-12-09'),
  (999, 9, 'Newtonian Mechanics', 'Science', 72, '2026-12-09'),
  (999, 12, 'Costa Rican History', 'Social Studies', 88, '2026-12-08'),
  (999, 16, 'Morphosyntax', 'Spanish', 81, '2026-12-08'),
  (2, 1, 'Algebra', 'Math', 96, '2026-12-10'),
  (2, 2, 'Geometry', 'Math', 89, '2026-12-10'),
  (2, 3, 'Calculus', 'Math', 94, '2026-12-10'),
  (2, 4, 'Statistics', 'Math', 91, '2026-12-10'),
  (2, 9, 'Newtonian Mechanics', 'Science', 90, '2026-12-09'),
  (2, 11, 'Genetics', 'Science', 87, '2026-12-09'),
  (2, 12, 'Costa Rican History', 'Social Studies', 85, '2026-12-08'),
  (2, 17, 'Argumentative Essay', 'Spanish', 93, '2026-12-08'),
  (201, 1, 'Algebra', 'Math', 82, '2026-12-10'),
  (201, 2, 'Geometry', 'Math', 68, '2026-12-10'),
  (202, 1, 'Algebra', 'Math', 74, '2026-12-10'),
  (202, 7, 'Cell Biology', 'Science', 79, '2026-12-09'),
  (203, 7, 'Cell Biology', 'Science', 91, '2026-12-10'),
  (203, 11, 'Genetics', 'Science', 84, '2026-12-09'),
  (206, 3, 'Calculus', 'Math', 97, '2026-12-10'),
  (206, 9, 'Newtonian Mechanics', 'Science', 95, '2026-12-10'),
  (207, 3, 'Calculus', 'Math', 91, '2026-12-10'),
  (207, 11, 'Genetics', 'Science', 93, '2026-12-10'),
  (208, 10, 'Thermodynamics', 'Science', 80, '2026-12-09'),
  (209, 5, 'Trigonometry', 'Math', 88, '2026-12-09'),
  (211, 4, 'Statistics', 'Math', 86, '2026-12-10'),
  (211, 17, 'Argumentative Essay', 'Spanish', 84, '2026-12-09'),
  (212, 13, 'Civic Institutions', 'Social Studies', 77, '2026-12-09'),
  (213, 19, 'Reading Comprehension', 'Spanish', 90, '2026-12-10');

-- 15. Real-Time 1v1 Battle History (battle_minigame)
INSERT INTO battle_minigame (id_battle, room_code, id_subject, id_topic, id_player_one, id_player_two, id_winner, rounds_played, avg_delta_ms, critical_hits, sudden_death_triggered, played_at) VALUES
  (1, 'ROOM-999-201', 1, 1, 999, 201, 999, 5, 1140, 2, 1, '2026-12-10 14:22:00'),
  (2, 'ROOM-2-206', 1, 3, 2, 206, 206, 6, 890, 3, 1, '2026-12-10 15:05:00'),
  (3, 'ROOM-2-999', 1, 1, 2, 999, 2, 4, 960, 2, 0, '2026-12-10 16:12:00'),
  (4, 'ROOM-203-204', 2, 7, 203, 204, 203, 5, 1320, 1, 1, '2026-12-09 11:40:00'),
  (5, 'ROOM-207-208', 2, 9, 207, 208, 207, 5, 1080, 2, 1, '2026-12-09 13:15:00'),
  (6, 'ROOM-999-202', 1, 2, 999, 202, 202, 6, 1450, 2, 1, '2026-12-08 10:30:00'),
  (7, 'ROOM-206-209', 1, 5, 206, 209, 206, 4, 910, 3, 0, '2026-12-08 16:45:00'),
  (8, 'ROOM-211-210', 4, 17, 211, 210, 211, 5, 1210, 1, 1, '2026-12-07 09:20:00'),
  (9, 'ROOM-213-212', 3, 13, 213, 212, 213, 5, 1180, 2, 0, '2026-12-07 14:00:00'),
  (10, 'ROOM-2-207', 2, 11, 2, 207, 2, 6, 940, 2, 1, '2026-12-06 17:10:00'),
  (11, 'ROOM-201-205', 4, 16, 201, 205, 201, 4, 1290, 1, 0, '2026-12-05 11:15:00'),
  (12, 'ROOM-999-211', 1, 4, 999, 211, 999, 5, 1050, 2, 1, '2026-12-05 15:50:00');
