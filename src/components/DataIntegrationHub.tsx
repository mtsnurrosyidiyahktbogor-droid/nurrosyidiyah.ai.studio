import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  DownloadCloud,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import {
  HasilAnalitikDasbor,
  LogAudit,
  PeranPengguna,
  SumberDataIntegrasi,
  ViewId,
} from '../types/madrasah';
import { formatTanggalWaktuModern } from '../utils/dateFormat';

interface DataIntegrationHubProps {
  role: PeranPengguna;
  onChangeRole: (role: PeranPengguna) => void;
  maskPII: boolean;
  onToggleMaskPII: () => void;
  sources: SumberDataIntegrasi[];
  auditLogs: LogAudit[];
  auditIssues: HasilAnalitikDasbor['masalahDataAudit'];
  skorKesiapanEMIS: number;
  onSyncSource: (sourceId: string) => void;
  onSyncAllSources: () => void;
  onDownloadBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
  onImportCsvSiswa: (file: File) => void;
  onNavigateToFix: (view: ViewId, subTab?: 'siswa' | 'ppdb' | 'jurnal' | 'surat') => void;
}

const ROLES: Array<{ role: PeranPengguna; scope: string }> = [
  { role: 'Kepala Madrasah', scope: 'Akses penuh dasbor analitik, keputusan strategis, dan audit sistem' },
  { role: 'Operator', scope: 'Sinkronisasi EMIS/SIMPATIKA, backup/restore JSON, impor CSV, dan kelola data master' },
  { role: 'Tata Usaha', scope: 'Pengelolaan Buku Induk, Loket PPDB Online, migrasi rombel, dan E-Surat TU' },
  { role: 'Guru', scope: 'Input Jurnal Mengajar Panca Cinta, analitik RDM, dan pemantauan kehadiran siswa' },
];

