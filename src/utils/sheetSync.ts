import type { ExamResult } from '../types/exam';

export async function syncResultToGoogleSheet(
  gasUrl: string,
  result: ExamResult
): Promise<{ ok: boolean; error?: string }> {
  const url = gasUrl.trim();
  if (!url) {
    return { ok: false, error: 'URL Google Apps Script belum diisi.' };
  }
  try {
    await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(result),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim ke Google Spreadsheet.',
    };
  }
}

export async function fetchResultsFromGoogleSheet(
  gasUrl: string
): Promise<{ ok: boolean; data: ExamResult[]; error?: string }> {
  const url = gasUrl.trim();
  if (!url) {
    return { ok: false, data: [], error: 'URL Google Apps Script belum diisi.' };
  }
  try {
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) {
      return { ok: false, data: [], error: `HTTP ${res.status}` };
    }
    const json = await res.json();
    if (!Array.isArray(json)) {
      return { ok: false, data: [], error: 'Format respons Spreadsheet tidak sesuai.' };
    }
    return { ok: true, data: json as ExamResult[] };
  } catch (err) {
    return {
      ok: false,
      data: [],
      error:
        err instanceof Error
          ? err.message
          : 'Tidak dapat membaca data dari Google Spreadsheet.',
    };
  }
}

export async function deleteResultFromGoogleSheet(
  gasUrl: string,
  id: string
): Promise<{ ok: boolean }> {
  const url = gasUrl.trim();
  if (!url) return { ok: false };
  try {
    await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'delete', id }),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
