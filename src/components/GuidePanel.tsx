import React from 'react';
import { Cloud, FolderTree, Lock, Server, ShieldAlert, Terminal } from 'lucide-react';
import { firebaseConfig } from '../lib/firebase';

export const GuidePanel: React.FC = () => {
  return (
    <div className="flex-1 overflow-y-auto bg-[#0B0F17] p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-[#121826] border border-slate-800 rounded-xl p-6 space-y-2">
          <h1 className="font-display text-xl font-bold text-white">
            Arsitektur Sistem, Integrasi Firebase & Panduan Deployment Vercel
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Ringkasan teknis untuk setup proyek Firebase, penerapan aturan keamanan pengujian akademik, serta
            deployment aplikasi EduBucket Cloud ke Vercel.
          </p>
        </div>

        <section className="bg-[#121826] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-white">
            <Server className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-semibold">1. Alur Arsitektur Sistem</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800 space-y-1.5">
              <p className="font-semibold text-white">Frontend SPA (React + Vite)</p>
              <p className="text-slate-400 leading-relaxed">
                Menyediakan autentikasi pengguna, manajemen bucket, navigasi folder breadcrumb, validasi format (PDF,
                DOCX, XLSX, JPG), dropzone unggah, dan pencarian nama file secara real-time.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800 space-y-1.5">
              <p className="font-semibold text-white">Firebase Storage (Objek Biner)</p>
              <p className="text-slate-400 leading-relaxed">
                Menyimpan berkas fisik pada jalur terstruktur{' '}
                <span className="font-mono text-emerald-300">buckets/&lt;bucket&gt;/&lt;folder&gt;/&lt;file&gt;</span>{' '}
                dan menghasilkan URL unduh.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800 space-y-1.5">
              <p className="font-semibold text-white">Cloud Firestore (Metadata)</p>
              <p className="text-slate-400 leading-relaxed">
                Menyimpan koleksi <span className="font-mono text-slate-200">users</span>,{' '}
                <span className="font-mono text-slate-200">buckets</span>,{' '}
                <span className="font-mono text-slate-200">folders</span>, dan{' '}
                <span className="font-mono text-slate-200">files</span> agar kapasitas dan pencarian sinkron real-time.
              </p>
            </div>
          </div>
          <div className="pt-2 text-xs text-slate-300 font-mono bg-[#0B0F17] border border-slate-800 rounded-lg p-3.5 overflow-x-auto">
            Project ID aktif: {firebaseConfig.projectId} · Database ID: {firebaseConfig.firestoreDatabaseId} · Bucket
            Storage: {firebaseConfig.storageBucket}
          </div>
        </section>

        <section className="bg-[#121826] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-white">
            <Cloud className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-semibold">2. Panduan Setup Firebase (Firestore, Storage & Auth)</h2>
          </div>
          <ol className="list-decimal list-inside space-y-2.5 text-xs text-slate-300 leading-relaxed">
            <li>
              Buka <span className="font-semibold text-white">Firebase Console</span> → pilih proyek{' '}
              <span className="font-mono bg-[#0B0F17] border border-slate-800 px-1.5 py-0.5 rounded text-emerald-300">
                {firebaseConfig.projectId}
              </span>
              .
            </li>
            <li>
              Aktifkan <span className="font-semibold text-white">Cloud Firestore</span>, lalu salin isi berkas{' '}
              <span className="font-mono bg-[#0B0F17] px-1.5 py-0.5 rounded">firestore.rules</span> ke tab{' '}
              <span className="font-semibold text-white">Firestore Database → Rules</span> dan klik{' '}
              <span className="font-semibold text-white">Publish</span>.
            </li>
            <li>
              Aktifkan <span className="font-semibold text-white">Firebase Storage</span> (klik <em>Get Started</em>),
              lalu salin isi berkas <span className="font-mono bg-[#0B0F17] px-1.5 py-0.5 rounded">storage.rules</span>{' '}
              ke tab <span className="font-semibold text-white">Storage → Rules</span> dan klik{' '}
              <span className="font-semibold text-white">Publish</span>.
            </li>
            <li>
              Di <span className="font-semibold text-white">Authentication → Sign-in method</span>, pastikan provider{' '}
              <span className="font-semibold text-white">Google</span> aktif dan tambahkan{' '}
              <span className="font-semibold text-white">Email/Password</span>. Daftarkan domain Vercel Anda di{' '}
              <span className="font-semibold text-white">Settings → Authorized domains</span>.
            </li>
          </ol>
        </section>

        <section className="bg-[#121826] border border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-white">
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-semibold">3. Keamanan Autentikasi & Isolasi Data</h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Saat ini <span className="font-mono">firestore.rules</span> dan{' '}
            <span className="font-mono">storage.rules</span> mewajibkan sesi autentikasi Firebase (
            <span className="font-mono text-emerald-300">request.auth != null</span>), membatasi akses profil{' '}
            <span className="font-mono">/users/{'{userId}'}</span> hanya untuk pemilik UID, serta menegakkan validasi
            skema ketat (anti shadow-fields, batas ukuran 25 MB, dan format PDF/DOCX/XLSX/JPG).
          </p>
          <div className="p-3.5 rounded-lg bg-amber-950/35 border border-amber-800/50 text-xs text-amber-200 space-y-1.5">
            <p className="font-semibold flex items-center gap-1.5 text-amber-300">
              <Lock className="w-3.5 h-3.5" />
              Rekomendasi Produksi Kampus (RBAC):
            </p>
            <p className="leading-relaxed">
              Dalam mode kolaborasi institusi, seluruh pengguna terautentikasi dapat melihat dan mengelola dokumen bucket
              bersama. Untuk produksi dengan pemisahan hak akses ketat, tambahkan pemeriksaan peran (mis. hanya Admin
              atau pemilik UID yang boleh menghapus bucket/file).
            </p>
          </div>
        </section>

        <section className="bg-[#121826] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-white">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-semibold">4. Langkah Deployment ke Vercel</h2>
          </div>
          <ol className="list-decimal list-inside space-y-2 text-xs text-slate-300 leading-relaxed">
            <li>Unggah repositori proyek ke GitHub/GitLab/Bitbucket.</li>
            <li>
              Masuk ke dashboard <span className="font-semibold text-white">Vercel → Add New Project</span> dan impor
              repositori tersebut (preset <span className="font-semibold text-white">Vite</span>).
            </li>
            <li>
              Tambahkan seluruh Environment Variables sesuai berkas <span className="font-mono">.env.example</span>:{' '}
              <span className="font-mono">VITE_FIREBASE_API_KEY</span>,{' '}
              <span className="font-mono">VITE_FIREBASE_AUTH_DOMAIN</span>,{' '}
              <span className="font-mono">VITE_FIREBASE_PROJECT_ID</span>,{' '}
              <span className="font-mono">VITE_FIREBASE_STORAGE_BUCKET</span>,{' '}
              <span className="font-mono">VITE_FIREBASE_MESSAGING_SENDER_ID</span>,{' '}
              <span className="font-mono">VITE_FIREBASE_APP_ID</span>, dan{' '}
              <span className="font-mono">VITE_FIREBASE_DATABASE_ID</span>.
            </li>
            <li>
              Berkas <span className="font-mono">vercel.json</span> sudah menyertakan konfigurasi rewrite{' '}
              <span className="font-mono">/(.*) → /index.html</span> agar rute SPA berjalan aman tanpa error 404.
            </li>
            <li>Klik <span className="font-semibold text-white">Deploy</span> dan buka URL publik Vercel yang dihasilkan.</li>
          </ol>
        </section>

        <section className="bg-[#121826] border border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-white">
            <FolderTree className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-semibold">5. Daftar Uji Fitur Wajib</h2>
          </div>
          <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
            <li>Klik <strong>Inisialisasi 5 Bucket & Contoh</strong> untuk membuat 5 bucket utama beserta folder bawaan dan 15 file contoh (3 file per bucket).</li>
            <li>Uji pembuatan bucket baru melalui tombol <strong>Buat bucket</strong> dan penghapusan bucket melalui <strong>Hapus bucket</strong>.</li>
            <li>Masuk ke folder (mis. <span className="font-mono">Data Mahasiswa</span>), buat sub-folder baru dengan <strong>Folder baru</strong>, dan navigasi kembali lewat breadcrumb.</li>
            <li>Uji unggah drag-and-drop file PDF/DOCX/XLSX/JPG serta uji penolakan format terlarang (mis. .png atau .txt).</li>
            <li>Ketik kata kunci pada kolom <strong>Cari nama...</strong> untuk memverifikasi pencarian real-time dan navigasi langsung ke bucket/folder tujuan.</li>
          </ul>
        </section>
      </div>
    </div>
  );
};
