import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { QUESTION_BLUEPRINT } from '../data/questions';
import { SCHOOL_CONFIG } from '../data/schoolConfig';
import type { ExamResult, Question } from '../types/exam';
import {
  computeItemAnalysis,
  formatDurationLabel,
  formatIndonesianDate,
  isAnswerCorrect,
} from './examAnalysis';

async function svgToPngDataUrl(svgMarkup: string, width = 480, height = 132): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = 2;
        canvas.width = width * scale;
        canvas.height = height * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL('image/png');
        URL.revokeObjectURL(url);
        resolve(pngUrl);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

function addOfficialHeader(doc: jsPDF, title: string, subtitle: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(SCHOOL_CONFIG.SEKOLAH.toUpperCase(), pageWidth / 2, 16, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Asesmen Sumatif ${SCHOOL_CONFIG.MATA_PELAJARAN} Kelas ${SCHOOL_CONFIG.KELAS} · Materi: ${SCHOOL_CONFIG.MATERI}`,
    pageWidth / 2,
    21.5,
    { align: 'center' }
  );

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.line(14, 24.5, pageWidth - 14, 24.5);
  doc.setLineWidth(0.2);
  doc.line(14, 25.5, pageWidth - 14, 25.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(title, pageWidth / 2, 32, { align: 'center' });

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(subtitle, pageWidth / 2, 37, { align: 'center' });
  }
}

export function downloadStudentResultPdf(result: ExamResult, questions: Question[]) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  addOfficialHeader(
    doc,
    'LEMBAR HASIL TES SUMATIF PESERTA DIDIK',
    `Tahun Pelajaran Berjalan · KKTP: ${SCHOOL_CONFIG.KKTP}`
  );

  const infoRows = [
    ['Nama Peserta Didik', result.nama, 'Nilai Akhir', `${result.nilai} (${result.status})`],
    ['Nomor Absen / Kelas', `${result.noAbsen} / Kelas ${result.kelas}`, 'Jawaban Benar / Salah', `${result.benar} Benar / ${result.salah} Salah`],
    ['Waktu Pengerjaan', formatDurationLabel(result.durationUsedSeconds), 'Tanggal Selesai', formatIndonesianDate(result.timestamp)],
  ];

  autoTable(doc, {
    startY: 42,
    body: infoRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [30, 41, 59] },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 38 },
      1: { cellWidth: 55 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 40 },
      3: { cellWidth: 49, fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  const bodyRows = questions.map((q, idx) => {
    const picked = result.answers?.[q.id]?.trim();
    const isCorrect = isAnswerCorrect(picked, q);
    return [
      String(idx + 1),
      q.topic,
      picked || '-',
      q.correctAnswer,
      isCorrect ? 'Benar' : !picked ? 'Kosong' : 'Salah',
    ];
  });

  const afterMetaY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 70;

  autoTable(doc, {
    startY: afterMetaY + 6,
    head: [['No', 'Topik / Materi', 'Jawaban Siswa', 'Kunci', 'Hasil']],
    body: bodyRows,
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { cellWidth: 74 },
      2: { halign: 'center', cellWidth: 36 },
      3: { halign: 'center', cellWidth: 34 },
      4: { halign: 'center', cellWidth: 26 },
    },
    margin: { left: 14, right: 14 },
  });

  const afterTableY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;
  const pageHeight = doc.internal.pageSize.getHeight();
  let sigY = afterTableY + 12;
  if (sigY + 34 > pageHeight) {
    doc.addPage();
    sigY = 25;
  }

  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('Mengetahui,', 24, sigY);
  doc.text(`Kepala ${SCHOOL_CONFIG.SEKOLAH}`, 24, sigY + 5);
  doc.text(SCHOOL_CONFIG.KEPALA_SEKOLAH, 24, sigY + 24);
  doc.text(`NIP. ${SCHOOL_CONFIG.NIP_KEPALA_SEKOLAH}`, 24, sigY + 29);

  doc.text(`${SCHOOL_CONFIG.KOTA}, ${formatIndonesianDate(result.timestamp).split(',')[0]}`, 128, sigY);
  doc.text(`Guru Kelas ${SCHOOL_CONFIG.KELAS}`, 128, sigY + 5);
  doc.text(SCHOOL_CONFIG.GURU, 128, sigY + 24);
  doc.text(`NIP. ${SCHOOL_CONFIG.NIP_GURU}`, 128, sigY + 29);

  const safeName = result.nama.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Hasil_Sumatif_Seni_Musik_${safeName}_Absen${result.noAbsen}.pdf`);
}

