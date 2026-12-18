import React, { useMemo, useState } from 'react';
import { ArrowRight, Users } from 'lucide-react';
import { KAPASITAS_PER_ROMBEL } from '../data/seedData';
import { JalurPPDB, PendaftarPPDB, Siswa } from '../types/madrasah';
import { computeDashboardMetrics } from '../utils/analytics';
import { DonutBreakdownChart } from './charts/InteractiveCharts';

interface PpdbAnalyticsViewProps {
  siswa: Siswa[];
  ppdb: PendaftarPPDB[];
  onJumpToPPDB: () => void;
}

const ROMBEL_VII = ['VII-A', 'VII-B', 'VII-C', 'VII-D', 'VII-E'];

export const PpdbAnalyticsView: React.FC<PpdbAnalyticsViewProps> = ({
  siswa,
  ppdb,
  onJumpToPPDB,
}) => {
  const [selectedJalur, setSelectedJalur] = useState<'Semua' | JalurPPDB>('Semua');

  const analytics = useMemo(
    () =>
      computeDashboardMetrics({
        siswa,
        ppdb,
        jurnal: [],
        surat: [],
        mapel: [],
        filter: {
          tingkat: 'Semua',
          rombel: '',
          jalurPPDB: selectedJalur,
          pencarian: '',
        },
      }),
    [siswa, ppdb, selectedJalur]
  );

  const rombelPlanning = useMemo(() => {
    return ROMBEL_VII.map((rombel) => {
      const existing = siswa.filter((s) => s.status === 'Aktif' && s.kelas === rombel).length;
      const incomingApproved = ppdb.filter(
        (p) => p.status === 'Diterima' && !p.migrated && p.targetKelas === rombel
      ).length;
      const projected = existing + incomingApproved;
      const sisaKursi = Math.max(0, KAPASITAS_PER_ROMBEL - projected);
      return {
        rombel,
        existing,
        incomingApproved,
        projected,
        kapasitas: KAPASITAS_PER_ROMBEL,
        sisaKursi,
      };
    });
  }, [siswa, ppdb]);

  const funnelStages = [
    { label: 'Total Pendaftar Masuk', count: analytics.totalPPDB, color: 'bg-slate-800' },
    { label: 'Menunggu Verifikasi', count: analytics.ppdbMenunggu, color: 'bg-amber-600' },
    { label: 'Perlu Perbaikan Berkas', count: analytics.ppdbPerbaikan, color: 'bg-sky-600' },
    { label: 'Dinyatakan Diterima', count: analytics.ppdbDiterima, color: 'bg-[#046c4e]' },
    { label: 'Terserap di Buku Induk', count: analytics.ppdbTerserapBukuInduk, color: 'bg-emerald-800' },
  ];

  const maxFunnel = Math.max(1, analytics.totalPPDB);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Analitik Penerimaan Peserta Didik Baru (PPDB) &amp; Kapasitas Rombel VII
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pantau konversi pendaftar, sekolah pengirim terbanyak, dan proyeksi daya tampung kelas VII-A hingga VII-E
          </p>
        </div>
        <button
          type="button"
          onClick={onJumpToPPDB}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Kelola Loket Verifikasi PPDB</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Funnel & Jalur Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Funnel Seleksi &amp; Penyerapan</h3>
          <p className="text-xs text-slate-500 mb-5">
            Rasio penerimaan: <strong className="font-mono-tabular text-[#046c4e]">{analytics.konversiPPDBPersen}%</strong> dari total pendaftar
          </p>

          <div className="space-y-4">
            {funnelStages.map((stage) => {
              const pct = Math.round((stage.count / maxFunnel) * 100);
              return (
                <div key={stage.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{stage.label}</span>
                    <span className="font-mono-tabular font-bold text-slate-900">
                      {stage.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${stage.color} transition-all duration-300`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Komposisi Jalur Pendaftaran</h3>
          <p className="text-xs text-slate-500 mb-5">
            Klik jalur pada grafik atau daftar untuk memfilter statistik funnel
          </p>
          <DonutBreakdownChart
            data={analytics.ppdbPerJalur}
            total={analytics.totalPPDB}
            selectedJalur={selectedJalur}
            onSelectJalur={setSelectedJalur}
          />
        </div>
      </div>

      {/* Rombel VII Capacity Projection + Top Feeder Schools */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Proyeksi Daya Tampung Rombel VII-A s.d. VII-E
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Menggabungkan siswa terdaftar di Buku Induk dan pendaftar Diterima yang siap migrasi (kapasitas ideal {KAPASITAS_PER_ROMBEL} siswa/rombel)
              </p>
            </div>
            <Users className="w-4 h-4 text-[#046c4e] shrink-0" aria-hidden="true" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">Rombel</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Buku Induk</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Antrean Diterima</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Proyeksi Total</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Sisa Kursi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rombelPlanning.map((r) => (
                  <tr key={r.rombel} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono-tabular font-bold text-slate-900">{r.rombel}</td>
                    <td className="py-2.5 px-3 font-mono-tabular text-right text-slate-700">{r.existing}</td>
                    <td className="py-2.5 px-3 font-mono-tabular text-right text-amber-700 font-semibold">
                      +{r.incomingApproved}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-right font-bold text-slate-900">
                      {r.projected} / {r.kapasitas}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-right font-semibold text-[#046c4e]">
                      {r.sisaKursi} kursi
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Asal Sekolah (SD/MI) Teratas</h3>
          <p className="text-xs text-slate-500 mb-4">
            Pemetaan sekolah pengirim pendaftar untuk prioritas sosialisasi PPDB
          </p>
          {analytics.asalSekolahTeratas.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Belum ada data pendaftar.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {analytics.asalSekolahTeratas.map((item, idx) => (
                <div key={item.asal} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-slate-800">
                    <span className="font-mono-tabular text-slate-400 mr-2">0{idx + 1}.</span>
                    {item.asal}
                  </span>
                  <span className="font-mono-tabular font-bold text-[#046c4e]">
                    {item.jumlah} pendaftar
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
