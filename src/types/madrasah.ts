export type JenisKelamin = 'L' | 'P';

export type StatusSiswa = 'Aktif' | 'Mutasi' | 'Lulus';

export type TingkatKelas = 'Semua' | 'VII' | 'VIII' | 'IX';

export type JalurPPDB = 'Reguler' | 'Prestasi' | 'Tahfidz' | 'Afirmasi';

export type StatusPPDB = 'Menunggu' | 'Diterima' | 'Perbaikan' | 'Ditolak';

export type PilarPancaCinta =
  | '1. Cinta Allah & Rasul-Nya'
  | '2. Cinta Ilmu Pengetahuan'
  | '3. Cinta Lingkungan'
  | '4. Cinta Diri & Sesama'
  | '5. Cinta Tanah Air';

export type PeranPengguna = 'Kepala Madrasah' | 'Operator' | 'Guru' | 'Tata Usaha';

export interface AkunGTK {
  id: string;
  nama: string;
  peran: PeranPengguna;
  user: string;
  pass?: string;
  passwordHash?: string;
  passwordUpdatedAt?: string;
  isDefaultPassword?: boolean;
  mustChangePassword?: boolean;
}

export type StatusKepegawaianGuru = 'PNS Kemenag' | 'PNS' | 'PPPK' | 'GTY' | 'GTT';

export type StatusSertifikasiGuru =
  | 'Belum Bersertifikat'
  | 'Sudah Bersertifikat'
  | 'Inpassing Kemenag';

export type KategoriGtk = 'Guru' | 'Tata Usaha';

export type JenisDokumenGtk =
  | 'SK Pengangkatan'
  | 'Ijazah Terakhir'
  | 'KTP & KK'
  | 'Sertifikat Pendidik / NRG'
  | 'SK Tugas Mengajar / TU'
  | 'Lainnya';

export interface DokumenKelengkapanGTK {
  id: string;
  jenisDokumen: JenisDokumenGtk;
  namaFile: string;
  ukuranKb: number;
  tanggalUnggah: string;
  diunggahOleh: string;
}

export type StatusAktifGTK = 'Aktif' | 'Tidak Aktif';

export type AlasanNonaktifGTK =
  | 'Pensiun / Purna Tugas'
  | 'Mutasi ke Madrasah/Sekolah Lain'
  | 'Mengundurkan Diri'
  | 'Selesai Kontrak (GTT)'
  | 'Tugas Belajar / Cuti Panjang'
  | 'Lainnya';

export interface DataGuruLengkap {
  id: string;
  kategoriGtk?: KategoriGtk;
  statusAktif?: StatusAktifGTK;
  tanggalNonaktif?: string;
  alasanNonaktif?: string;
  catatanRiwayat?: string;
  nama: string;
  nuptk: string;
  nip: string;
  nik: string;
  jk: JenisKelamin;
  tempatLahir?: string;
  tanggalLahir?: string;
  ttl: string;
  pendidikan: string;
  statusKepegawaian: StatusKepegawaianGuru;
  jabatan: string;
  mapelUtama: string;
  jtmPerMinggu: number;
  sertifikasi: boolean;
  inpassingKemenag?: boolean;
  statusSertifikasi?: StatusSertifikasiGuru;
  nrg: string;
  tmtMengajar: string;
  hp: string;
  email: string;
  alamat: string;
  statusSimpatika: 'Aktif / Valid' | 'Perlu Verval';
  dokumenKelengkapan?: DokumenKelengkapanGTK[];
}

export interface RiwayatGuruNonaktif {
  id: string;
  guruIdAsal: string;
  kategoriGtk: KategoriGtk;
  nama: string;
  nuptk: string;
  nip: string;
  nik: string;
  jabatanTerakhir: string;
  mapelTerakhir: string;
  statusKepegawaian: StatusKepegawaianGuru;
  tmtMengajar: string;
  tanggalNonaktif: string;
  alasanNonaktif: string;
  catatanTambahan: string;
  statusRiwayat: 'Nonaktif Mengajar' | 'Dihapus dari Daftar Aktif';
  dicatatOleh: string;
  waktuPencatatan: string;
  snapshotData: DataGuruLengkap;
}

