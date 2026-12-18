import React from 'react';
import { AlertTriangle, ExternalLink, RotateCcw } from 'lucide-react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const rawMsg = error?.message ?? 'Terjadi gangguan saat memproses data.';
    const isQuotaError =
      rawMsg.includes('Quota exceeded') ||
      rawMsg.includes('Free daily') ||
      rawMsg.includes('resource-exhausted');

    let friendly = rawMsg;
    try {
      const parsed = JSON.parse(rawMsg) as { error?: string; path?: string; operationType?: string };
      if (parsed && parsed.error) {
        friendly = parsed.error.includes('Missing or insufficient permissions')
          ? `Akses data (${parsed.operationType ?? 'read'} pada ${parsed.path ?? 'koleksi'}) membutuhkan verifikasi akun Google resmi madrasah.`
          : parsed.error;
      }
    } catch {
      // plain text error message
    }

    return {
      hasError: true,
      message: friendly,
      isQuotaError,
    };
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {this.state.isQuotaError
                  ? 'Batas Kuota Harian Database Tercapai'
                  : 'Gangguan Sinkronisasi Data'}
              </h2>
              <p className="text-xs text-slate-500">Portal Layanan MTsS Nurrosyidiyah</p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-4">
            {this.state.message}
          </p>

          {this.state.isQuotaError && (
            <div className="text-xs text-slate-600 space-y-2 bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p>
                Kuota gratis harian Firestore akan direset otomatis pada tengah malam waktu Pasifik. Anda dapat memeriksa paket Spark/Blaze di konsol Firebase:
              </p>
              <a
                href={upgradeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-bold text-[#046c4e] hover:underline"
              >
                <span>Buka Konsol Firestore</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '', isQuotaError: false });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#046c4e] hover:bg-[#057a55] text-white text-xs font-bold cursor-pointer transition"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Muat Ulang Halaman</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
