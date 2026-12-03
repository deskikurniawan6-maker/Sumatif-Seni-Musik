import { SCHOOL_CONFIG } from '../data/schoolConfig';
import type {
  DifficultyLevel,
  ExamResult,
  ItemAnalysisStat,
  Question,
  StudentIdentity,
  SubmissionReason,
} from '../types/exam';

export function normalizeAnswerText(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[-–—]/g, ' ')
    .replace(/[.,!?;:"()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAnswerCorrect(picked: string | undefined, question: Question): boolean {
  if (!picked || !picked.trim()) return false;
  if (question.type === 'pg') {
    return picked.trim().toUpperCase() === question.correctAnswer.trim().toUpperCase();
  }
  const normalizedPicked = normalizeAnswerText(picked);
  if (!normalizedPicked) return false;

  const validSet = new Set<string>([normalizeAnswerText(question.correctAnswer)]);
  if (Array.isArray(question.acceptedAnswers)) {
    for (const alt of question.acceptedAnswers) {
      const normAlt = normalizeAnswerText(alt);
      if (normAlt) validSet.add(normAlt);
    }
  }
  return validSet.has(normalizedPicked);
}

export function formatTimeClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationLabel(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} detik`;
  return `${mins} menit ${secs} detik`;
}

export function formatIndonesianDate(isoString: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function buildExamResult(params: {
  student: StudentIdentity;
  questions: Question[];
  answers: Record<number, string>;
  durationUsedSeconds: number;
  submissionReason: SubmissionReason;
  violationsCount: number;
}): ExamResult {
  const { student, questions, answers, durationUsedSeconds, submissionReason, violationsCount } = params;
  let benar = 0;
  let salah = 0;
  let kosong = 0;

  for (const q of questions) {
    const picked = answers[q.id]?.trim();
    if (!picked) {
      kosong += 1;
    } else if (isAnswerCorrect(picked, q)) {
      benar += 1;
    } else {
      salah += 1;
    }
  }

  const totalSoal = questions.length;
  const nilai = totalSoal > 0 ? Math.round((benar / totalSoal) * 100) : 0;
  const status = nilai >= SCHOOL_CONFIG.KKTP ? 'Lulus' : 'Belum Lulus';

  return {
    id: `res_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    nama: student.nama.trim(),
    noAbsen: student.noAbsen.trim(),
    kelas: student.kelas.trim() || SCHOOL_CONFIG.KELAS,
    mataPelajaran: SCHOOL_CONFIG.MATA_PELAJARAN,
    totalSoal,
    benar,
    salah,
    kosong,
    nilai,
    status,
    durationUsedSeconds,
    submissionReason,
    violationsCount,
    answers: { ...answers },
  };
}

function classifyDifficulty(p: number): DifficultyLevel {
  if (p > 0.7) return 'Mudah';
  if (p >= 0.3) return 'Sedang';
  return 'Sukar';
}

function classifyDiscrimination(d: number): 'Baik Sekali' | 'Baik' | 'Cukup' | 'Jelek' {
  if (d >= 0.4) return 'Baik Sekali';
  if (d >= 0.3) return 'Baik';
  if (d >= 0.2) return 'Cukup';
  return 'Jelek';
}

export function computeItemAnalysis(
  results: ExamResult[],
  questions: Question[]
): {
  items: ItemAnalysisStat[];
  mudahCount: number;
  sedangCount: number;
  sukarCount: number;
  avgDifficulty: number;
  hardest: ItemAnalysisStat | null;
  easiest: ItemAnalysisStat | null;
} {
  if (results.length === 0) {
    return {
      items: [],
      mudahCount: 0,
      sedangCount: 0,
      sukarCount: 0,
      avgDifficulty: 0,
      hardest: null,
      easiest: null,
    };
  }

  const sorted = [...results].sort((a, b) => b.nilai - a.nilai);
  const n = sorted.length;
  const groupSize = Math.max(1, Math.round(n * 0.27));
  const upperGroup = sorted.slice(0, groupSize);
  const lowerGroup = sorted.slice(Math.max(0, n - groupSize));

  const items: ItemAnalysisStat[] = questions.map((q, index) => {
    let correctCount = 0;
    for (const r of results) {
      if (isAnswerCorrect(r.answers?.[q.id], q)) {
        correctCount += 1;
      }
    }
    const wrongCount = n - correctCount;
    const p = Number((correctCount / n).toFixed(2));
    const pct = Math.round((correctCount / n) * 100);

    let d = 0;
    if (n >= 2) {
      const upperCorrect = upperGroup.filter((r) => isAnswerCorrect(r.answers?.[q.id], q)).length;
      const lowerCorrect = lowerGroup.filter((r) => isAnswerCorrect(r.answers?.[q.id], q)).length;
      const pu = upperCorrect / upperGroup.length;
      const pl = lowerCorrect / lowerGroup.length;
      d = Number((pu - pl).toFixed(2));
    }

    return {
      questionId: q.id,
      noSoal: index + 1,
      topic: q.topic,
      elemen: q.elemen,
      levelKognitif: q.levelKognitif,
      correctCount,
      wrongCount,
      persentaseKetercapaian: pct,
      tingkatKesukaran: p,
      klasifikasiKesukaran: classifyDifficulty(p),
      dayaPembeda: d,
      klasifikasiDayaPembeda: classifyDiscrimination(d),
    };
  });

  const mudahCount = items.filter((i) => i.klasifikasiKesukaran === 'Mudah').length;
  const sedangCount = items.filter((i) => i.klasifikasiKesukaran === 'Sedang').length;
  const sukarCount = items.filter((i) => i.klasifikasiKesukaran === 'Sukar').length;
  const avgDifficulty = Number(
    (items.reduce((acc, i) => acc + i.tingkatKesukaran, 0) / items.length).toFixed(2)
  );

  const sortedByPct = [...items].sort((a, b) => a.persentaseKetercapaian - b.persentaseKetercapaian);
  const hardest = sortedByPct[0] || null;
  const easiest = sortedByPct[sortedByPct.length - 1] || null;

  return {
    items,
    mudahCount,
    sedangCount,
    sukarCount,
    avgDifficulty,
    hardest,
    easiest,
  };
}
