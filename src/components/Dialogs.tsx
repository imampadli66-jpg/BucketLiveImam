import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import {
  formatBytes,
  formatTimestamp,
  isValidBucketName,
  isValidFolderName,
  sanitizeBucketName,
} from '../lib/formatters';
import { resolveFilePreviewUrl } from '../services/storageService';
import { AcademicFile, Bucket, Folder } from '../types/storage';

interface CreateBucketModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (name: string, description: string) => Promise<void>;
}

export const CreateBucketModal: React.FC<CreateBucketModalProps> = ({ open, onClose, onSubmit }) => {
  const [rawName, setRawName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const sanitized = sanitizeBucketName(rawName);
  const valid = isValidBucketName(sanitized);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!valid) {
      setError('Nama bucket harus 3–63 karakter (huruf kecil, angka, atau tanda hubung).');
      return;
    }
    if (!description.trim()) {
      setError('Deskripsi fungsi bucket wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(sanitized, description.trim());
      setRawName('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat bucket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="bg-[#121826] border border-slate-800 rounded-xl w-full max-w-md shadow-2xl text-slate-100">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Buat Bucket Baru</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="bucket-name-input" className="block text-xs font-medium text-slate-300">
              Nama Bucket
            </label>
            <input
              id="bucket-name-input"
              type="text"
              value={rawName}
              onChange={(e) => setRawName(e.target.value)}
              placeholder="contoh: bucket-penelitian"
              className="w-full px-3 py-2 text-sm font-mono bg-[#0B0F17] text-slate-100 placeholder:text-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
              autoFocus
            />
            {rawName && (
              <p className="text-[11px] text-slate-400">
                Slug tersimpan: <span className="font-mono text-emerald-300">{sanitized || '-'}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bucket-desc-input" className="block text-xs font-medium text-slate-300">
              Fungsi / Deskripsi Bucket
            </label>
            <input
              id="bucket-desc-input"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="contoh: Penyimpanan proposal & laporan penelitian"
              maxLength={200}
              className="w-full px-3 py-2 text-sm bg-[#0B0F17] text-slate-100 placeholder:text-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
            />
          </div>

          {error && (
            <p className="text-xs text-red-200 bg-red-950/50 border border-red-800/70 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 bg-[#0B0F17] border border-slate-700 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Buat bucket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CreateFolderModalProps {
  open: boolean;
  bucketName: string;
  parentPath: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

export const CreateFolderModal: React.FC<CreateFolderModalProps> = ({
  open,
  bucketName,
  parentPath,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidFolderName(name)) {
      setError('Nama folder hanya boleh menggunakan huruf, angka, spasi, garis bawah (_), atau tanda hubung (-).');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(name.trim());
      setName('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat folder.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="bg-[#121826] border border-slate-800 rounded-xl w-full max-w-md shadow-2xl text-slate-100">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Buat Folder Baru</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-400">
            Lokasi induk:{' '}
            <span className="font-mono text-emerald-300">
              {bucketName}
              {parentPath === '/' ? '' : parentPath}
            </span>
          </p>
          <div className="space-y-1.5">
            <label htmlFor="folder-name-input" className="block text-xs font-medium text-slate-300">
              Nama Folder
            </label>
            <input
              id="folder-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="contoh: Semester_Genap_2026"
              maxLength={80}
              className="w-full px-3 py-2 text-sm bg-[#0B0F17] text-slate-100 placeholder:text-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
              autoFocus
            />
          </div>

          {error && (
            <p className="text-xs text-red-200 bg-red-950/50 border border-red-800/70 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 bg-[#0B0F17] border border-slate-700 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Membuat...' : 'Folder baru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export type DeleteTarget =
  | { type: 'bucket'; item: Bucket }
  | { type: 'folder'; item: Folder }
  | { type: 'file'; item: AcademicFile }
  | null;

interface ConfirmDeleteModalProps {
  target: DeleteTarget;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({ target, onClose, onConfirm }) => {
  const [deleting, setDeleting] = useState(false);

  if (!target) return null;

  const titleMap = {
    bucket: 'Konfirmasi Hapus Bucket',
    folder: 'Konfirmasi Hapus Folder',
    file: 'Konfirmasi Hapus File',
  };

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="bg-[#121826] border border-slate-800 rounded-xl w-full max-w-md shadow-2xl text-slate-100">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-red-400">
            <AlertTriangle className="w-4 h-4" />
            <h3 className="text-sm font-semibold">{titleMap[target.type]}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          {target.type === 'bucket' && (
            <p className="text-xs text-slate-300 leading-relaxed">
              Anda akan menghapus bucket{' '}
              <span className="font-mono font-semibold text-white">{target.item.name}</span> beserta seluruh folder
              dan <span className="font-semibold text-white">{target.item.itemCount} file</span> (
              {formatBytes(target.item.totalSizeBytes)}) di dalamnya secara permanen.
            </p>
          )}
          {target.type === 'folder' && (
            <p className="text-xs text-slate-300 leading-relaxed">
              Anda akan menghapus folder{' '}
              <span className="font-mono font-semibold text-white">{target.item.path}</span> beserta seluruh sub-folder
              dan file yang ada di dalamnya.
            </p>
          )}
          {target.type === 'file' && (
            <p className="text-xs text-slate-300 leading-relaxed">
              Anda akan menghapus dokumen <span className="font-semibold text-white">{target.item.name}</span> (
              {formatBytes(target.item.sizeBytes)}) dari Firebase Storage dan Cloud Firestore.
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 bg-[#0B0F17] border border-slate-700 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirm}
              className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-500 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Menghapus...' : target.type === 'bucket' ? 'Hapus bucket' : 'Hapus permanen'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface FilePreviewModalProps {
  file: AcademicFile | null;
  onClose: () => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({ file, onClose }) => {
  const [resolvedUrl, setResolvedUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!file) {
      setResolvedUrl('');
      return;
    }
    void resolveFilePreviewUrl(file).then((url) => {
      if (active) setResolvedUrl(url);
    });
    return () => {
      active = false;
    };
  }, [file]);

  if (!file) return null;

  const hasUrl =
    resolvedUrl.startsWith('http') || resolvedUrl.startsWith('data:') || resolvedUrl.startsWith('blob:');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="bg-[#121826] border border-slate-800 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">{file.name}</h3>
            <p className="text-xs text-slate-400 font-mono truncate mt-0.5">
              {file.bucketName}
              {file.folderPath === '/' ? '' : file.folderPath} · {file.extension.toUpperCase()} ·{' '}
              {formatBytes(file.sizeBytes)}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {hasUrl && (
              <a
                href={resolvedUrl}
                download={file.name}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="p-1.5 text-slate-400 hover:text-white rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#0B0F17] p-5">
          {file.extension === 'jpg' && hasUrl ? (
            <div className="flex justify-center">
              <img
                src={resolvedUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] rounded-lg border border-slate-800 object-contain bg-[#121826]"
              />
            </div>
          ) : file.extension === 'pdf' && hasUrl ? (
            <iframe
              title={file.name}
              src={resolvedUrl}
              className="w-full h-[65vh] rounded-lg border border-slate-800 bg-white"
            />
          ) : (
            <div className="bg-[#121826] border border-slate-800 rounded-lg p-6 max-w-xl mx-auto space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#0B0F17] border border-slate-800 flex items-center justify-center">
                  {file.extension === 'xlsx' ? (
                    <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                  ) : file.extension === 'jpg' ? (
                    <ImageIcon className="w-5 h-5 text-amber-400" />
                  ) : (
                    <FileText className="w-5 h-5 text-sky-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{file.name}</p>
                  <p className="text-xs text-slate-400">
                    Dokumen {file.extension.toUpperCase()} siap diunduh untuk dibuka di aplikasi pengolah dokumen.
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800 text-xs">
                <div>
                  <dt className="text-slate-500">Bucket</dt>
                  <dd className="font-mono text-slate-200 mt-0.5">{file.bucketName}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Folder</dt>
                  <dd className="font-mono text-slate-200 mt-0.5">{file.folderPath}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Tipe MIME</dt>
                  <dd className="font-mono text-slate-300 break-all mt-0.5">{file.mimeType}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Waktu Unggah</dt>
                  <dd className="font-mono text-slate-200 mt-0.5">{formatTimestamp(file.uploadedAt)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Jalur Firebase Storage</dt>
                  <dd className="font-mono text-slate-300 break-all mt-0.5">{file.storagePath}</dd>
                </div>
              </dl>

              {hasUrl && (
                <div className="pt-2">
                  <a
                    href={resolvedUrl}
                    download={file.name}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Unduh Dokumen Asli
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
