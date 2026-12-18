import {
  AtpItem,
  KriteriaSupervisiKemenag,
  ModulAjarPancaCinta,
  PilarPancaCinta,
  ProtaItem,
  StatusSupervisi,
} from '../types/madrasah';

export const KRITERIA_SUPERVISI_KEMENAG: KriteriaSupervisiKemenag[] = [
  {
    id: 'sup-1',
    kelompok: 'Identitas & Kalender',
    indikator: 'Kelengkapan identitas modul ajar (Madrasah, Fase D, Kelas, Alokasi JP sesuai KMA 450/2024)',
    acuanJuknis: 'KMA No. 450 Tahun 2024 & SK Dirjen Pendis 6335/2021',
  },
  {
    id: 'sup-2',
    kelompok: 'Identitas & Kalender',
    indikator: 'Keselarasan kalender pendidikan madrasah, hari efektif, dan jadwal pembiasaan pagi',
    acuanJuknis: 'SK Dirjen Pendis No. 6335 Tahun 2021',
  },
  {
    id: 'sup-3',
    kelompok: 'Prota, Promes & ATP',
    indikator: 'Ketepatan penjabaran CP (Kepdirjen 3211/2022 PAI & BSKAP) menjadi Tujuan Pembelajaran (TP)',
    acuanJuknis: 'KMA 450/2024 & Kepdirjen Pendis 3211/2022',
  },
  {
    id: 'sup-4',
    kelompok: 'Prota, Promes & ATP',
    indikator: 'Keterurutan Alur Tujuan Pembelajaran (ATP) dari konkret ke abstrak serta beban JP Prota/Promes',
    acuanJuknis: 'Panduan Pembelajaran & Asesmen Kemenag RI',
  },
  {
    id: 'sup-5',
    kelompok: 'Prota, Promes & ATP',
    indikator: 'Keterkaitan tema Prota/Promes dengan P5PPRA (Rahmatan lil Alamin) dan kalender madrasah',
    acuanJuknis: 'KMA No. 450 Tahun 2024',
  },
  {
    id: 'sup-6',
    kelompok: 'Modul Ajar & Insersi Panca Cinta',
    indikator: 'Eksplisitasi minimal 1 pilar Panca Cinta (KBC) dalam tujuan dan pemantik emosional/circle time awal kelas',
    acuanJuknis: 'Kurikulum Berbasis Cinta (KBC) Kemenag RI',
  },
  {
    id: 'sup-7',
    kelompok: 'Modul Ajar & Insersi Panca Cinta',
    indikator: 'Desain kegiatan inti interaktif, bebas perundungan/intoleransi, serta memfasilitasi HOTS (C4–C6)',
    acuanJuknis: 'KMA 624/2021 & SK Dirjen Pendis 6335/2021',
  },
  {
    id: 'sup-8',
    kelompok: 'Modul Ajar & Insersi Panca Cinta',
    indikator: 'Penerapan pembelajaran berdiferensiasi (konten/proses/produk) dan integrasi media/TIK madrasah',
    acuanJuknis: 'SK Dirjen Pendis No. 6335 Tahun 2021',
  },
  {
    id: 'sup-9',
    kelompok: 'Modul Ajar & Insersi Panca Cinta',
    indikator: 'Pengintegrasian nilai keislaman kontekstual (tasamuh, tawassuth, qudwah) secara alami dalam materi',
    acuanJuknis: 'KMA 183/2019 & KBC Kemenag RI',
  },
  {
    id: 'sup-10',
    kelompok: 'Asesmen & Tindak Lanjut',
    indikator: 'Ketersediaan asesmen formatif & sumatif autentik yang mengukur kognitif dan sikap Panca Cinta',
    acuanJuknis: 'Panduan Asesmen KMA 450/2024',
  },
  {
    id: 'sup-11',
    kelompok: 'Asesmen & Tindak Lanjut',
    indikator: 'Kelengkapan LKPD, rubrik penilaian karakter/keterampilan, serta kunci pedoman penskoran',
    acuanJuknis: 'SK Dirjen Pendis No. 6335 Tahun 2021',
  },
  {
    id: 'sup-12',
    kelompok: 'Asesmen & Tindak Lanjut',
    indikator: 'Rencana tindak lanjut (remedial, pengayaan, serta refleksi pembelajaran guru dan peserta didik)',
    acuanJuknis: 'KMA No. 624 Tahun 2021 (Pasca-Supervisi)',
  },
];

