import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Printer,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { DAFTAR_ROMBEL } from '../data/seedData';
import {
  ArsipSurat,
  JalurPPDB,
  JenisKelamin,
  JurnalMengajar,
  PendaftarPPDB,
  PeranPengguna,
  PilarPancaCinta,
  ProfilPimpinan,
  Siswa,
  StatusPPDB,
  StatusSiswa,
} from '../types/madrasah';
import { maskSensitiveValue } from '../utils/analytics';
import {
  formatTanggalModern,
  todayFormalDate,
  todayIsoDate,
} from '../utils/dateFormat';

interface OperationalWorkspaceProps {
  activeSubTab: 'siswa' | 'ppdb' | 'jurnal' | 'surat';
  onChangeSubTab: (tab: 'siswa' | 'ppdb' | 'jurnal' | 'surat') => void;
  role: PeranPengguna;
  maskPII: boolean;
  profil: ProfilPimpinan;
  siswa: Siswa[];
  ppdb: PendaftarPPDB[];
  jurnal: JurnalMengajar[];
  surat: ArsipSurat[];
  onAddSiswa: (s: Omit<Siswa, 'id'>) => void;
  onDeleteSiswa: (id: string) => void;
  onExportSiswaCsv: () => void;
  onUpdatePPDBStatus: (id: string, status: StatusPPDB) => void;
  onUpdatePPDBTargetKelas: (id: string, kelas: string) => void;
  onMigratePPDB: (id: string) => void;
  onAddPPDB: (p: Omit<PendaftarPPDB, 'id' | 'noReg' | 'tanggal' | 'status' | 'noSK' | 'migrated'>) => void;
  onAddJurnal: (j: Omit<JurnalMengajar, 'id'>) => void;
  onDeleteJurnal: (id: string) => void;
  onAddSurat: (s: Omit<ArsipSurat, 'id' | 'tanggal'>) => void;
}

const PILAR_LIST: PilarPancaCinta[] = [
  '1. Cinta Allah & Rasul-Nya',
  '2. Cinta Ilmu Pengetahuan',
  '3. Cinta Lingkungan',
  '4. Cinta Diri & Sesama',
  '5. Cinta Tanah Air',
];

