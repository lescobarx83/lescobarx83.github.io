import { StandaloneDatabaseSchema } from "./localDb";

export interface SectionDiagnostics {
  studentCount: number;
  averageScore: number;
  summary: string;
  keyIssues: string[];
  recommendations: string[];
  weakestTopicId?: number;
  weakestTopicName?: string;
}

function normSubj(s: string): string {
  const low = s.trim().toLowerCase();
  if (low === "socialstudies" || low === "social studies") return "Social Studies";
  return s.trim();
}

export function computeSectionDiagnostics(
  db: StandaloneDatabaseSchema,
  grade: string,
  sectionName: string,
  subject: string,
  lang: string
): SectionDiagnostics {
  const isEs = lang.startsWith("es");
  const subjNorm = normSubj(subject);

  const sec = (db.sections || []).find(
    (s) => String(s.grade) === String(grade) && String(s.name) === String(sectionName)
  );
  const enrolledIds = sec
    ? (db.userSections || [])
        .filter((l) => Number(l.id_section) === Number(sec.id_section) && l.role_in_section === "student")
        .map((l) => Number(l.id_user))
    : [];
  const allStudents = (db.users || []).filter((u) => u.role === "student");
  const targetStudents = enrolledIds.length
    ? allStudents.filter((u) => enrolledIds.includes(u.id_user))
    : allStudents;

  const subjectTopics = (db.topics || []).filter(
    (tp) => tp.subject_name.toLowerCase() === subjNorm.toLowerCase()
  );

  const progressMap = db.studentProgressMap || {};
  const topicAgg: Array<{
    id_topic: number;
    name: string;
    avg: number;
    lowCount: number;
    scores: Array<{ uid: number; name: string; score: number }>;
  }> = [];

  subjectTopics.forEach((tp) => {
    const scores: Array<{ uid: number; name: string; score: number }> = [];
    targetStudents.forEach((st) => {
      const rows = progressMap[String(st.id_user)] || [];
      const row = rows.find(
        (r) =>
          (Number(r.id_topic) === Number(tp.id_topic) ||
            r.topic_name.toLowerCase() === tp.name_en.toLowerCase()) &&
          r.score !== null
      );
      if (row) {
        scores.push({
          uid: st.id_user,
          name: st.last_name ? `${st.name} ${st.last_name}` : st.name,
          score: Number(row.score),
        });
      }
    });
    const avg = scores.length
      ? Math.round(scores.reduce((a, b) => a + b.score, 0) / scores.length)
      : 74;
    const lowCount = scores.filter((s) => s.score < 70).length;
    topicAgg.push({
      id_topic: tp.id_topic,
      name: isEs ? tp.name_es : tp.name_en,
      avg,
      lowCount,
      scores,
    });
  });

  topicAgg.sort((a, b) => a.avg - b.avg);
  const overallAvg = topicAgg.length
    ? Math.round(topicAgg.reduce((a, b) => a + b.avg, 0) / topicAgg.length)
    : 75;
  const weakest = topicAgg[0];
  const strongest = topicAgg[topicAgg.length - 1];

  const keyIssues: string[] = [];
  const recommendations: string[] = [];

  // 1. Weak topics (<70%) or relative gap
  topicAgg
    .filter((t) => t.avg < 70)
    .slice(0, 2)
    .forEach((t) => {
      keyIssues.push(
        isEs
          ? `${t.name}: ${t.avg}% prom.${t.lowCount ? ` (${t.lowCount} est. <70%)` : ""}`
          : `${t.name}: ${t.avg}% avg${t.lowCount ? ` (${t.lowCount} students <70%)` : ""}`
      );
    });

  if (keyIssues.length === 0 && weakest) {
    keyIssues.push(
      isEs
        ? `Menor dominio relativo: ${weakest.name} (${weakest.avg}%)`
        : `Lowest relative mastery: ${weakest.name} (${weakest.avg}%)`
    );
  }

  // 2. Prerequisite bottlenecks from topicRelations
  const rels = db.topicRelations || [];
  for (const rel of rels) {
    const father = topicAgg.find((t) => t.id_topic === Number(rel.id_father_topic));
    const son = topicAgg.find((t) => t.id_topic === Number(rel.id_son_topic));
    if (father && son && father.avg < 75 && Number(rel.correlation_coefficient) >= 0.75) {
      keyIssues.push(
        isEs
          ? `${father.name} (${father.avg}%) frena ${son.name} (r=${Number(rel.correlation_coefficient).toFixed(2)})`
          : `${father.name} (${father.avg}%) impacts ${son.name} (r=${Number(rel.correlation_coefficient).toFixed(2)})`
      );
      break;
    }
  }

  // 3. Low assignment completion or attendance
  const secAssignments = (db.assignments || []).filter(
    (a) => !sec || Number(a.id_section) === Number(sec.id_section)
  );
  const lowAssign = secAssignments.find((a) => Number(a.completion_rate) < 82);
  if (lowAssign) {
    keyIssues.push(
      isEs
        ? `Entrega baja: ${lowAssign.title_es} (${Math.round(lowAssign.completion_rate)}%)`
        : `Low completion: ${lowAssign.title_en} (${Math.round(lowAssign.completion_rate)}%)`
    );
  }

  // Recommendations
  if (weakest) {
    recommendations.push(
      isEs
        ? `Generar Quiz IA de refuerzo para ${weakest.name}`
        : `Generate targeted AI Quiz for ${weakest.name}`
    );
  }

  // Peer mentoring pair from real SQLite student scores
  if (weakest && weakest.scores.length >= 2) {
    const sorted = [...weakest.scores].sort((a, b) => b.score - a.score);
    const top = sorted[0];
    const bottom = sorted[sorted.length - 1];
    if (top.uid !== bottom.uid && top.score >= 80) {
      recommendations.push(
        isEs
          ? `Tutoría entre pares: ${top.name} (${top.score}%) + ${bottom.name} (${bottom.score}%)`
          : `Peer mentoring: ${top.name} (${top.score}%) + ${bottom.name} (${bottom.score}%)`
      );
    }
  }

  if (strongest && strongest.avg >= 85) {
    recommendations.push(
      isEs
        ? `Listo para avanzar desde ${strongest.name} (${strongest.avg}%)`
        : `Ready to advance beyond ${strongest.name} (${strongest.avg}%)`
    );
  }

  const attendanceVals = (db.classSessions || [])
    .filter((cs) => !sec || Number(cs.id_section) === Number(sec.id_section))
    .map((cs) => Number(cs.attendance_pct || 0))
    .filter((v) => v > 0);
  if (attendanceVals.length) {
    const avgAtt = Math.round(attendanceVals.reduce((a, b) => a + b, 0) / attendanceVals.length);
    if (avgAtt < 92) {
      keyIssues.push(
        isEs ? `Asistencia promedio en ${avgAtt}%` : `Average attendance at ${avgAtt}%`
      );
      recommendations.push(
        isEs ? `Seguimiento de asistencia en ${grade}-${sectionName}` : `Follow up attendance for ${grade}-${sectionName}`
      );
    }
  }

  const summary = isEs
    ? `${targetStudents.length} estudiantes analizados en ${grade}-${sectionName}. Promedio ${overallAvg}%` +
      (strongest ? `, fortaleza en ${strongest.name} (${strongest.avg}%)` : "") +
      (weakest && weakest !== strongest ? ` y oportunidad en ${weakest.name} (${weakest.avg}%).` : ".")
    : `${targetStudents.length} students analyzed in ${grade}-${sectionName}. Overall mastery ${overallAvg}%` +
      (strongest ? `, strongest in ${strongest.name} (${strongest.avg}%)` : "") +
      (weakest && weakest !== strongest ? ` with focus needed on ${weakest.name} (${weakest.avg}%).` : ".");

  return {
    studentCount: targetStudents.length,
    averageScore: overallAvg,
    summary,
    keyIssues: keyIssues.slice(0, 3),
    recommendations: recommendations.slice(0, 3),
    weakestTopicId: weakest?.id_topic,
    weakestTopicName: weakest?.name,
  };
}
