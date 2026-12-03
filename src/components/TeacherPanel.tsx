import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Eye,
  FileDown,
  FileSpreadsheet,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { GAS_SCRIPT_TEMPLATE, SCHOOL_CONFIG } from '../data/schoolConfig';
import type { ExamResult, Question } from '../types/exam';
import { formatDurationLabel, formatIndonesianDate, isAnswerCorrect } from '../utils/examAnalysis';
import {
  downloadQuestionPaperPdf,
  downloadResultsExcel,
  downloadStudentResultPdf,
} from '../utils/exportTools';
import { BlueprintTab } from './teacher/BlueprintTab';
import { ItemAnalysisTab } from './teacher/ItemAnalysisTab';
import { QuestionBankTab } from './teacher/QuestionBankTab';

interface TeacherPanelProps {
  questions: Question[];
  results: ExamResult[];
  allowReview: boolean;
  strictSecurityMode: boolean;
  gasUrl: string;
  isSyncing: boolean;
  syncMessage: string;
  onSyncFromSheet: () => void;
  onDeleteResult: (id: string) => void;
  onDeleteAllResults: () => void;
  onUpdateQuestion: (updated: Question) => void;
  onResetDefaultQuestions: () => void;
  onToggleAllowReview: (val: boolean) => void;
  onToggleStrictSecurityMode: (val: boolean) => void;
  onUpdateGasUrl: (url: string) => void;
}

type TeacherTab = 'rekap' | 'analisis' | 'kisi-kisi' | 'soal';

const PAGE_SIZE = 15;

