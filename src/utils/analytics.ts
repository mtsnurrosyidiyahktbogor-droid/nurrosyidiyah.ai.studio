import { DAFTAR_ROMBEL, KAPASITAS_PER_ROMBEL } from '../data/seedData';
import {
  ArsipSurat,
  CapaianMapel,
  FilterAnalitik,
  HasilAnalitikDasbor,
  JalurPPDB,
  JurnalMengajar,
  PendaftarPPDB,
  PilarPancaCinta,
  RekomendasiKeputusan,
  RingkasanRombel,
  Siswa,
} from '../types/madrasah';

const SEMUA_PILAR: Array<{ pilar: PilarPancaCinta; labelPendek: string }> = [
  { pilar: '1. Cinta Allah & Rasul-Nya', labelPendek: 'Cinta Allah & Rasul' },
  { pilar: '2. Cinta Ilmu Pengetahuan', labelPendek: 'Cinta Ilmu' },
  { pilar: '3. Cinta Lingkungan', labelPendek: 'Cinta Lingkungan' },
  { pilar: '4. Cinta Diri & Sesama', labelPendek: 'Cinta Diri & Sesama' },
  { pilar: '5. Cinta Tanah Air', labelPendek: 'Cinta Tanah Air' },
];

const SEMUA_JALUR: JalurPPDB[] = ['Reguler', 'Prestasi', 'Tahfidz', 'Afirmasi'];

export function maskSensitiveValue(value: string, masked: boolean, visibleTail = 4): string {
  const clean = String(value ?? '').trim();
  if (!clean) return '-';
  if (!masked) return clean;
  if (clean.length <= visibleTail) return '*'.repeat(clean.length);
  return `${'*'.repeat(Math.min(clean.length - visibleTail, 8))}${clean.slice(-visibleTail)}`;
}

export function filterSiswaList(siswaList: Siswa[], filter: FilterAnalitik): Siswa[] {
  const q = filter.pencarian.trim().toLowerCase();
  return siswaList.filter((s) => {
    const matchTingkat = filter.tingkat === 'Semua' || s.kelas.startsWith(`${filter.tingkat}-`);
    const matchRombel = !filter.rombel || s.kelas === filter.rombel;
    const matchQ =
      !q ||
      s.nama.toLowerCase().includes(q) ||
      s.nis.toLowerCase().includes(q) ||
      s.nisn.toLowerCase().includes(q) ||
      s.kelas.toLowerCase().includes(q) ||
      s.asal.toLowerCase().includes(q);
    return matchTingkat && matchRombel && matchQ;
  });
}

export function filterPPDBList(ppdbList: PendaftarPPDB[], filter: FilterAnalitik): PendaftarPPDB[] {
  const q = filter.pencarian.trim().toLowerCase();
  return ppdbList.filter((p) => {
    const matchJalur = filter.jalurPPDB === 'Semua' || p.jalur === filter.jalurPPDB;
    const matchRombel = !filter.rombel || p.targetKelas === filter.rombel;
    const matchQ =
      !q ||
      p.nama.toLowerCase().includes(q) ||
      p.noReg.toLowerCase().includes(q) ||
      p.asal.toLowerCase().includes(q) ||
      p.nisn.toLowerCase().includes(q);
    return matchJalur && matchRombel && matchQ;
  });
}

export function filterJurnalList(jurnalList: JurnalMengajar[], filter: FilterAnalitik): JurnalMengajar[] {
  const q = filter.pencarian.trim().toLowerCase();
  return jurnalList.filter((j) => {
    const matchTingkat = filter.tingkat === 'Semua' || j.kelas.startsWith(`${filter.tingkat}-`);
    const matchRombel = !filter.rombel || j.kelas === filter.rombel;
    const matchQ =
      !q ||
      j.guru.toLowerCase().includes(q) ||
      j.mapel.toLowerCase().includes(q) ||
      j.materi.toLowerCase().includes(q) ||
      j.kelas.toLowerCase().includes(q);
    return matchTingkat && matchRombel && matchQ;
  });
}

