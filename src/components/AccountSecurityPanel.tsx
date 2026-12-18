import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { AkunGTK } from '../types/madrasah';
import { evaluatePasswordStrength } from '../utils/authSecurity';

interface AccountSecurityPanelProps {
  activeUser: AkunGTK;
  onChangeOwnPassword: (params: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
}

const STRENGTH_BAR_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-slate-200',
  1: 'bg-red-500',
  2: 'bg-amber-500',
  3: 'bg-emerald-500',
  4: 'bg-[#046c4e]',
};

const STRENGTH_TEXT_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'text-slate-500',
  1: 'text-red-600',
  2: 'text-amber-600',
  3: 'text-emerald-700',
  4: 'text-[#046c4e]',
};

export const AccountSecurityPanel: React.FC<AccountSecurityPanelProps> = ({
  activeUser,
  onChangeOwnPassword,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const strength = useMemo(
    () => evaluatePasswordStrength(newPassword, activeUser.user),
    [newPassword, activeUser.user]
  );

  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  const needsAttention = Boolean(
    activeUser.isDefaultPassword || activeUser.mustChangePassword
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const result = await onChangeOwnPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setSuccessMsg(
        'Kata sandi baru berhasil diamankan dengan enkripsi PBKDF2-SHA256. Gunakan kata sandi baru ini pada login berikutnya.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {needsAttention && (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-xs"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-amber-950">
              {activeUser.mustChangePassword
                ? 'Kata Sandi Baru Wajib Segera Diatur'
                : 'Akun Masih Menggunakan Kata Sandi Bawaan'}
            </h2>
            <p className="text-xs text-amber-900 mt-1 leading-relaxed">
              Demi menjaga kerahasiaan data siswa, nilai RDM, dan arsip Tata Usaha MTsS Nurrosyidiyah, segera ganti kata sandi Anda dengan kombinasi huruf besar, huruf kecil, angka, dan simbol.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Ganti Kata Sandi */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#046c4e] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Ganti Kata Sandi Akun
                </h2>
                <p className="text-xs text-slate-500">
                  Berlaku langsung untuk login Portal GTK &amp; TU
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 ${
                needsAttention
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-[#046c4e]'
              }`}
            >
              {needsAttention ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Perlu Pembaruan</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sandi Aman</span>
                </>
              )}
            </span>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-[#046c4e] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label
                htmlFor="sec-current-password"
                className="block font-bold text-slate-700 mb-1.5"
              >
                Kata Sandi Saat Ini
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <LockKeyhole className="w-4 h-4" aria-hidden="true" />
                </span>
                <input
                  id="sec-current-password"
                  type={showCurrent ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Masukkan kata sandi yang sedang dipakai"
                  className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#046c4e] focus:border-[#046c4e] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  aria-label={showCurrent ? 'Sembunyikan kata sandi saat ini' : 'Tampilkan kata sandi saat ini'}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="sec-new-password"
                className="block font-bold text-slate-700 mb-1.5"
              >
                Kata Sandi Baru
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                </span>
                <input
                  id="sec-new-password"
                  type={showNew ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 8 karakter (A-Z, a-z, 0-9, simbol)"
                  className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#046c4e] focus:border-[#046c4e] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Indikator Kekuatan Sandi */}
              <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-600">
                    Kekuatan Kata Sandi:
                  </span>
                  <span className={`text-[11px] font-extrabold ${STRENGTH_TEXT_COLORS[strength.score]}`}>
                    {newPassword ? strength.label : 'Belum diisi'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 rounded-full transition-colors ${
                        newPassword && strength.score >= step
                          ? STRENGTH_BAR_COLORS[strength.score]
                          : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
                  {[
                    { ok: strength.checklist.minLength, text: 'Minimal 8 karakter' },
                    { ok: strength.checklist.hasUpperAndLower, text: 'Huruf besar & kecil (A-z)' },
                    { ok: strength.checklist.hasNumber, text: 'Minimal 1 angka (0-9)' },
                    { ok: strength.checklist.hasSymbol, text: 'Simbol unik (!@#$) disarankan' },
                    { ok: strength.checklist.notSameAsUsername, text: 'Tidak memuat username' },
                    { ok: strength.checklist.notCommonWeak, text: 'Bukan kata sandi umum' },
                  ].map((item) => (
                    <li
                      key={item.text}
                      className={`flex items-center gap-1.5 ${
                        newPassword && item.ok ? 'text-[#046c4e] font-semibold' : 'text-slate-500'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          newPassword && item.ok ? 'text-[#046c4e]' : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <label
                htmlFor="sec-confirm-password"
                className="block font-bold text-slate-700 mb-1.5"
              >
                Konfirmasi Kata Sandi Baru
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                </span>
                <input
                  id="sec-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang kata sandi baru"
                  className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#046c4e] focus:border-[#046c4e] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={
                    showConfirm
                      ? 'Sembunyikan konfirmasi kata sandi'
                      : 'Tampilkan konfirmasi kata sandi'
                  }
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword.length > 0 && (
                <p
                  className={`mt-1 text-[11px] font-semibold ${
                    passwordsMatch ? 'text-[#046c4e]' : 'text-red-600'
                  }`}
                >
                  {passwordsMatch
                    ? 'Konfirmasi kata sandi sudah cocok.'
                    : 'Konfirmasi kata sandi belum sama.'}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#046c4e] hover:bg-[#057a55] disabled:opacity-60 text-white font-bold py-3 px-4 rounded-xl shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Mengenkripsi & Menyimpan...' : 'Simpan Kata Sandi Baru'}</span>
            </button>
          </form>
        </div>

        {/* Kartu Ringkasan Keamanan Akun & Panduan */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-slate-900 text-amber-300 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {activeUser.nama}
                </p>
                <p className="text-xs text-slate-500">
                  {activeUser.peran} · <span className="font-mono-tabular">{activeUser.user}</span>
                </p>
              </div>
            </div>

            <dl className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-500">Metode Proteksi</dt>
                <dd className="font-bold text-slate-800 font-mono-tabular">
                  PBKDF2-SHA256 (Acak Salt)
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-500">Status Kata Sandi</dt>
                <dd
                  className={`font-bold ${
                    needsAttention ? 'text-amber-700' : 'text-[#046c4e]'
                  }`}
                >
                  {needsAttention ? 'Sandi Awal / Perlu Ganti' : 'Terenkripsi & Pribadi'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-500">Pembaruan Terakhir</dt>
                <dd className="font-semibold text-slate-700 font-mono-tabular">
                  {activeUser.passwordUpdatedAt ?? 'Belum pernah diubah'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-slate-900 text-slate-200 rounded-2xl p-6 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Standar Keamanan Portal GTK &amp; TU</span>
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <li>
                • Kata sandi baru langsung diacak dengan fungsi kriptografi PBKDF2 dan tidak disimpan dalam teks terbuka.
              </li>
              <li>
                • Hindari penggunaan NIP, NUPTK, tanggal lahir, atau kode standar seperti <span className="font-mono-tabular text-amber-300">123456</span> / <span className="font-mono-tabular text-amber-300">mts2026</span>.
              </li>
              <li>
                • Jika lupa kata sandi, hubungi Admin Operator atau Kepala Madrasah untuk reset melalui Panel Operator.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