export interface ItemGaleri {
  id: number;
  kategori: 'keagamaan' | 'akademik' | 'ekskul';
  labelKategori: string;
  judul: string;
  tanggal: string;
  ikon: 'book-open' | 'flask-conical' | 'sprout' | 'compass' | 'laptop' | 'music';
  gradasi: string;
  deskripsi: string;
  fotoUrl?: string;
}

export type KategoriPengumumanPortal =
  | 'Pengumuman'
  | 'Surat Edaran'
  | 'Prestasi'
  | 'Agenda';

export interface ItemPengumumanPortal {
  id: string;
  kategori: KategoriPengumumanPortal;
  judul: string;
  nomorSurat?: string;
  tanggal: string;
  ringkasan: string;
  detail: string;
  penulis: string;
  sorotan?: boolean;
  fotoUrls?: string[];
}

export type ViewId =
  | 'overview'
  | 'akademik'
  | 'ppdb'
  | 'operasional'
  | 'integrasi'
  | 'publik';

export interface Siswa {
  id: string;
  nis: string;
  nisn: string;
  nik: string;
  nama: string;
  jk: JenisKelamin;
  ttl: string;
  kelas: string; // e.g., VII-A .. IX-E
  status: StatusSiswa;
  noSK: string;
  asal: string;
  ayah: string;
  ibu: string;
  hp: string;
  alamat: string;
  rataNilai?: number;
  kehadiranPersen?: number;
}

export interface PendaftarPPDB {
  id: string;
  noReg: string;
  tanggal: string;
  jalur: JalurPPDB;
  nama: string;
  nisn: string;
  nik: string;
  jk: JenisKelamin;
  ttl: string;
  asal: string;
  ayah: string;
  ibu: string;
  hp: string;
  alamat: string;
  berkas: string[];
  status: StatusPPDB;
  noSK: string;
  targetKelas: string;
  migrated: boolean;
}

export interface JurnalMengajar {
  id: string;
  tanggal: string;
  jam: string;
  guru: string;
  mapel: string;
  kelas: string;
  materi: string;
  pancaCinta: PilarPancaCinta;
  hadir: number;
  sakit: number;
  izin: number;
  alpa: number;
}

export interface ArsipSurat {
  id: string;
  nomor: string;
  jenis: string;
  nama: string;
  keperluan: string;
  tanggal: string;
}

export interface CapaianMapel {
  id: string;
  mapel: string;
  kelompok: 'PAI & Bahasa Arab' | 'Umum & Sains' | 'Muatan Lokal';
  tingkat: 'VII' | 'VIII' | 'IX';
  kkm: number;
  rataRata: number;
  tuntasPersen: number;
  guruPengampu: string;
  sinkronRDM: boolean;
}

export interface TrenBulanan {
  bulan: string;
  kehadiran: number;
  rataNilai: number;
  entriJurnal: number;
}

export interface SumberDataIntegrasi {
  id: string;
  nama: string;
  kategori: 'Internal Madrasah' | 'Kementerian Agama' | 'Asesmen Digital';
  status: 'Terhubung' | 'Perlu Sinkron' | 'Terjadwal';
  terakhirSinkron: string;
  jumlahRekord: number;
  latensiMs: number;
  enkripsi: string;
  deskripsi: string;
}

export interface LogAudit {
  id: string;
  waktu: string;
  aktor: string;
  peran: PeranPengguna;
  aksi: string;
  sumber: string;
  status: 'Berhasil' | 'Peringatan';
}

export interface ProfilPimpinan {
  namaKamad: string;
  nipKamad: string;
  noSKDefault: string;
  tglSKDefault: string;
  fotoKamadUrl?: string;
}

export interface SlotJadwal {
  jam: string;
  waktu: string;
  mapel: string;
  guru: string;
  pilar: PilarPancaCinta;
}

export interface FilterAnalitik {
  tingkat: TingkatKelas;
  rombel: string;
  jalurPPDB: 'Semua' | JalurPPDB;
  pencarian: string;
}

export interface RekomendasiKeputusan {
  id: string;
  prioritas: 'Tinggi' | 'Sedang' | 'Optimal';
  kategori: 'Akademik' | 'Kesiswaan & PPDB' | 'Kurikulum Panca Cinta' | 'Integritas Data';
  judul: string;
  ringkasan: string;
  tindakanLabel: string;
  targetView: ViewId;
  targetSubTab?: 'siswa' | 'ppdb' | 'jurnal' | 'surat';
}

