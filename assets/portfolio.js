/**
 * Portfolio Interactive Module (assets/portfolio.js)
 * Progressive enhancement: Language toggle (EN/ES), Theme toggle (Light/Dark),
 * Interactive HA cluster filter, Obfuscated email assembly, and subtle scroll reveals.
 */

const TRANSLATIONS = {
  en: {
    page_title: 'Leonardo Escobar | AI, Database & Infrastructure Engineer',
    skip_link: 'Skip to main content',
    nav_impact: 'Impact',
    nav_experience: 'Experience',
    nav_arenai: 'ArenAI',
    nav_stack: 'Stack',
    nav_research: 'Research',
    nav_contact: 'Contact',
    nav_primary_label: 'Primary',
    theme_toggle_label: 'Switch color theme',
    theme_light: 'Light',
    theme_dark: 'Dark',
    lang_toggle_label: 'Cambiar idioma a Español',
    focus_bar_label: 'Highlight experience by role focus',
    focus_prefix: 'Role focus:',
    focus_all: 'All Roles',
    focus_ai: 'AI / ML Engineer',
    focus_data: 'Data & DB Engineer',
    focus_infra: 'ICT Systems Architect',
    focus_announce_all: 'Showing all portfolio sections without role highlight',
    focus_announce_ai: 'Highlighting experience and stack for AI / ML Engineer',
    focus_announce_data: 'Highlighting experience and stack for Data & DB Engineer',
    focus_announce_infra: 'Highlighting experience and stack for ICT Systems Architect',
    focus_copy_btn: 'Copy view link',
    focus_copied_msg: 'Copied shareable link: {url}',
    focus_copy_fallback_msg: 'Shareable link ready in address bar: {url}',
    filter_bar_label: 'Filter production platforms',
    hero_meta: 'Leonardo Josué Escobar Solís · Alajuela, Costa Rica',
    hero_h1: 'AI, Database & Infrastructure Engineer',
    hero_lead:
      'At Huawei Technologies, I administer high-availability relational and distributed database clusters, Apache Spark pipelines, and hybrid cloud infrastructure supporting core network operations.',
    cta_arenai: 'View ArenAI',
    cta_contact: 'Contact',
    cta_cv: 'Download CV (PDF)',
    kpi_1_val: '3rd Worldwide',
    kpi_1_label: 'Huawei ICT Competition Global Final (Computing Track, 9th Ed.)',
    kpi_2_val: '~100% SLA',
    kpi_2_label: 'Sustained production availability with zero SLA penalties under my responsibility',
    kpi_3_val: '10 HA Clusters · 100s TB',
    kpi_3_label: '~5 Oracle, 3 GaussDB & 2 PostgreSQL clusters + Apache Spark network analytics',

    impact_h2: 'Production Impact',
    impact_lead:
      'Quantifiable operational scope across high-availability database clusters and real-time network data processing pipelines in enterprise telecommunications.',
    filter_all: 'All Systems',
    filter_oracle: 'Oracle HA (~5)',
    filter_gauss: 'GaussDB (3)',
    filter_pg: 'PostgreSQL (2)',
    filter_spark: 'Apache Spark',
    filter_empty: 'No clusters match this filter.',
    impact_table_caption: 'Production database and analytics footprint administered at Huawei Technologies',
    th_system: 'Platform / Engine',
    th_scale: 'Production Scale',
    th_role: 'Operational Role & Workload',
    th_sla: 'Reliability Outcome',
    td_oracle_sys: 'Oracle Database HA',
    td_oracle_scale: '~5 HA Clusters',
    td_oracle_role: 'Supports core transactional OSS workloads and network state persistence',
    td_oracle_sla: '~100% SLA · Zero penalties',
    td_gauss_sys: 'GaussDB / openGauss',
    td_gauss_scale: '3 Clusters · Hundreds of TB',
    td_gauss_role: 'Distributed high-volume storage and analytical query processing across network nodes',
    td_gauss_sla: '~100% SLA · Zero penalties',
    td_pg_sys: 'PostgreSQL HA',
    td_pg_scale: '2 HA Clusters',
    td_pg_role: 'Service metadata, configuration registries, and relational reporting pipelines',
    td_pg_sla: '~100% SLA · Zero penalties',
    td_spark_sys: 'Apache Spark',
    td_spark_scale: 'Mirrored Network Traffic',
    td_spark_role: 'Processes a continuous copy of core network traffic for service assurance',
    td_spark_sla: 'Continuous stream processing',
    fig_ha_caption: 'High-availability database topology (~5 Oracle, 3 GaussDB, 2 PostgreSQL clusters) and Apache Spark traffic pipeline.',
    impact_cases_h3: 'Selected Engineering Cases',
    ic_lbl_problem: 'Problem',
    ic_lbl_decision: 'Decision',
    ic_lbl_outcome: 'Outcome',
    ic1_title: 'HA Telecom Database Fleet',
    ic1_problem: 'Nearly all core network traffic depends on continuous uptime across multi-engine Oracle, GaussDB, and PostgreSQL clusters.',
    ic1_decision: 'Standardized failover validation, query tuning, and capacity health checks across ~10 HA clusters totaling hundreds of TB.',
    ic1_outcome: 'Sustained ~100% service-level availability with zero SLA penalties under direct operational responsibility.',
    ic2_title: 'MEP Data Normalization & Migration',
    ic2_problem: 'National institutional agreements were tracked in fragmented spreadsheets without relational integrity or unified KPIs.',
    ic2_decision: 'Normalized the inventory model, built a Power BI pipeline, and authored the migration strategy to SQL and PostgreSQL.',
    ic2_outcome: 'Delivered an auditable national reporting baseline and a clear technical path off spreadsheet workflows.',
    ic3_title: 'ArenAI Real-Time Duels & Socratic AI',
    ic3_problem: 'Generic AI tutors reveal direct answers, and synchronous 1v1 quizzes risk clock-skew and race conditions.',
    ic3_decision: 'Constrained Gemini/Ollama prompts by cognitive profile and built server-authoritative Socket.IO 8s Sudden Death duels over MySQL 8 / openGauss.',
    ic3_outcome: "Huawei ICT Innovation Global Semifinalist (10th Ed.) and recognized before Costa Rica's Ministry of Public Education (MEP).",

    exp_h2: 'Professional Experience',
    exp_lead:
      'Progression across infrastructure engineering, distributed database administration, and data analytics in telecommunications and public education.',
    exp_role1_title: 'ICT Infrastructure, Architecture & Software (A&S) / OSS Systems Engineer',
    exp_role1_meta: 'Huawei Technologies · Jan 2026 – Present',
    exp_role1_b1:
      'Administer ~5 Oracle HA clusters, 3 distributed GaussDB clusters totaling hundreds of TB, and 2 PostgreSQL clusters that together support nearly all core network traffic.',
    exp_role1_b2:
      'Maintain near-100% service-level availability (SLA) with zero financial penalties under direct operational responsibility through proactive failover testing and query optimization.',
    exp_role1_b3:
      'Operate enterprise Linux environments (openEuler, EulerOS, RHEL) on Kunpeng ARM64 and x86 servers across Huawei Cloud (ECS, VPC, OBS, EVS).',
    exp_role2_title: 'Data Analytics & Service Assurance Engineer',
    exp_role2_meta: 'Huawei Technologies · Apr 2025 – Jan 2026',
    exp_role2_b1:
      'Operated Apache Spark pipelines processing a mirrored copy of network traffic to monitor service quality indicators and detect operational anomalies.',
    exp_role2_b2:
      'Developed SQL and Python diagnostic workflows consolidating telemetry across Oracle SQL, GaussDB, and PostgreSQL production instances.',
    exp_role3_title: 'A&S Engineering Intern',
    exp_role3_meta: 'Huawei Technologies · Apr 2024 – Apr 2025',
    exp_role3_b1:
      'Automated database health checks, log collection, and capacity reporting scripts using Python and SQL across Linux server fleets.',
    exp_role3_b2:
      'Supported Docker containerization and virtualized cloud deployments within isolated VPC environments.',
    exp_role4_title: 'Data Consultant',
    exp_role4_meta: 'Ministerio de Educación Pública (MEP), Costa Rica · 2023',
    exp_role4_b1:
      'Normalized the institutional agreements inventory, eliminating duplicate records and standardizing relational data definitions.',
    exp_role4_b2:
      'Built an executive business intelligence pipeline in Power BI and authored the technical migration strategy toward SQL and PostgreSQL.',

    arenai_h2: 'Featured Project: ArenAI',
    arenai_lead:
      'Adaptive EdTech platform combining guided Socratic AI tutoring with synchronous 1v1 academic battles and topic-level analytics for educators.',
    arenai_prob_h3: 'Problem & Engineering Architecture',
    arenai_prob_p1:
      'Conventional AI chat tools give students direct answers rather than building reasoning skills. ArenAI constrains LLM agents (via Gemini API and local Ollama models with Qwen and Gemma) using dynamic system prompts adapted to each student’s diagnosed cognitive profile, guiding learners through Socratic questioning without revealing solutions.',
    arenai_prob_p2:
      'Built with React 19, Ionic 8, and Capacitor 7 on the client and Node.js, Express, TypeScript, and Socket.IO on the backend over an 18+ entity MySQL 8 / openGauss schema. Features a race-condition-safe 1v1 multiplayer engine with an 8-second Sudden Death timer plus a self-contained browser demo powered by a 17-table SQLite WASM database, interactive prerequisite graph, lazy 3D topic globe with 2D fallback, AI quiz generator, and Web Speech API voice input.',
    arenai_recognition:
      'Recognition: Global Semifinalist at the Huawei ICT Innovation Competition (10th Edition) and demonstrated before the Ministry of Public Education (MEP) of Costa Rica.',
    arenai_cta_demo: 'Launch Live Demo',
    arenai_cta_arch: 'Read Technical Case Study',
    arenai_note:
      'Note: Demo test accounts exist exclusively inside the /arenai/ sandbox environment and are isolated from production systems.',
    arenai_audit_cta: 'Read Technical Case Study',
    fig_arenai_caption: 'ArenAI multi-role client-server architecture and standalone browser execution layer.',

    profile_drawer_btn: 'Profile',
    drawer_subtitle: 'AI, Database & ICT Infrastructure Engineer · Huawei Technologies',
    drawer_langs: 'Human Languages: Spanish (Native) · English (Advanced C1)',

    stack_h2: 'AI, Data & Infrastructure Stack',
    stack_lead:
      'Production technologies organized by architectural responsibility, from bare-metal Linux and distributed databases to LLM orchestration.',
    stack_layer1_h3: 'Databases & Big Data Processing',
    stack_layer1_p:
      'Oracle SQL (HA clustering, tuning), GaussDB / openGauss (distributed multi-TB clusters), PostgreSQL, MySQL 8, Apache Spark (mirrored network traffic analytics), Power BI.',
    stack_layer2_h3: 'Linux Systems, Compute & Hybrid Cloud',
    stack_layer2_p:
      'openEuler, EulerOS, Red Hat Enterprise Linux (RHEL), Kunpeng ARM64 architecture, Docker, Huawei Cloud (ECS, VPC, OBS, EVS), Google Cloud (Cloud Run, Cloud SQL, Cloud Storage).',
    stack_layer3_h3: 'AI Engineering & Full-Stack Software',
    stack_layer3_p:
      'Gemini API, Ollama (local inference with Qwen and Gemma), Python (Flask), Node.js, TypeScript, React 19, Ionic 8, Capacitor 7, Socket.IO (WebSockets).',
    stack_layer4_h3: 'Languages & Communication',
    stack_layer4_p:
      'Spanish (Native), English (Advanced, C1). Technical documentation, cross-regional engineering collaboration, and executive reporting.',
    lab_summary: 'Lab: Jonsbo N4 Local AI Infrastructure Testbed (View Hardware & Roadmap)',
    lab_intro:
      'Personal bare-metal homelab built to test local LLM inference, container orchestration, and storage-backed retrieval pipelines outside production environments.',
    lab_completed_h4: 'Operational & Completed',
    lab_completed_li1: 'Chassis & Compute: Jonsbo N4 Micro-ATX NAS with AMD Ryzen 7 5700G (8C/16T), ASUS B550M, 32 GB DDR4 RAM, and Agiler 600W SFX PSU.',
    lab_completed_li2: 'Storage Array (12.5 TB Total): 500 GB SATA SSD (boot and active services) + 4 TB HDD + 8 TB HDD.',
    lab_completed_li3: 'Hypervisor: Proxmox VE deployed and operational for virtual machines and LXC containers.',
    lab_planned_h4: 'Planned AI Roadmap (In Progress)',
    lab_planned_li1: 'Ollama LXC Integration: Deploying containerized local LLM inference on Proxmox VE.',
    lab_planned_li2: 'Distributed Inference Pipeline: Connecting NAS storage with a desktop workstation (AMD Radeon RX 7800 XT) for heavy local AI workloads.',
    lab_planned_li3: 'RAG Knowledge Mounts: Configuring dataset directories on the 8 TB and 4 TB arrays for local embeddings and retrieval-augmented generation.',
    lab_tabs_label: 'Jonsbo N4 architectural layers',
    lab_tab_compute: 'Compute & Chassis (Proxmox VE)',
    lab_tab_storage: '12.5 TB Storage Layout',
    lab_tab_ai: 'Planned AI Roadmap (Ollama + RX 7800 XT)',
    lab_l1_status: 'Operational',
    lab_l1_title: 'Compute & Chassis Architecture',
    lab_l1_desc: 'Jonsbo N4 Micro-ATX chassis powered by AMD Ryzen 7 5700G (8C/16T), ASUS B550M motherboard, 32 GB DDR4 memory, and Agiler 600W SFX PSU running Proxmox VE for isolated LXC containers and VMs.',
    lab_l1_meta: 'Status: Physical assembly and Proxmox VE hypervisor completed.',
    lab_l2_status: 'Operational',
    lab_l2_title: '12.5 TB Multi-Tier Storage Backplane',
    lab_l2_desc: 'Hot-swap 3.5-inch SATA backplane separating boot OS and active services (500 GB SATA SSD) from secondary snapshots (4 TB HDD) and mass corpus storage (8 TB HDD).',
    lab_l2_meta: 'Layout: 500 GB SATA SSD + 4 TB HDD + 8 TB HDD active under Proxmox VE.',
    lab_l3_status: 'In Roadmap',
    lab_l3_title: 'Local LLM & Distributed Inference Roadmap',
    lab_l3_desc: 'Containerized Ollama LXC deployment on Proxmox VE connected over LAN to an AMD Radeon RX 7800 XT desktop workstation, backed by local RAG datasets on the 8 TB / 4 TB HDD arrays.',
    lab_l3_meta: 'Status: Planned architecture phases for local LLM inference and RAG mounts.',

    research_h2: 'Research & Technical Writing',
    research_lead:
      'Independent theoretical explorations and technical manuscripts hosted in Google Drive, spanning photonics, molecular DNA storage, neuromorphic wireless, post-quantum cryptography, microgrids, BCI, agroecology, soft robotics, and materials labs.',
    research_hub_cta: 'Explore Full Research Hub',
    research_repo_link: 'Open Google Drive Research Folder',
    research_notes_link: 'Engineering Notes Hub',
    research_search_label: 'Search manuscripts',
    research_search_ph: 'Search manuscripts (6G, DNA, PINN, BCI, PQC, LoRaWAN...)',
    research_clear: 'Clear',
    research_count_all: '10 of 10 manuscripts',
    research_count_tpl: '{shown} of {total} manuscripts',
    research_view_label: 'Publication layout view',
    research_view_list: 'List view',
    research_view_grid: 'Grid view',
    research_empty: 'No manuscripts match your search query.',
    pub_open_paper: 'Read Full Paper',
    pub_open_split: 'Split View',
    pub_doc_link: 'Google Doc',
    pub_folder_link: 'Drive Folder',
    reader_close: 'Close',

    edu_h2: 'Awards & Academic Background',
    edu_lead:
      'Global competition honors and university degrees in computer engineering and IT project management.',
    awards_h3: 'International Awards',
    award1_title: '3rd Place Worldwide · Huawei ICT Competition Global Final',
    award1_meta: 'Computing Track · 9th Edition',
    award1_desc:
      'Ranked 3rd globally after national and regional qualifiers, evaluated on enterprise Linux (openEuler), Kunpeng ARM64 architecture, and distributed openGauss databases.',
    award2_title: 'Global Semifinalist · Huawei ICT Innovation Competition',
    award2_meta: '10th Edition · Lead Architect of ArenAI',
    award2_desc:
      'Selected as a global semifinalist for designing and building the ArenAI adaptive Socratic EdTech platform.',
    degrees_h3: 'University Education (ULACIT)',
    deg1_title: 'Master of Information Technology with emphasis in Project Management',
    deg1_meta: 'ULACIT · 2026 – 2027 (In Progress)',
    deg1_desc: 'Graduate studies focused on IT governance, enterprise project execution, risk management, and service delivery.',
    deg2_title: 'B.Sc. Computer Engineering',
    deg2_meta: 'ULACIT · 2021 – 2024 (Graduated with Honors)',
    deg2_desc: 'Undergraduate degree completed with academic honors, specializing in software architecture, database systems, and computer networks.',

    contact_h2: 'Contact & Direct Links',
    contact_lead:
      'Available for discussions regarding AI/ML Engineering, Database & Data Engineering, and ICT Systems Architecture roles.',
    contact_loc_label: 'Location',
    contact_loc_val: 'Alajuela, Costa Rica',
    contact_email_label: 'Email (Obfuscated against scrapers)',
    contact_copy_btn: 'Copy Email',
    contact_copied_msg: 'Copied {email} to clipboard',
    contact_copy_fallback_msg: 'Email ready to copy: {email}',
    contact_github_label: 'GitHub',
    contact_linkedin_label: 'LinkedIn',
    contact_cv_label: 'Curriculum Vitae',
    contact_print_btn: 'Print 2-Page CV',
    footer_copy: 'Leonardo Josué Escobar Solís · Alajuela, Costa Rica · Built with semantic HTML, CSS tokens, and zero external runtime dependencies.',
    footer_research: 'Research Hub',
    footer_notes: 'Technical Notes',
    footer_arenai: 'ArenAI Case Study',
    footer_top: 'Top',
    back_to_top: 'Back to top'
  },
  es: {
    page_title: 'Leonardo Escobar | Ingeniero de IA, Bases de Datos e Infraestructura',
    skip_link: 'Saltar al contenido principal',
    nav_impact: 'Impacto',
    nav_experience: 'Experiencia',
    nav_arenai: 'ArenAI',
    nav_stack: 'Stack',
    nav_research: 'Investigación',
    nav_contact: 'Contacto',
    nav_primary_label: 'Navegación principal',
    theme_toggle_label: 'Cambiar tema de color',
    theme_light: 'Claro',
    theme_dark: 'Oscuro',
    lang_toggle_label: 'Switch language to English',
    focus_bar_label: 'Resaltar experiencia según perfil del rol',
    focus_prefix: 'Enfoque de rol:',
    focus_all: 'Todos los Roles',
    focus_ai: 'Ingeniero IA / ML',
    focus_data: 'Ingeniero de Datos y BD',
    focus_infra: 'Arquitecto de Sistemas TIC',
    focus_announce_all: 'Mostrando todas las secciones sin resaltado por rol',
    focus_announce_ai: 'Resaltando experiencia y stack para Ingeniero IA / ML',
    focus_announce_data: 'Resaltando experiencia y stack para Ingeniero de Datos y BD',
    focus_announce_infra: 'Resaltando experiencia y stack para Arquitecto de Sistemas TIC',
    focus_copy_btn: 'Copiar enlace de vista',
    focus_copied_msg: 'Enlace copiado: {url}',
    focus_copy_fallback_msg: 'Enlace disponible en la barra de direcciones: {url}',
    filter_bar_label: 'Filtrar plataformas en producción',
    hero_meta: 'Leonardo Josué Escobar Solís · Alajuela, Costa Rica',
    hero_h1: 'Ingeniero de IA, Datos e Infraestructura',
    hero_lead:
      'En Huawei Technologies, administro clústeres de bases de datos relacionales y distribuidas en alta disponibilidad, pipelines de Apache Spark e infraestructura de nube híbrida que soportan la operación de red.',
    cta_arenai: 'Ver ArenAI',
    cta_contact: 'Contacto',
    cta_cv: 'Descargar CV (PDF)',
    kpi_1_val: '3.º a Nivel Mundial',
    kpi_1_label: 'Final Global de Huawei ICT Competition (Computing Track, 9.ª Ed.)',
    kpi_2_val: '~100% SLA',
    kpi_2_label: 'Disponibilidad sostenida en producción con cero multas bajo mi responsabilidad',
    kpi_3_val: '10 Clústeres HA · 100s TB',
    kpi_3_label: '~5 clústeres Oracle, 3 GaussDB y 2 PostgreSQL + analítica en Apache Spark',

    impact_h2: 'Impacto en Producción',
    impact_lead:
      'Alcance operativo cuantificable en clústeres de bases de datos en alta disponibilidad y procesamiento de tráfico de red en telecomunicaciones empresariales.',
    filter_all: 'Todos los Sistemas',
    filter_oracle: 'Oracle HA (~5)',
    filter_gauss: 'GaussDB (3)',
    filter_pg: 'PostgreSQL (2)',
    filter_spark: 'Apache Spark',
    filter_empty: 'Ningún clúster coincide con este filtro.',
    impact_table_caption: 'Huella de bases de datos y analítica en producción administrada en Huawei Technologies',
    th_system: 'Plataforma / Motor',
    th_scale: 'Escala en Producción',
    th_role: 'Rol Operativo y Carga de Trabajo',
    th_sla: 'Resultado de Confiabilidad',
    td_oracle_sys: 'Oracle Database HA',
    td_oracle_scale: '~5 Clústeres HA',
    td_oracle_role: 'Soporta cargas transaccionales OSS críticas y persistencia de estado de red',
    td_oracle_sla: '~100% SLA · Cero multas',
    td_gauss_sys: 'GaussDB / openGauss',
    td_gauss_scale: '3 Clústeres · Cientos de TB',
    td_gauss_role: 'Almacenamiento distribuido de alto volumen y consultas analíticas en nodos de red',
    td_gauss_sla: '~100% SLA · Cero multas',
    td_pg_sys: 'PostgreSQL HA',
    td_pg_scale: '2 Clústeres HA',
    td_pg_role: 'Metadatos de servicios, registros de configuración y reportes relacionales',
    td_pg_sla: '~100% SLA · Cero multas',
    td_spark_sys: 'Apache Spark',
    td_spark_scale: 'Copia del Tráfico de Red',
    td_spark_role: 'Procesa una copia continua del tráfico de red para aseguramiento de calidad',
    td_spark_sla: 'Procesamiento continuo',
    fig_ha_caption: 'Topología de bases de datos en alta disponibilidad (~5 Oracle, 3 GaussDB, 2 PostgreSQL) y pipeline de tráfico en Apache Spark.',
    impact_cases_h3: 'Casos de Ingeniería Seleccionados',
    ic_lbl_problem: 'Problema',
    ic_lbl_decision: 'Decisión',
    ic_lbl_outcome: 'Resultado',
    ic1_title: 'Flota de Bases de Datos Telecom HA',
    ic1_problem: 'Casi todo el tráfico central de red depende de continuidad operativa en clústeres Oracle, GaussDB y PostgreSQL.',
    ic1_decision: 'Estandaricé validaciones de conmutación, ajuste de consultas y chequeos de capacidad en ~10 clústeres HA de cientos de TB.',
    ic1_outcome: 'Disponibilidad sostenida de ~100% SLA con cero multas bajo responsabilidad operativa directa.',
    ic2_title: 'Normalización y Migración en el MEP',
    ic2_problem: 'El inventario nacional de convenios se administraba en hojas de cálculo fragmentadas sin integridad relacional ni KPIs unificados.',
    ic2_decision: 'Normalicé el modelo de datos, construí un pipeline en Power BI y redacté la estrategia de migración hacia SQL y PostgreSQL.',
    ic2_outcome: 'Base auditable para reportes nacionales y hoja de ruta técnica clara para abandonar hojas de cálculo.',
    ic3_title: 'ArenAI: Duelos 1v1 e IA Socrática',
    ic3_problem: 'Los chats de IA genéricos revelan respuestas directas y los duelos 1v1 síncronos sufren desfase de reloj y carreras.',
    ic3_decision: 'Restringí prompts de Gemini/Ollama por perfil cognitivo y diseñé duelos Socket.IO con Sudden Death de 8s sobre MySQL 8 / openGauss.',
    ic3_outcome: 'Semifinalista Global en Huawei ICT Innovation Competition (10.ª Ed.) y presentada ante el MEP de Costa Rica.',

    exp_h2: 'Experiencia Profesional',
    exp_lead:
      'Trayectoria en ingeniería de infraestructura, administración de bases de datos distribuidas y analítica de datos en telecomunicaciones y educación pública.',
    exp_role1_title: 'ICT Infrastructure, Architecture & Software (A&S) / OSS Systems Engineer',
    exp_role1_meta: 'Huawei Technologies · Ene 2026 – Presente',
    exp_role1_b1:
      'Administro ~5 clústeres HA de Oracle, 3 clústeres distribuidos de GaussDB que suman cientos de TB y 2 clústeres de PostgreSQL que soportan casi todo el tráfico de la red.',
    exp_role1_b2:
      'Mantengo un cumplimiento de SLA cercano al 100% sin multas bajo mi responsabilidad operativa mediante pruebas preventivas de conmutación y optimización de consultas.',
    exp_role1_b3:
      'Opero entornos Linux empresariales (openEuler, EulerOS, RHEL) sobre arquitecturas Kunpeng ARM64 y x86 en Huawei Cloud (ECS, VPC, OBS, EVS).',
    exp_role2_title: 'Data Analytics & Service Assurance Engineer',
    exp_role2_meta: 'Huawei Technologies · Abr 2025 – Ene 2026',
    exp_role2_b1:
      'Mantuve pipelines de datos en Apache Spark que procesan una copia del tráfico de la red para monitorear indicadores de calidad de servicio y detectar anomalías.',
    exp_role2_b2:
      'Desarrollé flujos de diagnóstico automatizados en SQL y Python integrando telemetría OSS entre instancias de Oracle SQL, GaussDB y PostgreSQL.',
    exp_role3_title: 'A&S Engineering Intern',
    exp_role3_meta: 'Huawei Technologies · Abr 2024 – Abr 2025',
    exp_role3_b1:
      'Automaticé verificaciones de salud de bases de datos, recolección de logs y reportes de capacidad utilizando Python y SQL en flotas de servidores Linux.',
    exp_role3_b2:
      'Apoyé el despliegue de servicios en contenedores Docker e infraestructura virtualizada dentro de entornos VPC aislados.',
    exp_role4_title: 'Consultor de Datos',
    exp_role4_meta: 'Ministerio de Educación Pública (MEP), Costa Rica · 2023',
    exp_role4_b1:
      'Normalicé el inventario institucional de convenios, eliminando duplicidades y estandarizando las definiciones relacionales de datos.',
    exp_role4_b2:
      'Construí un pipeline de inteligencia de negocios en Power BI y diseñé la estrategia técnica de migración hacia SQL y PostgreSQL.',

    arenai_h2: 'Proyecto Destacado: ArenAI',
    arenai_lead:
      'Plataforma EdTech adaptativa que combina tutoría socrática guiada por IA con duelos académicos 1v1 en tiempo real y analítica por tema para docentes.',
    arenai_prob_h3: 'Problema y Arquitectura de Ingeniería',
    arenai_prob_p1:
      'Los chats de IA convencionales entregan respuestas directas en lugar de desarrollar el razonamiento del alumno. ArenAI restringe los agentes LLM (mediante Gemini API y modelos locales en Ollama con Qwen y Gemma) usando prompts dinámicos adaptados al perfil cognitivo diagnosticado del estudiante, guiándolo mediante preguntas socráticas.',
    arenai_prob_p2:
      'Construida con React 19, Ionic 8 y Capacitor 7 en el cliente y Node.js, Express, TypeScript y Socket.IO en el servidor sobre un esquema de 18+ entidades en MySQL 8 / openGauss. Incluye un motor multijugador 1v1 con temporizador Sudden Death de 8 segundos y una demo autónoma en navegador con base de datos SQLite WASM de 17 tablas, grafo interactivo de prerrequisitos, globo 3D diferido con respaldo 2D, generador de quizzes IA y entrada por voz Web Speech API.',
    arenai_recognition:
      'Reconocimiento: Semifinalista Global en Huawei ICT Innovation Competition (10.ª Edición) y presentada ante el Ministerio de Educación Pública (MEP) de Costa Rica.',
    arenai_cta_demo: 'Abrir Demo Interactiva',
    arenai_cta_arch: 'Leer Caso de Estudio Técnico',
    arenai_note:
      'Nota: Las cuentas de prueba de demostración se encuentran únicamente dentro del entorno /arenai/ y son exclusivas para fines de demo.',
    arenai_audit_cta: 'Leer Caso de Estudio Técnico',
    fig_arenai_caption: 'Arquitectura cliente-servidor multi-rol de ArenAI y capa de ejecución autónoma en navegador.',

    profile_drawer_btn: 'Perfil',
    drawer_subtitle: 'Ingeniero de IA, Bases de Datos e Infraestructura TIC · Huawei Technologies',
    drawer_langs: 'Idiomas: Español (Nativo) · Inglés (Avanzado C1)',

    stack_h2: 'Stack de IA, Datos e Infraestructura',
    stack_lead:
      'Tecnologías de producción organizadas por capa arquitectónica, desde sistemas Linux y bases de datos distribuidas hasta orquestación de modelos de lenguaje.',
    stack_layer1_h3: 'Bases de Datos y Procesamiento Big Data',
    stack_layer1_p:
      'Oracle SQL (clústeres HA, optimización), GaussDB / openGauss (clústeres distribuidos de cientos de TB), PostgreSQL, MySQL 8, Apache Spark (analítica sobre copia de tráfico de red), Power BI.',
    stack_layer2_h3: 'Sistemas Linux, Cómputo y Nube Híbrida',
    stack_layer2_p:
      'openEuler, EulerOS, Red Hat Enterprise Linux (RHEL), arquitectura Kunpeng ARM64, Docker, Huawei Cloud (ECS, VPC, OBS, EVS), Google Cloud (Cloud Run, Cloud SQL, Cloud Storage).',
    stack_layer3_h3: 'Ingeniería de IA y Desarrollo de Software',
    stack_layer3_p:
      'Gemini API, Ollama (inferencia local con Qwen y Gemma), Python (Flask), Node.js, TypeScript, React 19, Ionic 8, Capacitor 7, Socket.IO (WebSockets).',
    stack_layer4_h3: 'Idiomas y Comunicación Técnica',
    stack_layer4_p:
      'Español (Nativo), Inglés (Avanzado, C1). Documentación de arquitectura, coordinación técnica interregional y presentación de resultados.',
    lab_summary: 'Laboratorio: Banco de Pruebas Local de IA en Jonsbo N4 (Ver Hardware y Estado Real)',
    lab_intro:
      'Servidor doméstico bare-metal ensamblado para evaluar inferencia local de LLMs, contenedores y almacenamiento para recuperación de conocimiento (RAG) fuera de entornos productivos.',
    lab_completed_h4: 'Operativo y Completado',
    lab_completed_li1: 'Chasis y Cómputo: NAS Jonsbo N4 Micro-ATX con APU AMD Ryzen 7 5700G (8C/16T), placa ASUS B550M, 32 GB RAM DDR4 y fuente Agiler 600W SFX.',
    lab_completed_li2: 'Arreglo de Almacenamiento (12.5 TB Totales): 500 GB SSD SATA (sistema y servicios activos) + 4 TB HDD + 8 TB HDD.',
    lab_completed_li3: 'Hipervisor: Proxmox VE instalado y operativo para máquinas virtuales y contenedores LXC.',
    lab_planned_h4: 'Hoja de Ruta de IA (Pendiente / En Progreso)',
    lab_planned_li1: 'Integración de Ollama en LXC: Despliegue de contenedor en Proxmox VE para servir modelos locales.',
    lab_planned_li2: 'Pipeline de Inferencia Distribuida: Conexión del almacenamiento NAS con estación de trabajo de escritorio (AMD Radeon RX 7800 XT) para cargas pesadas de IA.',
    lab_planned_li3: 'Montaje de Datos RAG: Configuración de directorios de datasets en los discos de 8 TB y 4 TB para almacenamiento local de embeddings.',
    lab_tabs_label: 'Capas de arquitectura del Jonsbo N4',
    lab_tab_compute: 'Cómputo y Chasis (Proxmox VE)',
    lab_tab_storage: 'Arreglo de 12.5 TB',
    lab_tab_ai: 'Hoja de Ruta IA (Ollama + RX 7800 XT)',
    lab_l1_status: 'Operativo',
    lab_l1_title: 'Arquitectura de Cómputo y Chasis',
    lab_l1_desc: 'Chasis Jonsbo N4 Micro-ATX con APU AMD Ryzen 7 5700G (8C/16T), placa ASUS B550M, 32 GB de memoria DDR4 y fuente Agiler 600W SFX operando Proxmox VE para contenedores LXC y máquinas virtuales aisladas.',
    lab_l1_meta: 'Estado: Ensamble físico e hipervisor Proxmox VE completados.',
    lab_l2_status: 'Operativo',
    lab_l2_title: 'Backplane de Almacenamiento de 12.5 TB',
    lab_l2_desc: 'Bahías SATA hot-swap de 3.5 pulgadas que separan el sistema operativo y servicios activos (SSD SATA de 500 GB) de instantáneas secundarias (HDD de 4 TB) y repositorio masivo (HDD de 8 TB).',
    lab_l2_meta: 'Distribución: 500 GB SSD SATA + 4 TB HDD + 8 TB HDD activos bajo Proxmox VE.',
    lab_l3_status: 'En Hoja de Ruta',
    lab_l3_title: 'Hoja de Ruta de LLM Local e Inferencia Distribuida',
    lab_l3_desc: 'Despliegue de contenedor LXC Ollama en Proxmox VE conectado por red local a estación de trabajo con GPU AMD Radeon RX 7800 XT y montajes RAG sobre los arreglos de 8 TB y 4 TB.',
    lab_l3_meta: 'Estado: Fases planificadas para inferencia local de LLMs y bases de datos RAG.',

    research_h2: 'Investigación y Publicaciones',
    research_lead:
      'Exploraciones teóricas independientes y manuscritos técnicos alojados en Google Drive sobre fotónica, almacenamiento molecular en ADN, redes neuromórficas, criptografía post-cuántica, microrredes, BCI, agroecología, robótica blanda y laboratorios autónomos de materiales.',
    research_hub_cta: 'Explorar Repositorio de Investigación',
    research_repo_link: 'Abrir Carpeta de Investigación en Google Drive',
    research_notes_link: 'Hub de Notas Técnicas',
    research_search_label: 'Buscar manuscritos',
    research_search_ph: 'Buscar manuscritos (6G, ADN, PINN, BCI, PQC, LoRaWAN...)',
    research_clear: 'Limpiar',
    research_count_all: '10 de 10 manuscritos',
    research_count_tpl: '{shown} de {total} manuscritos',
    research_view_label: 'Vista de publicaciones',
    research_view_list: 'Vista de lista',
    research_view_grid: 'Vista de cuadrícula',
    research_empty: 'Ningún manuscrito coincide con la búsqueda.',
    pub_open_paper: 'Leer Paper Completo',
    pub_open_split: 'Vista Dividida',
    pub_doc_link: 'Documento Google',
    pub_folder_link: 'Carpeta en Drive',
    reader_close: 'Cerrar',

    edu_h2: 'Premios y Formación Académica',
    edu_lead:
      'Reconocimientos en competencias globales y títulos universitarios en ingeniería informática y administración de proyectos de TI.',
    awards_h3: 'Premios Internacionales',
    award1_title: '3rd Place Worldwide · Huawei ICT Competition Global Final',
    award1_meta: 'Computing Track · 9.ª Edición',
    award1_desc:
      'Tercer lugar mundial tras superar las fases nacional y regional, evaluado en Linux empresarial (openEuler), arquitectura Kunpeng ARM64 y bases de datos distribuidas openGauss.',
    award2_title: 'Global Semifinalist · Huawei ICT Innovation Competition',
    award2_meta: '10.ª Edición · Arquitecto Líder de ArenAI',
    award2_desc:
      'Clasificado como semifinalista global por el diseño e implementación de la plataforma educativa adaptativa ArenAI.',
    degrees_h3: 'Educación Universitaria (ULACIT)',
    deg1_title: 'Master of Information Technology with emphasis in Project Management',
    deg1_meta: 'ULACIT · 2026 – 2027 (En curso)',
    deg1_desc: 'Estudios de posgrado enfocados en gobernanza de TI, ejecución de proyectos empresariales, gestión de riesgos y continuidad del servicio.',
    deg2_title: 'B.Sc. Computer Engineering',
    deg2_meta: 'ULACIT · 2021 – 2024 (Graduado con Honores)',
    deg2_desc: 'Bachillerato universitario en Ingeniería Informática graduado con honores académicos, con énfasis en arquitectura de software, bases de datos y redes.',

    contact_h2: 'Contacto y Enlaces Directos',
    contact_lead:
      'Disponible para conversar sobre oportunidades como AI/ML Engineer, Database/Data Engineer e ICT Systems Architect.',
    contact_loc_label: 'Ubicación',
    contact_loc_val: 'Alajuela, Costa Rica',
    contact_email_label: 'Correo Electrónico (Protegido contra scrapers)',
    contact_copy_btn: 'Copiar Correo',
    contact_copied_msg: 'Correo {email} copiado al portapapeles',
    contact_copy_fallback_msg: 'Correo listo para copiar: {email}',
    contact_github_label: 'GitHub',
    contact_linkedin_label: 'LinkedIn',
    contact_cv_label: 'Curriculum Vitae',
    contact_print_btn: 'Imprimir CV (2 Páginas)',
    footer_copy: 'Leonardo Josué Escobar Solís · Alajuela, Costa Rica · Construido con HTML semántico, tokens CSS y cero dependencias externas.',
    footer_research: 'Repositorio de Investigación',
    footer_notes: 'Notas Técnicas',
    footer_arenai: 'Caso Técnico ArenAI',
    footer_top: 'Inicio',
    back_to_top: 'Volver arriba'
  }
};

