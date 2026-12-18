import {
  AtpItem,
  ModulAjarPancaCinta,
  PanduanInsersiPilar,
  PromesItem,
  ProtaItem,
  SupervisiAkademikRecord,
} from '../types/madrasah';

export const REFERENSI_PERANGKAT_KEMENAG = [
  {
    kode: 'KMA No. 450 Tahun 2024',
    judul: 'Pedoman Implementasi Kurikulum Merdeka pada Madrasah (RA, MI, MTs, MA/MAK)',
    ringkasan:
      'Mengatur struktur kurikulum MTs Fase D (Kelas VII–IX), alokasi JP intrakurikuler per minggu efektif (36 pekan/tahun), serta P5PPRA yang memadukan karakter Pancasila dan nilai Rahmatan lil Alamin.',
  },
  {
    kode: 'Kepdirjen Pendis No. 3211/2022 & KMA 183/2019',
    judul: 'Capaian Pembelajaran PAI dan Bahasa Arab pada Madrasah',
    ringkasan:
      'Menjadi acuan perumusan Tujuan Pembelajaran (TP) dan Alur Tujuan Pembelajaran (ATP) untuk rumpun Al-Qur\'an Hadis, Akidah Akhlak, Fikih, SKI, dan Bahasa Arab Fase D.',
  },
  {
    kode: 'Kurikulum Berbasis Cinta (KBC) Kemenag RI',
    judul: 'Panduan Insersi Nilai Panca Cinta pada Intrakurikuler & Kokurikuler',
    ringkasan:
      'Mengintegrasikan 5 pilar Panca Cinta (Allah & Rasul-Nya, Ilmu Pengetahuan, Lingkungan, Diri & Sesama, Tanah Air) sebagai ruh pembelajaran yang hangat, reflektif, humanis, dan anti-perundungan.',
  },
  {
    kode: 'KMA No. 624/2021 & SK Dirjen Pendis No. 6335/2021',
    judul: 'Petunjuk Teknis Supervisi Pembelajaran pada Madrasah Tsanawiyah (MTs)',
    ringkasan:
      'Standar instrumen telaah pra-supervisi atas Prota, Promes, ATP, Modul Ajar, asesmen autentik, observasi kelas, serta tindak lanjut coaching dan PKB guru oleh Kepala/Pengawas Madrasah.',
  },
];

