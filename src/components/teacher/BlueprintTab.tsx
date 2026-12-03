import { FileDown } from 'lucide-react';
import { QUESTION_BLUEPRINT } from '../../data/questions';
import type { Question } from '../../types/exam';
import { downloadBlueprintPdf } from '../../utils/exportTools';

interface BlueprintTabProps {
  questions: Question[];
}

export function BlueprintTab({ questions }: BlueprintTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Kisi-Kisi Penulisan Soal Sumatif ({questions.length} Butir)
          </h3>
          <p className="text-xs text-slate-500">
            Pemetaan Elemen, Tujuan Pembelajaran, Indikator Soal, dan Level Kognitif Kurikulum Merdeka.
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadBlueprintPdf(questions)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
        >
          <FileDown className="w-4 h-4" />
          <span>Unduh Kisi-Kisi PDF</span>
        </button>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <th className="py-2.5 px-3 text-center font-bold">No</th>
              <th className="py-2.5 px-3 font-bold">Elemen & Topik</th>
              <th className="py-2.5 px-3 font-bold">Tujuan Pembelajaran</th>
              <th className="py-2.5 px-3 font-bold">Indikator Soal</th>
              <th className="py-2.5 px-3 text-center font-bold">Level</th>
              <th className="py-2.5 px-3 text-center font-bold">Kesukaran</th>
              <th className="py-2.5 px-3 text-center font-bold">Kunci</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {questions.map((q, idx) => {
              const bp = QUESTION_BLUEPRINT[q.id];
              return (
                <tr key={q.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 text-center font-bold text-slate-700 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="font-semibold text-slate-900 block">{q.topic}</span>
                    <span className="text-[11px] text-slate-500">{bp?.elemen || q.elemen}</span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 max-w-xs">
                    {bp?.tujuanPembelajaran || '-'}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 max-w-sm">
                    {bp?.indikatorSoal || '-'}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-800">
                    {bp?.levelKognitif || q.levelKognitif}
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-700">{q.difficulty}</td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold text-blue-700">
                    {q.correctAnswer}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
