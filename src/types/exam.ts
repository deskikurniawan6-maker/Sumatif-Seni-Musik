export type QuestionType = 'isian' | 'pg';
export type DifficultyLevel = 'Mudah' | 'Sedang' | 'Sukar';
export type CurriculumElement = 'Indonesia Raya' | 'Hymne Guru';
export type CognitiveLevel = 'L1' | 'L2' | 'L3';
export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface QuestionOption {
  id: OptionKey;
  text: string;
}

export interface Question {
  id: number;
  type: QuestionType;
  topic: string;
  difficulty: DifficultyLevel;
  elemen: CurriculumElement;
  levelKognitif: CognitiveLevel;
  imageSvg?: string;
  text: string;
  options?: QuestionOption[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  explanation: string;
}

export interface QuestionBlueprint {
  elemen: CurriculumElement;
  tujuanPembelajaran: string;
  indikatorSoal: string;
  levelKognitif: CognitiveLevel;
  bobotSkor: number;
}

export interface StudentIdentity {
  nama: string;
  noAbsen: string;
  kelas: string;
}

export type SubmissionReason = 'manual' | 'time_up' | 'violation_limit';

export interface QuestionDetailRecord {
  questionId: number;
  selectedAnswer: string | null;
  correctAnswer: string;
  isCorrect: boolean;
}

export interface ExamResult {
  id: string;
  timestamp: string;
  nama: string;
  noAbsen: string;
  kelas: string;
  mataPelajaran: string;
  totalSoal: number;
  benar: number;
  salah: number;
  kosong: number;
  nilai: number;
  status: 'Lulus' | 'Belum Lulus';
  durationUsedSeconds: number;
  submissionReason: SubmissionReason;
  violationsCount: number;
  answers: Record<number, string>;
  syncedToSheet?: boolean;
}

export interface ItemAnalysisStat {
  questionId: number;
  noSoal: number;
  topic: string;
  elemen: CurriculumElement;
  levelKognitif: CognitiveLevel;
  correctCount: number;
  wrongCount: number;
  persentaseKetercapaian: number;
  tingkatKesukaran: number;
  klasifikasiKesukaran: DifficultyLevel;
  dayaPembeda: number;
  klasifikasiDayaPembeda: 'Baik Sekali' | 'Baik' | 'Cukup' | 'Jelek';
}

export type AppStage = 'home' | 'exam' | 'result' | 'teacher';