export const PANDUAN_INSERSI_PANCA_CINTA: PanduanInsersiPilar[] = [
  {
    pilar: '1. Cinta Allah & Rasul-Nya',
    kode: 'KBC-01',
    landasanNilai:
      'Menumbuhkan kesadaran spiritual (iman, ihsan, tadabbur ayat kauniyah/qauliyah) dan meneladani akhlak mulia Rasulullah SAW dalam setiap disiplin ilmu—bukan sekadar hafalan ritual.',
    indikatorKelas: [
      'Pembelajaran diawali doa khusyuk dan refleksi niat belajar sebagai ibadah.',
      'Guru mengaitkan konsep keilmuan (agama maupun sains) dengan kebesaran Allah SWT.',
      'Membiasakan adab menuntut ilmu, salam, jujur saat asesmen, serta meneladani sifat Amanah dan Fathanah.',
    ],
    strategiPendahuluan:
      'Circle time 5 menit: apersepsi tadabbur ayat pendek atau kisah keteladanan Nabi yang relevan dengan topik hari itu serta afirmasi syukur.',
    strategiInti:
      'Analisis studi kasus bermuatan amanah/kejujuran (Fikih, Al-Qur\'an Hadis, maupun Matematika muamalah/IPA penciptaan alam) tanpa memaksa atau menghakimi siswa.',
    strategiPenutupAsesmen:
      'Jurnal refleksi diri singkat: "Hikmah syukur dan amal nyata apa yang akan aku praktikkan di rumah hari ini?"',
    rubrikBuktiSupervisi:
      'Tercantum jelas pada Tujuan Pembelajaran/Pemantik Modul Ajar serta muncul di lembar refleksi sikap peserta didik.',
  },
  {
    pilar: '2. Cinta Ilmu Pengetahuan',
    kode: 'KBC-02',
    landasanNilai:
      'Menyalakan rasa ingin tahu, nalar kritis (HOTS C4–C6), literasi numerasi/digital, dan kegemaran membaca sebagai budaya cendekiawan muslim.',
    indikatorKelas: [
      'Peserta didik didorong bertanya ("mengapa" dan "bagaimana") dalam suasana aman dari cemoohan.',
      'Memanfaatkan sumber belajar otentik, literasi data nyata, eksperimen sederhana, atau media TIK madrasah.',
      'Menghargai proses mencoba dan memperbaiki kesalahan sebagai bagian bertumbuhnya nalar ilmiah.',
    ],
    strategiPendahuluan:
      'Pertanyaan pemantik berbasis fenomena nyata sekitar Bogor (data riil, teks berita, atau teka-teki logika) untuk mengaktifkan rasa penasaran siswa.',
    strategiInti:
      'Pembelajaran berbasis inkuiri/masalah (PBL): siswa mengolah data di LKPD secara kolaboratif dan mempresentasikan temuannya dengan argumen logis.',
    strategiPenutupAsesmen:
      'Asesmen formatif HOTS (analisis kasus atau pemecahan masalah terbuka) serta umpan balik konstruktif tanpa merendahkan nilai siswa yang masih berkembang.',
    rubrikBuktiSupervisi:
      'LKPD menuntut penalaran tingkat tinggi (L3/HOTS) serta terdapat diferensiasi proses/konten bagi beragam kesiapan belajar siswa.',
  },
  {
    pilar: '3. Cinta Lingkungan',
    kode: 'KBC-03',
    landasanNilai:
      'Menanamkan peran manusia sebagai khalifah pemakmur bumi (ri\'ayatul bi\'ah), hemat energi, pengurangan sampah plastik, serta kepedulian ekologis di kampus madrasah.',
    indikatorKelas: [
      'Menjaga kebersihan kelas dan area belajar sebelum maupun sesudah pelajaran berakhir (Operasi Semut 2 menit).',
      'Menggunakan bahan ajar ramah lingkungan atau proyek pemanfaatan limbah/taman madrasah.',
      'Mengaitkan topik ajar dengan keberlanjutan alam dan kelestarian ekosistem Kota Bogor.',
    ],
    strategiPendahuluan:
      'Pemeriksaan kerapian bangku & kebiasaan membawa botol minum guna ulang (zero-plastic habit) sebelum membuka materi.',
    strategiInti:
      'Proyek kontekstual atau observasi langsung taman/komposter MTsS Nurrosyidiyah (IPA, IPS, Bahasa Indonesia teks laporan observasi, atau Fikih thaharah & konservasi air).',
    strategiPenutupAsesmen:
      'Aksi nyata kelas hemat listrik/air dan rubrik observasi tanggung jawab menjaga lingkungan belajar.',
    rubrikBuktiSupervisi:
      'Adanya aktivitas kelas atau produk LKPD yang mengarah pada aksi ekologis dan pembiasaan kebersihan terukur.',
  },
  {
    pilar: '4. Cinta Diri & Sesama',
    kode: 'KBC-04',
    landasanNilai:
      'Mewujudkan madrasah ramah anak, anti-perundungan (anti-bullying), penghargaan terhadap keragaman kemampuan, pengendalian emosi sehat, dan empati sosial.',
    indikatorKelas: [
      'Komunikasi guru dan siswa berlangsung santun, penuh kasih sayang, tanpa sarkasme atau hukuman merendahkan.',
      'Penerapan cek emosi awal (mood check-in) dan kerja kelompok inklusif lintas kemampuan.',
      'Siswa saling mendengarkan saat teman berpendapat serta memberi apresiasi.',
    ],
    strategiPendahuluan:
      'Check-in perasaan siswa ("Hari ini hatiku seperti cuaca apa?") atau sapaan hangat guru untuk memastikan kesiapan emosional peserta didik.',
    strategiInti:
      'Diskusi kelompok berpasangan/heterogen dengan aturan kelas (kesepakatan aman berbicara) serta simulasi empati dan mediasi konflik sebaya.',
    strategiPenutupAsesmen:
      'Penilaian antarteman (peer-feedback) yang fokus pada kata-kata apresiatif dan dukungan sebaya.',
    rubrikBuktiSupervisi:
      'Tertulis kesepakatan kelas positif, pengelompokan inklusif di langkah inti, serta strategi pendampingan siswa berkesulitan belajar.',
  },
  {
    pilar: '5. Cinta Tanah Air',
    kode: 'KBC-05',
    landasanNilai:
      'Menguatkan moderasi beragama (wasathiyah), penghargaan terhadap budaya lokal Sunda/Nusantara, disiplin kebangsaan, dan tanggung jawab sosial sebagai warga Indonesia.',
    indikatorKelas: [
      'Menghargai keragaman latar belakang suku, adat, dan pendapat dengan sikap tasamuh (toleran).',
      'Mengangkat kearifan lokal Jawa Barat/Bogor dan kontribusi ulama-pahlawan Nusantara dalam materi.',
      'Melatih musyawarah mufakat dalam setiap pengambilan keputusan kelas.',
    ],
    strategiPendahuluan:
      'Menyapa dengan kearifan lokal santun atau mengaitkan topik dengan momentum kebangsaan dan persatuan masyarakat sekitar.',
    strategiInti:
      'Proyek/diskusi pemecahan isu sosial kemasyarakatan berbasis nilai musyawarah (syura), gotong royong, dan moderasi beragama.',
    strategiPenutupAsesmen:
      'Rubrik sikap toleransi dan komitmen kontribusi nyata bagi lingkungan masyarakat/madrasah.',
    rubrikBuktiSupervisi:
      'Tercantum integrasi nilai P5PPRA (Tawassuth, Tasamuh, Muwathanah) secara kontekstual pada Modul Ajar maupun Prota/Promes.',
  },
];

