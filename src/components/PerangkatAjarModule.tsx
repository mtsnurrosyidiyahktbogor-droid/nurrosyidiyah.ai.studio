import React, { useMemo, useState } from 'react';
import {
  BookHeart,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileCheck2,
  HeartHandshake,
  HelpCircle,
  PlusCircle,
  Printer,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { MAPEL_MTS_RESMI } from '../data/cbtSeedData';
import {
  PANDUAN_INSERSI_PANCA_CINTA,
  REFERENSI_PERANGKAT_KEMENAG,
} from '../data/perangkatAjarSeedData';
import {
  AtpItem,
  ModulAjarPancaCinta,
  PeranPengguna,
  PilarPancaCinta,
  ProfilPimpinan,
  PromesItem,
  ProtaItem,
  StatusSupervisi,
  SupervisiAkademikRecord,
} from '../types/madrasah';
import { generateCsvContent } from '../utils/analytics';
import {
  auditPerangkatReadiness,
  computeSupervisiScore,
  KRITERIA_SUPERVISI_KEMENAG,
  summarizeProtaBySubject,
} from '../utils/perangkatAjarEngine';
import {
  formatTanggalModern,
  formatTanggalPanjang,
  todayIsoDate,
} from '../utils/dateFormat';

interface PerangkatAjarModuleProps {
  activeRole: PeranPengguna;
  activeUserNama: string;
  profil: ProfilPimpinan;
  moduls: ModulAjarPancaCinta[];
  atpList: AtpItem[];
  protaList: ProtaItem[];
  promesList: PromesItem[];
  supervisiList: SupervisiAkademikRecord[];
  onAddModul: (modul: Omit<ModulAjarPancaCinta, 'id'>) => void;
  onDeleteModul: (id: string) => void;
  onAddATP: (atp: Omit<AtpItem, 'id'>) => void;
  onDeleteATP: (id: string) => void;
  onAddProta: (prota: Omit<ProtaItem, 'id'>) => void;
  onDeleteProta: (id: string) => void;
  onAddPromes: (promes: Omit<PromesItem, 'id'>) => void;
  onSaveSupervisi: (record: Omit<SupervisiAkademikRecord, 'id'>, newStatus: StatusSupervisi) => void;
}

type PerangkatTab = 'modul-ajar' | 'atp' | 'prota-promes' | 'insersi-supervisi';

const PILAR_LIST: PilarPancaCinta[] = [
  '1. Cinta Allah & Rasul-Nya',
  '2. Cinta Ilmu Pengetahuan',
  '3. Cinta Lingkungan',
  '4. Cinta Diri & Sesama',
  '5. Cinta Tanah Air',
];

const PEKAN_RANGE = Array.from({ length: 18 }, (_, i) => i + 1);

export const PerangkatAjarModule: React.FC<PerangkatAjarModuleProps> = ({
  activeRole,
  activeUserNama,
  profil,
  moduls,
  atpList,
  protaList,
  promesList,
  supervisiList,
  onAddModul,
  onDeleteModul,
  onAddATP,
  onDeleteATP,
  onAddProta,
  onDeleteProta,
  onAddPromes,
  onSaveSupervisi,
}) => {
  const [tab, setTab] = useState<PerangkatTab>('modul-ajar');
  const [notice, setNotice] = useState<string | null>(null);
  const [showJuknisDrawer, setShowJuknisDrawer] = useState(false);

  const canManage = activeRole === 'Guru' || activeRole === 'Operator' || activeRole === 'Kepala Madrasah';
  const canSupervise = activeRole === 'Kepala Madrasah' || activeRole === 'Operator' || activeRole === 'Guru';

  const notify = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  };

  // Tab 1: Modul Ajar Filters & Detail Preview
  const [cariModul, setCariModul] = useState('');
  const [filterMapel, setFilterMapel] = useState('');
  const [filterTingkat, setFilterTingkat] = useState<'Semua' | 'VII' | 'VIII' | 'IX'>('Semua');
  const [filterPilar, setFilterPilar] = useState<'Semua' | PilarPancaCinta>('Semua');
  const [filterStatus, setFilterStatus] = useState<'Semua' | StatusSupervisi>('Semua');
  const [selectedModulDetail, setSelectedModulDetail] = useState<ModulAjarPancaCinta | null>(null);
  const [showAddModul, setShowAddModul] = useState(false);

  // Form Tambah Modul Ajar
  const [mJudul, setMJudul] = useState('');
  const [mMapel, setMMapel] = useState("Al-Qur'an Hadis");
  const [mTingkat, setMTingkat] = useState<'VII' | 'VIII' | 'IX'>('VII');
  const [mSemester, setMSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [mJP, setMJP] = useState(4);
  const [mPertemuan, setMPertemuan] = useState(2);
  const [mPilar, setMPilar] = useState<PilarPancaCinta>('1. Cinta Allah & Rasul-Nya');
  const [mRahmatan, setMRahmatan] = useState("Ta'addub (Berkeadaban) & Tasamuh (Toleran)");
  const [mCP, setMCP] = useState('');
  const [mTP, setMTP] = useState('');
  const [mPemantik, setMPemantik] = useState('');
  const [mPendahuluan, setMPendahuluan] = useState('');
  const [mInti, setMInti] = useState('');
  const [mPenutup, setMPenutup] = useState('');
  const [mDiferensiasi, setMDiferensiasi] = useState('');
  const [mFormatif, setMFormatif] = useState('');
  const [mSumatif, setMSumatif] = useState('');
  const [mLKPD, setMLKPD] = useState('');

  // Tab 2: ATP Filters & Add Form
  const [filterAtpMapel, setFilterAtpMapel] = useState('');
  const [filterAtpTingkat, setFilterAtpTingkat] = useState<'Semua' | 'VII' | 'VIII' | 'IX'>('Semua');
  const [showAddAtp, setShowAddAtp] = useState(false);
  const [aMapel, setAMapel] = useState("Al-Qur'an Hadis");
  const [aTingkat, setATingkat] = useState<'VII' | 'VIII' | 'IX'>('VII');
  const [aSemester, setASemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [aElemen, setAElemen] = useState('');
  const [aRumusan, setARumusan] = useState('');
  const [aJP, setAJP] = useState(8);
  const [aPilar, setAPilar] = useState<PilarPancaCinta>('2. Cinta Ilmu Pengetahuan');
  const [aIndikator, setAIndikator] = useState('');
  const [aAsesmen, setAAsesmen] = useState('Observasi kelas, LKPD, & Tes Formatif');

  // Tab 3: Prota & Promes State
  const [promesSemesterFilter, setPromesSemesterFilter] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [showAddProta, setShowAddProta] = useState(false);
  const [prMapel, setPrMapel] = useState('Bahasa Indonesia');
  const [prTingkat, setPrTingkat] = useState<'VII' | 'VIII' | 'IX'>('VII');
  const [prSemester, setPrSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [prPokok, setPrPokok] = useState('');
  const [prKodeTP, setPrKodeTP] = useState('TP-BIN-7.1');
  const [prJP, setPrJP] = useState(36);
  const [prStandar, setPrStandar] = useState(144);
  const [prMinggu, setPrMinggu] = useState(18);
  const [prPilar, setPrPilar] = useState<PilarPancaCinta>('4. Cinta Diri & Sesama');
  const [prP5RA, setPrP5RA] = useState('Suara Demokrasi & Madrasah Ramah Anak');

  const [showAddPromes, setShowAddPromes] = useState(false);
  const [pmMapel, setPmMapel] = useState("Al-Qur'an Hadis");
  const [pmTingkat, setPmTingkat] = useState<'VII' | 'VIII' | 'IX'>('VII');
  const [pmTema, setPmTema] = useState('');
  const [pmJP, setPmJP] = useState(10);
  const [pmBulan, setPmBulan] = useState('Oktober – November 2026');
  const [pmPilar, setPmPilar] = useState<PilarPancaCinta>('3. Cinta Lingkungan');
  const [pmPekanText, setPmPekanText] = useState('10, 11, 12, 13, 14');
  const [pmAsesmen, setPmAsesmen] = useState('Formatif Pekan 12 & Sumatif Pekan 14');

  // Tab 4: Panduan Panca Cinta & Instrumen Supervisi Akademik
  const [selectedPanduanPilar, setSelectedPanduanPilar] = useState<PilarPancaCinta>(
    '1. Cinta Allah & Rasul-Nya'
  );
  const [supTargetModulId, setSupTargetModulId] = useState<string>(
    moduls.find((m) => m.statusSupervisi !== 'Terverifikasi')?.id ?? moduls[0]?.id ?? ''
  );
  const [supScores, setSupScores] = useState<Record<string, 1 | 2 | 3 | 4>>(() => {
    const initial: Record<string, 1 | 2 | 3 | 4> = {};
    KRITERIA_SUPERVISI_KEMENAG.forEach((k, idx) => {
      initial[k.id] = idx % 3 === 0 ? 4 : 3;
    });
    return initial;
  });
  const [supCatatan, setSupCatatan] = useState('');

  const readiness = useMemo(
    () => auditPerangkatReadiness(moduls, atpList, protaList),
    [moduls, atpList, protaList]
  );

  const protaSummary = useMemo(() => summarizeProtaBySubject(protaList), [protaList]);

  const rataSkorSupervisi = useMemo(() => {
    if (supervisiList.length === 0) return 0;
    return Math.round(
      supervisiList.reduce((acc, s) => acc + s.nilaiAkhirPersen, 0) / supervisiList.length
    );
  }, [supervisiList]);

  const liveSupervisiEval = useMemo(
    () => computeSupervisiScore(supScores, KRITERIA_SUPERVISI_KEMENAG),
    [supScores]
  );

  const filteredModuls = useMemo(() => {
    const q = cariModul.trim().toLowerCase();
    return moduls.filter((m) => {
      if (filterMapel && m.mapel !== filterMapel) return false;
      if (filterTingkat !== 'Semua' && m.tingkat !== filterTingkat) return false;
      if (filterPilar !== 'Semua' && m.pancaCintaUtama !== filterPilar) return false;
      if (filterStatus !== 'Semua' && m.statusSupervisi !== filterStatus) return false;
      if (
        q &&
        !`${m.kode} ${m.judul} ${m.mapel} ${m.penyusun} ${m.capaianPembelajaran}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [moduls, cariModul, filterMapel, filterTingkat, filterPilar, filterStatus]);

  const filteredAtp = useMemo(() => {
    return atpList
      .filter((a) => {
        if (filterAtpMapel && a.mapel !== filterAtpMapel) return false;
        if (filterAtpTingkat !== 'Semua' && a.tingkat !== filterAtpTingkat) return false;
        return true;
      })
      .sort((a, b) => a.mapel.localeCompare(b.mapel) || a.alurUrutan - b.alurUrutan);
  }, [atpList, filterAtpMapel, filterAtpTingkat]);

  const filteredPromes = useMemo(
    () => promesList.filter((p) => p.semester === promesSemesterFilter),
    [promesList, promesSemesterFilter]
  );

  const activePanduan = useMemo(
    () =>
      PANDUAN_INSERSI_PANCA_CINTA.find((p) => p.pilar === selectedPanduanPilar) ??
      PANDUAN_INSERSI_PANCA_CINTA[0],
    [selectedPanduanPilar]
  );

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateModul = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mJudul.trim() || !mCP.trim() || !mTP.trim()) return;
    const mapelMeta = MAPEL_MTS_RESMI.find((x) => x.nama === mMapel);
    const kodeMapel = mMapel.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, '');
    const kode = `MA-${kodeMapel}-${mTingkat}-${String(moduls.length + 1).padStart(2, '0')}`;

    onAddModul({
      kode,
      judul: mJudul.trim(),
      mapel: mMapel,
      kelompok: mapelMeta?.kelompok ?? 'Umum & Sains',
      fase: 'Fase D',
      tingkat: mTingkat,
      semester: mSemester,
      alokasiJP: Math.max(1, mJP),
      pertemuan: Math.max(1, mPertemuan),
      penyusun: activeUserNama,
      regulasiAcuan:
        mapelMeta?.kelompok === 'PAI & Bahasa Arab'
          ? 'KMA No. 450/2024, Kepdirjen Pendis 3211/2022 & KBC Kemenag RI'
          : 'KMA No. 450/2024 & SK Dirjen Pendis 6335/2021',
      capaianPembelajaran: mCP.trim(),
      tujuanPembelajaran: mTP
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      pancaCintaUtama: mPilar,
      nilaiRahmatanLilAlamin: mRahmatan.trim() || "Ta'addub & Qudwah",
      pemantikEmosional:
        mPemantik.trim() ||
        'Circle time 5 menit: menyapa kondisi perasaan siswa dan mengaitkan hikmah topik pembelajaran.',
      langkah: {
        pendahuluan:
          mPendahuluan.trim() ||
          'Salam hangat, doa bersama, cek kesiapan emosi, dan apersepsi bermakna.',
        inti:
          mInti.trim() ||
          'Eksplorasi materi, diskusi kelompok inklusif, dan penyusunan karya kolaboratif berbasis HOTS.',
        penutup:
          mPenutup.trim() ||
          'Refleksi nilai Panca Cinta hari ini, apresiasi usaha belajar, dan doa penutup.',
      },
      diferensiasi:
        mDiferensiasi.trim() ||
        'Dukungan bertahap (scaffolding) untuk pemula dan pengayaan analisis kasus untuk siswa mahir.',
      asesmenFormatif: mFormatif.trim() || 'Observasi diskusi kelompok & pertanyaan lisan.',
      asesmenSumatif: mSumatif.trim() || 'Tes uraian kontekstual / unjuk kerja.',
      lkpdRingkas: mLKPD.trim() || 'Lembar kerja analisis kasus terintegrasi refleksi sikap.',
      statusSupervisi: 'Menunggu Telaah',
      tanggalDiperbarui: todayIsoDate(),
    });

    setMJudul('');
    setMCP('');
    setMTP('');
    setMPemantik('');
    setMPendahuluan('');
    setMInti('');
    setMPenutup('');
    setMDiferensiasi('');
    setMFormatif('');
    setMSumatif('');
    setMLKPD('');
    setShowAddModul(false);
    notify(`Modul Ajar ${kode} ditambahkan ke repositori dan siap ditelaah supervisor.`);
  };

  const handleCreateAtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aElemen.trim() || !aRumusan.trim()) return;
    const kodePrefix = aMapel.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, '');
    const sameCount = atpList.filter((a) => a.mapel === aMapel && a.tingkat === aTingkat).length;
    const tingkatAngka = aTingkat === 'VII' ? '7' : aTingkat === 'VIII' ? '8' : '9';
    const kodeTP = `TP-${kodePrefix}-${tingkatAngka}.${sameCount + 1}`;

    onAddATP({
      kodeTP,
      mapel: aMapel,
      tingkat: aTingkat,
      semester: aSemester,
      elemenCP: aElemen.trim(),
      rumusanTP: aRumusan.trim(),
      alurUrutan: sameCount + 1,
      jp: Math.max(2, aJP),
      pancaCinta: aPilar,
      indikatorKetercapaian:
        aIndikator.trim() || 'Siswa menuntaskan tujuan pembelajaran serta merefleksikan nilai Panca Cinta.',
      metodeAsesmen: aAsesmen.trim(),
      regulasi: 'KMA No. 450/2024',
    });

    setAElemen('');
    setARumusan('');
    setAIndikator('');
    setShowAddAtp(false);
    notify(`Tujuan Pembelajaran ${kodeTP} berhasil ditambahkan ke ATP Fase D.`);
  };

  const handleCreateProta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prPokok.trim()) return;
    onAddProta({
      mapel: prMapel,
      tingkat: prTingkat,
      semester: prSemester,
      pokokMateri: prPokok.trim(),
      kodeTP: prKodeTP.trim() || 'TP-01',
      jpAlokasi: Math.max(2, prJP),
      jpStandarKMA: Math.max(2, prStandar),
      mingguEfektif: Math.max(1, prMinggu),
      pancaCinta: prPilar,
      agendaP5RA: prP5RA.trim() || 'Proyek P5PPRA Panca Cinta',
    });
    setPrPokok('');
    setShowAddProta(false);
    notify(`Alokasi Prota ${prMapel} (${prSemester}) tersimpan.`);
  };

  const handleCreatePromes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pmTema.trim()) return;
    const pekanAktif = pmPekanText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 18);

    onAddPromes({
      mapel: pmMapel,
      tingkat: pmTingkat,
      semester: promesSemesterFilter,
      temaMateri: pmTema.trim(),
      jp: Math.max(2, pmJP),
      bulanDistribusi: pmBulan.trim() || 'Semester Berjalan',
      pekanAktif: pekanAktif.length > 0 ? pekanAktif : [1, 2, 3],
      pancaCinta: pmPilar,
      asesmenJadwal: pmAsesmen.trim() || 'Asesmen Formatif & Sumatif',
    });

    setPmTema('');
    setShowAddPromes(false);
    notify(`Distribusi pekan Promes ${promesSemesterFilter} berhasil ditambahkan.`);
  };

  const handleSubmitSupervisi = (e: React.FormEvent) => {
    e.preventDefault();
    const target = moduls.find((m) => m.id === supTargetModulId);
    if (!target) return;

    const evalRes = computeSupervisiScore(supScores, KRITERIA_SUPERVISI_KEMENAG);
    onSaveSupervisi(
      {
        modulId: target.id,
        judulModul: target.judul,
        mapel: target.mapel,
        guru: target.penyusun,
        supervisor:
          activeRole === 'Kepala Madrasah'
            ? activeUserNama
            : `${profil.namaKamad} / Tim Supervisi`,
        tanggal: todayIsoDate(),
        skorPerKriteria: { ...supScores },
        nilaiAkhirPersen: evalRes.nilaiAkhirPersen,
        predikat: evalRes.predikat,
        rekomendasiTindakLanjut: evalRes.rekomendasiTindakLanjut,
        catatan:
          supCatatan.trim() ||
          'Telaah perangkat selesai sesuai instrumen KMA 624/2021 & SK Dirjen Pendis 6335/2021.',
      },
      evalRes.statusModul
    );

    setSupCatatan('');
    notify(
      `Hasil supervisi "${target.kode}" tersimpan (${evalRes.nilaiAkhirPersen}% · ${evalRes.predikat} -> ${evalRes.statusModul}).`
    );
  };

  const handleJumpToSupervise = (modul: ModulAjarPancaCinta) => {
    setSupTargetModulId(modul.id);
    setTab('insersi-supervisi');
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div
          role="status"
          className="no-print bg-emerald-50 border border-emerald-200 text-emerald-950 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2"
        >
          <span>{notice}</span>
          <CheckCircle2 className="w-4 h-4 text-[#046c4e] shrink-0" aria-hidden="true" />
        </div>
      )}

      {/* Header & Ringkasan Kesiapan Supervisi Kemenag RI */}
      <section className="no-print bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#046c4e]">
              KMA No. 450/2024 · Kepdirjen Pendis 3211/2022 · KBC Panca Cinta · SK Dirjen Pendis 6335/2021
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Repositori Perangkat Ajar Kurikulum Panca Cinta &amp; Supervisi Akademik
            </h2>
            <p className="text-xs text-slate-500 max-w-3xl">
              Pusat administrasi perencanaan pembelajaran MTs Fase D (Modul Ajar, ATP, Prota, Promes) yang mengintegrasikan 5 Pilar Panca Cinta serta instrumen telaah resmi supervisi Kepala/Pengawas Madrasah.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowJuknisDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
              <span>{showJuknisDrawer ? 'Tutup Dasar Hukum' : 'Dasar Hukum Kemenag RI'}</span>
            </button>
          </div>
        </div>

        {/* 4 Metrik Tabular Ringkas */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-xs text-slate-500">Kesiapan Supervisi</p>
            <p className="text-xl font-extrabold text-[#046c4e] font-mono-tabular mt-0.5">
              {readiness.persenSiapSupervisi}%{' '}
              <span className="text-xs font-semibold text-slate-500">
                ({readiness.terverifikasi}/{readiness.totalModul} Modul)
              </span>
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-xs text-slate-500">Cakupan Pilar Panca Cinta</p>
            <p className="text-xl font-extrabold text-slate-900 font-mono-tabular mt-0.5">
              {readiness.pilarTercakup.length}/5{' '}
              <span className="text-xs font-semibold text-emerald-700">Pilar Aktif</span>
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-xs text-slate-500">ATP Fase D &amp; Prota</p>
            <p className="text-xl font-extrabold text-slate-900 font-mono-tabular mt-0.5">
              {atpList.length} TP{' '}
              <span className="text-xs font-semibold text-slate-500">· {protaList.length} Prota</span>
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-xs text-slate-500">Rata Skor Telaah Kamad</p>
            <p className="text-xl font-extrabold text-indigo-700 font-mono-tabular mt-0.5">
              {rataSkorSupervisi}{' '}
              <span className="text-xs font-semibold text-slate-500">({supervisiList.length} Rekaman)</span>
            </p>
          </div>
        </div>

        {showJuknisDrawer && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4 border-t border-slate-100">
            {REFERENSI_PERANGKAT_KEMENAG.map((ref) => (
              <div
                key={ref.kode}
                className="p-3.5 rounded-xl bg-[#f3faf7] border border-emerald-200/80 space-y-1"
              >
                <p className="text-xs font-extrabold text-[#046c4e]">{ref.kode}</p>
                <p className="text-xs font-bold text-slate-900">{ref.judul}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{ref.ringkasan}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tab Navigasi Utama */}
      <div
        className="no-print flex flex-wrap gap-2 border-b border-slate-200 pb-3"
        role="tablist"
        aria-label="Navigasi Perangkat Ajar Panca Cinta"
      >
        {[
          {
            id: 'modul-ajar',
            label: `Repositori Modul Ajar (${moduls.length})`,
            icon: <BookHeart className="w-4 h-4" />,
          },
          {
            id: 'atp',
            label: `ATP Fase D (${atpList.length})`,
            icon: <BookOpen className="w-4 h-4" />,
          },
          {
            id: 'prota-promes',
            label: 'Prota & Promes',
            icon: <CalendarRange className="w-4 h-4" />,
          },
          {
            id: 'insersi-supervisi',
            label: 'Insersi Panca Cinta & Supervisi',
            icon: <ClipboardCheck className="w-4 h-4" />,
          },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id as PerangkatTab)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#046c4e] text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1: REPOSITORI MODUL AJAR ================= */}
      {tab === 'modul-ajar' && (
        <div className="space-y-5 no-print">
          {/* Toolbar Filter */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Koleksi Modul Ajar Siap Pakai (MTs Kelas VII–IX)
                </h3>
                <p className="text-xs text-slate-500">
                  {readiness.catatanKesiapan.join(' · ')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      `Repositori_Modul_Ajar_Panca_Cinta_${todayIsoDate()}.json`,
                      JSON.stringify({ madrasah: 'MTsS Nurrosyidiyah Kota Bogor', moduls }, null, 2),
                      'application/json'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ekspor JSON</span>
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setShowAddModul((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl transition cursor-pointer whitespace-nowrap"
                  >
                    <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showAddModul ? 'Tutup Form Modul' : '+ Susun Modul Ajar Baru'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              <div className="relative lg:col-span-2">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={cariModul}
                  onChange={(e) => setCariModul(e.target.value)}
                  placeholder="Cari kode, topik modul ajar, guru, atau CP..."
                  aria-label="Cari modul ajar"
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <select
                aria-label="Filter mata pelajaran modul ajar"
                value={filterMapel}
                onChange={(e) => setFilterMapel(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="">Semua Mata Pelajaran</option>
                {MAPEL_MTS_RESMI.map((m) => (
                  <option key={m.nama} value={m.nama}>
                    {m.nama}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter kelas modul ajar"
                value={filterTingkat}
                onChange={(e) => setFilterTingkat(e.target.value as 'Semua' | 'VII' | 'VIII' | 'IX')}
                className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="Semua">Kelas VII – IX</option>
                <option value="VII">Kelas VII</option>
                <option value="VIII">Kelas VIII</option>
                <option value="IX">Kelas IX</option>
              </select>
              <select
                aria-label="Filter pilar Panca Cinta"
                value={filterPilar}
                onChange={(e) => setFilterPilar(e.target.value as 'Semua' | PilarPancaCinta)}
                className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="Semua">Semua 5 Pilar Cinta</option>
                {PILAR_LIST.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-semibold mr-1">Status Telaah:</span>
              {(['Semua', 'Terverifikasi', 'Menunggu Telaah', 'Perlu Revisi'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                    filterStatus === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Form Penyusunan Modul Ajar Baru */}
          {showAddModul && canManage && (
            <form
              onSubmit={handleCreateModul}
              className="bg-white border border-emerald-300 rounded-2xl p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="text-sm font-extrabold text-[#046c4e]">
                  Penyusunan Modul Ajar Terintegrasi Panca Cinta (KMA 450/2024)
                </h4>
                <span className="text-slate-500">Penyusun: {activeUserNama}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <label htmlFor="ma-judul" className="block font-bold text-slate-700 mb-1">
                    Judul / Topik Modul Ajar *
                  </label>
                  <input
                    id="ma-judul"
                    required
                    value={mJudul}
                    onChange={(e) => setMJudul(e.target.value)}
                    placeholder="Contoh: Adab Bermedia Sosial & Empati Sesama Remaja"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ma-mapel" className="block font-bold text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    id="ma-mapel"
                    value={mMapel}
                    onChange={(e) => setMMapel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {MAPEL_MTS_RESMI.map((m) => (
                      <option key={m.nama} value={m.nama}>
                        {m.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="ma-tingkat" className="block font-bold text-slate-700 mb-1">
                      Kelas
                    </label>
                    <select
                      id="ma-tingkat"
                      value={mTingkat}
                      onChange={(e) => setMTingkat(e.target.value as 'VII' | 'VIII' | 'IX')}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="VII">VII</option>
                      <option value="VIII">VIII</option>
                      <option value="IX">IX</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ma-smt" className="block font-bold text-slate-700 mb-1">
                      Smt
                    </label>
                    <select
                      id="ma-smt"
                      value={mSemester}
                      onChange={(e) => setMSemester(e.target.value as 'Ganjil' | 'Genap')}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="Ganjil">Ganjil</option>
                      <option value="Genap">Genap</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ma-jp" className="block font-bold text-slate-700 mb-1">
                      JP
                    </label>
                    <input
                      id="ma-jp"
                      type="number"
                      min={1}
                      max={20}
                      value={mJP}
                      onChange={(e) => setMJP(Number(e.target.value))}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl font-mono-tabular"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ma-pilar" className="block font-bold text-slate-700 mb-1">
                    Pilar Panca Cinta Utama
                  </label>
                  <select
                    id="ma-pilar"
                    value={mPilar}
                    onChange={(e) => setMPilar(e.target.value as PilarPancaCinta)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {PILAR_LIST.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ma-p5ra" className="block font-bold text-slate-700 mb-1">
                    Nilai Rahmatan lil Alamin (P5PPRA)
                  </label>
                  <input
                    id="ma-p5ra"
                    value={mRahmatan}
                    onChange={(e) => setMRahmatan(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ma-pertemuan" className="block font-bold text-slate-700 mb-1">
                    Jumlah Pertemuan
                  </label>
                  <input
                    id="ma-pertemuan"
                    type="number"
                    min={1}
                    max={10}
                    value={mPertemuan}
                    onChange={(e) => setMPertemuan(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ma-cp" className="block font-bold text-slate-700 mb-1">
                    Capaian Pembelajaran (CP Fase D) *
                  </label>
                  <textarea
                    id="ma-cp"
                    required
                    rows={2}
                    value={mCP}
                    onChange={(e) => setMCP(e.target.value)}
                    placeholder="Salin atau sesuaikan CP sesuai KMA 450/2024 / Kepdirjen 3211/2022..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ma-tp" className="block font-bold text-slate-700 mb-1">
                    Tujuan Pembelajaran (1 baris per poin TP) *
                  </label>
                  <textarea
                    id="ma-tp"
                    required
                    rows={2}
                    value={mTP}
                    onChange={(e) => setMTP(e.target.value)}
                    placeholder="Contoh: Menganalisis etika bermedia sosial secara kritis&#10;Merancang komitmen kelas anti-perundungan"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ma-pemantik" className="block font-bold text-slate-700 mb-1">
                  Pemantik Emosional / Insersi Panca Cinta (Circle Time Awal)
                </label>
                <input
                  id="ma-pemantik"
                  value={mPemantik}
                  onChange={(e) => setMPemantik(e.target.value)}
                  placeholder="Aktivitas kehangatan 5 menit awal agar siswa merasa aman, dihargai, dan siap belajar..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ma-pendahuluan" className="block font-bold text-slate-700 mb-1">
                    Langkah Pendahuluan
                  </label>
                  <textarea
                    id="ma-pendahuluan"
                    rows={2}
                    value={mPendahuluan}
                    onChange={(e) => setMPendahuluan(e.target.value)}
                    placeholder="Salam, doa, check-in emosi, tujuan..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ma-inti" className="block font-bold text-slate-700 mb-1">
                    Langkah Kegiatan Inti (HOTS &amp; Inklusif)
                  </label>
                  <textarea
                    id="ma-inti"
                    rows={2}
                    value={mInti}
                    onChange={(e) => setMInti(e.target.value)}
                    placeholder="Eksplorasi, diskusi inklusif, analisis LKPD..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ma-penutup" className="block font-bold text-slate-700 mb-1">
                    Langkah Penutup &amp; Refleksi
                  </label>
                  <textarea
                    id="ma-penutup"
                    rows={2}
                    value={mPenutup}
                    onChange={(e) => setMPenutup(e.target.value)}
                    placeholder="Kesimpulan, refleksi Panca Cinta, doa..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ma-diff" className="block font-bold text-slate-700 mb-1">
                    Strategi Diferensiasi
                  </label>
                  <input
                    id="ma-diff"
                    value={mDiferensiasi}
                    onChange={(e) => setMDiferensiasi(e.target.value)}
                    placeholder="Konten / Proses / Produk..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ma-form" className="block font-bold text-slate-700 mb-1">
                    Asesmen Formatif
                  </label>
                  <input
                    id="ma-form"
                    value={mFormatif}
                    onChange={(e) => setMFormatif(e.target.value)}
                    placeholder="Observasi sebaya, kuis singkat..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="ma-sum" className="block font-bold text-slate-700 mb-1">
                    Asesmen Sumatif &amp; LKPD
                  </label>
                  <input
                    id="ma-sum"
                    value={mSumatif}
                    onChange={(e) => setMSumatif(e.target.value)}
                    placeholder="Rubrik unjuk kerja / soal HOTS..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModul(false)}
                  className="px-4 py-2 font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl cursor-pointer"
                >
                  Simpan Modul Ajar
                </button>
              </div>
            </form>
          )}

          {/* Daftar Modul Ajar (Clean unboxed metadata, zero pill clutter) */}
          {filteredModuls.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">Tidak ada Modul Ajar yang sesuai filter</p>
              <p className="text-xs text-slate-500">
                Ubah kata kunci pencarian atau reset filter di atas untuk menampilkan semua modul ajar.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredModuls.map((modul) => {
                const statusColor =
                  modul.statusSupervisi === 'Terverifikasi'
                    ? 'text-[#046c4e]'
                    : modul.statusSupervisi === 'Perlu Revisi'
                      ? 'text-red-700'
                      : 'text-amber-700';

                return (
                  <article
                    key={modul.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-mono-tabular font-semibold text-slate-700">
                          {modul.kode} · {modul.mapel} · Kelas {modul.tingkat} · {modul.alokasiJP} JP
                        </span>
                        <span className={`font-bold shrink-0 ${statusColor}`}>
                          {modul.statusSupervisi}
                          {typeof modul.skorSupervisi === 'number' ? ` (${modul.skorSupervisi}%)` : ''}
                        </span>
                      </div>

                      <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                        {modul.judul}
                      </h4>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {modul.capaianPembelajaran}
                      </p>

                      <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                        <div>
                          <span className="font-semibold text-slate-800">Insersi Panca Cinta:</span>{' '}
                          {modul.pancaCintaUtama}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-800">Penyusun &amp; Regulasi:</span>{' '}
                          {modul.penyusun} · {modul.regulasiAcuan}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedModulDetail(modul)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl transition cursor-pointer whitespace-nowrap"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Lihat Modul &amp; Cetak</span>
                        </button>
                        {canSupervise && (
                          <button
                            type="button"
                            onClick={() => handleJumpToSupervise(modul)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer whitespace-nowrap"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5 text-[#046c4e]" aria-hidden="true" />
                            <span>Telaah Supervisi</span>
                          </button>
                        )}
                      </div>

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteModul(modul.id);
                            notify(`Modul ${modul.kode} dihapus.`);
                          }}
                          aria-label={`Hapus modul ${modul.kode}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: ATP FASE D ================= */}
      {tab === 'atp' && (
        <div className="space-y-5 no-print">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Alur Tujuan Pembelajaran (ATP) Fase D MTs — KMA No. 450 Tahun 2024
                </h3>
                <p className="text-xs text-slate-500">
                  Pemetaan urutan Tujuan Pembelajaran (TP), alokasi JP, integrasi Panca Cinta, serta asesmen autentik.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const headers = ['Kode TP', 'Urutan', 'Mapel', 'Kelas', 'Semester', 'Elemen CP', 'Rumusan TP', 'JP', 'Panca Cinta', 'Asesmen'];
                    const rows = filteredAtp.map((a) => [
                      a.kodeTP,
                      a.alurUrutan,
                      a.mapel,
                      a.tingkat,
                      a.semester,
                      a.elemenCP,
                      a.rumusanTP,
                      a.jp,
                      a.pancaCinta,
                      a.metodeAsesmen,
                    ]);
                    downloadFile(
                      `ATP_Fase_D_MTsS_Nurrosyidiyah_${todayIsoDate()}.csv`,
                      generateCsvContent(headers, rows),
                      'text/csv;charset=utf-8;'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ekspor ATP CSV</span>
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setShowAddAtp((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showAddAtp ? 'Tutup Form ATP' : '+ Tambah TP ke ATP'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <select
                aria-label="Filter mapel ATP"
                value={filterAtpMapel}
                onChange={(e) => setFilterAtpMapel(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="">Semua Mata Pelajaran</option>
                {MAPEL_MTS_RESMI.map((m) => (
                  <option key={m.nama} value={m.nama}>
                    {m.nama}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter tingkat kelas ATP"
                value={filterAtpTingkat}
                onChange={(e) => setFilterAtpTingkat(e.target.value as 'Semua' | 'VII' | 'VIII' | 'IX')}
                className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="Semua">Semua Tingkat (VII–IX)</option>
                <option value="VII">Kelas VII</option>
                <option value="VIII">Kelas VIII</option>
                <option value="IX">Kelas IX</option>
              </select>
            </div>
          </div>

          {showAddAtp && canManage && (
            <form
              onSubmit={handleCreateAtp}
              className="bg-white border border-emerald-300 rounded-2xl p-5 space-y-3 text-xs"
            >
              <h4 className="text-sm font-extrabold text-[#046c4e]">
                Tambah Tujuan Pembelajaran (TP) ke Alur Fase D
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="atp-mapel" className="block font-bold text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    id="atp-mapel"
                    value={aMapel}
                    onChange={(e) => setAMapel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {MAPEL_MTS_RESMI.map((m) => (
                      <option key={m.nama} value={m.nama}>
                        {m.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="atp-tingkat" className="block font-bold text-slate-700 mb-1">
                      Kelas
                    </label>
                    <select
                      id="atp-tingkat"
                      value={aTingkat}
                      onChange={(e) => setATingkat(e.target.value as 'VII' | 'VIII' | 'IX')}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="VII">VII</option>
                      <option value="VIII">VIII</option>
                      <option value="IX">IX</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="atp-smt" className="block font-bold text-slate-700 mb-1">
                      Semester
                    </label>
                    <select
                      id="atp-smt"
                      value={aSemester}
                      onChange={(e) => setASemester(e.target.value as 'Ganjil' | 'Genap')}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="Ganjil">Ganjil</option>
                      <option value="Genap">Genap</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="atp-pilar" className="block font-bold text-slate-700 mb-1">
                    Insersi Panca Cinta
                  </label>
                  <select
                    id="atp-pilar"
                    value={aPilar}
                    onChange={(e) => setAPilar(e.target.value as PilarPancaCinta)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {PILAR_LIST.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="atp-jp" className="block font-bold text-slate-700 mb-1">
                    Alokasi JP
                  </label>
                  <input
                    id="atp-jp"
                    type="number"
                    min={2}
                    max={40}
                    value={aJP}
                    onChange={(e) => setAJP(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="atp-elemen" className="block font-bold text-slate-700 mb-1">
                    Elemen Capaian Pembelajaran *
                  </label>
                  <input
                    id="atp-elemen"
                    required
                    value={aElemen}
                    onChange={(e) => setAElemen(e.target.value)}
                    placeholder="Contoh: Pemahaman Konsep & Akhlak Sosial"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="atp-asesmen" className="block font-bold text-slate-700 mb-1">
                    Metode Asesmen
                  </label>
                  <input
                    id="atp-asesmen"
                    value={aAsesmen}
                    onChange={(e) => setAAsesmen(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="atp-rumusan" className="block font-bold text-slate-700 mb-1">
                  Rumusan Tujuan Pembelajaran (Kompetensi + Konten + Nilai Cinta) *
                </label>
                <textarea
                  id="atp-rumusan"
                  required
                  rows={2}
                  value={aRumusan}
                  onChange={(e) => setARumusan(e.target.value)}
                  placeholder="Rumuskan TP terukur sesuai fase D MTs..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label htmlFor="atp-indikator" className="block font-bold text-slate-700 mb-1">
                  Indikator Ketercapaian (IKTP)
                </label>
                <input
                  id="atp-indikator"
                  value={aIndikator}
                  onChange={(e) => setAIndikator(e.target.value)}
                  placeholder="Bukti perilaku / hasil belajar yang dapat diamati..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAtp(false)}
                  className="px-4 py-2 font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl cursor-pointer"
                >
                  Simpan TP ke ATP
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="py-3 px-4">Kode &amp; Alur</th>
                    <th className="py-3 px-4">Mapel &amp; Kelas</th>
                    <th className="py-3 px-4">Elemen &amp; Rumusan Tujuan Pembelajaran</th>
                    <th className="py-3 px-4 text-right">JP</th>
                    <th className="py-3 px-4">Insersi Panca Cinta &amp; Asesmen</th>
                    {canManage && <th className="py-3 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAtp.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3 px-4 font-mono-tabular whitespace-nowrap">
                        <div className="font-bold text-slate-900">{item.kodeTP}</div>
                        <div className="text-[11px] text-slate-500">Alur #{item.alurUrutan}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{item.mapel}</div>
                        <div className="text-[11px] text-slate-500">
                          Kelas {item.tingkat} · {item.semester}
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-md space-y-1">
                        <div className="text-[11px] font-bold text-[#046c4e]">
                          {item.elemenCP} · {item.regulasi}
                        </div>
                        <p className="text-slate-800 leading-relaxed font-medium">{item.rumusanTP}</p>
                        <p className="text-[11px] text-slate-500">
                          IKTP: {item.indikatorKetercapaian}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-extrabold text-slate-900 whitespace-nowrap">
                        {item.jp} JP
                      </td>
                      <td className="py-3 px-4 space-y-1">
                        <div className="font-bold text-slate-800">{item.pancaCinta}</div>
                        <div className="text-[11px] text-slate-500">{item.metodeAsesmen}</div>
                      </td>
                      {canManage && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteATP(item.id);
                              notify(`TP ${item.kodeTP} dihapus dari ATP.`);
                            }}
                            aria-label={`Hapus TP ${item.kodeTP}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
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
          </div>
        </div>
      )}

      {/* ================= TAB 3: PROTA & PROMES ================= */}
      {tab === 'prota-promes' && (
        <div className="space-y-6 no-print">
          {/* Ringkasan KMA 450/2024 Audit Alokasi Tahunan */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Program Tahunan (Prota) — Keselarasan Alokasi JP KMA No. 450 Tahun 2024
                </h3>
                <p className="text-xs text-slate-500">
                  Evaluasi otomatis total jam pelajaran Ganjil &amp; Genap (36 pekan efektif/tahun) beserta agenda P5PPRA.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const headers = ['Mapel', 'Kelas', 'Semester', 'Pokok Materi', 'Kode TP', 'JP', 'Standar KMA/Thn', 'Panca Cinta', 'Agenda P5PPRA'];
                    const rows = protaList.map((p) => [
                      p.mapel,
                      p.tingkat,
                      p.semester,
                      p.pokokMateri,
                      p.kodeTP,
                      p.jpAlokasi,
                      p.jpStandarKMA,
                      p.pancaCinta,
                      p.agendaP5RA,
                    ]);
                    downloadFile(
                      `Prota_MTsS_Nurrosyidiyah_${todayIsoDate()}.csv`,
                      generateCsvContent(headers, rows),
                      'text/csv;charset=utf-8;'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ekspor Prota CSV</span>
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setShowAddProta((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showAddProta ? 'Tutup Form Prota' : '+ Tambah Alokasi Prota'}</span>
                  </button>
                )}
              </div>
            </div>

            {showAddProta && canManage && (
              <form
                onSubmit={handleCreateProta}
                className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
              >
                <div>
                  <label htmlFor="prt-mapel" className="block font-bold text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    id="prt-mapel"
                    value={prMapel}
                    onChange={(e) => setPrMapel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {MAPEL_MTS_RESMI.map((m) => (
                      <option key={m.nama} value={m.nama}>
                        {m.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="prt-kls" className="block font-bold text-slate-700 mb-1">
                      Kelas
                    </label>
                    <select
                      id="prt-kls"
                      value={prTingkat}
                      onChange={(e) => setPrTingkat(e.target.value as 'VII' | 'VIII' | 'IX')}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="VII">VII</option>
                      <option value="VIII">VIII</option>
                      <option value="IX">IX</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prt-smt" className="block font-bold text-slate-700 mb-1">
                      Semester
                    </label>
                    <select
                      id="prt-smt"
                      value={prSemester}
                      onChange={(e) => setPrSemester(e.target.value as 'Ganjil' | 'Genap')}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="Ganjil">Ganjil</option>
                      <option value="Genap">Genap</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="prt-pilar" className="block font-bold text-slate-700 mb-1">
                    Pilar Panca Cinta
                  </label>
                  <select
                    id="prt-pilar"
                    value={prPilar}
                    onChange={(e) => setPrPilar(e.target.value as PilarPancaCinta)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {PILAR_LIST.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="prt-jp" className="block font-bold text-slate-700 mb-1">
                      JP Semester
                    </label>
                    <input
                      id="prt-jp"
                      type="number"
                      min={2}
                      value={prJP}
                      onChange={(e) => setPrJP(Number(e.target.value))}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label htmlFor="prt-std" className="block font-bold text-slate-700 mb-1">
                      Standar/Thn
                    </label>
                    <input
                      id="prt-std"
                      type="number"
                      min={2}
                      value={prStandar}
                      onChange={(e) => setPrStandar(Number(e.target.value))}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white font-mono-tabular"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="prt-pokok" className="block font-bold text-slate-700 mb-1">
                    Pokok Materi / Ruang Lingkup Semester *
                  </label>
                  <input
                    id="prt-pokok"
                    required
                    value={prPokok}
                    onChange={(e) => setPrPokok(e.target.value)}
                    placeholder="Contoh: Teks Deskripsi Kampus Hijau & Surat Pribadi Santun"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="prt-p5ra" className="block font-bold text-slate-700 mb-1">
                    Agenda P5PPRA
                  </label>
                  <input
                    id="prt-p5ra"
                    value={prP5RA}
                    onChange={(e) => setPrP5RA(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <button
                    type="submit"
                    className="w-full py-2 bg-[#046c4e] hover:bg-[#057a55] text-white font-bold rounded-xl cursor-pointer"
                  >
                    Simpan ke Prota
                  </button>
                </div>
              </form>
            )}

            {/* Rekap Per Mapel (KMA 450/2024 Check) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {protaSummary.map((sum) => (
                <div
                  key={`${sum.mapel}-${sum.tingkat}`}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-xs text-slate-900 leading-snug">
                      {sum.mapel}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Kelas {sum.tingkat}</span>
                      <span
                        className={`font-bold ${
                          sum.sesuaiStandar ? 'text-[#046c4e]' : 'text-amber-700'
                        }`}
                      >
                        {sum.sesuaiStandar ? 'Sesuai KMA' : `Selisih ${sum.selisihJP} JP`}
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-slate-200/70 text-xs text-slate-600 font-mono-tabular">
                    <span>Ganjil {sum.jpGanjil} JP</span>
                    <span>Genap {sum.jpGenap} JP</span>
                    <strong className="text-slate-900">
                      {sum.totalJP}/{sum.standarTahunanKMA}
                    </strong>
                  </div>
                </div>
              ))}
            </div>

            {/* Tabel Rincian Prota */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="py-2.5 px-3">Mapel &amp; Smt</th>
                    <th className="py-2.5 px-3">Ruang Lingkup Materi &amp; Kode TP</th>
                    <th className="py-2.5 px-3 text-right">JP / Pekan</th>
                    <th className="py-2.5 px-3">Panca Cinta &amp; Agenda P5PPRA</th>
                    {canManage && <th className="py-2.5 px-3 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {protaList.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{row.mapel}</div>
                        <div className="text-[11px] text-slate-500">
                          Kelas {row.tingkat} · {row.semester}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-800">{row.pokokMateri}</div>
                        <div className="font-mono-tabular text-[11px] text-slate-500">{row.kodeTP}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular whitespace-nowrap">
                        <span className="font-bold text-slate-900">{row.jpAlokasi} JP</span>
                        <span className="text-slate-500"> ({row.mingguEfektif} mgg)</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#046c4e]">{row.pancaCinta}</div>
                        <div className="text-[11px] text-slate-500">{row.agendaP5RA}</div>
                      </td>
                      {canManage && (
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProta(row.id);
                              notify(`Entri Prota ${row.mapel} dihapus.`);
                            }}
                            aria-label={`Hapus prota ${row.mapel} ${row.semester}`}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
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
          </div>

          {/* Matrix Program Semester (Promes Pekan 1 - 18) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Program Semester (Promes) — Sebaran Pekan Efektif (P1–P18)
                </h3>
                <p className="text-xs text-slate-500">
                  Distribusi waktu per tema lingkup materi beserta penjadwalan asesmen PTS/PAS/Sumatif.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs">
                  {(['Ganjil', 'Genap'] as const).map((smt) => (
                    <button
                      key={smt}
                      type="button"
                      onClick={() => setPromesSemesterFilter(smt)}
                      className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                        promesSemesterFilter === smt
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Semester {smt}
                    </button>
                  ))}
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setShowAddPromes((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>+ Tambah Promes</span>
                  </button>
                )}
              </div>
            </div>

            {showAddPromes && canManage && (
              <form
                onSubmit={handleCreatePromes}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
              >
                <div>
                  <label htmlFor="pm-mapel" className="block font-bold text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    id="pm-mapel"
                    value={pmMapel}
                    onChange={(e) => setPmMapel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {MAPEL_MTS_RESMI.map((m) => (
                      <option key={m.nama} value={m.nama}>
                        {m.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="pm-kls" className="block font-bold text-slate-700 mb-1">
                    Kelas
                  </label>
                  <select
                    id="pm-kls"
                    value={pmTingkat}
                    onChange={(e) => setPmTingkat(e.target.value as 'VII' | 'VIII' | 'IX')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="VII">VII</option>
                    <option value="VIII">VIII</option>
                    <option value="IX">IX</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pm-pekan" className="block font-bold text-slate-700 mb-1">
                    Pekan Efektif (1–18, pisahkan koma)
                  </label>
                  <input
                    id="pm-pekan"
                    value={pmPekanText}
                    onChange={(e) => setPmPekanText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="pm-jp" className="block font-bold text-slate-700 mb-1">
                    JP &amp; Bulan
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="pm-jp"
                      type="number"
                      min={2}
                      value={pmJP}
                      onChange={(e) => setPmJP(Number(e.target.value))}
                      className="w-20 px-2 py-2 border border-slate-200 rounded-xl bg-white font-mono-tabular"
                    />
                    <input
                      value={pmBulan}
                      onChange={(e) => setPmBulan(e.target.value)}
                      className="flex-1 px-2 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="pm-tema" className="block font-bold text-slate-700 mb-1">
                    Tema / Lingkup Materi *
                  </label>
                  <input
                    id="pm-tema"
                    required
                    value={pmTema}
                    onChange={(e) => setPmTema(e.target.value)}
                    placeholder="Contoh: Bab 2: Teks Eksposisi Pelestarian Sungai Ciliwung"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="pm-pilar" className="block font-bold text-slate-700 mb-1">
                    Insersi Panca Cinta
                  </label>
                  <select
                    id="pm-pilar"
                    value={pmPilar}
                    onChange={(e) => setPmPilar(e.target.value as PilarPancaCinta)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {PILAR_LIST.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2 bg-[#046c4e] hover:bg-[#057a55] text-white font-bold rounded-xl cursor-pointer"
                  >
                    Simpan ke Promes
                  </button>
                </div>
              </form>
            )}

            {filteredPromes.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Belum ada entri distribusi Promes untuk Semester {promesSemesterFilter}. Klik &ldquo;+ Tambah Promes&rdquo; untuk menyusun pekan efektif.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <th className="py-2.5 px-3">Mapel &amp; Tema Materi</th>
                      <th className="py-2.5 px-2 text-right">JP</th>
                      {PEKAN_RANGE.map((wk) => (
                        <th
                          key={wk}
                          className="py-2.5 px-1 text-center font-mono-tabular text-[10px] w-6"
                        >
                          {wk}
                        </th>
                      ))}
                      <th className="py-2.5 px-3">Jadwal Asesmen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPromes.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 min-w-[210px]">
                          <div className="font-bold text-slate-900">
                            {item.mapel} · Kelas {item.tingkat}
                          </div>
                          <div className="text-slate-700">{item.temaMateri}</div>
                          <div className="text-[11px] text-[#046c4e] font-semibold">
                            {item.pancaCinta} · {item.bulanDistribusi}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                          {item.jp}
                        </td>
                        {PEKAN_RANGE.map((wk) => {
                          const on = item.pekanAktif.includes(wk);
                          return (
                            <td key={wk} className="py-2.5 px-0.5 text-center">
                              <span
                                title={on ? `Aktif Pekan ${wk}` : `Tidak terjadwal Pekan ${wk}`}
                                className={`inline-block w-4 h-4 rounded-xs ${
                                  on ? 'bg-[#046c4e]' : 'bg-slate-100'
                                }`}
                              />
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-3 text-[11px] text-slate-600 min-w-[170px]">
                          {item.asesmenJadwal}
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

      {/* ================= TAB 4: PANDUAN INSERSI PANCA CINTA & INSTRUMEN SUPERVISI ================= */}
      {tab === 'insersi-supervisi' && (
        <div className="space-y-6">
          {/* Panduan Insersi Nilai 5 Pilar Panca Cinta */}
          <section className="no-print bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
                  <span>Panduan Operasional Insersi 5 Pilar Panca Cinta (KBC Kemenag RI)</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Pilih salah satu pilar untuk melihat cara mengintegrasikan ruh Kurikulum Berbasis Cinta ke dalam RPP/Modul Ajar dan bukti supervisi kelas.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
              {PANDUAN_INSERSI_PANCA_CINTA.map((p) => {
                const active = p.pilar === selectedPanduanPilar;
                return (
                  <button
                    key={p.kode}
                    type="button"
                    onClick={() => setSelectedPanduanPilar(p.pilar)}
                    className={`px-3 py-2 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#046c4e] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p.pilar}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
              <div className="lg:col-span-5 space-y-3">
                <div className="p-4 rounded-xl bg-[#f3faf7] border border-emerald-200 space-y-2">
                  <span className="text-[11px] font-mono-tabular font-bold text-[#046c4e]">
                    {activePanduan.kode} · Landasan Filosofis Kemenag RI
                  </span>
                  <h4 className="text-base font-extrabold text-slate-900">{activePanduan.pilar}</h4>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {activePanduan.landasanNilai}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h5 className="text-xs font-extrabold text-slate-900">
                    Indikator Budaya Kelas Teramati
                  </h5>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                    {activePanduan.indikatorKelas.map((ind, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {ind}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 space-y-1.5">
                  <p className="font-extrabold text-[#046c4e]">1. Langkah Pendahuluan (Circle Time)</p>
                  <p className="text-slate-700 leading-relaxed">{activePanduan.strategiPendahuluan}</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 space-y-1.5">
                  <p className="font-extrabold text-[#046c4e]">2. Langkah Kegiatan Inti &amp; LKPD</p>
                  <p className="text-slate-700 leading-relaxed">{activePanduan.strategiInti}</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 space-y-1.5">
                  <p className="font-extrabold text-[#046c4e]">3. Penutup &amp; Asesmen Karakter</p>
                  <p className="text-slate-700 leading-relaxed">{activePanduan.strategiPenutupAsesmen}</p>
                </div>
                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-1.5">
                  <p className="font-extrabold text-amber-900">4. Bukti Telaah Supervisi Kamad</p>
                  <p className="text-amber-950 leading-relaxed">{activePanduan.rubrikBuktiSupervisi}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Instrumen Telaah Perangkat Pembelajaran Supervisi Akademik Resmi Kemenag RI */}
          <section className="no-print bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold text-[#046c4e]">
                  Instrumen Pra-Supervisi Akademik · KMA No. 624/2021 &amp; SK Dirjen Pendis No. 6335/2021
                </p>
                <h3 className="text-base font-extrabold text-slate-900">
                  Formulir Telaah Modul Ajar, ATP, Prota/Promes &amp; Insersi Panca Cinta
                </h3>
              </div>
              <div className="text-right font-mono-tabular">
                <span className="text-xs text-slate-500 block">Skor Telaah Saat Ini</span>
                <span className="text-xl font-extrabold text-[#046c4e]">
                  {liveSupervisiEval.nilaiAkhirPersen}% · {liveSupervisiEval.predikat}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmitSupervisi} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label htmlFor="sup-target-modul" className="block font-bold text-slate-700 mb-1">
                    Pilih Modul Ajar yang Ditelaah
                  </label>
                  <select
                    id="sup-target-modul"
                    value={supTargetModulId}
                    onChange={(e) => setSupTargetModulId(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl bg-white font-semibold"
                  >
                    {moduls.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.kode} · {m.statusSupervisi}] {m.mapel} — {m.judul}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="sup-catatan" className="block font-bold text-slate-700 mb-1">
                    Catatan Refleksi &amp; Umpan Balik Supervisor
                  </label>
                  <input
                    id="sup-catatan"
                    value={supCatatan}
                    onChange={(e) => setSupCatatan(e.target.value)}
                    placeholder="Contoh: Aktivitas empati sangat kuat, lengkapi rubrik penilaian proyek..."
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <th className="py-2.5 px-3">Komponen &amp; Indikator Telaah Resmi Kemenag</th>
                      <th className="py-2.5 px-3">Acuan Regulasi</th>
                      <th className="py-2.5 px-3 text-right">Penilaian (1–4)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {KRITERIA_SUPERVISI_KEMENAG.map((krit, idx) => {
                      const val = supScores[krit.id] ?? 3;
                      return (
                        <tr key={krit.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3">
                            <span className="text-[11px] font-bold text-[#046c4e] block">
                              {idx + 1}. {krit.kelompok}
                            </span>
                            <span className="text-slate-800 font-medium">{krit.indikator}</span>
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-500">
                            {krit.acuanJuknis}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div
                              className="inline-flex gap-1"
                              role="radiogroup"
                              aria-label={`Skor indikator ${idx + 1}`}
                            >
                              {([1, 2, 3, 4] as const).map((skor) => (
                                <button
                                  key={skor}
                                  type="button"
                                  onClick={() =>
                                    setSupScores((prev) => ({ ...prev, [krit.id]: skor }))
                                  }
                                  className={`w-8 h-8 rounded-lg font-mono-tabular font-bold border transition cursor-pointer ${
                                    val === skor
                                      ? 'bg-[#046c4e] text-white border-[#046c4e]'
                                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                  }`}
                                >
                                  {skor}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-bold text-slate-900">
                    Hasil Otomatis:{' '}
                    <span className="font-mono-tabular text-[#046c4e]">
                      {liveSupervisiEval.totalSkor}/{liveSupervisiEval.skorMaksimal} ({liveSupervisiEval.nilaiAkhirPersen}%) · Predikat {liveSupervisiEval.predikat} · Status {liveSupervisiEval.statusModul}
                    </span>
                  </p>
                  <p className="text-slate-600">
                    Tindak Lanjut: {liveSupervisiEval.rekomendasiTindakLanjut}
                  </p>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 bg-[#046c4e] hover:bg-[#057a55] text-white font-bold px-5 py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Simpan Hasil Telaah Supervisi</span>
                </button>
              </div>
            </form>

            {/* Riwayat Berita Acara Supervisi Akademik */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-extrabold text-slate-900">
                  Arsip Hasil Supervisi Akademik Madrasah ({supervisiList.length})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const headers = ['Tanggal', 'Mapel', 'Modul Ajar', 'Guru', 'Supervisor', 'Skor (%)', 'Predikat', 'Tindak Lanjut', 'Catatan'];
                    const rows = supervisiList.map((r) => [
                      formatTanggalModern(r.tanggal),
                      r.mapel,
                      r.judulModul,
                      r.guru,
                      r.supervisor,
                      r.nilaiAkhirPersen,
                      r.predikat,
                      r.rekomendasiTindakLanjut,
                      r.catatan,
                    ]);
                    downloadFile(
                      `Arsip_Supervisi_Akademik_MTsS_Nurrosyidiyah_${todayIsoDate()}.csv`,
                      generateCsvContent(headers, rows),
                      'text/csv;charset=utf-8;'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Unduh Laporan Supervisi CSV</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {supervisiList.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono-tabular text-slate-500">
                        {formatTanggalModern(rec.tanggal)} · {rec.mapel} · Guru: {rec.guru} · Supervisor: {rec.supervisor}
                      </div>
                      <p className="font-extrabold text-slate-900">{rec.judulModul}</p>
                      <p className="text-slate-600">{rec.catatan}</p>
                      <p className="text-[11px] text-[#046c4e] font-semibold">
                        Tindak Lanjut: {rec.rekomendasiTindakLanjut}
                      </p>
                    </div>
                    <div className="text-left sm:text-right font-mono-tabular shrink-0">
                      <div className="text-lg font-extrabold text-[#046c4e]">{rec.nilaiAkhirPersen}%</div>
                      <div className="text-[11px] font-bold text-slate-700">{rec.predikat}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================= MODAL PREVIEW & CETAK MODUL AJAR BERKOP RESMI ================= */}
      {selectedModulDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail Modul Ajar ${selectedModulDetail.kode}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedModulDetail(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="no-print flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-mono-tabular font-bold text-[#046c4e]">
                  {selectedModulDetail.kode} · {selectedModulDetail.fase} · Kelas{' '}
                  {selectedModulDetail.tingkat}
                </p>
                <h3 className="text-base font-extrabold text-slate-900">
                  Pratinjau Dokumen Siap Cetak Supervisi
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedModulDetail(null)}
                  aria-label="Tutup pratinjau modul ajar"
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Official MTsS Nurrosyidiyah Letterhead */}
            <div className="border-b-2 border-slate-800 pb-3">
              <img
                src="/assets/aistudio/kopsurat_8c90e0b7.png"
                alt="Kop Surat Resmi MTsS Nurrosyidiyah Kota Bogor"
                className="w-full max-h-28 object-contain mx-auto"
              />
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-slate-800">
              <div className="text-center space-y-1">
                <h4 className="text-base sm:text-lg font-extrabold text-slate-900 uppercase">
                  MODUL AJAR KURIKULUM MERDEKA &amp; PANCA CINTA
                </h4>
                <p className="text-xs text-slate-600">{selectedModulDetail.regulasiAcuan}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500">Mata Pelajaran:</span>{' '}
                  <strong>{selectedModulDetail.mapel}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Penyusun:</span>{' '}
                  <strong>{selectedModulDetail.penyusun}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Fase / Kelas / Semester:</span>{' '}
                  <strong>
                    {selectedModulDetail.fase} · Kelas {selectedModulDetail.tingkat} ·{' '}
                    {selectedModulDetail.semester}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Alokasi Waktu:</span>{' '}
                  <strong className="font-mono-tabular">
                    {selectedModulDetail.alokasiJP} JP ({selectedModulDetail.pertemuan} Pertemuan)
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Pilar Panca Cinta Utama:</span>{' '}
                  <strong className="text-[#046c4e]">{selectedModulDetail.pancaCintaUtama}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Profil P5PPRA:</span>{' '}
                  <strong>{selectedModulDetail.nilaiRahmatanLilAlamin}</strong>
                </div>
              </div>

              <div className="space-y-1.5">
                <h5 className="font-extrabold text-slate-900">A. Capaian &amp; Tujuan Pembelajaran</h5>
                <p className="text-xs leading-relaxed text-slate-700">
                  <strong>CP:</strong> {selectedModulDetail.capaianPembelajaran}
                </p>
                <ul className="list-disc pl-5 text-xs space-y-1 text-slate-700">
                  {selectedModulDetail.tujuanPembelajaran.map((tp, idx) => (
                    <li key={idx}>{tp}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5 p-3.5 rounded-xl bg-[#f3faf7] border border-emerald-200">
                <h5 className="font-extrabold text-[#046c4e]">
                  B. Pemantik Emosional &amp; Insersi Nilai Panca Cinta
                </h5>
                <p className="text-xs leading-relaxed text-slate-800">
                  {selectedModulDetail.pemantikEmosional}
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <h5 className="font-extrabold text-slate-900 text-sm">C. Langkah Pembelajaran</h5>
                <p>
                  <strong>1. Pendahuluan:</strong> {selectedModulDetail.langkah.pendahuluan}
                </p>
                <p>
                  <strong>2. Kegiatan Inti:</strong> {selectedModulDetail.langkah.inti}
                </p>
                <p>
                  <strong>3. Penutup &amp; Refleksi:</strong> {selectedModulDetail.langkah.penutup}
                </p>
                <p>
                  <strong>4. Diferensiasi:</strong> {selectedModulDetail.diferensiasi}
                </p>
              </div>

              <div className="space-y-1.5 text-xs">
                <h5 className="font-extrabold text-slate-900 text-sm">D. Asesmen &amp; LKPD</h5>
                <p>
                  <strong>Asesmen Formatif:</strong> {selectedModulDetail.asesmenFormatif}
                </p>
                <p>
                  <strong>Asesmen Sumatif:</strong> {selectedModulDetail.asesmenSumatif}
                </p>
                <p>
                  <strong>Ringkasan LKPD:</strong> {selectedModulDetail.lkpdRingkas}
                </p>
              </div>

              <div className="pt-6 grid grid-cols-2 gap-6 text-xs text-center border-t border-slate-200">
                <div>
                  <p>Mengetahui,</p>
                  <p className="font-bold">Kepala MTsS Nurrosyidiyah</p>
                  <div className="h-12" />
                  <p className="font-extrabold underline">{profil.namaKamad}</p>
                  <p className="font-mono-tabular text-[11px]">NIP. {profil.nipKamad}</p>
                </div>
                <div>
                  <p>Kota Bogor, {formatTanggalPanjang(selectedModulDetail.tanggalDiperbarui)}</p>
                  <p className="font-bold">Guru Mata Pelajaran</p>
                  <div className="h-12" />
                  <p className="font-extrabold underline">{selectedModulDetail.penyusun}</p>
                  <p className="text-[11px]">
                    Status Supervisi: {selectedModulDetail.statusSupervisi}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
