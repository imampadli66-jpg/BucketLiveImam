import React from 'react';
import { Database, HardDrive, LogOut, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { formatBytes, SIMULATED_QUOTA_BYTES } from '../lib/formatters';
import { Bucket, UserProfile } from '../types/storage';

interface BucketSidebarProps {
  buckets: Bucket[];
  activeBucketId: string | null;
  totalFilesCount: number;
  totalUsedBytes: number;
  isLoading: boolean;
  isSeeding: boolean;
  seedStatusText: string;
  mobileOpen: boolean;
  userProfile: UserProfile | null;
  onCloseMobile: () => void;
  onSelectBucket: (bucketId: string) => void;
  onOpenCreateBucket: () => void;
  onRequestDeleteBucket: (bucket: Bucket) => void;
  onSeedDefaults: () => void;
  onLogout: () => void;
}

export const BucketSidebar: React.FC<BucketSidebarProps> = ({
  buckets,
  activeBucketId,
  totalFilesCount,
  totalUsedBytes,
  isLoading,
  isSeeding,
  seedStatusText,
  mobileOpen,
  userProfile,
  onCloseMobile,
  onSelectBucket,
  onOpenCreateBucket,
  onRequestDeleteBucket,
  onSeedDefaults,
  onLogout,
}) => {
  const usagePercent = Math.min(100, (totalUsedBytes / SIMULATED_QUOTA_BYTES) * 100);
  const hasAllFiveDefaults = [
    'bucket-akademik',
    'bucket-dosen',
    'bucket-materi',
    'bucket-administrasi',
    'bucket-arsip',
  ].every((id) => buckets.some((b) => b.id === id));

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#101622] border-r border-slate-800 w-72 select-none">
      {/* Header Sidebar */}
      <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Database className="w-4 h-4 text-emerald-400 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-100 truncate">Daftar Bucket</h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCreateBucket}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Buat bucket
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup panel bucket"
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tombol Inisialisasi Cepat jika 5 bucket utama belum lengkap */}
      {!isLoading && (!hasAllFiveDefaults || totalFilesCount === 0) && (
        <div className="px-4 py-3 border-b border-slate-800 bg-[#0D121C]">
          <button
            type="button"
            disabled={isSeeding}
            onClick={onSeedDefaults}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-700/50 rounded-md transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isSeeding ? 'Menginisialisasi...' : 'Inisialisasi 5 Bucket & Contoh'}
            </span>
          </button>
          {isSeeding && seedStatusText && (
            <p className="mt-1.5 text-[11px] text-slate-400 truncate">{seedStatusText}</p>
          )}
        </div>
      )}

      {/* Daftar Bucket */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {isLoading ? (
          <div className="space-y-2 px-1.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-800/70 animate-pulse" />
            ))}
          </div>
        ) : buckets.length === 0 ? (
          <div className="px-3 py-6 text-center space-y-2">
            <p className="text-xs text-slate-400 leading-relaxed">
              Belum ada bucket tersimpan. Buat bucket baru atau gunakan tombol inisialisasi di atas.
            </p>
          </div>
        ) : (
          buckets.map((bucket) => {
            const isActive = bucket.id === activeBucketId;
            return (
              <div
                key={bucket.id}
                className={`group flex items-start justify-between gap-2 px-3 py-2.5 rounded-lg transition-colors border ${
                  isActive
                    ? 'bg-emerald-950/50 border-emerald-600/50 text-white'
                    : 'bg-transparent border-transparent hover:bg-slate-800/50 hover:border-slate-800 text-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectBucket(bucket.id);
                    onCloseMobile();
                  }}
                  className="flex-1 text-left min-w-0 cursor-pointer focus-visible:outline-none"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-mono text-xs font-semibold truncate ${
                        isActive ? 'text-emerald-300' : 'text-slate-100'
                      }`}
                    >
                      {bucket.name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{bucket.description}</p>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>{bucket.itemCount ?? 0} item</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(bucket.totalSizeBytes ?? 0)}</span>
                  </div>
                </button>
                <button
                  type="button"
                  title={`Hapus bucket ${bucket.name}`}
                  aria-label={`Hapus bucket ${bucket.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRequestDeleteBucket(bucket);
                  }}
                  className="opacity-70 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-950/60 rounded transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Ringkasan Kapasitas Terpakai di Bagian Bawah */}
      <div className="px-4 py-3.5 border-t border-slate-800 bg-[#0D121C] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
            <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
            Total Kapasitas Terpakai
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${Math.max(usagePercent, totalUsedBytes > 0 ? 2 : 0)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
          <span>{formatBytes(totalUsedBytes)} / 1,0 GB</span>
          <span>
            {buckets.length} bucket · {totalFilesCount} file
          </span>
        </div>
      </div>

      {/* Info Pengguna Aktif & Keluar */}
      {userProfile && (
        <div className="px-4 py-3 border-t border-slate-800 bg-[#101622] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-100 truncate">{userProfile.displayName}</p>
            <p className="text-[11px] text-slate-400 truncate capitalize">
              {userProfile.role} · {userProfile.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Keluar dari akun"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:text-red-300 hover:bg-red-950/60 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-full">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