export interface RingkasanRombel {
  rombel: string;
  tingkat: 'VII' | 'VIII' | 'IX';
  laki: number;
  perempuan: number;
  total: number;
  kapasitas: number;
  okupansiPersen: number;
  rataNilai: number;
  kehadiranPersen: number;
}

export interface HasilAnalitikDasbor {
  totalSiswaAktif: number;
  totalSiswaSemuaStatus: number;
  lakiAktif: number;
  perempuanAktif: number;
  persenKehadiran: number;
  totalAbsenAlpa: number;
  totalAbsenSakitIzin: number;
  rataNilaiAkademik: number;
  persenKetuntasanKKM: number;
  totalPPDB: number;
  ppdbMenunggu: number;
  ppdbDiterima: number;
  ppdbPerbaikan: number;
  ppdbDitolak: number;
  ppdbTerserapBukuInduk: number;
  konversiPPDBPersen: number;
  totalJurnal: number;
  totalSuratKeluar: number;
  skorKesiapanEMIS: number;
  rombelBreakdown: RingkasanRombel[];
  pancaCintaDistribusi: Array<{
    pilar: PilarPancaCinta;
    labelPendek: string;
    jumlah: number;
    persen: number;
  }>;
  ppdbPerJalur: Array<{
    jalur: JalurPPDB;
    jumlah: number;
    diterima: number;
    persen: number;
  }>;
  asalSekolahTeratas: Array<{
    asal: string;
    jumlah: number;
  }>;
  masalahDataAudit: Array<{
    id: string;
    tipe: 'NIK Kosong' | 'NISN Tidak Valid' | 'PPDB Belum Migrasi' | 'RDM Belum Sinkron';
    entitas: string;
    keterangan: string;
    targetView: ViewId;
    targetSubTab?: 'siswa' | 'ppdb' | 'jurnal' | 'surat';
  }>;
  rekomendasi: RekomendasiKeputusan[];
}

export type JenisAsesmen = 'AM' | 'PTS' | 'PAS';

export type TipeSoalCBT =
  | 'PG'
  | 'PG_KOMPLEKS'
  | 'BENAR_SALAH'
  | 'MENJODOHKAN'
  | 'ISIAN_SINGKAT'
  | 'URAIAN';

export type LevelKognitif = 'L1' | 'L2' | 'L3';

export interface PernyataanBS {
  teks: string;
  benar: boolean;
}

export interface PasanganJodoh {
  premis: string;
  respon: string;
}

export interface SoalCBT {
  id: string;
  kode: string;
  mapel: string;
  kelompok: 'PAI & Bahasa Arab' | 'Umum & Sains';
  tingkat: 'VII' | 'VIII' | 'IX';
  jenisUjian: JenisAsesmen;
  tipeSoal: TipeSoalCBT;
  levelKognitif: LevelKognitif;
  kompetensiDasar: string;
  referensiJuknis: string;
  stimulus?: string;
  pertanyaan: string;
  opsi?: string[];
  jawabanPG?: number;
  jawabanPGKompleks?: number[];
  pernyataanBS?: PernyataanBS[];
  pasanganMenjodohkan?: PasanganJodoh[];
  jawabanSingkat?: string;
  kunciUraian?: string;
  bobot: number;
  pembahasan: string;
  pilarPancaCinta: PilarPancaCinta;
  pembuat: string;
}

export interface PaketUjianCBT {
  id: string;
  kodeToken: string;
  judul: string;
  jenis: JenisAsesmen;
  mapel: string;
  tingkat: 'VII' | 'VIII' | 'IX';
  durasiMenit: number;
  tanggalPelaksanaan: string;
  status: 'Aktif' | 'Terjadwal' | 'Selesai';
  acakSoal: boolean;
  kkm: number;
  soalIds: string[];
  pengampu: string;
}

export type JawabanPesertaItem =
  | { tipe: 'PG'; pilihan: number | null }
  | { tipe: 'PG_KOMPLEKS'; pilihan: number[] }
  | { tipe: 'BENAR_SALAH'; pilihan: Array<boolean | null> }
  | { tipe: 'MENJODOHKAN'; pasangan: Array<string> }
  | { tipe: 'ISIAN_SINGKAT'; teks: string }
  | { tipe: 'URAIAN'; teks: string };

