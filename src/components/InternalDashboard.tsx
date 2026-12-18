import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  BarChart3,
  BookHeart,
  BookOpenCheck,
  Building2,
  CalendarDays,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileSpreadsheet,
  FolderKanban,
  FolderUp,
  Globe,
  GraduationCap,
  HeartHandshake,
  KeyRound,
  Landmark,
  Layers,
  LayoutGrid,
  LogOut,
  MailCheck,
  Megaphone,
  MonitorCheck,
  PackageCheck,
  RotateCcw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AcademicAnalyticsView } from './AcademicAnalyticsView';
import { AccountSecurityPanel } from './AccountSecurityPanel';
import { CbtGuruModule } from './CbtGuruModule';
import { DashboardOverview } from './DashboardOverview';
import { DataIntegrationHub } from './DataIntegrationHub';
import { KelengkapanGtkModule } from './KelengkapanGtkModule';
import { OperationalWorkspace } from './OperationalWorkspace';
import { PerangkatAjarModule } from './PerangkatAjarModule';
import { PortalKabarModule } from './PortalKabarModule';
import { PpdbAnalyticsView } from './PpdbAnalyticsView';
import { RekapanTemplateWorkspace } from './RekapanTemplateWorkspace';
import {
  AkunGTK,
  ArsipSurat,
  AtpItem,
  CapaianMapel,
  DataGuruLengkap,
  DokumenKelengkapanGTK,
  FilterAnalitik,
  HasilAnalitikDasbor,
  HasilUjianCBT,
  ItemPengumumanPortal,
  JurnalMengajar,
  LogAudit,
  ModulAjarPancaCinta,
  PaketUjianCBT,
  PendaftarPPDB,
  PeranPengguna,
  ProfilPimpinan,
  PromesItem,
  ProtaItem,
  RiwayatGuruNonaktif,
  Siswa,
  SoalCBT,
  StatusPPDB,
  StatusSupervisi,
  SumberDataIntegrasi,
  SupervisiAkademikRecord,
  TrenBulanan,
} from '../types/madrasah';
import { User as FirebaseUser } from 'firebase/auth';
import { DEFAULT_KAMAD_FOTO_URL } from '../data/seedData';
import { evaluatePasswordStrength } from '../utils/authSecurity';
import { StaffUserCloud } from '../utils/cloudSync';
import { GuruTuImportResult } from '../utils/rekapanEngine';
import { extractNameInitials, resolveKamadPhotoUrl } from '../utils/schoolLocation';

type LauncherCategory = 'semua' | 'guru' | 'tu' | 'kemenag';
type ActiveScreen =
  | 'launcher'
  | 'analitik'
  | 'jurnal-guru'
  | 'cbt'
  | 'perangkat-ajar'
  | 'rekapan'
  | 'kelengkapan-gtk'
  | 'e-surat'
  | 'buku-induk'
  | 'ppdb'
  | 'kabar-portal'
  | 'keamanan-akun'
  | 'operator-panel';

interface AppCardItem {
  id: string;
  nama: string;
  kategori: 'guru' | 'tu' | 'kemenag' | 'semua';
  labelKategori: string;
  deskripsi: string;
  ikon: React.ReactNode;
  warnaBg: string;
  warnaTeks: string;
  url: string;
  aktif: boolean;
  eksternal: boolean;
}

