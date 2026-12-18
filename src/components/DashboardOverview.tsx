import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  RotateCcw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { DAFTAR_ROMBEL } from '../data/seedData';
import {
  FilterAnalitik,
  HasilAnalitikDasbor,
  JalurPPDB,
  TingkatKelas,
  TrenBulanan,
  ViewId,
} from '../types/madrasah';
import {
  AttendanceAcademicTrendChart,
  DonutBreakdownChart,
  PancaCintaChart,
  RombelDistributionChart,
} from './charts/InteractiveCharts';

interface DashboardOverviewProps {
  analytics: HasilAnalitikDasbor;
  trenBulanan: TrenBulanan[];
  filter: FilterAnalitik;
  onFilterChange: (next: FilterAnalitik) => void;
  onNavigate: (view: ViewId, subTab?: 'siswa' | 'ppdb' | 'jurnal' | 'surat') => void;
  onExportSummary: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  analytics,
  trenBulanan,
  filter,
  onFilterChange,
  onNavigate,
  onExportSummary,
}) => {
  const tingkatOptions: TingkatKelas[] = ['Semua', 'VII', 'VIII', 'IX'];
  const jalurOptions: Array<'Semua' | JalurPPDB> = ['Semua', 'Reguler', 'Tahfidz', 'Prestasi', 'Afirmasi'];

  const hasActiveFilter =
    filter.tingkat !== 'Semua' ||
    filter.rombel !== '' ||
    filter.jalurPPDB !== 'Semua' ||
    filter.pencarian.trim() !== '';

  return (
    <div className="space-y-6">
      {/* Filter & Action Toolbar */}
      <section
        aria-label="Filter analitik real-time"
        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Filter tingkat kelas">
            {tingkatOptions.map((t) => {
              const active = filter.tingkat === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onFilterChange({ ...filter, tingkat: t, rombel: '' })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'Semua' ? 'Semua Tingkat' : `Kelas ${t}`}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-rombel-overview" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
              Rombel
            </label>
            <select
              id="filter-rombel-overview"
              value={filter.rombel}
              onChange={(e) => onFilterChange({ ...filter, rombel: e.target.value })}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#046c4e]"
            >
              <option value="">Semua Rombel</option>
              {DAFTAR_ROMBEL.filter(
                (r) => filter.tingkat === 'Semua' || r.startsWith(`${filter.tingkat}-`)
              ).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-jalur-overview" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
              Jalur PPDB
            </label>
            <select
              id="filter-jalur-overview"
              value={filter.jalurPPDB}
              onChange={(e) =>
                onFilterChange({ ...filter, jalurPPDB: e.target.value as 'Semua' | JalurPPDB })
              }
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#046c4e]"
            >
              {jalurOptions.map((j) => (
                <option key={j} value={j}>
                  {j === 'Semua' ? 'Semua Jalur' : j}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() =>
                onFilterChange({ tingkat: 'Semua', rombel: '', jalurPPDB: 'Semua', pencarian: '' })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onExportSummary}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Unduh Ringkasan CSV
        </button>
      </section>

      {/* Primary KPI Strip */}
      <section aria-label="Indikator kinerja utama madrasah" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="text-xs font-semibold text-slate-500">Peserta Didik Aktif</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-3xl font-extrabold text-slate-900">
              {analytics.totalSiswaAktif}
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[#046c4e]">
              {analytics.lakiAktif}L / {analytics.perempuanAktif}P
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span className="truncate">Total Buku Induk: {analytics.totalSiswaSemuaStatus}</span>
            <button
              type="button"
              onClick={() => onNavigate('operasional', 'siswa')}
              className="font-semibold text-[#046c4e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kelola
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="text-xs font-semibold text-slate-500">Tingkat Kehadiran Jurnal</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-3xl font-extrabold text-slate-900">
              {analytics.persenKehadiran}%
            </span>
            <span
              className={`font-mono-tabular text-xs font-semibold ${
                analytics.totalAbsenAlpa > 2 ? 'text-red-600' : 'text-[#046c4e]'
              }`}
            >
              {analytics.totalAbsenAlpa} Alpa · {analytics.totalAbsenSakitIzin} S/I
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span className="truncate">Dari {analytics.totalJurnal} entri jurnal</span>
            <button
              type="button"
              onClick={() => onNavigate('akademik')}
              className="font-semibold text-[#046c4e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Detail
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="text-xs font-semibold text-slate-500">Rata-Rata Capaian RDM</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-3xl font-extrabold text-slate-900">
              {analytics.rataNilaiAkademik}
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[#046c4e]">
              {analytics.persenKetuntasanKKM}% Tuntas KKM
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span className="truncate">Evaluasi Panca Cinta</span>
            <button
              type="button"
              onClick={() => onNavigate('akademik')}
              className="font-semibold text-[#046c4e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat Mapel
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="text-xs font-semibold text-slate-500">PPDB &amp; Kesiapan EMIS</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-3xl font-extrabold text-slate-900">
              {analytics.totalPPDB}
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-amber-700">
              {analytics.ppdbMenunggu} menunggu · EMIS {analytics.skorKesiapanEMIS}%
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span className="truncate">{analytics.ppdbDiterima} diterima ({analytics.konversiPPDBPersen}%)</span>
            <button
              type="button"
              onClick={() => onNavigate('ppdb')}
              className="font-semibold text-[#046c4e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Analisis PPDB
            </button>
          </div>
        </div>
      </section>

      {/* Main Interactive Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Distribusi Peserta Didik per Rombel
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Komposisi siswa aktif Kelas VII–IX (A–E) berdasarkan jenis kelamin
              </p>
            </div>
            {filter.rombel && (
              <button
                type="button"
                onClick={() => onFilterChange({ ...filter, rombel: '' })}
                className="text-xs font-semibold text-[#046c4e] hover:underline cursor-pointer"
              >
                Tampilkan Semua Rombel
              </button>
            )}
          </div>
          <RombelDistributionChart
            data={analytics.rombelBreakdown}
            selectedRombel={filter.rombel}
            onSelectRombel={(rombel) => onFilterChange({ ...filter, rombel })}
          />
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Tren Kehadiran &amp; Nilai Akademik
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pergerakan rata-rata bulanan Semester Ganjil 2026/2027
              </p>
            </div>
            <TrendingUp className="w-4 h-4 text-[#046c4e] shrink-0" aria-hidden="true" />
          </div>
          <AttendanceAcademicTrendChart data={trenBulanan} />
        </div>
      </section>

      {/* Decision Support + Panca Cinta + PPDB Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Decision Support Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Rekomendasi Keputusan Cepat
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Prioritas tindakan otomatis dari analisis data terkini
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-slate-600">
              {analytics.rekomendasi.length} butir
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {analytics.rekomendasi.map((rec) => {
              const isHigh = rec.prioritas === 'Tinggi';
              const isMed = rec.prioritas === 'Sedang';
              return (
                <div key={rec.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 font-medium">
                      {rec.kategori}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isHigh
                          ? 'text-red-700'
                          : isMed
                            ? 'text-amber-700'
                            : 'text-[#046c4e]'
                      }`}
                    >
                      {isHigh || isMed ? (
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      Prioritas {rec.prioritas}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">
                    {rec.judul}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {rec.ringkasan}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate(rec.targetView, rec.targetSubTab)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#046c4e] hover:underline cursor-pointer"
                  >
                    <span>{rec.tindakanLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Panca Cinta Coverage */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Cakupan Kurikulum Panca Cinta
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribusi insersi 5 pilar karakter pada jurnal guru
            </p>
          </div>
          <PancaCintaChart
            data={analytics.pancaCintaDistribusi}
            onSelectPilar={() => onNavigate('operasional', 'jurnal')}
          />
        </div>

        {/* PPDB Jalur Breakdown */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Sebaran Jalur PPDB
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Klik jalur untuk memfilter sebaran pendaftar
            </p>
          </div>
          <DonutBreakdownChart
            data={analytics.ppdbPerJalur}
            total={analytics.totalPPDB}
            selectedJalur={filter.jalurPPDB}
            onSelectJalur={(jalurPPDB) => onFilterChange({ ...filter, jalurPPDB })}
            layout="vertical"
          />
        </div>
      </section>
    </div>
  );
};
