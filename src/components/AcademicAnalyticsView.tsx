import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Search } from 'lucide-react';
import {
  CapaianMapel,
  JurnalMengajar,
  Siswa,
  TingkatKelas,
} from '../types/madrasah';
import { PancaCintaChart } from './charts/InteractiveCharts';
import { computeDashboardMetrics } from '../utils/analytics';

interface AcademicAnalyticsViewProps {
  siswa: Siswa[];
  jurnal: JurnalMengajar[];
  mapel: CapaianMapel[];
  onSyncMapelRDM: (mapelId: string) => void;
  onJumpToOperational: (subTab: 'siswa' | 'jurnal') => void;
}

export const AcademicAnalyticsView: React.FC<AcademicAnalyticsViewProps> = ({
  siswa,
  jurnal,
  mapel,
  onSyncMapelRDM,
  onJumpToOperational,
}) => {
  const [tingkat, setTingkat] = useState<TingkatKelas>('Semua');
  const [kelompok, setKelompok] = useState<string>('Semua');
  const [query, setQuery] = useState('');

  const filteredMapel = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mapel.filter((m) => {
      const okTingkat = tingkat === 'Semua' || m.tingkat === tingkat;
      const okKelompok = kelompok === 'Semua' || m.kelompok === kelompok;
      const okQuery =
        !q || m.mapel.toLowerCase().includes(q) || m.guruPengampu.toLowerCase().includes(q);
      return okTingkat && okKelompok && okQuery;
    });
  }, [mapel, tingkat, kelompok, query]);

  const siswaPerluPerhatian = useMemo(() => {
    return siswa
      .filter((s) => s.status === 'Aktif')
      .filter((s) => tingkat === 'Semua' || s.kelas.startsWith(`${tingkat}-`))
      .filter((s) => (s.kehadiranPersen ?? 100) < 92 || (s.rataNilai ?? 100) < 81)
      .sort((a, b) => (a.rataNilai ?? 0) - (b.rataNilai ?? 0));
  }, [siswa, tingkat]);

  const pancaCintaSummary = useMemo(() => {
    return computeDashboardMetrics({
      siswa,
      ppdb: [],
      jurnal,
      surat: [],
      mapel,
      filter: { tingkat, rombel: '', jalurPPDB: 'Semua', pencarian: '' },
    }).pancaCintaDistribusi;
  }, [siswa, jurnal, mapel, tingkat]);

  const avgTuntas =
    filteredMapel.length > 0
      ? (filteredMapel.reduce((sum, m) => sum + m.tuntasPersen, 0) / filteredMapel.length).toFixed(1)
      : '0.0';
  const avgNilai =
    filteredMapel.length > 0
      ? (filteredMapel.reduce((sum, m) => sum + m.rataRata, 0) / filteredMapel.length).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Filter tingkat akademik">
            {(['Semua', 'VII', 'VIII', 'IX'] as TingkatKelas[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTingkat(t)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tingkat === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'Semua' ? 'Semua Tingkat' : `Tingkat ${t}`}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter kelompok mata pelajaran"
            value={kelompok}
            onChange={(e) => setKelompok(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800"
          >
            <option value="Semua">Semua Kelompok Mapel</option>
            <option value="PAI & Bahasa Arab">PAI &amp; Bahasa Arab</option>
            <option value="Umum & Sains">Umum &amp; Sains</option>
            <option value="Muatan Lokal">Muatan Lokal</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari mapel atau guru..."
              aria-label="Cari mata pelajaran atau guru pengampu"
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#046c4e]"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="font-mono-tabular">
            Rata-rata Nilai: <strong className="text-slate-900">{avgNilai}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            Ketuntasan KKM: <strong className="text-[#046c4e]">{avgTuntas}%</strong>
          </span>
        </div>
      </div>

      {/* Capaian Mata Pelajaran RDM */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Capaian Ketuntasan Mata Pelajaran (RDM)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan rata-rata nilai terhadap KKM dan status sinkronisasi Rapor Digital Madrasah
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToOperational('jurnal')}
            className="text-xs font-semibold text-[#046c4e] hover:underline cursor-pointer"
          >
            Catat Jurnal Pembelajaran
          </button>
        </div>

        {filteredMapel.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Tidak ada mata pelajaran yang sesuai dengan filter saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">Mata Pelajaran</th>
                  <th className="py-2.5 px-3 font-semibold">Tingkat</th>
                  <th className="py-2.5 px-3 font-semibold">Guru Pengampu</th>
                  <th className="py-2.5 px-3 font-semibold text-right">KKM</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Rata-Rata</th>
                  <th className="py-2.5 px-3 font-semibold">Ketuntasan</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Status RDM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMapel.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{m.mapel}</div>
                      <div className="text-[11px] text-slate-500">{m.kelompok}</div>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular font-semibold text-slate-700">
                      Kelas {m.tingkat}
                    </td>
                    <td className="py-3 px-3 text-slate-700">{m.guruPengampu}</td>
                    <td className="py-3 px-3 font-mono-tabular text-right text-slate-600">{m.kkm}</td>
                    <td className="py-3 px-3 font-mono-tabular text-right font-bold text-slate-900">
                      {m.rataRata.toFixed(1)}
                    </td>
                    <td className="py-3 px-3 min-w-[140px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              m.tuntasPersen >= 85 ? 'bg-[#046c4e]' : 'bg-amber-500'
                            }`}
                            style={{ width: `${m.tuntasPersen}%` }}
                          />
                        </div>
                        <span className="font-mono-tabular font-semibold text-slate-700 w-9 text-right">
                          {m.tuntasPersen}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {m.sinkronRDM ? (
                        <span className="inline-flex items-center gap-1 text-[#046c4e] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Tersinkron
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSyncMapelRDM(m.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-md transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          Sinkronkan RDM
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom 2-column: Early Warning + Panca Cinta */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Peringatan Dini Kehadiran &amp; Akademik Siswa
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Siswa aktif dengan kehadiran di bawah 92% atau rata-rata nilai di bawah 81
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToOperational('siswa')}
              className="text-xs font-semibold text-[#046c4e] hover:underline cursor-pointer"
            >
              Buka Buku Induk
            </button>
          </div>

          {siswaPerluPerhatian.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Seluruh siswa pada filter ini memenuhi ambang kehadiran dan nilai minimal.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Nama Siswa</th>
                    <th className="py-2.5 px-3 font-semibold">Rombel</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Kehadiran</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Rata Nilai</th>
                    <th className="py-2.5 px-3 font-semibold">Indikator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {siswaPerluPerhatian.map((s) => {
                    const lowKehadiran = (s.kehadiranPersen ?? 100) < 92;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{s.nama}</td>
                        <td className="py-2.5 px-3 font-mono-tabular text-slate-700">{s.kelas}</td>
                        <td
                          className={`py-2.5 px-3 font-mono-tabular text-right font-semibold ${
                            lowKehadiran ? 'text-red-700' : 'text-slate-700'
                          }`}
                        >
                          {s.kehadiranPersen ?? 95}%
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular text-right font-semibold text-slate-900">
                          {s.rataNilai ?? 82}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="inline-flex items-center gap-1 text-amber-800 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            {lowKehadiran ? 'Pantau Kehadiran' : 'Pengayaan Nilai'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Distribusi Pilar Panca Cinta
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Keseimbangan karakter pada {tingkat === 'Semua' ? 'semua tingkat' : `Tingkat ${tingkat}`}
          </p>
          <PancaCintaChart
            data={pancaCintaSummary}
            onSelectPilar={() => onJumpToOperational('jurnal')}
          />
        </div>
      </div>
    </div>
  );
};
