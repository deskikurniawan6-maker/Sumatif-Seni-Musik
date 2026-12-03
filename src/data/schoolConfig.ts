export const SCHOOL_CONFIG = {
  SEKOLAH: 'SD Negeri 2 Loloan Timur',
  ALAMAT_SEKOLAH: 'Jembrana',
  KOTA: 'Jembrana',
  KELAS: 'VI',
  MATA_PELAJARAN: 'SENI MUSIK',
  MATERI: 'Lagu Indonesia Raya (3 Stanza) & Hymne Guru',
  GURU: 'Deski Kurniawan, S.Pd',
  NIP_GURU: '199805092024212036',
  KEPALA_SEKOLAH: 'Drs. H. Ali Fauzi, M.Pd.I',
  NIP_KEPALA_SEKOLAH: '196612311989041006',
  KKTP: 70,
  DURASI_MENIT: 90,
  ADMIN_PASSWORD: 'GURUADMIN',
  DEFAULT_GAS_URL:
    'https://script.google.com/macros/s/AKfycbxgTyBH9nJ3TGTRp5twLzUQsFbn9qr2kTVLdiG38KCd3CsdS8D3no_vspwT7e--d4VW/exec',
} as const;

export const STORAGE_KEYS = {
  QUESTIONS: 'sdn2_loloan_timur_seni_musik_questions_v2',
  RESULTS: 'sdn2_loloan_timur_seni_musik_results_v1',
  ALLOW_REVIEW: 'sdn2_loloan_timur_seni_musik_allow_review_v1',
  STRICT_MODE: 'sdn2_loloan_timur_seni_musik_strict_mode_v1',
  GAS_URL: 'sdn2_loloan_timur_seni_musik_gas_url_v1',
  ACTIVE_EXAM: 'sdn2_loloan_timur_seni_musik_active_exam_v2',
} as const;

export const GAS_SCRIPT_TEMPLATE = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  if (data.action === 'delete' && data.id) {
    var rows = sheet.getDataRange().getValues();
    for (var i = rows.length - 1; i >= 1; i--) {
      if (rows[i][0] === data.id) sheet.deleteRow(i + 1);
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'deleted' })).setMimeType(ContentService.MimeType.JSON);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['ID', 'Waktu', 'Nama Siswa', 'No Absen', 'Kelas', 'Mata Pelajaran', 'Benar', 'Salah', 'Kosong', 'Nilai', 'Status', 'Keterangan', 'Pelanggaran', 'Jawaban JSON']);
  }
  sheet.appendRow([
    data.id, data.timestamp, data.nama, data.noAbsen, data.kelas,
    data.mataPelajaran, data.benar, data.salah, data.kosong,
    data.nilai, data.status, data.submissionReason, data.violationsCount,
    JSON.stringify(data.answers || {})
  ]);
  return ContentService.createTextOutput(JSON.stringify({ status: 'ok' })).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var rows = sheet.getDataRange().getValues();
  var results = [];
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    if (!r[0]) continue;
    results.push({
      id: r[0], timestamp: r[1], nama: r[2], noAbsen: String(r[3]),
      kelas: r[4], mataPelajaran: r[5], benar: Number(r[6]),
      salah: Number(r[7]), kosong: Number(r[8]), nilai: Number(r[9]),
      status: r[10], submissionReason: r[11], violationsCount: Number(r[12] || 0),
      answers: r[13] ? JSON.parse(r[13]) : {}
    });
  }
  return ContentService.createTextOutput(JSON.stringify(results)).setMimeType(ContentService.MimeType.JSON);
}`;