export async function downloadQuestionPaperPdf(questions: Question[], includeKeys = false) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  addOfficialHeader(
    doc,
    includeKeys ? 'NASKAH SOAL & KUNCI JAWABAN TES SUMATIF' : 'NASKAH SOAL TES SUMATIF SENI MUSIK',
    `Kelas ${SCHOOL_CONFIG.KELAS} · Jumlah Soal: ${questions.length} Melengkapi Lirik · Alokasi Waktu: ${SCHOOL_CONFIG.DURASI_MENIT} Menit`
  );

  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = 180;

  const groups: Array<{ title: string; items: Array<{ q: Question; num: number }> }> = [];
  const irItems = questions
    .map((q, idx) => ({ q, num: idx + 1 }))
    .filter((item) => item.q.elemen === 'Indonesia Raya');
  const hgItems = questions
    .map((q, idx) => ({ q, num: idx + 1 }))
    .filter((item) => item.q.elemen === 'Hymne Guru');

  if (irItems.length > 0) {
    groups.push({
      title: `BAGIAN I: LAGU INDONESIA RAYA 3 STANZA (SOAL 1 – ${irItems.length})`,
      items: irItems,
    });
  }
  if (hgItems.length > 0) {
    groups.push({
      title: `BAGIAN II: LAGU HYMNE GURU (SOAL ${irItems.length + 1} – ${questions.length})`,
      items: hgItems,
    });
  }

  for (let gIdx = 0; gIdx < groups.length; gIdx += 1) {
    const group = groups[gIdx];
    let y = 43;
    if (gIdx > 0) {
      doc.addPage();
      y = 18;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 64, 175);
    doc.text(group.title, 15, y);
    y += 6;

    let lastTopic = '';
    for (const { q, num } of group.items) {
      if (q.topic !== lastTopic) {
        if (!includeKeys && lastTopic !== '') {
          y += 1.5;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        doc.text(q.topic.toUpperCase(), 15, y);
        y += 4.5;
        lastTopic = q.topic;
      }

      const rawText = q.text.replace(/\s+/g, ' ').trim();
      const match = rawText.match(/berikut:\s*(.+)$/i);
      const compactLyric = match ? match[1].trim() : rawText;
      const promptText = includeKeys
        ? `${num}. ${rawText}`
        : `${num}. ${compactLyric.replace(/\.\.\.\.\.\.\.\./g, '....................')}`;

      const lines = doc.splitTextToSize(promptText, maxWidth);
      const hasOptions = Boolean(q.options && q.options.length > 0);
      const neededHeight =
        lines.length * (includeKeys ? 4.5 : 4.2) +
        (q.imageSvg ? 34 : 0) +
        (hasOptions ? 18 : 0) +
        (includeKeys ? 11 : 1.5);

      if (y + neededHeight > pageHeight - 10) {
        doc.addPage();
        y = 18;
      }

      doc.setFont('helvetica', includeKeys ? 'bold' : 'normal');
      doc.setFontSize(includeKeys ? 9 : 8.8);
      doc.setTextColor(15, 23, 42);
      doc.text(lines, 15, y);
      y += lines.length * (includeKeys ? 4.4 : 4.1) + 1.2;

      if (q.imageSvg) {
        const pngData = await svgToPngDataUrl(q.imageSvg);
        if (pngData) {
          doc.addImage(pngData, 'PNG', 18, y, 108, 29.7);
          y += 32;
        }
      }

      if (hasOptions && q.options) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(51, 65, 85);

        const optA = `A. ${q.options[0]?.text ?? ''}`;
        const optB = `B. ${q.options[1]?.text ?? ''}`;
        const optC = `C. ${q.options[2]?.text ?? ''}`;
        const optD = `D. ${q.options[3]?.text ?? ''}`;

        doc.text(optA, 20, y);
        doc.text(optB, 110, y);
        y += 4.8;
        doc.text(optC, 20, y);
        doc.text(optD, 110, y);
        y += 5.5;
      }

      if (includeKeys) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(4, 120, 87);
        doc.text(`Kunci: ${q.correctAnswer}`, 20, y);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        const expLines = doc.splitTextToSize(`Pembahasan: ${q.explanation}`, maxWidth - 10);
        y += 4.2;
        doc.text(expLines, 20, y);
        y += expLines.length * 4.1 + 2.5;
      } else {
        y += 1.2;
      }
    }
  }

  doc.save(
    includeKeys
      ? 'Naskah_Soal_dan_Kunci_Seni_Musik_Kelas_VI.pdf'
      : 'Naskah_Soal_Sumatif_Seni_Musik_Kelas_VI.pdf'
  );
}

