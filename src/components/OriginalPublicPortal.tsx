import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Edit3,
  ExternalLink,
  FilePlus2,
  FileText,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  HeartHandshake,
  Laptop,
  LayoutGrid,
  LockKeyhole,
  Mail,
  Maximize2,
  Megaphone,
  Menu,
  MessageCircle,
  MoonStar,
  Music,
  Phone,
  Quote,
  Settings2,
  ShieldCheck,
  Sprout,
  Target,
  UserPlus,
  X,
} from 'lucide-react';
import {
  DAFTAR_ROMBEL,
  DEFAULT_KAMAD_FOTO_URL,
  JADWAL_MINGGUAN,
  PROFIL_MADRASAH_PUBLIK,
  SEED_GALERI,
  SEED_PENGUMUMAN_PORTAL,
  SEED_PROFIL_PIMPINAN,
} from '../data/seedData';
import {
  HasilAnalitikDasbor,
  ItemGaleri,
  ItemPengumumanPortal,
  JalurPPDB,
  JenisKelamin,
  KategoriPengumumanPortal,
  PendaftarPPDB,
  PeranPengguna,
  ProfilPimpinan,
} from '../types/madrasah';
import {
  formatTanggalHariPanjang,
  formatTanggalModern,
} from '../utils/dateFormat';
import {
  filterPengumumanItems,
  getPengumumanPhotos,
} from '../utils/portalKabar';
import {
  SCHOOL_IDENTITY,
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsAppUrl,
  extractNameInitials,
  resolveKamadPhotoUrl,
} from '../utils/schoolLocation';
import { PpdbPublicStatus, RingkasanPublik } from '../utils/cloudSync';
import { SchoolLocationMap } from './SchoolLocationMap';

interface OriginalPublicPortalProps {
  analytics: HasilAnalitikDasbor;
  publicSummary?: RingkasanPublik | null;
  ppdb: PendaftarPPDB[];
  profil?: ProfilPimpinan;
  pengumumanItems?: ItemPengumumanPortal[];
  onOpenLogin: (preferredRole?: PeranPengguna) => void;
  onOpenWriteKabar?: () => void;
  onLookupPublicPPDB?: (noReg: string) => Promise<PpdbPublicStatus | null>;
  onSubmitPublicPPDB: (
    p: Omit<PendaftarPPDB, 'id' | 'noReg' | 'tanggal' | 'status' | 'noSK' | 'migrated'>
  ) => PendaftarPPDB;
}

const PILAR_PANCA_CINTA = [
  {
    no: 1,
    judul: 'Cinta Allah & Rasul-Nya',
    desc: 'Memperkuat keimanan, ketakwaan, pembiasaan ibadah harian, dan akhlak nabawi.',
    badgeBg: 'bg-emerald-100 text-[#046c4e]',
  },
  {
    no: 2,
    judul: 'Cinta Ilmu Pengetahuan',
    desc: 'Menumbuhkan semangat literasi, rasa ingin tahu, berpikir kritis, dan penguasaan teknologi.',
    badgeBg: 'bg-amber-100 text-amber-700',
  },
  {
    no: 3,
    judul: 'Cinta Lingkungan',
    desc: 'Membudayakan kepedulian menjaga kelestarian alam dan kebersihan lingkungan madrasah.',
    badgeBg: 'bg-teal-100 text-teal-700',
  },
  {
    no: 4,
    judul: 'Cinta Diri & Sesama',
    desc: 'Membangun empati sosial, toleransi, anti-perundungan, dan sikap saling menghormati.',
    badgeBg: 'bg-blue-100 text-blue-700',
  },
  {
    no: 5,
    judul: 'Cinta Tanah Air',
    desc: 'Menanamkan semangat kebangsaan, moderasi beragama, dan kontribusi nyata bagi negeri.',
    badgeBg: 'bg-rose-100 text-rose-700',
  },
];

function renderGaleriIcon(ikon: ItemGaleri['ikon'], sizeClass = 'w-6 h-6') {
  switch (ikon) {
    case 'book-open':
      return <BookOpen className={`${sizeClass} text-amber-300`} aria-hidden="true" />;
    case 'flask-conical':
      return <FlaskConical className={`${sizeClass} text-amber-300`} aria-hidden="true" />;
    case 'sprout':
      return <Sprout className={`${sizeClass} text-amber-300`} aria-hidden="true" />;
    case 'compass':
      return <Compass className={`${sizeClass} text-amber-300`} aria-hidden="true" />;
    case 'laptop':
      return <Laptop className={`${sizeClass} text-amber-300`} aria-hidden="true" />;
    case 'music':
      return <Music className={`${sizeClass} text-amber-300`} aria-hidden="true" />;
  }
}

