import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import {
  isValidBucketName,
  isValidFolderName,
  sanitizeBucketName,
  validateAcademicFile,
} from '../lib/formatters';
import {
  createSampleFileObject,
  DEFAULT_BUCKETS,
  SAMPLE_FILES_SEED,
} from '../lib/sampleFiles';
import { AcademicFile, Bucket, Folder } from '../types/storage';

export class StoragePermissionError extends Error {
  code = 'STORAGE_NOT_CONFIGURED';
  constructor(message: string) {
    super(message);
    this.name = 'StoragePermissionError';
  }
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function subscribeBuckets(
  onData: (buckets: Bucket[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'buckets';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: Bucket[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Bucket, 'id'>),
      }));
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribeFolders(
  bucketId: string,
  onData: (folders: Folder[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'folders';
  const q = query(collection(db, path), where('bucketId', '==', bucketId), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      const items: Folder[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Folder, 'id'>),
      }));
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribeAllFiles(
  onData: (files: AcademicFile[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'files';
  const q = query(collection(db, path), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const items: AcademicFile[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AcademicFile, 'id'>),
      }));
      items.sort((a, b) => {
        const ta = a.uploadedAt?.toMillis?.() ?? 0;
        const tb = b.uploadedAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function createBucket(rawName: string, rawDescription: string, isDefault = false): Promise<Bucket> {
  const name = sanitizeBucketName(rawName);
  const description = rawDescription.trim();

  if (!isValidBucketName(name)) {
    throw new Error(
      'Nama bucket harus terdiri dari 3–63 karakter huruf kecil, angka, atau tanda hubung (contoh: bucket-laboratorium).'
    );
  }
  if (description.length < 1 || description.length > 200) {
    throw new Error('Deskripsi bucket wajib diisi (1–200 karakter).');
  }

  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Silakan masuk terlebih dahulu untuk membuat bucket.');
  }

  const bucketPath = `buckets/${name}`;
  try {
    const existingSnap = await getDocs(query(collection(db, 'buckets'), where('name', '==', name), limit(1)));
    if (!existingSnap.empty) {
      throw new Error(`Bucket "${name}" sudah terdaftar. Gunakan nama lain.`);
    }

    await setDoc(doc(db, 'buckets', name), {
      name,
      description,
      itemCount: 0,
      totalSizeBytes: 0,
      isDefault,
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: name,
      name,
      description,
      itemCount: 0,
      totalSizeBytes: 0,
      isDefault,
      createdByUid: uid,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('sudah terdaftar')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, bucketPath);
  }
}

export async function deleteBucketCascade(bucket: Bucket): Promise<void> {
  try {
    // 1. Hapus seluruh file milik bucket ini (Storage + Firestore)
    const filesSnap = await getDocs(query(collection(db, 'files'), where('bucketId', '==', bucket.id), limit(500)));
    for (const fileDoc of filesSnap.docs) {
      const fileData = fileDoc.data() as AcademicFile;
      if (fileData.storageProvider === 'firebase-storage' && fileData.storagePath) {
        try {
          await deleteObject(ref(storage, fileData.storagePath));
        } catch (storageErr) {
          console.warn('Objek Storage sudah tidak ada atau dilewati:', storageErr);
        }
      }
    }

    // Batch delete files & folders docs (<= 450 per batch)
    const foldersSnap = await getDocs(query(collection(db, 'folders'), where('bucketId', '==', bucket.id), limit(500)));
    const allRefs = [
      ...filesSnap.docs.map((d) => d.ref),
      ...foldersSnap.docs.map((d) => d.ref),
      doc(db, 'buckets', bucket.id),
    ];

    for (let i = 0; i < allRefs.length; i += 400) {
      const batch = writeBatch(db);
      for (const refDoc of allRefs.slice(i, i + 400)) {
        batch.delete(refDoc);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `buckets/${bucket.id}`);
  }
}

export async function createFolder(
  bucketId: string,
  parentFolderId: string,
  parentPath: string,
  rawName: string
): Promise<Folder> {
  const name = rawName.trim();
  if (!isValidFolderName(name)) {
    throw new Error(
      'Nama folder hanya boleh berisi huruf, angka, spasi, garis bawah (_), atau tanda hubung (-) maksimal 80 karakter.'
    );
  }

  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Silakan masuk terlebih dahulu untuk membuat folder.');
  }

  const normalizedParent = parentPath === '/' ? '' : parentPath.replace(/\/+$/, '');
  const fullPath = `${normalizedParent}/${name}`.slice(0, 300);
  const folderId = makeDocId('fld');

  try {
    const existingSnap = await getDocs(
      query(
        collection(db, 'folders'),
        where('bucketId', '==', bucketId),
        where('parentFolderId', '==', parentFolderId),
        limit(200)
      )
    );
    const duplicate = existingSnap.docs.some(
      (d) => (d.data().name as string).toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Folder "${name}" sudah ada di lokasi ini.`);
    }

    await setDoc(doc(db, 'folders', folderId), {
      name,
      bucketId,
      parentFolderId,
      path: fullPath,
      createdByUid: uid,
      createdAt: serverTimestamp(),
    });

    return {
      id: folderId,
      name,
      bucketId,
      parentFolderId,
      path: fullPath,
      createdByUid: uid,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('sudah ada')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `folders/${folderId}`);
  }
}

export async function deleteFolderCascade(bucket: Bucket, folder: Folder): Promise<void> {
  try {
    const allFoldersSnap = await getDocs(
      query(collection(db, 'folders'), where('bucketId', '==', bucket.id), limit(500))
    );
    const targetPrefix = `${folder.path}/`;
    const foldersToDelete = allFoldersSnap.docs.filter((d) => {
      const p = d.data().path as string;
      return d.id === folder.id || p.startsWith(targetPrefix);
    });
    const folderIdsSet = new Set(foldersToDelete.map((d) => d.id));

    const bucketFilesSnap = await getDocs(
      query(collection(db, 'files'), where('bucketId', '==', bucket.id), limit(500))
    );
    const filesToDelete = bucketFilesSnap.docs.filter((d) => folderIdsSet.has(d.data().folderId as string));

    let removedBytes = 0;
    for (const fileDoc of filesToDelete) {
      const f = fileDoc.data() as AcademicFile;
      removedBytes += f.sizeBytes || 0;
      if (f.storageProvider === 'firebase-storage' && f.storagePath) {
        try {
          await deleteObject(ref(storage, f.storagePath));
        } catch (err) {
          console.warn('Gagal menghapus objek Storage:', err);
        }
      }
    }

    const batch = writeBatch(db);
    foldersToDelete.forEach((d) => batch.delete(d.ref));
    filesToDelete.forEach((d) => batch.delete(d.ref));
    await batch.commit();

    if (filesToDelete.length > 0) {
      await adjustBucketStats(bucket.id, -filesToDelete.length, -removedBytes);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `folders/${folder.id}`);
  }
}

async function adjustBucketStats(bucketId: string, countDelta: number, sizeDelta: number): Promise<void> {
  const bucketRef = doc(db, 'buckets', bucketId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(bucketRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const nextCount = Math.max(0, (Number(data.itemCount) || 0) + countDelta);
    const nextSize = Math.max(0, (Number(data.totalSizeBytes) || 0) + sizeDelta);
    tx.update(bucketRef, {
      itemCount: nextCount,
      totalSizeBytes: nextSize,
      updatedAt: serverTimestamp(),
    });
  });
}

const LOCAL_BLOB_DB = 'edubucket_local_blobs';
const LOCAL_BLOB_STORE = 'files';
const memoryBlobUrlMap = new Map<string, string>();

function openBlobDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(LOCAL_BLOB_DB, 1);
    req.onupgradeneeded = () => {
      const dbInstance = req.result;
      if (!dbInstance.objectStoreNames.contains(LOCAL_BLOB_STORE)) {
        dbInstance.createObjectStore(LOCAL_BLOB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function saveLocalFileBlob(storagePath: string, blob: Blob): Promise<void> {
  const objectUrl = URL.createObjectURL(blob);
  memoryBlobUrlMap.set(storagePath, objectUrl);
  const idb = await openBlobDb();
  if (!idb) return;
  await new Promise<void>((resolve) => {
    const tx = idb.transaction(LOCAL_BLOB_STORE, 'readwrite');
    tx.objectStore(LOCAL_BLOB_STORE).put(blob, storagePath);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

async function deleteLocalFileBlob(storagePath: string): Promise<void> {
  const existingUrl = memoryBlobUrlMap.get(storagePath);
  if (existingUrl) {
    URL.revokeObjectURL(existingUrl);
    memoryBlobUrlMap.delete(storagePath);
  }
  const idb = await openBlobDb();
  if (!idb) return;
  await new Promise<void>((resolve) => {
    const tx = idb.transaction(LOCAL_BLOB_STORE, 'readwrite');
    tx.objectStore(LOCAL_BLOB_STORE).delete(storagePath);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function resolveFilePreviewUrl(file: AcademicFile): Promise<string> {
  if (file.downloadUrl.startsWith('http') || file.downloadUrl.startsWith('data:')) {
    return file.downloadUrl;
  }
  const cached = memoryBlobUrlMap.get(file.storagePath);
  if (cached) return cached;

  const idb = await openBlobDb();
  if (idb) {
    const storedBlob = await new Promise<Blob | null>((resolve) => {
      const tx = idb.transaction(LOCAL_BLOB_STORE, 'readonly');
      const req = tx.objectStore(LOCAL_BLOB_STORE).get(file.storagePath);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => resolve(null);
    });
    if (storedBlob) {
      const url = URL.createObjectURL(storedBlob);
      memoryBlobUrlMap.set(file.storagePath, url);
      return url;
    }
  }

  // Jika merupakan dokumen contoh bawaan, buat ulang Blob validnya agar pratinjau/unduh tetap berfungsi
  const sampleSeed = SAMPLE_FILES_SEED.find(
    (s) => s.bucketId === file.bucketId && s.fileName === file.name
  );
  if (sampleSeed) {
    const sampleFile = await createSampleFileObject(sampleSeed);
    const url = URL.createObjectURL(sampleFile);
    memoryBlobUrlMap.set(file.storagePath, url);
    return url;
  }

  return '';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Gagal membaca berkas lokal.'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadAcademicFile(params: {
  bucket: Bucket;
  folderId: string;
  folderPath: string;
  file: File;
  onProgress?: (percent: number) => void;
  allowSimulationFallback?: boolean;
  skipStorageAttempt?: boolean;
}): Promise<{ file: AcademicFile; usedSimulationFallback: boolean }> {
  const {
    bucket,
    folderId,
    folderPath,
    file,
    onProgress,
    allowSimulationFallback = false,
    skipStorageAttempt = false,
  } = params;
  const validation = validateAcademicFile(file);
  if (!validation.valid || !validation.extension || !validation.mimeType) {
    throw new Error(validation.error || 'File tidak valid.');
  }

  const safeName = file.name.trim().slice(0, 180);
  const cleanStorageSegment = safeName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const folderPrefix = folderPath === '/' ? '' : `${folderPath.replace(/^\/+/, '')}/`;
  const storagePath = `buckets/${bucket.name}/${folderPrefix}${Date.now()}_${cleanStorageSegment}`.slice(0, 400);
  const fileId = makeDocId('fil');

  let downloadUrl = '';
  let storageProvider: 'firebase-storage' | 'inline-sample' = 'firebase-storage';
  let usedSimulationFallback = false;

  const fallbackSaveLocal = async () => {
    await saveLocalFileBlob(storagePath, file);
    if (file.size <= 700) {
      const dataUrl = await blobToDataUrl(file);
      downloadUrl = dataUrl.length <= 980 ? dataUrl : `simulated://edubucket/${encodeURIComponent(storagePath)}`;
    } else {
      downloadUrl = `simulated://edubucket/${encodeURIComponent(storagePath)}`;
    }
    storageProvider = 'inline-sample';
    usedSimulationFallback = true;
    onProgress?.(100);
  };

  if (skipStorageAttempt && allowSimulationFallback) {
    await fallbackSaveLocal();
  } else {
    try {
      const storageRef = ref(storage, storagePath);
      const uploadTask = uploadBytesResumable(storageRef, file, {
        contentType: validation.mimeType,
      });

      await new Promise<void>((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            if (snapshot.totalBytes > 0 && onProgress) {
              const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
              onProgress(pct);
            }
          },
          (error) => reject(error),
          () => resolve()
        );
      });

      downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
    } catch (storageErr) {
      const msg = storageErr instanceof Error ? storageErr.message : String(storageErr);
      const isStorageBlocked =
        msg.includes('storage/unauthorized') ||
        msg.includes('storage/unknown') ||
        msg.includes('storage/bucket-not-found') ||
        msg.includes('storage/retry-limit-exceeded') ||
        msg.includes('CORS') ||
        msg.includes('network');

      if (allowSimulationFallback) {
        await fallbackSaveLocal();
      } else if (isStorageBlocked) {
        throw new StoragePermissionError(
          `Unggah ke Firebase Storage gagal (${msg}). Pastikan layanan Firebase Storage sudah diaktifkan dan aturan storage.rules telah diterapkan di Firebase Console.`
        );
      } else {
        throw new Error(`Gagal mengunggah ke Firebase Storage: ${msg}`);
      }
    }
  }

  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Silakan masuk terlebih dahulu untuk mengunggah file.');
  }
  const uploaderName = (
    auth.currentUser?.displayName ||
    auth.currentUser?.email?.split('@')[0] ||
    'Pengguna Akademik'
  ).slice(0, 100);

  const filePayload = {
    name: safeName,
    nameLower: safeName.toLowerCase(),
    bucketId: bucket.id,
    bucketName: bucket.name,
    folderId,
    folderPath: folderPath || '/',
    sizeBytes: file.size,
    extension: validation.extension,
    mimeType: validation.mimeType,
    storagePath,
    downloadUrl,
    storageProvider,
    createdByUid: uid,
    uploadedByName: uploaderName,
    uploadedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'files', fileId), filePayload);
    await adjustBucketStats(bucket.id, 1, file.size);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `files/${fileId}`);
  }

  return {
    usedSimulationFallback,
    file: {
      id: fileId,
      name: safeName,
      nameLower: safeName.toLowerCase(),
      bucketId: bucket.id,
      bucketName: bucket.name,
      folderId,
      folderPath: folderPath || '/',
      sizeBytes: file.size,
      extension: validation.extension,
      mimeType: validation.mimeType,
      storagePath,
      downloadUrl,
      storageProvider,
      createdByUid: uid,
      uploadedByName: uploaderName,
    },
  };
}

