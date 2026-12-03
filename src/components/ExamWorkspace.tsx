import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Music,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { SCHOOL_CONFIG, STORAGE_KEYS } from '../data/schoolConfig';
import type {
  ExamResult,
  OptionKey,
  Question,
  StudentIdentity,
  SubmissionReason,
} from '../types/exam';
import { buildExamResult, formatTimeClock } from '../utils/examAnalysis';

interface ExamWorkspaceProps {
  student: StudentIdentity;
  questions: Question[];
  strictSecurityMode: boolean;
  initialAnswers?: Record<number, string>;
  initialFlagged?: number[];
  initialSecondsLeft?: number;
  initialViolations?: number;
  onFinishExam: (result: ExamResult) => void;
}

export function ExamWorkspace({
  student,
  questions,
  strictSecurityMode,
  initialAnswers = {},
  initialFlagged = [],
  initialSecondsLeft = SCHOOL_CONFIG.DURASI_MENIT * 60,
  initialViolations = 0,
  onFinishExam,
}: ExamWorkspaceProps) {
  const totalDurationSeconds = SCHOOL_CONFIG.DURASI_MENIT * 60;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>(initialAnswers);
  const [flagged, setFlagged] = useState<number[]>(initialFlagged);
  const [secondsLeft, setSecondsLeft] = useState<number>(initialSecondsLeft);
  const [violationsCount, setViolationsCount] = useState<number>(initialViolations);
  const [warningModal, setWarningModal] = useState<{ visible: boolean; count: number }>({
    visible: false,
    count: 0,
  });
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const submittedRef = useRef(false);
  const lastViolationTsRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;
  const violationsRef = useRef(violationsCount);
  violationsRef.current = violationsCount;

  const finalizeExam = useCallback(
    (reason: SubmissionReason, finalViolationCount?: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      try {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_EXAM);
      } catch {
        // ignore storage errors
      }
      const usedSeconds = Math.max(1, totalDurationSeconds - secondsLeftRef.current);
      const result = buildExamResult({
        student,
        questions,
        answers: answersRef.current,
        durationUsedSeconds: usedSeconds,
        submissionReason: reason,
        violationsCount: finalViolationCount ?? violationsRef.current,
      });
      onFinishExam(result);
    },
    [onFinishExam, questions, student, totalDurationSeconds]
  );

  // Persist exam progress so accidental reload resumes cleanly
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.ACTIVE_EXAM,
        JSON.stringify({
          student,
          answers,
          flagged,
          secondsLeft,
          violationsCount,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [answers, flagged, secondsLeft, student, violationsCount]);

  // Countdown timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finalizeExam('time_up');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finalizeExam]);

  // Strict security mode: monitor tab switch / leaving browser
  useEffect(() => {
    if (!strictSecurityMode) return;

    const recordViolation = () => {
      if (submittedRef.current) return;
      const now = Date.now();
      if (now - lastViolationTsRef.current < 1500) return;
      lastViolationTsRef.current = now;

      setViolationsCount((prev) => {
        const next = prev + 1;
        if (next >= 3) {
          finalizeExam('violation_limit', next);
        } else {
          setWarningModal({ visible: true, count: next });
        }
        return next;
      });
    };

    const handleVisibility = () => {
      if (document.hidden) {
        recordViolation();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [finalizeExam, strictSecurityMode]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => Boolean(answers[q.id]?.trim())).length;
  const unansweredCount = questions.length - answeredCount;
  const progressPct = Math.round((answeredCount / Math.max(1, questions.length)) * 100);

  const updateAnswer = useCallback((questionId: number, value: string) => {
    setAnswers((prev) => {
      if (!value) {
        const next = { ...prev };
        delete next[questionId];
        return next;
      }
      return { ...prev, [questionId]: value };
    });
  }, []);

  const toggleFlag = useCallback((questionId: number) => {
    setFlagged((prev) =>
      prev.includes(questionId) ? prev.filter((id) => id !== questionId) : [...prev, questionId]
    );
  }, []);

  // Auto-focus fill-in-the-blank input when switching questions
  useEffect(() => {
    if (currentQuestion?.type === 'isian' && !showConfirmModal && !warningModal.visible) {
      inputRef.current?.focus();
    }
  }, [currentIndex, currentQuestion?.type, showConfirmModal, warningModal.visible]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showConfirmModal || warningModal.visible) return;
      const target = e.target as HTMLElement | null;
      const isInputFocused = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (isInputFocused) {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (currentIndex < questions.length - 1) {
            setCurrentIndex((idx) => Math.min(questions.length - 1, idx + 1));
          } else {
            setShowConfirmModal(true);
          }
        }
        return;
      }

      const key = e.key.toUpperCase();
      if (currentQuestion?.type === 'pg' && (key === 'A' || key === 'B' || key === 'C' || key === 'D')) {
        updateAnswer(currentQuestion.id, key as OptionKey);
      } else if (e.key === 'ArrowRight') {
        setCurrentIndex((idx) => Math.min(questions.length - 1, idx + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((idx) => Math.max(0, idx - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, currentQuestion, questions.length, showConfirmModal, updateAnswer, warningModal.visible]);

  if (!currentQuestion) return null;

  const isLowTime = secondsLeft <= 300;
  const isCriticalTime = secondsLeft <= 120;
  const isFlagged = flagged.includes(currentQuestion.id);
  const currentAnswer = answers[currentQuestion.id] ?? '';

  const renderPromptWithBlank = (text: string) => {
    const parts = text.split('........');
    if (parts.length === 1) {
      return <span>{text}</span>;
    }
    return (
      <>
        {parts.map((part, idx) => (
          <span key={idx}>
            {part}
            {idx < parts.length - 1 && (
              <span className="inline-block min-w-[110px] mx-1 px-2.5 py-0.5 rounded-lg bg-blue-50 border border-dashed border-blue-400 text-blue-800 font-mono text-sm align-baseline text-center">
                {currentAnswer.trim() || '........'}
              </span>
            )}
          </span>
        ))}
      </>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Workspace Toolbar: Identity, Progress, Timer, Submit */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div>
            <p className="text-sm font-bold text-slate-900">{student.nama}</p>
            <p className="text-xs text-slate-500">
              No. Absen {student.noAbsen} · Kelas {student.kelas}
            </p>
          </div>
          <div className="hidden sm:block h-7 w-px bg-slate-200" />
          <div className="text-xs text-slate-600 tabular-nums">
            <span className="font-bold text-slate-900">{answeredCount}</span> dari{' '}
            <span className="font-bold text-slate-900">{questions.length}</span> terjawab ({progressPct}%)
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`px-3.5 py-2 rounded-xl border font-mono text-sm font-bold tabular-nums flex items-center gap-2 ${
              isCriticalTime
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : isLowTime
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>{formatTimeClock(secondsLeft)}</span>
            {isLowTime && <span className="font-sans text-xs font-semibold">Segera Selesaikan</span>}
          </div>

          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Kumpulkan</span>
          </button>
        </div>
      </div>

      {/* Two-Zone Sandbox Layout: Left Interactive Question Stage, Right Navigator Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main Stage (8 cols) */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Question Header Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
              <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                Soal {currentIndex + 1} / {questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.elemen}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.topic}</span>
              <span aria-hidden="true">·</span>
              <span>Level {currentQuestion.levelKognitif}</span>
            </div>

            <button
              type="button"
              onClick={() => toggleFlag(currentQuestion.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isFlagged
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{isFlagged ? 'Ditandai Ragu-Ragu' : 'Tandai Ragu-Ragu'}</span>
            </button>
          </div>

          {/* Visual Illustration if present */}
          {currentQuestion.imageSvg && (
            <figure className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div
                className="max-w-xl mx-auto"
                dangerouslySetInnerHTML={{ __html: currentQuestion.imageSvg }}
              />
            </figure>
          )}

          {/* Question Prompt */}
          <div className="p-5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
              <Music className="w-4 h-4 shrink-0" />
              <span>Melengkapi Lirik Lagu</span>
            </div>
            <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
              {renderPromptWithBlank(currentQuestion.text)}
            </p>
          </div>

          {/* Answer Input (Fill-in-the-blank or PG fallback) */}
          {currentQuestion.type === 'isian' || !currentQuestion.options ? (
            <div className="space-y-2.5">
              <label
                htmlFor={`answer-input-${currentQuestion.id}`}
                className="block text-sm font-bold text-slate-700"
              >
                Ketik Kata Pelengkap Lirik
              </label>
              <input
                ref={inputRef}
                id={`answer-input-${currentQuestion.id}`}
                type="text"
                value={currentAnswer}
                onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}
                placeholder="Ketik jawabanmu di sini..."
                autoComplete="off"
                spellCheck={false}
                className="w-full min-h-[54px] px-4 py-3 text-base sm:text-lg font-semibold rounded-xl border-2 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/20 transition-colors"
              />
              <p className="text-xs text-slate-500">
                Penulisan tidak membedakan huruf besar/kecil. Tekan{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[11px] text-slate-700">
                  Enter
                </kbd>{' '}
                untuk melanjutkan ke soal berikutnya.
              </p>
            </div>
          ) : (
            <div className="space-y-3" role="radiogroup" aria-label={`Pilihan jawaban soal ${currentIndex + 1}`}>
              {currentQuestion.options.map((opt) => {
                const isSelected = currentAnswer === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => updateAnswer(currentQuestion.id, opt.id)}
                    className={`w-full min-h-[52px] px-4 py-3.5 rounded-xl border text-left flex items-center gap-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 border-blue-700 ring-1 ring-blue-700 text-slate-900'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg font-mono text-sm font-bold flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-slate-50 border-slate-300 text-slate-700'
                      }`}
                    >
                      {opt.id}
                    </span>
                    <span className="text-sm sm:text-base font-medium flex-1">{opt.text}</span>
                    {isSelected && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Bottom Prev / Next Controls */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((idx) => Math.min(questions.length - 1, idx + 1))}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Selesai & Kumpulkan</span>
              </button>
            )}
          </div>
        </section>

        {/* Right Zone: Question Grid Navigator (4 cols) */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Navigasi Nomor Soal</h2>
            <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
              {answeredCount}/{questions.length}
            </span>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = Boolean(answers[q.id]?.trim());
              const isMarked = flagged.includes(q.id);

              let cellStyle = 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50';
              if (isMarked) {
                cellStyle = 'bg-amber-50 border-amber-400 text-amber-900';
              } else if (isAnswered) {
                cellStyle = 'bg-blue-700 border-blue-700 text-white';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Soal ${idx + 1}${isAnswered ? ', terjawab' : ''}${isMarked ? ', ragu-ragu' : ''}`}
                  className={`relative h-10 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer flex items-center justify-center ${cellStyle} ${
                    isCurrent ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                  }`}
                >
                  {idx + 1}
                  {isMarked && (
                    <span className="absolute top-0.5 right-1 text-[10px] leading-none font-sans">
                      ?
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded border border-blue-700 bg-blue-700 inline-block shrink-0" />
              <span>Terjawab ({answeredCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded border border-slate-300 bg-white inline-block shrink-0" />
              <span>Belum ({unansweredCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded border border-amber-400 bg-amber-50 text-amber-900 font-bold flex items-center justify-center text-[10px] shrink-0">
                ?
              </span>
              <span>Ragu-ragu ({flagged.length})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded border border-slate-300 bg-white ring-2 ring-slate-900 inline-block shrink-0" />
              <span>Posisi Aktif</span>
            </div>
          </div>

          {strictSecurityMode && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
              <span className="font-medium">Peringatan Pindah Tab</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  violationsCount > 0 ? 'text-rose-700' : 'text-slate-800'
                }`}
              >
                {violationsCount} / 3
              </span>
            </div>
          )}
        </aside>
      </div>

      {/* Confirm Submit Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">Konfirmasi Pengumpulan Jawaban</h3>
              <p className="text-sm text-slate-600">
                Periksa kembali ringkasan jawabanmu sebelum mengakhiri ujian.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <p className="text-lg font-extrabold text-blue-800 tabular-nums">{answeredCount}</p>
                <p className="text-xs font-medium text-blue-700">Terjawab</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-lg font-extrabold text-amber-800 tabular-nums">{flagged.length}</p>
                <p className="text-xs font-medium text-amber-700">Ragu-ragu</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-lg font-extrabold text-slate-800 tabular-nums">{unansweredCount}</p>
                <p className="text-xs font-medium text-slate-600">Kosong</p>
              </div>
            </div>

            {unansweredCount > 0 && (
              <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Masih ada {unansweredCount} soal yang belum diisi.</span>
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Periksa Lagi
              </button>
              <button
                type="button"
                onClick={() => finalizeExam('manual')}
                className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer"
              >
                Ya, Kumpulkan Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Strict Mode Warning Modal */}
      {warningModal.visible && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-rose-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-rose-700">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold">Peringatan Pelanggaran ({warningModal.count}/3)</h3>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              Sistem mendeteksi kamu berpindah tab atau meninggalkan jendela ujian. Jika mencapai{' '}
              <strong>3 kali peringatan</strong>, ujian akan dikumpulkan secara otomatis.
            </p>
            <button
              type="button"
              onClick={() => setWarningModal({ visible: false, count: warningModal.count })}
              className="w-full py-2.5 px-4 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              Saya Mengerti, Lanjutkan Ujian
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