export const OriginalPublicPortal: React.FC<OriginalPublicPortalProps> = ({
  analytics,
  publicSummary,
  ppdb,
  profil = SEED_PROFIL_PIMPINAN,
  pengumumanItems = SEED_PENGUMUMAN_PORTAL,
  onOpenLogin,
  onOpenWriteKabar,
  onLookupPublicPPDB,
  onSubmitPublicPPDB,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [publicPpdbMode, setPublicPpdbMode] = useState(false);
  const [ppdbSubTab, setPpdbSubTab] = useState<'daftar' | 'cek'>('daftar');

  // Jadwal state
  const [hariJadwal, setHariJadwal] = useState<string>('Senin');
  const [kelasJadwal, setKelasJadwal] = useState<string>('VII-A');

  // Pengumuman, Surat Edaran & Prestasi state
  const [kategoriPengumuman, setKategoriPengumuman] = useState<'Semua' | KategoriPengumumanPortal>('Semua');
  const [expandedPengumumanId, setExpandedPengumumanId] = useState<string | null>(
    pengumumanItems[0]?.id ?? null
  );
  const [pengumumanLightbox, setPengumumanLightbox] = useState<ItemPengumumanPortal | null>(null);
  const [failedPengumumanPhotos, setFailedPengumumanPhotos] = useState<Record<string, boolean>>({});

  // Galeri & Hero image state
  const [kategoriGaleri, setKategoriGaleri] = useState<string>('semua');
  const [lightboxItem, setLightboxItem] = useState<ItemGaleri | null>(null);
  const [failedGaleriIds, setFailedGaleriIds] = useState<Record<number, boolean>>({});
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [kamadImgFailed, setKamadImgFailed] = useState(false);

  const kamadPhotoSrc = resolveKamadPhotoUrl(profil.fotoKamadUrl, DEFAULT_KAMAD_FOTO_URL);
  const kamadInitials = extractNameInitials(profil.namaKamad);

  useEffect(() => {
    setKamadImgFailed(false);
  }, [kamadPhotoSrc]);

  const telUrl = buildTelUrl();
  const whatsappUrl = buildWhatsAppUrl();
  const mailtoUrl = buildMailtoUrl();

  // Public PPDB form state
  const [pJalur, setPJalur] = useState<JalurPPDB>('Reguler');
  const [pNama, setPNama] = useState('');
  const [pNisn, setPNisn] = useState('');
  const [pNik, setPNik] = useState('');
  const [pJk, setPJk] = useState<JenisKelamin>('L');
  const [pTtl, setPTtl] = useState('');
  const [pAsal, setPAsal] = useState('');
  const [pAyah, setPAyah] = useState('');
  const [pIbu, setPIbu] = useState('');
  const [pHp, setPHp] = useState('');
  const [pAlamat, setPAlamat] = useState('');
  const [pBerkas, setPBerkas] = useState<string[]>(['Fotokopi KK', 'Fotokopi Akta Lahir']);
  const [createdApplicant, setCreatedApplicant] = useState<PendaftarPPDB | null>(null);

  // Cek status PPDB
  const [cekInput, setCekInput] = useState('');
  const [cekLoading, setCekLoading] = useState(false);
  const [cekResult, setCekResult] = useState<
    | PendaftarPPDB
    | PpdbPublicStatus
    | null
    | 'not_found'
  >(null);

  const dateInfo = useMemo(() => {
    const now = new Date();
    const masehi = formatTanggalHariPanjang(now);
    let hijriah = 'Jumadil Akhir 1448 H';
    try {
      hijriah = new Intl.DateTimeFormat('id-ID-u-ca-islamic', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(now);
    } catch {
      // fallback already set
    }
    return { masehi, hijriah };
  }, []);

  const filteredGaleri = useMemo(() => {
    if (kategoriGaleri === 'semua') return SEED_GALERI;
    return SEED_GALERI.filter((g) => g.kategori === kategoriGaleri);
  }, [kategoriGaleri]);

  const filteredPengumuman = useMemo(
    () => filterPengumumanItems(pengumumanItems, kategoriPengumuman),
    [pengumumanItems, kategoriPengumuman]
  );

  const toggleBerkas = (label: string) => {
    setPBerkas((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handlePublicPpdbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = onSubmitPublicPPDB({
      jalur: pJalur,
      nama: pNama.trim(),
      nisn: pNisn.trim(),
      nik: pNik.trim(),
      jk: pJk,
      ttl: pTtl.trim() || 'Bogor, -',
      asal: pAsal.trim(),
      ayah: pAyah.trim() || '-',
      ibu: pIbu.trim() || '-',
      hp: pHp.trim(),
      alamat: pAlamat.trim() || 'Kota Bogor',
      berkas: pBerkas,
      targetKelas: 'VII-A',
    });
    setCreatedApplicant(created);
    setPNama('');
    setPNisn('');
    setPNik('');
    setPTtl('');
    setPAsal('');
    setPAyah('');
    setPIbu('');
    setPHp('');
    setPAlamat('');
  };

  const handleCekStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    const key = cekInput.trim();
    if (!key) return;

    if (onLookupPublicPPDB) {
      setCekLoading(true);
      try {
        const cloudMatch = await onLookupPublicPPDB(key);
        if (cloudMatch) {
          setCekResult(cloudMatch);
          return;
        }
      } catch {
        // Fallback to local session list if offline
      } finally {
        setCekLoading(false);
      }
    }

    const lower = key.toLowerCase();
    const found = ppdb.find(
      (p) => p.noReg.toLowerCase() === lower || p.nisn.toLowerCase() === lower
    );
    setCekResult(found ?? 'not_found');
  };

  if (publicPpdbMode) {
    return (
      <div className="min-h-screen bg-slate-100">
        <div className="bg-[#046c4e] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl p-1 flex items-center justify-center shadow-xs shrink-0">
              <img
                src="/assets/aistudio/logo-mts_98e52e25.png"
                alt="Logo MTsS Nurrosyidiyah"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-extrabold leading-tight">
                Layanan Publik PPDB Online — MTsS Nurrosyidiyah
              </p>
              <p className="text-[11px] text-emerald-200">
                Pendaftaran Calon Peserta Didik Baru &amp; Cek Status Seleksi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPublicPpdbMode(false);
              window.scrollTo(0, 0);
            }}
            className="inline-flex items-center gap-1.5 bg-white text-[#046c4e] hover:bg-emerald-50 text-xs font-bold px-3.5 py-2 rounded-xl transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </button>
        </div>

        <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
          <div className="bg-[#046c4e] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold">Loket PPDB Online MTsS Nurrosyidiyah</h2>
              <p className="text-xs text-emerald-100 mt-1">
                Data pendaftaran langsung tersinkronisasi ke Dasbor Analitik &amp; Meja Verifikasi Panitia TU
              </p>
            </div>
            <div className="font-mono-tabular text-xs bg-white/15 px-3.5 py-2 rounded-xl">
              Terdaftar: <strong>{publicSummary?.totalPPDB ?? analytics.totalPPDB}</strong> calon siswa · Diterima: <strong>{publicSummary?.ppdbDiterima ?? analytics.ppdbDiterima}</strong>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={ppdbSubTab === 'daftar'}
              onClick={() => setPpdbSubTab('daftar')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                ppdbSubTab === 'daftar'
                  ? 'bg-[#046c4e] text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Formulir Pendaftaran (Publik)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={ppdbSubTab === 'cek'}
              onClick={() => setPpdbSubTab('cek')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                ppdbSubTab === 'cek'
                  ? 'bg-[#046c4e] text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Cek Status Pendaftaran
            </button>
          </div>

          {ppdbSubTab === 'daftar' ? (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
              <h3 className="text-base font-extrabold text-[#046c4e]">
                Formulir Pendaftaran Peserta Didik Baru (PPDB) MTsS Nurrosyidiyah
              </h3>

              {createdApplicant && (
                <div
                  role="status"
                  className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1.5"
                >
                  <p className="font-extrabold text-[#046c4e]">
                    Pendaftaran Berhasil Disimpan!
                  </p>
                  <p>
                    Nomor Registrasi: <strong className="font-mono-tabular">{createdApplicant.noReg}</strong> · Nama: <strong>{createdApplicant.nama}</strong> · Jalur: {createdApplicant.jalur} · Tgl Daftar: <span className="font-mono-tabular">{formatTanggalModern(createdApplicant.tanggal)}</span>.
                  </p>
                  <p className="text-slate-600">
                    Silakan simpan nomor registrasi di atas untuk memantau status seleksi pada tab Cek Status Pendaftaran.
                  </p>
                </div>
              )}

              <form onSubmit={handlePublicPpdbSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label htmlFor="pub-jalur" className="block font-bold text-slate-700 mb-1">
                    Jalur Pendaftaran *
                  </label>
                  <select
                    id="pub-jalur"
                    value={pJalur}
                    onChange={(e) => setPJalur(e.target.value as JalurPPDB)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="Reguler">Reguler / Umum</option>
                    <option value="Prestasi">Prestasi Akademik / Non-Akademik</option>
                    <option value="Tahfidz">Tahfidz Al-Qur&apos;an</option>
                    <option value="Afirmasi">Afirmasi (KIP / PKH / Yatim)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pub-nama" className="block font-bold text-slate-700 mb-1">
                    Nama Lengkap Calon Siswa *
                  </label>
                  <input
                    id="pub-nama"
                    required
                    value={pNama}
                    onChange={(e) => setPNama(e.target.value)}
                    placeholder="Sesuai Akta Kelahiran"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="pub-nisn" className="block font-bold text-slate-700 mb-1">
                    NISN (10 Digit) *
                  </label>
                  <input
                    id="pub-nisn"
                    required
                    value={pNisn}
                    onChange={(e) => setPNisn(e.target.value)}
                    placeholder="014xxxxxxx"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="pub-nik" className="block font-bold text-slate-700 mb-1">
                    NIK Calon Siswa
                  </label>
                  <input
                    id="pub-nik"
                    value={pNik}
                    onChange={(e) => setPNik(e.target.value)}
                    placeholder="16 digit NIK"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="pub-jk" className="block font-bold text-slate-700 mb-1">
                    Jenis Kelamin *
                  </label>
                  <select
                    id="pub-jk"
                    value={pJk}
                    onChange={(e) => setPJk(e.target.value as JenisKelamin)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pub-ttl" className="block font-bold text-slate-700 mb-1">
                    Tempat, Tanggal Lahir *
                  </label>
                  <input
                    id="pub-ttl"
                    required
                    value={pTtl}
                    onChange={(e) => setPTtl(e.target.value)}
                    placeholder="Bogor, 10 Maret 2014"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="pub-asal" className="block font-bold text-slate-700 mb-1">
                    Asal Sekolah (SD / MI) *
                  </label>
                  <input
                    id="pub-asal"
                    required
                    value={pAsal}
                    onChange={(e) => setPAsal(e.target.value)}
                    placeholder="SDN Kebon Pedes 1 / MI..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="pub-ayah" className="block font-bold text-slate-700 mb-1">
                    Nama Ayah *
                  </label>
                  <input
                    id="pub-ayah"
                    required
                    value={pAyah}
                    onChange={(e) => setPAyah(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="pub-ibu" className="block font-bold text-slate-700 mb-1">
                    Nama Ibu *
                  </label>
                  <input
                    id="pub-ibu"
                    required
                    value={pIbu}
                    onChange={(e) => setPIbu(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="pub-hp" className="block font-bold text-slate-700 mb-1">
                    Nomor WhatsApp Aktif *
                  </label>
                  <input
                    id="pub-hp"
                    required
                    value={pHp}
                    onChange={(e) => setPHp(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-tabular"
                  />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="pub-alamat" className="block font-bold text-slate-700 mb-1">
                    Alamat Lengkap *
                  </label>
                  <input
                    id="pub-alamat"
                    required
                    value={pAlamat}
                    onChange={(e) => setPAlamat(e.target.value)}
                    placeholder="Alamat domisili lengkap"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div className="md:col-span-3">
                  <span className="block font-bold text-slate-700 mb-2">
                    Kelengkapan Berkas yang Disiapkan:
                  </span>
                  <div className="flex flex-wrap gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    {[
                      'Fotokopi KK',
                      'Fotokopi Akta Lahir',
                      'SKL/Ijazah SD/MI',
                      'Pas Foto 3x4',
                      'Kartu KIP/PKH',
                    ].map((doc) => (
                      <label key={doc} className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pBerkas.includes(doc)}
                          onChange={() => toggleBerkas(doc)}
                        />
                        {doc}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="md:col-span-3 pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#046c4e] hover:bg-[#057a55] text-white font-bold rounded-xl transition cursor-pointer"
                  >
                    Kirim Pendaftaran PPDB Online
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-base font-extrabold text-[#046c4e]">Cek Status Seleksi PPDB</h3>
              <form onSubmit={handleCekStatus} className="flex flex-wrap gap-2 text-xs">
                <input
                  type="text"
                  value={cekInput}
                  onChange={(e) => setCekInput(e.target.value)}
                  placeholder="Masukkan Nomor Registrasi (misal: PPDB-2026-0001)..."
                  aria-label="Masukkan Nomor Registrasi PPDB"
                  className="flex-1 min-w-[240px] px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono-tabular"
                />
                <button
                  type="submit"
                  disabled={cekLoading}
                  className="px-5 py-2.5 bg-[#046c4e] hover:bg-[#057a55] disabled:opacity-60 text-white font-bold rounded-xl cursor-pointer"
                >
                  {cekLoading ? 'Mencari...' : 'Cek Status'}
                </button>
              </form>

              {cekResult === 'not_found' && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                  Data pendaftaran tidak ditemukan. Pastikan Nomor Registrasi PPDB benar.
                </div>
              )}

              {cekResult && cekResult !== 'not_found' && (
                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong className="text-base text-slate-900">{cekResult.nama}</strong>{' '}
                      <span className="font-mono-tabular text-slate-600">({cekResult.noReg})</span>
                      <div className="text-slate-500 mt-0.5">
                        Asal: {cekResult.asal} · Jalur: {cekResult.jalur} · Tgl Daftar: {formatTanggalModern(cekResult.tanggal)}
                      </div>
                    </div>
                    <span className="font-bold text-[#046c4e] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
                      Status: {cekResult.status}
                    </span>
                  </div>
                  <p className="text-slate-700 pt-1">
                    {cekResult.status === 'Diterima'
                      ? `Selamat! Anda dinyatakan DITERIMA di MTsS Nurrosyidiyah (Rombel: ${cekResult.targetKelas}). Silakan lakukan daftar ulang di ruang TU.`
                      : cekResult.status === 'Menunggu'
                        ? 'Berkas Anda sedang dalam antrean verifikasi Panitia PPDB.'
                        : (
                          <>
                            Silakan hubungi Panitia PPDB melalui WhatsApp{' '}
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-[#046c4e] underline"
                            >
                              {SCHOOL_IDENTITY.whatsappPpdb}
                            </a>{' '}
                            untuk informasi lanjutan.
                          </>
                        )}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div id="halaman-publik">
      {/* Top Bar */}
      <div className="bg-[#046c4e] text-white text-xs py-2.5 px-4 border-b border-emerald-800">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row justify-between items-center gap-2">
          <div className="flex flex-wrap justify-center items-center gap-3">
            <span className="flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>
                {dateInfo.masehi} / {dateInfo.hijriah}
              </span>
            </span>
            <span className="hidden sm:inline text-emerald-400">|</span>
            <span className="flex items-center gap-1.5 text-emerald-100">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>
                NSM: <strong>121232710022</strong> · NPSN: <strong>20279518</strong> · Terakreditasi{' '}
                <strong>&quot;B&quot;</strong>
              </span>
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-3 sm:gap-4 whitespace-nowrap">
            <button
              type="button"
              onClick={() => {
                setPublicPpdbMode(true);
                window.scrollTo(0, 0);
              }}
              className="font-bold text-amber-300 hover:underline cursor-pointer"
            >
              PPDB Online
            </button>
            <span>·</span>
            <a href="#profil-madrasah" className="hover:text-amber-300 transition">
              Visi &amp; Misi
            </a>
            <span>·</span>
            <a href="#pengumuman" className="hover:text-amber-300 transition">
              Pengumuman
            </a>
            <span>·</span>
            <a href="#galeri-kegiatan" className="hover:text-amber-300 transition">
              Galeri
            </a>
            <span>·</span>
            <a href="#lokasi-madrasah" className="hover:text-amber-300 transition">
              Lokasi
            </a>
          </div>
        </div>
      </div>

      {/* Navbar Utama */}
      <header className="bg-white/78 backdrop-blur-md sticky top-0 z-40 border-b border-slate-200/75 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center gap-2 h-20">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 max-w-[230px] sm:max-w-[270px] xl:max-w-xs">
              <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-xl bg-white border border-emerald-100 p-1 flex items-center justify-center shadow-xs">
                <img
                  src="/assets/aistudio/logo-mts_98e52e25.png"
                  alt="Logo MTsS Nurrosyidiyah"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] sm:text-xs font-bold tracking-wider uppercase text-[#057a55] block truncate">
                  Yayasan Nurrosyid
                </span>
                <h1 className="text-sm sm:text-lg xl:text-xl font-extrabold text-slate-900 leading-tight truncate">
                  MTsS NURROSYIDIYAH
                </h1>
                <span className="text-[11px] text-slate-500 hidden sm:block truncate">
                  Tanah Sareal · Kota Bogor ·{' '}
                  <a href={telUrl} className="hover:text-[#046c4e] hover:underline">
                    (0251) 8368654
                  </a>
                </span>
              </div>
            </div>

            <nav className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-semibold text-slate-600 shrink-0" aria-label="Navigasi publik">
              <a href="#" className="text-[#046c4e] whitespace-nowrap">
                Beranda
              </a>
              <a href="#profil-madrasah" className="hover:text-[#046c4e] transition whitespace-nowrap">
                Profil
              </a>
              <a href="#pengumuman" className="hover:text-[#046c4e] transition whitespace-nowrap">
                Pengumuman
              </a>
              <a href="#jadwal-pelajaran" className="hover:text-[#046c4e] transition whitespace-nowrap">
                Jadwal
              </a>
              <a href="#galeri-kegiatan" className="hover:text-[#046c4e] transition whitespace-nowrap">
                Galeri
              </a>
              <a href="#lokasi-madrasah" className="hover:text-[#046c4e] transition whitespace-nowrap">
                Lokasi
              </a>
              <a href="#kontak" className="hover:text-[#046c4e] transition whitespace-nowrap">
                Kontak
              </a>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPublicPpdbMode(true);
                  window.scrollTo(0, 0);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold px-3.5 py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                <span>PPDB Online</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLogin('Operator')}
                className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#046c4e] hover:bg-[#057a55] text-white text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl shadow-md hover:shadow-lg transition duration-200 cursor-pointer whitespace-nowrap"
              >
                <LockKeyhole className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" aria-hidden="true" />
                <span className="sm:hidden">Login GTK</span>
                <span className="hidden sm:inline">Portal GTK &amp; TU</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Buka Menu Navigasi"
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-4 space-y-2 shadow-lg">
            <a
              href="#"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-bold text-[#046c4e] bg-emerald-50"
            >
              Beranda
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setPublicPpdbMode(true);
                window.scrollTo(0, 0);
              }}
              className="w-full text-left px-3 py-2 rounded-xl text-sm font-bold text-amber-700 hover:bg-amber-50"
            >
              PPDB Online &amp; Cek Status
            </button>
            <a
              href="#profil-madrasah"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Visi, Misi &amp; Sambutan Kepala Madrasah
            </a>
            <a
              href="#pengumuman"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Pengumuman &amp; Prestasi Siswa
            </a>
            <a
              href="#jadwal-pelajaran"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Jadwal Pelajaran Interaktif
            </a>
            <a
              href="#panca-cinta"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Kurikulum Panca Cinta
            </a>
            <a
              href="#galeri-kegiatan"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Galeri Kegiatan
            </a>
            <a
              href="#lokasi-madrasah"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Lokasi Madrasah
            </a>
            <a
              href="#kontak"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Alamat &amp; Kontak
            </a>
          </div>
        )}
      </header>

      {/* Hero Section Full-Bleed Bernuansa Transparan */}
      <section className="relative min-h-[580px] lg:min-h-[630px] bg-[#046c4e] text-white overflow-hidden flex items-center">
        {/* Foto Gedung Riil Full-Bleed Background */}
        <div className="absolute inset-0">
          {!heroImgFailed ? (
            <img
              src="/assets/aistudio/fotomadrasah_51446634.jpg"
              alt="Gedung Utama Kampus MTsS Nurrosyidiyah Kota Bogor"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover object-center scale-[1.30] origin-bottom -translate-y-16 lg:translate-y-0 lg:object-[50%_54%] lg:scale-[1.18] lg:origin-[0%_54%] block"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#034e39] via-[#046c4e] to-slate-900 islamic-pattern opacity-60" />
          )}
          {/* Lapisan Nuansa Transparan Cerah agar Gedung Riil Tetap Dominan & Terbaca */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/10 via-[#033d2c]/30 to-[#022f22]/65 lg:bg-gradient-to-r lg:from-[#023828]/58 lg:via-[#046c4e]/25 lg:to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#022f22]/55 via-transparent to-transparent" />
          <div className="absolute inset-0 islamic-pattern opacity-10" />
        </div>

        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-56 sm:pt-56 lg:pt-14 pb-20 lg:pb-24 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
            {/* Panel Kaca Transparan Kiri (Narasi & CTA — Ramping agar Plang Nama Gedung Terbuka Utuh) */}
            <div className="lg:col-span-5">
              <div className="w-full max-w-[475px] bg-[#022c22]/32 backdrop-blur-md border border-white/30 ring-1 ring-inset ring-white/15 rounded-3xl p-5 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.28)] space-y-4 sm:space-y-5">
                <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-widest">
                  <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Kurikulum Panca Cinta · MTsS Nurrosyidiyah</span>
                </div>

                <h2 className="text-3xl sm:text-[42px] font-extrabold tracking-tight leading-[1.12] drop-shadow-xs">
                  Berilmu, Berakhlak,{' '}
                  <span className="text-amber-300">Berprestasi</span>
                </h2>

                <p className="text-sm sm:text-base font-semibold text-emerald-100 italic">
                  &ldquo;Together We Learn, Together We Grow&rdquo;
                </p>

                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  Portal Layanan Digital Terpadu{' '}
                  <strong className="text-white">MTsS Nurrosyidiyah Kota Bogor</strong> — menyatukan pembinaan karakter berbasis Kurikulum Panca Cinta, PPDB Online, jadwal pelajaran interaktif, dan tata kelola akademik modern.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPublicPpdbMode(true);
                      window.scrollTo(0, 0);
                    }}
                    className="inline-flex items-center gap-2 bg-[#d97706] hover:bg-amber-600 text-white text-xs sm:text-sm font-bold px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl shadow-lg transition cursor-pointer whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Daftar PPDB Online</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('Operator')}
                    className="inline-flex items-center gap-2 bg-white/92 text-[#046c4e] hover:bg-white text-xs sm:text-sm font-bold px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl shadow-lg transition cursor-pointer whitespace-nowrap"
                  >
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                    <span>Portal Guru &amp; TU</span>
                  </button>
                </div>

                <div className="pt-3 border-t border-white/20 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-emerald-50">
                  <span>
                    Terakreditasi{' '}
                    <strong className="text-amber-300">&quot;{SCHOOL_IDENTITY.akreditasi}&quot;</strong>
                  </span>
                  <span className="text-white/35">·</span>
                  <a
                    href="#jadwal-pelajaran"
                    className="inline-flex items-center gap-1.5 font-semibold text-amber-200 hover:text-amber-300 transition"
                  >
                    <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Jadwal Pelajaran</span>
                  </a>
                  <span className="text-white/35 hidden sm:inline">·</span>
                  <a
                    href="#lokasi-madrasah"
                    className="underline decoration-emerald-200/70 underline-offset-4 hover:text-amber-300 transition"
                  >
                    Tanah Sareal, Bogor
                  </a>
                </div>
              </div>
            </div>

            {/* Ruang Terbuka Kanan Memperlihatkan Gedung Riil + Kartu Kaca Ringkasan Data */}
            <div className="lg:col-span-7 flex flex-col justify-end lg:items-end lg:min-h-[410px]">
              <div className="w-full max-w-md bg-[#022c22]/34 backdrop-blur-md border border-white/30 ring-1 ring-inset ring-white/15 rounded-2xl p-4 sm:p-5 text-white shadow-[0_20px_40px_rgba(0,0,0,0.25)] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300 block">
                      Kampus Resmi Madrasah
                    </span>
                    <p className="text-sm sm:text-base font-extrabold leading-tight mt-0.5">
                      MTsS Nurrosyidiyah Kota Bogor
                    </p>
                  </div>
                  <span className="text-[11px] font-mono-tabular text-emerald-50 text-right shrink-0">
                    NSM {SCHOOL_IDENTITY.nsm}
                  </span>
                </div>

                <div className="grid grid-cols-3 divide-x divide-white/25 bg-white/12 rounded-xl border border-white/20 py-2.5 text-center">
                  <div className="px-2">
                    <div className="font-mono-tabular text-base sm:text-lg font-extrabold text-white">
                      {publicSummary?.totalSiswaAktif ?? analytics.totalSiswaAktif}
                    </div>
                    <div className="text-[11px] font-medium text-emerald-50">Siswa Aktif</div>
                  </div>
                  <div className="px-2">
                    <div className="font-mono-tabular text-base sm:text-lg font-extrabold text-white">
                      {publicSummary?.persenKehadiran ?? analytics.persenKehadiran}%
                    </div>
                    <div className="text-[11px] font-medium text-emerald-50">Kehadiran</div>
                  </div>
                  <div className="px-2">
                    <div className="font-mono-tabular text-base sm:text-lg font-extrabold text-amber-300">
                      {publicSummary?.totalPPDB ?? analytics.totalPPDB}
                    </div>
                    <div className="text-[11px] font-medium text-emerald-50">PPDB Masuk</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kartu Ekosistem Digital Bernuansa Kaca Transparan */}
      <section id="layanan" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white/85 backdrop-blur-md rounded-2xl p-6 shadow-lg border border-white/85 hover:border-[#046c4e] hover:bg-white hover:shadow-xl transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#046c4e] flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="font-mono-tabular text-xs font-bold text-slate-400">01</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Dasbor Analitik &amp; Keputusan</h3>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Analisis real-time RDM, kehadiran, kapasitas rombel VII–IX, dan rekomendasi keputusan cepat Kepala Madrasah.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenLogin('Kepala Madrasah')}
              className="text-xs font-bold text-[#046c4e] inline-flex items-center gap-1 hover:underline cursor-pointer w-fit"
            >
              Buka Dasbor Analitik <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-white/85 backdrop-blur-md rounded-2xl p-6 shadow-lg border border-white/85 hover:border-[#046c4e] hover:bg-white hover:shadow-xl transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#046c4e] flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="font-mono-tabular text-xs font-bold text-slate-400">02</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Portal Akademik Guru</h3>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Integrasi Jurnal Mengajar, E-Rapor (RDM), Bank Soal CBT, dan Perangkat Ajar Kurikulum Panca Cinta.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenLogin('Guru')}
              className="text-xs font-bold text-[#057a55] inline-flex items-center gap-1 hover:underline cursor-pointer w-fit"
            >
              Akses Ruang Guru <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-white/85 backdrop-blur-md rounded-2xl p-6 shadow-lg border border-white/85 hover:border-[#d97706] hover:bg-white hover:shadow-xl transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#d97706] flex items-center justify-center">
                  <FolderKanban className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="font-mono-tabular text-xs font-bold text-slate-400">03</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Administrasi TU &amp; PPDB</h3>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Pengelolaan E-Surat berkop resmi, Buku Induk Siswa (Kelas VII–IX A–E), Loket PPDB Online &amp; SK Diterima.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenLogin('Tata Usaha')}
              className="text-xs font-bold text-[#d97706] inline-flex items-center gap-1 hover:underline cursor-pointer w-fit"
            >
              Akses Ruang TU <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-white/85 backdrop-blur-md rounded-2xl p-6 shadow-lg border border-white/85 hover:border-indigo-600 hover:bg-white hover:shadow-xl transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <Settings2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="font-mono-tabular text-xs font-bold text-slate-400">04</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Panel Admin Operator</h3>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Pengaturan akun GTK &amp; TU, integrasi EMIS/SIMPATIKA/RDM, audit data, sensor PII, dan backup JSON/CSV.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenLogin('Operator')}
              className="text-xs font-bold text-indigo-700 inline-flex items-center gap-1 hover:underline cursor-pointer w-fit"
            >
              Akses Ruang Operator <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Visi, Misi & Sambutan Kepala Madrasah */}
      <section
        id="profil-madrasah"
        className="bg-slate-50 border-t border-slate-200 py-16 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#046c4e]">
              Profil Pimpinan &amp; Arah Pendidikan
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Sambutan Kepala Madrasah, Visi &amp; Misi
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Komitmen MTsS Nurrosyidiyah Kota Bogor dalam membentuk generasi berilmu, berakhlak mulia, dan berprestasi.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Sambutan Kepala Madrasah */}
            <article className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-xs flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 pb-5 border-b border-slate-100">
                  <div className="w-28 sm:w-32 aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-br from-[#046c4e] to-emerald-900 text-white flex items-center justify-center shrink-0 shadow-sm border border-emerald-200/90">
                    {!kamadImgFailed ? (
                      <img
                        src={kamadPhotoSrc}
                        alt={`Foto ${profil.namaKamad} — ${PROFIL_MADRASAH_PUBLIK.jabatanKamad}`}
                        referrerPolicy="no-referrer"
                        onError={() => setKamadImgFailed(true)}
                        className="w-full h-full object-cover object-top block"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center px-2">
                        <span className="text-2xl font-extrabold tracking-tight">{kamadInitials}</span>
                        <span className="text-[10px] text-emerald-100 mt-1">Kepala Madrasah</span>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#046c4e] block">
                      {PROFIL_MADRASAH_PUBLIK.jabatanKamad}
                    </span>
                    <h4 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                      {profil.namaKamad}
                    </h4>
                    <p className="text-xs font-mono-tabular text-slate-500">
                      NIP {profil.nipKamad}
                    </p>
                    <p className="text-xs text-slate-500 pt-1">
                      Yayasan Nurrosyid (YANURSYID) · Kota Bogor
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5 text-sm text-slate-700 leading-relaxed max-w-prose">
                  <Quote className="w-5 h-5 text-amber-600/80" aria-hidden="true" />
                  {PROFIL_MADRASAH_PUBLIK.sambutanParagraf.map((paragraf, idx) => (
                    <p key={idx}>{paragraf}</p>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>MTsS Nurrosyidiyah · Kota Bogor</span>
                <span className="font-semibold text-[#046c4e]">
                  Terakreditasi &quot;{SCHOOL_IDENTITY.akreditasi}&quot;
                </span>
              </div>
            </article>

            {/* Visi & Misi Madrasah */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-xs flex flex-col justify-between gap-6">
              <div className="space-y-6">
                <div className="p-5 sm:p-6 rounded-2xl bg-[#f3faf7] border border-emerald-200/80 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#046c4e]">
                    <Target className="w-4 h-4 text-[#d97706]" aria-hidden="true" />
                    <span>Visi Madrasah</span>
                  </div>
                  <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-relaxed">
                    &ldquo;{PROFIL_MADRASAH_PUBLIK.visi}&rdquo;
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                    Misi Strategis MTsS Nurrosyidiyah
                  </h4>
                  <ol className="divide-y divide-slate-100">
                    {PROFIL_MADRASAH_PUBLIK.misi.map((item, idx) => (
                      <li key={idx} className="py-3.5 first:pt-1 last:pb-0 flex items-start gap-3.5">
                        <span className="font-mono-tabular text-xs font-extrabold text-[#046c4e] bg-emerald-50 border border-emerald-200/80 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                          0{idx + 1}
                        </span>
                        <span className="text-sm text-slate-700 leading-relaxed">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Pilar Kurikulum Panca Cinta */}
      <section id="panca-cinta" className="bg-white border-t border-slate-200/80 py-16 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-[#046c4e]">
              Orientasi Pendidikan Madrasah
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              5 Pilar Kurikulum Panca Cinta
            </h3>
            <p className="text-sm text-slate-600 mt-2">
              Menanamkan nilai-nilai kasih sayang, spiritualitas, dan kepedulian dalam setiap proses pembelajaran di MTsS Nurrosyidiyah.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {PILAR_PANCA_CINTA.map((item) => (
              <div
                key={item.no}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-[#046c4e] hover:shadow-md transition"
              >
                <div className={`w-10 h-10 rounded-xl ${item.badgeBg} flex items-center justify-center mb-3 font-bold`}>
                  {item.no}
                </div>
                <h4 className="font-bold text-slate-900 text-sm mb-1.5">{item.judul}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Jadwal Pelajaran Interaktif & Kalender Hijriah */}
      <section id="jadwal-pelajaran" className="bg-slate-50 border-t border-slate-200 py-16 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#046c4e]">
                    Akademik &amp; Pembiasaan
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                    Jadwal Pelajaran Interaktif
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pilih kelas/rombel (VII–IX A–E) dan hari untuk melihat susunan mata pelajaran.
                  </p>
                </div>

                <div>
                  <label htmlFor="pub-filter-jadwal-kelas" className="sr-only">
                    Pilih kelas jadwal pelajaran
                  </label>
                  <select
                    id="pub-filter-jadwal-kelas"
                    value={kelasJadwal}
                    onChange={(e) => setKelasJadwal(e.target.value)}
                    className="px-3.5 py-2 text-xs font-bold bg-emerald-50 text-[#046c4e] border border-emerald-200 rounded-xl outline-none focus:ring-2 focus:ring-[#046c4e]"
                  >
                    {DAFTAR_ROMBEL.map((r) => (
                      <option key={r} value={r}>
                        Kelas {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-1.5 overflow-x-auto py-4" role="tablist" aria-label="Pilih hari belajar">
                {Object.keys(JADWAL_MINGGUAN).map((h) => {
                  const active = hariJadwal === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setHariJadwal(h)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#046c4e] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-slate-700 uppercase">
                      <th className="py-2.5 px-3 font-bold">Jam</th>
                      <th className="py-2.5 px-3 font-bold">Waktu</th>
                      <th className="py-2.5 px-3 font-bold">Mata Pelajaran / Kegiatan</th>
                      <th className="py-2.5 px-3 font-bold">Guru Pengampu</th>
                      <th className="py-2.5 px-3 font-bold">Fokus Panca Cinta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(JADWAL_MINGGUAN[hariJadwal] ?? []).map((slot) => (
                      <tr key={`${hariJadwal}-${slot.jam}`} className="hover:bg-slate-50/90">
                        <td className="py-3 px-3 font-mono-tabular font-extrabold text-[#046c4e]">
                          {slot.jam}
                        </td>
                        <td className="py-3 px-3 font-mono-tabular text-slate-600 whitespace-nowrap">
                          {slot.waktu}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900">{slot.mapel}</span>
                          <span className="ml-1.5 text-[11px] font-semibold text-slate-500">
                            · {kelasJadwal}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-700">{slot.guru}</td>
                        <td className="py-3 px-3 font-semibold text-[#046c4e] text-[11px]">
                          {slot.pilar}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-5">
              <div className="bg-gradient-to-br from-[#046c4e] to-emerald-900 text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
                <div className="absolute inset-0 islamic-pattern opacity-60" />
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Kalender Hijriah &amp; Masehi
                    </span>
                    <MoonStar className="w-5 h-5 text-amber-300" aria-hidden="true" />
                  </div>
                  <p className="text-lg font-extrabold text-amber-300">{dateInfo.hijriah}</p>
                  <p className="text-xs text-emerald-100 mt-0.5">{dateInfo.masehi}</p>
                  <div className="mt-4 pt-3 border-t border-white/15 text-[11px] text-emerald-100 flex items-center justify-between">
                    <span>Tahun Pelajaran</span>
                    <strong className="text-white">2026 / 2027 Ganjil</strong>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
                <h4 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                  <CalendarCheck2 className="w-4 h-4 text-[#d97706]" aria-hidden="true" />
                  <span>Agenda Pendidikan Madrasah</span>
                </h4>
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                    <span className="text-[10px] font-bold text-[#046c4e] uppercase">
                      Gelombang Berjalan
                    </span>
                    <p className="font-bold text-slate-900 mt-0.5">
                      Penerimaan Peserta Didik Baru (PPDB)
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Jalur Reguler, Tahfidz, Prestasi &amp; Afirmasi.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[10px] font-bold text-amber-700 uppercase">
                      Desember 2026 / Jumadil Akhir 1448 H
                    </span>
                    <p className="font-bold text-slate-900 mt-0.5">
                      Asesmen Sumatif Akhir Semester &amp; Pengolahan RDM
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Evaluasi capaian akademik &amp; karakter Panca Cinta.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[10px] font-bold text-indigo-700 uppercase">
                      Setiap Hari · 07.00 – 07.30 WIB
                    </span>
                    <p className="font-bold text-slate-900 mt-0.5">
                      Pembiasaan Pagi &amp; Shalat Dhuha Berjamaah
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Tadarus Al-Qur&apos;an, Asmaul Husna &amp; Literasi Pagi.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Papan Pengumuman Resmi, Surat Edaran & Prestasi Siswa */}
      <section
        id="pengumuman"
        className="bg-white border-t border-slate-200 py-16 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#046c4e]">
                Informasi Resmi, Surat Edaran &amp; Capaian Siswa
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                Pengumuman Madrasah, Surat Edaran &amp; Prestasi
              </h3>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Warta kegiatan akademik, surat edaran resmi, jadwal agenda, informasi PPDB, serta apresiasi prestasi peserta didik MTsS Nurrosyidiyah.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter pengumuman dan prestasi">
                {(['Semua', 'Pengumuman', 'Surat Edaran', 'Prestasi', 'Agenda'] as const).map((tab) => {
                  const active = kategoriPengumuman === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setKategoriPengumuman(tab)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'bg-[#046c4e] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab === 'Semua' ? 'Semua Kabar' : tab}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenWriteKabar ? onOpenWriteKabar() : onOpenLogin('Operator')
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-[#046c4e] border border-emerald-200 transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tulis Kabar &amp; Surat Edaran</span>
              </button>
            </div>
          </div>

          {filteredPengumuman.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-500">
              Belum ada publikasi pada kategori ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPengumuman.map((item) => {
                const isExpanded = expandedPengumumanId === item.id;
                const isPrestasi = item.kategori === 'Prestasi';
                const isEdaran = item.kategori === 'Surat Edaran';
                const isAgenda = item.kategori === 'Agenda';
                const photos = getPengumumanPhotos(item).filter(
                  (url) => !failedPengumumanPhotos[`${item.id}:${url}`]
                );
                const coverPhoto = photos[0];

                return (
                  <article
                    key={item.id}
                    className="bg-slate-50/70 rounded-2xl border border-slate-200 p-6 flex flex-col justify-between hover:border-[#046c4e] transition"
                  >
                    <div>
                      {coverPhoto && (
                        <button
                          type="button"
                          onClick={() => setPengumumanLightbox(item)}
                          aria-label={`Lihat dokumentasi foto ${item.judul}`}
                          className="w-full aspect-[16/9] rounded-xl overflow-hidden mb-4 border border-slate-200/80 bg-slate-100 relative group cursor-pointer block"
                        >
                          <img
                            src={coverPhoto}
                            alt={`Dokumentasi ${item.judul}`}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() =>
                              setFailedPengumumanPhotos((prev) => ({
                                ...prev,
                                [`${item.id}:${coverPhoto}`]: true,
                              }))
                            }
                            className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-500 block"
                          />
                          {photos.length > 1 && (
                            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/75 text-white text-[10px] font-bold">
                              <Camera className="w-3 h-3" aria-hidden="true" />
                              <span>{photos.length} Foto</span>
                            </span>
                          )}
                        </button>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-3">
                        <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-[#046c4e]">
                          {isPrestasi ? (
                            <Award className="w-3.5 h-3.5 text-[#d97706]" aria-hidden="true" />
                          ) : isEdaran ? (
                            <FileText className="w-3.5 h-3.5 text-indigo-700" aria-hidden="true" />
                          ) : isAgenda ? (
                            <CalendarCheck2 className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                          ) : (
                            <Megaphone className="w-3.5 h-3.5 text-[#046c4e]" aria-hidden="true" />
                          )}
                          <span>{item.kategori}</span>
                        </span>
                        <time dateTime={item.tanggal} className="font-mono-tabular text-[11px]">
                          {formatTanggalModern(item.tanggal)}
                        </time>
                      </div>

                      {item.nomorSurat && (
                        <div className="mb-2">
                          <span className="inline-block font-mono-tabular text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200/80">
                            No: {item.nomorSurat}
                          </span>
                        </div>
                      )}

                      <h4 className="text-base font-extrabold text-slate-900 leading-snug mb-2">
                        {item.judul}
                      </h4>

                      {!(
                        isExpanded &&
                        item.detail
                          .replace(/\s+/g, ' ')
                          .trim()
                          .toLowerCase()
                          .startsWith(
                            item.ringkasan.replace(/…$/, '').replace(/\s+/g, ' ').trim().toLowerCase()
                          )
                      ) && (
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {item.ringkasan}
                        </p>
                      )}

                      {isExpanded && (
                        <div className="mt-2 pt-3 border-t border-slate-200 text-xs text-slate-700 leading-relaxed bg-white rounded-xl p-3.5 border space-y-3">
                          <p className="whitespace-pre-line">{item.detail}</p>
                          {photos.length > 1 && (
                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                              {photos.map((url, idx) => (
                                <button
                                  key={`${item.id}-thumb-${idx}`}
                                  type="button"
                                  onClick={() => setPengumumanLightbox(item)}
                                  aria-label={`Perbesar foto ${idx + 1} — ${item.judul}`}
                                  className="aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 cursor-pointer"
                                >
                                  <img
                                    src={url}
                                    alt={`Lampiran ${idx + 1} ${item.judul}`}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 truncate">{item.penulis}</span>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedPengumumanId(isExpanded ? null : item.id)
                        }
                        className="inline-flex items-center gap-1 font-bold text-[#046c4e] hover:underline cursor-pointer shrink-0"
                      >
                        <span>{isExpanded ? 'Tutup Detail' : 'Baca Selengkapnya'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Dialog Detail & Dokumentasi Foto Kabar / Surat Edaran */}
      {pengumumanLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kabar-modal-judul"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPengumumanLightbox(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setPengumumanLightbox(null)}
              aria-label="Tutup detail kabar"
              className="sticky top-3 float-right mr-3 mt-3 z-10 bg-white/95 hover:bg-white text-slate-800 p-2 rounded-xl shadow cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {(() => {
              const modalPhotos = getPengumumanPhotos(pengumumanLightbox);
              return (
                <div className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold uppercase tracking-wider text-[#046c4e] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                      {pengumumanLightbox.kategori}
                    </span>
                    {pengumumanLightbox.nomorSurat && (
                      <span className="font-mono-tabular font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg">
                        No: {pengumumanLightbox.nomorSurat}
                      </span>
                    )}
                    <time dateTime={pengumumanLightbox.tanggal} className="font-mono-tabular text-slate-500">
                      {formatTanggalModern(pengumumanLightbox.tanggal)}
                    </time>
                  </div>

                  <h3 id="kabar-modal-judul" className="text-xl font-extrabold text-slate-900 leading-snug">
                    {pengumumanLightbox.judul}
                  </h3>

                  {modalPhotos.length > 0 && (
                    <div
                      className={`grid gap-3 ${
                        modalPhotos.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                      }`}
                    >
                      {modalPhotos.map((url, idx) => (
                        <div
                          key={`modal-foto-${idx}`}
                          className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 max-h-80"
                        >
                          <img
                            src={url}
                            alt={`Dokumentasi ${idx + 1} — ${pengumumanLightbox.judul}`}
                            className="w-full h-full object-cover block"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 rounded-xl p-4 border border-slate-200/80">
                    {pengumumanLightbox.detail}
                  </div>

                  <p className="text-xs text-slate-500">
                    Diterbitkan oleh: <strong className="text-slate-700">{pengumumanLightbox.penulis}</strong>
                  </p>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Galeri Kegiatan Madrasah */}
      <section id="galeri-kegiatan" className="bg-slate-50 border-t border-slate-200 py-16 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#046c4e]">
                Dokumentasi &amp; Aktivitas Siswa
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                Galeri Kegiatan MTsS Nurrosyidiyah
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Rekam jejak pembinaan karakter islami, kegiatan literasi sains, dan prestasi peserta didik.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'semua', label: 'Semua Kegiatan' },
                { id: 'keagamaan', label: 'Panca Cinta & Keagamaan' },
                { id: 'akademik', label: 'Akademik & Sains' },
                { id: 'ekskul', label: 'Ekstrakurikuler' },
              ].map((btn) => {
                const active = kategoriGaleri === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setKategoriGaleri(btn.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-[#046c4e] text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGaleri.map((item) => {
              const showPhoto = Boolean(item.fotoUrl && !failedGaleriIds[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="text-left group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl hover:border-[#046c4e] transition cursor-pointer flex flex-col"
                >
                  <div className={`relative w-full aspect-[4/3] bg-gradient-to-br ${item.gradasi} overflow-hidden`}>
                    {showPhoto ? (
                      <>
                        <img
                          src={item.fotoUrl}
                          alt={`${item.judul} — MTsS Nurrosyidiyah Kota Bogor`}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          onError={() =>
                            setFailedGaleriIds((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-500 block"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent pointer-events-none" />
                      </>
                    ) : (
                      <div className="w-full h-full islamic-pattern flex flex-col items-center justify-center text-white p-6 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center mb-2">
                          {renderGaleriIcon(item.ikon)}
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-100">
                          MTsS Nurrosyidiyah Kota Bogor
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between w-full">
                    <div>
                      <p className="text-[11px] text-slate-500 font-semibold mb-1">
                        {item.labelKategori} · {item.tanggal}
                      </p>
                      <h4 className="text-base font-extrabold text-slate-900 group-hover:text-[#046c4e] transition mb-2">
                        {item.judul}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {item.deskripsi}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#046c4e]">
                      <span>Lihat Detail Dokumentasi</span>
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Lightbox Galeri */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-judul"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxItem(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Tutup detail galeri"
              className="absolute top-3 right-3 z-10 bg-white/95 hover:bg-white text-slate-800 p-2 rounded-xl shadow cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {lightboxItem.fotoUrl && !failedGaleriIds[lightboxItem.id] ? (
              <div className="w-full h-64 sm:h-80 bg-slate-900 overflow-hidden relative">
                <img
                  src={lightboxItem.fotoUrl}
                  alt={`${lightboxItem.judul} — MTsS Nurrosyidiyah Kota Bogor`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedGaleriIds((prev) => ({
                      ...prev,
                      [lightboxItem.id]: true,
                    }))
                  }
                  className="w-full h-full object-cover object-center block"
                />
              </div>
            ) : (
              <div
                className={`w-full h-56 sm:h-64 bg-gradient-to-br ${lightboxItem.gradasi} islamic-pattern flex flex-col items-center justify-center text-white p-8 text-center`}
              >
                <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center mb-3">
                  {renderGaleriIcon(lightboxItem.ikon, 'w-8 h-8')}
                </div>
                <p className="font-bold text-base">{lightboxItem.judul}</p>
                <p className="text-xs text-emerald-100 mt-1">MTsS Nurrosyidiyah Kota Bogor</p>
              </div>
            )}
            <div className="p-6">
              <div className="text-xs text-slate-500 font-medium mb-2">
                {lightboxItem.labelKategori} · {lightboxItem.tanggal}
              </div>
              <h3 id="lightbox-judul" className="text-lg font-extrabold text-slate-900 mb-2">
                {lightboxItem.judul}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{lightboxItem.deskripsi}</p>
            </div>
          </div>
        </div>
      )}

      {/* Lokasi & Peta Interaktif Madrasah */}
      <SchoolLocationMap />

      {/* Footer Resmi */}
      <footer id="kontak" className="bg-slate-900 text-slate-300 border-t border-slate-800 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                  <img
                    src="/assets/aistudio/logo-mts_98e52e25.png"
                    alt="Logo MTsS Nurrosyidiyah"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h4 className="text-white font-bold text-lg">MTsS NURROSYIDIYAH</h4>
                  <p className="text-xs text-emerald-400">
                    NSM: {SCHOOL_IDENTITY.nsm} · NPSN: {SCHOOL_IDENTITY.npsn} · Terakreditasi &quot;{SCHOOL_IDENTITY.akreditasi}&quot;
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-md">
                Lembaga pendidikan tingkat menengah pertama di bawah naungan Yayasan Nurrosyid (YANURSYID) Kementerian Agama Kota Bogor.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300">
                <a
                  href={telUrl}
                  aria-label={`Telepon madrasah ${SCHOOL_IDENTITY.telepon}`}
                  className="inline-flex items-center gap-1.5 hover:text-amber-300 transition"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="font-mono-tabular">{SCHOOL_IDENTITY.telepon}</span>
                </a>
                <span className="text-slate-600">·</span>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`WhatsApp Panitia PPDB ${SCHOOL_IDENTITY.whatsappPpdb}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:text-amber-300 transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>WA PPDB: {SCHOOL_IDENTITY.whatsappPpdb}</span>
                  <ExternalLink className="w-3 h-3 opacity-80" aria-hidden="true" />
                </a>
                <span className="text-slate-600">·</span>
                <a
                  href={mailtoUrl}
                  aria-label={`Email resmi ${SCHOOL_IDENTITY.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-amber-300 transition"
                >
                  <Mail className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>{SCHOOL_IDENTITY.email}</span>
                </a>
              </div>
            </div>
            <div className="md:text-right">
              <h5 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">
                Alamat Sekretariat Madrasah
              </h5>
              <p className="text-sm text-slate-300 leading-relaxed">
                Jl. Kebon Pedes Gg Mesjid No.16 RT.002/004
                <br />
                Kel. Kebon Pedes, Kec. Tanah Sareal
                <br />
                Kota Bogor, Jawa Barat 16162
              </p>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-8 pt-6 text-center text-xs text-slate-500">
            &copy; 2026 Portal Terpadu MTsS Nurrosyidiyah Kota Bogor. Hak Cipta Dilindungi.
          </div>
        </div>
      </footer>
    </div>
  );
};
