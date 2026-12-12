/**
 * Pengujian Validasi Skema & Payload "Dirty Dozen" untuk EduBucket Cloud.
 * Memverifikasi bahwa seluruh payload invalid ditolak sesuai aturan di firestore.rules
 * dan firebase-blueprint.json.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'buckets' | 'folders' | 'files' | 'unknown';
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const ALLOWED_MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg',
};

export const MAX_FILE_BYTES = 26214400; // 25 MB

export function validateBucketPayload(docId: string, data: Record<string, unknown>): boolean {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return false;
  const requiredKeys = ['name', 'description', 'itemCount', 'totalSizeBytes', 'isDefault', 'createdAt', 'updatedAt'];
  const keys = Object.keys(data);
  if (!requiredKeys.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => requiredKeys.includes(k))) return false;
  if (typeof data.name !== 'string' || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(data.name)) return false;
  if (typeof data.description !== 'string' || data.description.length < 1 || data.description.length > 200) return false;
  if (typeof data.itemCount !== 'number' || !Number.isInteger(data.itemCount) || data.itemCount < 0) return false;
  if (typeof data.totalSizeBytes !== 'number' || !Number.isInteger(data.totalSizeBytes) || data.totalSizeBytes < 0) return false;
  if (typeof data.isDefault !== 'boolean') return false;
  if (data.createdAt !== 'SERVER_TIME' || data.updatedAt !== 'SERVER_TIME') return false;
  return true;
}

export function validateFolderPayload(
  docId: string,
  data: Record<string, unknown>,
  existingBuckets: Set<string>
): boolean {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return false;
  const requiredKeys = ['name', 'bucketId', 'parentFolderId', 'path', 'createdAt'];
  const keys = Object.keys(data);
  if (!requiredKeys.every((k) => keys.includes(k)) || !keys.every((k) => requiredKeys.includes(k))) return false;
  if (typeof data.name !== 'string' || !/^[a-zA-Z0-9_\- ]{1,80}$/.test(data.name)) return false;
  if (typeof data.bucketId !== 'string' || !existingBuckets.has(data.bucketId)) return false;
  if (typeof data.parentFolderId !== 'string' || data.parentFolderId.length > 128) return false;
  if (typeof data.path !== 'string' || data.path.length < 1 || data.path.length > 300) return false;
  if (data.createdAt !== 'SERVER_TIME') return false;
  return true;
}

export function validateFilePayload(
  docId: string,
  data: Record<string, unknown>,
  existingBuckets: Set<string>,
  existingFolders: Set<string>
): boolean {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) return false;
  const requiredKeys = [
    'name',
    'nameLower',
    'bucketId',
    'bucketName',
    'folderId',
    'folderPath',
    'sizeBytes',
    'extension',
    'mimeType',
    'storagePath',
    'downloadUrl',
    'storageProvider',
    'uploadedAt',
  ];
  const keys = Object.keys(data);
  if (!requiredKeys.every((k) => keys.includes(k)) || !keys.every((k) => requiredKeys.includes(k))) return false;
  if (typeof data.name !== 'string' || data.name.length < 1 || data.name.length > 180) return false;
  if (typeof data.nameLower !== 'string' || data.nameLower.length < 1 || data.nameLower.length > 180) return false;
  if (typeof data.bucketId !== 'string' || !existingBuckets.has(data.bucketId)) return false;
  if (typeof data.bucketName !== 'string' || data.bucketName.length < 3 || data.bucketName.length > 63) return false;
  if (typeof data.folderId !== 'string' || data.folderId.length > 128) return false;
  if (data.folderId !== '' && !existingFolders.has(data.folderId)) return false;
  if (typeof data.folderPath !== 'string' || data.folderPath.length < 1 || data.folderPath.length > 300) return false;
  if (
    typeof data.sizeBytes !== 'number' ||
    !Number.isInteger(data.sizeBytes) ||
    data.sizeBytes < 1 ||
    data.sizeBytes > MAX_FILE_BYTES
  ) {
    return false;
  }
  if (typeof data.extension !== 'string' || !(data.extension in ALLOWED_MIME_BY_EXT)) return false;
  if (data.mimeType !== ALLOWED_MIME_BY_EXT[data.extension]) return false;
  if (typeof data.storagePath !== 'string' || data.storagePath.length < 1 || data.storagePath.length > 400) return false;
  if (typeof data.downloadUrl !== 'string' || data.downloadUrl.length < 1 || data.downloadUrl.length > 1000) return false;
  if (data.storageProvider !== 'firebase-storage' && data.storageProvider !== 'inline-sample') return false;
  if (data.uploadedAt !== 'SERVER_TIME') return false;
  return true;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection pada Bucket',
    collection: 'buckets',
    payload: {
      name: 'bucket-test',
      description: 'Test',
      itemCount: 0,
      totalSizeBytes: 0,
      isDefault: false,
      createdAt: 'SERVER_TIME',
      updatedAt: 'SERVER_TIME',
      isAdmin: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Oversized / Invalid ID Poisoning',
    collection: 'buckets',
    payload: { id: 'a'.repeat(200) },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Format Nama Bucket Tidak Valid',
    collection: 'buckets',
    payload: {
      name: 'Bucket Akademik!',
      description: 'Invalid name',
      itemCount: 0,
      totalSizeBytes: 0,
      isDefault: false,
      createdAt: 'SERVER_TIME',
      updatedAt: 'SERVER_TIME',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Counter Negatif pada Bucket',
    collection: 'buckets',
    payload: {
      name: 'bucket-negatif',
      description: 'Negatif',
      itemCount: -1,
      totalSizeBytes: -500,
      isDefault: false,
      createdAt: 'SERVER_TIME',
      updatedAt: 'SERVER_TIME',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Pembuatan Folder Yatim (Orphaned Folder)',
    collection: 'folders',
    payload: {
      name: 'Data Liar',
      bucketId: 'bucket-tidak-ada',
      parentFolderId: '',
      path: '/Data Liar',
      createdAt: 'SERVER_TIME',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Metadata File dengan Folder Tidak Terdaftar',
    collection: 'files',
    payload: {
      name: 'dokumen.pdf',
      nameLower: 'dokumen.pdf',
      bucketId: 'bucket-akademik',
      bucketName: 'bucket-akademik',
      folderId: 'folder-fiktif',
      folderPath: '/Fiktif',
      sizeBytes: 1024,
      extension: 'pdf',
      mimeType: 'application/pdf',
      storagePath: 'buckets/bucket-akademik/dokumen.pdf',
      downloadUrl: 'https://example.com/dokumen.pdf',
      storageProvider: 'firebase-storage',
      uploadedAt: 'SERVER_TIME',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Ekstensi Berbahaya (.exe)',
    collection: 'files',
    payload: {
      name: 'malware.exe',
      nameLower: 'malware.exe',
      bucketId: 'bucket-akademik',
      bucketName: 'bucket-akademik',
      folderId: '',
      folderPath: '/',
      sizeBytes: 2048,
      extension: 'exe',
      mimeType: 'application/x-msdownload',
      storagePath: 'buckets/bucket-akademik/malware.exe',
      downloadUrl: 'https://example.com/malware.exe',
      storageProvider: 'firebase-storage',
      uploadedAt: 'SERVER_TIME',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Mismatch Ekstensi vs MIME Type',
    collection: 'files',
    payload: {
      name: 'palsu.pdf',
      nameLower: 'palsu.pdf',
      bucketId: 'bucket-akademik',
      bucketName: 'bucket-akademik',
      folderId: '',
      folderPath: '/',
      sizeBytes: 2048,
      extension: 'pdf',
      mimeType: 'image/jpeg',
      storagePath: 'buckets/bucket-akademik/palsu.pdf',
      downloadUrl: 'https://example.com/palsu.pdf',
      storageProvider: 'firebase-storage',
      uploadedAt: 'SERVER_TIME',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Ukuran File Melebihi Batas 25 MB',
    collection: 'files',
    payload: {
      name: 'raksasa.pdf',
      nameLower: 'raksasa.pdf',
      bucketId: 'bucket-akademik',
      bucketName: 'bucket-akademik',
      folderId: '',
      folderPath: '/',
      sizeBytes: 999999999,
      extension: 'pdf',
      mimeType: 'application/pdf',
      storagePath: 'buckets/bucket-akademik/raksasa.pdf',
      downloadUrl: 'https://example.com/raksasa.pdf',
      storageProvider: 'firebase-storage',
      uploadedAt: 'SERVER_TIME',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Pemalsuan Timestamp Klien',
    collection: 'buckets',
    payload: {
      name: 'bucket-palsu',
      description: 'Timestamp palsu',
      itemCount: 0,
      totalSizeBytes: 0,
      isDefault: false,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Koleksi Tak Dikenal (Catch-All Deny)',
    collection: 'unknown',
    payload: { secret: 'unauthorized' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Nama Folder Karakter Terlarang',
    collection: 'folders',
    payload: {
      name: '../etc/passwd',
      bucketId: 'bucket-akademik',
      parentFolderId: '',
      path: '/../etc/passwd',
      createdAt: 'SERVER_TIME',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
