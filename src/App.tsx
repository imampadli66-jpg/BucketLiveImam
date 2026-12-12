import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Folder as FolderIcon,
  FolderPlus,
  HardDrive,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  List as ListIcon,
  Menu,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BucketSidebar } from './components/BucketSidebar';
import {
  ConfirmDeleteModal,
  CreateBucketModal,
  CreateFolderModal,
  DeleteTarget,
  FilePreviewModal,
} from './components/Dialogs';
import { DropzoneBar, validateAcademicFile } from './components/DropzoneBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GuidePanel } from './components/GuidePanel';
import { auth } from './lib/firebase';
import { formatBytes, formatTimestamp } from './lib/formatters';
import { checkGoogleRedirectResult, ensureUserProfile, logoutUser } from './services/authService';
import {
  createBucket,
  createFolder,
  deleteAcademicFile,
  deleteBucketCascade,
  deleteFolderCascade,
  resolveFilePreviewUrl,
  seedAcademicEnvironment,
  subscribeAllFiles,
  subscribeBuckets,
  subscribeFolders,
  uploadAcademicFile,
} from './services/storageService';
import {
  AcademicFile,
  ActiveTab,
  Bucket,
  Folder,
  FormatFilter,
  UploadProgressItem,
  UserProfile,
} from './types/storage';

function renderFileIcon(extension: AcademicFile['extension']) {
  switch (extension) {
    case 'xlsx':
      return <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />;
    case 'jpg':
      return <ImageIcon className="w-4 h-4 text-amber-400 shrink-0" />;
    case 'docx':
      return <FileText className="w-4 h-4 text-sky-400 shrink-0" />;
    case 'pdf':
    default:
      return <FileText className="w-4 h-4 text-rose-400 shrink-0" />;
  }
}