export function TeacherPanel({
  questions,
  results,
  allowReview,
  strictSecurityMode,
  gasUrl,
  isSyncing,
  syncMessage,
  onSyncFromSheet,
  onDeleteResult,
  onDeleteAllResults,
  onUpdateQuestion,
  onResetDefaultQuestions,
  onToggleAllowReview,
  onToggleStrictSecurityMode,
  onUpdateGasUrl,
}: TeacherPanelProps) {
  const [activeTab, setActiveTab] = useState<TeacherTab>('rekap');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'Semua' | 'Lulus' | 'Belum Lulus'>('Semua');
  const [page, setPage] = useState(1);

  const [detailResult, setDetailResult] = useState<ExamResult | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExamResult | null>(null);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [showGasGuide, setShowGasGuide] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const filteredResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    return results.filter((r) => {
      const passed = r.nilai >= SCHOOL_CONFIG.KKTP;
      if (filterStatus === 'Lulus' && !passed) return false;
      if (filterStatus === 'Belum Lulus' && passed) return false;
      if (!q) return true;
      return r.nama.toLowerCase().includes(q) || r.noAbsen.toLowerCase().includes(q);
    });
  }, [results, search, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedResults = filteredResults.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const stats = useMemo(() => {
    if (results.length === 0) {
      return { total: 0, average: 0, passedCount: 0, passRate: 0, violationsCount: 0 };
    }
    const total = results.length;
    const sum = results.reduce((acc, r) => acc + r.nilai, 0);
    const passedCount = results.filter((r) => r.nilai >= SCHOOL_CONFIG.KKTP).length;
    const violationsCount = results.filter((r) => r.violationsCount > 0).length;
    return {
      total,
      average: Math.round(sum / total),
      passedCount,
      passRate: Math.round((passedCount / total) * 100),
      violationsCount,
    };
  }, [results]);

  const handleDownloadQuestionPdf = async (withKeys: boolean) => {
    setIsExportingPdf(true);
    try {
      await downloadQuestionPaperPdf(questions, withKeys);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GAS_SCRIPT_TEMPLATE);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header & Primary Export Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {SCHOOL_CONFIG.SEKOLAH} · Guru Kelas {SCHOOL_CONFIG.KELAS}: {SCHOOL_CONFIG.GURU}
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Panel Guru & Analisis Sumatif
          </h1>
          {syncMessage && <p className="text-xs font-medium text-blue-700 mt-1">{syncMessage}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSyncFromSheet}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Spreadsheet'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGasGuide(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Panduan GAS</span>
          </button>

          <button
            type="button"
            onClick={() => downloadResultsExcel(results, questions)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel</span>
          </button>

          <button
            type="button"
            disabled={isExportingPdf}
            onClick={() => handleDownloadQuestionPdf(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Naskah & Kunci PDF</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Total Peserta Masuk</p>
          <p className="text-2xl font-black text-slate-900 tabular-nums mt-1">{stats.total} Siswa</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Rata-rata Nilai</p>
          <p className="text-2xl font-black text-blue-700 tabular-nums mt-1">{stats.average}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Ketuntasan (KKTP ≥ {SCHOOL_CONFIG.KKTP})</p>
          <p className="text-2xl font-black text-emerald-700 tabular-nums mt-1">
            {stats.passRate}% <span className="text-xs font-medium text-slate-500">({stats.passedCount})</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Catatan Peringatan Tab</p>
          <p className="text-2xl font-black text-amber-700 tabular-nums mt-1">
            {stats.violationsCount} Siswa
          </p>
        </div>
      </div>

      {/* Main Tabbed Workspace */}
      <div>
        <div className="flex flex-wrap items-center gap-1 bg-slate-200/70 p-1 rounded-t-2xl border border-b-0 border-slate-200 w-fit">
          {(
            [
              { id: 'rekap', label: 'Rekap Nilai' },
              { id: 'analisis', label: 'Analisis Butir Soal' },
              { id: 'kisi-kisi', label: 'Kisi-Kisi Soal' },
              { id: 'soal', label: 'Bank Soal & Pengaturan' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-b-2xl rounded-tr-2xl p-6 space-y-5">
          {activeTab === 'rekap' && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Cari nama atau no absen..."
                      className="pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(['Semua', 'Lulus', 'Belum Lulus'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setFilterStatus(st);
                          setPage(1);
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                          filterStatus === st
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {results.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowDeleteAllModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-xl cursor-pointer self-start"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Semua Data</span>
                  </button>
                )}
              </div>

              {pagedResults.length === 0 ? (
                <div className="p-10 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-500 text-sm">
                  Belum ada rekaman hasil tes siswa. Data akan tampil otomatis setelah siswa
                  menyelesaikan tes atau setelah sinkronisasi Google Spreadsheet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                        <th className="py-3 px-3 text-center font-bold">No</th>
                        <th className="py-3 px-3 font-bold">Nama Siswa</th>
                        <th className="py-3 px-3 font-bold">Mapel</th>
                        <th className="py-3 px-3 font-bold">Kelas</th>
                        <th className="py-3 px-3 text-center font-bold">Absen</th>
                        <th className="py-3 px-3 text-center font-bold">Benar</th>
                        <th className="py-3 px-3 text-center font-bold">Salah</th>
                        <th className="py-3 px-3 text-center font-bold">Nilai</th>
                        <th className="py-3 px-3 text-center font-bold">Status</th>
                        <th className="py-3 px-3 text-center font-bold">Ketertiban</th>
                        <th className="py-3 px-3 text-center font-bold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pagedResults.map((item, idx) => {
                        const isPassed = item.nilai >= SCHOOL_CONFIG.KKTP;
                        const rowNo = (currentPage - 1) * PAGE_SIZE + idx + 1;
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/80">
                            <td className="py-3 px-3 text-center font-mono text-slate-500 tabular-nums">
                              {rowNo}
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-900">{item.nama}</td>
                            <td className="py-3 px-3 font-semibold text-blue-700">
                              {item.mataPelajaran}
                            </td>
                            <td className="py-3 px-3 text-slate-700 font-medium">{item.kelas}</td>
                            <td className="py-3 px-3 text-center font-mono font-semibold text-slate-700 tabular-nums">
                              {item.noAbsen}
                            </td>
                            <td className="py-3 px-3 text-center font-bold text-emerald-700 tabular-nums">
                              {item.benar}
                            </td>
                            <td className="py-3 px-3 text-center font-bold text-rose-700 tabular-nums">
                              {item.salah}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span
                                className={`font-black text-sm tabular-nums ${
                                  isPassed ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {item.nilai}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center font-bold">
                              <span className={isPassed ? 'text-emerald-700' : 'text-amber-700'}>
                                {item.status}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              {item.submissionReason === 'violation_limit' ? (
                                <span className="inline-flex items-center gap-1 text-rose-700 font-bold">
                                  <ShieldAlert className="w-3.5 h-3.5" />
                                  <span>3x Auto-Submit</span>
                                </span>
                              ) : item.submissionReason === 'time_up' ? (
                                <span className="inline-flex items-center gap-1 text-amber-700 font-bold whitespace-nowrap">
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>Waktu Habis</span>
                                </span>
                              ) : item.violationsCount > 0 ? (
                                <span className="inline-flex items-center gap-1 text-amber-700 font-bold tabular-nums">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  <span>{item.violationsCount}x Peringatan</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Tertib</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setDetailResult(item)}
                                  className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer"
                                  title="Lihat Detail Hasil"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadStudentResultPdf(item, questions)}
                                  className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-lg cursor-pointer"
                                  title="Unduh PDF Lembar Hasil"
                                >
                                  <FileDown className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  title="Hapus Data Siswa"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                  <span className="tabular-nums">
                    Menampilkan {(currentPage - 1) * PAGE_SIZE + 1} –{' '}
                    {Math.min(currentPage * PAGE_SIZE, filteredResults.length)} dari{' '}
                    {filteredResults.length} data
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-1.5 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-2 font-bold text-slate-800 tabular-nums">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-1.5 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'analisis' && (
            <ItemAnalysisTab results={results} questions={questions} />
          )}

          {activeTab === 'kisi-kisi' && <BlueprintTab questions={questions} />}

          {activeTab === 'soal' && (
            <QuestionBankTab
              questions={questions}
              allowReview={allowReview}
              strictSecurityMode={strictSecurityMode}
              gasUrl={gasUrl}
              onUpdateQuestion={onUpdateQuestion}
              onResetDefaultQuestions={onResetDefaultQuestions}
              onToggleAllowReview={onToggleAllowReview}
              onToggleStrictSecurityMode={onToggleStrictSecurityMode}
              onUpdateGasUrl={onUpdateGasUrl}
            />
          )}
        </div>
      </div>

      {/* Student Detail Modal */}
      {detailResult && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[88vh] overflow-y-auto shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Detail Jawaban: {detailResult.nama} (Absen {detailResult.noAbsen})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Nilai: {detailResult.nilai} · Benar {detailResult.benar}/{detailResult.totalSoal} ·{' '}
                  {formatDurationLabel(detailResult.durationUsedSeconds)} ·{' '}
                  {formatIndonesianDate(detailResult.timestamp)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailResult(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              {questions.map((q, idx) => {
                const picked = detailResult.answers?.[q.id]?.trim() || '-';
                const isCorrect = isAnswerCorrect(detailResult.answers?.[q.id], q);
                return (
                  <div
                    key={q.id}
                    className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                      isCorrect
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <span className="font-mono font-bold shrink-0">#{idx + 1}</span>
                    <span className="font-mono truncate text-right" title={`${picked} / ${q.correctAnswer}`}>
                      {picked} / {q.correctAnswer}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => downloadStudentResultPdf(detailResult, questions)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Unduh PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailResult(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Single Confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Hapus Data Siswa?</h3>
            <p className="text-xs text-slate-600">
              Data hasil ujian atas nama <strong>{deleteTarget.nama}</strong> akan dihapus dari
              rekap lokal.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteResult(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Confirm */}
      {showDeleteAllModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Hapus Seluruh {results.length} Data Siswa?
            </h3>
            <p className="text-xs text-slate-600">
              Semua data rekap lokal akan dibersihkan. Pastikan Anda sudah mengekspor ke Excel jika
              diperlukan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteAllModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAllResults();
                  setShowDeleteAllModal(false);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
              >
                Hapus Semua
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAS Setup Guide Modal */}
      {showGasGuide && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[88vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Panduan Google Apps Script (Spreadsheet)
              </h3>
              <button
                type="button"
                onClick={() => setShowGasGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-4">
              <li>Buka Google Spreadsheet baru, lalu pilih menu Ekstensi &gt; Apps Script.</li>
              <li>Tempel kode di bawah ini, simpan, lalu klik Deploy &gt; New Deployment &gt; Web App.</li>
              <li>Set akses ke &ldquo;Anyone&rdquo;, salin URL Web App, dan tempel pada tab Pengaturan.</li>
            </ol>
            <pre className="p-3.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed">
              {GAS_SCRIPT_TEMPLATE}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedScript ? 'Tersalin!' : 'Salin Kode GAS'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGasGuide(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