interface InternalDashboardProps {
  activeUser: AkunGTK;
  initialScreen?: ActiveScreen;
  initialCategory?: LauncherCategory;
  maskPII: boolean;
  onToggleMaskPII: () => void;
  onSwitchRole: (role: PeranPengguna) => void;
  onLogout: () => void;
  // Data
  analytics: HasilAnalitikDasbor;
  trenBulanan: TrenBulanan[];
  filter: FilterAnalitik;
  onFilterChange: (f: FilterAnalitik) => void;
  profil: ProfilPimpinan;
  onSaveProfil: (p: ProfilPimpinan) => void;
  accounts: AkunGTK[];
  onAddAccount: (params: {
    nama: string;
    peran: PeranPengguna;
    user: string;
    plainPassword: string;
    confirmPassword: string;
    mustChangePassword?: boolean;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  onDeleteAccount: (id: string) => void;
  onChangeOwnPassword: (params: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  onResetAccountPassword: (params: {
    targetAccountId: string;
    newPassword: string;
    confirmPassword: string;
    mustChangeOnNextLogin?: boolean;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  dataGuru: DataGuruLengkap[];
  riwayatGuru: RiwayatGuruNonaktif[];
  siswa: Siswa[];
  ppdb: PendaftarPPDB[];
  jurnal: JurnalMengajar[];
  surat: ArsipSurat[];
  mapel: CapaianMapel[];
  sources: SumberDataIntegrasi[];
  auditLogs: LogAudit[];
  soalCBT: SoalCBT[];
  paketCBT: PaketUjianCBT[];
  hasilCBT: HasilUjianCBT[];
  modulAjarList: ModulAjarPancaCinta[];
  atpList: AtpItem[];
  protaList: ProtaItem[];
  promesList: PromesItem[];
  supervisiList: SupervisiAkademikRecord[];
  pengumumanItems: ItemPengumumanPortal[];
  // Operational handlers
  onAddSiswa: (s: Omit<Siswa, 'id'>) => void;
  onDeleteSiswa: (id: string) => void;
  onExportSiswaCsv: () => void;
  onExportSummaryCsv: () => void;
  onUpdatePPDBStatus: (id: string, status: StatusPPDB) => void;
  onUpdatePPDBTargetKelas: (id: string, kelas: string) => void;
  onMigratePPDB: (id: string) => void;
  onAddPPDB: (p: Omit<PendaftarPPDB, 'id' | 'noReg' | 'tanggal' | 'status' | 'noSK' | 'migrated'>) => void;
  onAddJurnal: (j: Omit<JurnalMengajar, 'id'>) => void;
  onDeleteJurnal: (id: string) => void;
  onAddSurat: (s: Omit<ArsipSurat, 'id' | 'tanggal'>) => void;
  onAddSoalCBT: (s: Omit<SoalCBT, 'id'>) => void;
  onDeleteSoalCBT: (id: string) => void;
  onAddPaketCBT: (p: Omit<PaketUjianCBT, 'id'>) => void;
  onTogglePaketCBTStatus: (id: string) => void;
  onSaveHasilCBT: (h: Omit<HasilUjianCBT, 'id'>) => void;
  onSyncHasilCBTRDM: (hasilId: string) => void;
  onSyncAllHasilCBTRDM: () => void;
  onAddModulAjar: (m: Omit<ModulAjarPancaCinta, 'id'>) => void;
  onDeleteModulAjar: (id: string) => void;
  onAddATP: (a: Omit<AtpItem, 'id'>) => void;
  onDeleteATP: (id: string) => void;
  onAddProta: (p: Omit<ProtaItem, 'id'>) => void;
  onDeleteProta: (id: string) => void;
  onAddPromes: (p: Omit<PromesItem, 'id'>) => void;
  onSaveSupervisi: (rec: Omit<SupervisiAkademikRecord, 'id'>, newStatus: StatusSupervisi) => void;
  onSavePengumumanPortal: (item: ItemPengumumanPortal, isEdit: boolean) => void;
  onDeletePengumumanPortal: (id: string) => void;
  onSyncMapelRDM: (mapelId: string) => void;
  onSyncSource: (sourceId: string) => void;
  onSyncAllSources: () => void;
  onDownloadBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
  onImportCsvSiswa: (file: File) => void;
  onMergeDataGuru: (result: GuruTuImportResult, fileName: string) => void;
  onUpsertDataGuru: (record: DataGuruLengkap, isNew: boolean) => void;
  onAddDokumenGtk: (gtkId: string, doc: DokumenKelengkapanGTK) => void;
  onDeleteDokumenGtk: (gtkId: string, docId: string) => void;
  onDeactivateDataGuru: (
    gtkId: string,
    params: { tanggalNonaktif: string; alasanNonaktif: string; catatanTambahan?: string }
  ) => void;
  onDeleteDataGuruWithHistory: (
    gtkId: string,
    params: { tanggalNonaktif?: string; alasanNonaktif?: string; catatanTambahan?: string }
  ) => void;
  onRestoreGuruFromHistory: (historyId: string, reactivate?: boolean) => void;
  onUpdateRiwayatGuru: (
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
  onDeleteRiwayatGuru: (historyId: string) => void;
  onClearRiwayatGuru: () => void;
  onAuditRekapan?: (aksi: string) => void;
  onJumpToPublicSchedule: () => void;
  firebaseUser?: FirebaseUser | null;
  cloudAuthorized?: boolean;
  cloudIsAdmin?: boolean;
  cloudSeeded?: boolean;
  staffUsers?: StaffUserCloud[];
  onConnectGoogle?: () => Promise<{ ok: true } | { ok: false; error: string }>;
  onDisconnectGoogle?: () => Promise<void>;
  onSeedCloudNow?: () => Promise<{ ok: boolean; message: string }>;
  onSaveStaffUser?: (staff: StaffUserCloud) => Promise<void>;
  onDeleteStaffUser?: (uid: string) => Promise<void>;
}

export const InternalDashboard: React.FC<InternalDashboardProps> = ({
  activeUser,
  initialScreen = 'launcher',
  initialCategory = 'semua',
  maskPII,
  onToggleMaskPII,
  onSwitchRole,
  onLogout,
  analytics,
  trenBulanan,
  filter,
  onFilterChange,
  profil,
  onSaveProfil,
  accounts,
  onAddAccount,
  onDeleteAccount,
  onChangeOwnPassword,
  onResetAccountPassword,
  dataGuru,
  riwayatGuru,
  siswa,
  ppdb,
  jurnal,
  surat,
  mapel,
  sources,
  auditLogs,
  soalCBT,
  paketCBT,
  hasilCBT,
  modulAjarList,
  atpList,
  protaList,
  promesList,
  supervisiList,
  pengumumanItems,
  onAddSiswa,
  onDeleteSiswa,
  onExportSiswaCsv,
  onExportSummaryCsv,
  onUpdatePPDBStatus,
  onUpdatePPDBTargetKelas,
  onMigratePPDB,
  onAddPPDB,
  onAddJurnal,
  onDeleteJurnal,
  onAddSurat,
  onAddSoalCBT,
  onDeleteSoalCBT,
  onAddPaketCBT,
  onTogglePaketCBTStatus,
  onSaveHasilCBT,
  onSyncHasilCBTRDM,
  onSyncAllHasilCBTRDM,
  onAddModulAjar,
  onDeleteModulAjar,
  onAddATP,
  onDeleteATP,
  onAddProta,
  onDeleteProta,
  onAddPromes,
  onSaveSupervisi,
  onSavePengumumanPortal,
  onDeletePengumumanPortal,
  onSyncMapelRDM,
  onSyncSource,
  onSyncAllSources,
  onDownloadBackupJson,
  onImportBackupJson,
  onImportCsvSiswa,
  onMergeDataGuru,
  onUpsertDataGuru,
  onAddDokumenGtk,
  onDeleteDokumenGtk,
  onDeactivateDataGuru,
  onDeleteDataGuruWithHistory,
  onRestoreGuruFromHistory,
  onUpdateRiwayatGuru,
  onDeleteRiwayatGuru,
  onClearRiwayatGuru,
  onAuditRekapan,
  onJumpToPublicSchedule,
  firebaseUser,
  cloudAuthorized = false,
  cloudIsAdmin = false,
  cloudSeeded = false,
  staffUsers = [],
  onConnectGoogle,
  onDisconnectGoogle,
  onSeedCloudNow,
  onSaveStaffUser,
  onDeleteStaffUser,
}) => {
  const [screen, setScreen] = useState<ActiveScreen>(initialScreen);
  const [category, setCategory] = useState<LauncherCategory>(initialCategory);
  const [analitikTab, setAnalitikTab] = useState<'overview' | 'akademik' | 'ppdb'>('overview');
  const [searchApp, setSearchApp] = useState('');
  const [previewApp, setPreviewApp] = useState<AppCardItem | null>(null);

  // Operator profile & account form states
  const [kamadNama, setKamadNama] = useState(profil.namaKamad);
  const [kamadNip, setKamadNip] = useState(profil.nipKamad);
  const [kamadFotoUrl, setKamadFotoUrl] = useState(
    profil.fotoKamadUrl ?? DEFAULT_KAMAD_FOTO_URL
  );
  const [kamadFotoPreviewFailed, setKamadFotoPreviewFailed] = useState(false);
  const [akunNama, setAkunNama] = useState('');
  const [akunPeran, setAkunPeran] = useState<PeranPengguna>('Guru');
  const [akunUser, setAkunUser] = useState('');
  const [akunPass, setAkunPass] = useState('');
  const [akunPassConfirm, setAkunPassConfirm] = useState('');
  const [akunMustChange, setAkunMustChange] = useState(true);
  const [showAkunPass, setShowAkunPass] = useState(false);
  const [akunError, setAkunError] = useState('');
  const [resetTargetAccount, setResetTargetAccount] = useState<AkunGTK | null>(null);
  const [resetPass, setResetPass] = useState('');
  const [resetPassConfirm, setResetPassConfirm] = useState('');
  const [resetMustChange, setResetMustChange] = useState(true);
  const [showResetPass, setShowResetPass] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [opNotice, setOpNotice] = useState<string | null>(null);
  const [cloudConnecting, setCloudConnecting] = useState(false);
  const [seedingCloud, setSeedingCloud] = useState(false);
  const [staffUidInput, setStaffUidInput] = useState('');
  const [staffEmailInput, setStaffEmailInput] = useState('');
  const [staffNamaInput, setStaffNamaInput] = useState('');
  const [staffPeranInput, setStaffPeranInput] = useState<PeranPengguna>('Guru');

  const akunStrength = useMemo(
    () => evaluatePasswordStrength(akunPass, akunUser),
    [akunPass, akunUser]
  );
  const resetStrength = useMemo(
    () => evaluatePasswordStrength(resetPass, resetTargetAccount?.user ?? ''),
    [resetPass, resetTargetAccount?.user]
  );
  const needsPasswordUpdate = Boolean(
    activeUser.isDefaultPassword || activeUser.mustChangePassword
  );

  useEffect(() => {
    setKamadNama(profil.namaKamad);
    setKamadNip(profil.nipKamad);
    setKamadFotoUrl(profil.fotoKamadUrl ?? DEFAULT_KAMAD_FOTO_URL);
    setKamadFotoPreviewFailed(false);
  }, [profil.namaKamad, profil.nipKamad, profil.fotoKamadUrl]);

  const handleKamadFotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setOpNotice('Format berkas tidak valid. Pilih file gambar JPG, PNG, atau WebP.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxWidth = 600;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setKamadFotoUrl(canvas.toDataURL('image/jpeg', 0.86));
        } else {
          setKamadFotoUrl(dataUrl);
        }
        setKamadFotoPreviewFailed(false);
        setOpNotice('Foto Kepala Madrasah siap diterapkan. Klik "Simpan & Terapkan ke Sistem" untuk mempublikasikan.');
      };
      img.onerror = () => {
        setOpNotice('Gagal membaca gambar. Silakan pilih foto lain dengan format JPG atau PNG.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const daftarAplikasi: AppCardItem[] = useMemo(
    () => [
      {
        id: 'analitik',
        nama: 'Dasbor Analitik & Keputusan',
        kategori: 'semua',
        labelKategori: 'Analitik Real-Time',
        deskripsi:
          'Visualisasi data siswa aktif, tren kehadiran & nilai RDM, sebaran 5 pilar Panca Cinta, funnel PPDB, dan rekomendasi keputusan cepat.',
        ikon: <BarChart3 className="w-6 h-6" />,
        warnaBg: 'bg-emerald-50',
        warnaTeks: 'text-[#046c4e]',
        url: 'analitik.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'jurnal-guru',
        nama: 'Jurnal Mengajar & Panca Cinta',
        kategori: 'guru',
        labelKategori: 'Modul Guru',
        deskripsi:
          'Pencatatan agenda mengajar harian guru, integrasi nilai Panca Cinta dalam pembelajaran, dan rekap kehadiran siswa.',
        ikon: <BookOpenCheck className="w-6 h-6" />,
        warnaBg: 'bg-emerald-50',
        warnaTeks: 'text-emerald-700',
        url: 'jurnal.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'jadwal-guru',
        nama: 'Jadwal Pelajaran & Piket',
        kategori: 'guru',
        labelKategori: 'Modul Guru',
        deskripsi:
          'Jadwal mengajar interaktif per kelas (VII–IX A–E) dan pembiasaan pagi Kurikulum Panca Cinta.',
        ikon: <CalendarDays className="w-6 h-6" />,
        warnaBg: 'bg-emerald-50',
        warnaTeks: 'text-emerald-700',
        url: 'jadwal.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'rdm',
        nama: 'Rapor Digital Madrasah (RDM)',
        kategori: 'guru',
        labelKategori: 'Modul Guru',
        deskripsi:
          'Pengolahan nilai akademik, asesmen karakter berbasis Kurikulum Panca Cinta, serta ketuntasan KKM.',
        ikon: <Award className="w-6 h-6" />,
        warnaBg: 'bg-emerald-50',
        warnaTeks: 'text-emerald-700',
        url: 'rdm.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'cbt',
        nama: 'Bank Soal & Ujian (CBT)',
        kategori: 'guru',
        labelKategori: 'Modul Guru',
        deskripsi:
          'Bank soal digital standar Kemenag RI (POS AM, KMA 450/2024, HOTS L1–L3) dan pelaksanaan AM, PTS, PAS berbasis komputer/ponsel.',
        ikon: <MonitorCheck className="w-6 h-6" />,
        warnaBg: 'bg-emerald-50',
        warnaTeks: 'text-emerald-700',
        url: 'cbt.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'perangkat-ajar',
        nama: 'Perangkat Ajar Panca Cinta',
        kategori: 'guru',
        labelKategori: 'Modul Guru',
        deskripsi:
          'Repositori Modul Ajar, ATP Fase D, Prota, Promes, panduan insersi nilai Panca Cinta & instrumen supervisi Kemenag RI.',
        ikon: <BookHeart className="w-6 h-6" />,
        warnaBg: 'bg-emerald-50',
        warnaTeks: 'text-emerald-700',
        url: 'kurikulum.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'rekapan',
        nama: 'Templet Rekapan Guru & TU',
        kategori: 'semua',
        labelKategori: 'Guru & Tata Usaha',
        deskripsi:
          'Format rekapan resmi berkop madrasah & ekspor Excel (.xlsx) (Terisi & Templet Kosong + Kelengkapan Data Guru) untuk GTK, Jurnal, Supervisi, Nilai CBT/RDM, Rombel EMIS, PPDB & E-Surat.',
        ikon: <FileSpreadsheet className="w-6 h-6" />,
        warnaBg: 'bg-emerald-50',
        warnaTeks: 'text-[#046c4e]',
        url: 'rekap.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'e-surat',
        nama: 'E-Surat & Disposisi Digital',
        kategori: 'tu',
        labelKategori: 'Modul Tata Usaha',
        deskripsi:
          'Penomoran surat keluar otomatis, pembuatan Surat Keterangan Aktif Siswa berkop resmi MTsS Nurrosyidiyah, dan cetak.',
        ikon: <MailCheck className="w-6 h-6" />,
        warnaBg: 'bg-amber-50',
        warnaTeks: 'text-amber-700',
        url: 'surat.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'buku-induk',
        nama: 'Buku Induk & Data Siswa',
        kategori: 'tu',
        labelKategori: 'Modul Tata Usaha',
        deskripsi:
          'Database terpadu biodata peserta didik (Kelas VII–IX A–E), NISN, cetak lembar Buku Induk, dan export CSV untuk EMIS.',
        ikon: <Users className="w-6 h-6" />,
        warnaBg: 'bg-amber-50',
        warnaTeks: 'text-amber-700',
        url: 'kesiswaan.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'ppdb',
        nama: 'Loket PTSP & PPDB Online',
        kategori: 'tu',
        labelKategori: 'Modul Tata Usaha',
        deskripsi:
          'Formulir PPDB Online, cetak bukti daftar & SK Diterima, verifikasi panitia, serta migrasi 1-klik ke Buku Induk.',
        ikon: <FilePlus2 className="w-6 h-6" />,
        warnaBg: 'bg-amber-50',
        warnaTeks: 'text-amber-700',
        url: 'ppdb.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'kelengkapan-gtk',
        nama: 'Upload & Kelengkapan Guru & TU',
        kategori: 'tu',
        labelKategori: 'Modul Tata Usaha',
        deskripsi:
          'Upload Excel (.xlsx/.csv), kelola berkas dokumen, edit & hapus guru tidak aktif beserta arsip riwayatnya.',
        ikon: <FolderUp className="w-6 h-6" />,
        warnaBg: 'bg-amber-50',
        warnaTeks: 'text-amber-700',
        url: 'gtk.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'kabar-portal',
        nama: 'Kabar, Pengumuman & Surat Edaran',
        kategori: 'tu',
        labelKategori: 'Publikasi Portal Madrasah',
        deskripsi:
          'Kolom penulisan pengumuman, surat edaran resmi, berita prestasi & agenda madrasah serta unggah dokumentasi foto ke halaman depan.',
        ikon: <Megaphone className="w-6 h-6" />,
        warnaBg: 'bg-emerald-50',
        warnaTeks: 'text-[#046c4e]',
        url: 'kabar.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'keuangan',
        nama: 'Administrasi Keuangan & BOS',
        kategori: 'tu',
        labelKategori: 'Modul Tata Usaha',
        deskripsi:
          'Pencatatan transaksi keuangan madrasah, administrasi infaq/komite siswa, serta pelaporan realisasi anggaran.',
        ikon: <Wallet className="w-6 h-6" />,
        warnaBg: 'bg-amber-50',
        warnaTeks: 'text-amber-700',
        url: 'keuangan.mtsnurrosyidiyah.sch.id',
        aktif: false,
        eksternal: false,
      },
      {
        id: 'sarpras',
        nama: 'Inventaris Sarpras & Aset',
        kategori: 'tu',
        labelKategori: 'Modul Tata Usaha',
        deskripsi:
          'Pendataan barang inventaris ruang kelas, laboratorium, perpustakaan, kode label aset, dan kondisi barang.',
        ikon: <PackageCheck className="w-6 h-6" />,
        warnaBg: 'bg-amber-50',
        warnaTeks: 'text-amber-700',
        url: 'sarpras.mtsnurrosyidiyah.sch.id',
        aktif: false,
        eksternal: false,
      },
      {
        id: 'keamanan-akun',
        nama: 'Keamanan Akun & Ganti Kata Sandi',
        kategori: 'semua',
        labelKategori: 'Perlindungan Akses GTK/TU',
        deskripsi:
          'Ubah kata sandi akun GTK & TU secara mandiri dengan verifikasi sandi lama, indikator kekuatan sandi, dan enkripsi PBKDF2-SHA256.',
        ikon: <KeyRound className="w-6 h-6" />,
        warnaBg: 'bg-emerald-50',
        warnaTeks: 'text-[#046c4e]',
        url: 'keamanan.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'operator-panel',
        nama: 'Panel Admin Operator & Integrasi',
        kategori: 'semua',
        labelKategori: 'Admin & Sumber Data',
        deskripsi:
          'Pengelolaan akun GTK/TU, reset sandi terenkripsi, data Kepala Madrasah, sinkronisasi EMIS/RDM, audit data, sensor PII, dan backup JSON/CSV.',
        ikon: <Settings2 className="w-6 h-6" />,
        warnaBg: 'bg-indigo-50',
        warnaTeks: 'text-indigo-700',
        url: 'admin.mtsnurrosyidiyah.sch.id',
        aktif: true,
        eksternal: false,
      },
      {
        id: 'emis',
        nama: 'EMIS 4.0 Kemenag',
        kategori: 'kemenag',
        labelKategori: 'Portal Kemenag RI',
        deskripsi:
          'Sistem pendataan pendidikan Islam resmi Kementerian Agama RI (Kelembagaan, Sarpras, Siswa, dan GTK).',
        ikon: <Database className="w-6 h-6" />,
        warnaBg: 'bg-sky-50',
        warnaTeks: 'text-sky-700',
        url: 'https://emis.kemenag.go.id',
        aktif: false,
        eksternal: true,
      },
      {
        id: 'simpatika',
        nama: 'SIMPATIKA Kemenag',
        kategori: 'kemenag',
        labelKategori: 'Portal Kemenag RI',
        deskripsi:
          'Sistem Informasi Pendidik dan Tenaga Kependidikan Kemenag (Keaktifan PTK, Jadwal Mengajar, Tunjangan).',
        ikon: <BadgeCheck className="w-6 h-6" />,
        warnaBg: 'bg-sky-50',
        warnaTeks: 'text-sky-700',
        url: 'https://simpatika.kemenag.go.id',
        aktif: false,
        eksternal: true,
      },
      {
        id: 'pdum',
        nama: 'PDUM Madrasah',
        kategori: 'kemenag',
        labelKategori: 'Portal Kemenag RI',
        deskripsi:
          'Pangkalan Data Ujian Madrasah untuk pengelolaan peserta Asesmen Madrasah dan dokumen kelulusan.',
        ikon: <FileSpreadsheet className="w-6 h-6" />,
        warnaBg: 'bg-sky-50',
        warnaTeks: 'text-sky-700',
        url: 'https://pdum.kemenag.go.id',
        aktif: false,
        eksternal: true,
      },
    ],
    []
  );

  const filteredApps = useMemo(() => {
    const q = searchApp.trim().toLowerCase();
    return daftarAplikasi.filter((app) => {
      const okKat =
        category === 'semua' ||
        app.kategori === category ||
        (app.id === 'rekapan' && (category === 'guru' || category === 'tu'));
      const okQ =
        !q ||
        app.nama.toLowerCase().includes(q) ||
        app.deskripsi.toLowerCase().includes(q);
      return okKat && okQ;
    });
  }, [daftarAplikasi, category, searchApp]);

  const handleOpenAppCard = (app: AppCardItem) => {
    if (app.id === 'analitik') {
      setScreen('analitik');
      setAnalitikTab('overview');
      return;
    }
    if (app.id === 'rdm') {
      setScreen('analitik');
      setAnalitikTab('akademik');
      return;
    }
    if (app.id === 'jadwal-guru') {
      onJumpToPublicSchedule();
      return;
    }
    if (
      app.id === 'jurnal-guru' ||
      app.id === 'cbt' ||
      app.id === 'perangkat-ajar' ||
      app.id === 'rekapan' ||
      app.id === 'kelengkapan-gtk' ||
      app.id === 'kabar-portal' ||
      app.id === 'e-surat' ||
      app.id === 'buku-induk' ||
      app.id === 'ppdb' ||
      app.id === 'keamanan-akun' ||
      app.id === 'operator-panel'
    ) {
      setScreen(app.id);
      return;
    }
    setPreviewApp(app);
  };

  const handleNavigateFromAnalytics = (
    targetView: 'overview' | 'akademik' | 'ppdb' | 'operasional' | 'integrasi' | 'publik',
    subTab?: 'siswa' | 'ppdb' | 'jurnal' | 'surat'
  ) => {
    if (targetView === 'overview') {
      setScreen('analitik');
      setAnalitikTab('overview');
    } else if (targetView === 'akademik') {
      setScreen('analitik');
      setAnalitikTab('akademik');
    } else if (targetView === 'ppdb') {
      setScreen('analitik');
      setAnalitikTab('ppdb');
    } else if (targetView === 'integrasi') {
      setScreen('operator-panel');
    } else if (targetView === 'operasional') {
      if (subTab === 'jurnal') setScreen('jurnal-guru');
      else if (subTab === 'surat') setScreen('e-surat');
      else if (subTab === 'ppdb') setScreen('ppdb');
      else setScreen('buku-induk');
    } else if (targetView === 'publik') {
      onJumpToPublicSchedule();
    }
  };

  const kategoriJudul: Record<LauncherCategory, string> = {
    semua: 'Semua Ekosistem Aplikasi Madrasah',
    guru: 'Portal Akademik Guru (Kurikulum Panca Cinta)',
    tu: 'Sistem Administrasi Tata Usaha (TU)',
    kemenag: 'Integrasi Portal Pusat Kementerian Agama RI',
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar Navigasi Internal (Format Asli) */}
      <aside
        className={`w-full lg:w-72 bg-slate-900 text-slate-300 flex-col justify-between shrink-0 no-print ${
          screen !== 'launcher' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div>
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl p-1 flex items-center justify-center shrink-0 shadow-xs">
              <img
                src="/assets/aistudio/logo-mts_98e52e25.png"
                alt="Logo MTsS Nurrosyidiyah"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="overflow-hidden">
              <h2 className="text-white font-extrabold text-sm truncate">MTsS NURROSYIDIYAH</h2>
              <p className="text-[11px] text-emerald-400 truncate">Kurikulum Panca Cinta</p>
            </div>
          </div>

          <div className="p-4 mx-4 mt-4 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#046c4e] text-amber-300 flex items-center justify-center font-bold text-sm shrink-0">
                <UserCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-white truncate">{activeUser.nama}</p>
                <span className="inline-block mt-0.5 px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {activeUser.peran}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setScreen('keamanan-akun')}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                needsPasswordUpdate
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30'
                  : 'bg-slate-900/70 text-emerald-300 border border-slate-700 hover:bg-slate-700/60'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Ganti Kata Sandi</span>
              </span>
              {needsPasswordUpdate ? (
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-900 text-[9px] font-extrabold">
                  DISARANKAN
                </span>
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>

          <nav className="p-4 space-y-1.5" aria-label="Navigasi internal portal">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Direktori Portal
            </p>

            {[
              { id: 'semua', label: 'Semua Aplikasi', count: daftarAplikasi.length, icon: <LayoutGrid className="w-4 h-4" /> },
              { id: 'guru', label: 'Direktori Guru', count: 6, icon: <GraduationCap className="w-4 h-4 text-emerald-400" /> },
              { id: 'tu', label: 'Direktori Tata Usaha', count: 7, icon: <FolderKanban className="w-4 h-4 text-amber-400" /> },
              { id: 'kemenag', label: 'Portal Kemenag RI', count: 3, icon: <Globe className="w-4 h-4 text-sky-400" /> },
            ].map((item) => {
              const active = screen === 'launcher' && category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCategory(item.id as LauncherCategory);
                    setScreen('launcher');
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#046c4e] text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  <span className="font-mono-tabular text-xs bg-white/10 px-2 py-0.5 rounded-full">
                    {item.count}
                  </span>
                </button>
              );
            })}

            <p className="px-3 pt-4 text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-2">
              Aplikasi Aktif (Siap Pakai)
            </p>

            {[
              {
                id: 'analitik',
                label: 'Dasbor Analitik & Keputusan',
                tag: 'AKTIF',
                tagClass: 'bg-emerald-500/20 text-emerald-300',
                icon: <BarChart3 className="w-4 h-4 text-emerald-400" />,
              },
              {
                id: 'jurnal-guru',
                label: 'Jurnal Mengajar Guru',
                tag: 'AKTIF',
                tagClass: 'bg-emerald-500/20 text-emerald-300',
                icon: <BookOpenCheck className="w-4 h-4 text-emerald-400" />,
              },
              {
                id: 'cbt',
                label: 'Bank Soal & Ujian (CBT)',
                tag: 'AKTIF',
                tagClass: 'bg-emerald-500/20 text-emerald-300',
                icon: <MonitorCheck className="w-4 h-4 text-emerald-400" />,
              },
              {
                id: 'perangkat-ajar',
                label: 'Perangkat Ajar Panca Cinta',
                tag: 'AKTIF',
                tagClass: 'bg-emerald-500/20 text-emerald-300',
                icon: <BookHeart className="w-4 h-4 text-emerald-400" />,
              },
              {
                id: 'rekapan',
                label: 'Templet Rekapan Guru & TU',
                tag: 'AKTIF',
                tagClass: 'bg-emerald-500/20 text-emerald-300',
                icon: <FileSpreadsheet className="w-4 h-4 text-emerald-400" />,
              },
              {
                id: 'e-surat',
                label: 'E-Surat Resmi TU',
                tag: 'AKTIF',
                tagClass: 'bg-amber-500/20 text-amber-300',
                icon: <MailCheck className="w-4 h-4 text-amber-400" />,
              },
              {
                id: 'buku-induk',
                label: 'Buku Induk Siswa',
                tag: 'AKTIF',
                tagClass: 'bg-amber-500/20 text-amber-300',
                icon: <Users className="w-4 h-4 text-amber-400" />,
              },
              {
                id: 'ppdb',
                label: 'Loket PPDB Online',
                tag: 'AKTIF',
                tagClass: 'bg-amber-500/20 text-amber-300',
                icon: <FilePlus2 className="w-4 h-4 text-amber-400" />,
              },
              {
                id: 'kelengkapan-gtk',
                label: 'Upload Kelengkapan Guru & TU',
                tag: 'AKTIF',
                tagClass: 'bg-amber-500/20 text-amber-300',
                icon: <FolderUp className="w-4 h-4 text-amber-400" />,
              },
              {
                id: 'kabar-portal',
                label: 'Kabar, Pengumuman & Edaran',
                tag: 'AKTIF',
                tagClass: 'bg-emerald-500/20 text-emerald-300',
                icon: <Megaphone className="w-4 h-4 text-emerald-400" />,
              },
              {
                id: 'keamanan-akun',
                label: 'Keamanan Akun & Sandi',
                tag: needsPasswordUpdate ? 'PERLU' : 'AMAN',
                tagClass: needsPasswordUpdate
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-emerald-500/20 text-emerald-300',
                icon: <KeyRound className="w-4 h-4 text-emerald-400" />,
              },
              {
                id: 'operator-panel',
                label: 'Panel Admin Operator',
                tag: 'ADMIN',
                tagClass: 'bg-indigo-500/20 text-indigo-300',
                icon: <Settings2 className="w-4 h-4 text-indigo-400" />,
              },
            ].map((item) => {
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScreen(item.id as ActiveScreen)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#046c4e] text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${item.tagClass}`}>
                    {item.tag}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 bg-red-600/90 hover:bg-red-600 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Keluar ke Halaman Utama</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* VIEW 1: APP LAUNCHER (FORMAT ASLI + LIVE ANALYTICS SUMMARY) */}
        {screen === 'launcher' && (
          <div>
            <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-30">
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  {kategoriJudul[category]}
                </h1>
                <p className="text-xs text-slate-500">
                  Klik aplikasi berlabel <span className="text-[#046c4e] font-bold">SIAP PAKAI</span> untuk langsung bekerja atau menganalisis data secara nyata.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setScreen('keamanan-akun')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition ${
                    needsPasswordUpdate
                      ? 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
                      : 'bg-emerald-50 text-[#046c4e] border border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ganti Kata Sandi</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleMaskPII}
                  aria-pressed={maskPII}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {maskPII ? <EyeOff className="w-3.5 h-3.5 text-[#046c4e]" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{maskPII ? 'Privasi Aktif' : 'Sensor PII'}</span>
                </button>
                <div className="relative flex-1 sm:w-56">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <Search className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <input
                    type="text"
                    value={searchApp}
                    onChange={(e) => setSearchApp(e.target.value)}
                    placeholder="Cari aplikasi..."
                    aria-label="Cari aplikasi portal madrasah"
                    className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-100 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#046c4e] outline-none transition"
                  />
                </div>
              </div>
            </header>

            <div className="p-6 max-w-7xl w-full mx-auto space-y-6">
              {needsPasswordUpdate && (
                <div
                  role="alert"
                  className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-amber-950">
                        {activeUser.mustChangePassword
                          ? 'Kata sandi akun Anda baru direset oleh Operator — segera atur sandi pribadi Anda.'
                          : 'Akun Anda masih memakai sandi bawaan sistem.'}
                      </p>
                      <p className="text-[11px] text-amber-800 mt-0.5">
                        Ganti kata sandi secara berkala agar akun Portal GTK &amp; TU tetap terlindungi.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScreen('keamanan-akun')}
                    className="inline-flex items-center justify-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer shrink-0"
                  >
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ganti Kata Sandi Sekarang</span>
                  </button>
                </div>
              )}

              {/* Ringkasan Status Real-Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#046c4e] flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Data Real-Time Madrasah</p>
                    <p className="text-sm font-bold text-slate-900 font-mono-tabular">
                      {analytics.totalSiswaAktif} Siswa Aktif · Hadir {analytics.persenKehadiran}%
                    </p>
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">12 Modul Aktif Terpasang</p>
                    <p className="text-sm font-bold text-slate-900">
                      Analitik, Jurnal, CBT, Perangkat Ajar, Rekapan, Upload GTK/TU, Kabar &amp; Edaran, Keamanan Sandi, E-Surat, Buku Induk, PPDB &amp; Admin
                    </p>
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Kesiapan EMIS &amp; PPDB</p>
                    <p className="text-sm font-bold text-slate-900 font-mono-tabular">
                      EMIS {analytics.skorKesiapanEMIS}% · {analytics.ppdbMenunggu} Antrean PPDB
                    </p>
                  </div>
                </div>
              </div>

              {/* Grid Kartu Aplikasi */}
              {filteredApps.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
                  <p className="text-sm font-bold text-slate-700">Aplikasi tidak ditemukan</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Silakan gunakan kata kunci pencarian yang lain.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {filteredApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => handleOpenAppCard(app)}
                      className={`text-left group bg-white rounded-2xl p-5 border shadow-xs hover:shadow-lg hover:border-[#046c4e] transition-all duration-200 flex flex-col justify-between cursor-pointer ${
                        app.aktif
                          ? 'ring-2 ring-[#046c4e]/25 border-[#046c4e]/40'
                          : 'border-slate-200/90'
                      }`}
                    >
                      <div className="w-full">
                        <div className="flex items-start justify-between gap-2 mb-4">
                          <div
                            className={`w-12 h-12 rounded-xl ${app.warnaBg} ${app.warnaTeks} flex items-center justify-center group-hover:scale-105 transition-transform`}
                          >
                            {app.ikon}
                          </div>
                          {app.aktif ? (
                            <span className="inline-flex items-center text-[10px] font-extrabold text-white bg-[#046c4e] px-2.5 py-0.5 rounded-full">
                              SIAP PAKAI
                            </span>
                          ) : app.eksternal ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md">
                              Tautan Pusat <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                              Subdomain
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                          {app.labelKategori}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-[#046c4e] transition mt-0.5 mb-2">
                          {app.nama}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                          {app.deskripsi}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#046c4e] w-full">
                        <span>{app.aktif ? 'Buka Aplikasi Sekarang' : 'Lihat Detail'}</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: DASBOR ANALITIK & KEPUTUSAN (SISTEM BARU DALAM FORMAT MADRASAH) */}
        {screen === 'analitik' && (
          <div>
            <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('launcher')}
                  aria-label="Kembali ke App Launcher"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Dasbor Analitik &amp; Pendukung Keputusan Madrasah
                  </h1>
                  <p className="text-xs text-slate-500">
                    Analisis data real-time MTsS Nurrosyidiyah · Terhubung ke Buku Induk, PPDB, Jurnal Panca Cinta &amp; RDM
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl" role="tablist">
                {[
                  { id: 'overview', label: 'Ringkasan Eksekutif' },
                  { id: 'akademik', label: 'Akademik & RDM' },
                  { id: 'ppdb', label: 'PPDB & Kapasitas VII' },
                ].map((tab) => {
                  const active = analitikTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setAnalitikTab(tab.id as 'overview' | 'akademik' | 'ppdb')}
                      className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#046c4e] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </header>

            <div className="p-6 max-w-7xl w-full mx-auto">
              {analitikTab === 'overview' && (
                <DashboardOverview
                  analytics={analytics}
                  trenBulanan={trenBulanan}
                  filter={filter}
                  onFilterChange={onFilterChange}
                  onNavigate={handleNavigateFromAnalytics}
                  onExportSummary={onExportSummaryCsv}
                />
              )}
              {analitikTab === 'akademik' && (
                <AcademicAnalyticsView
                  siswa={siswa}
                  jurnal={jurnal}
                  mapel={mapel}
                  onSyncMapelRDM={onSyncMapelRDM}
                  onJumpToOperational={(sub) =>
                    setScreen(sub === 'jurnal' ? 'jurnal-guru' : 'buku-induk')
                  }
                />
              )}
              {analitikTab === 'ppdb' && (
                <PpdbAnalyticsView
                  siswa={siswa}
                  ppdb={ppdb}
                  onJumpToPPDB={() => setScreen('ppdb')}
                />
              )}
            </div>
          </div>
        )}

        {/* VIEW 3: MODUL OPERASIONAL (JURNAL, E-SURAT, BUKU INDUK, LOKET PPDB) */}
        {(screen === 'jurnal-guru' ||
          screen === 'e-surat' ||
          screen === 'buku-induk' ||
          screen === 'ppdb') && (
          <div>
            <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 no-print">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('launcher')}
                  aria-label="Kembali ke App Launcher"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    {screen === 'jurnal-guru'
                      ? 'Jurnal Mengajar Guru (Panca Cinta)'
                      : screen === 'e-surat'
                        ? 'E-Surat Resmi Tata Usaha'
                        : screen === 'buku-induk'
                          ? 'Buku Induk & Data Siswa'
                          : 'Loket PPDB Online & Verifikasi'}
                  </h1>
                  <p className="text-xs text-slate-500">
                    MTsS Nurrosyidiyah Kota Bogor · Setiap perubahan otomatis diperhitungkan di Dasbor Analitik
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setScreen('analitik');
                  setAnalitikTab('overview');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#046c4e] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl transition cursor-pointer"
              >
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                <span>Lihat Dampak di Analitik</span>
              </button>
            </header>

            <div className="p-6 max-w-7xl w-full mx-auto">
              <OperationalWorkspace
                activeSubTab={
                  screen === 'jurnal-guru'
                    ? 'jurnal'
                    : screen === 'e-surat'
                      ? 'surat'
                      : screen === 'ppdb'
                        ? 'ppdb'
                        : 'siswa'
                }
                onChangeSubTab={(tab) => {
                  if (tab === 'jurnal') setScreen('jurnal-guru');
                  else if (tab === 'surat') setScreen('e-surat');
                  else if (tab === 'ppdb') setScreen('ppdb');
                  else setScreen('buku-induk');
                }}
                role={activeUser.peran}
                maskPII={maskPII}
                profil={profil}
                siswa={siswa}
                ppdb={ppdb}
                jurnal={jurnal}
                surat={surat}
                onAddSiswa={onAddSiswa}
                onDeleteSiswa={onDeleteSiswa}
                onExportSiswaCsv={onExportSiswaCsv}
                onUpdatePPDBStatus={onUpdatePPDBStatus}
                onUpdatePPDBTargetKelas={onUpdatePPDBTargetKelas}
                onMigratePPDB={onMigratePPDB}
                onAddPPDB={onAddPPDB}
                onAddJurnal={onAddJurnal}
                onDeleteJurnal={onDeleteJurnal}
                onAddSurat={onAddSurat}
              />
            </div>
          </div>
        )}

        {/* VIEW 3B: MODUL GURU — BANK SOAL DIGITAL & UJIAN CBT (AM/PTS/PAS) */}
        {screen === 'cbt' && (
          <div>
            <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 no-print">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('launcher')}
                  aria-label="Kembali ke App Launcher"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Bank Soal Digital &amp; Ujian CBT (AM, PTS, PAS)
                  </h1>
                  <p className="text-xs text-slate-500">
                    MTsS Nurrosyidiyah Kota Bogor · Mengikuti POS Asesmen Madrasah &amp; KMA 450/2024 Kemenag RI
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setScreen('analitik');
                  setAnalitikTab('akademik');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#046c4e] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl transition cursor-pointer"
              >
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                <span>Lihat Analitik RDM</span>
              </button>
            </header>

            <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
              <CbtGuruModule
                activeRole={activeUser.peran}
                activeUserNama={activeUser.nama}
                siswa={siswa}
                soals={soalCBT}
                pakets={paketCBT}
                hasilList={hasilCBT}
                onAddSoal={onAddSoalCBT}
                onDeleteSoal={onDeleteSoalCBT}
                onAddPaket={onAddPaketCBT}
                onTogglePaketStatus={onTogglePaketCBTStatus}
                onSaveHasil={onSaveHasilCBT}
                onSyncHasilRDM={onSyncHasilCBTRDM}
                onSyncAllRDM={onSyncAllHasilCBTRDM}
              />
            </div>
          </div>
        )}

        {/* VIEW 3C: MODUL GURU — PERANGKAT AJAR PANCA CINTA & SUPERVISI AKADEMIK */}
        {screen === 'perangkat-ajar' && (
          <div>
            <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:sticky sm:top-0 z-30 no-print">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('launcher')}
                  aria-label="Kembali ke App Launcher"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Perangkat Ajar Kurikulum Panca Cinta &amp; Supervisi Akademik
                  </h1>
                  <p className="text-xs text-slate-500">
                    MTsS Nurrosyidiyah Kota Bogor · KMA 450/2024, Kepdirjen Pendis 3211/2022 &amp; SK Dirjen Pendis 6335/2021
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setScreen('analitik');
                  setAnalitikTab('akademik');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#046c4e] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                <span>Lihat Analitik RDM</span>
              </button>
            </header>

            <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
              <PerangkatAjarModule
                activeRole={activeUser.peran}
                activeUserNama={activeUser.nama}
                profil={profil}
                moduls={modulAjarList}
                atpList={atpList}
                protaList={protaList}
                promesList={promesList}
                supervisiList={supervisiList}
                onAddModul={onAddModulAjar}
                onDeleteModul={onDeleteModulAjar}
                onAddATP={onAddATP}
                onDeleteATP={onDeleteATP}
                onAddProta={onAddProta}
                onDeleteProta={onDeleteProta}
                onAddPromes={onAddPromes}
                onSaveSupervisi={onSaveSupervisi}
              />
            </div>
          </div>
        )}

        {/* VIEW 3D: TEMPLET REKAPAN RESMI GURU & TATA USAHA */}
        {screen === 'rekapan' && (
          <div>
            <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:sticky sm:top-0 z-30 no-print">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('launcher')}
                  aria-label="Kembali ke App Launcher"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Templet Rekapan Resmi Guru &amp; Tata Usaha
                  </h1>
                  <p className="text-xs text-slate-500">
                    MTsS Nurrosyidiyah Kota Bogor · Format Rekap Otomatis, Blanko Cetak Berkop &amp; Ekspor Excel (.xlsx)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setScreen('analitik');
                  setAnalitikTab('overview');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#046c4e] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                <span>Buka Dasbor Analitik</span>
              </button>
            </header>

            <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
              <RekapanTemplateWorkspace
                activeRole={activeUser.peran}
                activeUserNama={activeUser.nama}
                profil={profil}
                dataGuru={dataGuru}
                riwayatGuru={riwayatGuru}
                siswa={siswa}
                ppdb={ppdb}
                jurnal={jurnal}
                surat={surat}
                mapel={mapel}
                hasilCBT={hasilCBT}
                moduls={modulAjarList}
                atpList={atpList}
                protaList={protaList}
                promesList={promesList}
                supervisiList={supervisiList}
                onMergeDataGuru={onMergeDataGuru}
                onUpsertDataGuru={onUpsertDataGuru}
                onDeactivateDataGuru={onDeactivateDataGuru}
                onDeleteDataGuruWithHistory={onDeleteDataGuruWithHistory}
                onRestoreGuruFromHistory={onRestoreGuruFromHistory}
                onUpdateRiwayatGuru={onUpdateRiwayatGuru}
                onDeleteRiwayatGuru={onDeleteRiwayatGuru}
                onClearRiwayatGuru={onClearRiwayatGuru}
                onAuditAction={onAuditRekapan}
              />
            </div>
          </div>
        )}

        {/* VIEW 3E: MODUL TATA USAHA — UPLOAD & KELENGKAPAN DATA GURU & TU */}
        {screen === 'kelengkapan-gtk' && (
          <div>
            <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:sticky sm:top-0 z-30 no-print">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCategory('tu');
                    setScreen('launcher');
                  }}
                  aria-label="Kembali ke Direktori Tata Usaha"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Upload &amp; Kelengkapan Data Guru &amp; Tata Usaha (TU)
                  </h1>
                  <p className="text-xs text-slate-500">
                    Direktori Tata Usaha · Impor Excel (.xlsx/.csv), Berkas Dokumen &amp; Riwayat Guru Tidak Aktif Mengajar
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setScreen('rekapan')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#046c4e] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                <span>Buka Templet Rekapan</span>
              </button>
            </header>

            <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
              <KelengkapanGtkModule
                activeRole={activeUser.peran}
                activeUserNama={activeUser.nama}
                profil={profil}
                dataGuru={dataGuru}
                riwayatGuru={riwayatGuru}
                onMergeDataGuru={onMergeDataGuru}
                onUpsertDataGuru={onUpsertDataGuru}
                onAddDokumenGtk={onAddDokumenGtk}
                onDeleteDokumenGtk={onDeleteDokumenGtk}
                onDeactivateDataGuru={onDeactivateDataGuru}
                onDeleteDataGuruWithHistory={onDeleteDataGuruWithHistory}
                onRestoreGuruFromHistory={onRestoreGuruFromHistory}
                onUpdateRiwayatGuru={onUpdateRiwayatGuru}
                onDeleteRiwayatGuru={onDeleteRiwayatGuru}
                onClearRiwayatGuru={onClearRiwayatGuru}
                onAuditAction={onAuditRekapan}
              />
            </div>
          </div>
        )}

        {/* VIEW 3F: MODUL PUBLIKASI KABAR, PENGUMUMAN, SURAT EDARAN, PRESTASI & AGENDA */}
        {screen === 'kabar-portal' && (
          <div>
            <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:sticky sm:top-0 z-30 no-print">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('launcher')}
                  aria-label="Kembali ke App Launcher"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Kabar, Pengumuman, Surat Edaran, Prestasi &amp; Agenda
                  </h1>
                  <p className="text-xs text-slate-500">
                    Kolom penulisan informasi resmi &amp; upload dokumentasi foto — sinkron langsung ke Portal Publik
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#046c4e] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                <Globe className="w-4 h-4" aria-hidden="true" />
                <span>Lihat di Halaman Publik</span>
              </button>
            </header>

            <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
              <PortalKabarModule
                items={pengumumanItems}
                activeUserNama={activeUser.nama}
                onSaveItem={onSavePengumumanPortal}
                onDeleteItem={onDeletePengumumanPortal}
              />
            </div>
          </div>
        )}

        {/* VIEW 3G: KEAMANAN AKUN & GANTI KATA SANDI GTK / TU */}
        {screen === 'keamanan-akun' && (
          <div>
            <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:sticky sm:top-0 z-30 no-print">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('launcher')}
                  aria-label="Kembali ke App Launcher"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Keamanan Akun &amp; Ganti Kata Sandi
                  </h1>
                  <p className="text-xs text-slate-500">
                    Portal GTK &amp; Tata Usaha · Enkripsi PBKDF2-SHA256 &amp; Validasi Kekuatan Sandi
                  </p>
                </div>
              </div>
            </header>

            <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
              <AccountSecurityPanel
                activeUser={activeUser}
                onChangeOwnPassword={onChangeOwnPassword}
              />
            </div>
          </div>
        )}

        {/* VIEW 4: PANEL ADMIN OPERATOR + INTEGRASI SUMBER DATA & KEAMANAN */}
        {screen === 'operator-panel' && (
          <div>
            <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('launcher')}
                  aria-label="Kembali ke App Launcher"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Panel Admin Operator &amp; Integrasi Sumber Data
                  </h1>
                  <p className="text-xs text-slate-500">
                    Manajemen Akun GTK/TU, Profil Pimpinan, Konektor EMIS/RDM, Impor CSV/JSON &amp; Audit Keamanan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScreen('kabar-portal')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#046c4e] hover:bg-[#057a55] text-white rounded-xl transition cursor-pointer shadow-xs"
              >
                <Megaphone className="w-4 h-4" aria-hidden="true" />
                <span>Tulis Kabar &amp; Surat Edaran</span>
              </button>
            </header>

            <div className="p-6 max-w-7xl w-full mx-auto space-y-6">
              {opNotice && (
                <div
                  role="status"
                  className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-semibold"
                >
                  {opNotice}
                </div>
              )}

              {/* Pengaturan Pimpinan Madrasah (Asli) */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
                <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                  <span>Pengaturan Pimpinan Madrasah (Sinkron ke Portal Publik, E-Surat &amp; SK PPDB)</span>
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onSaveProfil({
                      ...profil,
                      namaKamad: kamadNama.trim(),
                      nipKamad: kamadNip.trim(),
                      fotoKamadUrl: resolveKamadPhotoUrl(kamadFotoUrl, DEFAULT_KAMAD_FOTO_URL),
                    });
                    setOpNotice(
                      'Data & Foto Kepala Madrasah berhasil diperbarui dan diterapkan pada Portal Publik, E-Surat TU & SK PPDB.'
                    );
                  }}
                  className="space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div>
                      <label htmlFor="op-kamad-nama" className="block font-bold text-slate-700 mb-1">
                        Nama Kepala Madrasah
                      </label>
                      <input
                        id="op-kamad-nama"
                        required
                        value={kamadNama}
                        onChange={(e) => setKamadNama(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label htmlFor="op-kamad-nip" className="block font-bold text-slate-700 mb-1">
                        NIP / NUPTK Kepala Madrasah
                      </label>
                      <input
                        id="op-kamad-nip"
                        required
                        value={kamadNip}
                        onChange={(e) => setKamadNip(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl font-mono-tabular"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-[#046c4e] hover:bg-[#057a55] text-white font-bold py-2.5 px-4 rounded-xl transition cursor-pointer"
                    >
                      Simpan &amp; Terapkan ke Sistem
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="w-16 aspect-[3/4] rounded-xl overflow-hidden bg-gradient-to-br from-[#046c4e] to-emerald-900 border border-slate-200 flex items-center justify-center shrink-0">
                      {!kamadFotoPreviewFailed ? (
                        <img
                          src={resolveKamadPhotoUrl(kamadFotoUrl, DEFAULT_KAMAD_FOTO_URL)}
                          alt={`Pratinjau foto ${kamadNama || 'Kepala Madrasah'}`}
                          referrerPolicy="no-referrer"
                          onError={() => setKamadFotoPreviewFailed(true)}
                          className="w-full h-full object-cover object-top block"
                        />
                      ) : (
                        <span className="text-sm font-extrabold text-white">
                          {extractNameInitials(kamadNama)}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          htmlFor="op-kamad-foto-file"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer transition"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#046c4e]" aria-hidden="true" />
                          <span>Unggah Foto Kepala Madrasah</span>
                        </label>
                        <input
                          id="op-kamad-foto-file"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleKamadFotoFileChange}
                          className="sr-only"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setKamadFotoUrl(DEFAULT_KAMAD_FOTO_URL);
                            setKamadFotoPreviewFailed(false);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold cursor-pointer transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Foto Bawaan</span>
                        </button>
                      </div>
                      <div>
                        <label htmlFor="op-kamad-foto-url" className="block font-semibold text-slate-600 mb-1">
                          Atau tautan/path foto resmi (JPG/PNG)
                        </label>
                        <input
                          id="op-kamad-foto-url"
                          type="text"
                          value={kamadFotoUrl.startsWith('data:image/') ? '' : kamadFotoUrl}
                          placeholder={
                            kamadFotoUrl.startsWith('data:image/')
                              ? 'Foto unggahan lokal aktif (klik Simpan untuk menerapkan)'
                              : '/assets/aistudio/foto-kamad.jpg atau https://...'
                          }
                          onChange={(e) => {
                            setKamadFotoUrl(e.target.value);
                            setKamadFotoPreviewFailed(false);
                          }}
                          className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-700"
                        />
                      </div>
                    </div>
                  </div>
                </form>
              </div>

              {/* Manajemen Akun GTK & TU (Aman + Reset Sandi) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs h-fit">
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
                    <span>Daftarkan Akun GTK / TU Baru</span>
                  </h3>
                  {akunError && (
                    <div
                      role="alert"
                      className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
                    >
                      {akunError}
                    </div>
                  )}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setAkunError('');
                      const res = await onAddAccount({
                        nama: akunNama.trim(),
                        peran: akunPeran,
                        user: akunUser.trim(),
                        plainPassword: akunPass,
                        confirmPassword: akunPassConfirm,
                        mustChangePassword: akunMustChange,
                      });
                      if (!res.ok) {
                        setAkunError(res.error);
                        return;
                      }
                      setAkunNama('');
                      setAkunUser('');
                      setAkunPass('');
                      setAkunPassConfirm('');
                      setAkunMustChange(true);
                      setOpNotice('Akun GTK/TU baru berhasil didaftarkan dengan kata sandi terenkripsi.');
                    }}
                    className="space-y-3.5 text-xs"
                  >
                    <div>
                      <label htmlFor="op-akun-nama" className="block font-bold text-slate-700 mb-1">
                        Nama Lengkap &amp; Gelar
                      </label>
                      <input
                        id="op-akun-nama"
                        required
                        value={akunNama}
                        onChange={(e) => setAkunNama(e.target.value)}
                        placeholder="Siti Aminah, S.Pd"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="op-akun-peran" className="block font-bold text-slate-700 mb-1">
                          Peran Hak Akses
                        </label>
                        <select
                          id="op-akun-peran"
                          value={akunPeran}
                          onChange={(e) => setAkunPeran(e.target.value as PeranPengguna)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                        >
                          <option value="Guru">Guru / Pendidik</option>
                          <option value="Tata Usaha">Staf Tata Usaha (TU)</option>
                          <option value="Operator">Admin Operator</option>
                          <option value="Kepala Madrasah">Kepala Madrasah</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="op-akun-user" className="block font-bold text-slate-700 mb-1">
                          Username / NUPTK
                        </label>
                        <input
                          id="op-akun-user"
                          required
                          value={akunUser}
                          onChange={(e) => setAkunUser(e.target.value)}
                          placeholder="siti.aminah"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-tabular"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="op-akun-pass" className="block font-bold text-slate-700 mb-1">
                          Kata Sandi Awal Kuat
                        </label>
                        <div className="relative">
                          <input
                            id="op-akun-pass"
                            type={showAkunPass ? 'text' : 'password'}
                            required
                            value={akunPass}
                            onChange={(e) => setAkunPass(e.target.value)}
                            placeholder="Min. 8 kar (A-z, 0-9)"
                            className="w-full pl-3 pr-9 py-2 border border-slate-300 rounded-xl font-mono-tabular"
                          />
                          <button
                            type="button"
                            onClick={() => setShowAkunPass((v) => !v)}
                            aria-label={showAkunPass ? 'Sembunyikan sandi akun baru' : 'Tampilkan sandi akun baru'}
                            className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showAkunPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label htmlFor="op-akun-pass-confirm" className="block font-bold text-slate-700 mb-1">
                          Ulangi Kata Sandi
                        </label>
                        <input
                          id="op-akun-pass-confirm"
                          type={showAkunPass ? 'text' : 'password'}
                          required
                          value={akunPassConfirm}
                          onChange={(e) => setAkunPassConfirm(e.target.value)}
                          placeholder="Ketik ulang sandi"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-tabular"
                        />
                      </div>
                    </div>
                    {akunPass && (
                      <p className={`text-[11px] font-semibold ${akunStrength.isAcceptable ? 'text-[#046c4e]' : 'text-amber-700'}`}>
                        Kekuatan: {akunStrength.label}
                        {!akunStrength.isAcceptable && akunStrength.errors[0] ? ` · ${akunStrength.errors[0]}` : ''}
                      </p>
                    )}
                    <label className="flex items-center gap-2 text-slate-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={akunMustChange}
                        onChange={(e) => setAkunMustChange(e.target.checked)}
                        className="rounded border-slate-300 text-[#046c4e] focus:ring-[#046c4e]"
                      />
                      <span>Wajibkan pengguna mengganti sandi saat login</span>
                    </label>
                    <button
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition cursor-pointer"
                    >
                      + Tambahkan ke Daftar Pengguna
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                        Daftar Pengguna Terdaftar
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Reset kata sandi akun GTK/TU secara aman atau periksa status enkripsi akun.
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-indigo-700">
                      {accounts.length} Akun
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-y border-slate-200 text-slate-700 uppercase">
                          <th className="py-2.5 px-3 font-bold">Nama GTK / Staf</th>
                          <th className="py-2.5 px-3 font-bold">Peran</th>
                          <th className="py-2.5 px-3 font-bold">Username</th>
                          <th className="py-2.5 px-3 font-bold">Status Sandi</th>
                          <th className="py-2.5 px-3 font-bold text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {accounts.map((a) => {
                          const needReset = Boolean(a.isDefaultPassword || a.mustChangePassword);
                          const isCurrentUser = a.id === activeUser.id;
                          return (
                            <tr key={a.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-bold text-slate-800">
                                {a.nama}
                                {isCurrentUser && (
                                  <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-[#046c4e]">
                                    Anda
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600">{a.peran}</td>
                              <td className="py-2.5 px-3 font-mono-tabular text-slate-600">{a.user}</td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    needReset
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-[#046c4e]'
                                  }`}
                                >
                                  {a.mustChangePassword
                                    ? 'Wajib Ganti'
                                    : a.isDefaultPassword
                                      ? 'Sandi Awal'
                                      : 'Aman (Terenkripsi)'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setResetTargetAccount(a);
                                      setResetPass('');
                                      setResetPassConfirm('');
                                      setResetMustChange(true);
                                      setShowResetPass(false);
                                      setResetError('');
                                    }}
                                    aria-label={`Reset sandi ${a.nama}`}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold cursor-pointer transition"
                                  >
                                    <KeyRound className="w-3 h-3" aria-hidden="true" />
                                    <span>Reset</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isCurrentUser}
                                    onClick={() => onDeleteAccount(a.id)}
                                    aria-label={`Hapus akun ${a.nama}`}
                                    title={isCurrentUser ? 'Tidak dapat menghapus akun yang sedang aktif' : `Hapus akun ${a.nama}`}
                                    className="text-red-500 hover:text-red-700 disabled:opacity-30 disabled:cursor-not-allowed p-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Sinkronisasi Cloud & Otorisasi Akun Google Staf */}
              {(onConnectGoogle || onSaveStaffUser) && (
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <Database className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
                        <span>Sinkronisasi Cloud &amp; Akun Google Pengelola</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Hubungkan akun Google resmi madrasah agar pengumuman, surat edaran, foto, PPDB, dan arsip tersimpan permanen lintas perangkat.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!firebaseUser && onConnectGoogle && (
                        <button
                          type="button"
                          disabled={cloudConnecting}
                          onClick={async () => {
                            setCloudConnecting(true);
                            try {
                              const res = await onConnectGoogle();
                              setOpNotice(
                                res.ok
                                  ? 'Akun Google berhasil dihubungkan dengan database cloud.'
                                  : res.error
                              );
                            } finally {
                              setCloudConnecting(false);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#046c4e] hover:bg-[#057a55] disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition"
                        >
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          <span>{cloudConnecting ? 'Menghubungkan...' : 'Hubungkan Akun Google'}</span>
                        </button>
                      )}
                      {firebaseUser && cloudIsAdmin && !cloudSeeded && onSeedCloudNow && (
                        <button
                          type="button"
                          disabled={seedingCloud}
                          onClick={async () => {
                            setSeedingCloud(true);
                            try {
                              const res = await onSeedCloudNow();
                              setOpNotice(res.message);
                            } finally {
                              setSeedingCloud(false);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition"
                        >
                          <Upload className="w-4 h-4" aria-hidden="true" />
                          <span>{seedingCloud ? 'Mengunggah...' : 'Unggah Data Awal ke Cloud'}</span>
                        </button>
                      )}
                      {firebaseUser && onDisconnectGoogle && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onDisconnectGoogle();
                            setOpNotice('Sesi Google Cloud telah diputuskan.');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition"
                        >
                          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Putuskan Google ({firebaseUser.email})</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {firebaseUser && !cloudAuthorized && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                      <p className="font-bold">
                        Akun Google {firebaseUser.email} belum terdaftar sebagai pengelola cloud.
                      </p>
                      <p>
                        Minta Admin Madrasah menambahkan UID Google Anda (<code className="font-mono-tabular bg-white px-1.5 py-0.5 rounded border border-amber-200">{firebaseUser.uid}</code>) di bawah ini.
                      </p>
                    </div>
                  )}

                  {cloudIsAdmin && onSaveStaffUser && (
                    <div className="pt-4 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-5">
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!staffUidInput.trim() || !staffEmailInput.trim() || !staffNamaInput.trim()) return;
                          await onSaveStaffUser({
                            uid: staffUidInput.trim(),
                            email: staffEmailInput.trim(),
                            nama: staffNamaInput.trim(),
                            peran: staffPeranInput,
                            active: true,
                          });
                          setStaffUidInput('');
                          setStaffEmailInput('');
                          setStaffNamaInput('');
                          setOpNotice('Akses Google Staf GTK/TU berhasil disimpan ke cloud.');
                        }}
                        className="lg:col-span-5 space-y-2.5 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200"
                      >
                        <p className="font-extrabold text-slate-800">Tambah Akses Google Staf GTK / TU</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label htmlFor="staff-google-uid" className="block font-bold text-slate-700 mb-1">
                              UID Google Staf
                            </label>
                            <input
                              id="staff-google-uid"
                              required
                              value={staffUidInput}
                              onChange={(e) => setStaffUidInput(e.target.value)}
                              placeholder="UID dari akun Google staf"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono-tabular"
                            />
                          </div>
                          <div>
                            <label htmlFor="staff-google-email" className="block font-bold text-slate-700 mb-1">
                              Email Google
                            </label>
                            <input
                              id="staff-google-email"
                              type="email"
                              required
                              value={staffEmailInput}
                              onChange={(e) => setStaffEmailInput(e.target.value)}
                              placeholder="guru@gmail.com"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label htmlFor="staff-google-nama" className="block font-bold text-slate-700 mb-1">
                              Nama Staf
                            </label>
                            <input
                              id="staff-google-nama"
                              required
                              value={staffNamaInput}
                              onChange={(e) => setStaffNamaInput(e.target.value)}
                              placeholder="Nama lengkap staf"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label htmlFor="staff-google-peran" className="block font-bold text-slate-700 mb-1">
                              Peran
                            </label>
                            <select
                              id="staff-google-peran"
                              value={staffPeranInput}
                              onChange={(e) => setStaffPeranInput(e.target.value as PeranPengguna)}
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                            >
                              <option value="Guru">Guru</option>
                              <option value="Tata Usaha">Tata Usaha</option>
                              <option value="Kepala Madrasah">Kepala Madrasah</option>
                              <option value="Operator">Operator</option>
                            </select>
                          </div>
                        </div>
                        <button
                          type="submit"
                          className="w-full bg-[#046c4e] hover:bg-[#057a55] text-white font-bold py-2 rounded-lg cursor-pointer transition"
                        >
                          Simpan Izin Akses Cloud Staf
                        </button>
                      </form>

                      <div className="lg:col-span-7 overflow-x-auto">
                        <p className="text-xs font-extrabold text-slate-800 mb-2">
                          Daftar Akun Google Staf Terotorisasi ({staffUsers.length})
                        </p>
                        {staffUsers.length === 0 ? (
                          <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-xs text-slate-500">
                            Belum ada akun Google staf tambahan. Saat ini akses cloud utama dikelola oleh Admin Madrasah.
                          </div>
                        ) : (
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 border-y border-slate-200 text-slate-700">
                                <th className="py-2 px-3 font-bold">Nama</th>
                                <th className="py-2 px-3 font-bold">Email</th>
                                <th className="py-2 px-3 font-bold">Peran</th>
                                <th className="py-2 px-3 font-bold text-right">Hapus</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {staffUsers.map((st) => (
                                <tr key={st.uid}>
                                  <td className="py-2 px-3 font-bold text-slate-800">{st.nama}</td>
                                  <td className="py-2 px-3 text-slate-600">{st.email}</td>
                                  <td className="py-2 px-3 text-slate-600">{st.peran}</td>
                                  <td className="py-2 px-3 text-right">
                                    {onDeleteStaffUser && (
                                      <button
                                        type="button"
                                        onClick={() => onDeleteStaffUser(st.uid)}
                                        aria-label={`Cabut akses cloud ${st.nama}`}
                                        className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Pusat Integrasi Sumber Data, Impor CSV/JSON, Sensor PII & Audit */}
              <DataIntegrationHub
                role={activeUser.peran}
                onChangeRole={onSwitchRole}
                maskPII={maskPII}
                onToggleMaskPII={onToggleMaskPII}
                sources={sources}
                auditLogs={auditLogs}
                auditIssues={analytics.masalahDataAudit}
                skorKesiapanEMIS={analytics.skorKesiapanEMIS}
                onSyncSource={onSyncSource}
                onSyncAllSources={onSyncAllSources}
                onDownloadBackupJson={onDownloadBackupJson}
                onImportBackupJson={onImportBackupJson}
                onImportCsvSiswa={onImportCsvSiswa}
                onNavigateToFix={handleNavigateFromAnalytics}
              />
            </div>
          </div>
        )}
      </main>

      {/* Modal Reset Kata Sandi Akun GTK / TU oleh Operator */}
      {resetTargetAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResetTargetAccount(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setResetTargetAccount(null)}
              aria-label="Tutup jendela reset kata sandi"
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 id="reset-modal-title" className="text-base font-extrabold text-slate-900">
                  Reset Kata Sandi Akun
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  {resetTargetAccount.nama} ({resetTargetAccount.user})
                </p>
              </div>
            </div>

            {resetError && (
              <div
                role="alert"
                className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
              >
                {resetError}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setResetError('');
                setResetSubmitting(true);
                try {
                  const res = await onResetAccountPassword({
                    targetAccountId: resetTargetAccount.id,
                    newPassword: resetPass,
                    confirmPassword: resetPassConfirm,
                    mustChangeOnNextLogin: resetMustChange,
                  });
                  if (!res.ok) {
                    setResetError(res.error);
                    return;
                  }
                  setOpNotice(
                    `Kata sandi akun ${resetTargetAccount.nama} berhasil direset dan dienkripsi.`
                  );
                  setResetTargetAccount(null);
                } finally {
                  setResetSubmitting(false);
                }
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label htmlFor="reset-new-pass" className="block font-bold text-slate-700 mb-1">
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    id="reset-new-pass"
                    type={showResetPass ? 'text' : 'password'}
                    required
                    value={resetPass}
                    onChange={(e) => setResetPass(e.target.value)}
                    placeholder="Min. 8 karakter (A-z, 0-9, simbol)"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl font-mono-tabular"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPass((v) => !v)}
                    aria-label={showResetPass ? 'Sembunyikan sandi reset' : 'Tampilkan sandi reset'}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showResetPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {resetPass && (
                  <p className={`mt-1 text-[11px] font-semibold ${resetStrength.isAcceptable ? 'text-[#046c4e]' : 'text-amber-700'}`}>
                    Kekuatan: {resetStrength.label}
                    {!resetStrength.isAcceptable && resetStrength.errors[0] ? ` · ${resetStrength.errors[0]}` : ''}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reset-confirm-pass" className="block font-bold text-slate-700 mb-1">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  id="reset-confirm-pass"
                  type={showResetPass ? 'text' : 'password'}
                  required
                  value={resetPassConfirm}
                  onChange={(e) => setResetPassConfirm(e.target.value)}
                  placeholder="Ketik ulang kata sandi baru"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl font-mono-tabular"
                />
                {resetPassConfirm.length > 0 && (
                  <p
                    className={`mt-1 text-[11px] font-semibold ${
                      resetPass === resetPassConfirm ? 'text-[#046c4e]' : 'text-red-600'
                    }`}
                  >
                    {resetPass === resetPassConfirm
                      ? 'Konfirmasi kata sandi reset sudah cocok.'
                      : 'Konfirmasi kata sandi reset belum sama.'}
                  </p>
                )}
              </div>

              <label className="flex items-center gap-2 text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={resetMustChange}
                  onChange={(e) => setResetMustChange(e.target.checked)}
                  className="rounded border-slate-300 text-[#046c4e] focus:ring-[#046c4e]"
                />
                <span>Wajibkan pengguna mengganti sandi setelah masuk</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTargetAccount(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resetSubmitting}
                  className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl cursor-pointer"
                >
                  {resetSubmitting ? 'Menyimpan...' : 'Simpan Sandi Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Subdomain Lainnya (Asli) */}
      {previewApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewApp(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setPreviewApp(null)}
              aria-label="Tutup detail aplikasi"
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3.5 mb-4">
              <div
                className={`w-12 h-12 rounded-xl ${previewApp.warnaBg} ${previewApp.warnaTeks} flex items-center justify-center`}
              >
                {previewApp.ikon}
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {previewApp.labelKategori}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">{previewApp.nama}</h3>
              </div>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">{previewApp.deskripsi}</p>
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 mb-5 text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Alamat Subdomain / Tautan:</span>
                <span className="font-mono-tabular font-semibold text-[#046c4e]">{previewApp.url}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Status Modul:</span>
                <span className="font-semibold text-amber-700">Siap Dihubungkan</span>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPreviewApp(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Tutup
              </button>
              {previewApp.eksternal && (
                <a
                  href={previewApp.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#046c4e] hover:bg-[#057a55] text-white text-xs font-bold px-4 py-2.5 rounded-xl"
                >
                  <span>Buka Portal Resmi</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