function StorageWorkspace({
  userProfile,
  onLogout,
}: {
  userProfile: UserProfile | null;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('storage');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [allFiles, setAllFiles] = useState<AcademicFile[]>([]);

  const [activeBucketId, setActiveBucketId] = useState<string | null>(null);
  const [currentFolderId, setCurrentFolderId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAllBuckets, setSearchAllBuckets] = useState(false);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [globalBucketFilter, setGlobalBucketFilter] = useState<string>('all');

  const [bucketsLoading, setBucketsLoading] = useState(true);
  const [foldersLoading, setFoldersLoading] = useState(false);
  const [filesLoading, setFilesLoading] = useState(true);
  const [firestoreErrorMsg, setFirestoreErrorMsg] = useState<string | null>(null);

  const [isSeeding, setIsSeeding] = useState(false);
  const [seedStatusText, setSeedStatusText] = useState('');
  const [seedBanner, setSeedBanner] = useState<string | null>(null);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [createBucketOpen, setCreateBucketOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [previewFile, setPreviewFile] = useState<AcademicFile | null>(null);

  const [uploads, setUploads] = useState<UploadProgressItem[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Subscribe ke koleksi buckets & files
  useEffect(() => {
    const unsubBuckets = subscribeBuckets(
      (items) => {
        setBuckets(items);
        setBucketsLoading(false);
        setActiveBucketId((prev) => {
          if (prev && items.some((b) => b.id === prev)) return prev;
          return items[0]?.id ?? null;
        });
      },
      (err) => {
        setBucketsLoading(false);
        setFirestoreErrorMsg(err.message);
      }
    );

    const unsubFiles = subscribeAllFiles(
      (items) => {
        setAllFiles(items);
        setFilesLoading(false);
      },
      (err) => {
        setFilesLoading(false);
        setFirestoreErrorMsg(err.message);
      }
    );

    return () => {
      unsubBuckets();
      unsubFiles();
    };
  }, []);

  // Subscribe ke koleksi folders untuk bucket aktif
  useEffect(() => {
    if (!activeBucketId) {
      setFolders([]);
      setCurrentFolderId('');
      return;
    }
    setFoldersLoading(true);
    const unsub = subscribeFolders(
      activeBucketId,
      (items) => {
        setFolders(items);
        setFoldersLoading(false);
      },
      (err) => {
        setFoldersLoading(false);
        setFirestoreErrorMsg(err.message);
      }
    );
    return () => {
      unsub();
    };
  }, [activeBucketId]);

  const activeBucket = useMemo(
    () => buckets.find((b) => b.id === activeBucketId) ?? null,
    [buckets, activeBucketId]
  );

  // Hitung breadcrumb path dari currentFolderId
  const breadcrumbFolders = useMemo(() => {
    const chain: Folder[] = [];
    const folderMap = new Map(folders.map((f) => [f.id, f]));
    let cursor = currentFolderId;
    const visited = new Set<string>();
    while (cursor && folderMap.has(cursor) && !visited.has(cursor)) {
      visited.add(cursor);
      const fld = folderMap.get(cursor)!;
      chain.unshift(fld);
      cursor = fld.parentFolderId;
    }
    return chain;
  }, [folders, currentFolderId]);

  const currentFolder = breadcrumbFolders[breadcrumbFolders.length - 1] ?? null;
  const currentFolderPath = currentFolder ? currentFolder.path : '/';

  // Statistik keseluruhan & distribusi format
  const totalFilesCount = allFiles.length;
  const totalUsedBytes = useMemo(
    () => allFiles.reduce((acc, f) => acc + (f.sizeBytes || 0), 0),
    [allFiles]
  );

  const formatCounts = useMemo(() => {
    const counts = { pdf: 0, docx: 0, xlsx: 0, jpg: 0 };
    allFiles.forEach((f) => {
      if (f.extension in counts) {
        counts[f.extension] += 1;
      }
    });
    return counts;
  }, [allFiles]);

  // Sub-folder pada lokasi aktif
  const visibleFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q && searchAllBuckets) return [];
    return folders.filter((f) => {
      if (q) {
        return f.parentFolderId === currentFolderId && f.name.toLowerCase().includes(q);
      }
      return f.parentFolderId === currentFolderId;
    });
  }, [folders, currentFolderId, searchQuery, searchAllBuckets]);

  // File pada tampilan Penyimpanan (lokal folder atau pencarian lintas bucket)
  const visibleFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const isGlobalSearch = activeTab === 'search' || (q.length > 0 && searchAllBuckets);

    return allFiles.filter((file) => {
      if (formatFilter !== 'all' && file.extension !== formatFilter) {
        return false;
      }

      if (activeTab === 'search') {
        if (globalBucketFilter !== 'all' && file.bucketId !== globalBucketFilter) {
          return false;
        }
        return q === '' || file.nameLower.includes(q);
      }

      if (isGlobalSearch) {
        return file.nameLower.includes(q);
      }

      if (!activeBucketId || file.bucketId !== activeBucketId) {
        return false;
      }

      if (q.length > 0) {
        return file.nameLower.includes(q);
      }

      return (file.folderId || '') === currentFolderId;
    });
  }, [
    allFiles,
    activeTab,
    activeBucketId,
    currentFolderId,
    searchQuery,
    searchAllBuckets,
    formatFilter,
    globalBucketFilter,
  ]);

  const handleSelectBucket = (bucketId: string) => {
    setActiveBucketId(bucketId);
    setCurrentFolderId('');
    setActiveTab('storage');
    setValidationErrors([]);
  };

  const handleJumpToLocation = (bucketId: string, folderId: string) => {
    setActiveBucketId(bucketId);
    setCurrentFolderId(folderId || '');
    setSearchQuery('');
    setSearchAllBuckets(false);
    setActiveTab('storage');
  };

  const handleFilesSelected = async (incomingFiles: File[]) => {
    if (!activeBucket) return;
    setValidationErrors([]);
    setStorageWarning(null);

    const newErrors: string[] = [];
    const validFiles: File[] = [];

    for (const f of incomingFiles) {
      const check = validateAcademicFile(f);
      if (!check.valid) {
        newErrors.push(check.error || `File "${f.name}" tidak valid.`);
      } else {
        validFiles.push(f);
      }
    }

    if (newErrors.length > 0) {
      setValidationErrors(newErrors);
    }

    for (const file of validFiles) {
      const uploadId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setUploads((prev) => [{ id: uploadId, fileName: file.name, progress: 0, status: 'uploading' }, ...prev]);

      try {
        const res = await uploadAcademicFile({
          bucket: activeBucket,
          folderId: currentFolderId,
          folderPath: currentFolderPath,
          file,
          onProgress: (pct) => {
            setUploads((prev) =>
              prev.map((u) => (u.id === uploadId ? { ...u, progress: pct } : u))
            );
          },
          allowSimulationFallback: true,
        });

        if (res.usedSimulationFallback) {
          setStorageWarning(
            'Firebase Storage belum diaktifkan di Firebase Console — metadata file disimpan ke Cloud Firestore & berkas disimpan secara lokal di browser agar fitur pratinjau/unduh tetap berjalan.'
          );
        }

        setUploads((prev) =>
          prev.map((u) => (u.id === uploadId ? { ...u, progress: 100, status: 'done' } : u))
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal mengunggah file.';
        setUploads((prev) =>
          prev.map((u) => (u.id === uploadId ? { ...u, status: 'error', errorMessage: message } : u))
        );
      }
    }
  };

  const handleDownloadFile = async (file: AcademicFile) => {
    const url = await resolveFilePreviewUrl(file);
    if (!url) return;
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.name;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleSeedDefaults = async () => {
    setIsSeeding(true);
    setSeedBanner(null);
    setSeedStatusText('Menyiapkan struktur bucket akademik...');
    try {
      const result = await seedAcademicEnvironment((msg) => setSeedStatusText(msg));
      if (result.storageFallbackCount > 0) {
        setSeedBanner(
          `Inisialisasi selesai: ${result.bucketsCreated} bucket, ${result.foldersCreated} folder, dan ${result.filesUploaded} file contoh ditambahkan. (${result.storageFallbackCount} file disimpan sebagai metadata simulasi karena Firebase Storage Console belum mengaktifkan storage.rules).`
        );
      } else {
        setSeedBanner(
          `Inisialisasi selesai: ${result.bucketsCreated} bucket, ${result.foldersCreated} folder, dan ${result.filesUploaded} file contoh berhasil disimpan ke Firebase.`
        );
      }
    } catch (err) {
      setSeedBanner(
        `Gagal inisialisasi otomatis: ${err instanceof Error ? err.message : 'Periksa koneksi Firebase.'}`
      );
    } finally {
      setIsSeeding(false);
      setSeedStatusText('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'bucket') {
      await deleteBucketCascade(deleteTarget.item);
      if (activeBucketId === deleteTarget.item.id) {
        setActiveBucketId(null);
        setCurrentFolderId('');
      }
    } else if (deleteTarget.type === 'folder' && activeBucket) {
      await deleteFolderCascade(activeBucket, deleteTarget.item);
      if (currentFolderId === deleteTarget.item.id) {
        setCurrentFolderId(deleteTarget.item.parentFolderId || '');
      }
    } else if (deleteTarget.type === 'file') {
      await deleteAcademicFile(deleteTarget.item);
    }
  };

  const isGlobalSearchMode = activeTab === 'search' || (searchQuery.trim().length > 0 && searchAllBuckets);

  return (
    <div className="h-screen flex flex-col bg-[#0B0F17] text-slate-100 overflow-hidden">
      {/* Top Bar Contract: 3 Zona (Brand — Nav Links — 1 Primary CTA) */}
      <header className="h-14 bg-[#101622] border-b border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-8 shrink-0 z-20">
        {/* Zona 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Buka daftar bucket"
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
          >
            <Menu className="w-5 h-5" />
          </button>
          <a
            href="#penyimpanan"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('storage');
            }}
            className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            EduBucket Cloud
          </a>
        </div>

        {/* Zona 2: Navigasi Satu Baris */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('storage')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'storage'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            Penyimpanan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'search'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            Pencarian Global
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'guide'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            Panduan & Arsitektur
          </button>
        </nav>

        {/* Zona 3: 1 Primary CTA */}
        <div className="flex items-center shrink-0">
          {activeBucket ? (
            <button
              type="button"
              onClick={() => {
                setActiveTab('storage');
                setTimeout(() => fileInputRef.current?.click(), 50);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Unggah file
            </button>
          ) : (
            <button
              type="button"
              disabled={isSeeding}
              onClick={handleSeedDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Inisialisasi 5 Bucket
            </button>
          )}
        </div>
      </header>

      {/* Mobile Tab Switcher */}
      <div className="md:hidden bg-[#101622] border-b border-slate-800 px-4 py-2 flex items-center gap-4 text-xs font-medium overflow-x-auto shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('storage')}
          className={`whitespace-nowrap shrink-0 ${
            activeTab === 'storage' ? 'text-emerald-400 font-semibold' : 'text-slate-400'
          }`}
        >
          Penyimpanan
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('search')}
          className={`whitespace-nowrap shrink-0 ${
            activeTab === 'search' ? 'text-emerald-400 font-semibold' : 'text-slate-400'
          }`}
        >
          Pencarian Global
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('guide')}
          className={`whitespace-nowrap shrink-0 ${
            activeTab === 'guide' ? 'text-emerald-400 font-semibold' : 'text-slate-400'
          }`}
        >
          Panduan & Arsitektur
        </button>
      </div>

      {/* Main Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <BucketSidebar
          buckets={buckets}
          activeBucketId={activeBucketId}
          totalFilesCount={totalFilesCount}
          totalUsedBytes={totalUsedBytes}
          isLoading={bucketsLoading}
          isSeeding={isSeeding}
          seedStatusText={seedStatusText}
          mobileOpen={mobileSidebarOpen}
          userProfile={userProfile}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectBucket={handleSelectBucket}
          onOpenCreateBucket={() => setCreateBucketOpen(true)}
          onRequestDeleteBucket={(bucket) => setDeleteTarget({ type: 'bucket', item: bucket })}
          onSeedDefaults={handleSeedDefaults}
          onLogout={onLogout}
        />

        {activeTab === 'guide' ? (
          <GuidePanel />
        ) : (
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#0B0F17]">
            {/* Banner Error Firestore */}
            {firestoreErrorMsg && (
              <div className="mx-4 lg:mx-6 mt-4 px-4 py-2.5 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200 flex items-center justify-between gap-3 shrink-0">
                <span className="truncate">Kendala koneksi Firestore: {firestoreErrorMsg}</span>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="text-red-300 hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Muat ulang
                </button>
              </div>
            )}

            {/* Banner Status Inisialisasi */}
            {seedBanner && (
              <div className="mx-4 lg:mx-6 mt-4 px-4 py-2.5 rounded-lg bg-emerald-950/50 border border-emerald-700/60 text-xs text-emerald-200 flex items-center justify-between gap-3 shrink-0">
                <span>{seedBanner}</span>
                <button
                  type="button"
                  onClick={() => setSeedBanner(null)}
                  className="text-emerald-300 hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}

            {/* Toolbar Breadcrumb, Ringkasan & Pencarian */}
            <div className="px-4 lg:px-6 pt-4 pb-3 space-y-3 shrink-0">
              {/* Baris Ringkasan Distribusi Repositori (Tanpa Pill) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80 text-xs text-slate-400">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span className="text-slate-200 font-medium">{buckets.length} bucket</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-200 font-medium">{totalFilesCount} dokumen</span>
                  <span aria-hidden="true">·</span>
                  <span>PDF {formatCounts.pdf}</span>
                  <span aria-hidden="true">·</span>
                  <span>DOCX {formatCounts.docx}</span>
                  <span aria-hidden="true">·</span>
                  <span>XLSX {formatCounts.xlsx}</span>
                  <span aria-hidden="true">·</span>
                  <span>JPG {formatCounts.jpg}</span>
                </div>
                <span className="font-mono tabular-nums text-emerald-400">
                  Terpakai: {formatBytes(totalUsedBytes)}
                </span>
              </div>

              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                {/* Kiri: Breadcrumb / Judul Mode */}
                {activeTab === 'search' ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <Search className="w-4 h-4 text-emerald-400 shrink-0" />
                    <h1 className="font-display text-base font-semibold text-white">
                      Pencarian Dokumen Lintas Bucket
                    </h1>
                    <span className="text-xs text-slate-400 font-mono tabular-nums">
                      · {visibleFiles.length} hasil
                    </span>
                  </div>
                ) : activeBucket ? (
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0 text-sm">
                    <button
                      type="button"
                      onClick={() => setCurrentFolderId('')}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-[#121826] border border-transparent hover:border-slate-800 font-mono text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      <Home className="w-3.5 h-3.5 text-emerald-400" />
                      {activeBucket.name}
                    </button>

                    {breadcrumbFolders.map((folder, index) => {
                      const isLast = index === breadcrumbFolders.length - 1;
                      return (
                        <React.Fragment key={folder.id}>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                          <button
                            type="button"
                            onClick={() => setCurrentFolderId(folder.id)}
                            className={`px-2 py-1 rounded-md text-xs transition-colors cursor-pointer truncate max-w-[180px] ${
                              isLast
                                ? 'bg-[#121826] border border-slate-700 font-semibold text-emerald-300'
                                : 'text-slate-400 hover:text-white hover:bg-[#121826]'
                            }`}
                          >
                            {folder.name}
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-slate-300 font-medium">
                    <HardDrive className="w-4 h-4 text-emerald-400" />
                    <span>Pilih atau buat bucket untuk mulai mengelola dokumen</span>
                  </div>
                )}

                {/* Kanan: Tombol Aksi Folder & Hapus Bucket */}
                {activeTab === 'storage' && activeBucket && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setCreateFolderOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#121826] hover:bg-slate-800 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5 text-emerald-400" />
                      Folder baru
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'bucket', item: activeBucket })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-300 bg-[#121826] hover:bg-red-950/60 border border-red-900/60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus bucket
                    </button>
                  </div>
                )}
              </div>

              {/* Bar Pencarian, Filter & Pengalih Tampilan Tabel/Grid */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama..."
                    aria-label="Cari nama dokumen"
                    className="w-full pl-9 pr-8 py-2 text-xs bg-[#121826] text-slate-100 placeholder:text-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus kata kunci pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Scope Toggle pada mode Storage */}
                  {activeTab === 'storage' && (
                    <div className="flex items-center p-0.5 bg-[#121826] border border-slate-800 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setSearchAllBuckets(false)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          !searchAllBuckets
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Bucket ini
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchAllBuckets(true)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          searchAllBuckets
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Semua bucket
                      </button>
                    </div>
                  )}

                  {/* Dropdown filter bucket pada mode Pencarian Global */}
                  {activeTab === 'search' && (
                    <select
                      value={globalBucketFilter}
                      onChange={(e) => setGlobalBucketFilter(e.target.value)}
                      aria-label="Filter bucket"
                      className="px-2.5 py-1.5 text-xs bg-[#121826] border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="all">Semua bucket ({buckets.length})</option>
                      {buckets.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  )}

                  {/* Filter Format File */}
                  <div className="flex items-center p-0.5 bg-[#121826] border border-slate-800 rounded-lg">
                    {(['all', 'pdf', 'docx', 'xlsx', 'jpg'] as FormatFilter[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setFormatFilter(fmt)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          formatFilter === fmt
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {fmt === 'all' ? 'Semua' : fmt.toUpperCase()}
                      </button>
                    ))}
                  </div>

                  {/* Pengalih Tampilan Tabel / Grid Kartu */}
                  <div className="flex items-center p-0.5 bg-[#121826] border border-slate-800 rounded-lg">
                    <button
                      type="button"
                      title="Tampilan Tabel"
                      aria-label="Tampilan Tabel"
                      onClick={() => setViewMode('table')}
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        viewMode === 'table' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <ListIcon className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Tampilan Grid Kartu"
                      aria-label="Tampilan Grid Kartu"
                      onClick={() => setViewMode('grid')}
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        viewMode === 'grid' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Area Konten Utama */}
            <div className="flex-1 overflow-y-auto px-4 lg:px-6 pb-6 space-y-4">
              {activeTab === 'storage' && activeBucket && (
                <DropzoneBar
                  activeBucket={activeBucket}
                  currentFolderPath={currentFolderPath}
                  uploads={uploads}
                  validationErrors={validationErrors}
                  storageWarning={storageWarning}
                  onClearErrors={() => setValidationErrors([])}
                  onDismissStorageWarning={() => setStorageWarning(null)}
                  onFilesSelected={handleFilesSelected}
                  onOpenGuide={() => setActiveTab('guide')}
                  fileInputRef={fileInputRef}
                />
              )}

              {/* Empty State ketika belum ada bucket sama sekali */}
              {!bucketsLoading && buckets.length === 0 ? (
                <div className="bg-[#121826] border border-slate-800 rounded-xl p-10 text-center space-y-4 max-w-xl mx-auto mt-8">
                  <div className="w-11 h-11 rounded-xl bg-emerald-950/60 border border-emerald-700/50 flex items-center justify-center mx-auto">
                    <HardDrive className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-display text-base font-semibold text-white">
                      Belum Ada Bucket Penyimpanan Akademik
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Mulai dengan membuat 5 bucket utama institusi pendidikan (akademik, dosen, materi,
                      administrasi, arsip) beserta folder dan 15 dokumen contoh, atau buat bucket secara manual.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={isSeeding}
                      onClick={handleSeedDefaults}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-60 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      {isSeeding ? 'Sedang Menginisialisasi...' : 'Inisialisasi 5 Bucket & 15 Dokumen Contoh'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreateBucketOpen(true)}
                      className="px-4 py-2 text-xs font-medium text-slate-200 bg-[#0B0F17] border border-slate-700 hover:bg-slate-800 rounded-lg cursor-pointer"
                    >
                      Buat bucket manual
                    </button>
                  </div>
                </div>
              ) : viewMode === 'grid' ? (
                /* Tampilan Grid Kartu */
                <div className="space-y-4">
                  {(foldersLoading || filesLoading) && visibleFolders.length === 0 && visibleFiles.length === 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-28 rounded-xl bg-[#121826] border border-slate-800 animate-pulse" />
                      ))}
                    </div>
                  ) : visibleFolders.length === 0 && visibleFiles.length === 0 ? (
                    <div className="bg-[#121826] border border-slate-800 rounded-xl px-6 py-12 text-center space-y-2.5">
                      <p className="text-sm font-medium text-slate-200">
                        {searchQuery.trim() || formatFilter !== 'all'
                          ? 'Tidak ada dokumen yang cocok dengan pencarian Anda.'
                          : 'Folder ini masih kosong'}
                      </p>
                      <p className="text-xs text-slate-400">
                        {searchQuery.trim() || formatFilter !== 'all'
                          ? 'Coba ubah kata kunci atau perluas pencarian ke seluruh bucket.'
                          : 'Unggah dokumen PDF, DOCX, XLSX, atau JPG, atau buat sub-folder baru.'}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {activeTab === 'storage' &&
                        !isGlobalSearchMode &&
                        visibleFolders.map((folder) => {
                          const folderFileCount = allFiles.filter(
                            (f) => f.bucketId === folder.bucketId && f.folderPath.startsWith(folder.path)
                          ).length;
                          return (
                            <div
                              key={folder.id}
                              className="bg-[#121826] border border-slate-800 hover:border-emerald-600/50 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => setCurrentFolderId(folder.id)}
                                className="text-left space-y-2 cursor-pointer"
                              >
                                <div className="flex items-center gap-2.5">
                                  <FolderIcon className="w-5 h-5 text-emerald-400 shrink-0" />
                                  <span className="text-sm font-semibold text-white truncate">{folder.name}</span>
                                </div>
                                <p className="font-mono text-[11px] text-slate-400 truncate">
                                  Folder · {folderFileCount} item
                                </p>
                              </button>
                              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                                <button
                                  type="button"
                                  onClick={() => setCurrentFolderId(folder.id)}
                                  className="font-medium text-emerald-400 hover:underline cursor-pointer"
                                >
                                  Buka folder
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget({ type: 'folder', item: folder })}
                                  aria-label={`Hapus folder ${folder.name}`}
                                  className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}

                      {visibleFiles.map((file) => (
                        <div
                          key={file.id}
                          className="bg-[#121826] border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => setPreviewFile(file)}
                            className="text-left space-y-2 cursor-pointer"
                          >
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5">{renderFileIcon(file.extension)}</div>
                              <span className="text-xs font-semibold text-white line-clamp-2 break-all">
                                {file.name}
                              </span>
                            </div>
                            <p className="font-mono text-[11px] text-slate-400 truncate">
                              {file.extension.toUpperCase()} · {formatBytes(file.sizeBytes)}
                            </p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleJumpToLocation(file.bucketId, file.folderId);
                              }}
                              className="font-mono text-[11px] text-slate-500 hover:text-emerald-300 truncate block w-full text-left cursor-pointer"
                            >
                              {file.bucketName}
                              {file.folderPath === '/' ? '' : file.folderPath}
                            </button>
                          </button>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewFile(file)}
                                className="inline-flex items-center gap-1 text-slate-300 hover:text-emerald-300 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Lihat
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDownloadFile(file)}
                                className="inline-flex items-center gap-1 text-slate-300 hover:text-emerald-300 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Unduh
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget({ type: 'file', item: file })}
                              aria-label={`Hapus file ${file.name}`}
                              className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* Tampilan Tabel */
                <div className="bg-[#121826] border border-slate-800 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 bg-[#0E1420] text-[11px] font-semibold text-slate-400">
                          <th className="py-2.5 px-4">Nama</th>
                          <th className="py-2.5 px-4">Lokasi</th>
                          <th className="py-2.5 px-4">Format</th>
                          <th className="py-2.5 px-4 text-right">Ukuran</th>
                          <th className="py-2.5 px-4">Waktu</th>
                          <th className="py-2.5 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 text-xs">
                        {(foldersLoading || filesLoading) && visibleFolders.length === 0 && visibleFiles.length === 0 ? (
                          [1, 2, 3, 4].map((row) => (
                            <tr key={row} className="h-11">
                              <td colSpan={6} className="px-4 py-2.5">
                                <div className="h-4 bg-slate-800/70 rounded animate-pulse w-full" />
                              </td>
                            </tr>
                          ))
                        ) : (
                          <>
                            {/* Baris Folder */}
                            {activeTab === 'storage' &&
                              !isGlobalSearchMode &&
                              visibleFolders.map((folder) => {
                                const folderFileCount = allFiles.filter(
                                  (f) => f.bucketId === folder.bucketId && f.folderPath.startsWith(folder.path)
                                ).length;
                                return (
                                  <tr
                                    key={folder.id}
                                    className="h-11 hover:bg-slate-800/40 transition-colors group"
                                  >
                                    <td className="px-4 py-2">
                                      <button
                                        type="button"
                                        onClick={() => setCurrentFolderId(folder.id)}
                                        className="flex items-center gap-2.5 font-medium text-slate-100 hover:text-emerald-300 cursor-pointer text-left"
                                      >
                                        <FolderIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                                        <span className="truncate max-w-[280px]">{folder.name}</span>
                                      </button>
                                    </td>
                                    <td className="px-4 py-2 font-mono text-[11px] text-slate-400">
                                      {folder.path}
                                    </td>
                                    <td className="px-4 py-2 text-slate-400">Folder</td>
                                    <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-400">
                                      {folderFileCount} item
                                    </td>
                                    <td className="px-4 py-2 font-mono tabular-nums text-[11px] text-slate-500">
                                      {formatTimestamp(folder.createdAt)}
                                    </td>
                                    <td className="px-4 py-2 text-right">
                                      <div className="inline-flex items-center justify-end gap-2">
                                        <button
                                          type="button"
                                          onClick={() => setCurrentFolderId(folder.id)}
                                          className="text-xs font-medium text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                                        >
                                          Buka
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeleteTarget({ type: 'folder', item: folder })}
                                          aria-label={`Hapus folder ${folder.name}`}
                                          className="p-1 text-slate-500 hover:text-red-400 rounded cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}

                            {/* Baris File */}
                            {visibleFiles.map((file) => (
                              <tr key={file.id} className="h-11 hover:bg-slate-800/40 transition-colors">
                                <td className="px-4 py-2">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewFile(file)}
                                    className="flex items-center gap-2.5 font-medium text-slate-100 hover:text-emerald-300 cursor-pointer text-left"
                                  >
                                    {renderFileIcon(file.extension)}
                                    <span className="truncate max-w-[300px]">{file.name}</span>
                                  </button>
                                </td>
                                <td className="px-4 py-2">
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToLocation(file.bucketId, file.folderId)}
                                    title="Buka lokasi folder ini"
                                    className="font-mono text-[11px] text-slate-400 hover:text-emerald-300 hover:underline cursor-pointer truncate max-w-[240px] block text-left"
                                  >
                                    {file.bucketName}
                                    {file.folderPath === '/' ? '' : file.folderPath}
                                  </button>
                                </td>
                                <td className="px-4 py-2 font-mono text-[11px] text-slate-300">
                                  {file.extension.toUpperCase()}
                                </td>
                                <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                                  {formatBytes(file.sizeBytes)}
                                </td>
                                <td className="px-4 py-2 font-mono tabular-nums text-[11px] text-slate-400 whitespace-nowrap">
                                  {formatTimestamp(file.uploadedAt)}
                                </td>
                                <td className="px-4 py-2 text-right">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewFile(file)}
                                      title="Lihat detail atau pratinjau"
                                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-emerald-300 hover:bg-emerald-950/60 rounded cursor-pointer whitespace-nowrap"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      Lihat
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleDownloadFile(file)}
                                      title="Unduh file"
                                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-emerald-300 hover:bg-emerald-950/60 rounded cursor-pointer whitespace-nowrap"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      Unduh
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget({ type: 'file', item: file })}
                                      title="Hapus file"
                                      aria-label={`Hapus file ${file.name}`}
                                      className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-950/60 rounded cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}

                            {/* Empty State Tabel */}
                            {visibleFolders.length === 0 && visibleFiles.length === 0 && (
                              <tr>
                                <td colSpan={6} className="px-6 py-12 text-center">
                                  {searchQuery.trim() || formatFilter !== 'all' ? (
                                    <div className="space-y-2.5">
                                      <p className="text-sm font-medium text-slate-200">
                                        Tidak ada dokumen yang cocok dengan pencarian Anda.
                                      </p>
                                      <p className="text-xs text-slate-400">
                                        Coba ubah kata kunci atau perluas pencarian ke seluruh bucket.
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSearchQuery('');
                                          setFormatFilter('all');
                                        }}
                                        className="px-3.5 py-1.5 text-xs font-medium text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-700/50 rounded-md cursor-pointer"
                                      >
                                        Reset filter pencarian
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="space-y-2.5">
                                      <p className="text-sm font-medium text-slate-200">
                                        Folder ini masih kosong
                                      </p>
                                      <p className="text-xs text-slate-400">
                                        Unggah dokumen PDF, DOCX, XLSX, atau JPG, atau buat sub-folder baru.
                                      </p>
                                      {activeBucket && (
                                        <div className="flex items-center justify-center gap-2 pt-1">
                                          <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-md cursor-pointer"
                                          >
                                            Unggah file
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setCreateFolderOpen(true)}
                                            className="px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-[#0B0F17] border border-slate-700 hover:bg-slate-800 rounded-md cursor-pointer"
                                          >
                                            Folder baru
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </main>
        )}
      </div>

      {/* Modals */}
      <CreateBucketModal
        open={createBucketOpen}
        onClose={() => setCreateBucketOpen(false)}
        onSubmit={async (name, description) => {
          const created = await createBucket(name, description, false);
          setActiveBucketId(created.id);
          setCurrentFolderId('');
          setActiveTab('storage');
        }}
      />

      <CreateFolderModal
        open={createFolderOpen}
        bucketName={activeBucket?.name || ''}
        parentPath={currentFolderPath}
        onClose={() => setCreateFolderOpen(false)}
        onSubmit={async (name) => {
          if (!activeBucket) return;
          await createFolder(activeBucket.id, currentFolderId, currentFolderPath, name);
        }}
      />

      <ConfirmDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}

function AppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    void checkGoogleRedirectResult();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const profile = await ensureUserProfile(user);
          setUserProfile(profile);
        } catch (err) {
          console.error('Gagal memuat profil pengguna:', err);
          setUserProfile({
            uid: user.uid,
            displayName: user.displayName || user.email?.split('@')[0] || 'Pengguna Akademik',
            email: user.email || '',
            role: 'mahasiswa',
          });
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0F17] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-xs text-slate-300">
          <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span>Memeriksa sesi autentikasi Firebase...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen onAuthenticated={(profile) => setUserProfile(profile)} />;
  }

  return (
    <StorageWorkspace
      userProfile={userProfile}
      onLogout={() => {
        void logoutUser();
      }}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
