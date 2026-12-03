import { useCallback, useEffect, useState } from 'react';
import { ExamWorkspace } from './components/ExamWorkspace';
import { HomeView } from './components/HomeView';
import { ResultView } from './components/ResultView';
import { TeacherAuthModal } from './components/TeacherAuthModal';
import { TeacherPanel } from './components/TeacherPanel';
import { TopHeader } from './components/TopHeader';
import { DEFAULT_QUESTIONS } from './data/questions';
import { SCHOOL_CONFIG, STORAGE_KEYS } from './data/schoolConfig';
import type {
  AppStage,
  ExamResult,
  Question,
  StudentIdentity,
} from './types/exam';
import { downloadBlueprintPdf, downloadQuestionPaperPdf } from './utils/exportTools';
import {
  deleteResultFromGoogleSheet,
  fetchResultsFromGoogleSheet,
  syncResultToGoogleSheet,
} from './utils/sheetSync';

interface SavedActiveExam {
  student: StudentIdentity;
  answers: Record<number, string>;
  flagged: number[];
  secondsLeft: number;
  violationsCount: number;
}

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [stage, setStage] = useState<AppStage>('home');
  const [previousStage, setPreviousStage] = useState<AppStage>('home');
  const [student, setStudent] = useState<StudentIdentity | null>(null);
  const [latestResult, setLatestResult] = useState<ExamResult | null>(null);

  const [questions, setQuestions] = useState<Question[]>(() => {
    const stored = readStorageJson<Question[] | null>(STORAGE_KEYS.QUESTIONS, null);
    if (Array.isArray(stored) && stored.length === DEFAULT_QUESTIONS.length) {
      return stored;
    }
    return DEFAULT_QUESTIONS;
  });

  const [results, setResults] = useState<ExamResult[]>(() => {
    const stored = readStorageJson<ExamResult[]>(STORAGE_KEYS.RESULTS, []);
    return Array.isArray(stored) ? stored : [];
  });

  const [allowReview, setAllowReview] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.ALLOW_REVIEW) === 'true';
    } catch {
      return false;
    }
  });

  const [strictSecurityMode, setStrictSecurityMode] = useState<boolean>(() => {
    try {
      const val = localStorage.getItem(STORAGE_KEYS.STRICT_MODE);
      return val !== null ? val === 'true' : true;
    } catch {
      return true;
    }
  });

  const [gasUrl, setGasUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.GAS_URL) ?? SCHOOL_CONFIG.DEFAULT_GAS_URL;
    } catch {
      return SCHOOL_CONFIG.DEFAULT_GAS_URL;
    }
  });

  const [savedExam, setSavedExam] = useState<SavedActiveExam | null>(() =>
    readStorageJson<SavedActiveExam | null>(STORAGE_KEYS.ACTIVE_EXAM, null)
  );

  const [isTeacherAuthenticated, setIsTeacherAuthenticated] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RESULTS, JSON.stringify(results));
    } catch {
      // ignore storage errors
    }
  }, [results]);

  const handleStartExam = useCallback((identity: StudentIdentity) => {
    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_EXAM);
    } catch {
      // ignore storage errors
    }
    setSavedExam(null);
    setStudent(identity);
    setStage('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleResumeExam = useCallback(() => {
    const active = readStorageJson<SavedActiveExam | null>(STORAGE_KEYS.ACTIVE_EXAM, null);
    if (!active) return;
    setSavedExam(active);
    setStudent(active.student);
    setStage('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleFinishExam = useCallback(
    async (result: ExamResult) => {
      setLatestResult(result);
      setSavedExam(null);
      setResults((prev) => [result, ...prev]);
      setStage('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (gasUrl.trim()) {
        const synced = await syncResultToGoogleSheet(gasUrl, result);
        if (synced.ok) {
          setResults((prev) =>
            prev.map((item) => (item.id === result.id ? { ...item, syncedToSheet: true } : item))
          );
        }
      }
    },
    [gasUrl]
  );

  const handleSyncFromSheet = useCallback(async () => {
    setIsSyncing(true);
    setSyncMessage('');
    const response = await fetchResultsFromGoogleSheet(gasUrl);
    setIsSyncing(false);

    if (!response.ok) {
      setSyncMessage(response.error || 'Gagal menyinkronkan data.');
      return;
    }

    setResults((prev) => {
      const mergedMap = new Map<string, ExamResult>();
      for (const item of response.data) {
        mergedMap.set(item.id, { ...item, syncedToSheet: true });
      }
      for (const localItem of prev) {
        if (!mergedMap.has(localItem.id)) {
          mergedMap.set(localItem.id, localItem);
        }
      }
      return Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
    });
    setSyncMessage(`Sinkronisasi selesai (${response.data.length} data dari Spreadsheet).`);
  }, [gasUrl]);

  const handleDeleteResult = useCallback(
    async (id: string) => {
      setResults((prev) => prev.filter((item) => item.id !== id));
      if (gasUrl.trim()) {
        await deleteResultFromGoogleSheet(gasUrl, id);
      }
    },
    [gasUrl]
  );

  const handleDeleteAllResults = useCallback(() => {
    setResults([]);
  }, []);

  const handleUpdateQuestion = useCallback((updated: Question) => {
    setQuestions((prev) => {
      const next = prev.map((q) => (q.id === updated.id ? updated : q));
      try {
        localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleResetDefaultQuestions = useCallback(() => {
    setQuestions(DEFAULT_QUESTIONS);
    try {
      localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(DEFAULT_QUESTIONS));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleAllowReview = useCallback((val: boolean) => {
    setAllowReview(val);
    try {
      localStorage.setItem(STORAGE_KEYS.ALLOW_REVIEW, String(val));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleStrictSecurityMode = useCallback((val: boolean) => {
    setStrictSecurityMode(val);
    try {
      localStorage.setItem(STORAGE_KEYS.STRICT_MODE, String(val));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleUpdateGasUrl = useCallback((url: string) => {
    setGasUrl(url);
    try {
      localStorage.setItem(STORAGE_KEYS.GAS_URL, url);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleOpenTeacherPanel = useCallback(() => {
    if (isTeacherAuthenticated) {
      setPreviousStage(stage);
      setStage('teacher');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setShowAuthModal(true);
    }
  }, [isTeacherAuthenticated, stage]);

  const handleBackFromTeacher = useCallback(() => {
    setStage(previousStage === 'teacher' ? 'home' : previousStage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [previousStage]);

  const handleScrollSection = useCallback(
    (sectionId: string) => {
      if (stage !== 'home') {
        setStage('home');
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [stage]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopHeader
        currentStage={stage}
        onGoHome={() => {
          setStage('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onScrollSection={handleScrollSection}
        onDownloadPaperPdf={() => {
          void downloadQuestionPaperPdf(questions, false);
        }}
        onOpenTeacherPanel={handleOpenTeacherPanel}
        onBackFromTeacher={handleBackFromTeacher}
      />

      <main className="flex-1">
        {stage === 'home' && (
          <HomeView
            questions={questions}
            initialIdentity={student}
            strictSecurityMode={strictSecurityMode}
            hasSavedSession={Boolean(savedExam)}
            onStartExam={handleStartExam}
            onResumeExam={handleResumeExam}
            onDownloadQuestionPaper={() => {
              void downloadQuestionPaperPdf(questions, false);
            }}
            onDownloadBlueprint={() => downloadBlueprintPdf(questions)}
          />
        )}

        {stage === 'exam' && student && (
          <ExamWorkspace
            student={student}
            questions={questions}
            strictSecurityMode={strictSecurityMode}
            initialAnswers={savedExam?.answers}
            initialFlagged={savedExam?.flagged}
            initialSecondsLeft={savedExam?.secondsLeft}
            initialViolations={savedExam?.violationsCount}
            onFinishExam={handleFinishExam}
          />
        )}

        {stage === 'result' && latestResult && (
          <ResultView
            result={latestResult}
            questions={questions}
            allowReview={allowReview}
            onRestart={() => {
              setLatestResult(null);
              setStudent(null);
              setStage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {stage === 'teacher' && (
          <TeacherPanel
            questions={questions}
            results={results}
            allowReview={allowReview}
            strictSecurityMode={strictSecurityMode}
            gasUrl={gasUrl}
            isSyncing={isSyncing}
            syncMessage={syncMessage}
            onSyncFromSheet={() => {
              void handleSyncFromSheet();
            }}
            onDeleteResult={(id) => {
              void handleDeleteResult(id);
            }}
            onDeleteAllResults={handleDeleteAllResults}
            onUpdateQuestion={handleUpdateQuestion}
            onResetDefaultQuestions={handleResetDefaultQuestions}
            onToggleAllowReview={handleToggleAllowReview}
            onToggleStrictSecurityMode={handleToggleStrictSecurityMode}
            onUpdateGasUrl={handleUpdateGasUrl}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-semibold text-slate-700">
            {SCHOOL_CONFIG.SEKOLAH} · Guru Kelas {SCHOOL_CONFIG.KELAS}: {SCHOOL_CONFIG.GURU}
          </p>
          <p>
            Mata Pelajaran: {SCHOOL_CONFIG.MATA_PELAJARAN} ({SCHOOL_CONFIG.MATERI}) · Kelas{' '}
            {SCHOOL_CONFIG.KELAS} · KKTP: {SCHOOL_CONFIG.KKTP}
          </p>
        </div>
      </footer>

      <TeacherAuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => {
          setIsTeacherAuthenticated(true);
          setShowAuthModal(false);
          setPreviousStage(stage);
          setStage('teacher');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
