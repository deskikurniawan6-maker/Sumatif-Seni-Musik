import { useState } from 'react';
import { Edit3, RotateCcw, Save, X } from 'lucide-react';
import type { OptionKey, Question } from '../../types/exam';

interface QuestionBankTabProps {
  questions: Question[];
  allowReview: boolean;
  strictSecurityMode: boolean;
  gasUrl: string;
  onUpdateQuestion: (updated: Question) => void;
  onResetDefaultQuestions: () => void;
  onToggleAllowReview: (val: boolean) => void;
  onToggleStrictSecurityMode: (val: boolean) => void;
  onUpdateGasUrl: (url: string) => void;
}

export function QuestionBankTab({
  questions,
  allowReview,
  strictSecurityMode,
  gasUrl,
  onUpdateQuestion,
  onResetDefaultQuestions,
  onToggleAllowReview,
  onToggleStrictSecurityMode,
  onUpdateGasUrl,
}: QuestionBankTabProps) {
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [acceptedInput, setAcceptedInput] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [draftGasUrl, setDraftGasUrl] = useState(gasUrl);
  const [gasSavedNotice, setGasSavedNotice] = useState(false);

  const handleSaveGasUrl = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateGasUrl(draftGasUrl.trim());
    setGasSavedNotice(true);
    window.setTimeout(() => setGasSavedNotice(false), 2500);
  };

  const openEditModal = (q: Question) => {
    setEditingQuestion({
      ...q,
      options: q.options ? q.options.map((o) => ({ ...o })) : undefined,
      acceptedAnswers: q.acceptedAnswers ? [...q.acceptedAnswers] : undefined,
    });
    setAcceptedInput((q.acceptedAnswers ?? [q.correctAnswer]).join(', '));
  };

  return (
    <div className="space-y-6">
      {/* Settings Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Pengaturan Pelaksanaan Ujian</h3>

          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <span className="text-sm font-semibold text-slate-800 block">
                Izinkan Siswa Lihat Pembahasan
              </span>
              <span className="text-xs text-slate-500">
                Menampilkan kunci jawaban dan pembahasan lengkap setelah siswa mengumpulkan ujian.
              </span>
            </div>
            <input
              type="checkbox"
              checked={allowReview}
              onChange={(e) => onToggleAllowReview(e.target.checked)}
              className="w-5 h-5 accent-blue-700 rounded cursor-pointer shrink-0 mt-0.5"
            />
          </label>

          <label className="flex items-start justify-between gap-4 cursor-pointer pt-3 border-t border-slate-200">
            <div>
              <span className="text-sm font-semibold text-slate-800 block">
                Mode Keamanan Ketat (Anti Pindah Tab)
              </span>
              <span className="text-xs text-slate-500">
                Otomatis mengumpulkan ujian apabila siswa berpindah tab sebanyak 3 kali.
              </span>
            </div>
            <input
              type="checkbox"
              checked={strictSecurityMode}
              onChange={(e) => onToggleStrictSecurityMode(e.target.checked)}
              className="w-5 h-5 accent-blue-700 rounded cursor-pointer shrink-0 mt-0.5"
            />
          </label>
        </div>

        <form
          onSubmit={handleSaveGasUrl}
          className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3 flex flex-col justify-between"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-900">URL Google Apps Script (Spreadsheet)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Endpoint Web App untuk mengirim dan mengambil rekap nilai siswa secara daring.
            </p>
            <input
              type="url"
              value={draftGasUrl}
              onChange={(e) => setDraftGasUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="mt-3 w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-emerald-700">
              {gasSavedNotice ? 'URL tersimpan.' : ''}
            </span>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Simpan URL Sync
            </button>
          </div>
        </form>
      </div>

      {/* Bank Soal List */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Daftar Butir Soal ({questions.length} Soal)
            </h3>
            <p className="text-xs text-slate-500">
              Klik tombol Edit untuk menyesuaikan redaksi soal melengkapi lirik atau kunci jawaban.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-xl cursor-pointer self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset ke Soal Bawaan</span>
          </button>
        </div>

        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="text-xs font-semibold text-slate-500">
                  <span className="font-extrabold text-slate-900">Soal #{idx + 1}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{q.topic}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="text-emerald-700 font-bold">Kunci: {q.correctAnswer}</span>
                </div>
                <p className="text-sm font-medium text-slate-900">{q.text}</p>
                {q.options && q.options.length > 0 ? (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    {q.options.map((opt) => (
                      <span
                        key={opt.id}
                        className={opt.id === q.correctAnswer ? 'font-bold text-emerald-700' : ''}
                      >
                        {opt.id}. {opt.text}
                      </span>
                    ))}
                  </div>
                ) : (
                  q.acceptedAnswers &&
                  q.acceptedAnswers.length > 1 && (
                    <p className="text-xs text-slate-500">
                      Variasi diterima: {q.acceptedAnswers.join(', ')}
                    </p>
                  )
                )}
              </div>
              <button
                type="button"
                onClick={() => openEditModal(q)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0 self-start"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Question Modal */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Edit Soal #{editingQuestion.id}
              </h3>
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Topik</label>
                <input
                  type="text"
                  value={editingQuestion.topic}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, topic: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Teks Soal (gunakan ........ untuk bagian rumpang)
                </label>
                <textarea
                  rows={3}
                  value={editingQuestion.text}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, text: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              {editingQuestion.type === 'pg' && editingQuestion.options ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {editingQuestion.options.map((opt, idx) => (
                      <div key={opt.id}>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Opsi {opt.id}
                        </label>
                        <input
                          type="text"
                          value={opt.text}
                          onChange={(e) => {
                            const nextOptions = [...(editingQuestion.options ?? [])];
                            nextOptions[idx] = { ...opt, text: e.target.value };
                            setEditingQuestion({ ...editingQuestion, options: nextOptions });
                          }}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kunci Jawaban
                    </label>
                    <select
                      value={editingQuestion.correctAnswer}
                      onChange={(e) =>
                        setEditingQuestion({
                          ...editingQuestion,
                          correctAnswer: e.target.value as OptionKey,
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kunci Jawaban Utama
                    </label>
                    <input
                      type="text"
                      value={editingQuestion.correctAnswer}
                      onChange={(e) =>
                        setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Variasi Ejaan Diterima (pisahkan dengan koma)
                    </label>
                    <input
                      type="text"
                      value={acceptedInput}
                      onChange={(e) => setAcceptedInput(e.target.value)}
                      placeholder="Contoh: negeriku, neg'riku, negriku"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pembahasan
                </label>
                <textarea
                  rows={3}
                  value={editingQuestion.explanation}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, explanation: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextAccepted = acceptedInput
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const cleanKey = editingQuestion.correctAnswer.trim();
                  if (cleanKey && !nextAccepted.includes(cleanKey)) {
                    nextAccepted.unshift(cleanKey);
                  }
                  onUpdateQuestion({
                    ...editingQuestion,
                    correctAnswer: cleanKey || editingQuestion.correctAnswer,
                    acceptedAnswers:
                      editingQuestion.type === 'isian' ? nextAccepted : editingQuestion.acceptedAnswers,
                  });
                  setEditingQuestion(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirm Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Reset Bank Soal?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Semua perubahan manual pada {questions.length} butir soal akan dikembalikan ke naskah asli bawaan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDefaultQuestions();
                  setShowResetConfirm(false);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
              >
                Ya, Reset Soal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
