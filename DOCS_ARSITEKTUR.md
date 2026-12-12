# Dokumentasi Teknis & Panduan Deployment — EduBucket Cloud

## 1. Ringkasan Arsitektur Sistem
**EduBucket Cloud** adalah aplikasi web simulasi *Object/Bucket Storage* berbasis cloud untuk institusi pendidikan (bahasa Indonesia) yang menggantikan penyimpanan terpisah di komputer lokal masing-masing unit akademik.

- **Lapisan Presentasi (Frontend SPA — React 19 + TypeScript + Vite + Tailwind CSS v4)**
  - `src/App.tsx`: Orkestrator workspace (Top Bar, Breadcrumb navigasi folder, Search real-time `"Cari nama..."`, filter format, serta tabel folder & dokumen).
  - `src/components/BucketSidebar.tsx`: Panel kiri daftar bucket, tombol **Buat bucket**, tombol inisialisasi cepat 5 bucket + 15 contoh file, aksi **Hapus bucket**, dan kalkulasi **Total Kapasitas Terpakai**.
  - `src/components/DropzoneBar.tsx`: Area unggah *drag-and-drop* dan tombol **Unggah file** dengan validasi format (`PDF`, `DOCX`, `XLSX`, `JPG`, maks. `25 MB`) serta indikator progres.
  - `src/components/Dialogs.tsx`: Dialog pembuatan bucket/folder, konfirmasi penghapusan aman (*cascade delete*), dan pratinjau dokumen (`Lihat` / `Unduh`).
  - `src/components/GuidePanel.tsx`: Panel panduan integrasi Firebase, konsekuensi keamanan, dan deployment Vercel di dalam aplikasi.
- **Lapisan Layanan & Firebase (`src/lib/firebase.ts`, `src/services/storageService.ts`)**
  - **Firebase Storage**: Menyimpan berkas fisik biner secara hierarkis di jalur `buckets/{bucketName}/{folderPath}/{timestamp}_{fileName}` dan menghasilkan URL unduh.
  - **Cloud Firestore**: Menyimpan metadata persisten pada tiga koleksi utama (`buckets`, `folders`, `files`) dengan listener `onSnapshot` real-time serta transaksi atomik (`runTransaction`) untuk menjaga akurasi `itemCount` dan `totalSizeBytes`.
  - **Error Handling**: Menggunakan `testConnection()` saat startup serta `handleFirestoreError()` + `ErrorBoundary` untuk diagnosis izin/konektivitas.

---

## 2. Struktur Folder Proyek
```text
├── .env.example                 # Template environment variable VITE_FIREBASE_*
├── firebase-blueprint.json      # Blueprint skema koleksi Firestore
├── firestore.rules              # Aturan keamanan Firestore (mode pengujian akademik)
├── firestore.rules.test.ts      # Pengujian validasi payload "Dirty Dozen"
├── storage.rules                # Aturan keamanan Firebase Storage (tipe MIME & batas 25 MB)
├── security_spec.md             # Spesifikasi invarian keamanan & skenario serangan
├── vercel.json                  # Konfigurasi rewrite SPA Vercel ke /index.html
├── index.html                   # Entry point HTML (Bahasa Indonesia + Google Fonts)
└── src/
    ├── App.tsx                  # Workspace utama & pencarian real-time
    ├── index.css                # Konfigurasi Tailwind CSS v4 & tipografi
    ├── main.tsx                 # Mount React root
    ├── types/storage.ts         # Tipe data TypeScript (Bucket, Folder, AcademicFile)
    ├── lib/
    │   ├── firebase.ts          # Inisialisasi Firebase (env vars + applet config)
    │   ├── formatters.ts        # Validasi ekstensi/MIME, ukuran byte, sanitasi nama
    │   └── sampleFiles.ts       # Generator file biner valid (PDF, DOCX, XLSX, JPG) & seed 5 bucket
    ├── services/
    │   └── storageService.ts    # CRUD Firestore & Firebase Storage + seed otomatis
    └── components/
        ├── BucketSidebar.tsx    # Panel kiri daftar bucket & kapasitas terpakai
        ├── Dialogs.tsx          # Modal Buat Bucket, Folder Baru, Konfirmasi Hapus, Pratinjau
        ├── DropzoneBar.tsx      # Dropzone drag-and-drop & validasi unggahan
        ├── ErrorBoundary.tsx    # Penanganan error runtime & izin Firestore
        └── GuidePanel.tsx       # Dokumentasi & panduan dalam antarmuka web
```

---

## 3. Panduan Setup Proyek Firebase
1. Masuk ke **Firebase Console** (`https://console.firebase.google.com/`), buat/pilih proyek Firebase.
2. **Aktifkan Cloud Firestore**:
   - Buka menu **Build → Firestore Database → Create database**.
   - Buka tab **Rules**, salin seluruh isi `firestore.rules` dari repositori ini, lalu klik **Publish**.
3. **Aktifkan Firebase Storage**:
   - Buka menu **Build → Storage → Get started**.
   - Buka tab **Rules**, salin seluruh isi `storage.rules` dari repositori ini, lalu klik **Publish**.
4. **Daftarkan Aplikasi Web**:
   - Buka **Project Settings → Your apps → Add app (`</>`)**.
   - Salin nilai `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, dan `appId` ke `.env` lokal atau Environment Variables di Vercel.

### Konsekuensi Keamanan Mode Akses Publik
Pada mode akses publik/pengujian akademik ini, `firestore.rules` dan `storage.rules` tidak mewajibkan login pengguna (`request.auth != null`) agar seluruh penguji atau mahasiswa dapat langsung mencoba fitur manajemen bucket, folder, unggah, dan hapus tanpa hambatan akun. Meski demikian, aturan tetap menegakkan **validasi skema ketat** (menolak field liar, memastikan ekstensi hanya PDF/DOCX/XLSX/JPG, membatasi ukuran file 25 MB, dan memvalidasi relasi bucket–folder). **Untuk penggunaan produksi kampus yang menyimpan data sensitif mahasiswa/dosen**, wajib mengaktifkan **Firebase Authentication** serta membatasi operasi tulis/hapus hanya untuk peran terverifikasi (Admin Akademik/Dosen/Staf).

---

## 4. Panduan Deployment ke Vercel
1. Push seluruh kode proyek ke repositori GitHub.
2. Buka **Vercel Dashboard → Add New Project → Import Git Repository**.
3. Pastikan **Framework Preset** = `Vite`, **Build Command** = `npm run build`, **Output Directory** = `dist`.
4. Pada bagian **Environment Variables**, tambahkan:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_DATABASE_ID` (isi `(default)` untuk database standar Firebase Console, atau ID database khusus jika memakai multi-database)
5. Pastikan file `vercel.json` tersedia di root proyek untuk menangani rewrite SPA (`/(.*) -> /index.html`).
6. Klik **Deploy** dan verifikasi URL publik Vercel yang dihasilkan.