export function downloadBlueprintPdf(questions: Question[]) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  addOfficialHeader(
    doc,
    'KISI-KISI PENULISAN SOAL ASESMEN SUMATIF',
    `Satuan Pendidikan: ${SCHOOL_CONFIG.SEKOLAH} · Mata Pelajaran: ${SCHOOL_CONFIG.MATA_PELAJARAN} · Kelas ${SCHOOL_CONFIG.KELAS}`
  );

  const rows = questions.map((q, idx) => {
    const bp = QUESTION_BLUEPRINT[q.id];
    return [
      String(idx + 1),
      bp?.elemen || q.elemen,
      q.topic,
      bp?.tujuanPembelajaran || '-',
      bp?.indikatorSoal || '-',
      bp?.levelKognitif || q.levelKognitif,
      q.difficulty,
      q.correctAnswer,
    ];
  });

  autoTable(doc, {
    startY: 42,
    head: [['No', 'Lagu', 'Materi / Topik', 'Tujuan Pembelajaran', 'Indikator Soal', 'Level', 'Kesukaran', 'Kunci']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: 26 },
      2: { cellWidth: 36 },
      3: { cellWidth: 68 },
      4: { cellWidth: 74 },
      5: { halign: 'center', cellWidth: 13 },
      6: { halign: 'center', cellWidth: 18 },
      7: { halign: 'center', cellWidth: 26 },
    },
    margin: { left: 12, right: 12 },
  });

  doc.save('Kisi_Kisi_Sumatif_Seni_Musik_Kelas_VI.pdf');
}

export function downloadResultsExcel(results: ExamResult[], questions: Question[]) {
  const rekapRows = results.map((r, idx) => ({
    No: idx + 1,
    Waktu: formatIndonesianDate(r.timestamp),
    'Nama Siswa': r.nama,
    'No Absen': r.noAbsen,
    Kelas: r.kelas,
    'Mata Pelajaran': r.mataPelajaran,
    Benar: r.benar,
    Salah: r.salah,
    Kosong: r.kosong,
    Nilai: r.nilai,
    Status: r.status,
    Durasi: formatDurationLabel(r.durationUsedSeconds),
    Pelanggaran: r.violationsCount,
    Keterangan:
      r.submissionReason === 'violation_limit'
        ? '3x Auto-Submit'
        : r.submissionReason === 'time_up'
          ? 'Waktu Habis'
          : 'Selesai Mandiri',
  }));

  const analysis = computeItemAnalysis(results, questions);
  const analysisRows = analysis.items.map((item, idx) => ({
    'No Soal': item.noSoal,
    Lagu: item.elemen,
    Topik: item.topic,
    'Level Kognitif': item.levelKognitif,
    Kunci: questions[idx]?.correctAnswer ?? '-',
    Benar: item.correctCount,
    Salah: item.wrongCount,
    'Ketercapaian (%)': item.persentaseKetercapaian,
    'Tingkat Kesukaran (P)': item.tingkatKesukaran,
    'Klasifikasi Kesukaran': item.klasifikasiKesukaran,
    'Daya Pembeda (D)': item.dayaPembeda,
    'Klasifikasi Daya Pembeda': item.klasifikasiDayaPembeda,
  }));

  const wb = XLSX.utils.book_new();
  const wsRekap = XLSX.utils.json_to_sheet(rekapRows);
  XLSX.utils.book_append_sheet(wb, wsRekap, 'Rekap Nilai');

  const wsAnalisis = XLSX.utils.json_to_sheet(
    analysisRows.length > 0 ? analysisRows : [{ Info: 'Belum ada data siswa' }]
  );
  XLSX.utils.book_append_sheet(wb, wsAnalisis, 'Analisis Butir Soal');

  XLSX.writeFile(wb, 'Rekap_Sumatif_Seni_Musik_Kelas_VI_SDN2_Loloan_Timur.xlsx');
}