export const SEED_MODUL_AJAR: ModulAjarPancaCinta[] = [
  {
    id: 'MA-1',
    kode: 'MA-QH-VII-01',
    judul: 'Memperindah Bacaan Al-Qur\'an dengan Hukum Mad Thabi\'i & Mad Far\'i serta Tadabbur Alam',
    mapel: "Al-Qur'an Hadis",
    kelompok: 'PAI & Bahasa Arab',
    fase: 'Fase D',
    tingkat: 'VII',
    semester: 'Ganjil',
    alokasiJP: 4,
    pertemuan: 2,
    penyusun: 'Ust. Ahmad Fauzi, S.Pd.I',
    regulasiAcuan: 'KMA No. 450 Tahun 2024 & Kepdirjen Pendis No. 3211 Tahun 2022',
    capaianPembelajaran:
      'Peserta didik mampu membaca, menghafal, memahami, dan menganalisis hukum bacaan tajwid (Mad) dalam ayat Al-Qur\'an pilihan secara tartil serta merefleksikannya dalam perilaku keseharian.',
    tujuanPembelajaran: [
      'Mengidentifikasi perbedaan panjang bacaan Mad Thabi\'i, Mad Wajib Muttashil, dan Mad Jaiz Munfashil pada QS. Al-Baqarah & Al-Mulk.',
      'Mendemonstrasikan bacaan ayat Al-Qur\'an bertajwid tartil bersama kelompok sebaya secara saling menyemangati.',
      'Mengaitkan pesan ketelitian tajwid dengan kedisiplinan beribadah penuh kecintaan kepada Allah SWT.',
    ],
    pancaCintaUtama: '1. Cinta Allah & Rasul-Nya',
    nilaiRahmatanLilAlamin: 'Ta\'addub (Berkeadaban) & Qudwah (Keteladanan)',
    pemantikEmosional:
      'Circle time pembuka: menyimak murottal merdu Surat Al-Mulk lalu siswa berbagi perasaan ketenangan yang dirasakan setelah mendengar kalam Allah.',
    langkah: {
      pendahuluan:
        'Salam hangat, doa bersama, tadabbur singkat makna ketenangan membaca Al-Qur\'an, dan penyampaian tujuan belajar secara komunikatif (15 menit).',
      inti:
        '1) Eksplorasi audio-visual potongan ayat di papan/layar; 2) Klasifikasi kartu hukum Mad dalam kelompok kecil (talaqqi & koreksi sebaya yang santun tanpa mengejek); 3) Presentasi bacaan tartil (50 menit).',
      penutup:
        'Refleksi pribadi di kartu syukur, penguatan guru dengan apresiasi positif atas usaha tiap siswa, dan doa penutup (15 menit).',
    },
    diferensiasi:
      'Siswa pemula dibekali Mushaf berwarna tajwid dan audio lambat; siswa mahir ditantang menganalisis contoh Mad pada juz 30.',
    asesmenFormatif: 'Observasi talaqqi berpasangan menggunakan lembar simak sebaya.',
    asesmenSumatif: 'Praktik bacaan tartil QS. Al-Mulk ayat 1–5 dan 5 butir identifikasi hukum bacaan.',
    lkpdRingkas: 'Tabel klasifikasi 6 potongan ayat (Kode Ayat, Jenis Mad, Panjang Harakat, Hikmah Bacaan).',
    statusSupervisi: 'Terverifikasi',
    skorSupervisi: 94,
    catatanSupervisor: 'Sangat baik. Integrasi circle time dan koreksi sebaya tanpa perundungan sudah selaras KMA 624/2021.',
    tanggalDiperbarui: '2026-11-28',
  },
  {
    id: 'MA-2',
    kode: 'MA-AA-VIII-02',
    judul: 'Menghindari Akhlak Tercela (Ghibah, Fitnah, Namimah) & Membangun Madrasah Anti-Perundungan',
    mapel: 'Akidah Akhlak',
    kelompok: 'PAI & Bahasa Arab',
    fase: 'Fase D',
    tingkat: 'VIII',
    semester: 'Ganjil',
    alokasiJP: 4,
    pertemuan: 2,
    penyusun: 'Ust. Ahmad Fauzi, S.Pd.I',
    regulasiAcuan: 'KMA No. 450 Tahun 2024, Kepdirjen Pendis 3211/2022 & KBC Kemenag RI',
    capaianPembelajaran:
      'Peserta didik menganalisis bahaya perilaku tercela sosial dan merumuskan komitmen akhlak mahmudah dalam interaksi nyata maupun media sosial.',
    tujuanPembelajaran: [
      'Menganalisis dampak psikologis dan spiritual dari ghibah, fitnah, serta perundungan digital (cyberbullying).',
      'Merancang "Piagam Kelas Ramah & Saling Menjaga" sebagai wujud cinta diri dan sesama.',
    ],
    pancaCintaUtama: '4. Cinta Diri & Sesama',
    nilaiRahmatanLilAlamin: 'Tasamuh (Toleransi) & Tawassuth (Moderat)',
    pemantikEmosional:
      'Simulasi "Kertas Hati yang Terlipat": siswa melihat dampak kata-kata menyakitkan dan mendiskusikan cara memulihkan empati.',
    langkah: {
      pendahuluan:
        'Check-in kondisi emosi kelas, doa pembuka, dan pertanyaan pemantik tentang etika berkomentar di grup kelas (15 menit).',
      inti:
        '1) Bedah kasus skenario konflik antar-teman; 2) Role-play cara merespons ejekan dengan santun dan asertif; 3) Menyusun poster komitmen anti-bullying kelas VIII (50 menit).',
      penutup:
        'Penandatanganan bersama kesepakatan kelas ramah anak dan refleksi doa kebaikan untuk teman (15 menit).',
    },
    diferensiasi:
      'Siswa bebas memilih produk akhir: infografis digital, komik dakwah 4 panel, atau naskah mediasi teman sebaya.',
    asesmenFormatif: 'Catatan observasi empati dan partisipasi dalam simulasi mediasi.',
    asesmenSumatif: 'Rubrik penilaian karya Piagam Kelas Ramah & analisis studi kasus HOTS.',
    lkpdRingkas: 'Lembar analisis "Saring Sebelum Sharing" berdasar QS. Al-Hujurat ayat 12.',
    statusSupervisi: 'Terverifikasi',
    skorSupervisi: 92,
    catatanSupervisor: 'Contoh unggul insersi pilar ke-4 Panca Cinta di kelas VIII.',
    tanggalDiperbarui: '2026-12-01',
  },
  {
    id: 'MA-3',
    kode: 'MA-MAT-VIII-01',
    judul: 'Statistika Kontekstual: Menganalisis Sebaran Data Kehadiran & Prestasi Kelas Secara Kritis',
    mapel: 'Matematika',
    kelompok: 'Umum & Sains',
    fase: 'Fase D',
    tingkat: 'VIII',
    semester: 'Ganjil',
    alokasiJP: 5,
    pertemuan: 2,
    penyusun: 'Siti Aminah, S.Pd',
    regulasiAcuan: 'KMA No. 450 Tahun 2024 & SK Dirjen Pendis No. 6335 Tahun 2021',
    capaianPembelajaran:
      'Peserta didik dapat merumuskan pertanyaan, mengumpulkan, menyajikan, dan menganalisis data menggunakan mean, median, modus, serta jangkauan untuk mengambil keputusan.',
    tujuanPembelajaran: [
      'Menghitung ukuran pemusatan data (mean, median, modus) dari tabel data akademik madrasah yang disajikan.',
      'Menyimpulkan keputusan berbasis data secara jujur dan objektif untuk membantu teman meningkatkan ketuntasan belajar.',
    ],
    pancaCintaUtama: '2. Cinta Ilmu Pengetahuan',
    nilaiRahmatanLilAlamin: 'Tathawwur wa Ibtikar (Inovatif & Bernalar Ilmiah)',
    pemantikEmosional:
      'Menampilkan data anonim jam belajar & kehadiran mingguan lalu mengajak siswa menebak faktor yang paling berpengaruh.',
    langkah: {
      pendahuluan:
        'Doa pembuka, penyampaian manfaat statistika jujur dalam kehidupan (amanah data), dan review konsep diagram batang (15 menit).',
      inti:
        '1) Eksplorasi dataset nyata di LKPD; 2) Diskusi kelompok membandingkan kapan menggunakan mean vs median; 3) Presentasi temuan dan tanya jawab kritis (60 menit).',
      penutup:
        'Kesimpulan bersama, mini-kuis 2 soal aplikasi, dan apresiasi kelompok paling teliti (15 menit).',
    },
    diferensiasi:
      'Kelompok butuh bimbingan menggunakan data bilangan bulat 10 entri; kelompok mahir menganalisis data berkelompok dan pencilan (outlier).',
    asesmenFormatif: 'Koreksi langsung proses perhitungan kelompok di papan tulis.',
    asesmenSumatif: 'Soal HOTS interpretasi dua diagram batang & rekomendasi perbaikan nilai.',
    lkpdRingkas: 'Kasus: Membandingkan 2 tim OSIM berdasarkan rata-rata dan konsistensi nilai.',
    statusSupervisi: 'Menunggu Telaah',
    tanggalDiperbarui: '2026-11-30',
  },
  {
    id: 'MA-4',
    kode: 'MA-IPA-VII-03',
    judul: 'Ekologi Taman Madrasah: Interaksi Komponen Biotik-Abiotik & Komposter Limbah Organik',
    mapel: 'Ilmu Pengetahuan Alam (IPA)',
    kelompok: 'Umum & Sains',
    fase: 'Fase D',
    tingkat: 'VII',
    semester: 'Ganjil',
    alokasiJP: 4,
    pertemuan: 2,
    penyusun: 'Dedi Kurniawan, S.Si',
    regulasiAcuan: 'KMA No. 450 Tahun 2024 & Panduan KBC Ekoteologi Kemenag RI',
    capaianPembelajaran:
      'Peserta didik menganalisis interaksi antara makhluk hidup dan lingkungannya sehingga dapat merancang upaya pelestarian ekosistem sekitar.',
    tujuanPembelajaran: [
      'Mengidentifikasi komponen biotik dan abiotik di lingkungan kampus MTsS Nurrosyidiyah.',
      'Merancang langkah pengomposan daun kering taman madrasah sebagai aksi nyata Cinta Lingkungan.',
    ],
    pancaCintaUtama: '3. Cinta Lingkungan',
    nilaiRahmatanLilAlamin: 'Syura & Tanggung Jawab Ekologis (Khalifah fil Ardh)',
    pemantikEmosional:
      'Mengajak siswa membandingkan foto area hijau madrasah yang bersih dengan sudut yang masih terdapat sampah plastik.',
    langkah: {
      pendahuluan:
        'Operasi semut 2 menit, doa syukur atas nikmat udara bersih, dan pengarahan keselamatan observasi luar kelas (15 menit).',
      inti:
        '1) Pengamatan langsung plot 1x1 meter di taman madrasah; 2) Mencatat rantai makanan dan kondisi tanah; 3) Merumuskan aksi jadwal piket komposter kelas (50 menit).',
      penutup:
        'Pembersihan alat, refleksi komitmen pengurangan plastik sekali pakai, dan kesimpulan guru (15 menit).',
    },
    diferensiasi:
      'Penugasan fleksibel: laporan sketsa jaring-jaring makanan atau vlog observasi pendek 60 detik.',
    asesmenFormatif: 'Observasi ketelitian pencatatan data di lapangan.',
    asesmenSumatif: 'Rubrik laporan observasi ekosistem taman & desain poster hemat lingkungan.',
    lkpdRingkas: 'Panduan plot pengamatan ekosistem halaman MTsS Nurrosyidiyah.',
    statusSupervisi: 'Terverifikasi',
    skorSupervisi: 89,
    catatanSupervisor: 'Baik. Konteks nyata madrasah terasa kuat; pertahankan asesmen aksi lanjutan.',
    tanggalDiperbarui: '2026-11-29',
  },
  {
    id: 'MA-5',
    kode: 'MA-PP-VIII-01',
    judul: 'Moderasi Beragama & Musyawarah dalam Keberagaman Masyarakat Nusantara',
    mapel: 'Pendidikan Pancasila',
    kelompok: 'Umum & Sains',
    fase: 'Fase D',
    tingkat: 'VIII',
    semester: 'Ganjil',
    alokasiJP: 3,
    pertemuan: 1,
    penyusun: 'Hendra Wijaya, S.Pd',
    regulasiAcuan: 'KMA No. 450 Tahun 2024 & Program Prioritas Moderasi Beragama Kemenag RI',
    capaianPembelajaran:
      'Peserta didik memahami arti penting kebinekaan, persatuan, dan musyawarah mufakat sebagai pengamalan Pancasila dalam kehidupan berbangsa.',
    tujuanPembelajaran: [
      'Menjelaskan peran tokoh ulama dan pahlawan daerah Jawa Barat dalam menjaga persatuan bangsa.',
      'Mempraktikkan musyawarah mufakat yang menghargai suara minoritas dalam forum diskusi kelas.',
    ],
    pancaCintaUtama: '5. Cinta Tanah Air',
    nilaiRahmatanLilAlamin: 'Muwathanah (Kewarganegaraan) & I\'tidal (Adil)',
    pemantikEmosional:
      'Menampilkan kolase ragam budaya & rumah ibadah di Indonesia serta bertanya pengalaman berinteraksi harmonis dengan tetangga berbeda latar belakang.',
    langkah: {
      pendahuluan:
        'Menyanyikan bait lagu kebangsaan singkat atau refleksi nikmat kedamaian NKRI serta penyampaian alur diskusi (10 menit).',
      inti:
        '1) Diskusi dilema sosial "Menentukan kegiatan Bakti Sosial Rukun Tetangga"; 2) Simulasi musyawarah berkeadilan; 3) Merumuskan 3 prinsip moderasi beragama (45 menit).',
      penutup:
        'Umpan balik antar-kelompok dan peneguhan cinta tanah air sebagai bagian dari iman (15 menit).',
    },
    diferensiasi:
      'Bahan bacaan tersedia dalam format teks ringkas berpoin dan kartu skenario bergambar.',
    asesmenFormatif: 'Observasi etika menyimak dan menghargai pendapat teman saat musyawarah.',
    asesmenSumatif: 'Lembar analisis studi kasus moderasi dan kontribusi kebangsaan siswa MTs.',
    lkpdRingkas: 'Skenario musyawarah pembagian tugas piket Peringatan Hari Santri & Sumpah Pemuda.',
    statusSupervisi: 'Perlu Revisi',
    skorSupervisi: 71,
    catatanSupervisor: 'Tambahkan rubrik penskoran kuantitatif untuk simulasi musyawarah agar sesuai SK Dirjen Pendis 6335/2021.',
    tanggalDiperbarui: '2026-11-26',
  },
  {
    id: 'MA-6',
    kode: 'MA-FK-IX-01',
    judul: 'Fikih Muamalah & Kepedulian Sosial: Zakat, Infak, Sedekah dan Perhitungannya di Era Digital',
    mapel: 'Fikih',
    kelompok: 'PAI & Bahasa Arab',
    fase: 'Fase D',
    tingkat: 'IX',
    semester: 'Genap',
    alokasiJP: 4,
    pertemuan: 2,
    penyusun: 'Ust. Abdul Rahman, S.Ag',
    regulasiAcuan: 'KMA No. 450 Tahun 2024 & Kepdirjen Pendis No. 3211 Tahun 2022',
    capaianPembelajaran:
      'Peserta didik menganalisis ketentuan zakat, infak, sedekah, serta hikmah solidaritas ekonomi umat dalam mengatasi kesenjangan sosial.',
    tujuanPembelajaran: [
      'Menghitung besaran zakat mal dan zakat fitrah berdasarkan ketentuan nishab dan haul secara akurat.',
      'Merancang program Jumat Berkah kelas IX untuk membantu warga sekitar madrasah yang membutuhkan.',
    ],
    pancaCintaUtama: '4. Cinta Diri & Sesama',
    nilaiRahmatanLilAlamin: 'Tasamuh, Ta\'awun (Tolong-menolong) & Qudwah',
    pemantikEmosional:
      'Refleksi kisah keteladanan sahabat Abdurrahman bin Auf serta potensi infak kecil yang dikumpulkan bersama untuk sesama.',
    langkah: {
      pendahuluan:
        'Doa keberkahan rezeki, pengaitan konsep berhitung zakat dengan kehidupan keluarga, dan pembagian tim kerja (15 menit).',
      inti:
        '1) Bedah ketentuan nishab emas 85 gram; 2) Praktik menghitung kasus zakat keluarga dan menyusun daftar mustahik (8 asnaf); 3) Presentasi rencana aksi sosial kelas (50 menit).',
      penutup:
        'Refleksi kepedulian sosial siswa dan pengumpulan LKPD (15 menit).',
    },
    diferensiasi:
      'Latihan bertingkat dari hitungan zakat fitrah sederhana hingga studi kasus zakat profesi/perniagaan.',
    asesmenFormatif: 'Pengecekan langkah hitung nishab di papan diskusi.',
    asesmenSumatif: 'Soal hitung zakat kontekstual (PG Kompleks & Isian Singkat) plus proposal mini aksi sosial.',
    lkpdRingkas: 'Kalkulator kasus 8 asnaf dan simulasi penyaluran zakat transparan.',
    statusSupervisi: 'Menunggu Telaah',
    tanggalDiperbarui: '2026-12-01',
  },
];