export interface HasilSkorSupervisi {
  totalSkor: number;
  skorMaksimal: number;
  nilaiAkhirPersen: number;
  predikat: 'Amat Baik' | 'Baik' | 'Cukup' | 'Perlu Pembinaan';
  statusModul: StatusSupervisi;
  rekomendasiTindakLanjut: string;
}

export function computeSupervisiScore(
  skorPerKriteria: Record<string, number>,
  kriteriaList: KriteriaSupervisiKemenag[] = KRITERIA_SUPERVISI_KEMENAG
): HasilSkorSupervisi {
  const count = Math.max(1, kriteriaList.length);
  const skorMaksimal = count * 4;
  const totalSkor = kriteriaList.reduce((acc, item) => {
    const raw = skorPerKriteria[item.id] ?? 1;
    const bounded = Math.min(4, Math.max(1, Math.round(raw)));
    return acc + bounded;
  }, 0);

  const nilaiAkhirPersen = Math.round((totalSkor / skorMaksimal) * 100);

  let predikat: HasilSkorSupervisi['predikat'] = 'Perlu Pembinaan';
  let statusModul: StatusSupervisi = 'Perlu Revisi';
  let rekomendasiTindakLanjut =
    'Pendampingan intensif / PKB individual oleh Kepala Madrasah dan penguatan insersi KBC Panca Cinta sebelum revisi perangkat.';

  if (nilaiAkhirPersen >= 91) {
    predikat = 'Amat Baik';
    statusModul = 'Terverifikasi';
    rekomendasiTindakLanjut =
      'Layak dijadikan model praktik baik pada MGMP MTsS Nurrosyidiyah; siap pelaksanaan observasi kelas dan pelaporan RDM.';
  } else if (nilaiAkhirPersen >= 76) {
    predikat = 'Baik';
    statusModul = 'Terverifikasi';
    rekomendasiTindakLanjut =
      'Memenuhi standar KMA 450/2024 & SK Dirjen Pendis 6335/2021. Lanjutkan optimasi rubrik diferensiasi dan tindak lanjut pasca-asesmen.';
  } else if (nilaiAkhirPersen >= 60) {
    predikat = 'Cukup';
    statusModul = 'Perlu Revisi';
    rekomendasiTindakLanjut =
      'Coaching klinis penyempurnaan kelengkapan ATP/LKPD serta penajaman aktivitas insersi nilai Panca Cinta.';
  }

  return {
    totalSkor,
    skorMaksimal,
    nilaiAkhirPersen,
    predikat,
    statusModul,
    rekomendasiTindakLanjut,
  };
}

export interface RingkasanProtaMapel {
  mapel: string;
  tingkat: 'VII' | 'VIII' | 'IX';
  jpGanjil: number;
  jpGenap: number;
  totalJP: number;
  standarTahunanKMA: number;
  selisihJP: number;
  sesuaiStandar: boolean;
}

