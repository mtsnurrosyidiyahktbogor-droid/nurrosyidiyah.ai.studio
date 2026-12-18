import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookCheck,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  FileCheck2,
  Flag,
  HelpCircle,
  KeyRound,
  Laptop,
  PlayCircle,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  MAPEL_MTS_RESMI,
  REFERENSI_JUKNIS_KEMENAG,
} from '../data/cbtSeedData';
import {
  HasilUjianCBT,
  JawabanPesertaItem,
  JenisAsesmen,
  LevelKognitif,
  PaketUjianCBT,
  PeranPengguna,
  PilarPancaCinta,
  Siswa,
  SoalCBT,
  TipeSoalCBT,
} from '../types/madrasah';
import {
  auditKemenagCompliance,
  createEmptyAnswer,
  evaluateExamSubmission,
  EvaluasiUjianCBT,
  isQuestionAnswered,
} from '../utils/cbtEngine';
import { generateCsvContent } from '../utils/analytics';
import {
  formatTanggalModern,
  formatTanggalWaktuModern,
  nowModernTimestamp,
  todayIsoDate,
} from '../utils/dateFormat';

interface CbtGuruModuleProps {
  activeRole: PeranPengguna;
  activeUserNama: string;
  siswa: Siswa[];
  soals: SoalCBT[];
  pakets: PaketUjianCBT[];
  hasilList: HasilUjianCBT[];
  onAddSoal: (soal: Omit<SoalCBT, 'id'>) => void;
  onDeleteSoal: (id: string) => void;
  onAddPaket: (paket: Omit<PaketUjianCBT, 'id'>) => void;
  onTogglePaketStatus: (id: string) => void;
  onSaveHasil: (hasil: Omit<HasilUjianCBT, 'id'>) => void;
  onSyncHasilRDM: (hasilId: string) => void;
  onSyncAllRDM: () => void;
}

type CbtTab = 'bank-soal' | 'paket-ujian' | 'ruang-cbt' | 'rekap-nilai';

const TIPE_LABEL: Record<TipeSoalCBT, string> = {
  PG: 'Pilihan Ganda',
  PG_KOMPLEKS: 'PG Kompleks',
  BENAR_SALAH: 'Benar / Salah',
  MENJODOHKAN: 'Menjodohkan',
  ISIAN_SINGKAT: 'Isian Singkat',
  URAIAN: 'Uraian',
};

const LEVEL_LABEL: Record<LevelKognitif, string> = {
  L1: 'L1 · Pengetahuan (C1–C2)',
  L2: 'L2 · Aplikasi (C3)',
  L3: 'L3 · HOTS / Penalaran (C4–C6)',
};

const PILAR_OPTIONS: PilarPancaCinta[] = [
  '1. Cinta Allah & Rasul-Nya',
  '2. Cinta Ilmu Pengetahuan',
  '3. Cinta Lingkungan',
  '4. Cinta Diri & Sesama',
  '5. Cinta Tanah Air',
];

