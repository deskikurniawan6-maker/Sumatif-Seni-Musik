import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  CurriculumElement,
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

interface SongPage {
  id: CurriculumElement;
  title: string;
  subtitle: string;
  questions: Array<{ question: Question; number: number }>;
}

function formatLyricDisplay(text: string): string {
  const match = text.match(/berikut:\s*(.+)$/i);
  return match ? match[1].trim() : text;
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
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [activeQuestionId, setActiveQuestionId] = useState<number | null>(
    questions[0]?.id ?? null
  );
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
  const inputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const rowRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;
  const violationsRef = useRef(violationsCount);
  violationsRef.current = violationsCount;

  const pages: SongPage[] = useMemo(() => {
    const indonesiaRaya = questions
      .map((q, idx) => ({ question: q, number: idx + 1 }))
      .filter((item) => item.question.elemen === 'Indonesia Raya');
    const hymneGuru = questions
      .map((q, idx) => ({ question: q, number: idx + 1 }))
      .filter((item) => item.question.elemen === 'Hymne Guru');

    const result: SongPage[] = [];
    if (indonesiaRaya.length > 0) {
      result.push({
        id: 'Indonesia Raya',
        title: 'Lagu Indonesia Raya (3 Stanza)',
        subtitle: 'Ciptaan W.R. Supratman · Lengkapilah seluruh lirik Stanza 1, 2, dan 3 pada halaman ini.',
        questions: indonesiaRaya,
      });
    }
    if (hymneGuru.length > 0) {
      result.push({
        id: 'Hymne Guru',
        title: 'Lagu Hymne Guru',
        subtitle: 'Ciptaan Sartono · Lengkapilah seluruh lirik Bait 1 dan Bait 2 pada halaman ini.',
        questions: hymneGuru,
      });
    }
    return result;
  }, [questions]);

  const currentPage = pages[currentPageIndex] ?? pages[0];

  const groupedTopics = useMemo(() => {
    if (!currentPage) return [];
    const groups: Array<{ topic: string; items: Array<{ question: Question; number: number }> }> = [];
    for (const item of currentPage.questions) {
      const existing = groups.find((g) => g.topic === item.question.topic);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.push({ topic: item.question.topic, items: [item] });
      }
    }
    return groups;
  }, [currentPage]);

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

  const jumpToQuestion = useCallback(
    (questionId: number) => {
      const targetPageIdx = pages.findIndex((p) =>
        p.questions.some((item) => item.question.id === questionId)
      );
      if (targetPageIdx !== -1 && targetPageIdx !== currentPageIndex) {
        setCurrentPageIndex(targetPageIdx);
      }
      setActiveQuestionId(questionId);
      window.setTimeout(() => {
        rowRefs.current[questionId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        inputRefs.current[questionId]?.focus();
      }, 60);
    },
    [currentPageIndex, pages]
  );

  const switchPage = useCallback(
    (nextPageIdx: number) => {
      if (nextPageIdx < 0 || nextPageIdx >= pages.length) return;
      setCurrentPageIndex(nextPageIdx);
      const firstId = pages[nextPageIdx]?.questions[0]?.question.id ?? null;
      setActiveQuestionId(firstId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (firstId !== null) {
        window.setTimeout(() => {
          inputRefs.current[firstId]?.focus();
        }, 120);
      }
    },
    [pages]
  );

  const handleInputEnter = useCallback(
    (currentQuestionId: number) => {
      if (!currentPage) return;
      const idxInPage = currentPage.questions.findIndex(
        (item) => item.question.id === currentQuestionId
      );
      if (idxInPage !== -1 && idxInPage < currentPage.questions.length - 1) {
        const nextId = currentPage.questions[idxInPage + 1].question.id;
        setActiveQuestionId(nextId);
        inputRefs.current[nextId]?.focus();
        rowRefs.current[nextId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (currentPageIndex < pages.length - 1) {
        switchPage(currentPageIndex + 1);
      } else {
        setShowConfirmModal(true);
      }
    },
    [currentPage, currentPageIndex, pages.length, switchPage]
  );

  if (!currentPage) return null;

  const isLowTime = secondsLeft <= 300;
  const isCriticalTime = secondsLeft <= 120;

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

      {/* Song Page Switcher (Halaman 1: Indonesia Raya | Halaman 2: Hymne Guru) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {pages.map((page, pIdx) => {
          const isCurrent = pIdx === currentPageIndex;
          const pageAnswered = page.questions.filter((item) =>
            Boolean(answers[item.question.id]?.trim())
          ).length;
          return (
            <button
              key={page.id}
              type="button"
              onClick={() => switchPage(pIdx)}
              className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                isCurrent
                  ? 'bg-blue-700 border-blue-700 text-white shadow-xs'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-xs font-bold uppercase tracking-wide ${
                    isCurrent ? 'text-blue-100' : 'text-blue-700'
                  }`}
                >
                  Halaman {pIdx + 1}
                </p>
                <p className="text-sm sm:text-base font-extrabold truncate mt-0.5">{page.title}</p>
              </div>
              <span
                className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold tabular-nums shrink-0 ${
                  isCurrent
                    ? 'bg-blue-800 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {pageAnswered}/{page.questions.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Two-Zone Layout: Left Full-Song Sheet, Right Navigator Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main Stage (8 cols): All questions of the selected song on 1 page */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-slate-100 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
              <Music className="w-4 h-4 shrink-0" />
              <span>
                Halaman {currentPageIndex + 1} dari {pages.length} · {currentPage.questions.length} Soal Melengkapi Lirik
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{currentPage.title}</h1>
            <p className="text-xs sm:text-sm text-slate-500">{currentPage.subtitle}</p>
          </div>

          <div className="space-y-8">
            {groupedTopics.map((group) => (
              <div key={group.topic} className="space-y-3">
                <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200/80">
                  <h2 className="text-xs sm:text-sm font-extrabold text-slate-800">{group.topic}</h2>
                  <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
                    {group.items.filter((i) => Boolean(answers[i.question.id]?.trim())).length}/
                    {group.items.length} terisi
                  </span>
                </div>

                <div className="space-y-3">
                  {group.items.map(({ question: q, number }) => {
                    const currentAnswer = answers[q.id] ?? '';
                    const isAnswered = Boolean(currentAnswer.trim());
                    const isFlagged = flagged.includes(q.id);
                    const isActive = activeQuestionId === q.id;
                    const displayLine = formatLyricDisplay(q.text);
                    const parts = displayLine.split('........');

                    return (
                      <div
                        key={q.id}
                        ref={(el) => {
                          rowRefs.current[q.id] = el;
                        }}
                        onClick={() => setActiveQuestionId(q.id)}
                        className={`p-4 rounded-xl border transition-colors ${
                          isActive
                            ? 'bg-blue-50/40 border-blue-400 ring-1 ring-blue-200'
                            : isAnswered
                              ? 'bg-white border-emerald-200'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-3 sm:gap-4">
                          <span
                            className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 border tabular-nums ${
                              isFlagged
                                ? 'bg-amber-50 border-amber-400 text-amber-900'
                                : isAnswered
                                  ? 'bg-blue-700 border-blue-700 text-white'
                                  : 'bg-slate-100 border-slate-300 text-slate-700'
                            }`}
                          >
                            {number}
                          </span>

                          <div className="flex-1 min-w-0 space-y-2.5">
                            {q.type === 'isian' || !q.options ? (
                              parts.length > 1 ? (
                                <div className="text-sm sm:text-base font-semibold text-slate-900 leading-loose">
                                  {parts.map((part, idx) => (
                                    <span key={idx}>
                                      {part}
                                      {idx < parts.length - 1 && (
                                        <input
                                          ref={(el) => {
                                            inputRefs.current[q.id] = el;
                                          }}
                                          type="text"
                                          aria-label={`Jawaban soal nomor ${number}`}
                                          value={currentAnswer}
                                          onFocus={() => setActiveQuestionId(q.id)}
                                          onChange={(e) => updateAnswer(q.id, e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              e.preventDefault();
                                              handleInputEnter(q.id);
                                            }
                                          }}
                                          placeholder="ketik kata..."
                                          autoComplete="off"
                                          spellCheck={false}
                                          className="inline-block w-40 sm:w-48 mx-1.5 px-3 py-1 text-sm sm:text-base font-bold rounded-lg border-2 border-blue-300 bg-white text-blue-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/20 align-baseline"
                                        />
                                      )}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                                    {displayLine}
                                  </p>
                                  <input
                                    ref={(el) => {
                                      inputRefs.current[q.id] = el;
                                    }}
                                    type="text"
                                    aria-label={`Jawaban soal nomor ${number}`}
                                    value={currentAnswer}
                                    onFocus={() => setActiveQuestionId(q.id)}
                                    onChange={(e) => updateAnswer(q.id, e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleInputEnter(q.id);
                                      }
                                    }}
                                    placeholder="Ketik kata pelengkap lirik..."
                                    autoComplete="off"
                                    spellCheck={false}
                                    className="w-full sm:max-w-xs px-3.5 py-2 text-sm font-bold rounded-lg border-2 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-blue-700"
                                  />
                                </div>
                              )
                            ) : (
                              <div className="space-y-2">
                                <p className="text-sm sm:text-base font-semibold text-slate-900">
                                  {displayLine}
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {q.options.map((opt) => {
                                    const isSelected = currentAnswer === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => updateAnswer(q.id, opt.id as OptionKey)}
                                        className={`px-3 py-2 rounded-lg border text-left text-xs sm:text-sm flex items-center gap-2 cursor-pointer ${
                                          isSelected
                                            ? 'bg-blue-50 border-blue-700 text-slate-900 font-semibold'
                                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                        }`}
                                      >
                                        <span className="font-mono font-bold">{opt.id}.</span>
                                        <span className="flex-1">{opt.text}</span>
                                        {isSelected && <Check className="w-3.5 h-3.5 text-blue-700" />}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFlag(q.id);
                            }}
                            title={isFlagged ? 'Hapus tanda ragu-ragu' : 'Tandai ragu-ragu'}
                            aria-label={`Tandai ragu-ragu soal ${number}`}
                            className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                              isFlagged
                                ? 'bg-amber-50 border-amber-300 text-amber-800'
                                : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Page Controls */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => switchPage(currentPageIndex - 1)}
              disabled={currentPageIndex === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Halaman 1: Indonesia Raya</span>
            </button>

            {currentPageIndex < pages.length - 1 ? (
              <button
                type="button"
                onClick={() => switchPage(currentPageIndex + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <span>Lanjut Halaman 2: Hymne Guru</span>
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

        {/* Right Zone: Question Grid Navigator grouped by Song Page (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Navigasi Nomor Soal</h2>
            <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
              {answeredCount}/{questions.length}
            </span>
          </div>

          <div className="space-y-4">
            {pages.map((page, pIdx) => (
              <div key={page.id} className="space-y-2">
                <button
                  type="button"
                  onClick={() => switchPage(pIdx)}
                  className={`text-xs font-bold flex items-center justify-between w-full text-left cursor-pointer ${
                    pIdx === currentPageIndex ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>
                    Hal. {pIdx + 1} · {page.id}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {page.questions.filter((i) => Boolean(answers[i.question.id]?.trim())).length}/
                    {page.questions.length}
                  </span>
                </button>
                <div className="grid grid-cols-5 sm:grid-cols-10 lg:grid-cols-5 gap-2">
                  {page.questions.map(({ question: q, number }) => {
                    const isActive = q.id === activeQuestionId && pIdx === currentPageIndex;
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
                        onClick={() => jumpToQuestion(q.id)}
                        aria-label={`Soal ${number}${isAnswered ? ', terjawab' : ''}${isMarked ? ', ragu-ragu' : ''}`}
                        className={`relative h-9 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer flex items-center justify-center ${cellStyle} ${
                          isActive ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                        }`}
                      >
                        {number}
                        {isMarked && (
                          <span className="absolute top-0.5 right-1 text-[10px] leading-none font-sans">
                            ?
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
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
