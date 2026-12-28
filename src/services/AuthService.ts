import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { AvatarKey, INITIAL_CREDITS, PlayerProfile } from '../game/types';

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  airportName?: string;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'لطفاً نشانی ایمیل خود را وارد کنید.';
  if (trimmed.length > 120) return 'نشانی ایمیل بیش از حد طولانی است.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'فرمت ایمیل وارد شده معتبر نیست.';
  }
  return null;
}

export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (trimmed.length < 2) return 'نام کاربری باید حداقل ۲ کاراکتر باشد.';
  if (trimmed.length > 30) return 'نام کاربری حداکثر ۳۰ کاراکتر می‌تواند باشد.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'لطفاً رمز عبور را وارد کنید.';
  if (password.length < 6) return 'رمز عبور باید حداقل ۶ کاراکتر باشد.';
  if (password.length > 128) return 'رمز عبور بیش از حد طولانی است.';
  return null;
}

export function mapAuthErrorFa(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'این ایمیل قبلاً ثبت شده است. لطفاً وارد شوید یا بازیابی رمز عبور را بزنید.';
    case 'auth/invalid-email':
      return 'نشانی ایمیل نامعتبر است.';
    case 'auth/weak-password':
      return 'رمز عبور ضعیف است. لطفاً حداقل ۶ کاراکتر ترکیبی انتخاب کنید.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'ایمیل یا رمز عبور اشتباه است.';
    case 'auth/too-many-requests':
      return 'تعداد تلاش‌ها زیاد است. لطفاً چند لحظه صبر کنید و دوباره امتحان کنید.';
    case 'auth/network-request-failed':
      return 'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.';
    case 'auth/popup-closed-by-user':
      return 'پنجره ورود با گوگل بسته شد.';
    case 'auth/popup-blocked':
      return 'مرورگر پنجره بازشو (Popup) را مسدود کرده است. اجازه نمایش آن را بدهید.';
    case 'auth/operation-not-allowed':
      return 'ورود با ایمیل/رمز عبور هنوز در کنسول Firebase فعال نشده است. فعلاً می‌توانید از ورود سریع با گوگل استفاده کنید یا این روش را در Firebase Console → Authentication → Sign-in method فعال نمایید.';
    case 'auth/user-disabled':
      return 'این حساب کاربری غیرفعال شده است.';
    default:
      return 'خطا در احراز هویت رخ داد. لطفاً دوباره تلاش کنید.';
  }
}

const inFlightEnsure = new Map<string, Promise<PlayerProfile>>();

export async function ensureUserDocuments(
  user: User,
  provider: 'password' | 'google',
  preferredUsername?: string,
  preferredAirportName?: string
): Promise<PlayerProfile> {
  const existingPromise = inFlightEnsure.get(user.uid);
  if (existingPromise) return existingPromise;

  const task = _ensureUserDocumentsInternal(
    user,
    provider,
    preferredUsername,
    preferredAirportName
  ).finally(() => {
    inFlightEnsure.delete(user.uid);
  });
  inFlightEnsure.set(user.uid, task);
  return task;
}

