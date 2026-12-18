import * as XLSX from 'xlsx';
import { KAPASITAS_PER_ROMBEL } from '../data/seedData';
import {
  ArsipSurat,
  AtpItem,
  CapaianMapel,
  DataGuruLengkap,
  HasilUjianCBT,
  JalurPPDB,
  JenisKelamin,
  JurnalMengajar,
  KategoriGtk,
  ModulAjarPancaCinta,
  PendaftarPPDB,
  PilarPancaCinta,
  PromesItem,
  ProtaItem,
  RiwayatGuruNonaktif,
  Siswa,
  StatusAktifGTK,
  StatusKepegawaianGuru,
  StatusSertifikasiGuru,
  SupervisiAkademikRecord,
} from '../types/madrasah';
import { generateCsvContent } from './analytics';
import {
  formatTanggalModern,
  formatTanggalWaktuModern,
  nowModernTimestamp,
  parseFlexibleDate,
  todayFormalDate,
  todayModernDate,
} from './dateFormat';

export type KategoriTempletRekap = 'guru' | 'tu';

export type JenisTempletRekap =
  | 'guru-data'
  | 'guru-jurnal'
  | 'guru-perangkat'
  | 'guru-nilai'
  | 'guru-nonaktif'
  | 'tu-rombel'
  | 'tu-ppdb'
  | 'tu-surat';

export interface RekapGuruRow extends DataGuruLengkap {
  kelengkapanPersen: number;
  kekuranganData: string[];
}

export interface RekapJurnalRow {
  guru: string;
  mapel: string;
  rombelList: string[];
  jumlahPertemuan: number;
  totalHadir: number;
  totalSakit: number;
  totalIzin: number;
  totalAlpa: number;
  persenKehadiran: number;
  pilarDominan: PilarPancaCinta | '-';
}

export interface RekapPerangkatRow {
  penyusun: string;
  mapel: string;
  jumlahModul: number;
  jumlahATP: number;
  jumlahProta: number;
  jumlahPromes: number;
  terverifikasi: number;
  rataSkorSupervisi: number | null;
  statusKesiapan: 'Siap Supervisi' | 'Sebagian Terverifikasi' | 'Perlu Lengkapi';
}

export interface RekapNilaiRow {
  mapel: string;
  kelompok: string;
  tingkat: string;
  guruPengampu: string;
  kkm: number;
  jumlahPesertaCBT: number;
  rataSkorCBT: number | null;
  lulusKKM: number;
  remedial: number;
  rataRDM: number;
  tuntasRDMPersen: number;
  sinkronRDM: boolean;
}

export interface RekapRombelTURow {
  rombel: string;
  tingkat: 'VII' | 'VIII' | 'IX';
  lakiAktif: number;
  perempuanAktif: number;
  totalAktif: number;
  mutasiLulus: number;
  kapasitas: number;
  sisaKursi: number;
  nikKosong: number;
  nisnKurangValid: number;
  rataKehadiran: number;
}

export interface RekapPpdbTURow {
  jalur: JalurPPDB;
  totalPendaftar: number;
  menunggu: number;
  diterima: number;
  perbaikan: number;
  ditolak: number;
  sudahMigrasi: number;
}

export interface DefinisiTempletRekap {
  id: JenisTempletRekap;
  kategori: KategoriTempletRekap;
  judul: string;
  subjudul: string;
  nomorDokumenDefault: string;
  acuanJuknis: string;
  penanggungJawabLabel: string;
  kolomHeaders: string[];
}

export const KOLOM_KELENGKAPAN_GURU: string[] = [
  'No',
  'Nama Lengkap & Gelar',
  'NUPTK / PegID',
  'NIP',
  'NIK (16 Digit)',
  'L/P',
  'Tempat Lahir',
  'Tanggal Lahir',
  'Pendidikan Terakhir & Prodi',
  'Status Kepegawaian (PNS Kemenag/PPPK/GTY/GTT)',
  'Jabatan / Tugas Tambahan',
  'Mata Pelajaran Diampu',
  'JTM / Minggu',
  'Status Sertifikasi (Sudah/Inpassing Kemenag/Belum)',
  'NRG',
  'TMT Mengajar',
  'No. HP / WhatsApp',
  'Email Aktif',
  'Alamat Domisili',
  'Kelengkapan EMIS/SIMPATIKA (%)',
];

export const DEFINISI_TEMPLET_REKAP: DefinisiTempletRekap[] = [
  {
    id: 'guru-data',
    kategori: 'guru',
    judul: 'Rekapitulasi Kelengkapan Data Guru & GTK (EMIS / SIMPATIKA)',
    subjudul: 'Biodata lengkap pendidik: NUPTK, NIP, NIK, tempat & tanggal lahir, ijazah/prodi, kepegawaian, jabatan, JTM, sertifikasi/NRG & kontak.',
    nomorDokumenDefault: 'REKAP-GTK/MTs.NR/XII/2026',
    acuanJuknis: 'Juknis Pendataan PTK EMIS 4.0 & SIMPATIKA Ditjen Pendis Kemenag RI',
    penanggungJawabLabel: 'Operator SIMPATIKA / Waka Kurikulum',
    kolomHeaders: KOLOM_KELENGKAPAN_GURU,
  },
  {
    id: 'guru-jurnal',
    kategori: 'guru',
    judul: 'Rekapitulasi Jurnal Mengajar & Insersi Panca Cinta',
    subjudul: 'Rekap kehadiran kelas (H/S/I/A), pertemuan efektif, dan pilar Kurikulum Panca Cinta per guru/mapel.',
    nomorDokumenDefault: 'REKAP-JRN/MTs.NR/XII/2026',
    acuanJuknis: 'KMA No. 450 Tahun 2024 & Panduan KBC Panca Cinta Kemenag RI',
    penanggungJawabLabel: 'Waka Kurikulum / Koordinator Guru',
    kolomHeaders: [
      'No',
      'Nama Guru Pengampu',
      'Mata Pelajaran',
      'Rombel',
      'Pertemuan',
      'Hadir',
      'Sakit',
      'Izin',
      'Alpa',
      'Kehadiran (%)',
      'Pilar Panca Cinta Dominan',
    ],
  },
  {
    id: 'guru-perangkat',
    kategori: 'guru',
    judul: 'Rekapitulasi Perangkat Ajar & Supervisi Akademik',
    subjudul: 'Rekap kelengkapan Modul Ajar, ATP Fase D, Prota, Promes, dan skor telaah supervisi Kepala Madrasah.',
    nomorDokumenDefault: 'REKAP-SUP/MTs.NR/XII/2026',
    acuanJuknis: 'KMA No. 624 Tahun 2021 & SK Dirjen Pendis No. 6335 Tahun 2021',
    penanggungJawabLabel: 'Tim Supervisi Akademik / Waka Kurikulum',
    kolomHeaders: [
      'No',
      'Penyusun / Guru',
      'Mata Pelajaran',
      'Modul Ajar',
      'ATP',
      'Prota',
      'Promes',
      'Terverifikasi',
      'Skor Supervisi',
      'Status Kelengkapan',
    ],
  },
  {
    id: 'guru-nilai',
    kategori: 'guru',
    judul: 'Rekapitulasi Nilai CBT (AM/PTS/PAS) & Ketuntasan RDM',
    subjudul: 'Rekap capaian nilai ujian digital, jumlah tuntas KKM, peserta remedial, dan status sinkronisasi RDM.',
    nomorDokumenDefault: 'REKAP-NIL/MTs.NR/XII/2026',
    acuanJuknis: 'POS Asesmen Madrasah & Panduan Rapor Digital Madrasah (RDM)',
    penanggungJawabLabel: 'Panitia Asesmen / Operator RDM',
    kolomHeaders: [
      'No',
      'Mata Pelajaran',
      'Tingkat',
      'Guru Pengampu',
      'KKM',
      'Peserta CBT',
      'Rata CBT',
      'Tuntas KKM',
      'Remedial',
      'Rata RDM',
      'Tuntas RDM (%)',
      'Sinkron RDM',
    ],
  },
  {
    id: 'guru-nonaktif',
    kategori: 'guru',
    judul: 'Format Pengelolaan & Riwayat Guru Tidak Aktif Mengajar',
    subjudul: 'Format resmi edit status, penonaktifan, dan penghapusan guru tidak aktif dengan pencatatan riwayat yang dapat dikelola atau dihapus.',
    nomorDokumenDefault: 'REKAP-NONAKTIF/MTs.NR/XII/2026',
    acuanJuknis: 'Juknis Mutasi & Nonaktif PTK EMIS 4.0 / SIMPATIKA Ditjen Pendis Kemenag RI',
    penanggungJawabLabel: 'Kepala Urusan TU / Operator SIMPATIKA',
    kolomHeaders: [
      'No',
      'Nama Lengkap & Gelar',
      'Kategori',
      'NUPTK / PegID',
      'NIP / NIK',
      'Jabatan & Mapel Terakhir',
      'TMT Awal',
      'Tanggal Nonaktif',
      'Alasan / Keterangan',
      'Status Pencatatan',
      'Petugas & Waktu Catat',
    ],
  },
  {
    id: 'tu-rombel',
    kategori: 'tu',
    judul: 'Rekapitulasi Keadaan Siswa per Rombel & Validitas EMIS',
    subjudul: 'Laporan bulanan tata usaha: sebaran L/P, okupansi kelas (VII–IX A–E), sisa kuota, dan audit NIK/NISN.',
    nomorDokumenDefault: 'REKAP-EMIS/MTs.NR/XII/2026',
    acuanJuknis: 'Juknis Pendataan EMIS 4.0 Direktorat KSKK Madrasah Kemenag RI',
    penanggungJawabLabel: 'Kepala Urusan Tata Usaha',
    kolomHeaders: [
      'No',
      'Rombel',
      'Tingkat',
      'Laki-laki (L)',
      'Perempuan (P)',
      'Total Aktif',
      'Mutasi/Lulus',
      'Kapasitas',
      'Sisa Kursi',
      'NIK Kosong',
      'NISN Invalid',
      'Kehadiran (%)',
    ],
  },
  {
    id: 'tu-ppdb',
    kategori: 'tu',
    judul: 'Rekapitulasi Penerimaan & Verifikasi PPDB Online',
    subjudul: 'Rekap pendaftar per jalur seleksi (Reguler, Prestasi, Tahfidz, Afirmasi) dan status migrasi Buku Induk.',
    nomorDokumenDefault: 'REKAP-PPDB/MTs.NR/XII/2026',
    acuanJuknis: 'Juknis PPDB Madrasah Dirjen Pendis Kemenag RI',
    penanggungJawabLabel: 'Ketua Panitia PPDB / Staf TU',
    kolomHeaders: [
      'No',
      'Jalur Pendaftaran',
      'Total Pendaftar',
      'Menunggu',
      'Diterima',
      'Perbaikan',
      'Ditolak',
      'Sudah Masuk Buku Induk',
    ],
  },
  {
    id: 'tu-surat',
    kategori: 'tu',
    judul: 'Rekapitulasi Buku Agenda Surat Keluar & Layanan PTSP',
    subjudul: 'Arsip terstruktur penomoran surat resmi, surat keterangan siswa aktif, dan surat rekomendasi madrasah.',
    nomorDokumenDefault: 'REKAP-SRT/MTs.NR/XII/2026',
    acuanJuknis: 'Pedoman Tata Naskah Dinas Kementerian Agama RI (PMA 9/2016)',
    penanggungJawabLabel: 'Staf Administrasi Persuratan TU',
    kolomHeaders: [
      'No',
      'Nomor Agenda Surat',
      'Tanggal Terbit',
      'Jenis Surat',
      'Nama Peserta Didik / Pemohon',
      'Keperluan / Perihal',
    ],
  },
];