export const DataIntegrationHub: React.FC<DataIntegrationHubProps> = ({
  role,
  onChangeRole,
  maskPII,
  onToggleMaskPII,
  sources,
  auditLogs,
  auditIssues,
  skorKesiapanEMIS,
  onSyncSource,
  onSyncAllSources,
  onDownloadBackupJson,
  onImportBackupJson,
  onImportCsvSiswa,
  onNavigateToFix,
}) => {
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const triggerNotice = (text: string) => {
    setStatusNotice(text);
    setTimeout(() => setStatusNotice(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Integration Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Integrasi Multi-Sumber Data, Keamanan &amp; Audit Kualitas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sinkronisasi real-time antar-modul madrasah, impor CSV/JSON terstandar, dan kontrol privasi NIK/NISN
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMaskPII}
            aria-pressed={maskPII}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              maskPII
                ? 'bg-emerald-50 border-[#046c4e] text-[#046c4e]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {maskPII ? <EyeOff className="w-3.5 h-3.5" aria-hidden="true" /> : <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
            {maskPII ? 'Sensor NIK & WA: Aktif' : 'Sensor NIK & WA: Nonaktif'}
          </button>

          <button
            type="button"
            onClick={() => {
              onSyncAllSources();
              triggerNotice('Seluruh konektor sumber data madrasah berhasil disinkronkan.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Sinkronkan Semua Sumber
          </button>
        </div>
      </div>

      {statusNotice && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#046c4e] shrink-0" aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Connected Data Sources Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900">Konektor Sumber Data Terintegrasi</h3>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-slate-600">
            Kesiapan EMIS: {skorKesiapanEMIS}%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Sumber Data</th>
                <th className="py-2.5 px-3 font-semibold">Kategori</th>
                <th className="py-2.5 px-3 font-semibold">Keamanan</th>
                <th className="py-2.5 px-3 font-semibold text-right">Rekord</th>
                <th className="py-2.5 px-3 font-semibold">Terakhir Sinkron</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sources.map((src) => (
                <tr key={src.id} className="hover:bg-slate-50">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{src.nama}</div>
                    <div className="text-[11px] text-slate-500">{src.deskripsi}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-700">{src.kategori}</td>
                  <td className="py-3 px-3 text-slate-600">{src.enkripsi}</td>
                  <td className="py-3 px-3 font-mono-tabular text-right font-semibold text-slate-900">
                    {src.jumlahRekord}
                  </td>
                  <td className="py-3 px-3 font-mono-tabular text-slate-600">{src.terakhirSinkron}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`font-semibold ${
                        src.status === 'Terhubung'
                          ? 'text-[#046c4e]'
                          : src.status === 'Perlu Sinkron'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {src.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        onSyncSource(src.id);
                        triggerNotice(`Sumber data "${src.nama}" berhasil diperbarui.`);
                      }}
                      className="px-2.5 py-1 text-xs font-semibold text-[#046c4e] border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 rounded-md cursor-pointer"
                    >
                      Sinkron
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Import/Export + Data Quality Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Pertukaran Data &amp; Backup Portal (JSON / CSV)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Kompatibel penuh dengan format cadangan Portal MTsS Nurrosyidiyah dan template CSV EMIS
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={onDownloadBackupJson}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <DownloadCloud className="w-4 h-4" aria-hidden="true" />
              Unduh Backup Lengkap Portal (.JSON)
            </button>

            <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer">
              <UploadCloud className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
              <span>Pulihkan dari Backup Portal (.JSON)</span>
              <input
                type="file"
                accept=".json"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportBackupJson(file);
                  e.target.value = '';
                }}
              />
            </label>

            <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#046c4e] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer">
              <UploadCloud className="w-4 h-4" aria-hidden="true" />
              <span>Impor Data Siswa Massal (.CSV)</span>
              <input
                type="file"
                accept=".csv"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportCsvSiswa(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Kontrol Akses Berbasis Peran (RBAC)
              </h4>
            </div>
            <div className="space-y-2">
              {ROLES.map((item) => {
                const active = role === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => onChangeRole(item.role)}
                    aria-pressed={active}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-50 border-[#046c4e] text-slate-900'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>{item.role}</span>
                      {active && <span className="text-[#046c4e]">Aktif</span>}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{item.scope}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {/* Data Quality Audit */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Audit Anomali &amp; Kesiapan Data EMIS / RDM
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Deteksi otomatis data tidak lengkap agar pelaporan madrasah akurat
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-amber-700">
                {auditIssues.length} temuan
              </span>
            </div>

            {auditIssues.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#046c4e] font-semibold">
                Tidak ada anomali data. Seluruh NIK, NISN, migrasi PPDB, dan sinkronisasi RDM lengkap.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {auditIssues.map((issue) => (
                  <div key={issue.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {issue.tipe} · {issue.entitas}
                      </div>
                      <div className="text-slate-500 mt-0.5">{issue.keterangan}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateToFix(issue.targetView, issue.targetSubTab)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#046c4e] bg-emerald-50 hover:bg-emerald-100 rounded-md whitespace-nowrap cursor-pointer"
                    >
                      Tindak Lanjuti
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit Trail */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Log Aktivitas &amp; Keamanan Terkini</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2 px-3 font-semibold">Waktu</th>
                    <th className="py-2 px-3 font-semibold">Pengguna</th>
                    <th className="py-2 px-3 font-semibold">Aktivitas</th>
                    <th className="py-2 px-3 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.slice(0, 6).map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-500 whitespace-nowrap">
                        {formatTanggalWaktuModern(log.waktu)}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{log.aktor}</div>
                        <div className="text-[11px] text-slate-500">{log.peran}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{log.aksi}</td>
                      <td
                        className={`py-2.5 px-3 text-right font-semibold ${
                          log.status === 'Berhasil' ? 'text-[#046c4e]' : 'text-amber-700'
                        }`}
                      >
                        {log.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
