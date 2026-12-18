import { AkunGTK } from '../types/madrasah';
import { nowModernTimestamp } from './dateFormat';

export const PBKDF2_ITERATIONS = 100_000;
const HASH_PREFIX = 'pbkdf2_sha256';
const SALT_BYTES = 16;
const DERIVED_KEY_BITS = 256;

const COMMON_WEAK_PASSWORDS = new Set([
  '123456',
  '12345678',
  '123456789',
  'password',
  'password123',
  'qwerty',
  'qwerty123',
  'admin123',
  'mts2026',
  'madrasah',
  'nurrosyidiyah',
]);

export interface PasswordRuleChecklist {
  minLength: boolean;
  hasUpperAndLower: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  notSameAsUsername: boolean;
  notCommonWeak: boolean;
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Sangat Lemah' | 'Lemah' | 'Cukup Kuat' | 'Kuat' | 'Sangat Kuat';
  isAcceptable: boolean;
  checklist: PasswordRuleChecklist;
  errors: string[];
}

function getCryptoApi(): Crypto {
  const api = globalThis.crypto;
  if (!api || !api.subtle) {
    throw new Error('Web Crypto API tidak tersedia pada lingkungan ini.');
  }
  return api;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return new Uint8Array(0);
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePbkdf2Hex(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<string> {
  const cryptoApi = getCryptoApi();
  const encoder = new TextEncoder();
  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBuffer = new Uint8Array(salt).buffer;
  const bits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: saltBuffer,
      iterations,
    },
    keyMaterial,
    DERIVED_KEY_BITS
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function hashPassword(plainPassword: string): Promise<string> {
  const cryptoApi = getCryptoApi();
  const salt = new Uint8Array(SALT_BYTES);
  cryptoApi.getRandomValues(salt);
  const derivedHex = await derivePbkdf2Hex(plainPassword, salt, PBKDF2_ITERATIONS);
  return `${HASH_PREFIX}$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${derivedHex}`;
}

export async function verifyPasswordHash(
  plainPassword: string,
  storedHash: string
): Promise<boolean> {
  if (!storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== HASH_PREFIX) {
    return false;
  }
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10_000) {
    return false;
  }
  const salt = hexToBytes(parts[2]);
  const expectedHex = parts[3];
  if (salt.length < 8 || !expectedHex) return false;
  const actualHex = await derivePbkdf2Hex(plainPassword, salt, iterations);
  return constantTimeEqualHex(actualHex, expectedHex);
}

export async function verifyAccountPassword(
  account: AkunGTK,
  inputPassword: string
): Promise<boolean> {
  if (!inputPassword) return false;
  if (account.passwordHash) {
    return verifyPasswordHash(inputPassword, account.passwordHash);
  }
  if (typeof account.pass === 'string' && account.pass.length > 0) {
    return account.pass === inputPassword;
  }
  return false;
}

export function evaluatePasswordStrength(
  password: string,
  username = ''
): PasswordStrengthResult {
  const normalizedUser = username.trim().toLowerCase();
  const normalizedPass = password.trim().toLowerCase();

  const checklist: PasswordRuleChecklist = {
    minLength: password.length >= 8,
    hasUpperAndLower: /[a-z]/.test(password) && /[A-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSymbol: /[^a-zA-Z0-9\s]/.test(password),
    notSameAsUsername:
      normalizedUser.length === 0 ||
      (normalizedPass !== normalizedUser && !normalizedPass.includes(normalizedUser)),
    notCommonWeak: normalizedPass.length > 0 && !COMMON_WEAK_PASSWORDS.has(normalizedPass),
  };

  const errors: string[] = [];
  if (!checklist.minLength) {
    errors.push('Kata sandi minimal 8 karakter.');
  }
  if (!checklist.hasUpperAndLower) {
    errors.push('Kombinasikan huruf besar (A-Z) dan huruf kecil (a-z).');
  }
  if (!checklist.hasNumber) {
    errors.push('Sertakan minimal 1 angka (0-9).');
  }
  if (!checklist.notSameAsUsername) {
    errors.push('Kata sandi tidak boleh sama dengan atau memuat username Anda.');
  }
  if (password.length > 0 && !checklist.notCommonWeak) {
    errors.push('Hindari kata sandi umum atau sandi bawaan sistem.');
  }

  let scoreNum = 0;
  if (checklist.minLength) scoreNum += 1;
  if (checklist.hasUpperAndLower) scoreNum += 1;
  if (checklist.hasNumber) scoreNum += 1;
  if (checklist.hasSymbol || password.length >= 12) scoreNum += 1;

  if (!checklist.notCommonWeak || !checklist.notSameAsUsername || password.length === 0) {
    scoreNum = Math.min(scoreNum, 1);
  }

  const score = Math.max(0, Math.min(4, scoreNum)) as 0 | 1 | 2 | 3 | 4;
  const labels: Record<0 | 1 | 2 | 3 | 4, PasswordStrengthResult['label']> = {
    0: 'Sangat Lemah',
    1: 'Lemah',
    2: 'Cukup Kuat',
    3: 'Kuat',
    4: 'Sangat Kuat',
  };

  const isAcceptable =
    checklist.minLength &&
    checklist.hasUpperAndLower &&
    checklist.hasNumber &&
    checklist.notSameAsUsername &&
    checklist.notCommonWeak;

  return {
    score,
    label: labels[score],
    isAcceptable,
    checklist,
    errors,
  };
}

export async function migrateAccountsToHashed(
  accounts: AkunGTK[],
  defaultSeedAccounts: AkunGTK[] = []
): Promise<{ accounts: AkunGTK[]; migrated: boolean }> {
  let migrated = false;
  const seedById = new Map(defaultSeedAccounts.map((a) => [a.id, a]));

  const next = await Promise.all(
    accounts.map(async (acc) => {
      if (acc.passwordHash && !acc.pass) {
        return acc;
      }
      migrated = true;
      const seedMatch = seedById.get(acc.id);
      const plain = acc.pass || seedMatch?.pass || '';
      const passwordHash =
        acc.passwordHash || (plain ? await hashPassword(plain) : undefined);

      const isDefaultPassword =
        typeof acc.isDefaultPassword === 'boolean'
          ? acc.isDefaultPassword
          : Boolean(seedMatch && plain && seedMatch.pass === plain);

      const cleaned: AkunGTK = {
        id: acc.id,
        nama: acc.nama,
        peran: acc.peran,
        user: acc.user,
        passwordHash,
        passwordUpdatedAt: acc.passwordUpdatedAt,
        isDefaultPassword,
        mustChangePassword: acc.mustChangePassword ?? false,
      };
      return cleaned;
    })
  );

  return { accounts: next, migrated };
}

export async function createSecureAccountRecord(params: {
  id: string;
  nama: string;
  peran: AkunGTK['peran'];
  user: string;
  plainPassword: string;
  confirmPassword: string;
  mustChangePassword?: boolean;
}): Promise<{ ok: true; account: AkunGTK } | { ok: false; error: string }> {
  const nama = params.nama.trim();
  const user = params.user.trim();
  if (!nama) {
    return { ok: false, error: 'Nama lengkap GTK / Staf wajib diisi.' };
  }
  if (user.length < 4) {
    return { ok: false, error: 'Username / NUPTK minimal 4 karakter.' };
  }
  if (params.plainPassword !== params.confirmPassword) {
    return { ok: false, error: 'Konfirmasi kata sandi tidak cocok.' };
  }

  const strength = evaluatePasswordStrength(params.plainPassword, user);
  if (!strength.isAcceptable) {
    return {
      ok: false,
      error: strength.errors[0] ?? 'Kata sandi belum memenuhi syarat keamanan.',
    };
  }

  const passwordHash = await hashPassword(params.plainPassword);
  return {
    ok: true,
    account: {
      id: params.id,
      nama,
      peran: params.peran,
      user,
      passwordHash,
      passwordUpdatedAt: nowModernTimestamp(),
      isDefaultPassword: false,
      mustChangePassword: Boolean(params.mustChangePassword),
    },
  };
}

export async function changeOwnAccountPassword(params: {
  accounts: AkunGTK[];
  accountId: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<
  | { ok: true; accounts: AkunGTK[]; updatedAccount: AkunGTK }
  | { ok: false; error: string }
> {
  const target = params.accounts.find((a) => a.id === params.accountId);
  if (!target) {
    return { ok: false, error: 'Akun aktif tidak ditemukan.' };
  }

  if (!params.currentPassword) {
    return { ok: false, error: 'Masukkan kata sandi saat ini untuk verifikasi.' };
  }

  const currentValid = await verifyAccountPassword(target, params.currentPassword);
  if (!currentValid) {
    return { ok: false, error: 'Kata sandi saat ini tidak sesuai.' };
  }

  if (params.newPassword === params.currentPassword) {
    return {
      ok: false,
      error: 'Kata sandi baru harus berbeda dari kata sandi saat ini.',
    };
  }

  if (params.newPassword !== params.confirmPassword) {
    return { ok: false, error: 'Konfirmasi kata sandi baru tidak cocok.' };
  }

  const strength = evaluatePasswordStrength(params.newPassword, target.user);
  if (!strength.isAcceptable) {
    return {
      ok: false,
      error: strength.errors[0] ?? 'Kata sandi baru belum memenuhi kriteria keamanan.',
    };
  }

  const passwordHash = await hashPassword(params.newPassword);
  const updatedAccount: AkunGTK = {
    id: target.id,
    nama: target.nama,
    peran: target.peran,
    user: target.user,
    passwordHash,
    passwordUpdatedAt: nowModernTimestamp(),
    isDefaultPassword: false,
    mustChangePassword: false,
  };

  return {
    ok: true,
    accounts: params.accounts.map((a) => (a.id === target.id ? updatedAccount : a)),
    updatedAccount,
  };
}

export async function resetAccountPasswordByOperator(params: {
  accounts: AkunGTK[];
  targetAccountId: string;
  newPassword: string;
  confirmPassword: string;
  mustChangeOnNextLogin?: boolean;
}): Promise<
  | { ok: true; accounts: AkunGTK[]; updatedAccount: AkunGTK }
  | { ok: false; error: string }
> {
  const target = params.accounts.find((a) => a.id === params.targetAccountId);
  if (!target) {
    return { ok: false, error: 'Akun target tidak ditemukan.' };
  }

  if (params.newPassword !== params.confirmPassword) {
    return { ok: false, error: 'Konfirmasi kata sandi reset tidak cocok.' };
  }

  const strength = evaluatePasswordStrength(params.newPassword, target.user);
  if (!strength.isAcceptable) {
    return {
      ok: false,
      error: strength.errors[0] ?? 'Kata sandi reset belum memenuhi standar keamanan.',
    };
  }

  const passwordHash = await hashPassword(params.newPassword);
  const updatedAccount: AkunGTK = {
    id: target.id,
    nama: target.nama,
    peran: target.peran,
    user: target.user,
    passwordHash,
    passwordUpdatedAt: nowModernTimestamp(),
    isDefaultPassword: false,
    mustChangePassword: Boolean(params.mustChangeOnNextLogin),
  };

  return {
    ok: true,
    accounts: params.accounts.map((a) => (a.id === target.id ? updatedAccount : a)),
    updatedAccount,
  };
}