export const SEED_ATP_FASE_D: AtpItem[] = [
  {
    id: 'ATP-1',
    kodeTP: 'TP-QH-7.1',
    mapel: "Al-Qur'an Hadis",
    tingkat: 'VII',
    semester: 'Ganjil',
    elemenCP: 'Ilmu Tajwid',
    rumusanTP: 'Mengidentifikasi dan mempraktikkan hukum Mad Thabi\'i serta Mad Far\'i secara tartil dalam tilawah harian.',
    alurUrutan: 1,
    jp: 8,
    pancaCinta: '1. Cinta Allah & Rasul-Nya',
    indikatorKetercapaian: 'Siswa mampu membaca ayat dengan panjang harakat tepat serta menunjukkan sikap khusyuk.',
    metodeAsesmen: 'Unjuk kerja tilawah & kuis identifikasi ayat',
    regulasi: 'Kepdirjen Pendis 3211/2022',
  },
  {
    id: 'ATP-2',
    kodeTP: 'TP-QH-7.2',
    mapel: "Al-Qur'an Hadis",
    tingkat: 'VII',
    semester: 'Ganjil',
    elemenCP: 'Al-Qur\'an & Kebesaran Allah',
    rumusanTP: 'Menghubungkan kandungan QS. Asy-Syams & Ali Imran dengan rasa syukur atas keteraturan alam semesta.',
    alurUrutan: 2,
    jp: 8,
    pancaCinta: '3. Cinta Lingkungan',
    indikatorKetercapaian: 'Siswa menuliskan minimal 2 aksi menjaga alam berdasar tadabbur ayat.',
    metodeAsesmen: 'Jurnal refleksi & analisis ayat',
    regulasi: 'Kepdirjen Pendis 3211/2022',
  },
  {
    id: 'ATP-3',
    kodeTP: 'TP-AA-8.1',
    mapel: 'Akidah Akhlak',
    tingkat: 'VIII',
    semester: 'Ganjil',
    elemenCP: 'Akhlak Sosial',
    rumusanTP: 'Menganalisis bahaya ghibah, fitnah, dan perundungan serta mempraktikkan adab berkomunikasi santun.',
    alurUrutan: 1,
    jp: 8,
    pancaCinta: '4. Cinta Diri & Sesama',
    indikatorKetercapaian: 'Terbentuk kesepakatan kelas anti-perundungan & partisipasi aktif role-play mediasi.',
    metodeAsesmen: 'Observasi sikap, peer-feedback, & produk poster',
    regulasi: 'KBC Kemenag RI & KMA 450/2024',
  },
  {
    id: 'ATP-4',
    kodeTP: 'TP-AA-8.2',
    mapel: 'Akidah Akhlak',
    tingkat: 'VIII',
    semester: 'Genap',
    elemenCP: 'Keteladanan Rasul & Sahabat',
    rumusanTP: 'Meneladani sifat jujur, amanah, dan keadilan pemimpin muslim dalam kehidupan berorganisasi (OSIM).',
    alurUrutan: 2,
    jp: 8,
    pancaCinta: '5. Cinta Tanah Air',
    indikatorKetercapaian: 'Siswa merumuskan contoh kepemimpinan adil dan amanah di lingkungan sekolah.',
    metodeAsesmen: 'Studi kasus & presentasi kelompok',
    regulasi: 'Kepdirjen Pendis 3211/2022',
  },
  {
    id: 'ATP-5',
    kodeTP: 'TP-MAT-8.1',
    mapel: 'Matematika',
    tingkat: 'VIII',
    semester: 'Ganjil',
    elemenCP: 'Aljabar & Persamaan Linear',
    rumusanTP: 'Menyelesaikan model matematika sistem persamaan linear dua variabel dalam masalah transaksi harian jujur.',
    alurUrutan: 1,
    jp: 20,
    pancaCinta: '2. Cinta Ilmu Pengetahuan',
    indikatorKetercapaian: 'Siswa menyusun model SPLDV dengan tepat dan menafsirkan solusi secara logis.',
    metodeAsesmen: 'Tes tulis uraian & LKPD berbasis masalah',
    regulasi: 'KMA 450/2024 & BSKAP 032/2024',
  },
  {
    id: 'ATP-6',
    kodeTP: 'TP-MAT-8.2',
    mapel: 'Matematika',
    tingkat: 'VIII',
    semester: 'Ganjil',
    elemenCP: 'Analisis Data & Peluang',
    rumusanTP: 'Mengolah dan memaknai pemusatan data (mean, median, modus) untuk evaluasi capaian kelas secara objektif.',
    alurUrutan: 2,
    jp: 15,
    pancaCinta: '2. Cinta Ilmu Pengetahuan',
    indikatorKetercapaian: 'Siswa menyimpulkan perbedaan mean dan median pada data nyata madrasah.',
    metodeAsesmen: 'Proyek mini diagram & soal HOTS AKM',
    regulasi: 'KMA 450/2024',
  },
  {
    id: 'ATP-7',
    kodeTP: 'TP-IPA-7.1',
    mapel: 'Ilmu Pengetahuan Alam (IPA)',
    tingkat: 'VII',
    semester: 'Ganjil',
    elemenCP: 'Pemahaman IPA & Ekologi',
    rumusanTP: 'Menganalisis komponen ekosistem taman madrasah dan merancang pengelolaan sampah organik.',
    alurUrutan: 1,
    jp: 16,
    pancaCinta: '3. Cinta Lingkungan',
    indikatorKetercapaian: 'Laporan observasi ekosistem lengkap serta partisipasi jadwal komposter kelas.',
    metodeAsesmen: 'Laporan observasi lapangan & rubrik praktik',
    regulasi: 'KMA 450/2024 & KBC Kemenag RI',
  },
  {
    id: 'ATP-8',
    kodeTP: 'TP-PP-8.1',
    mapel: 'Pendidikan Pancasila',
    tingkat: 'VIII',
    semester: 'Ganjil',
    elemenCP: 'Bhinneka Tunggal Ika',
    rumusanTP: 'Menerapkan nilai moderasi beragama, toleransi budaya, dan musyawarah mufakat di masyarakat sekitar.',
    alurUrutan: 1,
    jp: 12,
    pancaCinta: '5. Cinta Tanah Air',
    indikatorKetercapaian: 'Siswa mendemonstrasikan sikap menghargai pendapat berbeda dalam simulasi musyawarah.',
    metodeAsesmen: 'Rubrik observasi diskusi & analisis kasus',
    regulasi: 'KMA 450/2024',
  },
];