export async function deleteAcademicFile(file: AcademicFile): Promise<void> {
  try {
    if (file.storageProvider === 'firebase-storage' && file.storagePath) {
      try {
        await deleteObject(ref(storage, file.storagePath));
      } catch (err) {
        console.warn('Objek Storage tidak ditemukan saat penghapusan:', err);
      }
    } else if (file.storagePath) {
      await deleteLocalFileBlob(file.storagePath);
    }
    await deleteDoc(doc(db, 'files', file.id));
    await adjustBucketStats(file.bucketId, -1, -(file.sizeBytes || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `files/${file.id}`);
  }
}

export interface SeedResult {
  bucketsCreated: number;
  foldersCreated: number;
  filesUploaded: number;
  storageFallbackCount: number;
}

export async function seedAcademicEnvironment(
  onStatus?: (message: string) => void
): Promise<SeedResult> {
  let bucketsCreated = 0;
  let foldersCreated = 0;
  let filesUploaded = 0;
  let storageFallbackCount = 0;

  const existingBucketsSnap = await getDocs(query(collection(db, 'buckets'), limit(100)));
  const existingBucketMap = new Map<string, Bucket>();
  existingBucketsSnap.docs.forEach((d) => {
    existingBucketMap.set(d.id, { id: d.id, ...(d.data() as Omit<Bucket, 'id'>) });
  });

  // 1. Pastikan 5 bucket utama tersedia
  for (const seedBucket of DEFAULT_BUCKETS) {
    if (!existingBucketMap.has(seedBucket.id)) {
      onStatus?.(`Membuat bucket ${seedBucket.name}...`);
      const created = await createBucket(seedBucket.name, seedBucket.description, true);
      existingBucketMap.set(created.id, created);
      bucketsCreated++;
    }
  }

  // 2. Pastikan folder bawaan pada setiap bucket tersedia
  const folderLookup = new Map<string, Folder>(); // key: `${bucketId}::${folderName}`
  const existingFoldersSnap = await getDocs(query(collection(db, 'folders'), limit(500)));
  existingFoldersSnap.docs.forEach((d) => {
    const f = { id: d.id, ...(d.data() as Omit<Folder, 'id'>) };
    folderLookup.set(`${f.bucketId}::${f.name}`, f);
  });

  for (const seedBucket of DEFAULT_BUCKETS) {
    for (const folderName of seedBucket.folders) {
      const key = `${seedBucket.id}::${folderName}`;
      if (!folderLookup.has(key)) {
        onStatus?.(`Menyiapkan folder /${folderName} di ${seedBucket.name}...`);
        const createdFolder = await createFolder(seedBucket.id, '', '/', folderName);
        folderLookup.set(key, createdFolder);
        foldersCreated++;
      }
    }
  }

  // 3. Unggah minimal 3 file contoh per bucket (15 file) jika belum ada file di bucket tersebut
  const existingFilesSnap = await getDocs(query(collection(db, 'files'), limit(500)));
  const existingFileKeys = new Set(
    existingFilesSnap.docs.map((d) => `${d.data().bucketId}::${d.data().name}`)
  );

  let storageUnavailable = false;

  for (const sample of SAMPLE_FILES_SEED) {
    const key = `${sample.bucketId}::${sample.fileName}`;
    if (existingFileKeys.has(key)) continue;

    const bucket = existingBucketMap.get(sample.bucketId);
    const folder = folderLookup.get(`${sample.bucketId}::${sample.folderName}`);
    if (!bucket || !folder) continue;

    onStatus?.(`Mengunggah ${sample.fileName} ke ${bucket.name}...`);
    const fileObj = await createSampleFileObject(sample);
    const res = await uploadAcademicFile({
      bucket,
      folderId: folder.id,
      folderPath: folder.path,
      file: fileObj,
      allowSimulationFallback: true,
      skipStorageAttempt: storageUnavailable,
    });
    if (res.usedSimulationFallback) {
      storageUnavailable = true;
      storageFallbackCount++;
    }
    filesUploaded++;
  }

  return {
    bucketsCreated,
    foldersCreated,
    filesUploaded,
    storageFallbackCount,
  };
}