export function summarizeProtaBySubject(protaItems: ProtaItem[]): RingkasanProtaMapel[] {
  const map = new Map<
    string,
    {
      mapel: string;
      tingkat: 'VII' | 'VIII' | 'IX';
      jpGanjil: number;
      jpGenap: number;
      standarSet: number;
    }
  >();

  for (const item of protaItems) {
    const key = `${item.mapel}::${item.tingkat}`;
    const existing = map.get(key) ?? {
      mapel: item.mapel,
      tingkat: item.tingkat,
      jpGanjil: 0,
      jpGenap: 0,
      standarSet: 0,
    };
    if (item.semester === 'Ganjil') {
      existing.jpGanjil += item.jpAlokasi;
    } else {
      existing.jpGenap += item.jpAlokasi;
    }
    existing.standarSet = Math.max(existing.standarSet, item.jpStandarKMA);
    map.set(key, existing);
  }

  return Array.from(map.values()).map((entry) => {
    const totalJP = entry.jpGanjil + entry.jpGenap;
    const standarTahunanKMA = entry.standarSet > 0 ? entry.standarSet : totalJP;
    const selisihJP = totalJP - standarTahunanKMA;
    return {
      mapel: entry.mapel,
      tingkat: entry.tingkat,
      jpGanjil: entry.jpGanjil,
      jpGenap: entry.jpGenap,
      totalJP,
      standarTahunanKMA,
      selisihJP,
      sesuaiStandar: Math.abs(selisihJP) <= 4,
    };
  });
}

export interface AuditKesiapanPerangkat {
  totalModul: number;
  terverifikasi: number;
  menungguTelaah: number;
  perluRevisi: number;
  persenSiapSupervisi: number;
  totalATP: number;
  pilarTercakup: PilarPancaCinta[];
  semuaPilarTercakup: boolean;
  catatanKesiapan: string[];
}

const ALL_FIVE_PILLARS: PilarPancaCinta[] = [
  '1. Cinta Allah & Rasul-Nya',
  '2. Cinta Ilmu Pengetahuan',
  '3. Cinta Lingkungan',
  '4. Cinta Diri & Sesama',
  '5. Cinta Tanah Air',
];

export function auditPerangkatReadiness(
  moduls: ModulAjarPancaCinta[],
  atps: AtpItem[],
  prota: ProtaItem[]
): AuditKesiapanPerangkat {
  const totalModul = moduls.length;
  const terverifikasi = moduls.filter((m) => m.statusSupervisi === 'Terverifikasi').length;
  const menungguTelaah = moduls.filter((m) => m.statusSupervisi === 'Menunggu Telaah').length;
  const perluRevisi = moduls.filter((m) => m.statusSupervisi === 'Perlu Revisi').length;
  const persenSiapSupervisi =
    totalModul === 0 ? 0 : Math.round((terverifikasi / totalModul) * 100);

  const pilarSet = new Set<PilarPancaCinta>();
  moduls.forEach((m) => pilarSet.add(m.pancaCintaUtama));
  atps.forEach((a) => pilarSet.add(a.pancaCinta));
  prota.forEach((p) => pilarSet.add(p.pancaCinta));

  const pilarTercakup = ALL_FIVE_PILLARS.filter((p) => pilarSet.has(p));
  const semuaPilarTercakup = pilarTercakup.length === ALL_FIVE_PILLARS.length;

  const catatanKesiapan: string[] = [];
  if (semuaPilarTercakup) {
    catatanKesiapan.push('Kelima pilar Panca Cinta (KBC Kemenag RI) telah terintegrasi penuh (5/5).');
  } else {
    catatanKesiapan.push(`Baru ${pilarTercakup.length}/5 pilar Panca Cinta tercakup pada repositori aktif.`);
  }
  if (menungguTelaah > 0) {
    catatanKesiapan.push(`${menungguTelaah} Modul Ajar masih menunggu telaah Kepala Madrasah / Pengawas.`);
  }
  if (perluRevisi > 0) {
    catatanKesiapan.push(`${perluRevisi} Modul Ajar berstatus Perlu Revisi pasca-telaah.`);
  }
  if (atps.length > 0 && prota.length > 0) {
    catatanKesiapan.push(`Sinkronisasi ${atps.length} Tujuan Pembelajaran (ATP Fase D) dan ${prota.length} alokasi Prota siap cetak.`);
  }

  return {
    totalModul,
    terverifikasi,
    menungguTelaah,
    perluRevisi,
    persenSiapSupervisi,
    totalATP: atps.length,
    pilarTercakup,
    semuaPilarTercakup,
    catatanKesiapan,
  };
}