export function computeDashboardMetrics(params: {
  siswa: Siswa[];
  ppdb: PendaftarPPDB[];
  jurnal: JurnalMengajar[];
  surat: ArsipSurat[];
  mapel: CapaianMapel[];
  filter?: FilterAnalitik;
}): HasilAnalitikDasbor {
  const filter: FilterAnalitik = params.filter ?? {
    tingkat: 'Semua',
    rombel: '',
    jalurPPDB: 'Semua',
    pencarian: '',
  };

  const filteredSiswa = filterSiswaList(params.siswa, filter);
  const siswaAktif = filteredSiswa.filter((s) => s.status === 'Aktif');
  const lakiAktif = siswaAktif.filter((s) => s.jk === 'L').length;
  const perempuanAktif = siswaAktif.filter((s) => s.jk === 'P').length;

  const filteredJurnal = filterJurnalList(params.jurnal, filter);
  let totalHadir = 0;
  let totalSakitIzin = 0;
  let totalAlpa = 0;
  for (const j of filteredJurnal) {
    totalHadir += Number(j.hadir) || 0;
    totalSakitIzin += (Number(j.sakit) || 0) + (Number(j.izin) || 0);
    totalAlpa += Number(j.alpa) || 0;
  }
  const totalKehadiranSlot = totalHadir + totalSakitIzin + totalAlpa;
  const persenKehadiran =
    totalKehadiranSlot > 0 ? Number(((totalHadir / totalKehadiranSlot) * 100).toFixed(1)) : 100;

  const filteredMapel = params.mapel.filter(
    (m) => filter.tingkat === 'Semua' || m.tingkat === filter.tingkat
  );
  const rataNilaiAkademik =
    filteredMapel.length > 0
      ? Number((filteredMapel.reduce((acc, m) => acc + m.rataRata, 0) / filteredMapel.length).toFixed(1))
      : 0;
  const persenKetuntasanKKM =
    filteredMapel.length > 0
      ? Number((filteredMapel.reduce((acc, m) => acc + m.tuntasPersen, 0) / filteredMapel.length).toFixed(1))
      : 0;

  const filteredPPDB = filterPPDBList(params.ppdb, filter);
  const ppdbMenunggu = filteredPPDB.filter((p) => p.status === 'Menunggu').length;
  const ppdbDiterima = filteredPPDB.filter((p) => p.status === 'Diterima').length;
  const ppdbPerbaikan = filteredPPDB.filter((p) => p.status === 'Perbaikan').length;
  const ppdbDitolak = filteredPPDB.filter((p) => p.status === 'Ditolak').length;
  const ppdbTerserapBukuInduk = filteredPPDB.filter((p) => p.migrated).length;
  const konversiPPDBPersen =
    filteredPPDB.length > 0 ? Number(((ppdbDiterima / filteredPPDB.length) * 100).toFixed(1)) : 0;

  const rombelList = DAFTAR_ROMBEL.filter((r) => {
    if (filter.rombel) return r === filter.rombel;
    if (filter.tingkat !== 'Semua') return r.startsWith(`${filter.tingkat}-`);
    return true;
  });

  const rombelBreakdown: RingkasanRombel[] = rombelList.map((rombel) => {
    const anggota = siswaAktif.filter((s) => s.kelas === rombel);
    const laki = anggota.filter((s) => s.jk === 'L').length;
    const perempuan = anggota.filter((s) => s.jk === 'P').length;
    const total = anggota.length;
    const tingkat = rombel.split('-')[0] as 'VII' | 'VIII' | 'IX';
    const rataNilai =
      total > 0
        ? Number((anggota.reduce((sum, s) => sum + (s.rataNilai ?? 82), 0) / total).toFixed(1))
        : 0;
    const kehadiranPersen =
      total > 0
        ? Number((anggota.reduce((sum, s) => sum + (s.kehadiranPersen ?? 95), 0) / total).toFixed(1))
        : 0;
    return {
      rombel,
      tingkat,
      laki,
      perempuan,
      total,
      kapasitas: KAPASITAS_PER_ROMBEL,
      okupansiPersen: Number(((total / KAPASITAS_PER_ROMBEL) * 100).toFixed(1)),
      rataNilai,
      kehadiranPersen,
    };
  });

  const totalJurnal = filteredJurnal.length;
  const pancaCintaDistribusi = SEMUA_PILAR.map(({ pilar, labelPendek }) => {
    const jumlah = filteredJurnal.filter((j) => j.pancaCinta === pilar).length;
    const persen = totalJurnal > 0 ? Number(((jumlah / totalJurnal) * 100).toFixed(1)) : 0;
    return { pilar, labelPendek, jumlah, persen };
  });

  const ppdbPerJalur = SEMUA_JALUR.map((jalur) => {
    const items = filteredPPDB.filter((p) => p.jalur === jalur);
    const diterima = items.filter((p) => p.status === 'Diterima').length;
    const persen =
      filteredPPDB.length > 0 ? Number(((items.length / filteredPPDB.length) * 100).toFixed(1)) : 0;
    return { jalur, jumlah: items.length, diterima, persen };
  });

  const asalMap = new Map<string, number>();
  for (const p of filteredPPDB) {
    const key = p.asal.trim() || 'Lainnya';
    asalMap.set(key, (asalMap.get(key) ?? 0) + 1);
  }
  const asalSekolahTeratas = Array.from(asalMap.entries())
    .map(([asal, jumlah]) => ({ asal, jumlah }))
    .sort((a, b) => b.jumlah - a.jumlah)
    .slice(0, 5);

  // Audit Kualitas Data & Kesiapan EMIS/RDM
  const masalahDataAudit: HasilAnalitikDasbor['masalahDataAudit'] = [];
  for (const s of params.siswa) {
    if (!s.nik || s.nik.trim().length < 16) {
      masalahDataAudit.push({
        id: `audit-nik-${s.id}`,
        tipe: 'NIK Kosong',
        entitas: `${s.nama} (${s.kelas})`,
        keterangan: s.nik ? `NIK hanya ${s.nik.length} digit (wajib 16 digit EMIS)` : 'NIK belum diisi di Buku Induk',
        targetView: 'operasional',
        targetSubTab: 'siswa',
      });
    }
    if (!s.nisn || s.nisn.trim().length !== 10) {
      masalahDataAudit.push({
        id: `audit-nisn-${s.id}`,
        tipe: 'NISN Tidak Valid',
        entitas: `${s.nama} (${s.kelas})`,
        keterangan: `NISN "${s.nisn || '-'}" harus 10 digit numerik`,
        targetView: 'operasional',
        targetSubTab: 'siswa',
      });
    }
  }
  for (const p of params.ppdb) {
    if (p.status === 'Diterima' && !p.migrated) {
      masalahDataAudit.push({
        id: `audit-ppdb-${p.id}`,
        tipe: 'PPDB Belum Migrasi',
        entitas: `${p.nama} (${p.noReg})`,
        keterangan: `Sudah berstatus Diterima untuk rombel ${p.targetKelas}, belum dipindahkan ke Buku Induk`,
        targetView: 'operasional',
        targetSubTab: 'ppdb',
      });
    }
  }
  for (const m of params.mapel) {
    if (!m.sinkronRDM) {
      masalahDataAudit.push({
        id: `audit-rdm-${m.id}`,
        tipe: 'RDM Belum Sinkron',
        entitas: `${m.mapel} (Kelas ${m.tingkat})`,
        keterangan: `Nilai pengampu ${m.guruPengampu} menunggu sinkronisasi ke RDM`,
        targetView: 'integrasi',
      });
    }
  }

  const totalCheckpoints = params.siswa.length * 2 + params.ppdb.length + params.mapel.length;
  const skorKesiapanEMIS =
    totalCheckpoints > 0
      ? Number(Math.max(0, ((totalCheckpoints - masalahDataAudit.length) / totalCheckpoints) * 100).toFixed(1))
      : 100;

  // Mesin Rekomendasi Keputusan Cepat
  const rekomendasi: RekomendasiKeputusan[] = [];

  const belumMigrasiCount = masalahDataAudit.filter((m) => m.tipe === 'PPDB Belum Migrasi').length;
  if (belumMigrasiCount > 0 || ppdbMenunggu > 0) {
    rekomendasi.push({
      id: 'rec-ppdb',
      prioritas: ppdbMenunggu > 1 || belumMigrasiCount > 0 ? 'Tinggi' : 'Sedang',
      kategori: 'Kesiswaan & PPDB',
      judul: `${ppdbMenunggu} pendaftar menunggu verifikasi & ${belumMigrasiCount} siap migrasi`,
      ringkasan:
        'Selesaikan verifikasi berkas PPDB dan migrasikan pendaftar berstatus Diterima ke Buku Induk agar NIS dan rombel VII-A–VII-E terkunci otomatis.',
      tindakanLabel: 'Buka Loket PPDB',
      targetView: 'operasional',
      targetSubTab: 'ppdb',
    });
  }

  const siswaPerluPerhatian = siswaAktif.filter(
    (s) => (s.kehadiranPersen ?? 100) < 90 || (s.rataNilai ?? 100) < 78
  );
  if (siswaPerluPerhatian.length > 0 || totalAlpa > 2) {
    rekomendasi.push({
      id: 'rec-akademik',
      prioritas: 'Tinggi',
      kategori: 'Akademik',
      judul: `${siswaPerluPerhatian.length} siswa memerlukan pendampingan kehadiran & nilai`,
      ringkasan: `Terdeteksi ${totalAlpa} ketidakhadiran tanpa keterangan (Alpa) pada jurnal berjalan. Jadwalkan tindak lanjut Wali Kelas sebelum ASAS.`,
      tindakanLabel: 'Analisis Akademik',
      targetView: 'akademik',
    });
  }

  const pilarTerendah = [...pancaCintaDistribusi].sort((a, b) => a.jumlah - b.jumlah)[0];
  if (pilarTerendah && totalJurnal > 0) {
    rekomendasi.push({
      id: 'rec-panca-cinta',
      prioritas: pilarTerendah.jumlah === 0 ? 'Tinggi' : 'Sedang',
      kategori: 'Kurikulum Panca Cinta',
      judul: `Perkuat insersi "${pilarTerendah.labelPendek}" di jurnal pembelajaran`,
      ringkasan: `Pilar ${pilarTerendah.pilar} baru tercatat pada ${pilarTerendah.jumlah} dari ${totalJurnal} entri jurnal (${pilarTerendah.persen}%).`,
      tindakanLabel: 'Input Jurnal Guru',
      targetView: 'operasional',
      targetSubTab: 'jurnal',
    });
  }

  const nikNisnIssues = masalahDataAudit.filter(
    (m) => m.tipe === 'NIK Kosong' || m.tipe === 'NISN Tidak Valid'
  ).length;
  if (nikNisnIssues > 0) {
    rekomendasi.push({
      id: 'rec-emis',
      prioritas: 'Sedang',
      kategori: 'Integritas Data',
      judul: `${nikNisnIssues} anomali NIK/NISN terdeteksi untuk pelaporan EMIS 4.0`,
      ringkasan: `Skor kesiapan EMIS saat ini ${skorKesiapanEMIS}%. Lengkapi NIK 16 digit dan NISN 10 digit sebelum tenggat tarik data Kemenag.`,
      tindakanLabel: 'Audit Sumber Data',
      targetView: 'integrasi',
    });
  }

  if (rekomendasi.length === 0) {
    rekomendasi.push({
      id: 'rec-optimal',
      prioritas: 'Optimal',
      kategori: 'Integritas Data',
      judul: 'Seluruh indikator akademik & administrasi dalam kondisi optimal',
      ringkasan: 'Data Buku Induk, PPDB, Jurnal Panca Cinta, dan RDM tersinkronisasi penuh.',
      tindakanLabel: 'Lihat Sumber Data',
      targetView: 'integrasi',
    });
  }

  return {
    totalSiswaAktif: siswaAktif.length,
    totalSiswaSemuaStatus: filteredSiswa.length,
    lakiAktif,
    perempuanAktif,
    persenKehadiran,
    totalAbsenAlpa: totalAlpa,
    totalAbsenSakitIzin: totalSakitIzin,
    rataNilaiAkademik,
    persenKetuntasanKKM,
    totalPPDB: filteredPPDB.length,
    ppdbMenunggu,
    ppdbDiterima,
    ppdbPerbaikan,
    ppdbDitolak,
    ppdbTerserapBukuInduk,
    konversiPPDBPersen,
    totalJurnal,
    totalSuratKeluar: params.surat.length,
    skorKesiapanEMIS,
    rombelBreakdown,
    pancaCintaDistribusi,
    ppdbPerJalur,
    asalSekolahTeratas,
    masalahDataAudit,
    rekomendasi,
  };
}

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseStudentCsv(csvText: string): { valid: Siswa[]; errors: string[] } {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { valid: [], errors: ['Berkas CSV kosong atau tidak memiliki baris data.'] };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idxNama = headers.findIndex((h) => h.includes('nama'));
  const idxNis = headers.findIndex((h) => h === 'nis');
  const idxNisn = headers.findIndex((h) => h.includes('nisn'));
  const idxKelas = headers.findIndex((h) => h.includes('kelas') || h.includes('rombel'));
  const idxJk = headers.findIndex((h) => h === 'jk' || h.includes('kelamin'));

  if (idxNama === -1 || idxNis === -1) {
    return {
      valid: [],
      errors: ['Header CSV wajib memuat minimal kolom "NIS" dan "Nama".'],
    };
  }

  const valid: Siswa[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const nama = cols[idxNama] ?? '';
    const nis = cols[idxNis] ?? '';
    if (!nama || !nis) {
      errors.push(`Baris ${i + 1}: NIS atau Nama kosong.`);
      continue;
    }
    const rawJk = (cols[idxJk] ?? 'L').toUpperCase();
    const jk = rawJk.startsWith('P') ? 'P' : 'L';
    const kelas = (idxKelas >= 0 && cols[idxKelas]) ? cols[idxKelas] : 'VII-A';

    valid.push({
      id: `S-CSV-${Date.now()}-${i}`,
      nis,
      nisn: idxNisn >= 0 ? cols[idxNisn] ?? '' : '',
      nik: '',
      nama,
      jk,
      ttl: 'Bogor, -',
      kelas,
      status: 'Aktif',
      noSK: '',
      asal: 'Import CSV',
      ayah: '-',
      ibu: '-',
      hp: '-',
      alamat: 'Kota Bogor',
      rataNilai: 82,
      kehadiranPersen: 95,
    });
  }

  return { valid, errors };
}

export function generateCsvContent(headers: string[], rows: Array<Array<string | number>>): string {
  return (
    '\uFEFF' +
    [
      headers.join(','),
      ...rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n')
  );
}