export function buildRekapJurnalGuru(
  jurnal: JurnalMengajar[],
  filterQuery = ''
): RekapJurnalRow[] {
  const q = filterQuery.trim().toLowerCase();
  const grouped = new Map<
    string,
    {
      guru: string;
      mapel: string;
      rombels: Set<string>;
      pertemuan: number;
      hadir: number;
      sakit: number;
      izin: number;
      alpa: number;
      pilarCount: Map<PilarPancaCinta, number>;
    }
  >();

  for (const item of jurnal) {
    if (
      q &&
      !item.guru.toLowerCase().includes(q) &&
      !item.mapel.toLowerCase().includes(q) &&
      !item.kelas.toLowerCase().includes(q)
    ) {
      continue;
    }
    const key = `${item.guru}__${item.mapel}`;
    const existing = grouped.get(key) ?? {
      guru: item.guru,
      mapel: item.mapel,
      rombels: new Set<string>(),
      pertemuan: 0,
      hadir: 0,
      sakit: 0,
      izin: 0,
      alpa: 0,
      pilarCount: new Map<PilarPancaCinta, number>(),
    };
    existing.rombels.add(item.kelas);
    existing.pertemuan += 1;
    existing.hadir += item.hadir;
    existing.sakit += item.sakit;
    existing.izin += item.izin;
    existing.alpa += item.alpa;
    existing.pilarCount.set(item.pancaCinta, (existing.pilarCount.get(item.pancaCinta) ?? 0) + 1);
    grouped.set(key, existing);
  }

  return Array.from(grouped.values())
    .map((entry) => {
      const totalAbsen = entry.hadir + entry.sakit + entry.izin + entry.alpa;
      const persenKehadiran =
        totalAbsen > 0 ? Number(((entry.hadir / totalAbsen) * 100).toFixed(1)) : 0;
      let pilarDominan: PilarPancaCinta | '-' = '-';
      let maxPilar = 0;
      for (const [pilar, count] of entry.pilarCount.entries()) {
        if (count > maxPilar) {
          maxPilar = count;
          pilarDominan = pilar;
        }
      }
      return {
        guru: entry.guru,
        mapel: entry.mapel,
        rombelList: Array.from(entry.rombels).sort(),
        jumlahPertemuan: entry.pertemuan,
        totalHadir: entry.hadir,
        totalSakit: entry.sakit,
        totalIzin: entry.izin,
        totalAlpa: entry.alpa,
        persenKehadiran,
        pilarDominan,
      };
    })
    .sort((a, b) => a.guru.localeCompare(b.guru));
}

export function buildRekapPerangkatSupervisi(
  moduls: ModulAjarPancaCinta[],
  atps: AtpItem[],
  prota: ProtaItem[],
  promes: PromesItem[],
  supervisi: SupervisiAkademikRecord[],
  filterQuery = ''
): RekapPerangkatRow[] {
  const q = filterQuery.trim().toLowerCase();
  const mapByKey = new Map<
    string,
    {
      penyusun: string;
      mapel: string;
      moduls: ModulAjarPancaCinta[];
    }
  >();

  for (const m of moduls) {
    if (
      q &&
      !m.penyusun.toLowerCase().includes(q) &&
      !m.mapel.toLowerCase().includes(q) &&
      !m.judul.toLowerCase().includes(q)
    ) {
      continue;
    }
    const key = `${m.penyusun}__${m.mapel}`;
    const entry = mapByKey.get(key) ?? {
      penyusun: m.penyusun,
      mapel: m.mapel,
      moduls: [],
    };
    entry.moduls.push(m);
    mapByKey.set(key, entry);
  }

  return Array.from(mapByKey.values())
    .map((entry) => {
      const matchMapel = (m: string) =>
        m.toLowerCase().includes(entry.mapel.toLowerCase()) ||
        entry.mapel.toLowerCase().includes(m.toLowerCase());

      const jumlahATP = atps.filter((a) => matchMapel(a.mapel)).length;
      const jumlahProta = prota.filter((p) => matchMapel(p.mapel)).length;
      const jumlahPromes = promes.filter((p) => matchMapel(p.mapel)).length;
      const terverifikasi = entry.moduls.filter((m) => m.statusSupervisi === 'Terverifikasi').length;

      const supRecords = supervisi.filter(
        (s) =>
          entry.moduls.some((m) => m.id === s.modulId) ||
          (s.guru === entry.penyusun && matchMapel(s.mapel))
      );
      const scoredModuls = entry.moduls
        .map((m) => m.skorSupervisi)
        .filter((v): v is number => typeof v === 'number');
      const allScores =
        supRecords.length > 0 ? supRecords.map((s) => s.nilaiAkhirPersen) : scoredModuls;

      const rataSkorSupervisi =
        allScores.length > 0
          ? Number((allScores.reduce((acc, n) => acc + n, 0) / allScores.length).toFixed(1))
          : null;

      let statusKesiapan: RekapPerangkatRow['statusKesiapan'] = 'Perlu Lengkapi';
      if (terverifikasi === entry.moduls.length && jumlahATP > 0 && jumlahProta > 0) {
        statusKesiapan = 'Siap Supervisi';
      } else if (terverifikasi > 0 || (jumlahATP > 0 && jumlahProta > 0)) {
        statusKesiapan = 'Sebagian Terverifikasi';
      }

      return {
        penyusun: entry.penyusun,
        mapel: entry.mapel,
        jumlahModul: entry.moduls.length,
        jumlahATP,
        jumlahProta,
        jumlahPromes,
        terverifikasi,
        rataSkorSupervisi,
        statusKesiapan,
      };
    })
    .sort((a, b) => a.mapel.localeCompare(b.mapel));
}

