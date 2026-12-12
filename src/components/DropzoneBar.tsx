import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, UploadCloud } from 'lucide-react';
import { validateAcademicFile } from '../lib/formatters';
import { Bucket, UploadProgressItem } from '../types/storage';

interface DropzoneBarProps {
  activeBucket: Bucket | null;
  currentFolderPath: string;
  uploads: UploadProgressItem[];
  validationErrors: string[];
  storageWarning: string | null;
  onClearErrors: () => void;
  onDismissStorageWarning: () => void;
  onFilesSelected: (files: File[]) => void;
  onOpenGuide: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const DropzoneBar: React.FC<DropzoneBarProps> = ({
  activeBucket,
  currentFolderPath,
  uploads,
  validationErrors,
  storageWarning,
  onClearErrors,
  onDismissStorageWarning,
  onFilesSelected,
  onOpenGuide,
  fileInputRef,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  if (!activeBucket) return null;

  const handleIncomingFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onFilesSelected(Array.from(fileList));
  };

  return (
    <div className="space-y-2.5">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
        className="hidden"
        onChange={(e) => {
          handleIncomingFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div
        onDragEnter={(e) => {
          e.preventDefault();
          dragDepthRef.current += 1;
          setIsDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          dragDepthRef.current -= 1;
          if (dragDepthRef.current <= 0) {
            dragDepthRef.current = 0;
            setIsDragging(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          dragDepthRef.current = 0;
          setIsDragging(false);
          handleIncomingFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl border border-dashed transition-colors ${
          isDragging
            ? 'border-emerald-500 bg-emerald-950/35'
            : 'border-slate-700 bg-[#121826] hover:border-slate-600'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#0B0F17] border border-slate-800 flex items-center justify-center shrink-0">
            <UploadCloud className={`w-4 h-4 ${isDragging ? 'text-emerald-400' : 'text-slate-400'}`} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-100">
              {isDragging
                ? 'Lepaskan file untuk mengunggah ke folder aktif'
                : 'Seret & lepas dokumen ke area ini untuk mengunggah'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              Format didukung: PDF, DOCX, XLSX, JPG (maks. 25 MB) · Tujuan:{' '}
              <span className="font-mono text-emerald-300">
                {activeBucket.name}
                {currentFolderPath === '/' ? '' : currentFolderPath}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UploadCloud className="w-3.5 h-3.5" />
          Unggah file
        </button>
      </div>

      {/* Pesan Validasi Format / Ukuran */}
      {validationErrors.length > 0 && (
        <div className="flex items-start justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-red-950/50 border border-red-800/70 text-red-200 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              {validationErrors.map((err, idx) => (
                <p key={idx} className="leading-relaxed">
                  {err}
                </p>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={onClearErrors}
            className="text-xs font-medium text-red-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Peringatan Konfigurasi Firebase Storage */}
      {storageWarning && (
        <div className="flex items-start justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-amber-950/45 border border-amber-700/60 text-amber-200 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="leading-relaxed">{storageWarning}</p>
              <button
                type="button"
                onClick={onOpenGuide}
                className="font-semibold text-amber-300 underline cursor-pointer"
              >
                Buka Panduan Setup Firebase Storage & Rules
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissStorageWarning}
            className="text-xs font-medium text-amber-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Progres Unggahan Aktif */}
      {uploads.length > 0 && (
        <div className="bg-[#121826] border border-slate-800 rounded-lg divide-y divide-slate-800">
          {uploads.map((item) => (
            <div key={item.id} className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {item.status === 'done' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : item.status === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                ) : (
                  <div className="w-3.5 h-3.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin shrink-0" />
                )}
                <span className="font-medium text-slate-100 truncate">{item.fileName}</span>
                {item.errorMessage && (
                  <span className="text-red-300 truncate">— {item.errorMessage}</span>
                )}
              </div>
              <span className="font-mono tabular-nums text-slate-400 shrink-0">
                {item.status === 'done'
                  ? 'Selesai'
                  : item.status === 'error'
                  ? 'Gagal'
                  : `${item.progress}%`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export { validateAcademicFile };