export const SEED_PROTA: ProtaItem[] = [
  {
    id: 'PRT-1',
    mapel: "Al-Qur'an Hadis",
    tingkat: 'VII',
    semester: 'Ganjil',
    pokokMateri: 'Hukum Tajwid Mad & Ayat Kebesaran Allah',
    kodeTP: 'TP-QH-7.1, TP-QH-7.2',
    jpAlokasi: 36,
    jpStandarKMA: 72,
    mingguEfektif: 18,
    pancaCinta: '1. Cinta Allah & Rasul-Nya',
    agendaP5RA: 'Pekan Tilawah & Tadabbur Alam',
  },
  {
    id: 'PRT-2',
    mapel: "Al-Qur'an Hadis",
    tingkat: 'VII',
    semester: 'Genap',
    pokokMateri: 'Hadis Kepedulian Sosial & Toleransi dalam Masyarakat',
    kodeTP: 'TP-QH-7.3, TP-QH-7.4',
    jpAlokasi: 36,
    jpStandarKMA: 72,
    mingguEfektif: 18,
    pancaCinta: '4. Cinta Diri & Sesama',
    agendaP5RA: 'Bakti Sosial Ramah Anak',
  },
  {
    id: 'PRT-3',
    mapel: 'Akidah Akhlak',
    tingkat: 'VIII',
    semester: 'Ganjil',
    pokokMateri: 'Keutamaan Al-Qur\'an, Mukjizat, dan Menghindari Akhlak Tercela',
    kodeTP: 'TP-AA-8.1',
    jpAlokasi: 36,
    jpStandarKMA: 72,
    mingguEfektif: 18,
    pancaCinta: '4. Cinta Diri & Sesama',
    agendaP5RA: 'Kampanye Madrasah Anti-Perundungan',
  },
  {
    id: 'PRT-4',
    mapel: 'Akidah Akhlak',
    tingkat: 'VIII',
    semester: 'Genap',
    pokokMateri: 'Keteladanan Rasul Ulul Azmi & Etika Bermuamalah',
    kodeTP: 'TP-AA-8.2',
    jpAlokasi: 36,
    jpStandarKMA: 72,
    mingguEfektif: 18,
    pancaCinta: '5. Cinta Tanah Air',
    agendaP5RA: 'Festival Keteladanan Akhlak Nusantara',
  },
  {
    id: 'PRT-5',
    mapel: 'Matematika',
    tingkat: 'VIII',
    semester: 'Ganjil',
    pokokMateri: 'Pola Bilangan, Relasi Fungsi, SPLDV & Statistika Kontekstual',
    kodeTP: 'TP-MAT-8.1, TP-MAT-8.2',
    jpAlokasi: 90,
    jpStandarKMA: 180,
    mingguEfektif: 18,
    pancaCinta: '2. Cinta Ilmu Pengetahuan',
    agendaP5RA: 'Klinik Numerasi & Riset Data Madrasah',
  },
  {
    id: 'PRT-6',
    mapel: 'Matematika',
    tingkat: 'VIII',
    semester: 'Genap',
    pokokMateri: 'Teorema Pythagoras, Lingkaran, Bangun Ruang Sisi Datar & Peluang',
    kodeTP: 'TP-MAT-8.3, TP-MAT-8.4',
    jpAlokasi: 90,
    jpStandarKMA: 180,
    mingguEfektif: 18,
    pancaCinta: '2. Cinta Ilmu Pengetahuan',
    agendaP5RA: 'Eksplorasi Geometri Arsitektur Masjid',
  },
  {
    id: 'PRT-7',
    mapel: 'Ilmu Pengetahuan Alam (IPA)',
    tingkat: 'VII',
    semester: 'Ganjil',
    pokokMateri: 'Hakikat Sains, Pengukuran, Zat & Perubahan, serta Ekosistem',
    kodeTP: 'TP-IPA-7.1',
    jpAlokasi: 72,
    jpStandarKMA: 144,
    mingguEfektif: 18,
    pancaCinta: '3. Cinta Lingkungan',
    agendaP5RA: 'Proyek Komposter & Green Campus MTsS',
  },
  {
    id: 'PRT-8',
    mapel: 'Ilmu Pengetahuan Alam (IPA)',
    tingkat: 'VII',
    semester: 'Genap',
    pokokMateri: 'Klasifikasi Makhluk Hidup, Ekologi Lanjutan & Tata Surya',
    kodeTP: 'TP-IPA-7.2',
    jpAlokasi: 72,
    jpStandarKMA: 144,
    mingguEfektif: 18,
    pancaCinta: '1. Cinta Allah & Rasul-Nya',
    agendaP5RA: 'Observasi Falakiyah & Penghematan Energi',
  },
];