export interface HasilUjianCBT {
  id: string;
  paketId: string;
  judulUjian: string;
  jenis: JenisAsesmen;
  mapel: string;
  tingkat: 'VII' | 'VIII' | 'IX';
  namaPeserta: string;
  kelas: string;
  skorAkhir: number;
  jumlahBenar: number;
  totalSoal: number;
  lulusKKM: boolean;
  durasiDetik: number;
  waktuSelesai: string;
  statusSinkronRDM: boolean;
  perluKoreksiUraian: boolean;
}

export type StatusSupervisi = 'Terverifikasi' | 'Menunggu Telaah' | 'Perlu Revisi';

export interface LangkahPembelajaran {
  pendahuluan: string;
  inti: string;
  penutup: string;
}

export interface ModulAjarPancaCinta {
  id: string;
  kode: string;
  judul: string;
  mapel: string;
  kelompok: 'PAI & Bahasa Arab' | 'Umum & Sains' | 'Muatan Lokal';
  fase: 'Fase D';
  tingkat: 'VII' | 'VIII' | 'IX';
  semester: 'Ganjil' | 'Genap';
  alokasiJP: number;
  pertemuan: number;
  penyusun: string;
  regulasiAcuan: string;
  capaianPembelajaran: string;
  tujuanPembelajaran: string[];
  pancaCintaUtama: PilarPancaCinta;
  nilaiRahmatanLilAlamin: string;
  pemantikEmosional: string;
  langkah: LangkahPembelajaran;
  diferensiasi: string;
  asesmenFormatif: string;
  asesmenSumatif: string;
  lkpdRingkas: string;
  statusSupervisi: StatusSupervisi;
  skorSupervisi?: number;
  catatanSupervisor?: string;
  tanggalDiperbarui: string;
}

export interface AtpItem {
  id: string;
  kodeTP: string;
  mapel: string;
  tingkat: 'VII' | 'VIII' | 'IX';
  semester: 'Ganjil' | 'Genap';
  elemenCP: string;
  rumusanTP: string;
  alurUrutan: number;
  jp: number;
  pancaCinta: PilarPancaCinta;
  indikatorKetercapaian: string;
  metodeAsesmen: string;
  regulasi: string;
}

export interface ProtaItem {
  id: string;
  mapel: string;
  tingkat: 'VII' | 'VIII' | 'IX';
  semester: 'Ganjil' | 'Genap';
  pokokMateri: string;
  kodeTP: string;
  jpAlokasi: number;
  jpStandarKMA: number;
  mingguEfektif: number;
  pancaCinta: PilarPancaCinta;
  agendaP5RA: string;
}

export interface PromesItem {
  id: string;
  mapel: string;
  tingkat: 'VII' | 'VIII' | 'IX';
  semester: 'Ganjil' | 'Genap';
  temaMateri: string;
  jp: number;
  bulanDistribusi: string;
  pekanAktif: number[]; // pekan 1..18 dalam semester
  pancaCinta: PilarPancaCinta;
  asesmenJadwal: string;
}

export interface PanduanInsersiPilar {
  pilar: PilarPancaCinta;
  kode: string;
  landasanNilai: string;
  indikatorKelas: string[];
  strategiPendahuluan: string;
  strategiInti: string;
  strategiPenutupAsesmen: string;
  rubrikBuktiSupervisi: string;
}

export interface KriteriaSupervisiKemenag {
  id: string;
  kelompok: 'Identitas & Kalender' | 'Prota, Promes & ATP' | 'Modul Ajar & Insersi Panca Cinta' | 'Asesmen & Tindak Lanjut';
  indikator: string;
  acuanJuknis: string;
}

export interface SupervisiAkademikRecord {
  id: string;
  modulId: string;
  judulModul: string;
  mapel: string;
  guru: string;
  supervisor: string;
  tanggal: string;
  skorPerKriteria: Record<string, 1 | 2 | 3 | 4>;
  nilaiAkhirPersen: number;
  predikat: 'Amat Baik' | 'Baik' | 'Cukup' | 'Perlu Pembinaan';
  rekomendasiTindakLanjut: string;
  catatan: string;
}