export function buildRekapNilaiUjian(
  mapelList: CapaianMapel[],
  hasilCBT: HasilUjianCBT[],
  tingkatFilter: 'Semua' | 'VII' | 'VIII' | 'IX' = 'Semua',
  filterQuery = ''
): RekapNilaiRow[] {
  const q = filterQuery.trim().toLowerCase();
  return mapelList
    .filter((m) => {
      const okTingkat = tingkatFilter === 'Semua' || m.tingkat === tingkatFilter;
      const okQ =
        !q ||
        m.mapel.toLowerCase().includes(q) ||
        m.guruPengampu.toLowerCase().includes(q);
      return okTingkat && okQ;
    })
    .map((m) => {
      const relatedCBT = hasilCBT.filter(
        (h) =>
          h.tingkat === m.tingkat &&
          (h.mapel.toLowerCase() === m.mapel.toLowerCase() ||
            m.mapel.toLowerCase().includes(h.mapel.toLowerCase()) ||
            h.mapel.toLowerCase().includes(m.mapel.toLowerCase()))
      );
      const jumlahPesertaCBT = relatedCBT.length;
      const rataSkorCBT =
        jumlahPesertaCBT > 0
          ? Number(
              (
                relatedCBT.reduce((sum, item) => sum + item.skorAkhir, 0) /
                jumlahPesertaCBT
              ).toFixed(1)
            )
          : null;
      const lulusKKM = relatedCBT.filter((h) => h.skorAkhir >= m.kkm).length;
      const remedial = jumlahPesertaCBT - lulusKKM;
      return {
        mapel: m.mapel,
        kelompok: m.kelompok,
        tingkat: m.tingkat,
        guruPengampu: m.guruPengampu,
        kkm: m.kkm,
        jumlahPesertaCBT,
        rataSkorCBT,
        lulusKKM,
        remedial,
        rataRDM: m.rataRata,
        tuntasRDMPersen: m.tuntasPersen,
        sinkronRDM: m.sinkronRDM,
      };
    });
}

export function buildRekapRombelTU(
  siswa: Siswa[],
  rombelOrder: string[],
  tingkatFilter: 'Semua' | 'VII' | 'VIII' | 'IX' = 'Semua'
): RekapRombelTURow[] {
  return rombelOrder
    .filter((rombel) => {
      const tingkat = rombel.split('-')[0] as 'VII' | 'VIII' | 'IX';
      return tingkatFilter === 'Semua' || tingkat === tingkatFilter;
    })
    .map((rombel) => {
      const tingkat = rombel.split('-')[0] as 'VII' | 'VIII' | 'IX';
      const inRombel = siswa.filter((s) => s.kelas === rombel);
      const aktif = inRombel.filter((s) => s.status === 'Aktif');
      const lakiAktif = aktif.filter((s) => s.jk === 'L').length;
      const perempuanAktif = aktif.filter((s) => s.jk === 'P').length;
      const totalAktif = aktif.length;
      const mutasiLulus = inRombel.length - totalAktif;
      const nikKosong = aktif.filter((s) => !s.nik || s.nik.trim().length < 16).length;
      const nisnKurangValid = aktif.filter((s) => !s.nisn || s.nisn.trim().length !== 10).length;
      const rataKehadiran =
        totalAktif > 0
          ? Number(
              (
                aktif.reduce((sum, s) => sum + (s.kehadiranPersen ?? 95), 0) /
                totalAktif
              ).toFixed(1)
            )
          : 0;
      return {
        rombel,
        tingkat,
        lakiAktif,
        perempuanAktif,
        totalAktif,
        mutasiLulus,
        kapasitas: KAPASITAS_PER_ROMBEL,
        sisaKursi: Math.max(0, KAPASITAS_PER_ROMBEL - totalAktif),
        nikKosong,
        nisnKurangValid,
        rataKehadiran,
      };
    });
}

export function buildRekapPpdbTU(ppdb: PendaftarPPDB[]): RekapPpdbTURow[] {
  const jalurOrder: JalurPPDB[] = ['Reguler', 'Prestasi', 'Tahfidz', 'Afirmasi'];
  return jalurOrder.map((jalur) => {
    const items = ppdb.filter((p) => p.jalur === jalur);
    return {
      jalur,
      totalPendaftar: items.length,
      menunggu: items.filter((p) => p.status === 'Menunggu').length,
      diterima: items.filter((p) => p.status === 'Diterima').length,
      perbaikan: items.filter((p) => p.status === 'Perbaikan').length,
      ditolak: items.filter((p) => p.status === 'Ditolak').length,
      sudahMigrasi: items.filter((p) => p.migrated).length,
    };
  });
}

export function resolveKategoriGtk(g: Pick<DataGuruLengkap, 'kategoriGtk' | 'jabatan' | 'mapelUtama'>): KategoriGtk {
  if (g.kategoriGtk === 'Tata Usaha' || g.kategoriGtk === 'Guru') {
    return g.kategoriGtk;
  }
  const text = `${g.jabatan} ${g.mapelUtama}`.toLowerCase();
  if (
    text.includes('tata usaha') ||
    text.includes('kaur tu') ||
    text.includes('staf tu') ||
    text.includes('operator') ||
    text.includes('bendahara') ||
    text.includes('ptsp') ||
    text.includes('administrasi')
  ) {
    return 'Tata Usaha';
  }
  return 'Guru';
}

export function resolveStatusAktifGtk(
  g: Pick<DataGuruLengkap, 'statusAktif'>
): StatusAktifGTK {
  return g.statusAktif === 'Tidak Aktif' ? 'Tidak Aktif' : 'Aktif';
}

export function splitTtl(ttl: string): { tempatLahir: string; tanggalLahir: string } {
  const raw = (ttl ?? '').trim();
  if (!raw || raw === '-') {
    return { tempatLahir: '', tanggalLahir: '' };
  }
  const commaIdx = raw.indexOf(',');
  if (commaIdx >= 0) {
    const tempatLahir = raw.slice(0, commaIdx).trim();
    const rawDate = raw.slice(commaIdx + 1).trim();
    const tanggalLahir = rawDate ? formatTanggalModern(rawDate, rawDate) : '';
    return { tempatLahir, tanggalLahir };
  }
  if (parseFlexibleDate(raw)) {
    return { tempatLahir: '', tanggalLahir: formatTanggalModern(raw, raw) };
  }
  return { tempatLahir: raw, tanggalLahir: '' };
}

export function composeTtl(tempatLahir?: string, tanggalLahir?: string): string {
  const tempat = (tempatLahir ?? '').trim();
  const rawTgl = (tanggalLahir ?? '').trim();
  const tgl = rawTgl ? formatTanggalModern(rawTgl, rawTgl) : '';
  if (tempat && tgl) return `${tempat}, ${tgl}`;
  if (tempat) return tempat;
  return tgl;
}

export function extractTempatTanggalLahir(
  g: Pick<DataGuruLengkap, 'ttl' | 'tempatLahir' | 'tanggalLahir'>
): { tempatLahir: string; tanggalLahir: string; ttl: string } {
  const parsed = splitTtl(g.ttl ?? '');
  const tempatLahir = (g.tempatLahir !== undefined ? g.tempatLahir : parsed.tempatLahir).trim();
  const rawTgl = (g.tanggalLahir !== undefined ? g.tanggalLahir : parsed.tanggalLahir).trim();
  const tanggalLahir = rawTgl ? formatTanggalModern(rawTgl, rawTgl) : '';
  const ttl = composeTtl(tempatLahir, tanggalLahir) || (g.ttl ?? '').trim();
  return { tempatLahir, tanggalLahir, ttl };
}

export function auditKelengkapanGuru(g: DataGuruLengkap): {
  kelengkapanPersen: number;
  kekuranganData: string[];
} {
  const kekuranganData: string[] = [];
  let terpenuhi = 0;
  const totalCheck = 10;
  const isTU = resolveKategoriGtk(g) === 'Tata Usaha';
  const isNonaktif = resolveStatusAktifGtk(g) === 'Tidak Aktif';
  const { tempatLahir, tanggalLahir } = extractTempatTanggalLahir(g);

  if (g.nama.trim()) terpenuhi += 1;
  else kekuranganData.push('Nama Lengkap');

  if (g.nuptk.trim().length >= 10) terpenuhi += 1;
  else kekuranganData.push(isTU ? 'PegID / NUPTK' : 'NUPTK/PegID');

  if (g.nik.trim().length === 16) terpenuhi += 1;
  else kekuranganData.push('NIK 16 digit');

  if (tempatLahir && tanggalLahir) {
    terpenuhi += 1;
  } else if (!tempatLahir && !tanggalLahir) {
    kekuranganData.push('Tempat & Tgl Lahir');
  } else if (!tempatLahir) {
    kekuranganData.push('Tempat Lahir');
  } else {
    kekuranganData.push('Tanggal Lahir');
  }

  if (g.pendidikan.trim()) terpenuhi += 1;
  else kekuranganData.push('Pendidikan & Prodi');

  if (g.statusKepegawaian && g.jabatan.trim()) terpenuhi += 1;
  else kekuranganData.push('Kepegawaian & Jabatan');

  if (
    isTU || isNonaktif
      ? g.mapelUtama.trim().length > 0
      : g.mapelUtama.trim().length > 0 && g.jtmPerMinggu > 0
  ) {
    terpenuhi += 1;
  } else {
    kekuranganData.push(isTU ? 'Unit Tugas TU' : 'Mapel & JTM');
  }

  if (g.tmtMengajar.trim()) terpenuhi += 1;
  else kekuranganData.push('TMT Tugas');

  if (g.hp.trim().length >= 10) terpenuhi += 1;
  else kekuranganData.push('No. HP/WA');

  if (g.email.trim().includes('@') && g.alamat.trim()) terpenuhi += 1;
  else kekuranganData.push('Email / Alamat');

  return {
    kelengkapanPersen: Math.round((terpenuhi / totalCheck) * 100),
    kekuranganData,
  };
}

