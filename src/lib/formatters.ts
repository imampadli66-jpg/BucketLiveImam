import { Timestamp } from 'firebase/firestore';
import { AllowedExtension } from '../types/storage';

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const SIMULATED_QUOTA_BYTES = 1024 * 1024 * 1024; // 1 GB kapasitas simulasi institusi

export const ALLOWED_EXTENSIONS: AllowedExtension[] = ['pdf', 'docx', 'xlsx', 'jpg'];

export const EXTENSION_TO_MIME: Record<AllowedExtension, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg',
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${i === 0 ? value : value.toFixed(1).replace('.', ',')} ${units[i]}`;
}

export function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts) return 'Baru saja';
  try {
    const date = ts.toDate();
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return 'Baru saja';
  }
}

export function sanitizeBucketName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63);
}

export function isValidBucketName(name: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(name);
}

export function isValidFolderName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length >= 1 && trimmed.length <= 80 && /^[a-zA-Z0-9_\- ]{1,80}$/.test(trimmed);
}

export interface FileValidationResult {
  valid: boolean;
  extension?: AllowedExtension;
  mimeType?: string;
  error?: string;
}

export function validateAcademicFile(file: File): FileValidationResult {
  const rawName = file.name.trim();
  if (!rawName) {
    return { valid: false, error: 'Nama file tidak valid.' };
  }

  const extMatch = rawName.toLowerCase().match(/\.([a-z0-9]+)$/);
  const rawExt = extMatch?.[1] ?? '';
  const normalizedExt = rawExt === 'jpeg' ? 'jpg' : rawExt;

  if (!ALLOWED_EXTENSIONS.includes(normalizedExt as AllowedExtension)) {
    return {
      valid: false,
      error: `Format ".${rawExt || 'tidak diketahui'}" pada file "${rawName}" tidak didukung. Hanya format PDF, DOCX, XLSX, dan JPG yang diizinkan.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `File "${rawName}" kosong (0 byte) dan tidak dapat diunggah.`,
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Ukuran file "${rawName}" (${formatBytes(file.size)}) melebihi batas maksimal 25 MB.`,
    };
  }

  const ext = normalizedExt as AllowedExtension;
  return {
    valid: true,
    extension: ext,
    mimeType: EXTENSION_TO_MIME[ext],
  };
}

export function getExtensionLabel(ext: AllowedExtension): string {
  return ext.toUpperCase();
}
