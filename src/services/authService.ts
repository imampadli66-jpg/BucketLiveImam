import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, UserRole } from '../types/storage';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function translateAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const codeFromObj =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const codeMatch = raw.match(/\((auth\/[a-z0-9-]+)\)/i);
  const code = (codeFromObj || codeMatch?.[1] || '').toLowerCase();

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak sesuai. Periksa kembali kredensial Anda.';
    case 'auth/email-already-in-use':
      return 'Alamat email ini sudah terdaftar. Silakan masuk menggunakan tab Masuk.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
      return `Domain "${host}" belum didaftarkan di Firebase Console → Authentication → Settings → Authorized domains. Tambahkan "${host}" lalu coba lagi.`;
    }
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum proses selesai.';
    case 'auth/popup-blocked':
      return 'Popup login diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.';
    case 'auth/operation-not-allowed':
      return 'Provider Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password). Gunakan tombol Masuk dengan Google yang sudah aktif, atau aktifkan Email/Password di Firebase Console.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat sebelum mencoba lagi.';
    default:
      return raw || 'Gagal memproses autentikasi.';
  }
}

export async function ensureUserProfile(user: User, preferredRole: UserRole = 'mahasiswa'): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Pengguna Akademik').slice(0, 100);
    const email = (user.email || `${user.uid}@edubucket.local`).slice(0, 160);
    await setDoc(ref, {
      uid: user.uid,
      displayName,
      email,
      role: preferredRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid: user.uid,
      displayName,
      email,
      role: preferredRole,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function signInWithGoogle(preferredRole: UserRole = 'mahasiswa'): Promise<UserProfile | null> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return await ensureUserProfile(cred.user, preferredRole);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code || '')
        : '';
    const isTopLevelWindow = typeof window !== 'undefined' && window.self === window.top;
    if (code === 'auth/popup-blocked' && isTopLevelWindow) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw new Error(translateAuthError(error));
  }
}

export async function checkGoogleRedirectResult(): Promise<void> {
  try {
    const cred = await getRedirectResult(auth);
    if (cred?.user) {
      await ensureUserProfile(cred.user);
    }
  } catch (error) {
    console.warn('Redirect login Google gagal:', translateAuthError(error));
  }
}

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return await ensureUserProfile(cred.user);
  } catch (error) {
    throw new Error(translateAuthError(error));
  }
}

export async function registerWithEmail(params: {
  displayName: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<UserProfile> {
  const { displayName, email, password, role } = params;
  if (!displayName.trim()) {
    throw new Error('Nama lengkap wajib diisi.');
  }
  if (password.length < 6) {
    throw new Error('Kata sandi minimal 6 karakter.');
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 100) });

    const profileData = {
      uid: cred.user.uid,
      displayName: displayName.trim().slice(0, 100),
      email: email.trim().slice(0, 160),
      role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), profileData);

    return {
      uid: cred.user.uid,
      displayName: profileData.displayName,
      email: profileData.email,
      role,
    };
  } catch (error) {
    throw new Error(translateAuthError(error));
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}