async function _ensureUserDocumentsInternal(
  user: User,
  provider: 'password' | 'google',
  preferredUsername?: string,
  preferredAirportName?: string
): Promise<PlayerProfile> {
  const profileRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'account');

  const existingSnap = await getDoc(profileRef);
  const nowMs = Date.now();

  if (existingSnap.exists()) {
    const d = existingSnap.data();
    let email = user.email ?? undefined;
    try {
      const privSnap = await getDoc(privateRef);
      if (privSnap.exists()) {
        email = String(privSnap.data().email ?? email ?? '');
      }
    } catch {
      // ignore if offline or private read skipped
    }
    return {
      uid: user.uid,
      username: String(d.username ?? user.displayName ?? 'مدیر فرودگاه'),
      avatarKey: (d.avatarKey as AvatarKey) ?? 'pilot',
      airportName: String(d.airportName ?? 'فرودگاه بین‌المللی امپایر'),
      airportLevel: Number(d.airportLevel ?? 1),
      airportValue: Number(d.airportValue ?? INITIAL_CREDITS),
      credits: Number(d.credits ?? INITIAL_CREDITS),
      totalPassengers: Number(d.totalPassengers ?? 0),
      totalFlights: Number(d.totalFlights ?? 0),
      achievements: Array.isArray(d.achievements) ? d.achievements.map(String) : [],
      developmentProgress: Number(d.developmentProgress ?? 5),
      lastCloudSaveAtMs: d.lastCloudSaveAt?.toMillis?.() ?? nowMs,
      createdAtMs: d.createdAt?.toMillis?.() ?? nowMs,
      updatedAtMs: d.updatedAt?.toMillis?.() ?? nowMs,
      email,
      emailVerified: user.emailVerified,
      provider,
    };
  }

  const rawName = (preferredUsername || user.displayName || user.email?.split('@')[0] || 'خلبان').trim();
  const safeUsername = rawName.slice(0, 30).padEnd(2, 'ی');
  const rawAirport = (preferredAirportName || 'فرودگاه بین‌المللی امپایر').trim();
  const safeAirportName = rawAirport.slice(0, 40).padEnd(2, ' ');
  const safeEmail = (user.email || `${user.uid}@account.local`).slice(0, 128);

  await setDoc(profileRef, {
    uid: user.uid,
    username: safeUsername,
    avatarKey: 'pilot',
    airportName: safeAirportName,
    airportLevel: 1,
    airportValue: 40000,
    credits: INITIAL_CREDITS,
    totalPassengers: 0,
    totalFlights: 0,
    achievements: [],
    developmentProgress: 5,
    lastCloudSaveAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await setDoc(privateRef, {
    uid: user.uid,
    email: safeEmail,
    provider,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    uid: user.uid,
    username: safeUsername,
    avatarKey: 'pilot',
    airportName: safeAirportName,
    airportLevel: 1,
    airportValue: 40000,
    credits: INITIAL_CREDITS,
    totalPassengers: 0,
    totalFlights: 0,
    achievements: [],
    developmentProgress: 5,
    lastCloudSaveAtMs: nowMs,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
    email: safeEmail,
    emailVerified: user.emailVerified,
    provider,
  };
}

export const AuthService = {
  subscribe(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, callback);
  },

  async registerWithEmail(input: RegisterInput): Promise<{ user: User; profile: PlayerProfile }> {
    const uErr = validateUsername(input.username);
    if (uErr) throw new Error(uErr);
    const eErr = validateEmail(input.email);
    if (eErr) throw new Error(eErr);
    const pErr = validatePassword(input.password);
    if (pErr) throw new Error(pErr);
    if (input.password !== input.confirmPassword) {
      throw new Error('رمز عبور و تکرار آن یکسان نیستند.');
    }

    const cred = await createUserWithEmailAndPassword(
      auth,
      input.email.trim(),
      input.password
    );
    const cleanName = input.username.trim().slice(0, 30);
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => undefined);
    // Fire verification email without blocking immediate airport onboarding.
    sendEmailVerification(cred.user).catch(() => undefined);

    const profile = await ensureUserDocuments(
      cred.user,
      'password',
      cleanName,
      input.airportName
    );
    return { user: cred.user, profile };
  },

  async loginWithEmail(email: string, password: string): Promise<User> {
    const eErr = validateEmail(email);
    if (eErr) throw new Error(eErr);
    const pErr = validatePassword(password);
    if (pErr) throw new Error(pErr);

    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  },

  async loginWithGoogle(): Promise<{ user: User; profile: PlayerProfile }> {
    const cred = await signInWithPopup(auth, googleProvider);
    const profile = await ensureUserDocuments(cred.user, 'google');
    return { user: cred.user, profile };
  },

  async resetPassword(email: string): Promise<void> {
    const eErr = validateEmail(email);
    if (eErr) throw new Error(eErr);
    await sendPasswordResetEmail(auth, email.trim());
  },

  async resendVerification(): Promise<void> {
    if (!auth.currentUser) throw new Error('حساب فعالی وجود ندارد.');
    await sendEmailVerification(auth.currentUser);
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },
};