function formatTimer(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CbtGuruModule: React.FC<CbtGuruModuleProps> = ({
  activeRole,
  activeUserNama,
  siswa,
  soals,
  pakets,
  hasilList,
  onAddSoal,
  onDeleteSoal,
  onAddPaket,
  onTogglePaketStatus,
  onSaveHasil,
  onSyncHasilRDM,
  onSyncAllRDM,
}) => {
  const [tab, setTab] = useState<CbtTab>('bank-soal');
  const [notice, setNotice] = useState<string | null>(null);
  const [showJuknisDrawer, setShowJuknisDrawer] = useState(false);

  const canManage = activeRole === 'Guru' || activeRole === 'Operator' || activeRole === 'Kepala Madrasah';

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  // Bank Soal Filters
  const [filterJenis, setFilterJenis] = useState<'Semua' | JenisAsesmen>('Semua');
  const [filterMapel, setFilterMapel] = useState('');
  const [filterTingkat, setFilterTingkat] = useState<'Semua' | 'VII' | 'VIII' | 'IX'>('Semua');
  const [filterTipe, setFilterTipe] = useState<'Semua' | TipeSoalCBT>('Semua');
  const [filterLevel, setFilterLevel] = useState<'Semua' | LevelKognitif>('Semua');
  const [cariSoal, setCariSoal] = useState('');
  const [expandedSoalIds, setExpandedSoalIds] = useState<Record<string, boolean>>({});

  // Add Soal Form State
  const [showAddSoalForm, setShowAddSoalForm] = useState(false);
  const [fMapel, setFMapel] = useState("Al-Qur'an Hadis");
  const [fTingkat, setFTingkat] = useState<'VII' | 'VIII' | 'IX'>('IX');
  const [fJenis, setFJenis] = useState<JenisAsesmen>('AM');
  const [fTipe, setFTipe] = useState<TipeSoalCBT>('PG');
  const [fLevel, setFLevel] = useState<LevelKognitif>('L2');
  const [fKD, setFKD] = useState('');
  const [fReferensi, setFReferensi] = useState('KMA 450/2024 & POS AM Dirjen Pendis');
  const [fStimulus, setFStimulus] = useState('');
  const [fPertanyaan, setFPertanyaan] = useState('');
  const [fOpsiA, setFOpsiA] = useState('');
  const [fOpsiB, setFOpsiB] = useState('');
  const [fOpsiC, setFOpsiC] = useState('');
  const [fOpsiD, setFOpsiD] = useState('');
  const [fKunciPG, setFKunciPG] = useState(0);
  const [fKunciPGK, setFKunciPGK] = useState<number[]>([0, 2]);
  const [fJawabanSingkat, setFJawabanSingkat] = useState('');
  const [fKunciUraian, setFKunciUraian] = useState('');
  const [fPernyataan1, setFPernyataan1] = useState('');
  const [fBenar1, setFBenar1] = useState(true);
  const [fPernyataan2, setFPernyataan2] = useState('');
  const [fBenar2, setFBenar2] = useState(false);
  const [fPremis1, setFPremis1] = useState('');
  const [fRespon1, setFRespon1] = useState('');
  const [fPremis2, setFPremis2] = useState('');
  const [fRespon2, setFRespon2] = useState('');
  const [fPembahasan, setFPembahasan] = useState('');
  const [fPilar, setFPilar] = useState<PilarPancaCinta>('2. Cinta Ilmu Pengetahuan');
  const [fBobot, setFBobot] = useState(10);

  // Add Paket Ujian State
  const [showAddPaket, setShowAddPaket] = useState(false);
  const [pJudul, setPJudul] = useState('');
  const [pJenis, setPJenis] = useState<JenisAsesmen>('PAS');
  const [pMapel, setPMapel] = useState('Fikih');
  const [pTingkat, setPTingkat] = useState<'VII' | 'VIII' | 'IX'>('VIII');
  const [pDurasi, setPDurasi] = useState(45);
  const [pTanggal, setPTanggal] = useState(() => todayIsoDate());
  const [pKkm, setPKkm] = useState(75);
  const [pAcak, setPAcak] = useState(false);
  const [pSelectedSoalIds, setPSelectedSoalIds] = useState<string[]>([]);

  // Exam Runner State (Komputer & Ponsel)
  const [selectedPaketId, setSelectedPaketId] = useState<string>(pakets[0]?.id ?? '');
  const [tokenInput, setTokenInput] = useState('');
  const [pesertaNama, setPesertaNama] = useState(siswa[0]?.nama ?? 'MUHAMMAD RIZKI RAMADHAN');
  const [pesertaKelas, setPesertaKelas] = useState(siswa[0]?.kelas ?? 'IX-A');
  const [examRunning, setExamRunning] = useState(false);
  const [examSoals, setExamSoals] = useState<SoalCBT[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [responses, setResponses] = useState<Record<string, JawabanPesertaItem>>({});
  const [raguMap, setRaguMap] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(3600);
  const [totalDurationSec, setTotalDurationSec] = useState(3600);
  const [examEvaluation, setExamEvaluation] = useState<EvaluasiUjianCBT | null>(null);

  // Rekap Nilai Filter
  const [filterHasilJenis, setFilterHasilJenis] = useState<'Semua' | JenisAsesmen>('Semua');
  const [cariHasil, setCariHasil] = useState('');

  const compliance = useMemo(() => auditKemenagCompliance(soals), [soals]);

  const filteredSoals = useMemo(() => {
    const q = cariSoal.trim().toLowerCase();
    return soals.filter((s) => {
      if (filterJenis !== 'Semua' && s.jenisUjian !== filterJenis) return false;
      if (filterMapel && s.mapel !== filterMapel) return false;
      if (filterTingkat !== 'Semua' && s.tingkat !== filterTingkat) return false;
      if (filterTipe !== 'Semua' && s.tipeSoal !== filterTipe) return false;
      if (filterLevel !== 'Semua' && s.levelKognitif !== filterLevel) return false;
      if (
        q &&
        !`${s.kode} ${s.mapel} ${s.pertanyaan} ${s.kompetensiDasar}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [soals, filterJenis, filterMapel, filterTingkat, filterTipe, filterLevel, cariSoal]);

  const filteredHasil = useMemo(() => {
    const q = cariHasil.trim().toLowerCase();
    return hasilList.filter((h) => {
      if (filterHasilJenis !== 'Semua' && h.jenis !== filterHasilJenis) return false;
      if (q && !`${h.namaPeserta} ${h.kelas} ${h.mapel} ${h.judulUjian}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [hasilList, filterHasilJenis, cariHasil]);

  const rekapStats = useMemo(() => {
    if (hasilList.length === 0) return { rata: 0, tuntas: 0, tersinkron: 0 };
    const rata = Math.round(hasilList.reduce((acc, h) => acc + h.skorAkhir, 0) / hasilList.length);
    const tuntas = Math.round(
      (hasilList.filter((h) => h.lulusKKM).length / hasilList.length) * 100
    );
    const tersinkron = hasilList.filter((h) => h.statusSinkronRDM).length;
    return { rata, tuntas, tersinkron };
  }, [hasilList]);

  useEffect(() => {
    if (!examRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [examRunning]);

  const handleSubmitNewSoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fPertanyaan.trim() || !fKD.trim()) return;
    const mapelMeta = MAPEL_MTS_RESMI.find((m) => m.nama === fMapel);
    const kodePrefix = fJenis;
    const kodeMapel = fMapel.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, '');
    const kode = `${kodePrefix}-${kodeMapel}-${String(soals.length + 1).padStart(2, '0')}`;

    const base: Omit<SoalCBT, 'id'> = {
      kode,
      mapel: fMapel,
      kelompok: mapelMeta?.kelompok ?? 'Umum & Sains',
      tingkat: fTingkat,
      jenisUjian: fJenis,
      tipeSoal: fTipe,
      levelKognitif: fLevel,
      kompetensiDasar: fKD.trim(),
      referensiJuknis: fReferensi.trim() || 'POS AM Dirjen Pendis & KMA 450/2024',
      stimulus: fStimulus.trim() || undefined,
      pertanyaan: fPertanyaan.trim(),
      bobot: Math.max(5, Number(fBobot) || 10),
      pembahasan:
        fPembahasan.trim() ||
        'Disusun mengacu pada kisi-kisi standar Kementerian Agama RI & Kurikulum Panca Cinta.',
      pilarPancaCinta: fPilar,
      pembuat: activeUserNama,
    };

    if (fTipe === 'PG') {
      base.opsi = [
        fOpsiA.trim() || 'Pilihan A',
        fOpsiB.trim() || 'Pilihan B',
        fOpsiC.trim() || 'Pilihan C',
        fOpsiD.trim() || 'Pilihan D',
      ];
      base.jawabanPG = fKunciPG;
    } else if (fTipe === 'PG_KOMPLEKS') {
      base.opsi = [
        fOpsiA.trim() || 'Pernyataan 1',
        fOpsiB.trim() || 'Pernyataan 2',
        fOpsiC.trim() || 'Pernyataan 3',
        fOpsiD.trim() || 'Pernyataan 4',
      ];
      base.jawabanPGKompleks = fKunciPGK.length > 0 ? fKunciPGK : [0];
    } else if (fTipe === 'BENAR_SALAH') {
      base.pernyataanBS = [
        { teks: fPernyataan1.trim() || 'Pernyataan 1 sesuai materi MTs Kemenag', benar: fBenar1 },
        { teks: fPernyataan2.trim() || 'Pernyataan 2 untuk evaluasi konsep', benar: fBenar2 },
      ];
    } else if (fTipe === 'MENJODOHKAN') {
      base.pasanganMenjodohkan = [
        { premis: fPremis1.trim() || 'Konsep / Istilah A', respon: fRespon1.trim() || 'Pasangan A' },
        { premis: fPremis2.trim() || 'Konsep / Istilah B', respon: fRespon2.trim() || 'Pasangan B' },
      ];
    } else if (fTipe === 'ISIAN_SINGKAT') {
      base.jawabanSingkat = fJawabanSingkat.trim() || 'Jawaban';
    } else if (fTipe === 'URAIAN') {
      base.kunciUraian = fKunciUraian.trim() || 'Rubrik penskoran uraian analisis.';
    }

    onAddSoal(base);
    setFPertanyaan('');
    setFKD('');
    setFStimulus('');
    setFPembahasan('');
    setShowAddSoalForm(false);
    notify(`Soal ${kode} (${TIPE_LABEL[fTipe]}) berhasil ditambahkan ke Bank Soal.`);
  };

  const handleExportBankJson = () => {
    const payload = {
      madrasah: 'MTsS Nurrosyidiyah Kota Bogor',
      nsm: '121232710022',
      standar: 'POS Asesmen Madrasah & KMA 450/2024 Kemenag RI',
      exportedAt: nowModernTimestamp(),
      totalSoal: filteredSoals.length,
      butirSoal: filteredSoals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bank_Soal_CBT_MTsS_Nurrosyidiyah_${todayIsoDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Bank Soal & Kisi-Kisi Kemenag berhasil diekspor (JSON).');
  };

  const handleSubmitNewPaket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pJudul.trim()) return;
    const pickedIds =
      pSelectedSoalIds.length > 0
        ? pSelectedSoalIds
        : soals.filter((s) => s.jenisUjian === pJenis || s.tingkat === pTingkat).slice(0, 4).map((s) => s.id);
    const token = `${pJenis}${pTingkat.length}${Math.random().toString(36).substring(2, 5).toUpperCase()}`.slice(0, 6);

    onAddPaket({
      kodeToken: token,
      judul: pJudul.trim(),
      jenis: pJenis,
      mapel: pMapel,
      tingkat: pTingkat,
      durasiMenit: Number(pDurasi) || 45,
      tanggalPelaksanaan: pTanggal,
      status: 'Aktif',
      acakSoal: pAcak,
      kkm: Number(pKkm) || 75,
      soalIds: pickedIds.length > 0 ? pickedIds : soals.slice(0, 4).map((s) => s.id),
      pengampu: activeUserNama,
    });
    setPJudul('');
    setPSelectedSoalIds([]);
    setShowAddPaket(false);
    notify(`Paket ${pJenis} berhasil dibuat dengan token ${token}.`);
  };

  const startExamSession = (paket: PaketUjianCBT, bypassToken = false) => {
    if (!bypassToken && tokenInput.trim() && tokenInput.trim().toUpperCase() !== paket.kodeToken.toUpperCase()) {
      notify(`Token ujian tidak sesuai. Token untuk paket ini adalah ${paket.kodeToken}.`);
      return;
    }
    const list = paket.soalIds
      .map((id) => soals.find((s) => s.id === id))
      .filter((x): x is SoalCBT => Boolean(x));

    const ordered = paket.acakSoal ? [...list].sort(() => Math.random() - 0.5) : list;
    if (ordered.length === 0) {
      notify('Paket ujian belum memiliki butir soal.');
      return;
    }

    const initialAns: Record<string, JawabanPesertaItem> = {};
    for (const s of ordered) {
      initialAns[s.id] = createEmptyAnswer(s);
    }

    const durasiSec = paket.durasiMenit * 60;
    setSelectedPaketId(paket.id);
    setExamSoals(ordered);
    setResponses(initialAns);
    setRaguMap({});
    setCurrentIdx(0);
    setSecondsLeft(durasiSec);
    setTotalDurationSec(durasiSec);
    setExamEvaluation(null);
    setExamRunning(true);
    setTab('ruang-cbt');
  };

  const finishExamSession = () => {
    const paket = pakets.find((p) => p.id === selectedPaketId);
    if (!paket) return;
    const evalResult = evaluateExamSubmission(examSoals, responses);
    const elapsed = Math.max(15, totalDurationSec - secondsLeft);
    setExamEvaluation(evalResult);
    setExamRunning(false);

    onSaveHasil({
      paketId: paket.id,
      judulUjian: paket.judul,
      jenis: paket.jenis,
      mapel: paket.mapel,
      tingkat: paket.tingkat,
      namaPeserta: pesertaNama.trim() || 'PESERTA SIMULASI',
      kelas: pesertaKelas,
      skorAkhir: evalResult.skorAkhir,
      jumlahBenar: evalResult.jumlahBenar,
      totalSoal: evalResult.totalSoal,
      lulusKKM: evalResult.skorAkhir >= paket.kkm,
      durasiDetik: elapsed,
      waktuSelesai: nowModernTimestamp(),
      statusSinkronRDM: false,
      perluKoreksiUraian: evalResult.perluKoreksiUraian,
    });
    notify(`Ujian selesai! Skor akhir: ${evalResult.skorAkhir} (${evalResult.skorAkhir >= paket.kkm ? 'Tuntas KKM' : 'Remedial'}).`);
  };

  const handleExportHasilCsv = () => {
    const headers = ['Nama Peserta', 'Kelas', 'Jenis Ujian', 'Mata Pelajaran', 'Skor Akhir', 'Benar', 'Total Soal', 'Status KKM', 'Sinkron RDM', 'Waktu Selesai'];
    const rows = filteredHasil.map((h) => [
      h.namaPeserta,
      h.kelas,
      h.jenis,
      h.mapel,
      h.skorAkhir,
      h.jumlahBenar,
      h.totalSoal,
      h.lulusKKM ? 'Tuntas KKM' : 'Perlu Remedial',
      h.statusSinkronRDM ? 'Tersinkron' : 'Belum',
      formatTanggalWaktuModern(h.waktuSelesai),
    ]);
    const csv = generateCsvContent(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekap_Nilai_CBT_MTsS_Nurrosyidiyah_${todayIsoDate()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Rekap nilai CBT AM/PTS/PAS berhasil diunduh (CSV).');
  };

  const activePaket = pakets.find((p) => p.id === selectedPaketId) ?? pakets[0];
  const currentSoal = examSoals[currentIdx];

  return (
    <div className="space-y-6">
      {notice && (
        <div
          role="status"
          className="px-4 py-3 text-sm font-medium text-[#046c4e] bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2"
        >
          <span>{notice}</span>
        </div>
      )}

      {/* Banner Kepatuhan Juknis Kemenag RI + Mode Komputer/Ponsel */}
      {!examRunning && (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-[#046c4e] border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Juknis POS AM &amp; KMA 450/2024 Kemenag RI
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                  <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
                  <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                  Siap Komputer &amp; Ponsel
                </span>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 pt-1">
                Bank Soal Digital &amp; Ujian CBT Terpadu (AM, PTS, PAS) — MTsS Nurrosyidiyah
              </h2>
              <p className="text-xs text-slate-600">
                Mendukung 6 bentuk soal standar AKM/POS AM Kemenag, komposisi kognitif HOTS L1–L3, token ujian, koreksi otomatis, dan sinkronisasi nilai ke RDM.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="text-slate-500">Variasi Tipe AKM</div>
                <div className="font-mono-tabular font-extrabold text-[#046c4e]">
                  {compliance.jumlahVariasiTipe}/6 Bentuk Soal
                </div>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="text-slate-500">Proporsi HOTS (L3)</div>
                <div className="font-mono-tabular font-extrabold text-[#046c4e]">
                  {compliance.persenHOTS}% ({compliance.memenuhiHOTS ? 'Memenuhi ≥20%' : 'Perlu Tambah'})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowJuknisDrawer((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold rounded-xl border border-emerald-200 bg-[#f3faf7] text-[#046c4e] hover:bg-emerald-100 transition cursor-pointer"
              >
                <BookCheck className="w-4 h-4" aria-hidden="true" />
                <span>{showJuknisDrawer ? 'Tutup Juknis' : 'Referensi Juknis Kemenag'}</span>
              </button>
            </div>
          </div>

          {/* Referensi Juknis Kemenag Drawer */}
          {showJuknisDrawer && (
            <div className="bg-emerald-950 text-white rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {REFERENSI_JUKNIS_KEMENAG.map((ref) => (
                <div
                  key={ref.kode}
                  className="bg-white/10 border border-white/15 rounded-xl p-4 space-y-1.5"
                >
                  <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                    {ref.kode}
                  </span>
                  <h3 className="text-xs font-extrabold leading-snug">{ref.judul}</h3>
                  <p className="text-[11px] text-emerald-100 leading-relaxed">{ref.ringkasan}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist" aria-label="Menu modul Bank Soal dan CBT">
        {[
          { id: 'bank-soal', label: `Bank Soal Digital (${soals.length})`, icon: <BookOpen className="w-4 h-4" /> },
          { id: 'paket-ujian', label: `Jadwal & Paket AM/PTS/PAS (${pakets.length})`, icon: <ClipboardCheck className="w-4 h-4" /> },
          { id: 'ruang-cbt', label: examRunning ? 'Ujian Berlangsung (CBT)' : 'Ruang Ujian CBT (PC/HP)', icon: <Laptop className="w-4 h-4" /> },
          { id: 'rekap-nilai', label: `Rekap Nilai & Sinkron RDM (${hasilList.length})`, icon: <Award className="w-4 h-4" /> },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id as CbtTab)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer ${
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

      {/* TAB 1: BANK SOAL DIGITAL KEMENAG RI */}
      {tab === 'bank-soal' && (
        <div className="space-y-5">
          {/* Action & Filter Toolbar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Repositori Soal Berbasis Kisi-Kisi MTs Kemenag RI
                </h3>
                <p className="text-xs text-slate-500">
                  {compliance.catatan.join(' · ')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportBankJson}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ekspor Kisi-Kisi JSON</span>
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setShowAddSoalForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl transition cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showAddSoalForm ? 'Tutup Form Soal' : '+ Susun Butir Soal Baru'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
              <div className="relative lg:col-span-2">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={cariSoal}
                  onChange={(e) => setCariSoal(e.target.value)}
                  placeholder="Cari kode, materi, KD, atau soal..."
                  aria-label="Cari soal di bank soal"
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <select
                aria-label="Filter jenis ujian"
                value={filterJenis}
                onChange={(e) => setFilterJenis(e.target.value as 'Semua' | JenisAsesmen)}
                className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="Semua">Semua Jenis (AM/PAS/PTS)</option>
                <option value="AM">Asesmen Madrasah (AM)</option>
                <option value="PAS">Penilaian Akhir Semester (PAS)</option>
                <option value="PTS">Penilaian Tengah Semester (PTS)</option>
              </select>
              <select
                aria-label="Filter mata pelajaran"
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
                aria-label="Filter tipe soal"
                value={filterTipe}
                onChange={(e) => setFilterTipe(e.target.value as 'Semua' | TipeSoalCBT)}
                className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="Semua">Semua Bentuk Soal (6)</option>
                {(Object.keys(TIPE_LABEL) as TipeSoalCBT[]).map((t) => (
                  <option key={t} value={t}>
                    {TIPE_LABEL[t]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter tingkat kelas"
                value={filterTingkat}
                onChange={(e) => setFilterTingkat(e.target.value as 'Semua' | 'VII' | 'VIII' | 'IX')}
                className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="Semua">Kelas VII – IX</option>
                <option value="VII">Kelas VII</option>
                <option value="VIII">Kelas VIII</option>
                <option value="IX">Kelas IX (AM)</option>
              </select>
            </div>
          </div>

          {/* Form Susun Soal Baru */}
          {showAddSoalForm && canManage && (
            <form
              onSubmit={handleSubmitNewSoal}
              className="bg-white border-2 border-emerald-200 rounded-2xl p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-[#046c4e]">
                  Penyusunan Butir Soal Baru (Sesuai POS AM &amp; HOTS Kemenag RI)
                </h4>
                <span className="text-[11px] text-slate-500">Pembuat: {activeUserNama}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label htmlFor="cbt-f-mapel" className="block font-semibold text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    id="cbt-f-mapel"
                    value={fMapel}
                    onChange={(e) => setFMapel(e.target.value)}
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
                  <label htmlFor="cbt-f-jenis" className="block font-semibold text-slate-700 mb-1">
                    Jenis Asesmen
                  </label>
                  <select
                    id="cbt-f-jenis"
                    value={fJenis}
                    onChange={(e) => setFJenis(e.target.value as JenisAsesmen)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="AM">Asesmen Madrasah (AM)</option>
                    <option value="PAS">PAS (Akhir Semester)</option>
                    <option value="PTS">PTS (Tengah Semester)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cbt-f-tingkat" className="block font-semibold text-slate-700 mb-1">
                    Tingkat Kelas
                  </label>
                  <select
                    id="cbt-f-tingkat"
                    value={fTingkat}
                    onChange={(e) => setFTingkat(e.target.value as 'VII' | 'VIII' | 'IX')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="VII">Kelas VII</option>
                    <option value="VIII">Kelas VIII</option>
                    <option value="IX">Kelas IX</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cbt-f-tipe" className="block font-semibold text-slate-700 mb-1">
                    Bentuk Soal (POS AM)
                  </label>
                  <select
                    id="cbt-f-tipe"
                    value={fTipe}
                    onChange={(e) => setFTipe(e.target.value as TipeSoalCBT)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {(Object.keys(TIPE_LABEL) as TipeSoalCBT[]).map((t) => (
                      <option key={t} value={t}>
                        {TIPE_LABEL[t]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cbt-f-level" className="block font-semibold text-slate-700 mb-1">
                    Level Kognitif
                  </label>
                  <select
                    id="cbt-f-level"
                    value={fLevel}
                    onChange={(e) => setFLevel(e.target.value as LevelKognitif)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="L1">L1 (Pemahaman C1–C2)</option>
                    <option value="L2">L2 (Aplikasi C3)</option>
                    <option value="L3">L3 (HOTS C4–C6)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cbt-f-kd" className="block font-semibold text-slate-700 mb-1">
                    Kompetensi Dasar / Tujuan Pembelajaran *
                  </label>
                  <input
                    id="cbt-f-kd"
                    required
                    value={fKD}
                    onChange={(e) => setFKD(e.target.value)}
                    placeholder="Contoh: Menganalisis hikmah zakat mal dalam kehidupan sosial"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="cbt-f-ref" className="block font-semibold text-slate-700 mb-1">
                    Referensi Juknis Kemenag RI
                  </label>
                  <input
                    id="cbt-f-ref"
                    value={fReferensi}
                    onChange={(e) => setFReferensi(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cbt-f-stim" className="block font-semibold text-slate-700 mb-1">
                  Stimulus AKM / Konteks Wacana / Ayat / Kasus (Opsional)
                </label>
                <textarea
                  id="cbt-f-stim"
                  rows={2}
                  value={fStimulus}
                  onChange={(e) => setFStimulus(e.target.value)}
                  placeholder="Tuliskan bacaan, data numerik, atau kutipan dalil sebagai stimulus HOTS..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label htmlFor="cbt-f-tanya" className="block font-semibold text-slate-700 mb-1">
                  Pokok Pertanyaan / Instruksi Soal *
                </label>
                <textarea
                  id="cbt-f-tanya"
                  required
                  rows={2}
                  value={fPertanyaan}
                  onChange={(e) => setFPertanyaan(e.target.value)}
                  placeholder="Rumuskan pertanyaan yang jelas dan tidak ambigu..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              {/* Dynamic Answer Key Builder per Tipe */}
              {(fTipe === 'PG' || fTipe === 'PG_KOMPLEKS') && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                  <p className="font-bold text-slate-700">
                    Opsi Jawaban &amp; Kunci ({fTipe === 'PG' ? 'Pilih 1 Kunci' : 'Centang Lebih dari 1 Kunci'})
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {[
                      { label: 'Opsi A', val: fOpsiA, set: setFOpsiA, idx: 0 },
                      { label: 'Opsi B', val: fOpsiB, set: setFOpsiB, idx: 1 },
                      { label: 'Opsi C', val: fOpsiC, set: setFOpsiC, idx: 2 },
                      { label: 'Opsi D', val: fOpsiD, set: setFOpsiD, idx: 3 },
                    ].map((op) => (
                      <div key={op.idx} className="flex items-center gap-2">
                        {fTipe === 'PG' ? (
                          <input
                            type="radio"
                            name="kunci-pg"
                            checked={fKunciPG === op.idx}
                            onChange={() => setFKunciPG(op.idx)}
                            aria-label={`Tandai ${op.label} sebagai jawaban benar`}
                          />
                        ) : (
                          <input
                            type="checkbox"
                            checked={fKunciPGK.includes(op.idx)}
                            onChange={() =>
                              setFKunciPGK((prev) =>
                                prev.includes(op.idx)
                                  ? prev.filter((x) => x !== op.idx)
                                  : [...prev, op.idx]
                              )
                            }
                            aria-label={`Tandai ${op.label} dalam kunci PG Kompleks`}
                          />
                        )}
                        <input
                          value={op.val}
                          onChange={(e) => op.set(e.target.value)}
                          placeholder={`${op.label}...`}
                          className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {fTipe === 'BENAR_SALAH' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                  <p className="font-bold text-slate-700">Daftar Pernyataan Benar / Salah</p>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      value={fPernyataan1}
                      onChange={(e) => setFPernyataan1(e.target.value)}
                      placeholder="Pernyataan 1..."
                      className="sm:col-span-3 px-3 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <select
                      value={fBenar1 ? 'B' : 'S'}
                      onChange={(e) => setFBenar1(e.target.value === 'B')}
                      className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="B">Benar</option>
                      <option value="S">Salah</option>
                    </select>
                    <input
                      value={fPernyataan2}
                      onChange={(e) => setFPernyataan2(e.target.value)}
                      placeholder="Pernyataan 2..."
                      className="sm:col-span-3 px-3 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <select
                      value={fBenar2 ? 'B' : 'S'}
                      onChange={(e) => setFBenar2(e.target.value === 'B')}
                      className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="B">Benar</option>
                      <option value="S">Salah</option>
                    </select>
                  </div>
                </div>
              )}

              {fTipe === 'MENJODOHKAN' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                  <p className="font-bold text-slate-700">Pasangan Premis &amp; Respon Tepat</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={fPremis1}
                      onChange={(e) => setFPremis1(e.target.value)}
                      placeholder="Premis 1 (Kolom Kiri)"
                      className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <input
                      value={fRespon1}
                      onChange={(e) => setFRespon1(e.target.value)}
                      placeholder="Pasangan Tepat 1 (Kolom Kanan)"
                      className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <input
                      value={fPremis2}
                      onChange={(e) => setFPremis2(e.target.value)}
                      placeholder="Premis 2 (Kolom Kiri)"
                      className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                    <input
                      value={fRespon2}
                      onChange={(e) => setFRespon2(e.target.value)}
                      placeholder="Pasangan Tepat 2 (Kolom Kanan)"
                      className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                </div>
              )}

              {fTipe === 'ISIAN_SINGKAT' && (
                <div>
                  <label htmlFor="cbt-f-isian" className="block font-semibold text-slate-700 mb-1">
                    Kunci Jawaban Singkat (Eksak)
                  </label>
                  <input
                    id="cbt-f-isian"
                    value={fJawabanSingkat}
                    onChange={(e) => setFJawabanSingkat(e.target.value)}
                    placeholder="Contoh: 81 atau Kelvin"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              )}

              {fTipe === 'URAIAN' && (
                <div>
                  <label htmlFor="cbt-f-uraian" className="block font-semibold text-slate-700 mb-1">
                    Pedoman Penskoran / Kata Kunci Uraian
                  </label>
                  <textarea
                    id="cbt-f-uraian"
                    rows={2}
                    value={fKunciUraian}
                    onChange={(e) => setFKunciUraian(e.target.value)}
                    placeholder="Tuliskan poin jawaban dan kata kunci penilaian uraian..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label htmlFor="cbt-f-bahas" className="block font-semibold text-slate-700 mb-1">
                    Pembahasan Akademik
                  </label>
                  <input
                    id="cbt-f-bahas"
                    value={fPembahasan}
                    onChange={(e) => setFPembahasan(e.target.value)}
                    placeholder="Penjelasan singkat jawaban benar untuk umpan balik siswa..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label htmlFor="cbt-f-pilar" className="block font-semibold text-slate-700 mb-1">
                      Panca Cinta
                    </label>
                    <select
                      id="cbt-f-pilar"
                      value={fPilar}
                      onChange={(e) => setFPilar(e.target.value as PilarPancaCinta)}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      {PILAR_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cbt-f-bobot" className="block font-semibold text-slate-700 mb-1">
                      Bobot
                    </label>
                    <input
                      id="cbt-f-bobot"
                      type="number"
                      min={5}
                      max={40}
                      value={fBobot}
                      onChange={(e) => setFBobot(Number(e.target.value))}
                      className="w-full px-2 py-2 border border-slate-200 rounded-xl font-mono-tabular"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSoalForm(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl cursor-pointer"
                >
                  Simpan ke Bank Soal
                </button>
              </div>
            </form>
          )}

          {/* List Bank Soal */}
          <div className="space-y-3">
            {filteredSoals.map((soal) => {
              const isExpanded = Boolean(expandedSoalIds[soal.id]);
              return (
                <div
                  key={soal.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span className="font-mono-tabular px-2 py-0.5 rounded bg-slate-900 text-white">
                        {soal.kode}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#046c4e] border border-emerald-200">
                        {soal.jenisUjian} · Kelas {soal.tingkat}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                        {TIPE_LABEL[soal.tipeSoal]}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded ${
                          soal.levelKognitif === 'L3'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {soal.levelKognitif} {soal.levelKognitif === 'L3' ? '(HOTS)' : ''}
                      </span>
                      <span className="text-slate-600 font-semibold">{soal.mapel}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSoalIds((prev) => ({
                            ...prev,
                            [soal.id]: !prev[soal.id],
                          }))
                        }
                        className="text-xs font-bold text-[#046c4e] hover:underline cursor-pointer"
                      >
                        {isExpanded ? 'Sembunyikan Kunci' : 'Lihat Kunci & Kisi-Kisi'}
                      </button>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSoal(soal.id);
                            notify(`Butir soal ${soal.kode} dihapus.`);
                          }}
                          aria-label={`Hapus soal ${soal.kode}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {soal.stimulus && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-line">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                        Stimulus AKM / Konteks
                      </span>
                      {soal.stimulus}
                    </div>
                  )}

                  <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                    {soal.pertanyaan}
                  </p>

                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-700 bg-[#f3faf7] p-3.5 rounded-xl">
                      <div>
                        <span className="font-bold text-[#046c4e]">Kompetensi Dasar / CP:</span>{' '}
                        {soal.kompetensiDasar}
                      </div>
                      <div>
                        <span className="font-bold text-[#046c4e]">Acuan Juknis:</span>{' '}
                        {soal.referensiJuknis} · <span className="font-semibold">{soal.pilarPancaCinta}</span>
                      </div>
                      {soal.opsi && (
                        <ul className="space-y-1 pl-4 list-disc">
                          {soal.opsi.map((op, i) => {
                            const isCorrect =
                              soal.tipeSoal === 'PG'
                                ? soal.jawabanPG === i
                                : soal.jawabanPGKompleks?.includes(i);
                            return (
                              <li key={i} className={isCorrect ? 'font-bold text-[#046c4e]' : ''}>
                                {String.fromCharCode(65 + i)}. {op} {isCorrect ? '✓ (Kunci)' : ''}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {soal.pernyataanBS && (
                        <ul className="space-y-1 pl-4 list-disc">
                          {soal.pernyataanBS.map((st, i) => (
                            <li key={i}>
                              {st.teks} — <strong className="text-[#046c4e]">{st.benar ? 'Benar' : 'Salah'}</strong>
                            </li>
                          ))}
                        </ul>
                      )}
                      {soal.pasanganMenjodohkan && (
                        <ul className="space-y-1 pl-4 list-disc">
                          {soal.pasanganMenjodohkan.map((pair, i) => (
                            <li key={i}>
                              {pair.premis} ↔ <strong className="text-[#046c4e]">{pair.respon}</strong>
                            </li>
                          ))}
                        </ul>
                      )}
                      {soal.jawabanSingkat && (
                        <div>
                          <span className="font-bold text-[#046c4e]">Kunci Isian Singkat:</span>{' '}
                          <span className="font-mono-tabular font-bold">{soal.jawabanSingkat}</span>
                        </div>
                      )}
                      {soal.kunciUraian && (
                        <div>
                          <span className="font-bold text-[#046c4e]">Rubrik Uraian:</span> {soal.kunciUraian}
                        </div>
                      )}
                      <div className="pt-1 text-slate-600">
                        <span className="font-bold text-slate-800">Pembahasan:</span> {soal.pembahasan}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: JADWAL & PAKET UJIAN AM / PTS / PAS */}
      {tab === 'paket-ujian' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Daftar Paket Pelaksanaan AM, PTS, dan PAS Berbasis CBT
              </h3>
              <p className="text-xs text-slate-500">
                Setiap sesi memiliki Token Ujian unik untuk akses perangkat komputer laboratorium maupun ponsel siswa.
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => setShowAddPaket((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl transition cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                <span>{showAddPaket ? 'Tutup Form Paket' : '+ Buat Paket Ujian Baru'}</span>
              </button>
            )}
          </div>

          {showAddPaket && canManage && (
            <form
              onSubmit={handleSubmitNewPaket}
              className="bg-white border-2 border-emerald-200 rounded-2xl p-5 space-y-4 text-xs"
            >
              <h4 className="text-sm font-extrabold text-[#046c4e]">
                Rakit Paket Asesmen Baru (AM / PTS / PAS)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <label htmlFor="pkt-judul" className="block font-semibold text-slate-700 mb-1">
                    Judul Sesi Ujian *
                  </label>
                  <input
                    id="pkt-judul"
                    required
                    value={pJudul}
                    onChange={(e) => setPJudul(e.target.value)}
                    placeholder="Contoh: PAS Ganjil Al-Qur'an Hadis Kelas VII"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="pkt-jenis" className="block font-semibold text-slate-700 mb-1">
                    Jenis Asesmen
                  </label>
                  <select
                    id="pkt-jenis"
                    value={pJenis}
                    onChange={(e) => setPJenis(e.target.value as JenisAsesmen)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="AM">Asesmen Madrasah (AM)</option>
                    <option value="PAS">Penilaian Akhir Semester (PAS)</option>
                    <option value="PTS">Penilaian Tengah Semester (PTS)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pkt-tingkat" className="block font-semibold text-slate-700 mb-1">
                    Tingkat
                  </label>
                  <select
                    id="pkt-tingkat"
                    value={pTingkat}
                    onChange={(e) => setPTingkat(e.target.value as 'VII' | 'VIII' | 'IX')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="VII">Kelas VII</option>
                    <option value="VIII">Kelas VIII</option>
                    <option value="IX">Kelas IX</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pkt-mapel" className="block font-semibold text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    id="pkt-mapel"
                    value={pMapel}
                    onChange={(e) => setPMapel(e.target.value)}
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
                  <label htmlFor="pkt-tgl" className="block font-semibold text-slate-700 mb-1">
                    Tanggal Pelaksanaan {pTanggal ? <span className="text-[#046c4e] font-normal">({formatTanggalModern(pTanggal)})</span> : null}
                  </label>
                  <input
                    id="pkt-tgl"
                    type="date"
                    value={pTanggal}
                    onChange={(e) => setPTanggal(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="pkt-dur" className="block font-semibold text-slate-700 mb-1">
                    Durasi (Menit)
                  </label>
                  <input
                    id="pkt-dur"
                    type="number"
                    min={10}
                    max={180}
                    value={pDurasi}
                    onChange={(e) => setPDurasi(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="pkt-kkm" className="block font-semibold text-slate-700 mb-1">
                    KKM Ketuntasan
                  </label>
                  <input
                    id="pkt-kkm"
                    type="number"
                    min={50}
                    max={95}
                    value={pKkm}
                    onChange={(e) => setPKkm(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              <div>
                <p className="font-semibold text-slate-700 mb-1.5">
                  Pilih Butir Soal dari Bank Soal ({pSelectedSoalIds.length} dipilih; kosong = otomatis pilihkan sesuai jenis/tingkat):
                </p>
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-2.5 space-y-1.5 bg-slate-50">
                  {soals.map((s) => (
                    <label key={s.id} className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pSelectedSoalIds.includes(s.id)}
                        onChange={() =>
                          setPSelectedSoalIds((prev) =>
                            prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                          )
                        }
                        className="mt-0.5"
                      />
                      <span>
                        <strong className="font-mono-tabular">{s.kode}</strong> · {s.mapel} ({TIPE_LABEL[s.tipeSoal]}) — {s.pertanyaan.slice(0, 70)}...
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pAcak}
                    onChange={(e) => setPAcak(e.target.checked)}
                  />
                  <span>Acak urutan soal per peserta (Anti-Contek)</span>
                </label>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl cursor-pointer"
                >
                  Terbitkan Paket Ujian
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pakets.map((pkt) => (
              <div
                key={pkt.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:shadow-md transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#046c4e] border border-emerald-200">
                      {pkt.jenis} · Kelas {pkt.tingkat}
                    </span>
                    <button
                      type="button"
                      onClick={() => canManage && onTogglePaketStatus(pkt.id)}
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer ${
                        pkt.status === 'Aktif'
                          ? 'bg-[#046c4e] text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {pkt.status}
                    </button>
                  </div>

                  <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                    {pkt.judul}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {pkt.mapel} · Pengampu: {pkt.pengampu} · Jadwal: {formatTanggalModern(pkt.tanggalPelaksanaan)}
                  </p>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                      <div className="text-[10px] text-slate-500">Butir Soal</div>
                      <div className="font-mono-tabular font-extrabold text-slate-900">
                        {pkt.soalIds.length} Soal
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                      <div className="text-[10px] text-slate-500">Durasi &amp; KKM</div>
                      <div className="font-mono-tabular font-extrabold text-slate-900">
                        {pkt.durasiMenit}m / {pkt.kkm}
                      </div>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-2">
                      <div className="text-[10px] text-amber-700">Token Sesi</div>
                      <div className="font-mono-tabular font-extrabold text-amber-900 flex items-center justify-center gap-1">
                        <span>{pkt.kodeToken}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(pkt.kodeToken);
                            notify(`Token ${pkt.kodeToken} disalin ke clipboard.`);
                          }}
                          aria-label={`Salin token ${pkt.kodeToken}`}
                          className="text-amber-700 hover:text-amber-950 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startExamSession(pkt, true)}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#046c4e] hover:bg-[#057a55] text-white text-xs font-bold py-2.5 px-4 rounded-xl transition cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Jalankan Ujian CBT (Komputer / Ponsel)</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: RUANG PELAKSANAAN UJIAN CBT (RESPONSIF KOMPUTER & PONSEL) */}
      {tab === 'ruang-cbt' && (
        <div>
          {!examRunning && !examEvaluation && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-2xl mx-auto space-y-5">
              <div className="text-center space-y-1.5">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-[#046c4e] flex items-center justify-center">
                  <Laptop className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Konfirmasi Peserta Ujian CBT Madrasah
                </h3>
                <p className="text-xs text-slate-500">
                  Antarmuka responsif dioptimalkan untuk layar komputer laboratorium dan ponsel peserta didik.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label htmlFor="cbt-pick-paket" className="block font-bold text-slate-700 mb-1">
                    Pilih Paket Ujian (AM / PAS / PTS)
                  </label>
                  <select
                    id="cbt-pick-paket"
                    value={selectedPaketId}
                    onChange={(e) => setSelectedPaketId(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl bg-white font-semibold"
                  >
                    {pakets.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.jenis} · Token {p.kodeToken}] {p.judul}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cbt-peserta-nama" className="block font-bold text-slate-700 mb-1">
                      Nama Peserta Didik
                    </label>
                    <input
                      id="cbt-peserta-nama"
                      value={pesertaNama}
                      onChange={(e) => setPesertaNama(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label htmlFor="cbt-peserta-kelas" className="block font-bold text-slate-700 mb-1">
                      Kelas / Rombel
                    </label>
                    <select
                      id="cbt-peserta-kelas"
                      value={pesertaKelas}
                      onChange={(e) => setPesertaKelas(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl bg-white font-mono-tabular"
                    >
                      {['VII-A', 'VII-B', 'VIII-A', 'VIII-B', 'IX-A', 'IX-B', 'IX-C'].map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="cbt-token-input" className="block font-bold text-slate-700 mb-1">
                    Token Ujian (Opsional untuk Simulasi Guru · Token aktif: {activePaket?.kodeToken})
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="cbt-token-input"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                      placeholder={activePaket?.kodeToken ?? 'AM26PA'}
                      className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl font-mono-tabular uppercase"
                    />
                  </div>
                </div>
              </div>

              {activePaket && (
                <div className="p-3.5 rounded-xl bg-[#f3faf7] border border-emerald-200 text-xs text-emerald-950 flex flex-wrap justify-between gap-2">
                  <span>Durasi: <strong>{activePaket.durasiMenit} Menit</strong></span>
                  <span>Jumlah Soal: <strong>{activePaket.soalIds.length} Butir (Multi-Tipe AKM)</strong></span>
                  <span>KKM: <strong>{activePaket.kkm}</strong></span>
                </div>
              )}

              <button
                type="button"
                onClick={() => activePaket && startExamSession(activePaket, true)}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#046c4e] hover:bg-[#057a55] text-white font-bold py-3 px-5 rounded-xl shadow-md transition cursor-pointer"
              >
                <PlayCircle className="w-5 h-5" aria-hidden="true" />
                <span>Mulai Mengerjakan Ujian CBT</span>
              </button>
            </div>
          )}

          {/* ACTIVE EXAM VIEW */}
          {examRunning && currentSoal && (
            <div className="space-y-4">
              {/* Top Bar Timer & Actions */}
              <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 sticky top-2 z-20 shadow-lg">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    {activePaket?.jenis} · {pesertaNama} ({pesertaKelas})
                  </span>
                  <h3 className="text-sm font-extrabold truncate">{activePaket?.judul}</h3>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl font-mono-tabular text-sm font-bold text-amber-300">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    <span>{formatTimer(secondsLeft)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={finishExamSession}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                  >
                    Selesaikan Ujian
                  </button>
                </div>
              </div>

              {/* Navigation Strip (Mobile & Desktop Friendly) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Navigasi Soal:</span>
                {examSoals.map((s, idx) => {
                  const answered = isQuestionAnswered(responses[s.id]);
                  const ragu = Boolean(raguMap[s.id]);
                  const active = idx === currentIdx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      aria-label={`Buka soal nomor ${idx + 1}`}
                      className={`w-9 h-9 rounded-xl font-mono-tabular text-xs font-extrabold border transition cursor-pointer ${
                        active
                          ? 'ring-2 ring-slate-900 bg-slate-900 text-white border-slate-900'
                          : ragu
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : answered
                              ? 'bg-emerald-100 text-[#046c4e] border-emerald-300'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Active Question Area */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="px-2.5 py-1 rounded-lg bg-[#046c4e] text-white font-mono-tabular">
                      Soal {currentIdx + 1} / {examSoals.length}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                      {TIPE_LABEL[currentSoal.tipeSoal]}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                      {currentSoal.mapel}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {LEVEL_LABEL[currentSoal.levelKognitif]} · Bobot {currentSoal.bobot}
                  </span>
                </div>

                {currentSoal.stimulus && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                    {currentSoal.stimulus}
                  </div>
                )}

                <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                  {currentSoal.pertanyaan}
                </p>

                {/* Interactive Inputs for ALL 6 Kemenag POS AM Question Types */}
                {currentSoal.tipeSoal === 'PG' && currentSoal.opsi && (
                  <div className="space-y-2.5">
                    {currentSoal.opsi.map((op, i) => {
                      const ans = responses[currentSoal.id];
                      const selected = ans?.tipe === 'PG' && ans.pilihan === i;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            setResponses((prev) => ({
                              ...prev,
                              [currentSoal.id]: { tipe: 'PG', pilihan: i },
                            }))
                          }
                          className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-3 transition cursor-pointer ${
                            selected
                              ? 'bg-emerald-50 border-[#046c4e] text-[#046c4e] font-bold shadow-xs'
                              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                              selected ? 'bg-[#046c4e] text-white' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="pt-0.5">{op}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {currentSoal.tipeSoal === 'PG_KOMPLEKS' && currentSoal.opsi && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-amber-700">
                      Petunjuk AKM: Pilih lebih dari satu jawaban yang paling benar.
                    </p>
                    {currentSoal.opsi.map((op, i) => {
                      const ans = responses[currentSoal.id];
                      const selectedList = ans?.tipe === 'PG_KOMPLEKS' ? ans.pilihan : [];
                      const checked = selectedList.includes(i);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            const next = checked
                              ? selectedList.filter((x) => x !== i)
                              : [...selectedList, i];
                            setResponses((prev) => ({
                              ...prev,
                              [currentSoal.id]: { tipe: 'PG_KOMPLEKS', pilihan: next },
                            }));
                          }}
                          className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-3 transition cursor-pointer ${
                            checked
                              ? 'bg-emerald-50 border-[#046c4e] text-[#046c4e] font-bold'
                              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5 ${
                              checked
                                ? 'bg-[#046c4e] border-[#046c4e] text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {checked ? '✓' : ''}
                          </span>
                          <span>{op}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {currentSoal.tipeSoal === 'BENAR_SALAH' && currentSoal.pernyataanBS && (
                  <div className="space-y-2.5">
                    {currentSoal.pernyataanBS.map((st, idx) => {
                      const ans = responses[currentSoal.id];
                      const currentVal =
                        ans?.tipe === 'BENAR_SALAH' ? ans.pilihan[idx] : null;
                      const updateBS = (val: boolean) => {
                        const existing =
                          ans?.tipe === 'BENAR_SALAH'
                            ? [...ans.pilihan]
                            : currentSoal.pernyataanBS!.map(() => null);
                        existing[idx] = val;
                        setResponses((prev) => ({
                          ...prev,
                          [currentSoal.id]: { tipe: 'BENAR_SALAH', pilihan: existing },
                        }));
                      };
                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <span className="text-slate-800 font-medium">{st.teks}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateBS(true)}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                                currentVal === true
                                  ? 'bg-[#046c4e] text-white border-[#046c4e]'
                                  : 'bg-white text-slate-700 border-slate-300'
                              }`}
                            >
                              Benar
                            </button>
                            <button
                              type="button"
                              onClick={() => updateBS(false)}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                                currentVal === false
                                  ? 'bg-red-600 text-white border-red-600'
                                  : 'bg-white text-slate-700 border-slate-300'
                              }`}
                            >
                              Salah
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {currentSoal.tipeSoal === 'MENJODOHKAN' && currentSoal.pasanganMenjodohkan && (
                  <div className="space-y-3">
                    {currentSoal.pasanganMenjodohkan.map((pair, idx) => {
                      const ans = responses[currentSoal.id];
                      const currentResp =
                        ans?.tipe === 'MENJODOHKAN' ? ans.pasangan[idx] ?? '' : '';
                      const responPool = currentSoal.pasanganMenjodohkan!.map((p) => p.respon);
                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 md:grid-cols-2 gap-3 items-center text-xs sm:text-sm"
                        >
                          <div className="font-semibold text-slate-900">{pair.premis}</div>
                          <select
                            aria-label={`Pilih pasangan untuk ${pair.premis}`}
                            value={currentResp}
                            onChange={(e) => {
                              const existing =
                                ans?.tipe === 'MENJODOHKAN'
                                  ? [...ans.pasangan]
                                  : currentSoal.pasanganMenjodohkan!.map(() => '');
                              existing[idx] = e.target.value;
                              setResponses((prev) => ({
                                ...prev,
                                [currentSoal.id]: { tipe: 'MENJODOHKAN', pasangan: existing },
                              }));
                            }}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold text-[#046c4e]"
                          >
                            <option value="">-- Pilih Pasangan Tepat --</option>
                            {responPool.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                )}

                {currentSoal.tipeSoal === 'ISIAN_SINGKAT' && (
                  <div>
                    <label htmlFor="cbt-ans-isian" className="block text-xs font-bold text-slate-700 mb-1.5">
                      Jawaban Singkat:
                    </label>
                    <input
                      id="cbt-ans-isian"
                      value={
                        responses[currentSoal.id]?.tipe === 'ISIAN_SINGKAT'
                          ? (responses[currentSoal.id] as { tipe: 'ISIAN_SINGKAT'; teks: string }).teks
                          : ''
                      }
                      onChange={(e) =>
                        setResponses((prev) => ({
                          ...prev,
                          [currentSoal.id]: { tipe: 'ISIAN_SINGKAT', teks: e.target.value },
                        }))
                      }
                      placeholder="Ketik jawaban singkat Anda di sini..."
                      className="w-full max-w-md px-4 py-3 border border-slate-300 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-[#046c4e] outline-none"
                    />
                  </div>
                )}

                {currentSoal.tipeSoal === 'URAIAN' && (
                  <div>
                    <label htmlFor="cbt-ans-uraian" className="block text-xs font-bold text-slate-700 mb-1.5">
                      Jawaban Uraian / Analisis:
                    </label>
                    <textarea
                      id="cbt-ans-uraian"
                      rows={4}
                      value={
                        responses[currentSoal.id]?.tipe === 'URAIAN'
                          ? (responses[currentSoal.id] as { tipe: 'URAIAN'; teks: string }).teks
                          : ''
                      }
                      onChange={(e) =>
                        setResponses((prev) => ({
                          ...prev,
                          [currentSoal.id]: { tipe: 'URAIAN', teks: e.target.value },
                        }))
                      }
                      placeholder="Tuliskan langkah penyelesaian dan penjelasan lengkap..."
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#046c4e] outline-none"
                    />
                  </div>
                )}

                {/* Bottom Controls */}
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Sebelumnya</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setRaguMap((prev) => ({
                        ...prev,
                        [currentSoal.id]: !prev[currentSoal.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl border cursor-pointer ${
                      raguMap[currentSoal.id]
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{raguMap[currentSoal.id] ? 'Ditandai Ragu' : 'Ragu-Ragu'}</span>
                  </button>

                  {currentIdx < examSoals.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => Math.min(examSoals.length - 1, i + 1))}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl bg-[#046c4e] hover:bg-[#057a55] text-white cursor-pointer"
                    >
                      <span>Berikutnya</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={finishExamSession}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold rounded-xl bg-[#d97706] hover:bg-amber-600 text-white cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Kumpulkan &amp; Lihat Nilai</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* POST-EXAM EVALUATION & PEMBAHASAN */}
          {!examRunning && examEvaluation && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-[#046c4e] uppercase tracking-wider">
                    Hasil Asesmen CBT Tersimpan Otomatis
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                    {pesertaNama} · {pesertaKelas}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {activePaket?.judul} · {examEvaluation.perluKoreksiUraian ? 'Memuat soal Uraian (skor awal kata kunci)' : 'Terkoreksi otomatis penuh'}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center px-5 py-3 rounded-2xl bg-[#f3faf7] border border-emerald-200">
                    <div className="text-[11px] font-bold text-slate-500">SKOR AKHIR</div>
                    <div className="font-mono-tabular text-3xl font-extrabold text-[#046c4e]">
                      {examEvaluation.skorAkhir}
                    </div>
                    <div className="text-[11px] font-bold text-emerald-700">
                      {examEvaluation.skorAkhir >= (activePaket?.kkm ?? 75) ? 'Tuntas KKM' : 'Perlu Remedial'}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setExamEvaluation(null);
                      }}
                      className="px-4 py-2 text-xs font-bold bg-[#046c4e] text-white rounded-xl hover:bg-[#057a55] cursor-pointer"
                    >
                      Ulangi / Pilih Paket Lain
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExamEvaluation(null);
                        setTab('rekap-nilai');
                      }}
                      className="px-4 py-2 text-xs font-bold border border-slate-200 bg-white text-slate-700 rounded-xl hover:bg-slate-50 cursor-pointer"
                    >
                      Lihat Rekap Nilai &amp; RDM
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {examSoals.map((soal, idx) => {
                  const detail = examEvaluation.detailPerSoal[idx];
                  return (
                    <div
                      key={soal.id}
                      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          Nomor {idx + 1} · {soal.kode} ({TIPE_LABEL[soal.tipeSoal]})
                        </span>
                        <span
                          className={`font-mono-tabular font-bold px-2.5 py-0.5 rounded-full ${
                            detail.rasioBenar >= 0.75
                              ? 'bg-emerald-50 text-[#046c4e]'
                              : detail.rasioBenar > 0
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-red-50 text-red-700'
                          }`}
                        >
                          Poin {detail.poinDiperoleh} / {detail.poinMaks}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{soal.pertanyaan}</p>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                        <strong className="text-[#046c4e]">Pembahasan Kemenag:</strong> {soal.pembahasan}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: REKAP NILAI & SINKRON RDM */}
      {tab === 'rekap-nilai' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500">Total Sesi Terselesaikan</div>
              <div className="font-mono-tabular text-2xl font-extrabold text-slate-900 mt-1">
                {hasilList.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500">Rata-Rata Skor CBT</div>
              <div className="font-mono-tabular text-2xl font-extrabold text-[#046c4e] mt-1">
                {rekapStats.rata}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500">Ketuntasan KKM</div>
              <div className="font-mono-tabular text-2xl font-extrabold text-[#046c4e] mt-1">
                {rekapStats.tuntas}%
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500">Tersinkron ke RDM</div>
              <div className="font-mono-tabular text-2xl font-extrabold text-amber-600 mt-1">
                {rekapStats.tersinkron} / {hasilList.length}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="text"
                  value={cariHasil}
                  onChange={(e) => setCariHasil(e.target.value)}
                  placeholder="Cari nama peserta atau kelas..."
                  aria-label="Cari hasil nilai CBT"
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
                <select
                  aria-label="Filter jenis ujian hasil"
                  value={filterHasilJenis}
                  onChange={(e) => setFilterHasilJenis(e.target.value as 'Semua' | JenisAsesmen)}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="Semua">Semua Asesmen</option>
                  <option value="AM">AM (Asesmen Madrasah)</option>
                  <option value="PAS">PAS</option>
                  <option value="PTS">PTS</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSyncAllRDM();
                    notify('Seluruh nilai CBT telah disinkronkan ke Rapor Digital Madrasah (RDM).');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-xl cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sinkronkan Semua ke RDM</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportHasilCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Unduh Nilai CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Peserta &amp; Kelas</th>
                    <th className="py-2.5 px-3 font-semibold">Asesmen</th>
                    <th className="py-2.5 px-3 font-semibold">Skor Akhir</th>
                    <th className="py-2.5 px-3 font-semibold">Ketuntasan</th>
                    <th className="py-2.5 px-3 font-semibold">Status RDM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHasil.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{h.namaPeserta}</div>
                        <div className="text-[11px] text-slate-500 font-mono-tabular">
                          {h.kelas} · {formatTanggalWaktuModern(h.waktuSelesai)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-[#046c4e]">{h.jenis}</span> · {h.mapel}
                      </td>
                      <td className="py-3 px-3 font-mono-tabular">
                        <span className="text-base font-extrabold text-slate-900">{h.skorAkhir}</span>
                        <span className="text-[11px] text-slate-500 block">
                          {h.jumlahBenar}/{h.totalSoal} tepat
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-bold ${
                            h.lulusKKM
                              ? 'bg-emerald-50 text-[#046c4e]'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {h.lulusKKM ? 'Tuntas KKM' : 'Remedial'}
                        </span>
                        {h.perluKoreksiUraian && (
                          <span className="block text-[10px] text-amber-700 mt-0.5">
                            Ada soal Uraian
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {h.statusSinkronRDM ? (
                          <span className="inline-flex items-center gap-1 font-bold text-[#046c4e]">
                            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Tersinkron RDM
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onSyncHasilRDM(h.id);
                              notify(`Nilai ${h.namaPeserta} disinkronkan ke RDM.`);
                            }}
                            className="px-2.5 py-1 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg cursor-pointer"
                          >
                            Kirim ke RDM
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
