import { AllowedExtension } from '../types/storage';
import { EXTENSION_TO_MIME } from './formatters';

export interface DefaultBucketSeed {
  id: string;
  name: string;
  description: string;
  folders: string[];
}

export interface SampleFileSeed {
  bucketId: string;
  folderName: string;
  fileName: string;
  extension: AllowedExtension;
  title: string;
  subtitle: string;
}

export const DEFAULT_BUCKETS: DefaultBucketSeed[] = [
  {
    id: 'bucket-akademik',
    name: 'bucket-akademik',
    description: 'Penyimpanan data mahasiswa',
    folders: ['Data Mahasiswa', 'Data Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
  },
  {
    id: 'bucket-dosen',
    name: 'bucket-dosen',
    description: 'Penyimpanan data dosen',
    folders: ['Data Dosen', 'RPS', 'Materi_Pengajaran'],
  },
  {
    id: 'bucket-materi',
    name: 'bucket-materi',
    description: 'Penyimpanan materi perkuliahan',
    folders: ['Modul_Kuliah', 'Slide_Presentasi', 'Latihan_Praktikum'],
  },
  {
    id: 'bucket-administrasi',
    name: 'bucket-administrasi',
    description: 'Dokumen administrasi',
    folders: ['Surat_Keputusan', 'Jadwal_Akademik', 'Formulir_Layanan'],
  },
  {
    id: 'bucket-arsip',
    name: 'bucket-arsip',
    description: 'Penyimpanan arsip akademik',
    folders: ['Arsip_Skripsi', 'Laporan_Semester', 'Akreditasi_Prodi'],
  },
];

export const SAMPLE_FILES_SEED: SampleFileSeed[] = [
  // bucket-akademik (3 file)
  {
    bucketId: 'bucket-akademik',
    folderName: 'Data Mahasiswa',
    fileName: 'Rekap_Mahasiswa_Aktif_2026.xlsx',
    extension: 'xlsx',
    title: 'Rekapitulasi Mahasiswa Aktif Tahun Akademik 2026/2027',
    subtitle: 'Direktorat Akademik - Program Studi Informatika & Sistem Informasi',
  },
  {
    bucketId: 'bucket-akademik',
    folderName: 'Kartu_Rencana_Studi',
    fileName: 'KRS_Semester_Ganjil_2026.pdf',
    extension: 'pdf',
    title: 'Kartu Rencana Studi (KRS) Semester Ganjil 2026',
    subtitle: 'Contoh dokumen KRS resmi mahasiswa aktif institusi pendidikan',
  },
  {
    bucketId: 'bucket-akademik',
    folderName: 'Transkrip_Nilai',
    fileName: 'Format_Transkrip_Akademik.docx',
    extension: 'docx',
    title: 'Template Transkrip Nilai Akademik Mahasiswa',
    subtitle: 'Standar penulisan transkrip nilai resmi fakultas',
  },

  // bucket-dosen (3 file)
  {
    bucketId: 'bucket-dosen',
    folderName: 'Data Dosen',
    fileName: 'Direktori_Dosen_Tetap_FTI.xlsx',
    extension: 'xlsx',
    title: 'Daftar Dosen Tetap dan NIDN Fakultas Teknologi Informasi',
    subtitle: 'Basis data kepegawaian dosen semester aktif',
  },
  {
    bucketId: 'bucket-dosen',
    folderName: 'RPS',
    fileName: 'RPS_Komputasi_Awan_2026.docx',
    extension: 'docx',
    title: 'Rencana Pembelajaran Semester (RPS) - Komputasi Awan',
    subtitle: 'Capaian pembelajaran, jadwal mingguan, dan rubrik penilaian',
  },
  {
    bucketId: 'bucket-dosen',
    folderName: 'Materi_Pengajaran',
    fileName: 'Panduan_Penelitian_Dosen.pdf',
    extension: 'pdf',
    title: 'Pedoman Penelitian dan Pengabdian Dosen 2026',
    subtitle: 'LPPM Institusi Pendidikan - Panduan hibah internal',
  },

  // bucket-materi (3 file)
  {
    bucketId: 'bucket-materi',
    folderName: 'Modul_Kuliah',
    fileName: 'Modul_01_Arsitektur_Cloud_Storage.pdf',
    extension: 'pdf',
    title: 'Modul 01: Arsitektur Penyimpanan Objek (Bucket Storage)',
    subtitle: 'Materi kuliah Komputasi Awan dan Sistem Terdistribusi',
  },
  {
    bucketId: 'bucket-materi',
    folderName: 'Slide_Presentasi',
    fileName: 'Diagram_Objek_Bucket_Storage.jpg',
    extension: 'jpg',
    title: 'Diagram Arsitektur Cloud Bucket Storage',
    subtitle: 'Ilustrasi hierarki bucket, prefix folder, dan metadata Firestore',
  },
  {
    bucketId: 'bucket-materi',
    folderName: 'Latihan_Praktikum',
    fileName: 'Lembar_Kerja_Praktikum_Bucket.docx',
    extension: 'docx',
    title: 'Lembar Kerja Praktikum Manajemen Bucket & Hak Akses',
    subtitle: 'Instruksi lab pengujian upload, folderisasi, dan pencarian',
  },

  // bucket-administrasi (3 file)
  {
    bucketId: 'bucket-administrasi',
    folderName: 'Surat_Keputusan',
    fileName: 'SK_Kalender_Akademik_2026.pdf',
    extension: 'pdf',
    title: 'Surat Keputusan Rektor: Kalender Akademik 2026/2027',
    subtitle: 'Penetapan jadwal perkuliahan, UTS, UAS, dan wisuda',
  },
  {
    bucketId: 'bucket-administrasi',
    folderName: 'Jadwal_Akademik',
    fileName: 'Jadwal_Ujian_Akhir_Semester.xlsx',
    extension: 'xlsx',
    title: 'Jadwal Ujian Akhir Semester Genap 2026',
    subtitle: 'Distribusi ruang kelas, pengawas, dan sesi ujian',
  },
  {
    bucketId: 'bucket-administrasi',
    folderName: 'Formulir_Layanan',
    fileName: 'Formulir_Cuti_Akademik.docx',
    extension: 'docx',
    title: 'Formulir Pengajuan Cuti Akademik Mahasiswa',
    subtitle: 'Dokumen administrasi layanan mahasiswa Biro Akademik',
  },

  // bucket-arsip (3 file)
  {
    bucketId: 'bucket-arsip',
    folderName: 'Arsip_Skripsi',
    fileName: 'Katalog_Skripsi_Lulusan_2026.xlsx',
    extension: 'xlsx',
    title: 'Katalog Arsip Tugas Akhir & Skripsi Lulusan 2026',
    subtitle: 'Indeks perpustakaan digital dan arsip fakultas',
  },
  {
    bucketId: 'bucket-arsip',
    folderName: 'Laporan_Semester',
    fileName: 'Laporan_Evaluasi_Pembelajaran.pdf',
    extension: 'pdf',
    title: 'Laporan Evaluasi Mutu Pembelajaran Semester',
    subtitle: 'Badan Penjaminan Mutu Internal Institusi',
  },
  {
    bucketId: 'bucket-arsip',
    folderName: 'Akreditasi_Prodi',
    fileName: 'Sertifikat_Akreditasi_Institusi.jpg',
    extension: 'jpg',
    title: 'Salinan Digital Sertifikat Akreditasi Program Studi',
    subtitle: 'Arsip penjaminan mutu & akreditasi akademik',
  },
];

// CRC32 helper for generating valid uncompressed ZIP packages (.docx / .xlsx)
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createStoreZip(entries: Array<{ name: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = encoder.encode(entry.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const output = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of [...localParts, ...centralParts, eocd]) {
    output.set(part, cursor);
    cursor += part.length;
  }
  return output;
}

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function generateSamplePdfBlob(title: string, subtitle: string, bucketId: string, folderName: string): Blob {
  const streamContent = [
    'BT',
    '/F1 16 Tf',
    '56 760 Td',
    `(${escapePdfText(title)}) Tj`,
    '/F1 11 Tf',
    '0 -28 Td',
    `(${escapePdfText(subtitle)}) Tj`,
    '0 -28 Td',
    `(${escapePdfText(`Bucket: ${bucketId} | Folder: /${folderName}`)}) Tj`,
    '0 -22 Td',
    '(Dokumen contoh otomatis untuk simulasi EduBucket Cloud Institusi Pendidikan.) Tj',
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: EXTENSION_TO_MIME.pdf });
}

function generateSampleDocxBlob(title: string, subtitle: string): Blob {
  const safeTitle = title.replace(/[<>&]/g, '');
  const safeSub = subtitle.replace(/[<>&]/g, '');
  const bytes = createStoreZip([
    {
      name: '[Content_Types].xml',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    },
    {
      name: '_rels/.rels',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    },
    {
      name: 'word/document.xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${safeTitle}</w:t></w:r></w:p><w:p><w:r><w:t>${safeSub}</w:t></w:r></w:p></w:body></w:document>`,
    },
  ]);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: EXTENSION_TO_MIME.docx });
}

