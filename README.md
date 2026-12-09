<div align="center">

# Leonardo Josué Escobar Solís
### AI, Database & ICT Infrastructure Engineer

[![Portafolio Web](https://img.shields.io/badge/Portafolio-lescobarx83.github.io-0f5449?style=for-the-badge&logo=githubpages&logoColor=ffffff)](https://lescobarx83.github.io/)
[![Versión Español](https://img.shields.io/badge/Ver_en_Español-lescobarx83.github.io/?lang=es-1b3b36?style=for-the-badge)](https://lescobarx83.github.io/?lang=es)
[![Descargar CV](https://img.shields.io/badge/CV_Ejecutivo-PDF-234842?style=for-the-badge&logo=adobeacrobatreader&logoColor=ffffff)](https://lescobarx83.github.io/Leonardo-Escobar-CV.pdf)
[![Huawei ICT](https://img.shields.io/badge/Huawei_ICT_Global_Final-3rd_Worldwide-141918?style=for-the-badge&logo=huawei&logoColor=5ce1ca)](#premios-y-reconocimientos)

**Alajuela, Costa Rica** · **Huawei Technologies**

[Sobre Mí](#sobre-mí) · [Impacto en Producción](#impacto-en-producción) · [Experiencia](#experiencia-profesional) · [ArenAI](#proyecto-destacado-arenai) · [Stack Técnico](#stack-técnico) · [Investigación](#investigación-y-escritos-técnicos) · [Educación](#formación-académica) · [Contacto](#contacto)

</div>

---

## Sobre Mí

Este repositorio aloja mi portafolio profesional y CV interactivo en **[lescobarx83.github.io](https://lescobarx83.github.io/)**.

Soy **Ingeniero en Infraestructura TI, Bases de Datos e Inteligencia Artificial** en **Huawei Technologies**. Mi trabajo diario se centra en la administración de clústeres de bases de datos relacionales y distribuidas de alta disponibilidad, pipelines de analítica de red con **Apache Spark** e infraestructura cloud híbrida que respalda operaciones críticas de telecomunicaciones.

Además de mi rol en producción, diseño soluciones de software e IA aplicada —como **ArenAI**, plataforma EdTech semifinalista global— y desarrollo investigación teórica independiente en fotónica 6G, computación molecular y sistemas neuromórficos.

* **3er Lugar Mundial** — *Huawei ICT Competition Global Final* (Computing Track, 9ª Edición).
* **~100% SLA** — Disponibilidad sostenida en producción con cero penalizaciones bajo mi responsabilidad directa.
* **~10 Clústeres HA · Cientos de TB** — Administración de entornos Oracle, GaussDB/openGauss y PostgreSQL + analítica en tiempo real con Apache Spark.

---

## Impacto en Producción

Alcance operativo actual administrando plataformas de bases de datos y procesamiento de datos de red en telecomunicaciones empresariales:

| Plataforma / Motor | Escala en Producción | Rol Operativo y Carga de Trabajo | Resultado de Confiabilidad |
| :--- | :--- | :--- | :--- |
| **Oracle Database HA** | ~5 Clústeres HA | Cargas transaccionales OSS core y persistencia de estado de red. | ~100% SLA · Cero penalizaciones |
| **GaussDB / openGauss** | 3 Clústeres · Cientos de TB | Almacenamiento distribuido de alto volumen y procesamiento analítico en nodos de red. | ~100% SLA · Cero penalizaciones |
| **PostgreSQL HA** | 2 Clústeres HA | Metadatos de servicio, registros de configuración y pipelines de reportes relacionales. | ~100% SLA · Cero penalizaciones |
| **Apache Spark** | Tráfico de Red Espejeado | Procesamiento continuo de una copia del tráfico core de red para *Service Assurance*. | Procesamiento de flujo continuo |

---

## Experiencia Profesional

### ICT Infrastructure, Architecture & Software (A&S) / OSS Systems Engineer
**Huawei Technologies** · *Enero 2026 – Presente*
* Administración de ~5 clústeres Oracle HA, 3 clústeres distribuidos GaussDB (cientos de TB) y 2 clústeres PostgreSQL que en conjunto sostienen casi la totalidad del tráfico core de red.
* Mantenimiento de una disponibilidad cercana al 100% (SLA) sin penalizaciones financieras mediante pruebas proactivas de *failover* y optimización de consultas.
* Operación de entornos Linux empresariales (**openEuler**, **EulerOS**, **RHEL**) sobre servidores **Kunpeng ARM64** y x86 en **Huawei Cloud** (ECS, VPC, OBS, EVS).

### Data Analytics & Service Assurance Engineer
**Huawei Technologies** · *Abril 2025 – Enero 2026*
* Operación de pipelines en **Apache Spark** procesando una copia espejeada del tráfico de red para monitorear indicadores de calidad de servicio y detectar anomalías operativas.
* Desarrollo de flujos de diagnóstico en **SQL** y **Python** consolidando telemetría a través de instancias productivas de Oracle SQL, GaussDB y PostgreSQL.

### A&S Engineering Intern
**Huawei Technologies** · *Abril 2024 – Abril 2025*
* Automatización de verificaciones de salud de bases de datos (*health checks*), recolección de logs y reportes de capacidad usando **Python** y **SQL** en flotas de servidores Linux.
* Soporte en contenedorización con **Docker** y despliegues cloud virtualizados en entornos VPC aislados.

### Data Consultant
**Ministerio de Educación Pública (MEP), Costa Rica** · *2023*
* Normalización del inventario institucional de convenios, eliminando registros duplicados y estandarizando definiciones relacionales.
* Construcción de un pipeline ejecutivo de inteligencia de negocios en **Power BI** y redacción de la estrategia técnica de migración hacia **SQL** y **PostgreSQL**.

---

## Proyecto Destacado: ArenAI

**ArenAI** es una plataforma EdTech adaptativa que combina tutoría socrática guiada por Inteligencia Artificial con batallas académicas 1v1 en tiempo real y analítica por temas para docentes.

* **El Problema:** Las herramientas convencionales de chat con IA suelen entregar respuestas directas a los estudiantes en lugar de fomentar el razonamiento.
* **La Solución:** ArenAI restringe los agentes LLM (mediante **Gemini API** y modelos locales en **Ollama** con **Qwen** y **Gemma**) usando prompts de sistema dinámicos adaptados al perfil cognitivo diagnosticado de cada estudiante, guiándolos mediante preguntas socráticas sin revelar la solución.
* **Arquitectura y Stack:** Cliente construido con **React 19**, **Ionic 8** y **Capacitor 7**; backend en **Node.js**, **Express**, **TypeScript** y **Socket.IO** sobre un esquema relacional de más de 18 entidades en **MySQL 8 / openGauss**. Incluye un motor multijugador 1v1 seguro contra condiciones de carrera con temporizador *Sudden Death* de 8 segundos.
* **Reconocimiento:** **Semifinalista Global** en la *Huawei ICT Innovation Competition (10ª Edición)* y presentado en demostración ante el **Ministerio de Educación Pública (MEP)** de Costa Rica.

🔗 **[Probar Demo Standalone en Navegador](https://lescobarx83.github.io/arenai/Demo/dist/)** · **[Leer Auditoría Técnica de ArenAI](https://lescobarx83.github.io/arenai/)**

---

## Stack Técnico

| Área | Tecnologías y Herramientas |
| :--- | :--- |
| **Bases de Datos & Big Data** | Oracle SQL (HA, tuning), GaussDB / openGauss (clústeres distribuidos multi-TB), PostgreSQL, MySQL 8, Apache Spark, Power BI. |
| **Linux, Cómputo & Cloud Híbrido** | openEuler, EulerOS, Red Hat Enterprise Linux (RHEL), arquitectura Kunpeng ARM64, Docker, Huawei Cloud (ECS, VPC, OBS, EVS), Google Cloud (Cloud Run, Cloud SQL, Cloud Storage). |
| **IA & Desarrollo Full-Stack** | Gemini API, Ollama (inferencia local con Qwen y Gemma), Python (Flask), Node.js, TypeScript, React 19, Ionic 8, Capacitor 7, Socket.IO. |
| **Idiomas** | Español (Nativo), Inglés (Avanzado, C1). |

---

## Laboratorio Personal (Homelab de IA)

Infraestructura *bare-metal* propia diseñada para probar inferencia local de LLMs, orquestación de contenedores y pipelines de recuperación (RAG) fuera de entornos productivos:

* **Hardware Operativo:** Chasis **Jonsbo N4 Micro-ATX NAS**, **AMD Ryzen 7 5700G** (8C/16T), **ASUS B550M**, **32 GB DDR4 RAM**, fuente **Agiler 600W SFX** y arreglo de **12.5 TB** (500 GB SATA SSD + 4 TB HDD + 8 TB HDD) corriendo **Proxmox VE**.
* **En Progreso:** Integración de **Ollama** en contenedores LXC sobre Proxmox VE, inferencia distribuida conectando el NAS con estación de trabajo (**AMD Radeon RX 7800 XT**) y montajes de datasets en los arreglos de 8 TB y 4 TB para embeddings y RAG local.

---

## Investigación y Escritos Técnicos

Exploraciones teóricas independientes y manuscritos técnicos disponibles en **[Google Drive](https://drive.google.com/drive/folders/1AFnB0awOPpeSgigx5uD_qPeJJF53mXXK?usp=sharing)**:

1. **Diffractive Photonic Computing and Light-Speed Optical Inference in Zero-Latency 6G Terahertz Networks** *(2026-10-18 · Telecommunications & 6G Photonics)*  
   Investiga cómo la computación fotónica analógica y las Metasuperficies Inteligentes Apiladas (SIM) basadas en redes neuronales difractivas ($D^2NN$) superan el cuello de botella de Von Neumann en canales 6G de 0.1–1.0 THz.  
   [Leer Manuscrito (Google Docs)](https://docs.google.com/document/d/1CAkAw_223rDgMFlersWF9INxxyQnSqOlm_-6MzoBaY8/edit) · [Carpeta en Drive](https://drive.google.com/drive/folders/1E6xgJYMVnD-DWEK93rDwHs0-EtVC-T8q)

2. **Semantic Diffusive Molecular Communications and DNA Data Storage Assisted by Biochemical Neural Networks for the Zero-Energy Internet of Bio-Nano-Things** *(2026-10-17 · Molecular Computing & Data Storage)*  
   Unifica teoría de identificación sobre canales difusivos de Poisson, sensado biomédico semántico y codificación correctora de errores en almacenamiento de datos en ADN (IDS), proponiendo decodificadores basados en Redes de Reacciones Químicas (CRN).  
   [Leer Manuscrito (Google Docs)](https://docs.google.com/document/d/1XsZOLf1TPywao3vuRJ5gzS4leEe7itKOZVfk0kbgvvc/edit) · [Carpeta en Drive](https://drive.google.com/drive/folders/14XTygIFMGywMFCQRVK88jL9w-Y49RgWk)

3. **Over-the-Air Neuromorphic Inference and Goal-Oriented Semantic Communications in Dispersive Metasurface-Assisted ISAC Systems for Zero-Energy 6G-IoT Networks** *(2026-10-13 · Neuromorphic AI & 6G-IoT Systems)*  
   Examina la convergencia entre Sensado y Comunicaciones Integradas Neuromórficas (N-ISAC), Computación Over-the-Air asistida por RIS y flujos semánticos de impulsos bajo presupuestos energéticos de microjulios.  
   [Leer Manuscrito (Google Docs)](https://docs.google.com/document/d/1MCYnEXRSIyqof3ozUV6SzMhN2EvjJ2lQIiTt6l90hG4/edit) · [Carpeta en Drive](https://drive.google.com/drive/folders/1GuH6Op6iSUKXhKaBDLBmGamLg-bVXFua)

---

## Premios y Reconocimientos

* **3er Lugar Mundial — Huawei ICT Competition Global Final** *(Computing Track · 9ª Edición)*  
  Clasificado 3º a nivel global tras rondas nacionales y regionales, evaluado en Linux empresarial (**openEuler**), arquitectura **Kunpeng ARM64** y bases de datos distribuidas **openGauss**.
* **Semifinalista Global — Huawei ICT Innovation Competition** *(10ª Edición)*  
  Seleccionado como semifinalista global como arquitecto líder de la plataforma **ArenAI**.

---

## Formación Académica

* **Maestría en Tecnologías de Información con mención en Administración de Proyectos**  
  *Universidad Latinoamericana de Ciencia y Tecnología (ULACIT)* · 2026 – 2027 (En curso)
* **Bachillerato en Ingeniería Informática**  
  *Universidad Latinoamericana de Ciencia y Tecnología (ULACIT)* · 2021 – 2024 (Graduado con Honores)

---

## Contacto

Disponible para conversar sobre roles en **Ingeniería de IA / ML**, **Ingeniería de Datos y Bases de Datos** y **Arquitectura de Sistemas TIC**.

* **Portafolio:** [lescobarx83.github.io](https://lescobarx83.github.io/)
* **GitHub:** [github.com/lescobarx83](https://github.com/lescobarx83)
* **Correo:** `lescobar2004@gmail.com`
* **Ubicación:** Alajuela, Costa Rica