export const OperationalWorkspace: React.FC<OperationalWorkspaceProps> = ({
  activeSubTab,
  onChangeSubTab,
  role,
  maskPII,
  profil,
  siswa,
  ppdb,
  jurnal,
  surat,
  onAddSiswa,
  onDeleteSiswa,
  onExportSiswaCsv,
  onUpdatePPDBStatus,
  onUpdatePPDBTargetKelas,
  onMigratePPDB,
  onAddPPDB,
  onAddJurnal,
  onDeleteJurnal,
  onAddSurat,
}) => {
  const canEditTU = role === 'Operator' || role === 'Tata Usaha' || role === 'Kepala Madrasah';

  // State Buku Induk
  const [cariSiswa, setCariSiswa] = useState('');
  const [filterKelasSiswa, setFilterKelasSiswa] = useState('');
  const [sNis, setSNis] = useState('');
  const [sNisn, setSNisn] = useState('');
  const [sNik, setSNik] = useState('');
  const [sNama, setSNama] = useState('');
  const [sJk, setSJk] = useState<JenisKelamin>('L');
  const [sTtl, setSTtl] = useState('Bogor, 12 Mei 2014');
  const [sKelas, setSKelas] = useState('VII-A');
  const [sStatus, setSStatus] = useState<StatusSiswa>('Aktif');
  const [sAsal, setSAsal] = useState('');
  const [sHp, setSHp] = useState('');

  // State PPDB
  const [cariPpdb, setCariPpdb] = useState('');
  const [filterPpdbStatus, setFilterPpdbStatus] = useState('');
  const [pNama, setPNama] = useState('');
  const [pNisn, setPNisn] = useState('');
  const [pJalur, setPJalur] = useState<JalurPPDB>('Reguler');
  const [pAsal, setPAsal] = useState('');
  const [pJk, setPJk] = useState<JenisKelamin>('L');
  const [pHp, setPHp] = useState('');

  // State Jurnal
  const [jTanggal, setJTanggal] = useState(() => todayIsoDate());
  const [jGuru, setJGuru] = useState('Ahmad Fauzi, S.Pd.I');
  const [jMapel, setJMapel] = useState('');
  const [jKelas, setJKelas] = useState('VIII-A');
  const [jJam, setJJam] = useState('1 - 2');
  const [jPilar, setJPilar] = useState<PilarPancaCinta>('2. Cinta Ilmu Pengetahuan');
  const [jMateri, setJMateri] = useState('');
  const [jHadir, setJHadir] = useState(29);
  const [jSakit, setJSakit] = useState(1);
  const [jIzin, setJIzin] = useState(0);
  const [jAlpa, setJAlpa] = useState(0);

  // State E-Surat
  const [srNomor, setSrNomor] = useState(
    `${String(surat.length + 1).padStart(3, '0')}/MTs.10.22/PP.00.5/12/2026`
  );
  const [srNama, setSrNama] = useState('MUHAMMAD RIZKI RAMADHAN');
  const [srNisn, setSrNisn] = useState('242509001 / 0121199887');
  const [srKelas, setSrKelas] = useState('IX-A');
  const [srKeperluan, setSrKeperluan] = useState('Persyaratan Administrasi Bantuan Pendidikan / PIP');

  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const notify = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const filteredSiswa = useMemo(() => {
    const q = cariSiswa.trim().toLowerCase();
    return siswa.filter((s) => {
      const okQ =
        !q ||
        s.nama.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q);
      const okK = !filterKelasSiswa || s.kelas === filterKelasSiswa;
      return okQ && okK;
    });
  }, [siswa, cariSiswa, filterKelasSiswa]);

  const filteredPPDB = useMemo(() => {
    const q = cariPpdb.trim().toLowerCase();
    return ppdb.filter((p) => {
      const okQ =
        !q ||
        p.nama.toLowerCase().includes(q) ||
        p.noReg.toLowerCase().includes(q) ||
        p.asal.toLowerCase().includes(q);
      const okS = !filterPpdbStatus || p.status === filterPpdbStatus;
      return okQ && okS;
    });
  }, [ppdb, cariPpdb, filterPpdbStatus]);

  const handleSubmitSiswa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditTU) return;
    onAddSiswa({
      nis: sNis.trim(),
      nisn: sNisn.trim(),
      nik: sNik.trim(),
      nama: sNama.trim(),
      jk: sJk,
      ttl: sTtl.trim(),
      kelas: sKelas,
      status: sStatus,
      noSK: '',
      asal: sAsal.trim() || '-',
      ayah: '-',
      ibu: '-',
      hp: sHp.trim() || '-',
      alamat: 'Kota Bogor',
      rataNilai: 84,
      kehadiranPersen: 96,
    });
    setSNis('');
    setSNisn('');
    setSNik('');
    setSNama('');
    setSAsal('');
    setSHp('');
    notify('Data siswa baru berhasil ditambahkan ke Buku Induk dan langsung memperbarui dasbor analitik.');
  };

  const handleSubmitPPDB = (e: React.FormEvent) => {
    e.preventDefault();
    onAddPPDB({
      jalur: pJalur,
      nama: pNama.trim(),
      nisn: pNisn.trim(),
      nik: '',
      jk: pJk,
      ttl: 'Bogor, -',
      asal: pAsal.trim(),
      ayah: '-',
      ibu: '-',
      hp: pHp.trim(),
      alamat: 'Kota Bogor',
      berkas: ['Fotokopi KK', 'Fotokopi Akta Lahir'],
      targetKelas: 'VII-A',
    });
    setPNama('');
    setPNisn('');
    setPAsal('');
    setPHp('');
    notify('Pendaftar PPDB baru berhasil direkam ke antrean verifikasi.');
  };

  const handleSubmitJurnal = (e: React.FormEvent) => {
    e.preventDefault();
    onAddJurnal({
      tanggal: jTanggal,
      jam: jJam.trim(),
      guru: jGuru.trim(),
      mapel: jMapel.trim(),
      kelas: jKelas,
      materi: jMateri.trim(),
      pancaCinta: jPilar,
      hadir: Number(jHadir) || 0,
      sakit: Number(jSakit) || 0,
      izin: Number(jIzin) || 0,
      alpa: Number(jAlpa) || 0,
    });
    setJMapel('');
    setJMateri('');
    notify('Entri jurnal mengajar & insersi Panca Cinta berhasil disimpan.');
  };

  const handleSubmitSurat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditTU) return;
    onAddSurat({
      nomor: srNomor.trim(),
      jenis: 'Surat Keterangan Aktif',
      nama: srNama.trim().toUpperCase(),
      keperluan: srKeperluan.trim(),
    });
    const nextNum = String(surat.length + 2).padStart(3, '0');
    setSrNomor(`${nextNum}/MTs.10.22/PP.00.5/12/2026`);
    notify('Surat resmi berhasil dicatat ke Buku Agenda Surat Keluar.');
  };

  return (
    <div className="space-y-6">
      {/* Sub-Navigation */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Modul operasional madrasah">
          {[
            { id: 'siswa', label: `Buku Induk Siswa (${siswa.length})` },
            { id: 'ppdb', label: `Loket PPDB Online (${ppdb.length})` },
            { id: 'jurnal', label: `Jurnal Panca Cinta (${jurnal.length})` },
            { id: 'surat', label: `E-Surat Resmi (${surat.length})` },
          ].map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSubTab(tab.id as 'siswa' | 'ppdb' | 'jurnal' | 'surat')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#046c4e] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs text-slate-500 px-2">
          Peran aktif: <strong className="text-slate-800">{role}</strong>
          {maskPII && ' · NIK & WA Disensor'}
        </span>
      </div>

      {feedbackMsg && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-[#046c4e] shrink-0" aria-hidden="true" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* TAB 1: BUKU INDUK SISWA */}
      {activeSubTab === 'siswa' && (
        <div className="space-y-6">
          {canEditTU ? (
            <form
              onSubmit={handleSubmitSiswa}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Tambah Peserta Didik ke Buku Induk
                </h2>
                <span className="text-xs text-slate-500">
                  Otomatis memperbarui distribusi rombel &amp; audit EMIS
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div>
                  <label htmlFor="op-s-nis" className="block font-semibold text-slate-700 mb-1">
                    NIS *
                  </label>
                  <input
                    id="op-s-nis"
                    required
                    value={sNis}
                    onChange={(e) => setSNis(e.target.value)}
                    placeholder="262707099"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="op-s-nisn" className="block font-semibold text-slate-700 mb-1">
                    NISN (10 digit) *
                  </label>
                  <input
                    id="op-s-nisn"
                    required
                    value={sNisn}
                    onChange={(e) => setSNisn(e.target.value)}
                    placeholder="0141234567"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="op-s-nik" className="block font-semibold text-slate-700 mb-1">
                    NIK (16 digit)
                  </label>
                  <input
                    id="op-s-nik"
                    value={sNik}
                    onChange={(e) => setSNik(e.target.value)}
                    placeholder="327106..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="op-s-nama" className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    id="op-s-nama"
                    required
                    value={sNama}
                    onChange={(e) => setSNama(e.target.value)}
                    placeholder="Nama sesuai akta"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="op-s-jk" className="block font-semibold text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    id="op-s-jk"
                    value={sJk}
                    onChange={(e) => setSJk(e.target.value as JenisKelamin)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="op-s-kelas" className="block font-semibold text-slate-700 mb-1">
                    Rombel (VII–IX A–E)
                  </label>
                  <select
                    id="op-s-kelas"
                    value={sKelas}
                    onChange={(e) => setSKelas(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {DAFTAR_ROMBEL.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="op-s-asal" className="block font-semibold text-slate-700 mb-1">
                    Asal SD / MI
                  </label>
                  <input
                    id="op-s-asal"
                    value={sAsal}
                    onChange={(e) => setSAsal(e.target.value)}
                    placeholder="MI Nurrosyidiyah"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="op-s-hp" className="block font-semibold text-slate-700 mb-1">
                    No. WA Orang Tua
                  </label>
                  <input
                    id="op-s-hp"
                    value={sHp}
                    onChange={(e) => setSHp(e.target.value)}
                    placeholder="0812..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Simpan ke Buku Induk
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
              Mode baca untuk peran <strong>{role}</strong>. Perubahan master Buku Induk hanya diizinkan untuk peran Tata Usaha, Operator, atau Kepala Madrasah.
            </div>
          )}

          {/* Table Buku Induk */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="text"
                    value={cariSiswa}
                    onChange={(e) => setCariSiswa(e.target.value)}
                    placeholder="Cari nama, NIS, atau NISN..."
                    aria-label="Cari data siswa di Buku Induk"
                    className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <select
                  aria-label="Filter rombel siswa"
                  value={filterKelasSiswa}
                  onChange={(e) => setFilterKelasSiswa(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">Semua Rombel</option>
                  {DAFTAR_ROMBEL.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={onExportSiswaCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export CSV EMIS
              </button>
            </div>

            {filteredSiswa.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Tidak ada data siswa yang sesuai pencarian.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-2.5 px-3 font-semibold">NIS / NISN</th>
                      <th className="py-2.5 px-3 font-semibold">Nama Lengkap</th>
                      <th className="py-2.5 px-3 font-semibold">NIK</th>
                      <th className="py-2.5 px-3 font-semibold">Rombel</th>
                      <th className="py-2.5 px-3 font-semibold">WA Orang Tua</th>
                      <th className="py-2.5 px-3 font-semibold">Status</th>
                      {canEditTU && <th className="py-2.5 px-3 font-semibold text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSiswa.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono-tabular">
                          <div className="font-semibold text-slate-900">{s.nis}</div>
                          <div className="text-[11px] text-slate-500">NISN {s.nisn}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {s.nama} ({s.jk})
                          </div>
                          <div className="text-[11px] text-slate-500">{s.asal}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular text-slate-600">
                          {s.nik ? maskSensitiveValue(s.nik, maskPII, 4) : <span className="text-red-600 font-semibold">Kosong</span>}
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular font-semibold text-slate-800">{s.kelas}</td>
                        <td className="py-2.5 px-3 font-mono-tabular text-slate-600">
                          {maskSensitiveValue(s.hp, maskPII, 4)}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[#046c4e]">{s.status}</td>
                        {canEditTU && (
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteSiswa(s.id)}
                              aria-label={`Hapus siswa ${s.nama}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LOKET PPDB ONLINE */}
      {activeSubTab === 'ppdb' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSubmitPPDB}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">
              Registrasi Calon Peserta Didik Baru (PPDB)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label htmlFor="op-p-nama" className="block font-semibold text-slate-700 mb-1">
                  Nama Calon Siswa *
                </label>
                <input
                  id="op-p-nama"
                  required
                  value={pNama}
                  onChange={(e) => setPNama(e.target.value)}
                  placeholder="Nama lengkap"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="op-p-nisn" className="block font-semibold text-slate-700 mb-1">
                  NISN *
                </label>
                <input
                  id="op-p-nisn"
                  required
                  value={pNisn}
                  onChange={(e) => setPNisn(e.target.value)}
                  placeholder="10 digit NISN"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="op-p-jalur" className="block font-semibold text-slate-700 mb-1">
                  Jalur Pendaftaran
                </label>
                <select
                  id="op-p-jalur"
                  value={pJalur}
                  onChange={(e) => setPJalur(e.target.value as JalurPPDB)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Reguler">Reguler</option>
                  <option value="Tahfidz">Tahfidz</option>
                  <option value="Prestasi">Prestasi</option>
                  <option value="Afirmasi">Afirmasi</option>
                </select>
              </div>
              <div>
                <label htmlFor="op-p-asal" className="block font-semibold text-slate-700 mb-1">
                  Asal SD / MI *
                </label>
                <input
                  id="op-p-asal"
                  required
                  value={pAsal}
                  onChange={(e) => setPAsal(e.target.value)}
                  placeholder="SDN Kebon Pedes 1"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="op-p-jk" className="block font-semibold text-slate-700 mb-1">
                  Jenis Kelamin
                </label>
                <select
                  id="op-p-jk"
                  value={pJk}
                  onChange={(e) => setPJk(e.target.value as JenisKelamin)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div>
                <label htmlFor="op-p-hp" className="block font-semibold text-slate-700 mb-1">
                  No. WhatsApp Wali *
                </label>
                <input
                  id="op-p-hp"
                  required
                  value={pHp}
                  onChange={(e) => setPHp(e.target.value)}
                  placeholder="0857..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                Daftarkan Calon Siswa
              </button>
            </div>
          </form>

          {/* Meja Verifikasi PPDB */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">
                Meja Verifikasi Panitia &amp; Migrasi Buku Induk
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={cariPpdb}
                  onChange={(e) => setCariPpdb(e.target.value)}
                  placeholder="Cari nama, no. reg, asal..."
                  aria-label="Cari pendaftar PPDB"
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                />
                <select
                  aria-label="Filter status PPDB"
                  value={filterPpdbStatus}
                  onChange={(e) => setFilterPpdbStatus(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">Semua Status</option>
                  <option value="Menunggu">Menunggu</option>
                  <option value="Diterima">Diterima</option>
                  <option value="Perbaikan">Perbaikan</option>
                  <option value="Ditolak">Ditolak</option>
                </select>
              </div>
            </div>

            {filteredPPDB.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Tidak ada data pendaftar PPDB untuk filter ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-2.5 px-3 font-semibold">No. Reg</th>
                      <th className="py-2.5 px-3 font-semibold">Calon Siswa</th>
                      <th className="py-2.5 px-3 font-semibold">Jalur &amp; Asal</th>
                      <th className="py-2.5 px-3 font-semibold">Status Seleksi</th>
                      <th className="py-2.5 px-3 font-semibold">Penempatan &amp; Migrasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPPDB.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-mono-tabular">
                          <div className="font-semibold text-slate-900">{p.noReg}</div>
                          <div className="text-[11px] text-slate-500">{formatTanggalModern(p.tanggal)}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">
                            {p.nama} ({p.jk})
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono-tabular">
                            NISN {p.nisn} · WA {maskSensitiveValue(p.hp, maskPII, 4)}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800">{p.jalur}</div>
                          <div className="text-[11px] text-slate-500">{p.asal}</div>
                        </td>
                        <td className="py-3 px-3">
                          <select
                            aria-label={`Ubah status seleksi untuk ${p.nama}`}
                            disabled={!canEditTU}
                            value={p.status}
                            onChange={(e) => onUpdatePPDBStatus(p.id, e.target.value as StatusPPDB)}
                            className="px-2.5 py-1 text-xs font-semibold border border-slate-200 rounded-md bg-white disabled:opacity-60"
                          >
                            <option value="Menunggu">Menunggu</option>
                            <option value="Diterima">Diterima</option>
                            <option value="Perbaikan">Perbaikan</option>
                            <option value="Ditolak">Ditolak</option>
                          </select>
                        </td>
                        <td className="py-3 px-3">
                          {p.migrated ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#046c4e]">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Masuk Buku Induk ({p.targetKelas})
                            </span>
                          ) : p.status === 'Diterima' ? (
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`Pilih rombel tujuan untuk ${p.nama}`}
                                disabled={!canEditTU}
                                value={p.targetKelas}
                                onChange={(e) => onUpdatePPDBTargetKelas(p.id, e.target.value)}
                                className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-white font-mono-tabular"
                              >
                                {['VII-A', 'VII-B', 'VII-C', 'VII-D', 'VII-E'].map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                              {canEditTU && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onMigratePPDB(p.id);
                                    notify(`${p.nama} berhasil dimigrasi ke Buku Induk (${p.targetKelas}).`);
                                  }}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-md whitespace-nowrap cursor-pointer"
                                >
                                  Migrasi ke Buku Induk
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">Menunggu status Diterima</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: JURNAL MENGAJAR PANCA CINTA */}
      {activeSubTab === 'jurnal' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSubmitJurnal}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">
              Input Jurnal Mengajar &amp; Insersi Kurikulum Panca Cinta
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <label htmlFor="op-j-tgl" className="block font-semibold text-slate-700 mb-1">
                  Tanggal {jTanggal ? <span className="text-[#046c4e] font-normal">({formatTanggalModern(jTanggal)})</span> : null}
                </label>
                <input
                  id="op-j-tgl"
                  type="date"
                  required
                  value={jTanggal}
                  onChange={(e) => setJTanggal(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="op-j-guru" className="block font-semibold text-slate-700 mb-1">
                  Guru Pengampu *
                </label>
                <input
                  id="op-j-guru"
                  required
                  value={jGuru}
                  onChange={(e) => setJGuru(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="op-j-mapel" className="block font-semibold text-slate-700 mb-1">
                  Mata Pelajaran *
                </label>
                <input
                  id="op-j-mapel"
                  required
                  value={jMapel}
                  onChange={(e) => setJMapel(e.target.value)}
                  placeholder="Akidah Akhlak / IPA"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="op-j-kelas" className="block font-semibold text-slate-700 mb-1">
                    Rombel
                  </label>
                  <select
                    id="op-j-kelas"
                    value={jKelas}
                    onChange={(e) => setJKelas(e.target.value)}
                    className="w-full px-2 py-2 border border-slate-200 rounded-lg bg-white font-mono-tabular"
                  >
                    {DAFTAR_ROMBEL.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="op-j-jam" className="block font-semibold text-slate-700 mb-1">
                    Jam Ke-
                  </label>
                  <input
                    id="op-j-jam"
                    value={jJam}
                    onChange={(e) => setJJam(e.target.value)}
                    className="w-full px-2 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="op-j-pilar" className="block font-semibold text-slate-700 mb-1">
                  Pilar Kurikulum Panca Cinta
                </label>
                <select
                  id="op-j-pilar"
                  value={jPilar}
                  onChange={(e) => setJPilar(e.target.value as PilarPancaCinta)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {PILAR_LIST.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="op-j-materi" className="block font-semibold text-slate-700 mb-1">
                  Materi Pokok Pembelajaran *
                </label>
                <input
                  id="op-j-materi"
                  required
                  value={jMateri}
                  onChange={(e) => setJMateri(e.target.value)}
                  placeholder="Ringkasan materi dan aktivitas kelas..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-end justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div>
                    <label htmlFor="op-j-h" className="block font-semibold text-slate-600 mb-1">
                      Hadir
                    </label>
                    <input
                      id="op-j-h"
                      type="number"
                      min={0}
                      value={jHadir}
                      onChange={(e) => setJHadir(Number(e.target.value))}
                      className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg font-mono-tabular text-center"
                    />
                  </div>
                  <div>
                    <label htmlFor="op-j-s" className="block font-semibold text-slate-600 mb-1">
                      Sakit
                    </label>
                    <input
                      id="op-j-s"
                      type="number"
                      min={0}
                      value={jSakit}
                      onChange={(e) => setJSakit(Number(e.target.value))}
                      className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg font-mono-tabular text-center"
                    />
                  </div>
                  <div>
                    <label htmlFor="op-j-i" className="block font-semibold text-slate-600 mb-1">
                      Izin
                    </label>
                    <input
                      id="op-j-i"
                      type="number"
                      min={0}
                      value={jIzin}
                      onChange={(e) => setJIzin(Number(e.target.value))}
                      className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg font-mono-tabular text-center"
                    />
                  </div>
                  <div>
                    <label htmlFor="op-j-a" className="block font-semibold text-slate-600 mb-1">
                      Alpa
                    </label>
                    <input
                      id="op-j-a"
                      type="number"
                      min={0}
                      value={jAlpa}
                      onChange={(e) => setJAlpa(Number(e.target.value))}
                      className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg font-mono-tabular text-center"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Simpan Jurnal Mengajar
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Riwayat Jurnal Mengajar Guru</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Tanggal / Jam</th>
                    <th className="py-2.5 px-3 font-semibold">Guru &amp; Mapel</th>
                    <th className="py-2.5 px-3 font-semibold">Rombel</th>
                    <th className="py-2.5 px-3 font-semibold">Materi &amp; Pilar Panca Cinta</th>
                    <th className="py-2.5 px-3 font-semibold text-right">H/S/I/A</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jurnal.map((j) => (
                    <tr key={j.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-mono-tabular whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{formatTanggalModern(j.tanggal)}</div>
                        <div className="text-[11px] text-slate-500">Jam {j.jam}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{j.guru}</div>
                        <div className="text-[11px] text-[#046c4e] font-medium">{j.mapel}</div>
                      </td>
                      <td className="py-3 px-3 font-mono-tabular font-semibold text-slate-800">
                        {j.kelas}
                      </td>
                      <td className="py-3 px-3 max-w-sm">
                        <div className="text-slate-800">{j.materi}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{j.pancaCinta}</div>
                      </td>
                      <td className="py-3 px-3 font-mono-tabular text-right font-semibold text-slate-700">
                        {j.hadir}/{j.sakit}/{j.izin}/{j.alpa}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteJurnal(j.id)}
                          aria-label={`Hapus jurnal ${j.mapel} ${j.kelas}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: E-SURAT RESMI TU */}
      {activeSubTab === 'surat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6 no-print">
            <form
              onSubmit={handleSubmitSurat}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Buat E-Surat Resmi TU</h2>
                <FileText className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
              </div>

              <div>
                <label htmlFor="op-sr-nomor" className="block font-semibold text-slate-700 mb-1">
                  Nomor Agenda Surat
                </label>
                <input
                  id="op-sr-nomor"
                  required
                  value={srNomor}
                  onChange={(e) => setSrNomor(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular font-semibold"
                />
              </div>
              <div>
                <label htmlFor="op-sr-nama" className="block font-semibold text-slate-700 mb-1">
                  Nama Peserta Didik
                </label>
                <input
                  id="op-sr-nama"
                  required
                  value={srNama}
                  onChange={(e) => setSrNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="op-sr-nisn" className="block font-semibold text-slate-700 mb-1">
                    NIS / NISN
                  </label>
                  <input
                    id="op-sr-nisn"
                    value={srNisn}
                    onChange={(e) => setSrNisn(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="op-sr-kelas" className="block font-semibold text-slate-700 mb-1">
                    Kelas
                  </label>
                  <input
                    id="op-sr-kelas"
                    value={srKelas}
                    onChange={(e) => setSrKelas(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="op-sr-keperluan" className="block font-semibold text-slate-700 mb-1">
                  Keperluan Surat
                </label>
                <input
                  id="op-sr-keperluan"
                  required
                  value={srKeperluan}
                  onChange={(e) => setSrKeperluan(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {canEditTU && (
                  <button
                    type="submit"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg cursor-pointer"
                  >
                    Catat ke Agenda
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Cetak Surat
                </button>
              </div>
            </form>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Arsip Surat Keluar
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {surat.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono-tabular font-semibold text-[#046c4e]">{item.nomor}</div>
                      <div className="font-semibold text-slate-800 mt-0.5">{item.nama}</div>
                      <div className="text-slate-500">{item.keperluan}</div>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0">
                      {formatTanggalModern(item.tanggal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pratinjau Dokumen Resmi */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-slate-900 text-sm leading-relaxed">
            <div className="pb-4 mb-5 border-b border-slate-200">
              <img
                src="/assets/aistudio/kopsurat_8c90e0b7.png"
                alt="Kop Surat Resmi Yayasan Nurrosyid — MTsS Nurrosyidiyah Kota Bogor"
                className="w-full h-auto object-contain"
              />
            </div>

            <div className="text-center mb-6">
              <h4 className="font-bold underline uppercase">SURAT KETERANGAN AKTIF BELAJAR</h4>
              <p className="text-xs font-mono-tabular mt-1">Nomor: {srNomor}</p>
            </div>

            <p className="mb-4">
              Kepala Madrasah Tsanawiyah (MTsS) Nurrosyidiyah Kota Bogor menerangkan dengan sesungguhnya bahwa:
            </p>

            <table className="w-full text-sm mb-5">
              <tbody>
                <tr>
                  <td className="py-1 w-44 text-slate-600">Nama Lengkap</td>
                  <td className="py-1 w-4">:</td>
                  <td className="py-1 font-bold uppercase">{srNama}</td>
                </tr>
                <tr>
                  <td className="py-1 text-slate-600">NIS / NISN</td>
                  <td className="py-1">:</td>
                  <td className="py-1 font-mono-tabular">{srNisn}</td>
                </tr>
                <tr>
                  <td className="py-1 text-slate-600">Kelas / Tahun Pelajaran</td>
                  <td className="py-1">:</td>
                  <td className="py-1">{srKelas} / 2026-2027</td>
                </tr>
              </tbody>
            </table>

            <p className="mb-4">
              Adalah benar peserta didik aktif pada <strong>MTsS Nurrosyidiyah Kota Bogor</strong> dan surat ini diterbitkan untuk keperluan: <strong>{srKeperluan}</strong>.
            </p>

            <div className="mt-10 flex justify-end">
              <div className="w-64 text-left text-xs">
                <p>Bogor, {todayFormalDate()}</p>
                <p>Kepala Madrasah,</p>
                <div className="h-14" />
                <p className="font-bold underline">{profil.namaKamad}</p>
                <p className="font-mono-tabular text-slate-600">NIP. {profil.nipKamad}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
