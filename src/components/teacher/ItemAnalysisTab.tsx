import { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, CheckCircle2, Search } from 'lucide-react';
import { SCHOOL_CONFIG } from '../../data/schoolConfig';
import type { ExamResult, Question } from '../../types/exam';
import { computeItemAnalysis, isAnswerCorrect } from '../../utils/examAnalysis';

interface ItemAnalysisTabProps {
  results: ExamResult[];
  questions: Question[];
}

export function ItemAnalysisTab({ results, questions }: ItemAnalysisTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Tuntas' | 'Remedial'>('Semua');

  const analysis = useMemo(() => computeItemAnalysis(results, questions), [results, questions]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return results.filter((r) => {
      const passed = r.nilai >= SCHOOL_CONFIG.KKTP;
      if (statusFilter === 'Tuntas' && !passed) return false;
      if (statusFilter === 'Remedial' && passed) return false;
      if (!q) return true;
      return r.nama.toLowerCase().includes(q) || r.noAbsen.toLowerCase().includes(q);
    });
  }, [results, searchQuery, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 block">Klasifikasi Butir Soal</span>
            <span className="text-xl font-black text-slate-900 block tabular-nums">
              {analysis.mudahCount} <span className="text-xs font-normal text-slate-500">M</span> /{' '}
              {analysis.sedangCount} <span className="text-xs font-normal text-slate-500">Sd</span> /{' '}
              {analysis.sukarCount} <span className="text-xs font-normal text-slate-500">Sk</span>
            </span>
            <span className="text-xs text-slate-500">Mudah · Sedang · Sukar</span>
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 block">Soal Tersukar</span>
            <span className="text-xl font-black text-slate-900 block tabular-nums">
              {analysis.hardest ? `Soal #${analysis.hardest.noSoal}` : '-'}
            </span>
            <span className="text-xs text-amber-800 font-medium truncate block">
              {analysis.hardest
                ? `${analysis.hardest.persentaseKetercapaian}% (${analysis.hardest.topic})`
                : 'Belum ada data'}
            </span>
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 block">Soal Termudah</span>
            <span className="text-xl font-black text-slate-900 block tabular-nums">
              {analysis.easiest ? `Soal #${analysis.easiest.noSoal}` : '-'}
            </span>
            <span className="text-xs text-blue-800 font-medium truncate block">
              {analysis.easiest
                ? `${analysis.easiest.persentaseKetercapaian}% (${analysis.easiest.topic})`
                : 'Belum ada data'}
            </span>
          </div>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="p-10 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-500 text-sm">
          Belum ada data hasil tes siswa untuk dianalisis. Data akan muncul otomatis setelah siswa
          menyelesaikan ujian atau disinkronkan dari Google Spreadsheet.
        </div>
      ) : (
        <>
          {/* Table 1: Empirical Item Stats */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                1. Statistik Empiris Per Butir Soal ({analysis.items.length} Soal)
              </h3>
              <span className="text-xs text-slate-500">
                Total Sampel:{' '}
                <strong className="text-slate-800 tabular-nums">{results.length} Siswa</strong>
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <th className="py-2.5 px-3 text-center font-bold">No</th>
                    <th className="py-2.5 px-3 font-bold">Topik / Elemen</th>
                    <th className="py-2.5 px-3 text-center font-bold">Kunci</th>
                    <th className="py-2.5 px-3 text-center font-bold">Benar</th>
                    <th className="py-2.5 px-3 text-center font-bold">Salah</th>
                    <th className="py-2.5 px-3 text-center font-bold">% Ketercapaian</th>
                    <th className="py-2.5 px-3 text-center font-bold">Kesukaran (P)</th>
                    <th className="py-2.5 px-3 text-center font-bold">Daya Pembeda (D)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.items.map((item, idx) => (
                    <tr key={item.questionId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 text-center font-bold text-slate-700 tabular-nums">
                        {item.noSoal}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-semibold text-slate-900 block">{item.topic}</span>
                        <span className="text-[11px] text-slate-500">
                          {item.elemen} · {item.levelKognitif}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-blue-700">
                        {questions[idx]?.correctAnswer ?? '-'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-emerald-700 tabular-nums">
                        {item.correctCount}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-rose-700 tabular-nums">
                        {item.wrongCount}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-slate-900 tabular-nums">
                        {item.persentaseKetercapaian}%
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums">
                        <span
                          className={`font-semibold ${
                            item.klasifikasiKesukaran === 'Mudah'
                              ? 'text-emerald-700'
                              : item.klasifikasiKesukaran === 'Sedang'
                                ? 'text-blue-700'
                                : 'text-rose-700'
                          }`}
                        >
                          {item.tingkatKesukaran} ({item.klasifikasiKesukaran})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums font-medium text-slate-700">
                        {item.dayaPembeda} · {item.klasifikasiDayaPembeda}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table 2: Student Response Matrix (1 / 0) */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">
                2. Matriks Respon Siswa (1 = Benar, 0 = Salah)
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama/absen..."
                    className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['Semua', 'Tuntas', 'Remedial'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        statusFilter === tab
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-2 px-2.5 text-left sticky left-0 bg-slate-900 z-10 min-w-[150px]">
                      Nama Siswa
                    </th>
                    {questions.map((q, idx) => (
                      <th key={q.id} className="py-2 px-1.5 text-center font-mono">
                        {idx + 1}
                      </th>
                    ))}
                    <th className="py-2 px-2.5 text-center">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => {
                    const passed = student.nilai >= SCHOOL_CONFIG.KKTP;
                    return (
                      <tr key={student.id} className="hover:bg-slate-50">
                        <td className="py-2 px-2.5 font-semibold text-slate-800 sticky left-0 bg-white border-r border-slate-100 truncate max-w-[160px]">
                          {student.noAbsen}. {student.nama}
                        </td>
                        {questions.map((q) => {
                          const isCorrect = isAnswerCorrect(student.answers?.[q.id], q);
                          return (
                            <td
                              key={q.id}
                              className={`py-2 px-1 text-center font-bold tabular-nums ${
                                isCorrect
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {isCorrect ? '1' : '0'}
                            </td>
                          );
                        })}
                        <td
                          className={`py-2 px-2.5 text-center font-black tabular-nums ${
                            passed ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {student.nilai}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