export function resolveStatusSertifikasiGtk(
  g: Pick<DataGuruLengkap, 'sertifikasi' | 'inpassingKemenag' | 'statusSertifikasi'>
): StatusSertifikasiGuru {
  if (g.statusSertifikasi === 'Inpassing Kemenag' || g.inpassingKemenag) {
    return 'Inpassing Kemenag';
  }
  if (g.statusSertifikasi === 'Sudah Bersertifikat' || g.sertifikasi) {
    return 'Sudah Bersertifikat';
  }
  return 'Belum Bersertifikat';
}

export function buildRekapDataGuru(
  guruList: DataGuruLengkap[],
  filterQuery = '',
  kategoriFilter: 'Semua' | KategoriGtk = 'Semua',
  statusAktifFilter: 'Semua' | StatusAktifGTK = 'Semua'
): RekapGuruRow[] {
  const q = filterQuery.trim().toLowerCase();
  return guruList
    .filter((g) => {
      const kat = resolveKategoriGtk(g);
      const aktif = resolveStatusAktifGtk(g);
      if (kategoriFilter !== 'Semua' && kat !== kategoriFilter) return false;
      if (statusAktifFilter !== 'Semua' && aktif !== statusAktifFilter) return false;
      if (!q) return true;
      const ttlFields = extractTempatTanggalLahir(g);
      const genderLabel = g.jk === 'P' ? 'perempuan' : 'laki-laki';
      const statusSert = resolveStatusSertifikasiGtk(g).toLowerCase();
      return (
        g.nama.toLowerCase().includes(q) ||
        g.nuptk.toLowerCase().includes(q) ||
        g.nrg.toLowerCase().includes(q) ||
        g.jk.toLowerCase() === q ||
        genderLabel.includes(q) ||
        ttlFields.tempatLahir.toLowerCase().includes(q) ||
        ttlFields.ttl.toLowerCase().includes(q) ||
        g.mapelUtama.toLowerCase().includes(q) ||
        g.jabatan.toLowerCase().includes(q) ||
        g.statusKepegawaian.toLowerCase().includes(q) ||
        statusSert.includes(q) ||
        kat.toLowerCase().includes(q) ||
        (g.alasanNonaktif ?? '').toLowerCase().includes(q)
      );
    })
    .map((g) => {
      const audit = auditKelengkapanGuru(g);
      const ttlFields = extractTempatTanggalLahir(g);
      const resolvedSert = resolveStatusSertifikasiGtk(g);
      return {
        ...g,
        sertifikasi: resolvedSert !== 'Belum Bersertifikat',
        inpassingKemenag: resolvedSert === 'Inpassing Kemenag',
        statusSertifikasi: resolvedSert,
        tempatLahir: ttlFields.tempatLahir,
        tanggalLahir: ttlFields.tanggalLahir,
        ttl: ttlFields.ttl,
        kategoriGtk: resolveKategoriGtk(g),
        statusAktif: resolveStatusAktifGtk(g),
        kelengkapanPersen: audit.kelengkapanPersen,
        kekuranganData: audit.kekuranganData,
      };
    });
}

export interface PaginationResult<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  showAll: boolean;
  pageSize: number;
}

export function paginateRecords<T>(
  records: T[],
  options: { page: number; pageSize?: number; showAll?: boolean }
): PaginationResult<T> {
  const totalItems = records.length;
  const pageSize = Math.max(1, Math.floor(options.pageSize ?? 10));
  const showAll = Boolean(options.showAll);

  if (showAll) {
    return {
      items: records,
      currentPage: 1,
      totalPages: 1,
      totalItems,
      startIndex: 0,
      endIndex: totalItems,
      showAll: true,
      pageSize,
    };
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const requestedPage = Number.isFinite(options.page) ? Math.floor(options.page) : 1;
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize;
  const items = records.slice(startIndex, startIndex + pageSize);
  const endIndex = startIndex + items.length;

  return {
    items,
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    showAll: false,
    pageSize,
  };
}

export function buildBlankTemplateCsv(
  jenis: JenisTempletRekap,
  rowCount = 12
): string {
  const def = DEFINISI_TEMPLET_REKAP.find((d) => d.id === jenis);
  if (!def) return '';
  const blankRows: Array<Array<string | number>> = [];
  for (let i = 1; i <= rowCount; i += 1) {
    const emptyCells = def.kolomHeaders.slice(1).map(() => '');
    blankRows.push([i, ...emptyCells]);
  }
  const metaRows: Array<Array<string | number>> = [
    ['YAYASAN NURROSYID — MADRASAH TSANAWIYAH (MTsS) NURROSYIDIYAH KOTA BOGOR'],
    ['NSM: 121232710022 | NPSN: 20279518 | Terakreditasi B | Kurikulum Panca Cinta'],
    [def.judul.toUpperCase()],
    [`Acuan Juknis: ${def.acuanJuknis}`],
    ['Periode / Tahun Pelajaran:', '2026/2027', 'Semester:', 'Ganjil / Genap'],
    [],
  ];
  const metaCsv = metaRows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const tableCsv = generateCsvContent(def.kolomHeaders, blankRows).replace(/^\uFEFF/, '');
  return `\uFEFF${metaCsv}\n${tableCsv}`;
}

export function buildPopulatedRekapCsv(
  jenis: JenisTempletRekap,
  rows: Array<Array<string | number>>,
  periodeLabel: string
): string {
  const def = DEFINISI_TEMPLET_REKAP.find((d) => d.id === jenis);
  if (!def) return '';
  const metaRows: Array<Array<string | number>> = [
    ['YAYASAN NURROSYID — MADRASAH TSANAWIYAH (MTsS) NURROSYIDIYAH KOTA BOGOR'],
    ['NSM: 121232710022 | NPSN: 20279518 | Status: Terakreditasi B'],
    [def.judul.toUpperCase()],
    [`Nomor Dokumen: ${def.nomorDokumenDefault}`, `Periode: ${periodeLabel}`],
    [],
  ];
  const metaCsv = metaRows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const tableCsv = generateCsvContent(def.kolomHeaders, rows).replace(/^\uFEFF/, '');
  return `\uFEFF${metaCsv}\n${tableCsv}`;
}

export interface ExcelExportOptions {
  rowCount?: number;
  periode?: string;
  nomorDokumen?: string;
  penanggungJawab?: string;
  namaKamad?: string;
  nipKamad?: string;
  includeDataGuruSheet?: boolean;
}

function estimateColumnWidth(header: string, rows: Array<Array<string | number>>, colIdx: number): number {
  let maxLen = header.length;
  for (const row of rows) {
    const val = String(row[colIdx] ?? '');
    if (val.length > maxLen) maxLen = val.length;
  }
  if (colIdx === 0) return Math.max(6, maxLen + 2);
  const hLower = header.toLowerCase();
  if (hLower.includes('alamat') || hLower.includes('keperluan') || hLower.includes('pendidikan')) {
    return Math.min(40, Math.max(26, maxLen + 4));
  }
  if (hLower.includes('nama') || hLower.includes('mapel') || hLower.includes('mata pelajaran') || hLower.includes('jabatan') || hLower.includes('pilar')) {
    return Math.min(34, Math.max(22, maxLen + 4));
  }
  if (hLower.includes('nik') || hLower.includes('nuptk') || hLower.includes('nip') || hLower.includes('email')) {
    return Math.max(20, maxLen + 3);
  }
  if (hLower.includes('tempat lahir')) {
    return Math.max(18, maxLen + 4);
  }
  return Math.min(28, Math.max(14, maxLen + 4));
}

function buildMadrasahSheet(params: {
  judul: string;
  acuanJuknis: string;
  nomorDokumen: string;
  periode: string;
  penanggungJawabLabel: string;
  penanggungJawab: string;
  namaKamad: string;
  nipKamad: string;
  headers: string[];
  bodyRows: Array<Array<string | number>>;
  footerLabel: string;
}): XLSX.WorkSheet {
  const {
    judul,
    acuanJuknis,
    nomorDokumen,
    periode,
    penanggungJawabLabel,
    penanggungJawab,
    namaKamad,
    nipKamad,
    headers,
    bodyRows,
    footerLabel,
  } = params;

  const colCount = Math.max(headers.length, 6);
  const lastCol = colCount - 1;
  const sigRightCol = Math.max(3, Math.floor(colCount * 0.6));

  const aoa: Array<Array<string | number>> = [
    ['YAYASAN NURROSYID — MADRASAH TSANAWIYAH (MTsS) NURROSYIDIYAH KOTA BOGOR'],
    ['Jl. Kebon Pedes, Kec. Tanah Sareal, Kota Bogor | NSM: 121232710022 | NPSN: 20279518 | Terakreditasi B'],
    [judul.toUpperCase()],
    [`Acuan Regulasi / Juknis: ${acuanJuknis}`],
    [`Nomor Dokumen: ${nomorDokumen}`, '', `Periode: ${periode}`],
    [],
    headers,
    ...bodyRows,
    [footerLabel],
    [],
    ['Mengetahui,', ...Array(Math.max(0, sigRightCol - 1)).fill(''), `Kota Bogor, ${todayFormalDate()}`],
    ['Kepala Madrasah Tsanawiyah Nurrosyidiyah,', ...Array(Math.max(0, sigRightCol - 1)).fill(''), `${penanggungJawabLabel},`],
    [],
    [],
    [namaKamad, ...Array(Math.max(0, sigRightCol - 1)).fill(''), penanggungJawab],
    [`NIP. ${nipKamad}`, ...Array(Math.max(0, sigRightCol - 1)).fill(''), 'MTsS Nurrosyidiyah Kota Bogor'],
  ];

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  const footerRowIdx = 7 + bodyRows.length;
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: lastCol } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: lastCol } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: lastCol } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: lastCol } },
    { s: { r: 4, c: 0 }, e: { r: 4, c: 1 } },
    { s: { r: 4, c: 2 }, e: { r: 4, c: lastCol } },
    { s: { r: footerRowIdx, c: 0 }, e: { r: footerRowIdx, c: lastCol } },
  ];

  ws['!cols'] = headers.map((h, idx) => ({
    wch: estimateColumnWidth(h, bodyRows, idx),
  }));

  ws['!rows'] = [
    { hpt: 22 },
    { hpt: 18 },
    { hpt: 22 },
    { hpt: 18 },
    { hpt: 18 },
    { hpt: 10 },
    { hpt: 26 },
    ...bodyRows.map(() => ({ hpt: 22 })),
    { hpt: 22 },
  ];

  return ws;
}

