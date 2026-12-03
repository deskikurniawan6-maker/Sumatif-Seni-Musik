import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  FileDown,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { SCHOOL_CONFIG } from '../data/schoolConfig';
import type { ExamResult, Question } from '../types/exam';
import { formatDurationLabel, formatIndonesianDate, isAnswerCorrect } from '../utils/examAnalysis';
import { downloadStudentResultPdf } from '../utils/exportTools';

interface ResultViewProps {
  result: ExamResult;
  questions: Question[];
  allowReview: boolean;
  onRestart: () => void;
}

export function ResultView({ result, questions, allowReview, onRestart }: ResultViewProps) {
  const [reviewFilter, setReviewFilter] = useState<'Semua' | 'Benar' | 'Salah'>('Semua');
  const isPassed = result.nilai >= SCHOOL_CONFIG.KKTP;

  const filteredQuestions = questions.filter((q) => {
    if (reviewFilter === 'Semua') return true;
    const isCorrect = isAnswerCorrect(result.answers?.[q.id], q);
    return reviewFilter === 'Benar' ? isCorrect : !isCorrect;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 lg:py-10 space-y-8">
      {/* Primary Result Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>{SCHOOL_CONFIG.SEKOLAH}</span>
              <span aria-hidden="true">·</span>
              <span>{result.mataPelajaran} Kelas {result.kelas}</span>
              <span aria-hidden="true">·</span>
              <span>{formatIndonesianDate(result.timestamp)}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Hasil Tes Sumatif: {result.nama}
            </h1>
            <p className="text-sm text-slate-600">
              Nomor Absen <span className="font-mono font-bold text-slate-900">{result.noAbsen}</span>{' '}
              · Waktu Pengerjaan {formatDurationLabel(result.durationUsedSeconds)}
            </p>
          </div>

          <div className="flex items-center gap-5 bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 shrink-0">
            <div>
              <p className="text-xs font-semibold text-slate-500">Nilai Akhir</p>
              <p
                className={`text-4xl font-black font-mono tabular-nums ${
                  isPassed ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {result.nilai}
              </p>
            </div>
            <div className="h-10 w-px bg-slate-200" />
            <div className="space-y-1">
              <div
                className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                  isPassed ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {isPassed ? (
                  <Award className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {isPassed
                    ? `Tuntas (KKTP ≥ ${SCHOOL_CONFIG.KKTP})`
                    : `Belum Tuntas (< ${SCHOOL_CONFIG.KKTP})`}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {result.submissionReason === 'violation_limit'
                  ? 'Dikumpulkan otomatis (3x peringatan)'
                  : result.submissionReason === 'time_up'
                    ? 'Dikumpulkan otomatis (waktu habis)'
                    : 'Diselesaikan mandiri'}
              </p>
            </div>
          </div>
        </div>

        {/* 4-Column Score Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-xs font-semibold text-emerald-800">Jawaban Benar</p>
            <p className="text-2xl font-extrabold text-emerald-900 tabular-nums mt-1">
              {result.benar}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200">
            <p className="text-xs font-semibold text-rose-800">Jawaban Salah</p>
            <p className="text-2xl font-extrabold text-rose-900 tabular-nums mt-1">
              {result.salah}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold text-slate-600">Tidak Dijawab</p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
              {result.kosong}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold text-slate-600">Catatan Ketertiban</p>
            <div className="flex items-center gap-1.5 mt-1.5 text-sm font-bold text-slate-900">
              {result.violationsCount > 0 ? (
                <>
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                  <span className="tabular-nums">{result.violationsCount}x Peringatan</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Tertib</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => downloadStudentResultPdf(result, questions)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4" />
              <span>Unduh Lembar Hasil PDF</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="w-4 h-4 shrink-0" />
            <span>Hasil tersimpan otomatis pada perangkat dan siap disinkronkan guru.</span>
          </div>
        </div>
      </section>

      {/* Review & Pembahasan Section (controlled by Teacher Panel) */}
      {allowReview ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Pembahasan & Kunci Jawaban</h2>
              <p className="text-sm text-slate-500">
                Pelajari kembali lirik lengkap untuk setiap butir soal.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(['Semua', 'Benar', 'Salah'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setReviewFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    reviewFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredQuestions.map((q) => {
              const idx = questions.findIndex((item) => item.id === q.id);
              const picked = result.answers?.[q.id];
              const isCorrect = isAnswerCorrect(picked, q);
              return (
                <article
                  key={q.id}
                  className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-500">
                      <span className="font-extrabold text-slate-900">Soal #{idx + 1}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{q.topic}</span>
                    </div>
                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        isCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Benar</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          <span>{picked?.trim() ? 'Salah' : 'Kosong'}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {q.imageSvg && (
                    <div
                      className="max-w-md bg-white border border-slate-200 rounded-lg p-3"
                      dangerouslySetInnerHTML={{ __html: q.imageSvg }}
                    />
                  )}

                  <p className="text-sm font-semibold text-slate-900">{q.text}</p>

                  {q.type === 'isian' || !q.options ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div
                        className={`px-3.5 py-2.5 rounded-lg border ${
                          isCorrect
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : 'bg-rose-50 border-rose-300 text-rose-900'
                        }`}
                      >
                        <span className="block text-[11px] font-semibold opacity-75">Jawaban Kamu</span>
                        <span className="font-bold text-sm">{picked?.trim() || 'Tidak dijawab'}</span>
                      </div>
                      <div className="px-3.5 py-2.5 rounded-lg border bg-emerald-50 border-emerald-300 text-emerald-900">
                        <span className="block text-[11px] font-semibold opacity-75">Kunci Jawaban</span>
                        <span className="font-bold text-sm">{q.correctAnswer}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {q.options.map((opt) => {
                        const isKey = opt.id === q.correctAnswer;
                        const isPicked = opt.id === picked;
                        return (
                          <div
                            key={opt.id}
                            className={`px-3 py-2 rounded-lg border flex items-center justify-between ${
                              isKey
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                : isPicked
                                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                                  : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            <span>
                              {opt.id}. {opt.text}
                            </span>
                            {isKey && <span className="text-[11px] font-bold">Kunci</span>}
                            {!isKey && isPicked && (
                              <span className="text-[11px] font-bold">Pilihanmu</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-3 leading-relaxed">
                    <strong className="text-slate-900">Pembahasan:</strong> {q.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-1.5">
          <h2 className="text-sm font-bold text-slate-900">Mode Pembahasan Soal Belum Dibuka</h2>
          <p className="text-xs text-slate-500">
            Kunci jawaban dan pembahasan dapat dibuka oleh guru melalui Panel Guru setelah seluruh
            peserta selesai mengerjakan asesmen.
          </p>
        </section>
      )}
    </div>
  );
}
