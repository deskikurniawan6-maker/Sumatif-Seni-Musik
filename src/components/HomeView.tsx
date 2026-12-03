import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileDown,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { QUESTION_BLUEPRINT } from '../data/questions';
import { SCHOOL_CONFIG } from '../data/schoolConfig';
import type { CurriculumElement, Question, StudentIdentity } from '../types/exam';

interface HomeViewProps {
  questions: Question[];
  initialIdentity: StudentIdentity | null;
  strictSecurityMode: boolean;
  hasSavedSession: boolean;
  onStartExam: (identity: StudentIdentity) => void;
  onResumeExam: () => void;
  onDownloadQuestionPaper: () => void;
  onDownloadBlueprint: () => void;
}

export function HomeView({
  questions,
  initialIdentity,
  strictSecurityMode,
  hasSavedSession,
  onStartExam,
  onResumeExam,
  onDownloadQuestionPaper,
  onDownloadBlueprint,
}: HomeViewProps) {
  const [nama, setNama] = useState(initialIdentity?.nama || '');
  const [noAbsen, setNoAbsen] = useState(initialIdentity?.noAbsen || '');
  const [kelas, setKelas] = useState(initialIdentity?.kelas || SCHOOL_CONFIG.KELAS);
  const [formError, setFormError] = useState('');
  const [elementFilter, setElementFilter] = useState<'Semua' | CurriculumElement>('Semua');

  const topicSummary = useMemo(() => {
    const map = new Map<
      string,
      { topic: string; elemen: CurriculumElement; count: number; levels: Set<string>; numbers: number[] }
    >();
    questions.forEach((q, idx) => {
      const existing = map.get(q.topic);
      if (existing) {
        existing.count += 1;
        existing.levels.add(q.levelKognitif);
        existing.numbers.push(idx + 1);
      } else {
        map.set(q.topic, {
          topic: q.topic,
          elemen: q.elemen,
          count: 1,
          levels: new Set([q.levelKognitif]),
          numbers: [idx + 1],
        });
      }
    });
    const list = Array.from(map.values());
    if (elementFilter === 'Semua') return list;
    return list.filter((item) => item.elemen === elementFilter);
  }, [questions, elementFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nama.trim();
    const cleanAbsen = noAbsen.trim();
    if (cleanName.length < 2) {
      setFormError('Masukkan nama lengkap peserta didik minimal 2 huruf.');
      return;
    }
    if (!cleanAbsen) {
      setFormError('Masukkan nomor absen peserta didik.');
      return;
    }
    setFormError('');
    onStartExam({ nama: cleanName, noAbsen: cleanAbsen, kelas });
  };

  const indonesiaRayaCount = questions.filter((q) => q.elemen === 'Indonesia Raya').length;
  const hymneGuruCount = questions.filter((q) => q.elemen === 'Hymne Guru').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-12">
      {/* Hero Split: Left Assessment Overview, Right Student Identity Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-slate-500">
              <span>{SCHOOL_CONFIG.SEKOLAH}</span>
              <span aria-hidden="true">·</span>
              <span>Kelas {SCHOOL_CONFIG.KELAS}</span>
              <span aria-hidden="true">·</span>
              <span>Kurikulum Merdeka</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-slate-900 leading-[1.15]">
              Tes Sumatif Seni Musik: Indonesia Raya & Hymne Guru
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              Asesmen Seni Musik untuk mengukur penguasaan dan ketepatan lirik lagu kebangsaan
              Indonesia Raya (3 stanza) karya W.R. Supratman serta lagu wajib Hymne Guru karya
              Sartono dalam bentuk soal melengkapi lirik.
            </p>
          </div>

          <div className="pt-8 mt-8 border-t border-slate-100 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-xs font-semibold text-slate-500">Guru Pengampu</p>
                <p className="font-bold text-slate-900 mt-0.5">{SCHOOL_CONFIG.GURU}</p>
                <p className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                  NIP. {SCHOOL_CONFIG.NIP_GURU}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <p className="text-xs font-semibold text-slate-500">Cakupan Materi Lagu</p>
                <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                  Indonesia Raya ({indonesiaRayaCount} Soal) & Hymne Guru ({hymneGuruCount} Soal)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Jenis soal: Melengkapi lirik lagu (3 stanza &amp; 2 bait)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onDownloadQuestionPaper}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileDown className="w-4 h-4 text-slate-600" />
                <span>Unduh Naskah Soal PDF</span>
              </button>
              <button
                type="button"
                onClick={onDownloadBlueprint}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 text-slate-600" />
                <span>Unduh Kisi-Kisi PDF</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Student Identity Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Identitas Peserta Didik</h2>
            <p className="text-sm text-slate-500 mt-1">
              Lengkapi nama dan nomor absen sebelum memulai asesmen.
            </p>

            {hasSavedSession && (
              <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
                <p className="text-xs font-bold text-blue-900">
                  Sesi ujian sebelumnya masih tersimpan di perangkat ini.
                </p>
                <button
                  type="button"
                  onClick={onResumeExam}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                >
                  Lanjutkan Ujian Sebelumnya
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="student-name" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Nama Lengkap Siswa
                </label>
                <input
                  id="student-name"
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Ainun Azzahra"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="student-absen" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Nomor Absen
                  </label>
                  <input
                    id="student-absen"
                    type="number"
                    min={1}
                    max={60}
                    value={noAbsen}
                    onChange={(e) => setNoAbsen(e.target.value)}
                    placeholder="1 - 40"
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="student-class" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Kelas
                  </label>
                  <select
                    id="student-class"
                    value={kelas}
                    onChange={(e) => setKelas(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                  >
                    <option value="VI">VI</option>
                    <option value="VI A">VI A</option>
                    <option value="VI B">VI B</option>
                  </select>
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                {strictSecurityMode ? (
                  <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                )}
                <div className="text-xs text-slate-600 leading-relaxed">
                  <p className="font-bold text-slate-800">
                    {strictSecurityMode ? 'Mode Keamanan Ketat Aktif' : 'Mode Ujian Standar'}
                  </p>
                  <p className="mt-0.5">
                    {strictSecurityMode
                      ? 'Dilarang berpindah tab atau keluar jendela browser selama tes berlangsung. Batas maksimal 3 kali peringatan sebelum pengumpulan otomatis.'
                      : 'Waktu pengerjaan tetap berjalan otomatis. Pastikan seluruh nomor terjawab sebelum menekan tombol kumpulkan.'}
                  </p>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Mulai Tes Sumatif</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 4-Column Assessment Summary Strip */}
      <section aria-label="Ringkasan Ketentuan Ujian" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Jumlah Butir Soal</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            {questions.length} Soal
          </p>
          <p className="text-xs text-slate-500 mt-1">Melengkapi Lirik Lagu</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Alokasi Waktu</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            {SCHOOL_CONFIG.DURASI_MENIT} Menit
          </p>
          <p className="text-xs text-slate-500 mt-1">Hitung mundur otomatis</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Kriteria Ketuntasan (KKTP)</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            Nilai ≥ {SCHOOL_CONFIG.KKTP}
          </p>
          <p className="text-xs text-slate-500 mt-1">Skala penilaian 0 – 100</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Laporan & Analisis</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">Otomatis</p>
          <p className="text-xs text-slate-500 mt-1">PDF Hasil · Excel · Google Sheet</p>
        </div>
      </section>

      {/* Petunjuk Pengerjaan */}
      <section id="petunjuk" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Petunjuk Pengerjaan Tes</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Baca langkah berikut agar pelaksanaan asesmen berjalan tertib dan lancar.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Clock className="w-4 h-4 text-blue-700" />
            <span>Simpan jawaban otomatis saat mengetik</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">01. Periksa Identitas</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Isi nama lengkap dan nomor absen sesuai daftar hadir kelas VI sebelum menekan Mulai Tes.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">02. Kerjakan per Halaman</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Halaman 1 berisi seluruh soal Indonesia Raya (20 soal) dan Halaman 2 berisi seluruh soal Hymne Guru (10 soal).
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">03. Ketik Pelengkap Lirik</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ketik kata yang tepat langsung pada kolom rumpang tiap baris lirik. Tekan Enter untuk pindah ke nomor berikutnya.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">04. Unduh Bukti Hasil</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Setelah selesai, nilai langsung tampil dan Lembar Hasil Tes dapat diunduh dalam format PDF.
            </p>
          </div>
        </div>
      </section>

      {/* Kisi-Kisi Ringkas Materi */}
      <section id="kisi-kisi" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Sebaran Materi & Kisi-Kisi Soal</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Distribusi {questions.length} butir soal melengkapi lirik lagu Seni Musik Kelas VI.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['Semua', 'Indonesia Raya', 'Hymne Guru'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setElementFilter(tab)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  elementFilter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3 px-4">Topik Materi</th>
                <th className="py-3 px-4">Lagu</th>
                <th className="py-3 px-4 text-center">Nomor Soal</th>
                <th className="py-3 px-4 text-center">Jumlah</th>
                <th className="py-3 px-4">Fokus Tujuan Pembelajaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topicSummary.map((row) => {
                const firstNum = row.numbers[0];
                const lastNum = row.numbers[row.numbers.length - 1];
                const rangeLabel = firstNum === lastNum ? `#${firstNum}` : `#${firstNum} – #${lastNum}`;
                const sampleBp = QUESTION_BLUEPRINT[firstNum];
                return (
                  <tr key={row.topic} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.topic}</td>
                    <td className="py-3 px-4 text-slate-600">{row.elemen}</td>
                    <td className="py-3 px-4 text-center font-mono text-xs text-slate-700 tabular-nums">
                      {rangeLabel}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-blue-700 tabular-nums">
                      {row.count}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {sampleBp?.tujuanPembelajaran || '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            Soal nomor 1 hingga 20 menguji kelengkapan lirik lagu Indonesia Raya (Stanza 1, 2, dan 3), dan nomor 21 hingga 30 menguji lirik lagu Hymne Guru.
          </span>
        </div>
      </section>
    </div>
  );
}
