import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Filter,
  FolderKanban,
  GraduationCap,
  Pencil,
  Printer,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UploadCloud,
  UserCheck,
  UserMinus,
  X,
} from 'lucide-react';
import { DAFTAR_ROMBEL, SEED_DATA_GURU, SEED_RIWAYAT_GURU_NONAKTIF } from '../data/seedData';
import {
  AlasanNonaktifGTK,
  ArsipSurat,
  AtpItem,
  CapaianMapel,
  DataGuruLengkap,
  HasilUjianCBT,
  JenisKelamin,
  JurnalMengajar,
  ModulAjarPancaCinta,
  PendaftarPPDB,
  PeranPengguna,
  ProfilPimpinan,
  PromesItem,
  ProtaItem,
  RiwayatGuruNonaktif,
  Siswa,
  StatusAktifGTK,
  StatusKepegawaianGuru,
  StatusSertifikasiGuru,
  SupervisiAkademikRecord,
} from '../types/madrasah';
import {
  DEFINISI_TEMPLET_REKAP,
  GuruTuImportResult,
  JenisTempletRekap,
  KategoriTempletRekap,
  buildBlankTemplateWorkbook,
  buildNonaktifExportRows,
  buildPopulatedRekapWorkbook,
  buildRekapDataGuru,
  buildRekapJurnalGuru,
  buildRekapNilaiUjian,
  buildRekapPerangkatSupervisi,
  buildRekapPpdbTU,
  buildRekapRombelTU,
  composeTtl,
  extractTempatTanggalLahir,
  paginateRecords,
  parseGuruTuWorkbook,
  resolveKategoriGtk,
  resolveStatusAktifGtk,
  resolveStatusSertifikasiGtk,
  workbookToUint8Array,
} from '../utils/rekapanEngine';
import { GtkPaginationBar } from './GtkPaginationBar';
import {
  formatTanggalModern,
  formatTanggalWaktuModern,
  toIsoDateInput,
  todayFormalDate,
  todayModernDate,
} from '../utils/dateFormat';

interface RekapanTemplateWorkspaceProps {
  activeRole: PeranPengguna;
  activeUserNama: string;
  profil: ProfilPimpinan;
  dataGuru?: DataGuruLengkap[];
  riwayatGuru?: RiwayatGuruNonaktif[];
  siswa: Siswa[];
  ppdb: PendaftarPPDB[];
  jurnal: JurnalMengajar[];
  surat: ArsipSurat[];
  mapel: CapaianMapel[];
  hasilCBT: HasilUjianCBT[];
  moduls: ModulAjarPancaCinta[];
  atpList: AtpItem[];
  protaList: ProtaItem[];
  promesList: PromesItem[];
  supervisiList: SupervisiAkademikRecord[];
  onMergeDataGuru?: (result: GuruTuImportResult, fileName: string) => void;
  onUpsertDataGuru?: (record: DataGuruLengkap, isNew: boolean) => void;
  onDeactivateDataGuru?: (
    gtkId: string,
    params: { tanggalNonaktif: string; alasanNonaktif: string; catatanTambahan?: string }
  ) => void;
  onDeleteDataGuruWithHistory?: (
    gtkId: string,
    params: { tanggalNonaktif?: string; alasanNonaktif?: string; catatanTambahan?: string }
  ) => void;
  onRestoreGuruFromHistory?: (historyId: string, reactivate?: boolean) => void;
  onUpdateRiwayatGuru?: (
    historyId: string,
    updates: {
      nama?: string;
      jabatanTerakhir?: string;
      mapelTerakhir?: string;
      tanggalNonaktif?: string;
      alasanNonaktif?: string;
      catatanTambahan?: string;
    }
  ) => void;
  onDeleteRiwayatGuru?: (historyId: string) => void;
  onClearRiwayatGuru?: () => void;
  onAuditAction?: (aksi: string) => void;
}