function buildPetunjukSheet(def: DefinisiTempletRekap): XLSX.WorkSheet {
  const rows: Array<Array<string | number>> = [
    ['PANDUAN PENGISIAN TEMPLET EXCEL REKAPAN MTsS NURROSYIDIYAH KOTA BOGOR'],
    [`Templet Aktif: ${def.judul}`],
    [`Acuan Juknis Resmi: ${def.acuanJuknis}`],
    [],
    ['No', 'Bagian / Kolom', 'Ketentuan Pengisian Sesuai Juknis Kemenag RI'],
    [1, 'Format Nomor Identitas (NIK / NISN / NUPTK / NIP)', 'Isi sebagai teks (awali tanda petik satu atau format Text) agar angka nol di depan tidak hilang (NIK = 16 digit, NISN = 10 digit, NUPTK = 16 digit, NIP = 18 digit).'],
    [2, 'Status Kepegawaian GTK', 'Gunakan salah satu kode: PNS Kemenag (atau PNS), PPPK, GTY (Guru Tetap Yayasan), atau GTT (Guru Tidak Tetap).'],
    [3, 'Status Sertifikasi & Inpassing Kemenag', 'Isi "Sudah", "Inpassing Kemenag", atau "Belum". Jika "Sudah" atau "Inpassing Kemenag", lengkapi 12 digit NRG (Nomor Registrasi Guru) dari SIMPATIKA/EMIS.'],
    [4, 'Pilar Kurikulum Panca Cinta', 'Pilih 1–5: (1) Cinta Allah & Rasul-Nya, (2) Cinta Ilmu Pengetahuan, (3) Cinta Lingkungan, (4) Cinta Diri & Sesama, (5) Cinta Tanah Air.'],
    [5, 'Status Kelengkapan Perangkat', 'Isi: "Siap Supervisi", "Sebagian Terverifikasi", atau "Perlu Lengkapi" sesuai telaah KMA 624/2021.'],
    [6, 'Format Tanggal Modern', 'Gunakan format tanggal modern (contoh: 03 Des 2026 atau 15 Jul 2009). Sistem juga menerima input tanggal Excel atau format YYYY-MM-DD dan otomatis menormalisasi.'],
    [7, 'Sinkronisasi RDM & EMIS 4.0', 'Pastikan seluruh kolom wajib terisi 100% sebelum diunggah atau dilaporkan kepada Kepala Madrasah dan Tata Usaha.'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 2 } },
  ];
  ws['!cols'] = [{ wch: 6 }, { wch: 40 }, { wch: 82 }];
  return ws;
}

export function buildBlankTemplateWorkbook(
  jenis: JenisTempletRekap,
  options: ExcelExportOptions = {}
): XLSX.WorkBook {
  const def = DEFINISI_TEMPLET_REKAP.find((d) => d.id === jenis) ?? DEFINISI_TEMPLET_REKAP[0];
  const rowCount = options.rowCount ?? 15;
  const periode = options.periode ?? 'Semester Ganjil / Genap 2026/2027';
  const nomorDokumen = options.nomorDokumen ?? def.nomorDokumenDefault;
  const penanggungJawab = options.penanggungJawab ?? def.penanggungJawabLabel;
  const namaKamad = options.namaKamad ?? 'Drs. H. Ahmad Nurrosyid, M.Pd.I';
  const nipKamad = options.nipKamad ?? '196904121996031002';
  const includeDataGuruSheet = options.includeDataGuruSheet ?? true;

  const makeBlankRows = (headers: string[]) => {
    const list: Array<Array<string | number>> = [];
    for (let i = 1; i <= rowCount; i += 1) {
      list.push([i, ...headers.slice(1).map(() => '')]);
    }
    return list;
  };

  const wb = XLSX.utils.book_new();

  // Sheet 1: Selected blank template
  const mainBlankRows = makeBlankRows(def.kolomHeaders);
  const mainSheet = buildMadrasahSheet({
    judul: def.judul,
    acuanJuknis: def.acuanJuknis,
    nomorDokumen,
    periode,
    penanggungJawabLabel: def.penanggungJawabLabel,
    penanggungJawab,
    namaKamad,
    nipKamad,
    headers: def.kolomHeaders,
    bodyRows: mainBlankRows,
    footerLabel: 'Catatan / Verifikasi Akhir:',
  });
  XLSX.utils.book_append_sheet(
    wb,
    mainSheet,
    jenis === 'guru-data' ? 'Kelengkapan Data Guru' : 'Templet Kosong'
  );

  // Sheet 2: Complete Teacher Data blank sheet (or Qualification Summary if Sheet 1 already is Data Guru)
  if (includeDataGuruSheet) {
    if (jenis === 'guru-data') {
      const qualHeaders = [
        'No',
        'Status Kepegawaian',
        'Jumlah Guru (L)',
        'Jumlah Guru (P)',
        'Total GTK',
        'Sudah Sertifikasi',
        'Belum Sertifikasi',
        'Total JTM / Minggu',
        'Keterangan Audit SIMPATIKA',
      ];
      const qualBlankRows: Array<Array<string | number>> = [
        [1, 'PNS Kemenag', '', '', '', '', '', '', ''],
        [2, 'PPPK Kemenag', '', '', '', '', '', '', ''],
        [3, 'GTY (Guru Tetap Yayasan)', '', '', '', '', '', '', ''],
        [4, 'GTT (Guru Tidak Tetap)', '', '', '', '', '', '', ''],
      ];
      const qualSheet = buildMadrasahSheet({
        judul: 'Ringkasan Kualifikasi, Status Kepegawaian & Beban JTM Guru',
        acuanJuknis: 'Juknis Pendataan PTK EMIS 4.0 & SIMPATIKA Kemenag RI',
        nomorDokumen,
        periode,
        penanggungJawabLabel: 'Operator SIMPATIKA / Waka Kurikulum',
        penanggungJawab,
        namaKamad,
        nipKamad,
        headers: qualHeaders,
        bodyRows: qualBlankRows,
        footerLabel: 'TOTAL KESELURUHAN PENDIDIK & TENAGA KEPENDIDIKAN:',
      });
      XLSX.utils.book_append_sheet(wb, qualSheet, 'Rekap Kualifikasi Guru');
    } else {
      const guruDef = DEFINISI_TEMPLET_REKAP.find((d) => d.id === 'guru-data')!;
      const guruBlankRows = makeBlankRows(guruDef.kolomHeaders);
      const guruSheet = buildMadrasahSheet({
        judul: guruDef.judul,
        acuanJuknis: guruDef.acuanJuknis,
        nomorDokumen: guruDef.nomorDokumenDefault,
        periode,
        penanggungJawabLabel: guruDef.penanggungJawabLabel,
        penanggungJawab,
        namaKamad,
        nipKamad,
        headers: guruDef.kolomHeaders,
        bodyRows: guruBlankRows,
        footerLabel: 'Catatan Kelengkapan Berkas GTK / EMIS & SIMPATIKA:',
      });
      XLSX.utils.book_append_sheet(wb, guruSheet, 'Kelengkapan Data Guru');
    }
  }

  // Sheet 3: Instructions
  XLSX.utils.book_append_sheet(wb, buildPetunjukSheet(def), 'Petunjuk Pengisian');

  return wb;
}

