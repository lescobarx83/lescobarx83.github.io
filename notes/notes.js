(function initNotesHub() {
  const root = document.documentElement;
  const announcer = document.getElementById('notes-announcer');
  const toastEl = document.getElementById('notes-toast');
  let toastTimer = null;

  const UI_I18N = {
    en: {
      page_title: 'Engineering Notes & Runbooks | Leonardo Escobar',
      skip_link: 'Skip to engineering notes',
      nav_portfolio: 'Portfolio',
      nav_arenai: 'ArenAI',
      nav_research: 'Research',
      nav_notes: 'Technical Notes',
      nav_secondary_aria: 'Secondary navigation',
      lang_toggle_sr: 'Switch language: ',
      theme_toggle_sr: 'Toggle color theme: ',
      breadcrumb_aria: 'Breadcrumb',
      filter_group_aria: 'Filter notes by category',
      cards_section_aria: 'Technical reference cards',
      theme_light: 'Light',
      theme_dark: 'Dark',
      crumb_home: 'Home',
      crumb_notes: 'Engineering Notes',
      hero_h1: 'Engineering Notes & Reference Runbooks',
      hero_lead:
        'Bilingual architecture blueprints, Linux/ARM64 kernel tuning notes, high-availability fencing runbooks, and real-time distributed system guides curated by Leonardo Josué Escobar Solís.',
      filter_all: 'All Topics',
      filter_os: 'Linux & OS',
      filter_db: 'Databases',
      filter_infra: 'HA & Networking',
      filter_dev: 'Real-Time Systems',
      filter_data: 'Data Governance',
      search_label: 'Search technical notes',
      search_ph: 'Filter notes (openEuler, openGauss, STONITH, WebSocket, BBR...)',
      clear_btn: 'Clear',
      count_tpl: '{shown} of {total} notes',
      empty_msg: 'No technical notes match the current filter or search.',
      read_note_btn: 'Read Technical Note',
      btn_share: 'Share Link',
      btn_bibtex: 'BibTeX',
      btn_print: 'Print',
      btn_close: 'Close',
      abstract_label: 'SUMMARY',
      refs_label: 'Technical References',
      copied_bib: 'BibTeX citation copied to clipboard',
      copied_link: 'Direct note link copied to clipboard',
      back_to_top: 'Back to top',
      footer_top: 'Top',
      footer_copy: 'Leonardo Josué Escobar Solís · Technical Reference Archive (GitHub Pages Static Edition)',
      footer_back: 'Back to Portfolio'
    },
    es: {
      page_title: 'Notas Técnicas y Runbooks | Leonardo Escobar',
      skip_link: 'Saltar a las notas técnicas',
      nav_portfolio: 'Portafolio',
      nav_arenai: 'ArenAI',
      nav_research: 'Investigación',
      nav_notes: 'Notas Técnicas',
      nav_secondary_aria: 'Navegación secundaria',
      lang_toggle_sr: 'Cambiar idioma: ',
      theme_toggle_sr: 'Cambiar tema de color: ',
      breadcrumb_aria: 'Ruta de navegación',
      filter_group_aria: 'Filtrar notas por categoría',
      cards_section_aria: 'Tarjetas de referencia técnica',
      theme_light: 'Claro',
      theme_dark: 'Oscuro',
      crumb_home: 'Inicio',
      crumb_notes: 'Notas Técnicas',
      hero_h1: 'Notas Técnicas y Runbooks de Ingeniería',
      hero_lead:
        'Guías de arquitectura, sintonización de kernel Linux/ARM64, runbooks de alta disponibilidad y patrones de sistemas en tiempo real documentados por Leonardo Josué Escobar Solís.',
      filter_all: 'Todos',
      filter_os: 'Linux y OS',
      filter_db: 'Bases de Datos',
      filter_infra: 'HA y Redes',
      filter_dev: 'Tiempo Real',
      filter_data: 'Gobernanza de Datos',
      search_label: 'Buscar notas técnicas',
      search_ph: 'Filtrar notas (openEuler, openGauss, STONITH, WebSocket, BBR...)',
      clear_btn: 'Limpiar',
      count_tpl: '{shown} de {total} notas',
      empty_msg: 'Ninguna nota técnica coincide con el filtro actual.',
      read_note_btn: 'Leer Nota Técnica',
      btn_share: 'Compartir Enlace',
      btn_bibtex: 'BibTeX',
      btn_print: 'Imprimir',
      btn_close: 'Cerrar',
      abstract_label: 'RESUMEN',
      refs_label: 'Referencias Técnicas',
      copied_bib: 'Cita BibTeX copiada al portapapeles',
      copied_link: 'Enlace directo copiado al portapapeles',
      back_to_top: 'Volver arriba',
      footer_top: 'Inicio',
      footer_copy: 'Leonardo Josué Escobar Solís · Archivo de Referencia Técnica (Edición Estática GitHub Pages)',
      footer_back: 'Volver al Portafolio'
    }
  };

  const NOTES_DB = {
    'paper-kunpeng': {
      cat: 'os',
      ref: 'REF: OE-KP-22',
      badge: { en: 'OS & ARM64', es: 'OS y ARM64' },
      title: {
        en: 'Kernel Hardening & NUMA Tuning on openEuler 22.03 LTS for Kunpeng ARM64',
        es: 'Hardening y Tuning de Kernel en openEuler 22.03 LTS para Kunpeng ARM64'
      },
      summary: {
        en: 'Reference evaluation of Linux kernel tuning and SELinux confinement practices for multi-socket ARMv8.2 workloads on openEuler LTS.',
        es: 'Evaluación de referencia sobre ajuste de parámetros de kernel Linux y confinamiento SELinux para cargas ARMv8.2 en openEuler LTS.'
      },
      sections: [
        {
          heading: { en: '1. Kunpeng ARM64 & NUMA Affinity', es: '1. Microarquitectura Kunpeng y Afinidad NUMA' },
          text: {
            en: 'ARMv8.2 multi-core servers depend on Large System Extensions (LSE) and NUMA locality to minimize cross-socket memory latency during database transactions.',
            es: 'Los servidores ARMv8.2 multinúcleo aprovechan las extensiones atómicas LSE y localidad NUMA para minimizar la latencia de acceso remoto a memoria en transacciones.'
          }
        },
        {
          heading: { en: '2. Kernel Sysctl Reference (/etc/sysctl.d/99-kunpeng.conf)', es: '2. Parámetros Sysctl de Referencia (/etc/sysctl.d/99-kunpeng.conf)' },
          code: `vm.swappiness = 10
vm.dirty_ratio = 15
vm.dirty_background_ratio = 5
vm.vfs_cache_pressure = 50
net.core.somaxconn = 65535
net.ipv4.tcp_max_syn_backlog = 16384
kernel.numa_balancing = 1`
        },
        {
          heading: { en: '3. Mandatory SELinux Enforcing', es: '3. Políticas SELinux en Modo Enforcing' },
          text: {
            en: 'Keeping SELinux in enforcing mode confines database daemons to dedicated domains, limiting lateral privilege escalation.',
            es: 'Mantener SELinux activo en modo enforcing confina los servicios de bases de datos a dominios estrictos, acotando el impacto de cualquier fallo.'
          }
        }
      ],
      refs: [
        'openEuler Community · openEuler 22.03 LTS Architecture & Tuning Documentation',
        'CIS Linux Benchmark Guidelines for Enterprise Server Distributions',
        'Love, R. · Linux Kernel Development (Process Scheduling & Memory Management)'
      ]
    },
    'paper-opengauss': {
      cat: 'db',
      ref: 'REF: OG-DB-01',
      badge: { en: 'DATABASES', es: 'BASES DE DATOS' },
      title: {
        en: 'openGauss / GaussDB Architecture: Replication, Pooling & Cost-Based Plans',
        es: 'Arquitectura openGauss / GaussDB: Replicación, Pooling y Optimización de Consultas'
      },
      summary: {
        en: 'Architectural notes comparing thread-pooled multi-core execution, WAL replication, least-privilege pg_hba rules, and EXPLAIN ANALYZE plan tuning.',
        es: 'Notas de arquitectura sobre ejecución multi-hilo, replicación de WAL, reglas restrictivas pg_hba.conf y sintonización de planes con EXPLAIN ANALYZE.'
      },
      sections: [
        {
          heading: { en: '1. Multi-Core Thread Pool & Columnar Analytics', es: '1. Pool de Hilos y Almacenamiento Híbrido' },
          text: {
            en: 'openGauss builds on PostgreSQL wire compatibility while adding multi-core buffer partitioning, Memory-Optimized Tables (MOT), and columnar analytical storage.',
            es: 'openGauss mantiene compatibilidad de protocolo con PostgreSQL e incorpora particionamiento de búferes multinúcleo, tablas MOT en memoria y almacenamiento columnar.'
          }
        },
        {
          heading: { en: '2. Least-Privilege pg_hba.conf Baseline', es: '2. Reglas de Autenticación Mínima (pg_hba.conf)' },
          code: `# Restrictive production network ACL example
# TYPE  DATABASE      USER          ADDRESS         METHOD
host    app_prod      svc_writer    10.0.1.0/24     scram-sha-256
host    replication   repl_user     10.0.1.102/32   scram-sha-256
host    all           all           0.0.0.0/0       reject`
        }
      ],
      refs: [
        'openGauss Community · Storage Engine & MOT Technical Documentation',
        'PostgreSQL Global Development Group · WAL Replication & Query Planner Internals'
      ]
    },
    'paper-ha': {
      cat: 'infra',
      ref: 'REF: HA-STONITH',
      badge: { en: 'HIGH AVAILABILITY', es: 'ALTA DISPONIBILIDAD' },
      title: {
        en: 'Active-Active High Availability & Node Fencing (Corosync / STONITH)',
        es: 'Alta Disponibilidad Activo-Activo y Fencing de Nodos (Corosync / STONITH)'
      },
      summary: {
        en: 'Reference architecture for preventing split-brain in dual-ring carrier clusters via out-of-band BMC STONITH fencing and floating VIP failover.',
        es: 'Arquitectura de referencia para evitar escenarios split-brain en clústeres de doble anillo mediante fencing por hardware fuera de banda y VIP flotante.'
      },
      sections: [
        {
          heading: { en: '1. Split-Brain Prevention via Out-of-Band STONITH', es: '1. Prevención de Split-Brain con STONITH' },
          text: {
            en: 'Before promoting a secondary node to storage owner, hardware fencing over an isolated IPMI/Redfish network ensures the peer node cannot write stale transactions.',
            es: 'Antes de promover un nodo secundario como titular del almacenamiento, el aislamiento físico por red OOB garantiza que el nodo par no escriba transacciones inconsistentes.'
          }
        },
        {
          heading: { en: '2. Multi-Ring Corosync Configuration Blueprint', es: '2. Plantilla Multi-Anillo en Corosync' },
          code: `totem {
  version: 2
  transport: knet
  crypto_cipher: aes256
  crypto_hash: sha256
  interface { linknumber: 0; bindnetaddr: 10.0.1.0 }
  interface { linknumber: 1; bindnetaddr: 192.168.100.0 }
}
quorum { provider: corosync_votequorum; two_node: 1; wait_for_all: 1 }`
        }
      ],
      refs: [
        'ClusterLabs · Pacemaker & Corosync High Availability Cluster Administration',
        'RFC 5445 / Corosync Totem Single-Ring Ordering Protocol Analysis'
      ]
    },
    'paper-websockets': {
      cat: 'dev',
      ref: 'REF: ARENAI-WS',
      badge: { en: 'REAL-TIME SYSTEMS', es: 'SISTEMAS EN TIEMPO REAL' },
      title: {
        en: 'Synchronous 1v1 Game State & WebSocket Watchdog Heartbeat (ArenAI)',
        es: 'Estado Síncrono 1v1 y Watchdog Heartbeat con WebSockets (ArenAI)'
      },
      summary: {
        en: 'Engineering notes from ArenAI on handling unstable school Wi-Fi connections, sudden-death millisecond race conditions, and orphaned socket cleanup.',
        es: 'Notas de ingeniería aplicadas en ArenAI para redes escolares inestables, resolución de condiciones de carrera Sudden Death y purga de sockets huérfanos.'
      },
      sections: [
        {
          heading: { en: '1. Deterministic Round Resolution & 8s Sudden Death', es: '1. Resolución Determinista y Sudden Death de 8s' },
          text: {
            en: 'When Player A submits an answer, the Socket.IO server locks roundStartTime deltas and triggers an 8-second countdown event for Player B to avoid client clock spoofing.',
            es: 'Cuando el Jugador A responde, el servidor fija el delta desde roundStartTime y dispara un temporizador de 8 segundos para el rival evitando manipulación de reloj local.'
          }
        },
        {
          heading: { en: '2. Orphaned Socket Cleanup Heartbeat Pattern', es: '2. Patrón Watchdog para Limpieza de Sockets Caídos' },
          code: `const PING_INTERVAL_MS = 2000;
setInterval(() => {
  io.sockets.sockets.forEach((socket) => {
    if (!socket.isAlive) return socket.disconnect(true);
    socket.isAlive = false;
    socket.emit('heartbeat_ping');
  });
}, PING_INTERVAL_MS);`
        }
      ],
      refs: [
        'IETF RFC 6455 · The WebSocket Protocol',
        'ArenAI Technical Architecture Documentation (/arenai/)'
      ]
    },
    'paper-hardening': {
      cat: 'os',
      ref: 'REF: LINUX-CIS',
      badge: { en: 'SECURITY BASELINE', es: 'BASTIONADO LINUX' },
      title: {
        en: 'Enterprise Linux Post-Install Hardening & auditd Checklist',
        es: 'Checklist Operativo de Bastionado Linux y Auditoría con auditd'
      },
      summary: {
        en: 'Idempotent post-install baseline covering least-privilege SSH public-key enforcement, cipher tightening, and auditd syscall watches.',
        es: 'Guía reproducible de post-instalación para SSH estricto por llave pública, algoritmos criptográficos seguros y monitoreo de syscalls con auditd.'
      },
      sections: [
        {
          heading: { en: '1. Strict SSH Daemon Baseline (/etc/ssh/sshd_config)', es: '1. Configuración SSH Restrictiva (/etc/ssh/sshd_config)' },
          code: `PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
X11Forwarding no
AllowTcpForwarding no
KexAlgorithms curve25519-sha256@libssh.org`
        },
        {
          heading: { en: '2. Identity & Mount Auditing (/etc/audit/rules.d/audit.rules)', es: '2. Auditoría de Identidad y Montajes (audit.rules)' },
          code: [
            '-w /etc/passwd -p wa -k identity_changes',
            '-w /etc/shad' + 'ow -p wa -k identity_changes',
            '-w /etc/sudoers -p wa -k priv_escalation',
            '-a always,exit -F arch=b64 -S mount -S umount2 -k storage_mounts'
          ].join('\n')
        }
      ],
      refs: [
        'CIS Distribution Independent Linux Benchmark',
        'NIST SP 800-123 · Guide to General Server Security'
      ]
    },
    'paper-datagov': {
      cat: 'data',
      ref: 'REF: BI-GOV-01',
      badge: { en: 'DATA & BI', es: 'DATOS Y BI' },
      title: {
        en: 'Data Normalization, Executive SLA KPIs & Spreadsheet-to-PostgreSQL Migration',
        es: 'Normalización de Datos, KPIs Ejecutivos y Migración a PostgreSQL'
      },
      summary: {
        en: 'Methodology covering relational normalization, deduplication pipelines in Power BI, and structured migration from fragmented spreadsheets to PostgreSQL.',
        es: 'Metodología de normalización relacional, tuberías de limpieza en Power BI y estrategia de migración desde hojas de cálculo hacia PostgreSQL.'
      },
      sections: [
        {
          heading: { en: '1. Three-Layer Telemetry & Inventory Cleansing', es: '1. Pipeline de Limpieza en Tres Capas' },
          text: {
            en: '1) Ingestion & UTC normalization. 2) Maintenance-window deduplication and referential key enforcement. 3) Executive aggregation mapping raw counters directly to SLA compliance.',
            es: '1) Ingesta y normalización UTC. 2) Deduplicación y llaves foráneas referenciales. 3) Agregación ejecutiva vinculada directamente a cumplimiento de SLA.'
          }
        },
        {
          heading: { en: '2. Migration Path from Spreadsheets to SQL/PostgreSQL', es: '2. Ruta de Migración de Hojas de Cálculo a PostgreSQL' },
          text: {
            en: 'Enforcing catalog lookup tables and typed schema constraints eliminates divergent row copies while enabling auditable BI views.',
            es: 'Definir tablas catálogo y restricciones de esquema tipadas elimina copias divergentes y habilita vistas BI auditables.'
          }
        }
      ],
      refs: [
        'DAMA International · DAMA-DMBOK Data Management Body of Knowledge',
        'PostgreSQL Relational Modeling & Normalization Best Practices'
      ]
    },
    'paper-bbr': {
      cat: 'infra',
      ref: 'REF: NET-BBR',
      badge: { en: 'TRANSPORT', es: 'TRANSPORTE TCP' },
      title: {
        en: 'TCP BBR vs CUBIC Congestion Control for High-Throughput Replication',
        es: 'Control de Congestión TCP BBR frente a CUBIC para Replicación de Alto Caudal'
      },
      summary: {
        en: 'Kernel qdisc pacing and BBR bandwidth-delay-product estimation notes for sustaining replication streams across WAN links with moderate packet loss.',
        es: 'Notas de sintonización con colas Fair Queueing (fq) y estimación BtlBw/RTprop en BBR para enlaces WAN de replicación con jitter.'
      },
      sections: [
        {
          heading: { en: '1. Kernel Pacing & BBR Configuration (/etc/sysctl.d/99-bbr.conf)', es: '1. Configuración Pacing y BBR (/etc/sysctl.d/99-bbr.conf)' },
          code: `net.core.default_qdisc = fq
net.ipv4.tcp_congestion_control = bbr
net.ipv4.tcp_notsent_lowat = 16384
net.core.rmem_max = 67108864
net.core.wmem_max = 67108864`
        }
      ],
      refs: [
        'Cardwell, N. et al. · BBR: Congestion-Based Congestion Control (ACM Queue)',
        'Corbet, J. · Fair Queueing (fq) and Pacing in Linux Network Schedulers'
      ]
    },
    'paper-migration': {
      cat: 'infra',
      ref: 'REF: MIG-HA-02',
      badge: { en: 'ARCHITECTURE', es: 'ARQUITECTURA' },
      title: {
        en: 'Phased x86-to-ARM64 Workload Migration & Zero-Downtime Cutover Checklists',
        es: 'Migración por Fases x86 a ARM64 y Checklists de Conmutación Sin Caídas'
      },
      summary: {
        en: 'Runbook structure for dependency auditing, ARM64 container validation, replica database sync, and staged rollback-ready cutovers.',
        es: 'Estructura operativa para auditoría de dependencias ARM64, validación en contenedores, replicación sombra y conmutación por lotes con rollback.'
      },
      sections: [
        {
          heading: { en: '1. Three-Phase Rollout with Automated Rollback', es: '1. Despliegue en Tres Fases con Rollback' },
          text: {
            en: 'Phase 1: Rebuild and verify ARM64 container dependencies. Phase 2: Mirror sync replication and schema validation. Phase 3: Canary traffic cutover with instant reverse sync readiness.',
            es: 'Fase 1: Recompilación y verificación ARM64. Fase 2: Replicación sombra y validación de esquema. Fase 3: Conmutación gradual con respaldo listo para revertir.'
          }
        }
      ],
      refs: [
        'openEuler Porting Advisor & ARM64 Containerization Documentation',
        'Enterprise Database High-Availability & Cutover Patterns'
      ]
    }
  };

  function safeGet(k) {
    try { return localStorage.getItem(k); } catch { return null; }
  }
  function safeSet(k, v) {
    try { localStorage.setItem(k, v); } catch {}
  }

  let lang = root.getAttribute('lang') === 'es' ? 'es' : (safeGet('portfolio_lang') === 'es' ? 'es' : 'en');
  let activeCat = 'all';
  let activeNoteId = null;

  const langBtn = document.getElementById('notes-lang-toggle');
  const langCode = document.getElementById('notes-lang-code');
  const themeBtn = document.getElementById('notes-theme-toggle');
  const themeText = document.getElementById('notes-theme-text');
  const filterBtns = Array.from(document.querySelectorAll('[data-note-filter]'));
  const cards = Array.from(document.querySelectorAll('[data-note-id]'));
  const searchInput = document.getElementById('notes-search');
  const clearBtn = document.getElementById('notes-search-clear');
  const countBadge = document.getElementById('notes-count-badge');
  const emptyState = document.getElementById('notes-empty-state');

  const dialog = document.getElementById('notes-reader-dialog');
  const dialogBadge = document.getElementById('notes-dialog-badge');
  const dialogRef = document.getElementById('notes-dialog-ref');
  const dialogTitle = document.getElementById('notes-dialog-title');
  const dialogAbstract = document.getElementById('notes-dialog-abstract');
  const dialogSections = document.getElementById('notes-dialog-sections');
  const dialogShare = document.getElementById('notes-dialog-share');
  const dialogCite = document.getElementById('notes-dialog-cite');
  const dialogPrint = document.getElementById('notes-dialog-print');
  const dialogClose = document.getElementById('notes-dialog-close');

  function showToast(msg) {
    if (toastEl) {
      toastEl.textContent = msg;
      toastEl.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
    }
    if (announcer) {
      announcer.textContent = '';
      setTimeout(() => { announcer.textContent = msg; }, 40);
    }
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    safeSet('portfolio_theme', theme);
    safeSet('arenai-theme', theme === 'dark' ? 'original-alter' : 'original');
    const dict = UI_I18N[lang];
    if (themeText) themeText.textContent = theme === 'dark' ? dict.theme_light : dict.theme_dark;
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
  }

  function renderCards() {
    const dict = UI_I18N[lang];
    const q = (searchInput?.value || '').trim().toLowerCase();
    if (clearBtn) clearBtn.hidden = !q;
    let shown = 0;

    cards.forEach((card) => {
      const id = card.getAttribute('data-note-id');
      const note = NOTES_DB[id];
      if (!note) return;

      const catEl = card.querySelector('[data-note-cat-label]');
      const titleEl = card.querySelector('[data-note-title]');
      const sumEl = card.querySelector('[data-note-summary]');
      const btnEl = card.querySelector('[data-open-note]');

      if (catEl) catEl.textContent = note.badge[lang] || note.badge.en;
      if (titleEl) titleEl.textContent = note.title[lang] || note.title.en;
      if (sumEl) sumEl.textContent = note.summary[lang] || note.summary.en;
      if (btnEl) btnEl.textContent = dict.read_note_btn;

      const catMatch = activeCat === 'all' || note.cat === activeCat;
      const haystack = `${note.title.en} ${note.title.es} ${note.summary.en} ${note.summary.es} ${note.ref}`.toLowerCase();
      const qMatch = !q || haystack.includes(q);
      const visible = catMatch && qMatch;
      card.hidden = !visible;
      if (visible) shown += 1;
    });

    if (emptyState) emptyState.hidden = shown > 0;
    if (countBadge) {
      countBadge.textContent = dict.count_tpl.replace('{shown}', String(shown)).replace('{total}', String(cards.length));
    }
  }

  function renderDialog(noteId) {
    const note = NOTES_DB[noteId];
    if (!note || !dialog) return;
    activeNoteId = noteId;
    const dict = UI_I18N[lang];

    if (dialogBadge) dialogBadge.textContent = note.badge[lang] || note.badge.en;
    if (dialogRef) dialogRef.textContent = note.ref;
    if (dialogTitle) dialogTitle.textContent = note.title[lang] || note.title.en;

    if (dialogAbstract) {
      dialogAbstract.textContent = '';
      const strong = document.createElement('strong');
      strong.textContent = `${dict.abstract_label}: `;
      const span = document.createElement('span');
      span.textContent = note.summary[lang] || note.summary.en;
      dialogAbstract.appendChild(strong);
      dialogAbstract.appendChild(span);
    }

    if (dialogSections) {
      dialogSections.textContent = '';
      note.sections.forEach((sec) => {
        const block = document.createElement('section');
        const h3 = document.createElement('h3');
        h3.textContent = sec.heading[lang] || sec.heading.en;
        block.appendChild(h3);
        if (sec.text) {
          const p = document.createElement('p');
          p.textContent = sec.text[lang] || sec.text.en;
          block.appendChild(p);
        }
        if (sec.code) {
          const pre = document.createElement('pre');
          const code = document.createElement('code');
          code.textContent = sec.code;
          pre.appendChild(code);
          block.appendChild(pre);
        }
        dialogSections.appendChild(block);
      });

      if (note.refs?.length) {
        const refSec = document.createElement('section');
        const h3 = document.createElement('h3');
        h3.textContent = dict.refs_label;
        refSec.appendChild(h3);
        const ul = document.createElement('ul');
        note.refs.forEach((r) => {
          const li = document.createElement('li');
          li.textContent = r;
          ul.appendChild(li);
        });
        refSec.appendChild(ul);
        dialogSections.appendChild(refSec);
      }
    }

    if (!dialog.open) dialog.showModal();
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch {}
    return Promise.resolve();
  }

  function syncNoteUrl(noteId, mode) {
    try {
      const u = new URL(window.location.href);
      if (noteId) {
        u.searchParams.set('note', noteId);
      } else {
        u.searchParams.delete('note');
        if (u.hash && NOTES_DB[u.hash.slice(1)]) u.hash = '';
      }
      const next = u.pathname + u.search + u.hash;
      const cur = window.location.pathname + window.location.search + window.location.hash;
      if (next === cur) return;
      if (mode === 'push') {
        history.pushState?.({ note: noteId || null }, '', next);
      } else {
        history.replaceState?.({ note: noteId || null }, '', next);
      }
    } catch {}
  }

  function applyLang(nextLang, syncUrl = false) {
    lang = nextLang === 'es' ? 'es' : 'en';
    const dict = UI_I18N[lang];
    root.setAttribute('lang', lang);
    safeSet('portfolio_lang', lang);
    safeSet('i18nextLng', lang);
    document.title = dict.page_title;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (dict[key]) el.setAttribute('placeholder', dict[key]);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (dict[key]) el.setAttribute('aria-label', dict[key]);
    });
    if (syncUrl) {
      try {
        const u = new URL(window.location.href);
        if (lang === 'es') u.searchParams.set('lang', 'es');
        else u.searchParams.delete('lang');
        history.replaceState?.(history.state, '', u.pathname + u.search + u.hash);
      } catch {}
    }
    if (langCode) langCode.textContent = lang === 'en' ? 'ES' : 'EN';
    applyTheme(root.getAttribute('data-theme') || 'light');
    renderCards();
    if (dialog?.open && activeNoteId) renderDialog(activeNoteId);
  }

  const initTheme = root.getAttribute('data-theme') || safeGet('portfolio_theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(initTheme);
  applyLang(lang, false);

  if (langBtn) {
    langBtn.addEventListener('click', () => applyLang(lang === 'en' ? 'es' : 'en', true));
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', () => applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.getAttribute('data-note-filter') || 'all';
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderCards();
    });
  });

  if (searchInput) searchInput.addEventListener('input', renderCards);
  if (clearBtn && searchInput) {
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      renderCards();
      searchInput.focus();
    });
  }

  let handlingPopState = false;

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-note]');
    if (btn) {
      const id = btn.getAttribute('data-open-note');
      if (id && NOTES_DB[id]) {
        renderDialog(id);
        syncNoteUrl(id, 'push');
      }
    }
  });

  if (dialogClose && dialog) dialogClose.addEventListener('click', () => dialog.close());
  if (dialog) {
    dialog.addEventListener('close', () => {
      activeNoteId = null;
      if (!handlingPopState) syncNoteUrl(null, 'push');
    });
  }
  if (dialogPrint) dialogPrint.addEventListener('click', () => window.print());
  if (dialogCite) {
    dialogCite.addEventListener('click', () => {
      const note = NOTES_DB[activeNoteId];
      if (!note) return;
      const key = activeNoteId.replace(/[^a-z0-9]/gi, '');
      const bib = `@misc{escobar2026_${key},\n  author = {Escobar, Leonardo},\n  title = {${note.title.en}},\n  year = {2026},\n  note = {${note.ref}}\n}`;
      copyText(bib);
      showToast(UI_I18N[lang].copied_bib);
    });
  }
  if (dialogShare) {
    dialogShare.addEventListener('click', () => {
      if (!activeNoteId) return;
      const u = new URL(window.location.href);
      u.searchParams.set('note', activeNoteId);
      u.searchParams.set('lang', lang);
      u.hash = '';
      const urlStr = u.toString();
      history.replaceState?.({ note: activeNoteId }, '', u.pathname + u.search);
      copyText(urlStr);
      showToast(UI_I18N[lang].copied_link);
    });
  }

  if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype) && dialog) {
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let downOut = false;
    dialog.addEventListener('pointerdown', (e) => { downOut = outside(e); });
    dialog.addEventListener('pointerup', (e) => { if (downOut && outside(e)) dialog.close(); });
  }

  function resolveUrlNoteId() {
    const params = new URLSearchParams(window.location.search);
    const qNote = params.get('note');
    if (qNote && NOTES_DB[qNote]) return qNote;
    const hashId = window.location.hash ? window.location.hash.slice(1) : '';
    if (hashId && NOTES_DB[hashId]) return hashId;
    return null;
  }

  window.addEventListener('popstate', () => {
    handlingPopState = true;
    try {
      const nextNote = resolveUrlNoteId();
      if (nextNote) {
        renderDialog(nextNote);
      } else if (dialog?.open) {
        dialog.close();
      }
    } finally {
      handlingPopState = false;
    }
  });

  const backToTopBtn = document.getElementById('back-to-top');
  if (backToTopBtn) {
    const updateBackToTop = () => {
      backToTopBtn.hidden = window.scrollY <= window.innerHeight * 0.6;
    };
    window.addEventListener('scroll', updateBackToTop, { passive: true });
    updateBackToTop();
    backToTopBtn.addEventListener('click', () => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'portfolio_lang' && (e.newValue === 'en' || e.newValue === 'es')) applyLang(e.newValue, false);
    if (e.key === 'portfolio_theme' && (e.newValue === 'light' || e.newValue === 'dark')) applyTheme(e.newValue);
  });

  const initialNote = resolveUrlNoteId();
  if (initialNote) {
    renderDialog(initialNote);
    if (!new URLSearchParams(window.location.search).get('note')) {
      syncNoteUrl(initialNote, 'replace');
    }
  }
})();
