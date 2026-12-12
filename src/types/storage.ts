import { Timestamp } from 'firebase/firestore';

export type AllowedExtension = 'pdf' | 'docx' | 'xlsx' | 'jpg';

export type StorageProvider = 'firebase-storage' | 'inline-sample';

export type UserRole = 'mahasiswa' | 'dosen' | 'staf';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Bucket {
  id: string;
  name: string;
  description: string;
  itemCount: number;
  totalSizeBytes: number;
  isDefault: boolean;
  createdByUid?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Folder {
  id: string;
  name: string;
  bucketId: string;
  parentFolderId: string;
  path: string;
  createdByUid?: string;
  createdAt?: Timestamp | null;
}

export interface AcademicFile {
  id: string;
  name: string;
  nameLower: string;
  bucketId: string;
  bucketName: string;
  folderId: string;
  folderPath: string;
  sizeBytes: number;
  extension: AllowedExtension;
  mimeType: string;
  storagePath: string;
  downloadUrl: string;
  storageProvider: StorageProvider;
  createdByUid?: string;
  uploadedByName?: string;
  uploadedAt?: Timestamp | null;
}

export interface UploadProgressItem {
  id: string;
  fileName: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  errorMessage?: string;
}

export type ActiveTab = 'storage' | 'search' | 'guide';

export type FormatFilter = 'all' | AllowedExtension;