export function buildPopulatedRekapWorkbook(
  jenis: JenisTempletRekap,
  rows: Array<Array<string | number>>,
  options: ExcelExportOptions = {}
): XLSX.WorkBook {
  const def = DEFINISI_TEMPLET_REKAP.find((d) => d.id === jenis) ?? DEFINISI_TEMPLET_REKAP[0];
  const periode = options.periode ?? 'Desember 2026 · Semester Ganjil 2026/2027';
  const nomorDokumen = options.nomorDokumen ?? def.nomorDokumenDefault;
  const penanggungJawab = options.penanggungJawab ?? def.penanggungJawabLabel;
  const namaKamad = options.namaKamad ?? 'Drs. H. Ahmad Nurrosyid, M.Pd.I';
  const nipKamad = options.nipKamad ?? '196904121996031002';

  const wb = XLSX.utils.book_new();
  const mainSheet = buildMadrasahSheet({
    judul: def.judul,
    acuanJuknis: def.acuanJuknis,
    nomorDokumen,
    periode,
    penanggungJawabLabel: def.penanggungJawabLabel,
    penanggungJawab,
    namaKamad,
    nipKamad,
    headers: def.kolomHeaders,
    bodyRows: rows,
    footerLabel: `JUMLAH REKORD TERCATAT: ${rows.length} BARIS`,
  });
  XLSX.utils.book_append_sheet(
    wb,
    mainSheet,
    jenis === 'guru-data' ? 'Kelengkapan Data Guru' : 'Rekap Data Resmi'
  );
  XLSX.utils.book_append_sheet(wb, buildPetunjukSheet(def), 'Petunjuk Pengisian');
  return wb;
}

export function workbookToUint8Array(wb: XLSX.WorkBook): Uint8Array<ArrayBuffer> {
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer | Uint8Array;
  if (out instanceof Uint8Array) {
    const copy = new Uint8Array(out.byteLength);
    copy.set(out);
    return copy;
  }
  return new Uint8Array(out);
}

export interface GuruTuImportResult {
  mergedList: DataGuruLengkap[];
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: string[];
}