function generateSampleXlsxBlob(title: string, subtitle: string): Blob {
  const safeTitle = title.replace(/[<>&]/g, '');
  const safeSub = subtitle.replace(/[<>&]/g, '');
  const bytes = createStoreZip([
    {
      name: '[Content_Types].xml',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    },
    {
      name: '_rels/.rels',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    },
    {
      name: 'xl/workbook.xml',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="DataAkademik" sheetId="1" r:id="rId1"/></sheets></workbook>',
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    },
    {
      name: 'xl/worksheets/sheet1.xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>${safeTitle}</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>${safeSub}</t></is></c></row></sheetData></worksheet>`,
    },
  ]);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: EXTENSION_TO_MIME.xlsx });
}

async function generateSampleJpgBlob(title: string, subtitle: string, bucketId: string): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, canvas.width, 108);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('EduBucket Cloud — Dokumen Visual Akademik', 48, 54);
    ctx.font = '16px monospace';
    ctx.fillStyle = '#bfdbfe';
    ctx.fillText(`Bucket: ${bucketId}`, 48, 84);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 148, 864, 390);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(title, 80, 220);

    ctx.fillStyle = '#475569';
    ctx.font = '18px sans-serif';
    ctx.fillText(subtitle, 80, 265);

    // Simple architecture diagram blocks
    const boxes = ['Klien Web', 'Cloud Firestore', 'Firebase Storage'];
    boxes.forEach((label, idx) => {
      const x = 90 + idx * 270;
      ctx.fillStyle = '#eff6ff';
      ctx.fillRect(x, 340, 210, 96);
      ctx.strokeStyle = '#1d4ed8';
      ctx.strokeRect(x, 340, 210, 96);
      ctx.fillStyle = '#1e3a8a';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(label, x + 28, 395);
    });
  }

  return new Promise<Blob>((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve(blob || new Blob(['JPEG_SAMPLE'], { type: EXTENSION_TO_MIME.jpg }));
      },
      'image/jpeg',
      0.9
    );
  });
}

export async function createSampleFileObject(seed: SampleFileSeed): Promise<File> {
  let blob: Blob;
  switch (seed.extension) {
    case 'pdf':
      blob = generateSamplePdfBlob(seed.title, seed.subtitle, seed.bucketId, seed.folderName);
      break;
    case 'docx':
      blob = generateSampleDocxBlob(seed.title, seed.subtitle);
      break;
    case 'xlsx':
      blob = generateSampleXlsxBlob(seed.title, seed.subtitle);
      break;
    case 'jpg':
      blob = await generateSampleJpgBlob(seed.title, seed.subtitle, seed.bucketId);
      break;
  }
  return new File([blob], seed.fileName, { type: EXTENSION_TO_MIME[seed.extension] });
}