(function initPortfolio() {
  const bootParams = new URLSearchParams(window.location.search);
  const legacyPaper = bootParams.get('paper');
  if (legacyPaper) {
    const target = new URL('./research/', window.location.href);
    target.searchParams.set('paper', legacyPaper);
    const mode = bootParams.get('mode');
    if (mode === 'paper' || mode === 'split' || mode === 'guide') {
      target.searchParams.set('mode', mode);
    }
    const langParam = bootParams.get('lang');
    if (langParam === 'en' || langParam === 'es') {
      target.searchParams.set('lang', langParam);
    }
    window.location.replace(target.href);
    return;
  }

  const root = document.documentElement;
  const announcer = document.getElementById('live-announcer');
  const toastEl = document.getElementById('toast-notification');
  let toastTimerId = null;

  function showToast(msg) {
    if (!toastEl || !msg) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    if (toastTimerId) clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  }

  function announce(msg, withToast = false) {
    if (withToast) showToast(msg);
    if (!announcer) return;
    announcer.textContent = '';
    setTimeout(() => {
      announcer.textContent = msg;
    }, 40);
  }

  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeSetStorage(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch {
      // Ignore storage access errors in restricted/sandboxed contexts
    }
  }

  // 1. Theme Management (prefers-color-scheme + persistent manual override)
  const themeBtn = document.getElementById('theme-toggle');
  const themeText = document.getElementById('theme-toggle-text');
  const mediaDark = window.matchMedia('(prefers-color-scheme: dark)');

  function getEffectiveTheme() {
    const saved = safeGetStorage('portfolio_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return mediaDark.matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    safeSetStorage('arenai-theme', theme === 'dark' ? 'original-alter' : 'original');
    const lang = root.getAttribute('lang') === 'es' ? 'es' : 'en';
    const dict = TRANSLATIONS[lang];
    if (themeText) {
      themeText.textContent = theme === 'dark' ? dict.theme_light : dict.theme_dark;
    }
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
    }
  }

  applyTheme(getEffectiveTheme());

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      safeSetStorage('portfolio_theme', next);
      applyTheme(next);
    });
  }

  mediaDark.addEventListener('change', (e) => {
    if (!safeGetStorage('portfolio_theme')) {
      applyTheme(e.matches ? 'dark' : 'light');
    }
  });

  // 2. Language Management (Default EN, persistent EN/ES toggle + URL param support)
  const langBtn = document.getElementById('lang-toggle');
  const urlParams = new URLSearchParams(window.location.search);
  const paramLang = urlParams.get('lang');
  let currentLang = 'en';

  if (paramLang === 'es' || paramLang === 'en') {
    currentLang = paramLang;
    safeSetStorage('portfolio_lang', currentLang);
  } else {
    const savedLang = safeGetStorage('portfolio_lang');
    if (savedLang === 'es' || savedLang === 'en') {
      currentLang = savedLang;
    }
  }

  let cachedPublications = null;

  function renderLocalizedPublications(lang) {
    if (!cachedPublications || !Array.isArray(cachedPublications.publications)) return;
    const dict = TRANSLATIONS[lang];
    const items = cachedPublications.publications;
    items.forEach((pub) => {
      const card = document.querySelector(`[data-pub-id="${pub.id}"]`);
      if (!card) return;
      const catEl = card.querySelector('[data-pub-field="category"]');
      const titleEl = card.querySelector('[data-pub-field="title"]');
      const sumEl = card.querySelector('[data-pub-field="summary"]');
      const openPaper = card.querySelector('[data-open-paper]');
      const openSplit = card.querySelector('[data-open-split]');
      const docLink = card.querySelector('[data-pub-field="docLink"]');
      const folderLink = card.querySelector('[data-pub-field="folderLink"]');
      if (catEl && pub.category) catEl.textContent = pub.category[lang] || pub.category.en;
      if (titleEl && pub.title) titleEl.textContent = pub.title[lang] || pub.title.en;
      if (sumEl && pub.summary) sumEl.textContent = pub.summary[lang] || pub.summary.en;
      if (openPaper) {
        openPaper.textContent = dict.pub_open_paper;
        openPaper.setAttribute('href', `./research/?paper=${pub.id}&mode=paper${lang === 'es' ? '&lang=es' : ''}`);
      }
      if (openSplit) {
        openSplit.textContent = dict.pub_open_split;
        openSplit.setAttribute('href', `./research/?paper=${pub.id}&mode=split${lang === 'es' ? '&lang=es' : ''}`);
      }
      if (docLink) docLink.textContent = dict.pub_doc_link;
      if (folderLink) folderLink.textContent = dict.pub_folder_link;
    });
  }

  function applyLanguage(lang) {
    currentLang = lang === 'es' ? 'es' : 'en';
    const dict = TRANSLATIONS[currentLang];
    root.setAttribute('lang', currentLang);
    safeSetStorage('i18nextLng', currentLang);
    document.title = dict.page_title;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (dict[key]) {
        el.setAttribute('aria-label', dict[key]);
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (dict[key]) {
        el.setAttribute('placeholder', dict[key]);
      }
    });

    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (dict[key]) {
        el.setAttribute('title', dict[key]);
      }
    });

    const cvFilename = currentLang === 'es' ? 'Leonardo-Escobar-CV-ES.pdf' : 'Leonardo-Escobar-CV.pdf';
    document.querySelectorAll('[data-cv-link], [data-drawer-cv-link]').forEach((link) => {
      link.setAttribute('href', `./${cvFilename}`);
      link.setAttribute('download', cvFilename);
    });

    const langCode = document.getElementById('lang-toggle-code');
    if (langCode) {
      langCode.textContent = currentLang === 'en' ? 'ES' : 'EN';
    }

    applyTheme(root.getAttribute('data-theme') || getEffectiveTheme());
    renderLocalizedPublications(currentLang);
    if (isUiModulesReady) {
      updateLabLayerView();
      filterResearchItems();
    }
  }

  let isUiModulesReady = false;
  applyLanguage(currentLang);

  if (langBtn) {
    langBtn.addEventListener('click', () => {
      const nextLang = currentLang === 'en' ? 'es' : 'en';
      safeSetStorage('portfolio_lang', nextLang);
      if (window.history && window.history.replaceState) {
        const nextUrl = new URL(window.location.href);
        if (nextUrl.searchParams.has('lang')) {
          nextUrl.searchParams.set('lang', nextLang);
          window.history.replaceState(null, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
        }
      }
      applyLanguage(nextLang);
    });
  }

  // Load static manifest data/publications.json for bilingual switching
  const pubController = typeof AbortController === 'function' ? new AbortController() : null;
  const pubTimeoutId = pubController ? setTimeout(() => pubController.abort(), 5000) : null;
  fetch('./data/publications.json', pubController ? { signal: pubController.signal } : undefined)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data) {
        cachedPublications = data;
        renderLocalizedPublications(currentLang);
      }
    })
    .catch(() => {
      // Progressive enhancement: static HTML is already rendered in the DOM
    })
    .finally(() => {
      if (pubTimeoutId) clearTimeout(pubTimeoutId);
    });

  // 3. Interactive Production Impact Filter
  const filterBtns = document.querySelectorAll('[data-cluster-filter]');
  const clusterRows = document.querySelectorAll('[data-cluster-row]');
  const clusterEmptyFoot = document.getElementById('cluster-empty-foot');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-cluster-filter');
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      let visibleCount = 0;
      clusterRows.forEach((row) => {
        const rowType = row.getAttribute('data-cluster-row');
        const match = target === 'all' || rowType === target;
        row.hidden = !match;
        if (match) visibleCount += 1;
      });
      if (clusterEmptyFoot) {
        clusterEmptyFoot.hidden = visibleCount > 0;
      }
    });
  });

  // 3a. Sync aria-expanded on native <details> Lab disclosure
  const labDetails = document.querySelector('.lab-details');
  if (labDetails) {
    const labSummary = labDetails.querySelector('summary');
    const syncLabExpanded = () => {
      if (labSummary) {
        labSummary.setAttribute('aria-expanded', String(labDetails.open));
      }
    };
    syncLabExpanded();
    labDetails.addEventListener('toggle', syncLabExpanded);
  }

  // 3b. Role Focus Highlighting (?focus=ai|data|infra)
  const VALID_FOCUS = new Set(['ai', 'data', 'infra']);
  const focusBtns = document.querySelectorAll('[data-focus-filter]');
  const focusTargets = document.querySelectorAll('[data-focus-tags]');
  const rawFocus = urlParams.get('focus');
  let currentFocus = VALID_FOCUS.has(rawFocus) ? rawFocus : 'all';

  function applyFocus(focus, options = {}) {
    const normalized = VALID_FOCUS.has(focus) ? focus : 'all';
    currentFocus = normalized;

    if (normalized === 'all') {
      delete root.dataset.focus;
    } else {
      root.dataset.focus = normalized;
    }

    focusBtns.forEach((b) => {
      const active = b.getAttribute('data-focus-filter') === normalized;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    focusTargets.forEach((el) => {
      if (normalized === 'all') {
        el.classList.remove('is-focus-match', 'is-focus-muted');
        return;
      }
      const tags = (el.getAttribute('data-focus-tags') || '').trim().split(/\s+/);
      const isMatch = tags.includes(normalized);
      el.classList.toggle('is-focus-match', isMatch);
      el.classList.toggle('is-focus-muted', !isMatch);
    });

    if (options.syncUrl && window.history && window.history.replaceState) {
      const nextUrl = new URL(window.location.href);
      if (normalized === 'all') {
        nextUrl.searchParams.delete('focus');
      } else {
        nextUrl.searchParams.set('focus', normalized);
      }
      window.history.replaceState(null, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
    }

    if (options.announceChange) {
      const msgKey = `focus_announce_${normalized}`;
      if (TRANSLATIONS[currentLang][msgKey]) {
        announce(TRANSLATIONS[currentLang][msgKey]);
      }
    }
  }

  applyFocus(currentFocus, { syncUrl: false, announceChange: false });

  focusBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-focus-filter');
      applyFocus(target, { syncUrl: true, announceChange: true });
    });
  });

  // 4. Scraper-Resistant Email Obfuscation & Copy Action
  const emailLink = document.getElementById('obfuscated-email-link');
  const copyEmailBtn = document.getElementById('copy-email-btn');

  function getAssembledEmail() {
    const u = emailLink?.getAttribute('data-u') || 'lescobar2004';
    const d = emailLink?.getAttribute('data-d') || 'gmail.com';
    return `${u}@${d}`;
  }

  if (emailLink) {
    const addr = getAssembledEmail();
    emailLink.textContent = addr;
    emailLink.setAttribute('href', `mailto:${addr}`);
  }

  function fallbackCopyText(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(textarea);
    return copied;
  }

  function copyTextAndAnnounce(text, copiedMsg, fallbackMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          announce(copiedMsg, true);
        })
        .catch(() => {
          const ok = fallbackCopyText(text);
          announce(ok ? copiedMsg : fallbackMsg, true);
        });
    } else {
      const ok = fallbackCopyText(text);
      announce(ok ? copiedMsg : fallbackMsg, true);
    }
  }

  const copyFocusLinkBtn = document.getElementById('copy-focus-link-btn');
  if (copyFocusLinkBtn) {
    copyFocusLinkBtn.addEventListener('click', () => {
      const shareUrl = new URL(window.location.href);
      if (currentFocus === 'all') {
        shareUrl.searchParams.delete('focus');
      } else {
        shareUrl.searchParams.set('focus', currentFocus);
      }
      if (currentLang === 'es') {
        shareUrl.searchParams.set('lang', 'es');
      } else {
        shareUrl.searchParams.delete('lang');
      }
      const targetUrl = shareUrl.toString();
      const dict = TRANSLATIONS[currentLang];
      copyTextAndAnnounce(
        targetUrl,
        dict.focus_copied_msg.replace('{url}', targetUrl),
        dict.focus_copy_fallback_msg.replace('{url}', targetUrl)
      );
    });
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', () => {
      const addr = getAssembledEmail();
      const dict = TRANSLATIONS[currentLang];
      copyTextAndAnnounce(
        addr,
        dict.contact_copied_msg.replace('{email}', addr),
        dict.contact_copy_fallback_msg.replace('{email}', addr)
      );
    });
  }

  // 5. Print CV Button
  const printBtn = document.getElementById('print-cv-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  // 6. Subtle Entrance Motion (only when prefers-reduced-motion: no-preference)
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced && 'IntersectionObserver' in window) {
    const animatedEls = document.querySelectorAll('.reveal-item');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    animatedEls.forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.reveal-item').forEach((el) => el.classList.add('is-visible'));
  }

  // 7. Back-to-Top Floating Button
  const backToTopBtn = document.getElementById('back-to-top');
  if (backToTopBtn) {
    const updateBackToTop = () => {
      backToTopBtn.hidden = window.scrollY <= window.innerHeight * 0.6;
    };
    updateBackToTop();
    window.addEventListener('scroll', updateBackToTop, { passive: true });
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    });
  }

  // 8. Lightweight Global Error Observability (dev diagnostics only)
  const isLocalHost = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
  if (isLocalHost) {
    window.addEventListener('error', (event) => {
      if (event.error) console.error('[portfolio] Uncaught:', event.error);
    });
    window.addEventListener('unhandledrejection', (event) => {
      console.error('[portfolio] Unhandled promise:', event.reason);
    });
  }
  // Sync theme/language if changed in another tab (e.g. /arenai/)
  window.addEventListener('storage', (event) => {
    if (event.key === 'portfolio_lang' && (event.newValue === 'en' || event.newValue === 'es')) {
      if (event.newValue !== currentLang) applyLanguage(event.newValue);
    }
    if (event.key === 'portfolio_theme' && (event.newValue === 'light' || event.newValue === 'dark')) {
      if (event.newValue !== root.getAttribute('data-theme')) applyTheme(event.newValue);
    }
  });
  // 9. Interactive Jonsbo N4 CAD Explorer inside <details class="lab-details">
  const labTabBtns = Array.from(document.querySelectorAll('[data-lab-layer]'));
  const jonsboSvg = document.getElementById('jonsbo-cad-svg');
  const labSummaryPanel = document.getElementById('lab-layer-summary');
  const labLayerStatus = document.getElementById('lab-layer-status');
  const labLayerTitle = document.getElementById('lab-layer-title');
  const labLayerDesc = document.getElementById('lab-layer-desc');
  const labLayerMeta = document.getElementById('lab-layer-meta');
  let activeLabLayer = '1';

  function updateLabLayerView(layerId = activeLabLayer) {
    activeLabLayer = String(layerId);
    const dict = TRANSLATIONS[currentLang];
    if (jonsboSvg) jonsboSvg.setAttribute('data-active-layer', activeLabLayer);
    labTabBtns.forEach((btn) => {
      const isSelected = btn.getAttribute('data-lab-layer') === activeLabLayer;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
      btn.setAttribute('tabindex', isSelected ? '0' : '-1');
      if (isSelected && labSummaryPanel) {
        labSummaryPanel.setAttribute('aria-labelledby', btn.id);
      }
    });
    const prefix = `lab_l${activeLabLayer}_`;
    if (labLayerStatus && dict[`${prefix}status`]) labLayerStatus.textContent = dict[`${prefix}status`];
    if (labLayerTitle && dict[`${prefix}title`]) labLayerTitle.textContent = dict[`${prefix}title`];
    if (labLayerDesc && dict[`${prefix}desc`]) labLayerDesc.textContent = dict[`${prefix}desc`];
    if (labLayerMeta && dict[`${prefix}meta`]) labLayerMeta.textContent = dict[`${prefix}meta`];
  }

  if (labTabBtns.length) {
    updateLabLayerView('1');
    labTabBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        updateLabLayerView(btn.getAttribute('data-lab-layer'));
      });
      btn.addEventListener('keydown', (e) => {
        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % labTabBtns.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + labTabBtns.length) % labTabBtns.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = labTabBtns.length - 1;
        if (nextIdx >= 0) {
          e.preventDefault();
          const target = labTabBtns[nextIdx];
          target.focus();
          updateLabLayerView(target.getAttribute('data-lab-layer'));
        }
      });
    });
  }

  // 10. Research Hub Search & Grid/List Toggle (strictly uses lightweight publications.json)
  const researchList = document.getElementById('research-pub-list');
  const researchSearch = document.getElementById('research-search');
  const researchClear = document.getElementById('research-search-clear');
  const researchCountBadge = document.getElementById('research-count-badge');
  const researchEmptyState = document.getElementById('research-empty-state');
  const researchCards = Array.from(document.querySelectorAll('#research-pub-list .pub-item'));
  const viewModeBtns = Array.from(document.querySelectorAll('[data-view-mode]'));

  function filterResearchItems() {
    const query = (researchSearch?.value || '').trim().toLowerCase();
    if (researchClear) researchClear.hidden = !query;
    let shown = 0;
    const total = researchCards.length;
    const pubs = Array.isArray(cachedPublications?.publications) ? cachedPublications.publications : [];
    researchCards.forEach((card) => {
      const pubId = card.getAttribute('data-pub-id') || '';
      const pub = pubs.find((p) => p.id === pubId);
      const extraText = pub
        ? `${pub.title?.en || ''} ${pub.title?.es || ''} ${pub.category?.en || ''} ${pub.category?.es || ''} ${pub.summary?.en || ''} ${pub.summary?.es || ''} ${(pub.tags || []).join(' ')}`
        : '';
      const haystack = `${card.textContent || ''} ${extraText}`.toLowerCase();
      const match = !query || haystack.includes(query);
      card.hidden = !match;
      if (match) shown += 1;
    });
    if (researchEmptyState) researchEmptyState.hidden = shown > 0;
    if (researchCountBadge) {
      const tpl = TRANSLATIONS[currentLang].research_count_tpl || '{shown} of {total} manuscripts';
      researchCountBadge.textContent = tpl.replace('{shown}', String(shown)).replace('{total}', String(total));
    }
  }

  if (researchSearch) {
    filterResearchItems();
    researchSearch.addEventListener('input', filterResearchItems);
  }

  if (researchClear && researchSearch) {
    researchClear.addEventListener('click', () => {
      researchSearch.value = '';
      filterResearchItems();
      researchSearch.focus();
    });
  }

  viewModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-view-mode');
      if (researchList) {
        researchList.classList.toggle('is-grid', mode === 'grid');
      }
      viewModeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  // 11. Primary Navigation Scroll-Spy (aria-current="location")
  const navLinks = Array.from(document.querySelectorAll('.primary-nav a[href^="#"]'));
  const navTargetMap = new Map();
  navLinks.forEach((a) => {
    const id = a.getAttribute('href').slice(1);
    if (id) navTargetMap.set(id, a);
  });

  function setActiveNavSection(activeId) {
    navLinks.forEach((a) => {
      const id = a.getAttribute('href').slice(1);
      if (activeId && id === activeId) {
        a.setAttribute('aria-current', 'location');
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  const spyIds = ['hero', 'impact', 'experience', 'arenai', 'stack', 'research', 'education', 'contact'];
  const spySections = spyIds.map((id) => document.getElementById(id)).filter(Boolean);

  function updateScrollSpyFallback() {
    if (window.scrollY < 120) {
      setActiveNavSection(null);
      return;
    }
    const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
    if (nearBottom) {
      setActiveNavSection('contact');
      return;
    }
    const probeY = window.scrollY + Math.min(220, window.innerHeight * 0.3);
    let currentId = null;
    for (const sec of spySections) {
      if (sec.offsetTop <= probeY) {
        currentId = sec.id;
      }
    }
    if (!currentId || currentId === 'hero') {
      setActiveNavSection(null);
    } else if (navTargetMap.has(currentId)) {
      setActiveNavSection(currentId);
    } else if (currentId === 'education') {
      setActiveNavSection('research');
    }
  }

  if (navLinks.length && spySections.length) {
    window.addEventListener('scroll', updateScrollSpyFallback, { passive: true });
    if ('IntersectionObserver' in window) {
      const spyObserver = new IntersectionObserver(() => {
        updateScrollSpyFallback();
      }, { rootMargin: '-20% 0px -55% 0px', threshold: [0, 0.25, 0.6] });
      spySections.forEach((sec) => spyObserver.observe(sec));
    }
    updateScrollSpyFallback();
  }

  // Mark UI sub-modules ready and run initial language/chrome sync
  isUiModulesReady = true;
  updateLabLayerView();
  filterResearchItems();

  // 12. Executive Quick Profile Drawer (<dialog id="about-drawer">)
  const aboutDrawer = document.getElementById('about-drawer');
  const profileDrawerBtn = document.getElementById('profile-drawer-btn');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const drawerCopyEmailBtn = document.getElementById('drawer-copy-email-btn');

  if (aboutDrawer && profileDrawerBtn) {
    profileDrawerBtn.addEventListener('click', () => {
      if (!aboutDrawer.open) aboutDrawer.showModal();
    });
    aboutDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (aboutDrawer.open) aboutDrawer.close();
      });
    });
  }
  if (drawerCloseBtn && aboutDrawer) {
    drawerCloseBtn.addEventListener('click', () => aboutDrawer.close());
  }
  if (drawerCopyEmailBtn) {
    drawerCopyEmailBtn.addEventListener('click', () => {
      const addr = getAssembledEmail();
      const dict = TRANSLATIONS[currentLang];
      copyTextAndAnnounce(
        addr,
        dict.contact_copied_msg.replace('{email}', addr),
        dict.contact_copy_fallback_msg.replace('{email}', addr)
      );
    });
  }

  // Progressive enhancement: Light-dismiss fallback for browsers without closedby="any"
  if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
    const outsideDialog = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outsideDialog(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outsideDialog(e, dialog)) dialog.close();
      });
    });
  }
})();
