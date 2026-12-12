import React, { useState } from 'react';
import { AlertCircle, Database, FolderTree, Lock, Search, ShieldCheck } from 'lucide-react';
import { loginWithEmail, registerWithEmail, signInWithGoogle } from '../services/authService';
import { UserProfile, UserRole } from '../types/storage';

interface AuthScreenProps {
  onAuthenticated: (profile: UserProfile) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('mahasiswa');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleAuth = async () => {
    setError(null);
    setLoading(true);
    try {
      const profile = await signInWithGoogle(role);
      if (profile) {
        onAuthenticated(profile);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const profile = await loginWithEmail(email, password);
        onAuthenticated(profile);
      } else {
        const profile = await registerWithEmail({
          displayName,
          email,
          password,
          role,
        });
        onAuthenticated(profile);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses akun.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#0B0F17] text-slate-100 flex items-center justify-center p-4 sm:p-8"
      style={{
        backgroundImage:
          'radial-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <div className="w-full max-w-5xl bg-[#111724] border border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-2xl">
        {/* Panel Kiri: Informasi Sistem */}
        <div className="lg:col-span-6 p-8 lg:p-12 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between bg-[#0E1420]">
          <div className="space-y-8">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center">
                <Database className="w-4 h-4 text-emerald-400" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                EduBucket Cloud
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight text-balance">
                Konsol Penyimpanan Bucket Akademik Terpusat
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Kelola dokumen mahasiswa, data dosen, materi perkuliahan, administrasi, dan arsip institusi dalam satu
                ruang kerja cloud yang tersinkronisasi real-time.
              </p>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-800/80 text-xs">
              <div className="flex items-start gap-3">
                <Database className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-200">5 Bucket Utama & Pemantauan Kapasitas</p>
                  <p className="text-slate-400 mt-0.5">
                    Pemisahan terstruktur untuk akademik, dosen, materi, administrasi, dan arsip.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FolderTree className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-200">Navigasi Folder & Unggah Drag-and-Drop</p>
                  <p className="text-slate-400 mt-0.5">
                    Validasi otomatis dokumen PDF, DOCX, XLSX, dan JPG hingga 25 MB.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Search className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-200">Pencarian Real-Time Lintas Bucket</p>
                  <p className="text-slate-400 mt-0.5">
                    Temukan dokumen seketika dan buka folder lokasinya dalam satu klik.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-800/80 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Didukung oleh Firebase Authentication, Firestore & Storage</span>
          </div>
        </div>

        {/* Panel Kanan: Masuk / Daftar Akun */}
        <div className="lg:col-span-6 p-8 lg:p-12 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto space-y-6">
            <div className="grid grid-cols-2 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Daftar Akun
              </button>
            </div>

            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold text-white">
                {mode === 'login' ? 'Masuk ke Ruang Kerja' : 'Registrasi Pengguna Baru'}
              </h2>
              <p className="text-xs text-slate-400">
                {mode === 'login'
                  ? 'Gunakan akun Google atau email institusi yang terdaftar.'
                  : 'Buat akun untuk mengakses dan mengelola dokumen bucket akademik.'}
              </p>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleAuth}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-100 bg-[#182032] hover:bg-[#1E293B] border border-slate-700 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              {mode === 'login' ? 'Masuk dengan Google' : 'Daftar dengan Google'}
            </button>

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-slate-800" />
              <span className="px-3 text-[11px] text-slate-500">atau email & kata sandi</span>
              <div className="flex-1 border-t border-slate-800" />
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <>
                  <div className="space-y-1">
                    <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300">
                      Nama Lengkap
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="contoh: Dr. Budi Santoso"
                      className="w-full px-3 py-2 text-xs bg-[#0B0F17] text-slate-100 placeholder:text-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Peran Akademik</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: 'mahasiswa', label: 'Mahasiswa' },
                        { id: 'dosen', label: 'Dosen' },
                        { id: 'staf', label: 'Staf' },
                      ] as const).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRole(opt.id)}
                          className={`py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            role === opt.id
                              ? 'bg-emerald-600/15 border-emerald-500/60 text-emerald-300'
                              : 'bg-[#0B0F17] border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300">
                  Alamat Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@kampus.ac.id"
                  className="w-full px-3 py-2 text-xs bg-[#0B0F17] text-slate-100 placeholder:text-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                  Kata Sandi
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3 py-2 text-xs bg-[#0B0F17] text-slate-100 placeholder:text-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                {loading
                  ? 'Memproses...'
                  : mode === 'login'
                  ? 'Masuk ke EduBucket'
                  : 'Daftar & Masuk'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