function normalizeHeaderCell(val: unknown): string {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeStatusKepegawaian(raw: string): StatusKepegawaianGuru {
  const up = raw.trim().toUpperCase();
  if (up.includes('PNS') && up.includes('KEMENAG')) return 'PNS Kemenag';
  if (up.includes('PNS')) return 'PNS';
  if (up.includes('PPPK')) return 'PPPK';
  if (up.includes('GTT')) return 'GTT';
  return 'GTY';
}

function normalizeJenisKelamin(raw: string): JenisKelamin {
  const up = raw.trim().toUpperCase();
  return up.startsWith('P') || up.includes('WANITA') || up.includes('PEREMPUAN') ? 'P' : 'L';
}

function parseKategoriGtkCell(raw: string, jabatan: string, mapel: string): KategoriGtk {
  const low = raw.trim().toLowerCase();
  if (low.includes('tu') || low.includes('tata usaha') || low.includes('tenaga kependidikan')) {
    return 'Tata Usaha';
  }
  if (low.includes('guru') || low.includes('pendidik')) {
    return 'Guru';
  }
  return resolveKategoriGtk({ jabatan, mapelUtama: mapel });
}

export function parseGuruTuWorkbook(
  buffer: ArrayBuffer | Uint8Array,
  existing: DataGuruLengkap[]
): GuruTuImportResult {
  try {
    const data = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const wb = XLSX.read(data, { type: 'array' });
    if (!wb.SheetNames.length) {
      return {
        mergedList: existing,
        addedCount: 0,
        updatedCount: 0,
        skippedCount: 0,
        errors: ['Berkas Excel kosong atau tidak memiliki lembar kerja.'],
      };
    }

    const orderedSheets = [
      ...wb.SheetNames.filter((s) => s.toLowerCase().includes('kelengkapan data')),
      ...wb.SheetNames.filter(
        (s) => !s.toLowerCase().includes('kelengkapan data') && !s.toLowerCase().includes('petunjuk')
      ),
    ];

    let targetRows: unknown[][] | null = null;
    let headerIdx = -1;
    let headers: string[] = [];

    for (const sheetName of orderedSheets) {
      const sheet = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
      const idx = rows.findIndex((row) => {
        const norm = row.map(normalizeHeaderCell);
        const hasNama = norm.some((c) => c.includes('nama'));
        const hasIdentity = norm.some(
          (c) =>
            c.includes('nuptk') ||
            c.includes('nik') ||
            c.includes('jabatan') ||
            c.includes('kepegawaian')
        );
        return hasNama && hasIdentity;
      });
      if (idx !== -1) {
        targetRows = rows;
        headerIdx = idx;
        headers = rows[idx].map(normalizeHeaderCell);
        break;
      }
    }

    if (!targetRows || headerIdx === -1) {
      return {
        mergedList: existing,
        addedCount: 0,
        updatedCount: 0,
        skippedCount: 0,
        errors: [
          'Header tabel Guru/TU tidak ditemukan. Gunakan templet Excel MTsS Nurrosyidiyah atau pastikan kolom Nama Lengkap & NUPTK/NIK/Jabatan tersedia.',
        ],
      };
    }

    const col = (pred: (h: string) => boolean) => headers.findIndex(pred);
    const idxNama = col((h) => h.includes('nama'));
    const idxKategori = col((h) => h.includes('kategori') || h.includes('unit gtk') || h === 'unsur');
    const idxNuptk = col((h) => h.includes('nuptk') || h.includes('pegid'));
    const idxNip = col((h) => h === 'nip' || h.startsWith('nip '));
    const idxNik = col((h) => h.includes('nik'));
    const idxJk = col((h) => h === 'l/p' || h.includes('kelamin') || h === 'jk');
    const idxTempatLahir = col(
      (h) =>
        h.includes('tempat lahir') ||
        h === 'tempat' ||
        (h.includes('tempat') && !h.includes('tanggal') && !h.includes('tgl'))
    );
    const idxTglLahir = col(
      (h) =>
        !h.includes('tempat') &&
        (h.includes('tanggal lahir') || h.includes('tgl lahir') || h === 'tgl. lahir')
    );
    const idxTtl = col(
      (h) =>
        h === 'ttl' ||
        h.includes('tempat, tanggal lahir') ||
        h.includes('tempat & tgl lahir') ||
        (h.includes('tempat') && (h.includes('tanggal') || h.includes('tgl')) && h.includes('lahir'))
    );
    const idxPend = col((h) => h.includes('pendidikan') || h.includes('ijazah'));
    const idxStatus = col((h) => h.includes('kepegawaian') || h === 'status');
    const idxJabatan = col((h) => h.includes('jabatan') || h.includes('tugas'));
    const idxMapel = col((h) => h.includes('mata pelajaran') || h.includes('mapel') || h.includes('bidang'));
    const idxJtm = col((h) => h.includes('jtm') || h.includes('jam'));
    const idxSert = col((h) => h.includes('sertifikasi'));
    const idxNrg = col((h) => h === 'nrg' || h.includes('registrasi guru'));
    const idxTmt = col((h) => h.includes('tmt'));
    const idxHp = col(
      (h) => h.includes('hp') || h.includes('whatsapp') || /\bwa\b/.test(h) || h.includes('telepon')
    );
    const idxEmail = col((h) => h.includes('email'));
    const idxAlamat = col((h) => h.includes('alamat'));

    const cellStr = (row: unknown[], index: number) =>
      index >= 0 ? String(row[index] ?? '').trim().replace(/^'/, '') : '';

    const merged = existing.map((item) => ({ ...item }));
    let addedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    for (let r = headerIdx + 1; r < targetRows.length; r += 1) {
      const row = targetRows[r];
      if (!row || row.length === 0) continue;
      const firstCell = String(row[0] ?? '').trim().toLowerCase();
      if (
        firstCell.startsWith('catatan') ||
        firstCell.startsWith('jumlah rekord') ||
        firstCell.startsWith('mengetahui') ||
        firstCell.startsWith('kepala madrasah')
      ) {
        break;
      }

      const nama = cellStr(row, idxNama);
      if (!nama) {
        // Ignore empty numbered blank rows
        const hasAnyOtherData = row.slice(1).some((v) => String(v ?? '').trim() !== '');
        if (hasAnyOtherData) skippedCount += 1;
        continue;
      }

      const nuptk = cellStr(row, idxNuptk);
      const nip = cellStr(row, idxNip) || '-';
      const nik = cellStr(row, idxNik);
      const jk = normalizeJenisKelamin(cellStr(row, idxJk));
      const rawTempat = cellStr(row, idxTempatLahir);
      const rawTglLahirCell = idxTglLahir >= 0 ? row[idxTglLahir] : '';
      const rawTglLahirStr = cellStr(row, idxTglLahir);
      const parsedTglLahir =
        typeof rawTglLahirCell === 'number'
          ? formatTanggalModern(rawTglLahirCell, rawTglLahirStr)
          : rawTglLahirStr
            ? formatTanggalModern(rawTglLahirStr, rawTglLahirStr)
            : '';
      const rawTtlFallback = cellStr(row, idxTtl);
      const parsedFallbackTtl = rawTtlFallback
        ? extractTempatTanggalLahir({ ttl: rawTtlFallback })
        : null;
      const tempatLahir = rawTempat || parsedFallbackTtl?.tempatLahir || '';
      const tanggalLahir = parsedTglLahir || parsedFallbackTtl?.tanggalLahir || '';
      const ttl = composeTtl(tempatLahir, tanggalLahir);
      const pendidikan = cellStr(row, idxPend);
      const statusKepegawaian = normalizeStatusKepegawaian(cellStr(row, idxStatus));
      const jabatan = cellStr(row, idxJabatan) || 'Guru / Staf Madrasah';
      const mapelUtama = cellStr(row, idxMapel) || (jabatan.toLowerCase().includes('tu') ? 'Administrasi Tata Usaha' : '-');
      const jtmRaw = Number(cellStr(row, idxJtm).replace(/[^0-9.]/g, ''));
      const jtmPerMinggu = Number.isFinite(jtmRaw) && jtmRaw > 0 ? Math.round(jtmRaw) : 0;
      const sertStr = cellStr(row, idxSert).toLowerCase();
      const nrg = cellStr(row, idxNrg) || '-';
      const inpassingKemenag = sertStr.includes('inpassing') || sertStr.includes('infasing');
      const sertifikasi =
        inpassingKemenag ||
        sertStr.includes('sudah') ||
        sertStr.includes('bersertifikat') ||
        sertStr === 'ya' ||
        sertStr === 'true' ||
        (!sertStr.includes('belum') && nrg !== '-' && nrg.length >= 4);
      const statusSertifikasi: StatusSertifikasiGuru = inpassingKemenag
        ? 'Inpassing Kemenag'
        : sertifikasi
          ? 'Sudah Bersertifikat'
          : 'Belum Bersertifikat';
      const rawTmtCell = idxTmt >= 0 ? row[idxTmt] : '';
      const rawTmtStr = cellStr(row, idxTmt);
      const tmtMengajar =
        typeof rawTmtCell === 'number'
          ? formatTanggalModern(rawTmtCell, rawTmtStr)
          : rawTmtStr
            ? formatTanggalModern(rawTmtStr, rawTmtStr)
            : '';
      const hp = cellStr(row, idxHp);
      const email = cellStr(row, idxEmail);
      const alamat = cellStr(row, idxAlamat);
      const kategoriGtk = parseKategoriGtkCell(cellStr(row, idxKategori), jabatan, mapelUtama);

      const matchIdx = merged.findIndex(
        (item) =>
          (nuptk && item.nuptk && item.nuptk === nuptk) ||
          (nik && item.nik && item.nik === nik) ||
          item.nama.trim().toLowerCase() === nama.toLowerCase()
      );

      if (matchIdx >= 0) {
        const prev = merged[matchIdx];
        const prevTtl = extractTempatTanggalLahir(prev);
        const nextTempatLahir = tempatLahir || prevTtl.tempatLahir;
        const nextTanggalLahir = tanggalLahir || prevTtl.tanggalLahir;
        const nextTtl = composeTtl(nextTempatLahir, nextTanggalLahir) || prev.ttl;
        const hasSertCell = Boolean(cellStr(row, idxSert));
        const nextSertifikasi = hasSertCell ? sertifikasi : prev.sertifikasi;
        const nextInpassing = hasSertCell ? inpassingKemenag : Boolean(prev.inpassingKemenag);
        const nextStatusSertifikasi: StatusSertifikasiGuru = nextInpassing
          ? 'Inpassing Kemenag'
          : nextSertifikasi
            ? 'Sudah Bersertifikat'
            : 'Belum Bersertifikat';
        const updated: DataGuruLengkap = {
          ...prev,
          kategoriGtk,
          nama: nama || prev.nama,
          nuptk: nuptk || prev.nuptk,
          nip: nip !== '-' ? nip : prev.nip,
          nik: nik || prev.nik,
          jk: cellStr(row, idxJk) ? jk : prev.jk,
          tempatLahir: nextTempatLahir,
          tanggalLahir: nextTanggalLahir,
          ttl: nextTtl,
          pendidikan: pendidikan || prev.pendidikan,
          statusKepegawaian: cellStr(row, idxStatus) ? statusKepegawaian : prev.statusKepegawaian,
          jabatan: cellStr(row, idxJabatan) ? jabatan : prev.jabatan,
          mapelUtama: cellStr(row, idxMapel) ? mapelUtama : prev.mapelUtama,
          jtmPerMinggu: cellStr(row, idxJtm) ? jtmPerMinggu : prev.jtmPerMinggu,
          sertifikasi: nextSertifikasi,
          inpassingKemenag: nextInpassing,
          statusSertifikasi: nextStatusSertifikasi,
          nrg: nrg !== '-' ? nrg : prev.nrg,
          tmtMengajar: tmtMengajar || prev.tmtMengajar,
          hp: hp || prev.hp,
          email: email || prev.email,
          alamat: alamat || prev.alamat,
        };
        const audit = auditKelengkapanGuru(updated);
        updated.statusSimpatika = audit.kelengkapanPersen === 100 ? 'Aktif / Valid' : 'Perlu Verval';
        merged[matchIdx] = updated;
        updatedCount += 1;
      } else {
        const prefix = kategoriGtk === 'Tata Usaha' ? 'TU' : 'G';
        const candidate: DataGuruLengkap = {
          id: `${prefix}-${Date.now()}-${r}`,
          kategoriGtk,
          nama,
          nuptk,
          nip,
          nik,
          jk,
          tempatLahir,
          tanggalLahir,
          ttl,
          pendidikan,
          statusKepegawaian,
          jabatan,
          mapelUtama,
          jtmPerMinggu,
          sertifikasi,
          inpassingKemenag,
          statusSertifikasi,
          nrg,
          tmtMengajar,
          hp,
          email,
          alamat,
          statusSimpatika: 'Perlu Verval',
        };
        const audit = auditKelengkapanGuru(candidate);
        candidate.statusSimpatika = audit.kelengkapanPersen === 100 ? 'Aktif / Valid' : 'Perlu Verval';
        merged.push(candidate);
        addedCount += 1;
      }
    }

    return {
      mergedList: merged,
      addedCount,
      updatedCount,
      skippedCount,
      errors:
        addedCount === 0 && updatedCount === 0
          ? ['Tidak ada baris data Guru atau TU yang terisi pada berkas yang diunggah.']
          : [],
    };
  } catch {
    return {
      mergedList: existing,
      addedCount: 0,
      updatedCount: 0,
      skippedCount: 0,
      errors: ['Gagal membaca berkas Excel/CSV. Pastikan format berkas .xlsx, .xls, atau .csv valid.'],
    };
  }
}

function nowTimestampLabel(): string {
  return nowModernTimestamp();
}

export function deactivateGuruRecord(
  record: DataGuruLengkap,
  params: {
    tanggalNonaktif: string;
    alasanNonaktif: string;
    catatanTambahan?: string;
    petugas: string;
  }
): {
  updatedRecord: DataGuruLengkap;
  historyEntry: RiwayatGuruNonaktif;
} {
  const rawTgl = params.tanggalNonaktif.trim();
  const tanggal = rawTgl ? formatTanggalModern(rawTgl, rawTgl) : todayModernDate();
  const alasan = params.alasanNonaktif.trim() || 'Tidak Aktif Mengajar';
  const catatan = params.catatanTambahan?.trim() ?? '';
  const updatedRecord: DataGuruLengkap = {
    ...record,
    kategoriGtk: resolveKategoriGtk(record),
    statusAktif: 'Tidak Aktif',
    tanggalNonaktif: tanggal,
    alasanNonaktif: alasan,
    catatanRiwayat: catatan,
    jtmPerMinggu: 0,
  };
  const historyEntry: RiwayatGuruNonaktif = {
    id: `RW-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    guruIdAsal: record.id,
    kategoriGtk: resolveKategoriGtk(record),
    nama: record.nama,
    nuptk: record.nuptk,
    nip: record.nip,
    nik: record.nik,
    jabatanTerakhir: record.jabatan,
    mapelTerakhir: record.mapelUtama,
    statusKepegawaian: record.statusKepegawaian,
    tmtMengajar: record.tmtMengajar ? formatTanggalModern(record.tmtMengajar, record.tmtMengajar) : '',
    tanggalNonaktif: tanggal,
    alasanNonaktif: alasan,
    catatanTambahan: catatan,
    statusRiwayat: 'Nonaktif Mengajar',
    dicatatOleh: params.petugas,
    waktuPencatatan: nowTimestampLabel(),
    snapshotData: { ...updatedRecord },
  };
  return { updatedRecord, historyEntry };
}

export function removeInactiveGuruWithHistory(
  guruList: DataGuruLengkap[],
  historyList: RiwayatGuruNonaktif[],
  targetId: string,
  params: {
    tanggalNonaktif?: string;
    alasanNonaktif?: string;
    catatanTambahan?: string;
    petugas: string;
  }
): {
  nextGuruList: DataGuruLengkap[];
  nextHistoryList: RiwayatGuruNonaktif[];
  removed: DataGuruLengkap | null;
  historyEntry: RiwayatGuruNonaktif | null;
} {
  const target = guruList.find((g) => g.id === targetId);
  if (!target) {
    return {
      nextGuruList: guruList,
      nextHistoryList: historyList,
      removed: null,
      historyEntry: null,
    };
  }

  const rawTgl = params.tanggalNonaktif?.trim() || target.tanggalNonaktif?.trim() || '';
  const tanggal = rawTgl ? formatTanggalModern(rawTgl, rawTgl) : todayModernDate();
  const alasan =
    params.alasanNonaktif?.trim() ||
    target.alasanNonaktif?.trim() ||
    'Tidak Aktif Mengajar';
  const catatan =
    params.catatanTambahan?.trim() ||
    target.catatanRiwayat?.trim() ||
    'Dihapus dari daftar aktif GTK dengan pencatatan riwayat.';

  const snapshot: DataGuruLengkap = {
    ...target,
    kategoriGtk: resolveKategoriGtk(target),
    statusAktif: 'Tidak Aktif',
    tanggalNonaktif: tanggal,
    alasanNonaktif: alasan,
    catatanRiwayat: catatan,
  };

  const historyEntry: RiwayatGuruNonaktif = {
    id: `RW-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    guruIdAsal: target.id,
    kategoriGtk: resolveKategoriGtk(target),
    nama: target.nama,
    nuptk: target.nuptk,
    nip: target.nip,
    nik: target.nik,
    jabatanTerakhir: target.jabatan,
    mapelTerakhir: target.mapelUtama,
    statusKepegawaian: target.statusKepegawaian,
    tmtMengajar: target.tmtMengajar ? formatTanggalModern(target.tmtMengajar, target.tmtMengajar) : '',
    tanggalNonaktif: tanggal,
    alasanNonaktif: alasan,
    catatanTambahan: catatan,
    statusRiwayat: 'Dihapus dari Daftar Aktif',
    dicatatOleh: params.petugas,
    waktuPencatatan: nowTimestampLabel(),
    snapshotData: snapshot,
  };

  // Replace earlier non-deleted log for same origin ID if present, keeping deleted entry at top
  const filteredHistory = historyList.filter((h) => h.guruIdAsal !== target.id);
  return {
    nextGuruList: guruList.filter((g) => g.id !== targetId),
    nextHistoryList: [historyEntry, ...filteredHistory],
    removed: target,
    historyEntry,
  };
}

export function restoreGuruFromHistory(
  guruList: DataGuruLengkap[],
  historyList: RiwayatGuruNonaktif[],
  historyId: string,
  reactivate = true
): {
  nextGuruList: DataGuruLengkap[];
  nextHistoryList: RiwayatGuruNonaktif[];
  restored: DataGuruLengkap | null;
} {
  const entry = historyList.find((h) => h.id === historyId);
  if (!entry) {
    return {
      nextGuruList: guruList,
      nextHistoryList: historyList,
      restored: null,
    };
  }

  const restoredRecord: DataGuruLengkap = {
    ...entry.snapshotData,
    id: guruList.some((g) => g.id === entry.snapshotData.id)
      ? `${entry.snapshotData.id}-RESTORED-${Date.now()}`
      : entry.snapshotData.id,
    statusAktif: reactivate ? 'Aktif' : 'Tidak Aktif',
    tanggalNonaktif: reactivate ? '' : entry.tanggalNonaktif,
    alasanNonaktif: reactivate ? '' : entry.alasanNonaktif,
    catatanRiwayat: reactivate ? '' : entry.catatanTambahan,
  };

  const existsIdx = guruList.findIndex((g) => g.id === entry.guruIdAsal);
  const nextGuruList =
    existsIdx >= 0
      ? guruList.map((g, idx) => (idx === existsIdx ? restoredRecord : g))
      : [restoredRecord, ...guruList];

  return {
    nextGuruList,
    nextHistoryList: historyList.filter((h) => h.id !== historyId),
    restored: restoredRecord,
  };
}

export function updateHistoryEntry(
  historyList: RiwayatGuruNonaktif[],
  historyId: string,
  updates: {
    nama?: string;
    jabatanTerakhir?: string;
    mapelTerakhir?: string;
    tanggalNonaktif?: string;
    alasanNonaktif?: string;
    catatanTambahan?: string;
  }
): RiwayatGuruNonaktif[] {
  return historyList.map((h) => {
    if (h.id !== historyId) return h;
    const nextNama = updates.nama?.trim() || h.nama;
    const nextJabatan = updates.jabatanTerakhir?.trim() || h.jabatanTerakhir;
    const nextMapel = updates.mapelTerakhir?.trim() || h.mapelTerakhir;
    const rawNextTgl = updates.tanggalNonaktif?.trim();
    const nextTgl = rawNextTgl ? formatTanggalModern(rawNextTgl, rawNextTgl) : h.tanggalNonaktif;
    const nextAlasan = updates.alasanNonaktif?.trim() || h.alasanNonaktif;
    const nextCatatan = updates.catatanTambahan !== undefined ? updates.catatanTambahan.trim() : h.catatanTambahan;
    return {
      ...h,
      nama: nextNama,
      jabatanTerakhir: nextJabatan,
      mapelTerakhir: nextMapel,
      tanggalNonaktif: nextTgl,
      alasanNonaktif: nextAlasan,
      catatanTambahan: nextCatatan,
      snapshotData: {
        ...h.snapshotData,
        nama: nextNama,
        jabatan: nextJabatan,
        mapelUtama: nextMapel,
        tanggalNonaktif: nextTgl,
        alasanNonaktif: nextAlasan,
        catatanRiwayat: nextCatatan,
      },
    };
  });
}

export function deleteHistoryEntry(
  historyList: RiwayatGuruNonaktif[],
  historyId: string
): RiwayatGuruNonaktif[] {
  return historyList.filter((h) => h.id !== historyId);
}

export function buildNonaktifExportRows(
  guruList: DataGuruLengkap[],
  historyList: RiwayatGuruNonaktif[]
): Array<Array<string | number>> {
  const inactiveFromRoster = guruList.filter((g) => resolveStatusAktifGtk(g) === 'Tidak Aktif');
  const seenIds = new Set(inactiveFromRoster.map((g) => g.id));

  const combined: Array<{
    nama: string;
    kat: KategoriGtk;
    nuptk: string;
    nip: string;
    nik: string;
    jabatan: string;
    mapel: string;
    tmt: string;
    tglNonaktif: string;
    alasan: string;
    status: string;
    petugasWaktu: string;
  }> = [];

  for (const g of inactiveFromRoster) {
    const matchedHistory = historyList.find((h) => h.guruIdAsal === g.id);
    combined.push({
      nama: g.nama,
      kat: resolveKategoriGtk(g),
      nuptk: g.nuptk || '-',
      nip: g.nip || '-',
      nik: g.nik || '-',
      jabatan: g.jabatan,
      mapel: g.mapelUtama,
      tmt: formatTanggalModern(g.tmtMengajar, '-'),
      tglNonaktif: formatTanggalModern(g.tanggalNonaktif || matchedHistory?.tanggalNonaktif, '-'),
      alasan: g.alasanNonaktif || matchedHistory?.alasanNonaktif || 'Tidak Aktif Mengajar',
      status: 'Nonaktif (Masih di Daftar)',
      petugasWaktu: matchedHistory
        ? `${matchedHistory.dicatatOleh} (${formatTanggalWaktuModern(matchedHistory.waktuPencatatan)})`
        : 'Data GTK',
    });
  }

  for (const h of historyList) {
    if (seenIds.has(h.guruIdAsal) && h.statusRiwayat === 'Nonaktif Mengajar') continue;
    combined.push({
      nama: h.nama,
      kat: h.kategoriGtk,
      nuptk: h.nuptk || '-',
      nip: h.nip || '-',
      nik: h.nik || '-',
      jabatan: h.jabatanTerakhir,
      mapel: h.mapelTerakhir,
      tmt: formatTanggalModern(h.tmtMengajar, '-'),
      tglNonaktif: formatTanggalModern(h.tanggalNonaktif, '-'),
      alasan: h.alasanNonaktif + (h.catatanTambahan ? ` (${h.catatanTambahan})` : ''),
      status: h.statusRiwayat,
      petugasWaktu: `${h.dicatatOleh} (${formatTanggalWaktuModern(h.waktuPencatatan)})`,
    });
  }

  return combined.map((item, idx) => [
    idx + 1,
    item.nama,
    item.kat,
    item.nuptk,
    `${item.nip !== '-' ? `NIP: ${item.nip} / ` : ''}NIK: ${item.nik}`,
    `${item.jabatan} (${item.mapel})`,
    item.tmt,
    item.tglNonaktif,
    item.alasan,
    item.status,
    item.petugasWaktu,
  ]);
}


