import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { SEED_AKUN_GTK } from '../data/seedData';
import { AkunGTK, PeranPengguna } from '../types/madrasah';
import { verifyAccountPassword } from '../utils/authSecurity';

interface LoginModalProps {
  open: boolean;
  initialRole?: PeranPengguna;
  accounts: AkunGTK[];
  firebaseUser?: FirebaseUser | null;
  cloudAuthorized?: boolean;
  onGoogleLogin?: (preferredRole: PeranPengguna) => Promise<{ ok: true } | { ok: false; error: string }>;
  onClose: () => void;
  onSuccess: (account: AkunGTK) => void;
}

const ROLE_OPTIONS: Array<{ value: PeranPengguna; label: string }> = [
  { value: 'Guru', label: 'Guru' },
  { value: 'Tata Usaha', label: 'Staf TU' },
  { value: 'Operator', label: 'Operator' },
  { value: 'Kepala Madrasah', label: 'Kamad' },
];

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 20_000;

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  initialRole = 'Guru',
  accounts,
  firebaseUser,
  cloudAuthorized = false,
  onGoogleLogin,
  onClose,
  onSuccess,
}) => {
  const [selectedRole, setSelectedRole] = useState<PeranPengguna>(initialRole);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntilMs, setLockedUntilMs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const wasOpenRef = React.useRef(false);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      setSelectedRole(initialRole);
      const match = accounts.find((a) => a.peran === initialRole);
      setUsername(match?.user ?? '');
      setPassword('');
      setShowPass(false);
      setErrorMsg('');
    }
  }, [open, initialRole, accounts]);

  useEffect(() => {
    if (!lockedUntilMs || lockedUntilMs <= Date.now()) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= lockedUntilMs) {
        setLockedUntilMs(0);
        setFailedAttempts(0);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [lockedUntilMs]);

  const currentAccountPreview = useMemo(
    () =>
      accounts.find(
        (a) =>
          a.user.toLowerCase() === username.trim().toLowerCase() &&
          a.peran === selectedRole
      ) ?? null,
    [accounts, username, selectedRole]
  );

  const defaultSeedPassForCurrent = useMemo(() => {
    if (!currentAccountPreview?.isDefaultPassword) return null;
    const seed = SEED_AKUN_GTK.find((s) => s.id === currentAccountPreview.id);
    return seed?.pass ?? null;
  }, [currentAccountPreview]);

  if (!open) return null;

  const remainingLockSeconds =
    lockedUntilMs > nowMs ? Math.ceil((lockedUntilMs - nowMs) / 1000) : 0;

  const handleSelectRole = (role: PeranPengguna) => {
    setSelectedRole(role);
    setErrorMsg('');
    setPassword('');
    setShowPass(false);
    const match = accounts.find((a) => a.peran === role);
    setUsername(match?.user ?? '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (remainingLockSeconds > 0) {
      setErrorMsg(
        `Terlalu banyak percobaan gagal. Silakan tunggu ${remainingLockSeconds} detik sebelum mencoba lagi.`
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const candidate = accounts.find(
        (a) =>
          a.user.toLowerCase() === username.trim().toLowerCase() &&
          a.peran === selectedRole
      );
      const valid = candidate ? await verifyAccountPassword(candidate, password) : false;

      if (!candidate || !valid) {
        const nextFailed = failedAttempts + 1;
        setFailedAttempts(nextFailed);
        if (nextFailed >= MAX_FAILED_ATTEMPTS) {
          const until = Date.now() + LOCKOUT_DURATION_MS;
          setLockedUntilMs(until);
          setNowMs(Date.now());
          setErrorMsg(
            'Terlalu banyak percobaan login gagal (5x). Akses login dikunci sementara selama 20 detik.'
          );
        } else {
          setErrorMsg(
            `Username, kata sandi, atau peran akses tidak sesuai. Sisa percobaan sebelum jeda keamanan: ${MAX_FAILED_ATTEMPTS - nextFailed}x.`
          );
        }
        return;
      }

      setFailedAttempts(0);
      setLockedUntilMs(0);
      setPassword('');
      onSuccess(candidate);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup jendela login"
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-white border border-slate-200 p-1.5 shadow-xs flex items-center justify-center">
            <img
              src="/assets/aistudio/logo-mts_98e52e25.png"
              alt="Logo MTsS Nurrosyidiyah"
              className="w-full h-full object-contain"
            />
          </div>
          <h3 id="login-modal-title" className="text-xl font-extrabold text-slate-900">
            Portal Internal GTK &amp; TU
          </h3>
          <p className="text-xs text-slate-500 mt-1">MTsS Nurrosyidiyah Kota Bogor</p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Pilih Peran Akses
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Pilih peran akses">
              {ROLE_OPTIONS.map((opt) => {
                const active = selectedRole === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => handleSelectRole(opt.value)}
                    className={`text-center py-2.5 px-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      active
                        ? opt.value === 'Operator'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-[#046c4e] text-white border-[#046c4e]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="login-username" className="block text-xs font-bold text-slate-700 mb-1">
              NUPTK / PegID / Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <User className="w-4 h-4" aria-hidden="true" />
              </span>
              <input
                id="login-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: ahmad.fauzi"
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#046c4e] focus:border-[#046c4e] outline-none transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="block text-xs font-bold text-slate-700">
                Kata Sandi
              </label>
              {currentAccountPreview && !currentAccountPreview.isDefaultPassword && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#046c4e]">
                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                  <span>Sandi Pribadi Aktif</span>
                </span>
              )}
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <KeyRound className="w-4 h-4" aria-hidden="true" />
              </span>
              <input
                id="login-password"
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi Anda"
                className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#046c4e] focus:border-[#046c4e] outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {defaultSeedPassForCurrent && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-start gap-2 text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Akun masih memakai sandi awal bawaan. Segera ganti setelah masuk.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPassword(defaultSeedPassForCurrent)}
                className="px-2.5 py-1.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold shrink-0 cursor-pointer transition"
              >
                Isi Sandi Awal
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || googleLoading || remainingLockSeconds > 0}
            className="w-full bg-[#046c4e] hover:bg-[#057a55] disabled:opacity-60 text-white font-bold py-3 rounded-xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            <span>
              {remainingLockSeconds > 0
                ? `Tunggu ${remainingLockSeconds} detik...`
                : submitting
                  ? 'Memverifikasi Sandi...'
                  : 'Masuk ke Ruang Kerja'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        {onGoogleLogin && (
          <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5">
            <button
              type="button"
              disabled={googleLoading || submitting}
              onClick={async () => {
                setErrorMsg('');
                setGoogleLoading(true);
                try {
                  const res = await onGoogleLogin(selectedRole);
                  if (!res.ok) {
                    setErrorMsg(res.error);
                  }
                } finally {
                  setGoogleLoading(false);
                }
              }}
              className="w-full bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-xs"
            >
              <ShieldCheck className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
              <span>
                {googleLoading
                  ? 'Menghubungkan Akun Google...'
                  : firebaseUser && cloudAuthorized
                    ? `Masuk via Google (${firebaseUser.email})`
                    : 'Masuk dengan Akun Google (Sinkron Cloud)'}
              </span>
            </button>
            <p className="text-[11px] text-center text-slate-500 leading-relaxed">
              Login Google memverifikasi akun pengelola resmi agar perubahan data langsung tersimpan ke cloud.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