export const RekapanTemplateWorkspace: React.FC<RekapanTemplateWorkspaceProps> = ({
  activeRole,
  activeUserNama,
  profil,
  dataGuru = SEED_DATA_GURU,
  riwayatGuru = SEED_RIWAYAT_GURU_NONAKTIF,
  siswa,
  ppdb,
  jurnal,
  surat,
  mapel,
  hasilCBT,
  moduls,
  atpList,
  protaList,
  promesList,
  supervisiList,
  onMergeDataGuru,
  onUpsertDataGuru,
  onDeactivateDataGuru,
  onDeleteDataGuruWithHistory,
  onRestoreGuruFromHistory,
  onUpdateRiwayatGuru,
  onDeleteRiwayatGuru,
  onClearRiwayatGuru,
  onAuditAction,
}) => {
  const canManageGtk =
    activeRole === 'Tata Usaha' ||
    activeRole === 'Operator' ||
    activeRole === 'Kepala Madrasah';

  const defaultKategori: KategoriTempletRekap =
    activeRole === 'Tata Usaha' ? 'tu' : 'guru';

  const [kategori, setKategori] = useState<KategoriTempletRekap>(defaultKategori);
  const [jenis, setJenis] = useState<JenisTempletRekap>(
    defaultKategori === 'tu' ? 'tu-rombel' : 'guru-data'
  );
  const [modeIsian, setModeIsian] = useState<'realtime' | 'blanko'>('realtime');
  const [periode, setPeriode] = useState('Desember 2026 · Semester Ganjil 2026/2027');
  const [tingkatFilter, setTingkatFilter] = useState<'Semua' | 'VII' | 'VIII' | 'IX'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [penanggungJawab, setPenanggungJawab] = useState(activeUserNama);
  const [blankRowsCount, setBlankRowsCount] = useState(15);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [guruPage, setGuruPage] = useState(1);
  const [guruShowAll, setGuruShowAll] = useState(false);

  useEffect(() => {
    setGuruPage(1);
  }, [searchQuery, jenis, modeIsian]);

  // Quick Nonaktifkan / Hapus Guru controls inside guru-nonaktif format
  const activeGtkOptions = useMemo(
    () => dataGuru.filter((g) => resolveStatusAktifGtk(g) === 'Aktif'),
    [dataGuru]
  );
  const [targetNonaktifId, setTargetNonaktifId] = useState<string>(
    () => activeGtkOptions[0]?.id ?? ''
  );
  const [alasanNonaktifForm, setAlasanNonaktifForm] = useState<AlasanNonaktifGTK>(
    'Pensiun / Purna Tugas'
  );
  const [tglNonaktifForm, setTglNonaktifForm] = useState(() => todayModernDate());
  const [catatanNonaktifForm, setCatatanNonaktifForm] = useState('');

  useEffect(() => {
    if (!activeGtkOptions.some((g) => g.id === targetNonaktifId)) {
      setTargetNonaktifId(activeGtkOptions[0]?.id ?? '');
    }
  }, [activeGtkOptions, targetNonaktifId]);

  // Inline per-row direct edit state (guru & riwayat)
  const [editingGuruId, setEditingGuruId] = useState<string | null>(null);
  const [guruDraft, setGuruDraft] = useState<{
    nama: string;
    nuptk: string;
    nip: string;
    nik: string;
    jk: JenisKelamin;
    tempatLahir: string;
    tanggalLahir: string;
    pendidikan: string;
    statusKepegawaian: StatusKepegawaianGuru;
    jabatan: string;
    mapelUtama: string;
    jtmPerMinggu: number;
    statusSertifikasi: StatusSertifikasiGuru;
    nrg: string;
    tmtMengajar: string;
    hp: string;
    email: string;
    alamat: string;
    statusAktif: StatusAktifGTK;
    tanggalNonaktif: string;
    alasanNonaktif: string;
    catatanRiwayat: string;
  } | null>(null);

  const [editingHistoryId, setEditingHistoryId] = useState<string | null>(null);
  const [historyDraft, setHistoryDraft] = useState<{
    nama: string;
    jabatanTerakhir: string;
    mapelTerakhir: string;
    tanggalNonaktif: string;
    alasanNonaktif: string;
    catatanTambahan: string;
  } | null>(null);

  const startEditGuru = (g: DataGuruLengkap) => {
    if (editingGuruId === g.id) {
      setEditingGuruId(null);
      setGuruDraft(null);
      return;
    }
    const statusSaatIni = resolveStatusAktifGtk(g);
    const ttlFields = extractTempatTanggalLahir(g);
    setEditingGuruId(g.id);
    setGuruDraft({
      nama: g.nama,
      nuptk: g.nuptk,
      nip: g.nip,
      nik: g.nik,
      jk: g.jk,
      tempatLahir: ttlFields.tempatLahir,
      tanggalLahir: ttlFields.tanggalLahir,
      pendidikan: g.pendidikan,
      statusKepegawaian: g.statusKepegawaian,
      jabatan: g.jabatan,
      mapelUtama: g.mapelUtama,
      jtmPerMinggu: g.jtmPerMinggu,
      statusSertifikasi: resolveStatusSertifikasiGtk(g),
      nrg: g.nrg,
      tmtMengajar: g.tmtMengajar ? formatTanggalModern(g.tmtMengajar, g.tmtMengajar) : '',
      hp: g.hp,
      email: g.email,
      alamat: g.alamat,
      statusAktif: statusSaatIni,
      tanggalNonaktif: g.tanggalNonaktif
        ? formatTanggalModern(g.tanggalNonaktif, g.tanggalNonaktif)
        : todayModernDate(),
      alasanNonaktif: g.alasanNonaktif || 'Pensiun / Purna Tugas',
      catatanRiwayat: g.catatanRiwayat || '',
    });
  };

  const handleSaveInlineGuru = (orig: DataGuruLengkap) => {
    if (!guruDraft || !onUpsertDataGuru) return;
    if (!guruDraft.nama.trim()) {
      setFeedback('Nama guru tidak boleh kosong.');
      return;
    }
    const isNowNonaktif = guruDraft.statusAktif === 'Tidak Aktif';
    const cleanTmt = guruDraft.tmtMengajar.trim();
    const cleanNonaktif = guruDraft.tanggalNonaktif.trim();
    const cleanTempat = guruDraft.tempatLahir.trim();
    const cleanTglLahir = guruDraft.tanggalLahir.trim()
      ? formatTanggalModern(guruDraft.tanggalLahir, guruDraft.tanggalLahir.trim())
      : '';
    const cleanNrg = guruDraft.nrg.trim();
    const hasNrgValue = cleanNrg !== '' && cleanNrg !== '-';
    const nextStatusSertifikasi: StatusSertifikasiGuru =
      guruDraft.statusSertifikasi === 'Inpassing Kemenag'
        ? 'Inpassing Kemenag'
        : guruDraft.statusSertifikasi === 'Sudah Bersertifikat' || hasNrgValue
          ? 'Sudah Bersertifikat'
          : 'Belum Bersertifikat';
    const nextRecord: DataGuruLengkap = {
      ...orig,
      nama: guruDraft.nama.trim(),
      nuptk: guruDraft.nuptk.trim(),
      nip: guruDraft.nip.trim() || '-',
      nik: guruDraft.nik.trim(),
      jk: guruDraft.jk,
      tempatLahir: cleanTempat,
      tanggalLahir: cleanTglLahir,
      ttl: composeTtl(cleanTempat, cleanTglLahir),
      pendidikan: guruDraft.pendidikan.trim(),
      statusKepegawaian: guruDraft.statusKepegawaian,
      jabatan: guruDraft.jabatan.trim(),
      mapelUtama: guruDraft.mapelUtama.trim(),
      jtmPerMinggu: isNowNonaktif ? 0 : Number(guruDraft.jtmPerMinggu) || 0,
      sertifikasi: nextStatusSertifikasi !== 'Belum Bersertifikat',
      inpassingKemenag: nextStatusSertifikasi === 'Inpassing Kemenag',
      statusSertifikasi: nextStatusSertifikasi,
      nrg: hasNrgValue ? cleanNrg : '-',
      tmtMengajar: cleanTmt ? formatTanggalModern(cleanTmt, cleanTmt) : '',
      hp: guruDraft.hp.trim(),
      email: guruDraft.email.trim(),
      alamat: guruDraft.alamat.trim(),
      statusAktif: guruDraft.statusAktif,
      tanggalNonaktif: isNowNonaktif
        ? cleanNonaktif
          ? formatTanggalModern(cleanNonaktif, cleanNonaktif)
          : todayModernDate()
        : '',
      alasanNonaktif: isNowNonaktif ? guruDraft.alasanNonaktif.trim() : '',
      catatanRiwayat: isNowNonaktif ? guruDraft.catatanRiwayat.trim() : '',
    };
    const evaluated = buildRekapDataGuru([nextRecord])[0];
    nextRecord.statusSimpatika = evaluated.kelengkapanPersen === 100 ? 'Aktif / Valid' : 'Perlu Verval';

    onUpsertDataGuru(nextRecord, false);
    if (isNowNonaktif && onDeactivateDataGuru) {
      onDeactivateDataGuru(nextRecord.id, {
        tanggalNonaktif: cleanNonaktif
          ? formatTanggalModern(cleanNonaktif, cleanNonaktif)
          : todayModernDate(),
        alasanNonaktif: guruDraft.alasanNonaktif.trim() || 'Tidak Aktif Mengajar',
        catatanTambahan: guruDraft.catatanRiwayat.trim(),
      });
    }
    setEditingGuruId(null);
    setGuruDraft(null);
    setFeedback(
      isNowNonaktif
        ? `Data "${nextRecord.nama}" diperbarui menjadi Tidak Aktif Mengajar & tercatat di riwayat.`
        : `Perubahan data "${nextRecord.nama}" berhasil disimpan langsung.`
    );
  };

  const startEditHistory = (h: RiwayatGuruNonaktif) => {
    if (editingHistoryId === h.id) {
      setEditingHistoryId(null);
      setHistoryDraft(null);
      return;
    }
    setEditingHistoryId(h.id);
    setHistoryDraft({
      nama: h.nama,
      jabatanTerakhir: h.jabatanTerakhir,
      mapelTerakhir: h.mapelTerakhir,
      tanggalNonaktif: h.tanggalNonaktif,
      alasanNonaktif: h.alasanNonaktif,
      catatanTambahan: h.catatanTambahan,
    });
  };

  const handleSaveInlineHistory = (h: RiwayatGuruNonaktif) => {
    if (!historyDraft || !onUpdateRiwayatGuru) return;
    if (!historyDraft.nama.trim()) return;
    onUpdateRiwayatGuru(h.id, {
      nama: historyDraft.nama.trim(),
      jabatanTerakhir: historyDraft.jabatanTerakhir.trim(),
      mapelTerakhir: historyDraft.mapelTerakhir.trim(),
      tanggalNonaktif: historyDraft.tanggalNonaktif.trim(),
      alasanNonaktif: historyDraft.alasanNonaktif.trim(),
      catatanTambahan: historyDraft.catatanTambahan.trim(),
    });
    setEditingHistoryId(null);
    setHistoryDraft(null);
    setFeedback(`Riwayat "${historyDraft.nama.trim()}" berhasil diperbarui.`);
  };

  const renderGuruInlineEditorRow = (orig: DataGuruLengkap, colSpan: number) => {
    if (editingGuruId !== orig.id || !guruDraft) return null;
    return (
      <tr key={`${orig.id}-inline-edit`} className="bg-emerald-50/50 border-y border-emerald-200 no-print">
        <td colSpan={colSpan} className="p-3">
          <div className="bg-white border border-emerald-200 rounded-xl p-3.5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="font-bold text-slate-900">
                Edit Langsung Data Guru: <span className="text-[#046c4e]">{orig.nama}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingGuruId(null);
                  setGuruDraft(null);
                }}
                aria-label="Tutup edit guru"
                className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap &amp; Gelar</label>
                <input
                  type="text"
                  value={guruDraft.nama}
                  onChange={(e) => setGuruDraft({ ...guruDraft, nama: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jabatan / Tugas</label>
                <input
                  type="text"
                  value={guruDraft.jabatan}
                  onChange={(e) => setGuruDraft({ ...guruDraft, jabatan: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mata Pelajaran Utama</label>
                <input
                  type="text"
                  value={guruDraft.mapelUtama}
                  onChange={(e) => setGuruDraft({ ...guruDraft, mapelUtama: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">JTM (JP/Minggu)</label>
                <input
                  type="number"
                  min={0}
                  max={48}
                  value={guruDraft.jtmPerMinggu}
                  onChange={(e) => setGuruDraft({ ...guruDraft, jtmPerMinggu: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                <select
                  aria-label="Edit Jenis Kelamin Guru"
                  value={guruDraft.jk}
                  onChange={(e) => setGuruDraft({ ...guruDraft, jk: e.target.value as JenisKelamin })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="L">L - Laki-laki</option>
                  <option value="P">P - Perempuan</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tempat Lahir</label>
                <input
                  type="text"
                  value={guruDraft.tempatLahir}
                  placeholder="Contoh: Bogor"
                  onChange={(e) => setGuruDraft({ ...guruDraft, tempatLahir: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tanggal Lahir
                  {guruDraft.tanggalLahir && (
                    <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                      ({formatTanggalModern(guruDraft.tanggalLahir)})
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  value={toIsoDateInput(guruDraft.tanggalLahir)}
                  onChange={(e) =>
                    setGuruDraft({
                      ...guruDraft,
                      tanggalLahir: e.target.value ? formatTanggalModern(e.target.value) : '',
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NUPTK / PegID</label>
                <input
                  type="text"
                  value={guruDraft.nuptk}
                  onChange={(e) => setGuruDraft({ ...guruDraft, nuptk: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NIP</label>
                <input
                  type="text"
                  value={guruDraft.nip}
                  onChange={(e) => setGuruDraft({ ...guruDraft, nip: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Sertifikasi &amp; Inpassing</label>
                <select
                  aria-label="Edit Status Sertifikasi Guru"
                  value={guruDraft.statusSertifikasi}
                  onChange={(e) => {
                    const nextStatus = e.target.value as StatusSertifikasiGuru;
                    setGuruDraft({
                      ...guruDraft,
                      statusSertifikasi: nextStatus,
                      nrg: nextStatus !== 'Belum Bersertifikat' ? guruDraft.nrg : '-',
                    });
                  }}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Sudah Bersertifikat">Sudah Bersertifikat</option>
                  <option value="Inpassing Kemenag">Inpassing Kemenag</option>
                  <option value="Belum Bersertifikat">Belum Bersertifikat</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NRG (No. Registrasi Guru)</label>
                <input
                  type="text"
                  aria-label="Edit NRG Guru"
                  value={guruDraft.nrg}
                  placeholder="Contoh: 091241008812 atau -"
                  onChange={(e) => {
                    const val = e.target.value;
                    const trimmed = val.trim();
                    setGuruDraft({
                      ...guruDraft,
                      nrg: val,
                      statusSertifikasi:
                        trimmed !== '' && trimmed !== '-' && guruDraft.statusSertifikasi === 'Belum Bersertifikat'
                          ? 'Sudah Bersertifikat'
                          : guruDraft.statusSertifikasi,
                    });
                  }}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Kepegawaian</label>
                <select
                  aria-label="Edit Status Kepegawaian Guru"
                  value={guruDraft.statusKepegawaian}
                  onChange={(e) =>
                    setGuruDraft({ ...guruDraft, statusKepegawaian: e.target.value as StatusKepegawaianGuru })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="PNS Kemenag">PNS Kemenag</option>
                  <option value="PNS">PNS</option>
                  <option value="PPPK">PPPK</option>
                  <option value="GTY">GTY</option>
                  <option value="GTT">GTT</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  TMT Mengajar
                  {guruDraft.tmtMengajar && (
                    <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                      ({formatTanggalModern(guruDraft.tmtMengajar)})
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  value={toIsoDateInput(guruDraft.tmtMengajar)}
                  onChange={(e) =>
                    setGuruDraft({
                      ...guruDraft,
                      tmtMengajar: e.target.value ? formatTanggalModern(e.target.value) : '',
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pendidikan Terakhir</label>
                <input
                  type="text"
                  value={guruDraft.pendidikan}
                  onChange={(e) => setGuruDraft({ ...guruDraft, pendidikan: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">No. HP / WhatsApp</label>
                <input
                  type="text"
                  value={guruDraft.hp}
                  onChange={(e) => setGuruDraft({ ...guruDraft, hp: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={guruDraft.email}
                  onChange={(e) => setGuruDraft({ ...guruDraft, email: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Mengajar</label>
                <select
                  value={guruDraft.statusAktif}
                  onChange={(e) =>
                    setGuruDraft({ ...guruDraft, statusAktif: e.target.value as StatusAktifGTK })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white font-semibold"
                >
                  <option value="Aktif">Aktif Mengajar</option>
                  <option value="Tidak Aktif">Tidak Aktif Mengajar</option>
                </select>
              </div>
            </div>

            {guruDraft.statusAktif === 'Tidak Aktif' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-amber-50/70 border border-amber-200 rounded-lg p-2.5">
                <div>
                  <label className="block font-semibold text-amber-900 mb-1">
                    Tanggal Nonaktif
                    {guruDraft.tanggalNonaktif && (
                      <span className="ml-1.5 text-[10px] font-semibold text-amber-700">
                        ({formatTanggalModern(guruDraft.tanggalNonaktif)})
                      </span>
                    )}
                  </label>
                  <input
                    type="date"
                    value={toIsoDateInput(guruDraft.tanggalNonaktif)}
                    onChange={(e) =>
                      setGuruDraft({
                        ...guruDraft,
                        tanggalNonaktif: e.target.value ? formatTanggalModern(e.target.value) : '',
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-amber-200 rounded-lg bg-white font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-amber-900 mb-1">Alasan Nonaktif</label>
                  <select
                    value={guruDraft.alasanNonaktif}
                    onChange={(e) => setGuruDraft({ ...guruDraft, alasanNonaktif: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-amber-200 rounded-lg bg-white"
                  >
                    <option value="Pensiun / Purna Tugas">Pensiun / Purna Tugas</option>
                    <option value="Mutasi ke Madrasah/Sekolah Lain">Mutasi ke Madrasah/Sekolah Lain</option>
                    <option value="Mengundurkan Diri">Mengundurkan Diri</option>
                    <option value="Selesai Kontrak (GTT)">Selesai Kontrak (GTT)</option>
                    <option value="Tugas Belajar / Cuti Panjang">Tugas Belajar / Cuti Panjang</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-amber-900 mb-1">Catatan Riwayat</label>
                  <input
                    type="text"
                    value={guruDraft.catatanRiwayat}
                    onChange={(e) => setGuruDraft({ ...guruDraft, catatanRiwayat: e.target.value })}
                    placeholder="Keterangan / nomor SK..."
                    className="w-full px-2.5 py-1.5 border border-amber-200 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div>
                {onDeleteDataGuruWithHistory && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteDataGuruWithHistory(orig.id, {
                        tanggalNonaktif: guruDraft.tanggalNonaktif,
                        alasanNonaktif: guruDraft.alasanNonaktif,
                        catatanTambahan: guruDraft.catatanRiwayat,
                      });
                      setEditingGuruId(null);
                      setGuruDraft(null);
                      setFeedback(`"${orig.nama}" dihapus dari daftar aktif & riwayatnya tercatat.`);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hapus &amp; Catat Riwayat</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingGuruId(null);
                    setGuruDraft(null);
                  }}
                  className="px-3 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveInlineGuru(orig)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </div>
          </div>
        </td>
      </tr>
    );
  };

  const templatesForKategori = useMemo(
    () => DEFINISI_TEMPLET_REKAP.filter((d) => d.kategori === kategori),
    [kategori]
  );

  const activeDef = useMemo(
    () => DEFINISI_TEMPLET_REKAP.find((d) => d.id === jenis) ?? DEFINISI_TEMPLET_REKAP[0],
    [jenis]
  );

  const [nomorDokumen, setNomorDokumen] = useState(activeDef.nomorDokumenDefault);

  useEffect(() => {
    setNomorDokumen(activeDef.nomorDokumenDefault);
  }, [activeDef]);

  const handleSelectKategori = (nextKat: KategoriTempletRekap) => {
    setKategori(nextKat);
    const first = DEFINISI_TEMPLET_REKAP.find((d) => d.kategori === nextKat);
    if (first) setJenis(first.id);
  };

  // Computed rows for all templates
  const rekapGuru = useMemo(
    () => buildRekapDataGuru(dataGuru, searchQuery, 'Semua', 'Aktif'),
    [dataGuru, searchQuery]
  );

  const guruPagination = useMemo(
    () =>
      paginateRecords(rekapGuru, {
        page: guruPage,
        pageSize: 10,
        showAll: guruShowAll,
      }),
    [rekapGuru, guruPage, guruShowAll]
  );

  const inactiveRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dataGuru.filter((g) => {
      if (resolveStatusAktifGtk(g) !== 'Tidak Aktif') return false;
      if (!q) return true;
      return (
        g.nama.toLowerCase().includes(q) ||
        g.nuptk.toLowerCase().includes(q) ||
        (g.alasanNonaktif ?? '').toLowerCase().includes(q)
      );
    });
  }, [dataGuru, searchQuery]);

  const filteredRiwayatGuru = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return riwayatGuru.filter(
      (h) =>
        !q ||
        h.nama.toLowerCase().includes(q) ||
        h.alasanNonaktif.toLowerCase().includes(q) ||
        h.mapelTerakhir.toLowerCase().includes(q)
    );
  }, [riwayatGuru, searchQuery]);

  const rekapJurnal = useMemo(
    () => buildRekapJurnalGuru(jurnal, searchQuery),
    [jurnal, searchQuery]
  );

  const rekapPerangkat = useMemo(
    () =>
      buildRekapPerangkatSupervisi(
        moduls,
        atpList,
        protaList,
        promesList,
        supervisiList,
        searchQuery
      ),
    [moduls, atpList, protaList, promesList, supervisiList, searchQuery]
  );

  const rekapNilai = useMemo(
    () => buildRekapNilaiUjian(mapel, hasilCBT, tingkatFilter, searchQuery),
    [mapel, hasilCBT, tingkatFilter, searchQuery]
  );

  const rekapRombel = useMemo(
    () => buildRekapRombelTU(siswa, DAFTAR_ROMBEL, tingkatFilter),
    [siswa, tingkatFilter]
  );

  const rekapPpdb = useMemo(() => buildRekapPpdbTU(ppdb), [ppdb]);

  const rekapSurat = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return surat.filter(
      (s) =>
        !q ||
        s.nomor.toLowerCase().includes(q) ||
        s.nama.toLowerCase().includes(q) ||
        s.keperluan.toLowerCase().includes(q)
    );
  }, [surat, searchQuery]);

  // Build flat rows for Excel (.xlsx) export
  const populatedExportRows = useMemo((): Array<Array<string | number>> => {
    if (jenis === 'guru-data') {
      return rekapGuru.map((g, idx) => {
        const { tempatLahir, tanggalLahir } = extractTempatTanggalLahir(g);
        return [
          idx + 1,
          g.nama,
          g.nuptk || '-',
          g.nip || '-',
          g.nik || '-',
          g.jk,
          tempatLahir || '-',
          tanggalLahir ? formatTanggalModern(tanggalLahir, '-') : '-',
          g.pendidikan,
          g.statusKepegawaian,
          g.jabatan,
          g.mapelUtama,
          g.jtmPerMinggu,
          resolveStatusSertifikasiGtk(g) === 'Inpassing Kemenag'
            ? 'Inpassing Kemenag'
            : g.sertifikasi
              ? 'Sudah'
              : 'Belum',
          g.nrg || '-',
          formatTanggalModern(g.tmtMengajar, '-'),
          g.hp || '-',
          g.email || '-',
          g.alamat || '-',
          `${g.kelengkapanPersen}%`,
        ];
      });
    }
    if (jenis === 'guru-jurnal') {
      return rekapJurnal.map((r, idx) => [
        idx + 1,
        r.guru,
        r.mapel,
        r.rombelList.join(' / '),
        r.jumlahPertemuan,
        r.totalHadir,
        r.totalSakit,
        r.totalIzin,
        r.totalAlpa,
        r.persenKehadiran,
        r.pilarDominan,
      ]);
    }
    if (jenis === 'guru-perangkat') {
      return rekapPerangkat.map((r, idx) => [
        idx + 1,
        r.penyusun,
        r.mapel,
        r.jumlahModul,
        r.jumlahATP,
        r.jumlahProta,
        r.jumlahPromes,
        r.terverifikasi,
        r.rataSkorSupervisi !== null ? `${r.rataSkorSupervisi}%` : 'Belum Dinilai',
        r.statusKesiapan,
      ]);
    }
    if (jenis === 'guru-nilai') {
      return rekapNilai.map((r, idx) => [
        idx + 1,
        r.mapel,
        r.tingkat,
        r.guruPengampu,
        r.kkm,
        r.jumlahPesertaCBT,
        r.rataSkorCBT !== null ? r.rataSkorCBT : '-',
        r.lulusKKM,
        r.remedial,
        r.rataRDM,
        r.tuntasRDMPersen,
        r.sinkronRDM ? 'Tersinkron' : 'Menunggu',
      ]);
    }
    if (jenis === 'guru-nonaktif') {
      return buildNonaktifExportRows(dataGuru, riwayatGuru);
    }
    if (jenis === 'tu-rombel') {
      return rekapRombel.map((r, idx) => [
        idx + 1,
        r.rombel,
        r.tingkat,
        r.lakiAktif,
        r.perempuanAktif,
        r.totalAktif,
        r.mutasiLulus,
        r.kapasitas,
        r.sisaKursi,
        r.nikKosong,
        r.nisnKurangValid,
        r.rataKehadiran,
      ]);
    }
    if (jenis === 'tu-ppdb') {
      return rekapPpdb.map((r, idx) => [
        idx + 1,
        r.jalur,
        r.totalPendaftar,
        r.menunggu,
        r.diterima,
        r.perbaikan,
        r.ditolak,
        r.sudahMigrasi,
      ]);
    }
    return rekapSurat.map((s, idx) => [
      idx + 1,
      s.nomor,
      formatTanggalModern(s.tanggal, '-'),
      s.jenis,
      s.nama,
      s.keperluan,
    ]);
  }, [jenis, rekapGuru, rekapJurnal, rekapPerangkat, rekapNilai, dataGuru, riwayatGuru, rekapRombel, rekapPpdb, rekapSurat]);

  const handleDownloadExcel = (type: 'realtime' | 'blanko') => {
    const excelOptions = {
      rowCount: blankRowsCount,
      periode,
      nomorDokumen,
      penanggungJawab: penanggungJawab || activeUserNama,
      namaKamad: profil.namaKamad,
      nipKamad: profil.nipKamad,
      includeDataGuruSheet: true,
    };
    const wb =
      type === 'blanko'
        ? buildBlankTemplateWorkbook(jenis, excelOptions)
        : buildPopulatedRekapWorkbook(jenis, populatedExportRows, excelOptions);
    const bytes = workbookToUint8Array(wb);
    const suffix = type === 'blanko' ? 'Templet_Kosong' : 'Rekap_Terisi';
    const filename = `${jenis.toUpperCase()}_${suffix}_MTsS_Nurrosyidiyah.xlsx`;
    const blob = new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);

    const msg =
      type === 'blanko'
        ? `Templet kosong "${activeDef.judul}" (${blankRowsCount} baris) berhasil diunduh dalam format Excel (.xlsx) lengkap dengan sheet Kelengkapan Data Guru & Petunjuk Pengisian.`
        : `Rekapan terisi "${activeDef.judul}" berhasil diunduh dalam format Excel (.xlsx).`;
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
    onAuditAction?.(`Mengunduh ${suffix} Excel (.xlsx) (${activeDef.id})`);
  };

  // Totals for summary footers
  const jurnalTotals = useMemo(() => {
    const pertemuan = rekapJurnal.reduce((s, r) => s + r.jumlahPertemuan, 0);
    const hadir = rekapJurnal.reduce((s, r) => s + r.totalHadir, 0);
    const sakit = rekapJurnal.reduce((s, r) => s + r.totalSakit, 0);
    const izin = rekapJurnal.reduce((s, r) => s + r.totalIzin, 0);
    const alpa = rekapJurnal.reduce((s, r) => s + r.totalAlpa, 0);
    const sumAbs = hadir + sakit + izin + alpa;
    const persen = sumAbs > 0 ? Number(((hadir / sumAbs) * 100).toFixed(1)) : 0;
    return { pertemuan, hadir, sakit, izin, alpa, persen };
  }, [rekapJurnal]);

  const rombelTotals = useMemo(() => {
    return rekapRombel.reduce(
      (acc, r) => ({
        laki: acc.laki + r.lakiAktif,
        perempuan: acc.perempuan + r.perempuanAktif,
        aktif: acc.aktif + r.totalAktif,
        mutasi: acc.mutasi + r.mutasiLulus,
        kapasitas: acc.kapasitas + r.kapasitas,
        sisa: acc.sisa + r.sisaKursi,
        nik: acc.nik + r.nikKosong,
        nisn: acc.nisn + r.nisnKurangValid,
      }),
      { laki: 0, perempuan: 0, aktif: 0, mutasi: 0, kapasitas: 0, sisa: 0, nik: 0, nisn: 0 }
    );
  }, [rekapRombel]);

  const ppdbTotals = useMemo(() => {
    return rekapPpdb.reduce(
      (acc, r) => ({
        total: acc.total + r.totalPendaftar,
        menunggu: acc.menunggu + r.menunggu,
        diterima: acc.diterima + r.diterima,
        perbaikan: acc.perbaikan + r.perbaikan,
        ditolak: acc.ditolak + r.ditolak,
        migrasi: acc.migrasi + r.sudahMigrasi,
      }),
      { total: 0, menunggu: 0, diterima: 0, perbaikan: 0, ditolak: 0, migrasi: 0 }
    );
  }, [rekapPpdb]);

  const perangkatTotals = useMemo(() => {
    return rekapPerangkat.reduce(
      (acc, r) => ({
        modul: acc.modul + r.jumlahModul,
        atp: acc.atp + r.jumlahATP,
        prota: acc.prota + r.jumlahProta,
        promes: acc.promes + r.jumlahPromes,
        verified: acc.verified + r.terverifikasi,
      }),
      { modul: 0, atp: 0, prota: 0, promes: 0, verified: 0 }
    );
  }, [rekapPerangkat]);

  const guruTotals = useMemo(() => {
    const totalGuru = rekapGuru.length;
    const totalJtm = rekapGuru.reduce((s, g) => s + g.jtmPerMinggu, 0);
    const tersertifikasi = rekapGuru.filter((g) => g.sertifikasi).length;
    const inpassing = rekapGuru.filter(
      (g) => resolveStatusSertifikasiGtk(g) === 'Inpassing Kemenag'
    ).length;
    const lengkap100 = rekapGuru.filter((g) => g.kelengkapanPersen === 100).length;
    const rataKelengkapan =
      totalGuru > 0
        ? Number((rekapGuru.reduce((s, g) => s + g.kelengkapanPersen, 0) / totalGuru).toFixed(1))
        : 0;
    return { totalGuru, totalJtm, tersertifikasi, inpassing, lengkap100, rataKelengkapan };
  }, [rekapGuru]);

  const showTingkatFilter = jenis === 'guru-nilai' || jenis === 'tu-rombel';
  const showSearchFilter =
    jenis === 'guru-data' ||
    jenis === 'guru-jurnal' ||
    jenis === 'guru-perangkat' ||
    jenis === 'guru-nilai' ||
    jenis === 'guru-nonaktif' ||
    jenis === 'tu-surat';

  return (
    <div className="space-y-5">
      {/* Control Panel (hidden when printing) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Audience Segmented Switch */}
          <div
            className="w-full sm:w-auto flex flex-wrap sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
            role="tablist"
            aria-label="Kategori templet rekapan"
          >
            <button
              type="button"
              role="tab"
              aria-selected={kategori === 'guru'}
              onClick={() => handleSelectKategori('guru')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors duration-100 whitespace-nowrap cursor-pointer ${
                kategori === 'guru'
                  ? 'bg-[#046c4e] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Rekapan Guru (5)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={kategori === 'tu'}
              onClick={() => handleSelectKategori('tu')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors duration-100 whitespace-nowrap cursor-pointer ${
                kategori === 'tu'
                  ? 'bg-[#046c4e] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderKanban className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Rekapan Tata Usaha (3)</span>
            </button>
          </div>

          {/* Data Mode Segmented Switch */}
          <div
            className="w-full sm:w-auto flex flex-wrap sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
            role="group"
            aria-label="Mode pengisian templet"
          >
            <button
              type="button"
              aria-pressed={modeIsian === 'realtime'}
              onClick={() => setModeIsian('realtime')}
              className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-100 whitespace-nowrap cursor-pointer ${
                modeIsian === 'realtime'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rekap Data Real-Time
            </button>
            <button
              type="button"
              aria-pressed={modeIsian === 'blanko'}
              onClick={() => setModeIsian('blanko')}
              className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-100 whitespace-nowrap cursor-pointer ${
                modeIsian === 'blanko'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Templet Blanko Kosong
            </button>
          </div>
        </div>

        {/* Sub-template selection */}
        <div
          className={`grid gap-3 ${
            templatesForKategori.length >= 4
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-1 md:grid-cols-3'
          }`}
          role="tablist"
          aria-label="Pilihan format rekapan"
        >
          {templatesForKategori.map((item) => {
            const active = jenis === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setJenis(item.id)}
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  active
                    ? 'border-[#046c4e] bg-emerald-50/50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-slate-900">{item.judul}</span>
                  <FileSpreadsheet
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#046c4e]' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{item.subjudul}</p>
              </button>
            );
          })}
        </div>

        {/* Metadata, filters, & export toolbar */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs items-end">
          <div>
            <label htmlFor="rek-periode" className="block font-semibold text-slate-700 mb-1">
              Periode / Tahun Pelajaran
            </label>
            <input
              id="rek-periode"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="rek-nomor" className="block font-semibold text-slate-700 mb-1">
              Nomor Dokumen Rekap
            </label>
            <input
              id="rek-nomor"
              value={nomorDokumen}
              onChange={(e) => setNomorDokumen(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="rek-pj" className="block font-semibold text-slate-700 mb-1 truncate" title={activeDef.penanggungJawabLabel}>
              Penandatangan ({activeDef.penanggungJawabLabel})
            </label>
            <input
              id="rek-pj"
              value={penanggungJawab}
              onChange={(e) => setPenanggungJawab(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>

          {modeIsian === 'blanko' ? (
            <div>
              <label htmlFor="rek-blank-rows" className="block font-semibold text-slate-700 mb-1">
                Jumlah Baris Blanko Kosong
              </label>
              <select
                id="rek-blank-rows"
                value={blankRowsCount}
                onChange={(e) => setBlankRowsCount(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono-tabular"
              >
                {[10, 12, 15, 20, 25].map((n) => (
                  <option key={n} value={n}>
                    {n} Baris Siap Isi
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex flex-col justify-end">
              {showSearchFilter && (
                <div>
                  <label htmlFor="rek-search" className="block font-semibold text-slate-700 mb-1">
                    Filter Data Rekap
                  </label>
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="rek-search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari guru, NUPTK, NRG, PNS Kemenag, Inpassing..."
                      className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              )}
              {!showSearchFilter && showTingkatFilter && (
                <div>
                  <label htmlFor="rek-tingkat" className="block font-semibold text-slate-700 mb-1">
                    Filter Tingkat Kelas
                  </label>
                  <select
                    id="rek-tingkat"
                    value={tingkatFilter}
                    onChange={(e) =>
                      setTingkatFilter(e.target.value as 'Semua' | 'VII' | 'VIII' | 'IX')
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Semua">Semua Tingkat (VII–IX)</option>
                    <option value="VII">Kelas VII</option>
                    <option value="VIII">Kelas VIII</option>
                    <option value="IX">Kelas IX</option>
                  </select>
                </div>
              )}
              {!showSearchFilter && !showTingkatFilter && (
                <div className="text-[11px] text-slate-500 py-2">
                  Sumber langsung: Data Loket PPDB ({ppdb.length} pendaftar).
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {modeIsian === 'realtime' && showTingkatFilter && showSearchFilter && (
              <div className="flex items-center gap-1.5 mr-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <select
                  aria-label="Filter tingkat kelas"
                  value={tingkatFilter}
                  onChange={(e) =>
                    setTingkatFilter(e.target.value as 'Semua' | 'VII' | 'VIII' | 'IX')
                  }
                  className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Semua">Semua Tingkat</option>
                  <option value="VII">Kelas VII</option>
                  <option value="VIII">Kelas VIII</option>
                  <option value="IX">Kelas IX</option>
                </select>
              </div>
            )}
            <span>Acuan: {activeDef.acuanJuknis}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {jenis === 'guru-data' && onMergeDataGuru && (
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer">
                <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload Excel Guru/TU (.xlsx)</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  aria-label="Upload Excel kelengkapan Guru dan TU"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const buf = await file.arrayBuffer();
                    const res = parseGuruTuWorkbook(buf, dataGuru);
                    if (res.errors.length > 0) {
                      setFeedback(res.errors[0]);
                      return;
                    }
                    onMergeDataGuru(res, file.name);
                    setFeedback(
                      `Berkas "${file.name}" berhasil diunggah: ${res.addedCount} data baru, ${res.updatedCount} diperbarui.`
                    );
                  }}
                />
              </label>
            )}
            <button
              type="button"
              onClick={() => handleDownloadExcel('blanko')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unduh Templet Kosong Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadExcel('realtime')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#046c4e] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unduh Rekap Terisi Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAuditAction?.(`Mencetak templet rekap ${activeDef.id} (${modeIsian})`);
                window.print();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cetak / PDF Resmi</span>
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-[#046c4e] shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Official Letterhead Printable Recap Sheet */}
      <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 text-slate-900">
        {/* Official Letterhead */}
        <div className="pb-4 mb-5 border-b border-slate-200">
          <img
            src="/assets/aistudio/kopsurat_8c90e0b7.png"
            alt="Kop Surat Resmi Yayasan Nurrosyid — MTsS Nurrosyidiyah Kota Bogor"
            referrerPolicy="no-referrer"
            className="w-full h-auto object-contain max-h-36 mx-auto"
          />
        </div>

        {/* Document Header */}
        <div className="text-center mb-5 space-y-1">
          <h2 className="text-base sm:text-lg font-extrabold uppercase tracking-tight text-slate-900">
            {activeDef.judul}
          </h2>
          <p className="text-xs font-mono-tabular text-slate-700">
            Nomor: {nomorDokumen} · Periode: {periode}
          </p>
          <p className="text-[11px] text-slate-500">
            Acuan Regulasi: {activeDef.acuanJuknis}
            {modeIsian === 'blanko' ? ' · Format Blanko Isian Manual' : ' · Data Terintegrasi Portal'}
          </p>
        </div>

        {/* BLANKO TEMPLATE MODE */}
        {modeIsian === 'blanko' ? (
          <div className="space-y-3">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg px-3.5 py-2.5 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2 no-print">
              <span>
                Format ekspor templet kosong menggunakan berkas <strong>Microsoft Excel (.xlsx)</strong> multi-sheet (berkop resmi, kolom terformat, sheet <strong>Kelengkapan Data Guru</strong>, dan <strong>Petunjuk Pengisian</strong>).
              </span>
              {activeDef.kolomHeaders.length > 12 && (
                <span className="text-[11px] font-semibold text-[#046c4e]">
                  Geser tabel ke kanan untuk meninjau {activeDef.kolomHeaders.length} kolom lengkap.
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 text-slate-800">
                    {activeDef.kolomHeaders.map((col, idx) => (
                      <th
                        key={col}
                        className={`py-2.5 px-2.5 font-bold border border-slate-300 whitespace-nowrap ${
                          idx === 0 ? 'w-10 text-center' : ''
                        }`}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: blankRowsCount }, (_, i) => i + 1).map((rowNum) => (
                    <tr key={rowNum}>
                      <td className="py-2.5 px-2.5 text-center font-mono-tabular border border-slate-300 text-slate-600">
                        {rowNum}
                      </td>
                      {activeDef.kolomHeaders.slice(1).map((col) => (
                        <td key={col} className="py-2.5 px-2.5 border border-slate-300 h-9">
                          &nbsp;
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold">
                    <td
                      colSpan={activeDef.kolomHeaders.length}
                      className="py-2.5 px-3 border border-slate-300 text-slate-700"
                    >
                      Catatan / Verifikasi Akhir:
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* REAL-TIME DATA MODE TABLES */
          <div className="overflow-x-auto">
            {jenis === 'guru-data' && (
              <table className="w-full text-left border-collapse text-[11px] leading-snug">
                <thead>
                  <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                    <th className="py-2 px-1.5 font-bold w-7">No</th>
                    <th className="py-2 px-1.5 font-bold">Nama Guru &amp; Jabatan</th>
                    <th className="py-2 px-1.5 font-bold">NUPTK / NIP / NIK</th>
                    <th className="py-2 px-1.5 font-bold">L/P &amp; Tempat, Tgl Lahir</th>
                    <th className="py-2 px-1.5 font-bold">Pendidikan</th>
                    <th className="py-2 px-1.5 font-bold">Status &amp; TMT</th>
                    <th className="py-2 px-1.5 font-bold">Mapel &amp; JTM</th>
                    <th className="py-2 px-1.5 font-bold">Sertifikasi &amp; NRG</th>
                    <th className="py-2 px-1.5 font-bold">Kontak &amp; Alamat</th>
                    <th className="py-2 px-1.5 font-bold text-right whitespace-nowrap">Kelengkapan</th>
                    {canManageGtk && onUpsertDataGuru && (
                      <th className="py-2 px-1.5 font-bold text-right whitespace-nowrap no-print">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {guruPagination.items.length === 0 ? (
                    <tr>
                      <td colSpan={canManageGtk && onUpsertDataGuru ? 11 : 10} className="py-8 text-center text-slate-500">
                        Tidak ada data guru yang cocok dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    guruPagination.items.map((g, idx) => (
                      <React.Fragment key={g.id}>
                        <tr className="hover:bg-slate-50 align-top">
                          <td className="py-2 px-1 font-mono-tabular text-slate-500">
                            {guruPagination.startIndex + idx + 1}
                          </td>
                          <td className="py-2 px-1.5 max-w-[125px]">
                            <div className="font-semibold text-slate-900">{g.nama}</div>
                            <div className="text-[10px] text-slate-500">{g.jabatan}</div>
                          </td>
                          <td className="py-2 px-1.5 font-mono-tabular whitespace-nowrap">
                            <div className={g.nuptk ? 'text-slate-800' : 'text-red-700 font-semibold'}>
                              NUPTK: {g.nuptk || 'Belum Ada'}
                            </div>
                            {g.nip !== '-' && (
                              <div className="text-[10px] text-slate-500">NIP: {g.nip}</div>
                            )}
                            <div className={`text-[10px] ${g.nik ? 'text-slate-500' : 'text-red-700 font-semibold'}`}>
                              NIK: {g.nik || 'Kosong'}
                            </div>
                          </td>
                          <td className="py-2 px-1.5 max-w-[125px]">
                            {(() => {
                              const { tempatLahir, tanggalLahir } = extractTempatTanggalLahir(g);
                              return (
                                <>
                                  <div className="mb-0.5">
                                    <span
                                      className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                        g.jk === 'P'
                                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                          : 'bg-sky-50 text-sky-800 border border-sky-200'
                                      }`}
                                    >
                                      {g.jk === 'L' ? 'L · Laki-laki' : 'P · Perempuan'}
                                    </span>
                                  </div>
                                  <div className="font-semibold text-slate-800">
                                    {tempatLahir || (
                                      <span className="text-red-700">Tempat lahir kosong</span>
                                    )}
                                  </div>
                                  <div className="text-[10px] font-mono-tabular text-slate-500">
                                    {tanggalLahir || 'Tgl lahir kosong'}
                                  </div>
                                </>
                              );
                            })()}
                          </td>
                          <td className="py-2 px-1.5 text-slate-700 max-w-[115px]">{g.pendidikan}</td>
                          <td className="py-2 px-1.5 whitespace-nowrap">
                            <div className="font-semibold text-slate-900">{g.statusKepegawaian}</div>
                            <div className="text-[10px] font-mono-tabular text-slate-500">
                              TMT {formatTanggalModern(g.tmtMengajar)}
                            </div>
                          </td>
                          <td className="py-2 px-1.5 max-w-[110px]">
                            <div className="text-slate-800 font-medium">{g.mapelUtama}</div>
                            <div className="text-[10px] font-mono-tabular text-slate-500">{g.jtmPerMinggu} JP/mgg</div>
                          </td>
                          <td className="py-2 px-1.5 whitespace-nowrap">
                            {(() => {
                              const statusSert = resolveStatusSertifikasiGtk(g);
                              return (
                                <>
                                  <div
                                    className={`font-semibold ${
                                      statusSert === 'Inpassing Kemenag'
                                        ? 'text-indigo-700'
                                        : statusSert === 'Sudah Bersertifikat'
                                          ? 'text-[#046c4e]'
                                          : 'text-slate-600'
                                    }`}
                                  >
                                    {statusSert === 'Belum Bersertifikat' ? 'Belum' : 'Bersertifikat'}
                                  </div>
                                  {statusSert === 'Inpassing Kemenag' && (
                                    <div className="mt-0.5">
                                      <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-semibold">
                                        Inpassing Kemenag
                                      </span>
                                    </div>
                                  )}
                                  <div
                                    className={`text-[10px] font-mono-tabular mt-0.5 ${
                                      g.nrg && g.nrg !== '-' ? 'text-slate-700 font-semibold' : 'text-slate-400'
                                    }`}
                                  >
                                    NRG: {g.nrg && g.nrg !== '-' ? g.nrg : '-'}
                                  </div>
                                </>
                              );
                            })()}
                          </td>
                          <td className="py-2 px-1.5 max-w-[115px]">
                            <div className="font-mono-tabular text-slate-800">{g.hp || '-'}</div>
                            <div className={`text-[10px] truncate ${g.email ? 'text-slate-500' : 'text-amber-700 font-semibold'}`} title={g.email}>
                              {g.email || 'Email kosong'}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate" title={g.alamat}>{g.alamat}</div>
                          </td>
                          <td className="py-2 px-1.5 text-right max-w-[105px]">
                            <div
                              className={`font-mono-tabular font-bold ${
                                g.kelengkapanPersen === 100
                                  ? 'text-[#046c4e]'
                                  : g.kelengkapanPersen >= 90
                                    ? 'text-amber-700'
                                    : 'text-red-700'
                              }`}
                            >
                              {g.kelengkapanPersen}%
                            </div>
                            <div className="text-[10px] text-slate-500 leading-tight">
                              {g.kekuranganData.length === 0
                                ? g.statusSimpatika
                                : `Kurang: ${g.kekuranganData.join(', ')}`}
                            </div>
                          </td>
                          {canManageGtk && onUpsertDataGuru && (
                            <td className="py-2 px-1.5 text-right whitespace-nowrap no-print">
                              <button
                                type="button"
                                onClick={() => startEditGuru(g)}
                                aria-label={`Edit data ${g.nama}`}
                                className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border cursor-pointer ${
                                  editingGuruId === g.id
                                    ? 'bg-[#046c4e] text-white border-[#046c4e]'
                                    : 'text-[#046c4e] bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                                }`}
                              >
                                <Pencil className="w-3 h-3" aria-hidden="true" />
                                <span>{editingGuruId === g.id ? 'Tutup' : 'Edit'}</span>
                              </button>
                            </td>
                          )}
                        </tr>
                        {canManageGtk && onUpsertDataGuru && renderGuruInlineEditorRow(g, 11)}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
                {rekapGuru.length > 0 && (
                  <tfoot>
                    <tr className="border-y-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                      <td colSpan={6} className="py-2 px-1.5">
                        TOTAL PENDIDIK: {guruTotals.totalGuru} GURU &amp; TU · LENGKAP 100%: {guruTotals.lengkap100} ORANG
                      </td>
                      <td className="py-2 px-1.5 font-mono-tabular">{guruTotals.totalJtm} JP/mgg</td>
                      <td className="py-2 px-1.5 text-[#046c4e]">
                        <div>{guruTotals.tersertifikasi} Bersertifikat</div>
                        {guruTotals.inpassing > 0 && (
                          <div className="text-[10px] font-semibold text-indigo-700">
                            {guruTotals.inpassing} Inpassing Kemenag
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-1.5 text-slate-600">SIMPATIKA &amp; EMIS 4.0</td>
                      <td className="py-2 px-1.5 font-mono-tabular text-right text-[#046c4e]">
                        {guruTotals.rataKelengkapan}%
                      </td>
                      {canManageGtk && onUpsertDataGuru && <td className="py-2 px-1.5 no-print" />}
                    </tr>
                  </tfoot>
                )}
              </table>
            )}
            {jenis === 'guru-data' && (
              <GtkPaginationBar
                className="no-print"
                currentPage={guruPagination.currentPage}
                totalPages={guruPagination.totalPages}
                totalItems={guruPagination.totalItems}
                startIndex={guruPagination.startIndex}
                endIndex={guruPagination.endIndex}
                showAll={guruPagination.showAll}
                pageSize={10}
                entityLabel="Guru & TU"
                onPageChange={(nextPage) => {
                  setEditingGuruId(null);
                  setGuruDraft(null);
                  setGuruPage(nextPage);
                }}
                onToggleShowAll={(nextShowAll) => {
                  setEditingGuruId(null);
                  setGuruDraft(null);
                  setGuruShowAll(nextShowAll);
                  setGuruPage(1);
                }}
              />
            )}

            {jenis === 'guru-jurnal' && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                    <th className="py-2.5 px-2.5 font-bold w-10">No</th>
                    <th className="py-2.5 px-2.5 font-bold">Nama Guru Pengampu</th>
                    <th className="py-2.5 px-2.5 font-bold">Mata Pelajaran</th>
                    <th className="py-2.5 px-2.5 font-bold">Rombel</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Pertemuan</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">H</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">S</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">I</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">A</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Hadir (%)</th>
                    <th className="py-2.5 px-2.5 font-bold">Pilar Panca Cinta Dominan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rekapJurnal.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-slate-500">
                        Tidak ada entri jurnal mengajar yang cocok dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    rekapJurnal.map((r, idx) => (
                      <tr key={`${r.guru}-${r.mapel}`} className="hover:bg-slate-50">
                        <td className="py-2.5 px-2.5 font-mono-tabular text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-2.5 font-semibold text-slate-900">{r.guru}</td>
                        <td className="py-2.5 px-2.5 text-slate-800">{r.mapel}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-slate-700">
                          {r.rombelList.join(', ')}
                        </td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.jumlahPertemuan}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.totalHadir}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.totalSakit}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.totalIzin}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.totalAlpa}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right font-semibold text-[#046c4e]">
                          {r.persenKehadiran}%
                        </td>
                        <td className="py-2.5 px-2.5 text-slate-700">{r.pilarDominan}</td>
                      </tr>
                    ))
                  )}
                </tbody>
                {rekapJurnal.length > 0 && (
                  <tfoot>
                    <tr className="border-y-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                      <td colSpan={4} className="py-2.5 px-2.5">
                        JUMLAH / RATA-RATA KESELURUHAN
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{jurnalTotals.pertemuan}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{jurnalTotals.hadir}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{jurnalTotals.sakit}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{jurnalTotals.izin}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{jurnalTotals.alpa}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right text-[#046c4e]">
                        {jurnalTotals.persen}%
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-600">5 Pilar Terpantau</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            )}

            {jenis === 'guru-perangkat' && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                    <th className="py-2.5 px-2.5 font-bold w-10">No</th>
                    <th className="py-2.5 px-2.5 font-bold">Penyusun / Guru</th>
                    <th className="py-2.5 px-2.5 font-bold">Mata Pelajaran</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Modul</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">ATP</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Prota</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Promes</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Terverifikasi</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Skor Supervisi</th>
                    <th className="py-2.5 px-2.5 font-bold">Status Kelengkapan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rekapPerangkat.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-500">
                        Tidak ada perangkat ajar yang cocok dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    rekapPerangkat.map((r, idx) => (
                      <tr key={`${r.penyusun}-${r.mapel}`} className="hover:bg-slate-50">
                        <td className="py-2.5 px-2.5 font-mono-tabular text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-2.5 font-semibold text-slate-900">{r.penyusun}</td>
                        <td className="py-2.5 px-2.5 text-slate-800">{r.mapel}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.jumlahModul}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.jumlahATP}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.jumlahProta}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.jumlahPromes}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.terverifikasi}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right font-semibold">
                          {r.rataSkorSupervisi !== null ? `${r.rataSkorSupervisi}%` : 'Belum Dinilai'}
                        </td>
                        <td
                          className={`py-2.5 px-2.5 font-semibold ${
                            r.statusKesiapan === 'Siap Supervisi'
                              ? 'text-[#046c4e]'
                              : r.statusKesiapan === 'Sebagian Terverifikasi'
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {r.statusKesiapan}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {rekapPerangkat.length > 0 && (
                  <tfoot>
                    <tr className="border-y-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                      <td colSpan={3} className="py-2.5 px-2.5">
                        TOTAL KELENGKAPAN PERANGKAT
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{perangkatTotals.modul}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{perangkatTotals.atp}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{perangkatTotals.prota}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{perangkatTotals.promes}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right text-[#046c4e]">
                        {perangkatTotals.verified}
                      </td>
                      <td colSpan={2} className="py-2.5 px-2.5 text-slate-600">
                        Basis Telaah KMA 624/2021
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            )}

            {jenis === 'guru-nilai' && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                    <th className="py-2.5 px-2.5 font-bold w-10">No</th>
                    <th className="py-2.5 px-2.5 font-bold">Mata Pelajaran</th>
                    <th className="py-2.5 px-2.5 font-bold">Tingkat</th>
                    <th className="py-2.5 px-2.5 font-bold">Guru Pengampu</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">KKM</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Peserta CBT</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Rata CBT</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Tuntas</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Remedial</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Rata RDM</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Tuntas RDM</th>
                    <th className="py-2.5 px-2.5 font-bold">Sinkron RDM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rekapNilai.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-8 text-center text-slate-500">
                        Tidak ada mata pelajaran yang cocok dengan filter tingkat atau pencarian.
                      </td>
                    </tr>
                  ) : (
                    rekapNilai.map((r, idx) => (
                      <tr key={`${r.mapel}-${r.tingkat}`} className="hover:bg-slate-50">
                        <td className="py-2.5 px-2.5 font-mono-tabular text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-2.5 font-semibold text-slate-900">{r.mapel}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular">{r.tingkat}</td>
                        <td className="py-2.5 px-2.5 text-slate-700">{r.guruPengampu}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.kkm}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.jumlahPesertaCBT}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">
                          {r.rataSkorCBT !== null ? r.rataSkorCBT : '-'}
                        </td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right text-[#046c4e]">
                          {r.lulusKKM}
                        </td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right text-amber-700">
                          {r.remedial}
                        </td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right font-semibold">
                          {r.rataRDM}
                        </td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.tuntasRDMPersen}%</td>
                        <td
                          className={`py-2.5 px-2.5 font-semibold ${
                            r.sinkronRDM ? 'text-[#046c4e]' : 'text-amber-700'
                          }`}
                        >
                          {r.sinkronRDM ? 'Tersinkron' : 'Menunggu'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {jenis === 'guru-nonaktif' && (
              <div className="space-y-5">
                {canManageGtk && onDeactivateDataGuru && onDeleteDataGuruWithHistory && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 no-print">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-extrabold text-slate-900">
                          Aksi Cepat Edit Status / Hapus Guru Tidak Aktif Mengajar
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Pilih guru aktif untuk ditandai tidak aktif atau dihapus dari daftar aktif (riwayat otomatis tercatat dan dapat dihapus kapan saja).
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                      <select
                        aria-label="Pilih guru yang akan dinonaktifkan atau dihapus"
                        value={targetNonaktifId}
                        onChange={(e) => setTargetNonaktifId(e.target.value)}
                        className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white"
                      >
                        {activeGtkOptions.map((g) => (
                          <option key={g.id} value={g.id}>
                            [{resolveKategoriGtk(g)}] {g.nama}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Alasan guru tidak aktif"
                        value={alasanNonaktifForm}
                        onChange={(e) => setAlasanNonaktifForm(e.target.value as AlasanNonaktifGTK)}
                        className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="Pensiun / Purna Tugas">Pensiun / Purna Tugas</option>
                        <option value="Mutasi ke Madrasah/Sekolah Lain">Mutasi ke Madrasah/Sekolah Lain</option>
                        <option value="Mengundurkan Diri">Mengundurkan Diri</option>
                        <option value="Selesai Kontrak (GTT)">Selesai Kontrak (GTT)</option>
                        <option value="Tugas Belajar / Cuti Panjang">Tugas Belajar / Cuti Panjang</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                      <input
                        type="date"
                        aria-label="Tanggal nonaktif"
                        value={toIsoDateInput(tglNonaktifForm)}
                        onChange={(e) =>
                          setTglNonaktifForm(e.target.value ? formatTanggalModern(e.target.value) : '')
                        }
                        className="px-2.5 py-2 border border-slate-200 rounded-lg font-mono-tabular bg-white"
                      />
                      <input
                        type="text"
                        aria-label="Catatan riwayat"
                        value={catatanNonaktifForm}
                        onChange={(e) => setCatatanNonaktifForm(e.target.value)}
                        placeholder="Catatan SK / keterangan..."
                        className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!targetNonaktifId}
                        onClick={() => {
                          const target = activeGtkOptions.find((g) => g.id === targetNonaktifId);
                          if (!target) return;
                          onDeactivateDataGuru(target.id, {
                            tanggalNonaktif: tglNonaktifForm,
                            alasanNonaktif: alasanNonaktifForm,
                            catatanTambahan: catatanNonaktifForm,
                          });
                          setFeedback(`Status "${target.nama}" diubah menjadi Tidak Aktif Mengajar & tercatat di riwayat.`);
                          setCatatanNonaktifForm('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg cursor-pointer"
                      >
                        <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tandai Tidak Aktif (Catat Riwayat)</span>
                      </button>
                      <button
                        type="button"
                        disabled={!targetNonaktifId}
                        onClick={() => {
                          const target = activeGtkOptions.find((g) => g.id === targetNonaktifId);
                          if (!target) return;
                          onDeleteDataGuruWithHistory(target.id, {
                            tanggalNonaktif: tglNonaktifForm,
                            alasanNonaktif: alasanNonaktifForm,
                            catatanTambahan: catatanNonaktifForm,
                          });
                          setFeedback(`"${target.nama}" dihapus dari daftar aktif & riwayatnya tercatat.`);
                          setCatatanNonaktifForm('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hapus dari Daftar Aktif &amp; Catat Riwayat</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Tabel 1: GTK berstatus Tidak Aktif Mengajar */}
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    A. Daftar GTK Berstatus Tidak Aktif Mengajar ({inactiveRoster.length})
                  </h4>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                        <th className="py-2 px-2 font-bold w-8">No</th>
                        <th className="py-2 px-2 font-bold">Nama &amp; Jabatan Terakhir</th>
                        <th className="py-2 px-2 font-bold">NUPTK / NIP</th>
                        <th className="py-2 px-2 font-bold">TMT – Tgl Nonaktif</th>
                        <th className="py-2 px-2 font-bold">Alasan &amp; Catatan</th>
                        <th className="py-2 px-2 font-bold text-right no-print">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {inactiveRoster.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-500">
                            Tidak ada guru berstatus Tidak Aktif pada daftar aktif saat ini.
                          </td>
                        </tr>
                      ) : (
                        inactiveRoster.map((g, idx) => (
                          <React.Fragment key={g.id}>
                            <tr className="hover:bg-slate-50 align-top">
                              <td className="py-2 px-2 font-mono-tabular text-slate-500">{idx + 1}</td>
                              <td className="py-2 px-2">
                                <div className="font-semibold text-slate-900">{g.nama}</div>
                                <div className="text-[11px] text-slate-500">
                                  {g.jabatan} · {g.mapelUtama}
                                </div>
                              </td>
                              <td className="py-2 px-2 font-mono-tabular whitespace-nowrap">
                                <div>{g.nuptk || '-'}</div>
                                {g.nip !== '-' && <div className="text-[10px] text-slate-500">NIP: {g.nip}</div>}
                              </td>
                              <td className="py-2 px-2 font-mono-tabular whitespace-nowrap">
                                <div>{formatTanggalModern(g.tmtMengajar)}</div>
                                <div className="text-[11px] text-amber-800 font-semibold">
                                  s.d. {formatTanggalModern(g.tanggalNonaktif)}
                                </div>
                              </td>
                              <td className="py-2 px-2">
                                <div className="font-semibold text-slate-800">{g.alasanNonaktif || 'Tidak Aktif Mengajar'}</div>
                                {g.catatanRiwayat && <div className="text-[11px] text-slate-500">{g.catatanRiwayat}</div>}
                              </td>
                              <td className="py-2 px-2 text-right whitespace-nowrap no-print">
                                {canManageGtk && (
                                  <div className="inline-flex items-center gap-1">
                                    {onUpsertDataGuru && (
                                      <button
                                        type="button"
                                        onClick={() => startEditGuru(g)}
                                        aria-label={`Edit data ${g.nama}`}
                                        className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border cursor-pointer ${
                                          editingGuruId === g.id
                                            ? 'bg-[#046c4e] text-white border-[#046c4e]'
                                            : 'text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200'
                                        }`}
                                      >
                                        <Pencil className="w-3 h-3" aria-hidden="true" />
                                        <span>{editingGuruId === g.id ? 'Tutup' : 'Edit'}</span>
                                      </button>
                                    )}
                                    {onUpsertDataGuru && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onUpsertDataGuru(
                                            { ...g, statusAktif: 'Aktif', tanggalNonaktif: '', alasanNonaktif: '', catatanRiwayat: '' },
                                            false
                                          );
                                          setFeedback(`"${g.nama}" diaktifkan kembali ke daftar mengajar aktif.`);
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-[#046c4e] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer"
                                      >
                                        <UserCheck className="w-3 h-3" aria-hidden="true" />
                                        <span>Aktifkan</span>
                                      </button>
                                    )}
                                    {onDeleteDataGuruWithHistory && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onDeleteDataGuruWithHistory(g.id, {
                                            tanggalNonaktif: g.tanggalNonaktif,
                                            alasanNonaktif: g.alasanNonaktif,
                                            catatanTambahan: g.catatanRiwayat,
                                          });
                                          setFeedback(`"${g.nama}" dihapus dari daftar & riwayatnya tercatat.`);
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                                        <span>Hapus &amp; Catat Riwayat</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </td>
                            </tr>
                            {canManageGtk && onUpsertDataGuru && renderGuruInlineEditorRow(g, 6)}
                          </React.Fragment>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Tabel 2: Riwayat Tercatat (Bisa Diedit, Dipulihkan, atau Dihapus) */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      B. Riwayat Guru Tidak Aktif &amp; Dihapus ({filteredRiwayatGuru.length})
                    </h4>
                    {canManageGtk && onClearRiwayatGuru && riwayatGuru.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClearRiwayatGuru();
                          setFeedback('Seluruh catatan riwayat guru tidak aktif telah dihapus permanen.');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer no-print"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        <span>Hapus Semua Riwayat</span>
                      </button>
                    )}
                  </div>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                        <th className="py-2 px-2 font-bold w-8">No</th>
                        <th className="py-2 px-2 font-bold">Nama &amp; Mapel Terakhir</th>
                        <th className="py-2 px-2 font-bold">Tanggal &amp; Alasan</th>
                        <th className="py-2 px-2 font-bold">Status Riwayat &amp; Petugas</th>
                        <th className="py-2 px-2 font-bold text-right no-print">Kelola Riwayat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredRiwayatGuru.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-500">
                            Belum ada riwayat guru tidak aktif yang tercatat.
                          </td>
                        </tr>
                      ) : (
                        filteredRiwayatGuru.map((h, idx) => (
                          <React.Fragment key={h.id}>
                            <tr className="hover:bg-slate-50 align-top">
                              <td className="py-2 px-2 font-mono-tabular text-slate-500">{idx + 1}</td>
                              <td className="py-2 px-2">
                                <div className="font-semibold text-slate-900">{h.nama}</div>
                                <div className="text-[11px] text-slate-500">
                                  {h.jabatanTerakhir} · {h.mapelTerakhir}
                                </div>
                              </td>
                              <td className="py-2 px-2">
                                <div className="font-semibold text-slate-800 font-mono-tabular">
                                  {formatTanggalModern(h.tanggalNonaktif)} · {h.alasanNonaktif}
                                </div>
                                {h.catatanTambahan && <div className="text-[11px] text-slate-500">{h.catatanTambahan}</div>}
                              </td>
                              <td className="py-2 px-2">
                                <div className="font-semibold text-slate-800">{h.statusRiwayat}</div>
                                <div className="text-[10px] text-slate-500">
                                  {h.dicatatOleh} ({formatTanggalWaktuModern(h.waktuPencatatan)})
                                </div>
                              </td>
                              <td className="py-2 px-2 text-right whitespace-nowrap no-print">
                                {canManageGtk && (
                                  <div className="inline-flex items-center gap-1">
                                    {onUpdateRiwayatGuru && (
                                      <button
                                        type="button"
                                        onClick={() => startEditHistory(h)}
                                        aria-label={`Edit riwayat ${h.nama}`}
                                        className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border cursor-pointer ${
                                          editingHistoryId === h.id
                                            ? 'bg-[#046c4e] text-white border-[#046c4e]'
                                            : 'text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200'
                                        }`}
                                      >
                                        <Pencil className="w-3 h-3" aria-hidden="true" />
                                        <span>{editingHistoryId === h.id ? 'Tutup' : 'Edit'}</span>
                                      </button>
                                    )}
                                    {onRestoreGuruFromHistory && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onRestoreGuruFromHistory(h.id, true);
                                          setFeedback(`"${h.nama}" dipulihkan kembali ke daftar guru aktif.`);
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-[#046c4e] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer"
                                      >
                                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                                        <span>Pulihkan</span>
                                      </button>
                                    )}
                                    {onDeleteRiwayatGuru && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onDeleteRiwayatGuru(h.id);
                                          setFeedback(`Riwayat "${h.nama}" dihapus permanen.`);
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                                        <span>Hapus Riwayat</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </td>
                            </tr>
                            {canManageGtk && onUpdateRiwayatGuru && editingHistoryId === h.id && historyDraft && (
                              <tr key={`${h.id}-inline-edit`} className="bg-amber-50/40 border-y border-amber-200 no-print">
                                <td colSpan={5} className="p-3">
                                  <div className="bg-white border border-amber-200 rounded-xl p-3 space-y-2.5 text-xs">
                                    <div className="font-bold text-slate-900">
                                      Edit Langsung Riwayat: <span className="text-amber-800">{h.nama}</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                      <div>
                                        <label className="block font-semibold text-slate-700 mb-1">Nama Guru / TU</label>
                                        <input
                                          type="text"
                                          value={historyDraft.nama}
                                          onChange={(e) => setHistoryDraft({ ...historyDraft, nama: e.target.value })}
                                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                                        />
                                      </div>
                                      <div>
                                        <label className="block font-semibold text-slate-700 mb-1">Jabatan Terakhir</label>
                                        <input
                                          type="text"
                                          value={historyDraft.jabatanTerakhir}
                                          onChange={(e) =>
                                            setHistoryDraft({ ...historyDraft, jabatanTerakhir: e.target.value })
                                          }
                                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                                        />
                                      </div>
                                      <div>
                                        <label className="block font-semibold text-slate-700 mb-1">Mapel Terakhir</label>
                                        <input
                                          type="text"
                                          value={historyDraft.mapelTerakhir}
                                          onChange={(e) =>
                                            setHistoryDraft({ ...historyDraft, mapelTerakhir: e.target.value })
                                          }
                                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                                        />
                                      </div>
                                      <div>
                                        <label className="block font-semibold text-slate-700 mb-1">
                                          Tanggal Nonaktif
                                          {historyDraft.tanggalNonaktif && (
                                            <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                                              ({formatTanggalModern(historyDraft.tanggalNonaktif)})
                                            </span>
                                          )}
                                        </label>
                                        <input
                                          type="date"
                                          value={toIsoDateInput(historyDraft.tanggalNonaktif)}
                                          onChange={(e) =>
                                            setHistoryDraft({
                                              ...historyDraft,
                                              tanggalNonaktif: e.target.value
                                                ? formatTanggalModern(e.target.value)
                                                : '',
                                            })
                                          }
                                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular bg-white"
                                        />
                                      </div>
                                      <div>
                                        <label className="block font-semibold text-slate-700 mb-1">Alasan Nonaktif</label>
                                        <input
                                          type="text"
                                          value={historyDraft.alasanNonaktif}
                                          onChange={(e) =>
                                            setHistoryDraft({ ...historyDraft, alasanNonaktif: e.target.value })
                                          }
                                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                                        />
                                      </div>
                                      <div>
                                        <label className="block font-semibold text-slate-700 mb-1">Catatan Tambahan</label>
                                        <input
                                          type="text"
                                          value={historyDraft.catatanTambahan}
                                          onChange={(e) =>
                                            setHistoryDraft({ ...historyDraft, catatanTambahan: e.target.value })
                                          }
                                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                                        />
                                      </div>
                                    </div>
                                    <div className="flex items-center justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingHistoryId(null);
                                          setHistoryDraft(null);
                                        }}
                                        className="px-3 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSaveInlineHistory(h)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg cursor-pointer"
                                      >
                                        <Save className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Simpan Riwayat</span>
                                      </button>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {jenis === 'tu-rombel' && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                    <th className="py-2.5 px-2.5 font-bold w-10">No</th>
                    <th className="py-2.5 px-2.5 font-bold">Rombel</th>
                    <th className="py-2.5 px-2.5 font-bold">Tingkat</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">L</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">P</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Aktif</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Mutasi/Lulus</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Kapasitas</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Sisa Kursi</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">NIK Kosong</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">NISN Invalid</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Hadir (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rekapRombel.map((r, idx) => (
                    <tr key={r.rombel} className="hover:bg-slate-50">
                      <td className="py-2 px-2.5 font-mono-tabular text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-2.5 font-mono-tabular font-bold text-slate-900">{r.rombel}</td>
                      <td className="py-2 px-2.5 font-mono-tabular">{r.tingkat}</td>
                      <td className="py-2 px-2.5 font-mono-tabular text-right">{r.lakiAktif}</td>
                      <td className="py-2 px-2.5 font-mono-tabular text-right">{r.perempuanAktif}</td>
                      <td className="py-2 px-2.5 font-mono-tabular text-right font-bold text-[#046c4e]">
                        {r.totalAktif}
                      </td>
                      <td className="py-2 px-2.5 font-mono-tabular text-right">{r.mutasiLulus}</td>
                      <td className="py-2 px-2.5 font-mono-tabular text-right">{r.kapasitas}</td>
                      <td className="py-2 px-2.5 font-mono-tabular text-right">{r.sisaKursi}</td>
                      <td
                        className={`py-2 px-2.5 font-mono-tabular text-right ${
                          r.nikKosong > 0 ? 'text-red-700 font-bold' : 'text-slate-600'
                        }`}
                      >
                        {r.nikKosong}
                      </td>
                      <td
                        className={`py-2 px-2.5 font-mono-tabular text-right ${
                          r.nisnKurangValid > 0 ? 'text-amber-700 font-bold' : 'text-slate-600'
                        }`}
                      >
                        {r.nisnKurangValid}
                      </td>
                      <td className="py-2 px-2.5 font-mono-tabular text-right">
                        {r.totalAktif > 0 ? `${r.rataKehadiran}%` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-y-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                    <td colSpan={3} className="py-2.5 px-2.5">
                      TOTAL ({rekapRombel.length} ROMBEL)
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right">{rombelTotals.laki}</td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right">{rombelTotals.perempuan}</td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right text-[#046c4e]">
                      {rombelTotals.aktif}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right">{rombelTotals.mutasi}</td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right">{rombelTotals.kapasitas}</td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right">{rombelTotals.sisa}</td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right text-red-700">
                      {rombelTotals.nik}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right text-amber-700">
                      {rombelTotals.nisn}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right">EMIS 4.0</td>
                  </tr>
                </tfoot>
              </table>
            )}

            {jenis === 'tu-ppdb' && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                    <th className="py-2.5 px-2.5 font-bold w-10">No</th>
                    <th className="py-2.5 px-2.5 font-bold">Jalur Pendaftaran</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Total Pendaftar</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Menunggu</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Diterima</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Perbaikan</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Ditolak</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Masuk Buku Induk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rekapPpdb.map((r, idx) => (
                    <tr key={r.jalur} className="hover:bg-slate-50">
                      <td className="py-2.5 px-2.5 font-mono-tabular text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-2.5 font-semibold text-slate-900">Jalur {r.jalur}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right font-semibold">
                        {r.totalPendaftar}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right">{r.menunggu}</td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right text-[#046c4e] font-semibold">
                        {r.diterima}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right text-amber-700">
                        {r.perbaikan}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right text-red-700">
                        {r.ditolak}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-tabular text-right font-semibold">
                        {r.sudahMigrasi}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-y-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                    <td colSpan={2} className="py-2.5 px-2.5">
                      TOTAL REKAPITULASI PPDB
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right">{ppdbTotals.total}</td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right">{ppdbTotals.menunggu}</td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right text-[#046c4e]">
                      {ppdbTotals.diterima}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right text-amber-700">
                      {ppdbTotals.perbaikan}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right text-red-700">
                      {ppdbTotals.ditolak}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right">{ppdbTotals.migrasi}</td>
                  </tr>
                </tfoot>
              </table>
            )}

            {jenis === 'tu-surat' && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                    <th className="py-2.5 px-2.5 font-bold w-10">No</th>
                    <th className="py-2.5 px-2.5 font-bold">Nomor Agenda Surat</th>
                    <th className="py-2.5 px-2.5 font-bold">Tanggal Terbit</th>
                    <th className="py-2.5 px-2.5 font-bold">Jenis Surat</th>
                    <th className="py-2.5 px-2.5 font-bold">Nama Peserta Didik / Pemohon</th>
                    <th className="py-2.5 px-2.5 font-bold">Keperluan / Perihal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rekapSurat.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        Tidak ada arsip surat keluar yang cocok dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    rekapSurat.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-2.5 font-mono-tabular text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-2.5 font-mono-tabular font-semibold text-[#046c4e]">
                          {s.nomor}
                        </td>
                        <td className="py-2.5 px-2.5 font-mono-tabular text-slate-700">
                          {formatTanggalModern(s.tanggal)}
                        </td>
                        <td className="py-2.5 px-2.5 text-slate-800">{s.jenis}</td>
                        <td className="py-2.5 px-2.5 font-semibold text-slate-900">{s.nama}</td>
                        <td className="py-2.5 px-2.5 text-slate-700">{s.keperluan}</td>
                      </tr>
                    ))
                  )}
                </tbody>
                {rekapSurat.length > 0 && (
                  <tfoot>
                    <tr className="border-y-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                      <td colSpan={6} className="py-2.5 px-2.5">
                        TOTAL ARSIP SURAT KELUAR TERCATAT: {rekapSurat.length} DOKUMEN
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            )}
          </div>
        )}

        {/* Official Signature Block */}
        <div className="mt-10 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs text-slate-800">
          <div className="sm:pl-4">
            <p>Mengetahui,</p>
            <p className="font-semibold">Kepala Madrasah Tsanawiyah Nurrosyidiyah,</p>
            <div className="h-16" />
            <p className="font-bold underline">{profil.namaKamad}</p>
            <p className="font-mono-tabular text-slate-600">NIP. {profil.nipKamad}</p>
          </div>
          <div className="sm:ml-auto sm:w-72">
            <p>Bogor, {todayFormalDate()}</p>
            <p className="font-semibold">{activeDef.penanggungJawabLabel},</p>
            <div className="h-16" />
            <p className="font-bold underline">{penanggungJawab || activeUserNama}</p>
            <p className="text-slate-600">MTsS Nurrosyidiyah Kota Bogor</p>
          </div>
        </div>
      </article>
    </div>
  );
};