export const SEED_PROMES: PromesItem[] = [
  {
    id: 'PRM-1',
    mapel: "Al-Qur'an Hadis",
    tingkat: 'VII',
    semester: 'Ganjil',
    temaMateri: 'Bab 1: Hukum Mad Thabi\'i & Mad Far\'i dalam QS. Al-Mulk',
    jp: 12,
    bulanDistribusi: 'Juli – Agustus 2026',
    pekanAktif: [2, 3, 4, 5, 6, 7],
    pancaCinta: '1. Cinta Allah & Rasul-Nya',
    asesmenJadwal: 'Formatif Tilawah (Pekan 5) & Sumatif Lingkup Materi 1 (Pekan 7)',
  },
  {
    id: 'PRM-2',
    mapel: "Al-Qur'an Hadis",
    tingkat: 'VII',
    semester: 'Ganjil',
    temaMateri: 'Bab 2: Kuasa Allah atas Alam Semesta & Syukur Nikmat',
    jp: 14,
    bulanDistribusi: 'September – Oktober 2026',
    pekanAktif: [8, 10, 11, 12, 13, 14, 15],
    pancaCinta: '3. Cinta Lingkungan',
    asesmenJadwal: 'PTS Pekan 9 · Proyek Tadabbur Pekan 15',
  },
  {
    id: 'PRM-3',
    mapel: 'Akidah Akhlak',
    tingkat: 'VIII',
    semester: 'Ganjil',
    temaMateri: 'Bab 3: Menghindari Ghibah, Fitnah & Budaya Anti-Perundungan',
    jp: 12,
    bulanDistribusi: 'Oktober – November 2026',
    pekanAktif: [11, 12, 13, 14, 15, 16],
    pancaCinta: '4. Cinta Diri & Sesama',
    asesmenJadwal: 'Role-Play Empati (Pekan 14) & PAS (Pekan 17–18)',
  },
  {
    id: 'PRM-4',
    mapel: 'Matematika',
    tingkat: 'VIII',
    semester: 'Ganjil',
    temaMateri: 'Bab 4: Statistika Kontekstual & Analisis Data Madrasah',
    jp: 20,
    bulanDistribusi: 'November – Desember 2026',
    pekanAktif: [13, 14, 15, 16],
    pancaCinta: '2. Cinta Ilmu Pengetahuan',
    asesmenJadwal: 'Proyek Mini Diagram (Pekan 16) & PAS CBT (Pekan 17–18)',
  },
  {
    id: 'PRM-5',
    mapel: 'Ilmu Pengetahuan Alam (IPA)',
    tingkat: 'VII',
    semester: 'Ganjil',
    temaMateri: 'Bab 3: Ekologi Taman Madrasah & Daur Ulang Sampah Organik',
    jp: 16,
    bulanDistribusi: 'Oktober – November 2026',
    pekanAktif: [10, 11, 12, 13],
    pancaCinta: '3. Cinta Lingkungan',
    asesmenJadwal: 'Observasi Lapangan (Pekan 12) & Sumatif Ekologi (Pekan 14)',
  },
];

