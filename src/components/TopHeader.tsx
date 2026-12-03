import type { AppStage } from '../types/exam';

interface TopHeaderProps {
  currentStage: AppStage;
  onGoHome: () => void;
  onScrollSection: (sectionId: string) => void;
  onDownloadPaperPdf: () => void;
  onOpenTeacherPanel: () => void;
  onBackFromTeacher: () => void;
}

export function TopHeader({
  currentStage,
  onGoHome,
  onScrollSection,
  onDownloadPaperPdf,
  onOpenTeacherPanel,
  onBackFromTeacher,
}: TopHeaderProps) {
  const isExamActive = currentStage === 'exam';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand title */}
        <button
          type="button"
          onClick={() => {
            if (!isExamActive) onGoHome();
          }}
          className={`text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left ${
            isExamActive ? 'cursor-default' : 'cursor-pointer hover:text-blue-700 transition-colors'
          }`}
        >
          Sumatif Seni Musik VI
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {!isExamActive ? (
            <>
              <button
                type="button"
                onClick={onGoHome}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => onScrollSection('petunjuk')}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Petunjuk
              </button>
              <button
                type="button"
                onClick={() => onScrollSection('kisi-kisi')}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Kisi-Kisi
              </button>
              <button
                type="button"
                onClick={onDownloadPaperPdf}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Naskah PDF
              </button>
            </>
          ) : (
            <span className="text-slate-500 whitespace-nowrap shrink-0">
              Mode Ujian Aktif · SD Negeri 2 Loloan Timur
            </span>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {currentStage === 'teacher' ? (
            <button
              type="button"
              onClick={onBackFromTeacher}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tampilan Siswa
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenTeacherPanel}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Panel Guru
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