export const SEED_SUPERVISI_RECORDS: SupervisiAkademikRecord[] = [
  {
    id: 'SUP-1',
    modulId: 'MA-1',
    judulModul: 'Memperindah Bacaan Al-Qur\'an dengan Hukum Mad Thabi\'i & Mad Far\'i serta Tadabbur Alam',
    mapel: "Al-Qur'an Hadis",
    guru: 'Ust. Ahmad Fauzi, S.Pd.I',
    supervisor: 'Drs. H. Ahmad Nurrosyid, M.Pd.I',
    tanggal: '2026-11-28',
    skorPerKriteria: {
      'sup-1': 4, 'sup-2': 4, 'sup-3': 4, 'sup-4': 4, 'sup-5': 3, 'sup-6': 4,
      'sup-7': 4, 'sup-8': 3, 'sup-9': 4, 'sup-10': 4, 'sup-11': 4, 'sup-12': 3,
    },
    nilaiAkhirPersen: 94,
    predikat: 'Amat Baik',
    rekomendasiTindakLanjut:
      'Layak dijadikan model praktik baik pada MGMP MTsS Nurrosyidiyah; siap pelaksanaan observasi kelas dan pelaporan RDM.',
    catatan: 'Sangat baik. Integrasi circle time dan koreksi sebaya tanpa perundungan sudah selaras KMA 624/2021.',
  },
  {
    id: 'SUP-2',
    modulId: 'MA-2',
    judulModul: 'Menghindari Akhlak Tercela (Ghibah, Fitnah, Namimah) & Membangun Madrasah Anti-Perundungan',
    mapel: 'Akidah Akhlak',
    guru: 'Ust. Ahmad Fauzi, S.Pd.I',
    supervisor: 'Drs. H. Ahmad Nurrosyid, M.Pd.I',
    tanggal: '2026-12-01',
    skorPerKriteria: {
      'sup-1': 4, 'sup-2': 4, 'sup-3': 4, 'sup-4': 3, 'sup-5': 4, 'sup-6': 4,
      'sup-7': 4, 'sup-8': 4, 'sup-9': 4, 'sup-10': 3, 'sup-11': 3, 'sup-12': 3,
    },
    nilaiAkhirPersen: 92,
    predikat: 'Amat Baik',
    rekomendasiTindakLanjut:
      'Layak dijadikan model praktik baik pada MGMP MTsS Nurrosyidiyah; siap pelaksanaan observasi kelas dan pelaporan RDM.',
    catatan: 'Contoh unggul insersi pilar ke-4 Panca Cinta di kelas VIII.',
  },
];
