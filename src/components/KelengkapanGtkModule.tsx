import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FolderUp,
  History,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UploadCloud,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AlasanNonaktifGTK,
  DataGuruLengkap,
  DokumenKelengkapanGTK,
  JenisDokumenGtk,
  JenisKelamin,
  KategoriGtk,
  PeranPengguna,
  ProfilPimpinan,
  RiwayatGuruNonaktif,
  StatusAktifGTK,
  StatusKepegawaianGuru,
  StatusSertifikasiGuru,
} from '../types/madrasah';
import {
  buildBlankTemplateWorkbook,
  buildNonaktifExportRows,
  buildPopulatedRekapWorkbook,
  buildRekapDataGuru,
  composeTtl,
  extractTempatTanggalLahir,
  GuruTuImportResult,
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
  todayModernDate,
} from '../utils/dateFormat';

interface KelengkapanGtkModuleProps {
  activeRole: PeranPengguna;
  activeUserNama: string;
  profil: ProfilPimpinan;
  dataGuru: DataGuruLengkap[];
  riwayatGuru: RiwayatGuruNonaktif[];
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
  onAuditAction?: (aksi: string) => void;
}

const JENIS_DOKUMEN_OPTIONS: JenisDokumenGtk[] = [
  'SK Pengangkatan',
  'Ijazah Terakhir',
  'KTP & KK',
  'Sertifikat Pendidik / NRG',
  'SK Tugas Mengajar / TU',
  'Lainnya',
];

const ALASAN_NONAKTIF_OPTIONS: AlasanNonaktifGTK[] = [
  'Pensiun / Purna Tugas',
  'Mutasi ke Madrasah/Sekolah Lain',
  'Mengundurkan Diri',
  'Selesai Kontrak (GTT)',
  'Tugas Belajar / Cuti Panjang',
  'Lainnya',
];

export const KelengkapanGtkModule: React.FC<KelengkapanGtkModuleProps> = ({
  activeRole,
  activeUserNama,
  profil,
  dataGuru,
  riwayatGuru,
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
  onAuditAction,
}) => {
  const canEdit =
    activeRole === 'Tata Usaha' ||
    activeRole === 'Operator' ||
    activeRole === 'Kepala Madrasah';

  const [kategoriTab, setKategoriTab] = useState<'Semua' | KategoriGtk | 'NonaktifRiwayat'>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Lengkap' | 'Kurang'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [gtkPage, setGtkPage] = useState(1);
  const [gtkShowAll, setGtkShowAll] = useState(false);

  useEffect(() => {
    setGtkPage(1);
  }, [kategoriTab, statusFilter, searchQuery]);

  // Status & error banners
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Per-person document upload form state
  const [selectedGtkId, setSelectedGtkId] = useState<string>(() => dataGuru[0]?.id ?? '');
  const [selectedDocType, setSelectedDocType] = useState<JenisDokumenGtk>('SK Tugas Mengajar / TU');
  const [pendingDocFile, setPendingDocFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);

  // Manual add / edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formKategori, setFormKategori] = useState<KategoriGtk>('Tata Usaha');
  const [formStatusAktif, setFormStatusAktif] = useState<StatusAktifGTK>('Aktif');
  const [formTglNonaktif, setFormTglNonaktif] = useState('');
  const [formAlasanNonaktif, setFormAlasanNonaktif] = useState<string>('Pensiun / Purna Tugas');
  const [formCatatanRiwayat, setFormCatatanRiwayat] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formNuptk, setFormNuptk] = useState('');
  const [formNip, setFormNip] = useState('-');
  const [formNik, setFormNik] = useState('');
  const [formJk, setFormJk] = useState<JenisKelamin>('L');
  const [formTempatLahir, setFormTempatLahir] = useState('');
  const [formTanggalLahir, setFormTanggalLahir] = useState('');
  const [formPendidikan, setFormPendidikan] = useState('');
  const [formStatusKepeg, setFormStatusKepegawaian] = useState<StatusKepegawaianGuru>('GTY');
  const [formJabatan, setFormJabatan] = useState('');
  const [formMapel, setFormMapel] = useState('');
  const [formJtm, setFormJtm] = useState(0);
  const [formStatusSertifikasi, setFormStatusSertifikasi] = useState<StatusSertifikasiGuru>('Belum Bersertifikat');
  const [formNrg, setFormNrg] = useState('-');
  const [formTmt, setFormTmt] = useState('');
  const [formHp, setFormHp] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAlamat, setFormAlamat] = useState('');

  // Confirm delete-with-history modal state
  const [deleteTarget, setDeleteTarget] = useState<DataGuruLengkap | null>(null);
  const [delTanggal, setDelTanggal] = useState(() => todayModernDate());
  const [delAlasan, setDelAlasan] = useState<string>('Pensiun / Purna Tugas');
  const [delCatatan, setDelCatatan] = useState('');

  // History edit modal state
  const [editingHistory, setEditingHistory] = useState<RiwayatGuruNonaktif | null>(null);
  const [histNama, setHistNama] = useState('');
  const [histJabatan, setHistJabatan] = useState('');
  const [histMapel, setHistMapel] = useState('');
  const [histTanggal, setHistTanggal] = useState('');
  const [histAlasan, setHistAlasan] = useState('');
  const [histCatatan, setHistCatatan] = useState('');

  // Permanent history delete confirmation state
  const [confirmPurgeHistoryId, setConfirmPurgeHistoryId] = useState<string | 'ALL' | null>(null);

  const allEvaluated = useMemo(() => buildRekapDataGuru(dataGuru, '', 'Semua'), [dataGuru]);
  const activeEvaluated = useMemo(
    () => allEvaluated.filter((g) => resolveStatusAktifGtk(g) === 'Aktif'),
    [allEvaluated]
  );
  const inactiveEvaluated = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEvaluated.filter((g) => {
      if (resolveStatusAktifGtk(g) !== 'Tidak Aktif') return false;
      if (!q) return true;
      return (
        g.nama.toLowerCase().includes(q) ||
        g.nuptk.toLowerCase().includes(q) ||
        (g.alasanNonaktif ?? '').toLowerCase().includes(q) ||
        g.mapelUtama.toLowerCase().includes(q)
      );
    });
  }, [allEvaluated, searchQuery]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return riwayatGuru.filter((h) => {
      if (!q) return true;
      return (
        h.nama.toLowerCase().includes(q) ||
        h.nuptk.toLowerCase().includes(q) ||
        h.alasanNonaktif.toLowerCase().includes(q) ||
        h.mapelTerakhir.toLowerCase().includes(q) ||
        h.jabatanTerakhir.toLowerCase().includes(q)
      );
    });
  }, [riwayatGuru, searchQuery]);

  const filteredRows = useMemo(() => {
    const katFilter = kategoriTab === 'NonaktifRiwayat' ? 'Semua' : kategoriTab;
    const base = buildRekapDataGuru(dataGuru, searchQuery, katFilter, 'Aktif');
    if (statusFilter === 'Lengkap') return base.filter((r) => r.kelengkapanPersen === 100);
    if (statusFilter === 'Kurang') return base.filter((r) => r.kelengkapanPersen < 100);
    return base;
  }, [dataGuru, searchQuery, kategoriTab, statusFilter]);

  const gtkPagination = useMemo(
    () =>
      paginateRecords(filteredRows, {
        page: gtkPage,
        pageSize: 10,
        showAll: gtkShowAll,
      }),
    [filteredRows, gtkPage, gtkShowAll]
  );

  const stats = useMemo(() => {
    const totalAll = activeEvaluated.length;
    const totalGuru = activeEvaluated.filter((g) => resolveKategoriGtk(g) === 'Guru').length;
    const totalTu = activeEvaluated.filter((g) => resolveKategoriGtk(g) === 'Tata Usaha').length;
    const totalNonaktifRoster = allEvaluated.filter(
      (g) => resolveStatusAktifGtk(g) === 'Tidak Aktif'
    ).length;
    const totalRiwayat = riwayatGuru.length;
    const lengkap100 = activeEvaluated.filter((g) => g.kelengkapanPersen === 100).length;
    const rataPersen =
      totalAll > 0
        ? Math.round(activeEvaluated.reduce((s, g) => s + g.kelengkapanPersen, 0) / totalAll)
        : 0;
    const totalDocs = allEvaluated.reduce(
      (s, g) => s + (g.dokumenKelengkapan?.length ?? 0),
      0
    );
    return {
      totalAll,
      totalGuru,
      totalTu,
      totalNonaktifRoster,
      totalRiwayat,
      lengkap100,
      rataPersen,
      totalDocs,
    };
  }, [allEvaluated, activeEvaluated, riwayatGuru.length]);

  const showSuccess = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
  };

  const showError = (msg: string) => {
    setNotice(null);
    setErrorMsg(msg);
  };

  const triggerDownloadWorkbook = (filename: string, bytes: Uint8Array<ArrayBuffer>) => {
    const blob = new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadBlankTemplate = () => {
    const wb = buildBlankTemplateWorkbook('guru-data', {
      rowCount: 15,
      periode: 'Semester Ganjil 2026/2027',
      nomorDokumen: 'REKAP-GTK/MTs.NR/XII/2026',
      penanggungJawab: activeUserNama,
      namaKamad: profil.namaKamad,
      nipKamad: profil.nipKamad,
      includeDataGuruSheet: true,
    });
    triggerDownloadWorkbook(
      'Templet_Kosong_Kelengkapan_Guru_TU_MTsS_Nurrosyidiyah.xlsx',
      workbookToUint8Array(wb)
    );
    onAuditAction?.('Mengunduh templet kosong Excel kelengkapan Guru & TU');
    showSuccess(
      'Templet kosong Excel (.xlsx) untuk kelengkapan data Guru & TU berhasil diunduh.'
    );
  };

  const handleDownloadPopulatedExcel = () => {
    const rows = allEvaluated.map((g, i) => {
      const { tempatLahir, tanggalLahir } = extractTempatTanggalLahir(g);
      return [
        i + 1,
        g.nama,
        g.nuptk || '-',
        g.nip || '-',
        g.nik || '-',
        g.jk,
        tempatLahir || '-',
        tanggalLahir ? formatTanggalModern(tanggalLahir, '-') : '-',
        g.pendidikan,
        g.statusKepegawaian,
        `${g.jabatan} (${resolveKategoriGtk(g)})`,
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
    const wb = buildPopulatedRekapWorkbook('guru-data', rows, {
      periode: 'Desember 2026 · Semester Ganjil 2026/2027',
      nomorDokumen: 'REKAP-GTK/MTs.NR/XII/2026',
      penanggungJawab: activeUserNama,
      namaKamad: profil.namaKamad,
      nipKamad: profil.nipKamad,
    });
    triggerDownloadWorkbook(
      'Kelengkapan_Data_Guru_TU_Terisi_MTsS_Nurrosyidiyah.xlsx',
      workbookToUint8Array(wb)
    );
    onAuditAction?.('Mengunduh rekap Excel kelengkapan Guru & TU');
    showSuccess('Rekap data terisi Guru & TU (.xlsx) berhasil diunduh.');
  };

  const handleExcelUpload = async (file: File) => {
    if (!canEdit) {
      showError('Peran Anda dalam mode baca. Hanya Tata Usaha, Operator, atau Kamad yang dapat mengunggah data.');
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const result = parseGuruTuWorkbook(buffer, dataGuru);
      if (result.errors.length > 0) {
        showError(result.errors[0]);
        return;
      }
      onMergeDataGuru(result, file.name);
      showSuccess(
        `Berhasil mengunggah "${file.name}": ${result.addedCount} data GTK baru ditambahkan dan ${result.updatedCount} data diperbarui.`
      );
    } catch {
      showError('Berkas tidak dapat dibaca. Pastikan format file adalah .xlsx, .xls, atau .csv.');
    }
  };

  const handleUploadDokumenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    if (!selectedGtkId) {
      showError('Pilih nama Guru atau Staf TU terlebih dahulu.');
      return;
    }
    if (!pendingDocFile) {
      showError('Pilih berkas dokumen pendukung (PDF/JPG/PNG/DOCX) sebelum mengunggah.');
      return;
    }
    const doc: DokumenKelengkapanGTK = {
      id: `DOC-${Date.now()}`,
      jenisDokumen: selectedDocType,
      namaFile: pendingDocFile.name,
      ukuranKb: Math.max(1, Math.round(pendingDocFile.size / 1024)),
      tanggalUnggah: todayModernDate(),
      diunggahOleh: activeUserNama,
    };
    onAddDokumenGtk(selectedGtkId, doc);
    const target = dataGuru.find((g) => g.id === selectedGtkId);
    setPendingDocFile(null);
    setFileInputKey((k) => k + 1);
    showSuccess(
      `Berkas "${doc.namaFile}" (${doc.jenisDokumen}) berhasil diunggah untuk ${target?.nama ?? 'GTK'}.`
    );
  };

  const handleDownloadNonaktifExcel = () => {
    const rows = buildNonaktifExportRows(dataGuru, riwayatGuru);
    const wb = buildPopulatedRekapWorkbook('guru-nonaktif', rows, {
      periode: 'Desember 2026 · Semester Ganjil 2026/2027',
      nomorDokumen: 'REKAP-NONAKTIF/MTs.NR/XII/2026',
      penanggungJawab: activeUserNama,
      namaKamad: profil.namaKamad,
      nipKamad: profil.nipKamad,
    });
    triggerDownloadWorkbook(
      'Format_Guru_Tidak_Aktif_dan_Riwayat_MTsS_Nurrosyidiyah.xlsx',
      workbookToUint8Array(wb)
    );
    onAuditAction?.('Mengunduh format Excel Guru Tidak Aktif & Riwayat');
    showSuccess('Format Excel (.xlsx) daftar & riwayat Guru Tidak Aktif berhasil diunduh.');
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormKategori('Tata Usaha');
    setFormStatusAktif('Aktif');
    setFormTglNonaktif('');
    setFormAlasanNonaktif('Pensiun / Purna Tugas');
    setFormCatatanRiwayat('');
    setFormNama('');
    setFormNuptk('');
    setFormNip('-');
    setFormNik('');
    setFormJk('L');
    setFormTempatLahir('Bogor');
    setFormTanggalLahir('');
    setFormPendidikan('');
    setFormStatusKepegawaian('GTY');
    setFormJabatan('');
    setFormMapel('');
    setFormJtm(0);
    setFormStatusSertifikasi('Belum Bersertifikat');
    setFormNrg('-');
    setFormTmt('');
    setFormHp('');
    setFormEmail('');
    setFormAlamat('');
    setEditorOpen(true);
  };

  const openEditModal = (g: DataGuruLengkap) => {
    const ttlFields = extractTempatTanggalLahir(g);
    setEditingId(g.id);
    setFormKategori(resolveKategoriGtk(g));
    setFormStatusAktif(resolveStatusAktifGtk(g));
    setFormTglNonaktif(
      g.tanggalNonaktif ? formatTanggalModern(g.tanggalNonaktif, g.tanggalNonaktif) : todayModernDate()
    );
    setFormAlasanNonaktif(g.alasanNonaktif || 'Pensiun / Purna Tugas');
    setFormCatatanRiwayat(g.catatanRiwayat || '');
    setFormNama(g.nama);
    setFormNuptk(g.nuptk);
    setFormNip(g.nip);
    setFormNik(g.nik);
    setFormJk(g.jk);
    setFormTempatLahir(ttlFields.tempatLahir);
    setFormTanggalLahir(ttlFields.tanggalLahir);
    setFormPendidikan(g.pendidikan);
    setFormStatusKepegawaian(g.statusKepegawaian);
    setFormJabatan(g.jabatan);
    setFormMapel(g.mapelUtama);
    setFormJtm(g.jtmPerMinggu);
    setFormStatusSertifikasi(resolveStatusSertifikasiGtk(g));
    setFormNrg(g.nrg);
    setFormTmt(g.tmtMengajar ? formatTanggalModern(g.tmtMengajar, g.tmtMengajar) : '');
    setFormHp(g.hp);
    setFormEmail(g.email);
    setFormAlamat(g.alamat);
    setEditorOpen(true);
  };

  const openDeleteModal = (g: DataGuruLengkap) => {
    setDeleteTarget(g);
    setDelTanggal(
      g.tanggalNonaktif ? formatTanggalModern(g.tanggalNonaktif, g.tanggalNonaktif) : todayModernDate()
    );
    setDelAlasan(g.alasanNonaktif || 'Pensiun / Purna Tugas');
    setDelCatatan(g.catatanRiwayat || '');
  };

  const openHistoryEditModal = (h: RiwayatGuruNonaktif) => {
    setEditingHistory(h);
    setHistNama(h.nama);
    setHistJabatan(h.jabatanTerakhir);
    setHistMapel(h.mapelTerakhir);
    setHistTanggal(h.tanggalNonaktif);
    setHistAlasan(h.alasanNonaktif);
    setHistCatatan(h.catatanTambahan);
  };

  const handleConfirmDeleteWithHistory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !deleteTarget) return;
    const nama = deleteTarget.nama;
    onDeleteDataGuruWithHistory(deleteTarget.id, {
      tanggalNonaktif: delTanggal,
      alasanNonaktif: delAlasan,
      catatanTambahan: delCatatan,
    });
    setDeleteTarget(null);
    setKategoriTab('NonaktifRiwayat');
    showSuccess(
      `Data "${nama}" dihapus dari daftar aktif dan riwayatnya tercatat di tab Tidak Aktif & Riwayat.`
    );
  };

  const handleSaveHistoryEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !editingHistory) return;
    onUpdateRiwayatGuru(editingHistory.id, {
      nama: histNama,
      jabatanTerakhir: histJabatan,
      mapelTerakhir: histMapel,
      tanggalNonaktif: histTanggal,
      alasanNonaktif: histAlasan,
      catatanTambahan: histCatatan,
    });
    setEditingHistory(null);
    showSuccess(`Catatan riwayat "${histNama}" berhasil diperbarui.`);
  };

  // Inline per-row direct edit state (so each teacher row has an immediate in-place Edit menu)
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineDraft, setInlineDraft] = useState<{
    kategoriGtk: KategoriGtk;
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

  const toggleInlineEdit = (g: DataGuruLengkap) => {
    if (inlineEditId === g.id) {
      setInlineEditId(null);
      setInlineDraft(null);
      return;
    }
    const statusSaatIni = resolveStatusAktifGtk(g);
    const ttlFields = extractTempatTanggalLahir(g);
    setInlineEditId(g.id);
    setInlineDraft({
      kategoriGtk: resolveKategoriGtk(g),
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

  const handleSaveInlineEdit = (orig: DataGuruLengkap) => {
    if (!canEdit || !inlineDraft) return;
    if (!inlineDraft.nama.trim()) {
      showError('Nama lengkap Guru / Staf TU wajib diisi.');
      return;
    }
    const isNowNonaktif = inlineDraft.statusAktif === 'Tidak Aktif';
    const cleanTmt = inlineDraft.tmtMengajar.trim();
    const cleanNonaktif = inlineDraft.tanggalNonaktif.trim();
    const cleanTempat = inlineDraft.tempatLahir.trim();
    const cleanTglLahir = inlineDraft.tanggalLahir.trim()
      ? formatTanggalModern(inlineDraft.tanggalLahir, inlineDraft.tanggalLahir.trim())
      : '';
    const cleanNrg = inlineDraft.nrg.trim();
    const hasNrgValue = cleanNrg !== '' && cleanNrg !== '-';
    const nextStatusSertifikasi: StatusSertifikasiGuru =
      inlineDraft.statusSertifikasi === 'Inpassing Kemenag'
        ? 'Inpassing Kemenag'
        : inlineDraft.statusSertifikasi === 'Sudah Bersertifikat' || hasNrgValue
          ? 'Sudah Bersertifikat'
          : 'Belum Bersertifikat';
    const nextRecord: DataGuruLengkap = {
      ...orig,
      kategoriGtk: inlineDraft.kategoriGtk,
      nama: inlineDraft.nama.trim(),
      nuptk: inlineDraft.nuptk.trim(),
      nip: inlineDraft.nip.trim() || '-',
      nik: inlineDraft.nik.trim(),
      jk: inlineDraft.jk,
      tempatLahir: cleanTempat,
      tanggalLahir: cleanTglLahir,
      ttl: composeTtl(cleanTempat, cleanTglLahir),
      pendidikan: inlineDraft.pendidikan.trim(),
      statusKepegawaian: inlineDraft.statusKepegawaian,
      jabatan: inlineDraft.jabatan.trim(),
      mapelUtama: inlineDraft.mapelUtama.trim(),
      jtmPerMinggu:
        isNowNonaktif || inlineDraft.kategoriGtk === 'Tata Usaha'
          ? 0
          : Number(inlineDraft.jtmPerMinggu) || 0,
      sertifikasi: nextStatusSertifikasi !== 'Belum Bersertifikat',
      inpassingKemenag: nextStatusSertifikasi === 'Inpassing Kemenag',
      statusSertifikasi: nextStatusSertifikasi,
      nrg: hasNrgValue ? cleanNrg : '-',
      tmtMengajar: cleanTmt ? formatTanggalModern(cleanTmt, cleanTmt) : '',
      hp: inlineDraft.hp.trim(),
      email: inlineDraft.email.trim(),
      alamat: inlineDraft.alamat.trim(),
      statusAktif: inlineDraft.statusAktif,
      tanggalNonaktif: isNowNonaktif ? (cleanNonaktif ? formatTanggalModern(cleanNonaktif, cleanNonaktif) : todayModernDate()) : '',
      alasanNonaktif: isNowNonaktif ? inlineDraft.alasanNonaktif.trim() : '',
      catatanRiwayat: isNowNonaktif ? inlineDraft.catatanRiwayat.trim() : '',
    };
    const evaluated = buildRekapDataGuru([nextRecord])[0];
    nextRecord.statusSimpatika = evaluated.kelengkapanPersen === 100 ? 'Aktif / Valid' : 'Perlu Verval';

    onUpsertDataGuru(nextRecord, false);
    if (isNowNonaktif) {
      onDeactivateDataGuru(nextRecord.id, {
        tanggalNonaktif: cleanNonaktif ? formatTanggalModern(cleanNonaktif, cleanNonaktif) : todayModernDate(),
        alasanNonaktif: inlineDraft.alasanNonaktif.trim() || 'Tidak Aktif Mengajar',
        catatanTambahan: inlineDraft.catatanRiwayat.trim(),
      });
    }
    setInlineEditId(null);
    setInlineDraft(null);
    showSuccess(
      isNowNonaktif
        ? `Status "${nextRecord.nama}" diubah menjadi Tidak Aktif Mengajar dan riwayatnya tercatat.`
        : `Perubahan data "${nextRecord.nama}" berhasil disimpan langsung.`
    );
  };

  const renderInlineEditRow = (orig: DataGuruLengkap, colSpan: number) => {
    if (inlineEditId !== orig.id || !inlineDraft) return null;
    return (
      <tr key={`${orig.id}-inline`} className="bg-emerald-50/40 border-y border-emerald-200">
        <td colSpan={colSpan} className="p-3">
          <div className="bg-white border border-emerald-200 rounded-xl p-3.5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="font-bold text-slate-900">
                Edit Langsung Data GTK: <span className="text-[#046c4e]">{orig.nama}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInlineEditId(null);
                    setInlineDraft(null);
                    openEditModal(orig);
                  }}
                  className="text-[11px] font-semibold text-[#046c4e] hover:underline cursor-pointer"
                >
                  Buka Form Biodata Lengkap
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInlineEditId(null);
                    setInlineDraft(null);
                  }}
                  aria-label="Tutup edit langsung"
                  className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap &amp; Gelar</label>
                <input
                  type="text"
                  value={inlineDraft.nama}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, nama: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jabatan / Tugas</label>
                <input
                  type="text"
                  value={inlineDraft.jabatan}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, jabatan: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mapel / Unit Kerja</label>
                <input
                  type="text"
                  value={inlineDraft.mapelUtama}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, mapelUtama: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kategori GTK</label>
                <select
                  value={inlineDraft.kategoriGtk}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, kategoriGtk: e.target.value as KategoriGtk })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Guru">Guru (Pendidik)</option>
                  <option value="Tata Usaha">Tata Usaha (Tenaga Kependidikan)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                <select
                  aria-label="Edit Jenis Kelamin"
                  value={inlineDraft.jk}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, jk: e.target.value as JenisKelamin })}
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
                  value={inlineDraft.tempatLahir}
                  placeholder="Contoh: Bogor"
                  onChange={(e) => setInlineDraft({ ...inlineDraft, tempatLahir: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tanggal Lahir
                  {inlineDraft.tanggalLahir && (
                    <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                      ({formatTanggalModern(inlineDraft.tanggalLahir)})
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  value={toIsoDateInput(inlineDraft.tanggalLahir)}
                  onChange={(e) =>
                    setInlineDraft({
                      ...inlineDraft,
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
                  value={inlineDraft.nuptk}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, nuptk: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NIK</label>
                <input
                  type="text"
                  value={inlineDraft.nik}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, nik: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Sertifikasi &amp; Inpassing</label>
                <select
                  aria-label="Edit Status Sertifikasi"
                  value={inlineDraft.statusSertifikasi}
                  onChange={(e) => {
                    const nextStatus = e.target.value as StatusSertifikasiGuru;
                    setInlineDraft({
                      ...inlineDraft,
                      statusSertifikasi: nextStatus,
                      nrg: nextStatus !== 'Belum Bersertifikat' ? inlineDraft.nrg : '-',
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
                  aria-label="Edit NRG"
                  value={inlineDraft.nrg}
                  placeholder="Contoh: 091241008812 atau -"
                  onChange={(e) => {
                    const val = e.target.value;
                    const trimmed = val.trim();
                    setInlineDraft({
                      ...inlineDraft,
                      nrg: val,
                      statusSertifikasi:
                        trimmed !== '' && trimmed !== '-' && inlineDraft.statusSertifikasi === 'Belum Bersertifikat'
                          ? 'Sudah Bersertifikat'
                          : inlineDraft.statusSertifikasi,
                    });
                  }}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Kepegawaian</label>
                <select
                  aria-label="Edit Status Kepegawaian"
                  value={inlineDraft.statusKepegawaian}
                  onChange={(e) =>
                    setInlineDraft({
                      ...inlineDraft,
                      statusKepegawaian: e.target.value as StatusKepegawaianGuru,
                    })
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
                  TMT Mengajar / Tugas
                  {inlineDraft.tmtMengajar && (
                    <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                      ({formatTanggalModern(inlineDraft.tmtMengajar)})
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  value={toIsoDateInput(inlineDraft.tmtMengajar)}
                  onChange={(e) =>
                    setInlineDraft({
                      ...inlineDraft,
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
                  value={inlineDraft.pendidikan}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, pendidikan: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">No. HP / WhatsApp</label>
                <input
                  type="text"
                  value={inlineDraft.hp}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, hp: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={inlineDraft.email}
                  onChange={(e) => setInlineDraft({ ...inlineDraft, email: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Keaktifan</label>
                <select
                  value={inlineDraft.statusAktif}
                  onChange={(e) =>
                    setInlineDraft({ ...inlineDraft, statusAktif: e.target.value as StatusAktifGTK })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white font-semibold"
                >
                  <option value="Aktif">Aktif Mengajar / Bertugas</option>
                  <option value="Tidak Aktif">Tidak Aktif Mengajar / Purna</option>
                </select>
              </div>
            </div>

            {inlineDraft.statusAktif === 'Tidak Aktif' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-amber-50/70 border border-amber-200 rounded-lg p-2.5">
                <div>
                  <label className="block font-semibold text-amber-900 mb-1">
                    Tanggal Nonaktif
                    {inlineDraft.tanggalNonaktif && (
                      <span className="ml-1.5 text-[10px] font-semibold text-amber-700">
                        ({formatTanggalModern(inlineDraft.tanggalNonaktif)})
                      </span>
                    )}
                  </label>
                  <input
                    type="date"
                    value={toIsoDateInput(inlineDraft.tanggalNonaktif)}
                    onChange={(e) =>
                      setInlineDraft({
                        ...inlineDraft,
                        tanggalNonaktif: e.target.value ? formatTanggalModern(e.target.value) : '',
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-amber-200 rounded-lg bg-white font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-amber-900 mb-1">Alasan Nonaktif</label>
                  <select
                    value={inlineDraft.alasanNonaktif}
                    onChange={(e) => setInlineDraft({ ...inlineDraft, alasanNonaktif: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-amber-200 rounded-lg bg-white"
                  >
                    {ALASAN_NONAKTIF_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-amber-900 mb-1">Catatan Riwayat</label>
                  <input
                    type="text"
                    value={inlineDraft.catatanRiwayat}
                    onChange={(e) => setInlineDraft({ ...inlineDraft, catatanRiwayat: e.target.value })}
                    placeholder="Keterangan / SK..."
                    className="w-full px-2.5 py-1.5 border border-amber-200 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setInlineEditId(null);
                  setInlineDraft(null);
                  openDeleteModal(orig);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hapus &amp; Catat Riwayat</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInlineEditId(null);
                    setInlineDraft(null);
                  }}
                  className="px-3 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveInlineEdit(orig)}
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

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !formNama.trim()) return;
    const existing = editingId ? dataGuru.find((g) => g.id === editingId) : undefined;
    const isNowNonaktif = formStatusAktif === 'Tidak Aktif';
    const cleanTempat = formTempatLahir.trim();
    const cleanTglLahir = formTanggalLahir.trim()
      ? formatTanggalModern(formTanggalLahir, formTanggalLahir.trim())
      : '';
    const cleanNrg = formNrg.trim();
    const hasNrgValue = cleanNrg !== '' && cleanNrg !== '-';
    const record: DataGuruLengkap = {
      id: editingId ?? `${formKategori === 'Tata Usaha' ? 'TU' : 'G'}-${Date.now()}`,
      kategoriGtk: formKategori,
      statusAktif: formStatusAktif,
      tanggalNonaktif: isNowNonaktif
        ? formTglNonaktif.trim()
          ? formatTanggalModern(formTglNonaktif, formTglNonaktif.trim())
          : todayModernDate()
        : '',
      alasanNonaktif: isNowNonaktif ? formAlasanNonaktif.trim() : '',
      catatanRiwayat: isNowNonaktif ? formCatatanRiwayat.trim() : '',
      nama: formNama.trim(),
      nuptk: formNuptk.trim(),
      nip: formNip.trim() || '-',
      nik: formNik.trim(),
      jk: formJk,
      tempatLahir: cleanTempat,
      tanggalLahir: cleanTglLahir,
      ttl: composeTtl(cleanTempat, cleanTglLahir),
      pendidikan: formPendidikan.trim(),
      statusKepegawaian: formStatusKepeg,
      jabatan: formJabatan.trim(),
      mapelUtama: formMapel.trim(),
      jtmPerMinggu: isNowNonaktif || formKategori === 'Tata Usaha' ? 0 : Number(formJtm) || 0,
      sertifikasi:
        (formStatusSertifikasi === 'Inpassing Kemenag'
          ? 'Inpassing Kemenag'
          : formStatusSertifikasi === 'Sudah Bersertifikat' || hasNrgValue
            ? 'Sudah Bersertifikat'
            : 'Belum Bersertifikat') !== 'Belum Bersertifikat',
      inpassingKemenag: formStatusSertifikasi === 'Inpassing Kemenag',
      statusSertifikasi:
        formStatusSertifikasi === 'Inpassing Kemenag'
          ? 'Inpassing Kemenag'
          : formStatusSertifikasi === 'Sudah Bersertifikat' || hasNrgValue
            ? 'Sudah Bersertifikat'
            : 'Belum Bersertifikat',
      nrg: hasNrgValue ? cleanNrg : '-',
      tmtMengajar: formTmt.trim() ? formatTanggalModern(formTmt, formTmt.trim()) : '',
      hp: formHp.trim(),
      email: formEmail.trim(),
      alamat: formAlamat.trim(),
      statusSimpatika: 'Perlu Verval',
      dokumenKelengkapan: existing?.dokumenKelengkapan ?? [],
    };
    const evaluated = buildRekapDataGuru([record])[0];
    record.statusSimpatika = evaluated.kelengkapanPersen === 100 ? 'Aktif / Valid' : 'Perlu Verval';

    onUpsertDataGuru(record, !editingId);
    if (isNowNonaktif) {
      onDeactivateDataGuru(record.id, {
        tanggalNonaktif: formTglNonaktif.trim()
          ? formatTanggalModern(formTglNonaktif, formTglNonaktif.trim())
          : todayModernDate(),
        alasanNonaktif: formAlasanNonaktif.trim() || 'Tidak Aktif Mengajar',
        catatanTambahan: formCatatanRiwayat.trim(),
      });
    }
    setEditorOpen(false);
    showSuccess(
      isNowNonaktif
        ? `Status "${record.nama}" diubah menjadi Tidak Aktif Mengajar dan riwayatnya tercatat.`
        : editingId
          ? `Biodata & kelengkapan "${record.nama}" berhasil diperbarui.`
          : `Data baru "${record.nama}" (${formKategori}) berhasil ditambahkan.`
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Pendidik &amp; Staf TU Aktif
          </p>
          <p className="text-2xl font-extrabold text-slate-900 font-mono-tabular mt-1">
            {stats.totalAll} GTK
          </p>
          <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
            {stats.totalGuru} Guru · {stats.totalTu} TU · {stats.totalNonaktifRoster} Nonaktif
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Rata Kelengkapan EMIS/SIMPATIKA
          </p>
          <p className="text-2xl font-extrabold text-[#046c4e] font-mono-tabular mt-1">
            {stats.rataPersen}%
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Verifikasi 10 komponen biodata GTK
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Data Lengkap 100%
          </p>
          <p className="text-2xl font-extrabold text-slate-900 font-mono-tabular mt-1">
            {stats.lengkap100} / {stats.totalAll}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {stats.totalAll - stats.lengkap100} akun perlu dilengkapi
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Berkas Dokumen Terunggah
          </p>
          <p className="text-2xl font-extrabold text-amber-700 font-mono-tabular mt-1">
            {stats.totalDocs} Berkas
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            SK, Ijazah, KTP/KK &amp; Sertifikat
          </p>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#046c4e] shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-900 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!canEdit && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl text-xs">
          Anda masuk sebagai <strong>{activeRole}</strong> (mode lihat). Pengunggahan massal Excel &amp; dokumen dikelola oleh Staf Tata Usaha, Operator, atau Kepala Madrasah.
        </div>
      )}

      {/* Upload Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Panel 1: Excel Mass Upload for Guru & TU */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-slate-900">
                Upload File Excel Kelengkapan Guru &amp; Staf TU (.xlsx / .csv)
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Unduh templet kosong Excel resmi MTsS Nurrosyidiyah, lengkapi baris biodata Guru maupun Tenaga Tata Usaha (TU), lalu unggah kembali untuk memperbarui data secara massal.
            </p>
          </div>

          <div className="border border-dashed border-emerald-300 bg-emerald-50/50 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  canEdit
                    ? 'bg-[#046c4e] hover:bg-[#057a55] text-white'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                <UploadCloud className="w-4 h-4" aria-hidden="true" />
                <span>Upload Excel Kelengkapan (.xlsx / .csv)</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  disabled={!canEdit}
                  aria-label="Upload file Excel kelengkapan data Guru dan TU"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleExcelUpload(file);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={handleDownloadBlankTemplate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unduh Templet Kosong (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPopulatedExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#046c4e] bg-white hover:bg-emerald-50 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ekspor Data Terisi (.xlsx)</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Otomatis membaca sheet <strong>Kelengkapan Data Guru</strong> berkop madrasah maupun tabel Excel standar tanpa menghapus data yang sudah lengkap.
            </p>
          </div>
        </section>

        {/* Panel 2: Per-Person Document Attachment Upload */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <FolderUp className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900">
              Upload Berkas Dokumen Perorangan (Guru &amp; TU)
            </h2>
          </div>

          <form onSubmit={handleUploadDokumenSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="gtk-doc-person" className="block font-semibold text-slate-700 mb-1">
                  Pilih Nama Guru / Staf TU
                </label>
                <select
                  id="gtk-doc-person"
                  value={selectedGtkId}
                  onChange={(e) => setSelectedGtkId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {allEvaluated.map((g) => (
                    <option key={g.id} value={g.id}>
                      [{resolveKategoriGtk(g)}] {g.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="gtk-doc-type" className="block font-semibold text-slate-700 mb-1">
                  Jenis Berkas Kelengkapan
                </label>
                <select
                  id="gtk-doc-type"
                  value={selectedDocType}
                  onChange={(e) => setSelectedDocType(e.target.value as JenisDokumenGtk)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {JENIS_DOKUMEN_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <label htmlFor="gtk-doc-file" className="block font-semibold text-slate-700 mb-1">
                  Pilih Berkas Scan / PDF / Gambar
                </label>
                <input
                  key={fileInputKey}
                  id="gtk-doc-file"
                  type="file"
                  disabled={!canEdit}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xlsx"
                  onChange={(e) => setPendingDocFile(e.target.files?.[0] ?? null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={!canEdit}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unggah Berkas</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Main Directory & Completeness Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl" role="tablist" aria-label="Filter kategori Guru dan TU">
            {([
              { id: 'Semua', label: `Semua Aktif (${stats.totalAll})` },
              { id: 'Guru', label: `Guru (${stats.totalGuru})` },
              { id: 'Tata Usaha', label: `Tata Usaha (${stats.totalTu})` },
              {
                id: 'NonaktifRiwayat',
                label: `Tidak Aktif & Riwayat (${stats.totalNonaktifRoster + stats.totalRiwayat})`,
              },
            ] as const).map((tab) => {
              const active = kategoriTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setKategoriTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? tab.id === 'NonaktifRiwayat'
                        ? 'bg-amber-600 text-white'
                        : 'bg-[#046c4e] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NUPTK, NRG, tempat lahir..."
                aria-label="Cari data Guru dan Tata Usaha"
                className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg"
              />
            </div>

            {kategoriTab !== 'NonaktifRiwayat' && (
              <select
                aria-label="Filter status kelengkapan GTK"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'Semua' | 'Lengkap' | 'Kurang')}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="Semua">Semua Status</option>
                <option value="Lengkap">Lengkap (100%)</option>
                <option value="Kurang">Perlu Dilengkapi</option>
              </select>
            )}

            {canEdit && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tambah Guru / TU</span>
              </button>
            )}
          </div>
        </div>

        {kategoriTab === 'NonaktifRiwayat' ? (
          <div className="space-y-6">
            {/* Banner & Export for Format Pengelolaan Guru Tidak Aktif */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <History className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  <span>Format Pengelolaan Guru &amp; TU Tidak Aktif Mengajar + Arsip Riwayat</span>
                </div>
                <p className="text-[11px] text-amber-800">
                  Edit status keaktifan, hapus guru tidak aktif (riwayat otomatis tercatat), pulihkan ke daftar aktif, atau hapus arsip riwayat secara permanen.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadNonaktifExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Unduh Format Excel (.xlsx)</span>
                </button>
                {canEdit && riwayatGuru.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmPurgeHistoryId('ALL')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white hover:bg-red-50 border border-red-200 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Bersihkan Semua Riwayat</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bagian A: Guru/TU berstatus Tidak Aktif Mengajar di roster */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                1. Daftar GTK Berstatus Tidak Aktif Mengajar ({inactiveEvaluated.length})
              </h3>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-[11px] leading-snug">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                      <th className="py-2 px-2 font-bold w-8">No</th>
                      <th className="py-2 px-2 font-bold">Nama &amp; Jabatan Terakhir</th>
                      <th className="py-2 px-2 font-bold">NUPTK / NIP / NRG</th>
                      <th className="py-2 px-2 font-bold">TMT – Tgl Nonaktif</th>
                      <th className="py-2 px-2 font-bold">Alasan &amp; Catatan</th>
                      <th className="py-2 px-2 font-bold text-right">Aksi Pengelolaan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {inactiveEvaluated.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          Tidak ada GTK berstatus Tidak Aktif di daftar aktif saat ini.
                        </td>
                      </tr>
                    ) : (
                      inactiveEvaluated.map((g, idx) => (
                        <React.Fragment key={g.id}>
                          <tr className="hover:bg-slate-50 align-top">
                            <td className="py-2.5 px-2 font-mono-tabular text-slate-500">{idx + 1}</td>
                            <td className="py-2.5 px-2">
                              <div className="font-semibold text-slate-900">
                                {g.nama}{' '}
                                <span className="text-[10px] font-semibold text-slate-500">
                                  ({g.jk === 'L' ? 'Laki-laki' : 'Perempuan'})
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {g.jabatan} · {g.mapelUtama}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Lahir: {extractTempatTanggalLahir(g).ttl || '-'}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 font-mono-tabular whitespace-nowrap">
                              <div>NUPTK: {g.nuptk || '-'}</div>
                              {g.nip !== '-' && (
                                <div className="text-[10px] text-slate-500">NIP: {g.nip}</div>
                              )}
                              <div className="text-[10px] text-slate-500">NRG: {g.nrg || '-'}</div>
                            </td>
                            <td className="py-2.5 px-2 font-mono-tabular whitespace-nowrap">
                              <div>TMT: {formatTanggalModern(g.tmtMengajar)}</div>
                              <div className="text-[10px] text-amber-800 font-semibold">
                                Nonaktif: {formatTanggalModern(g.tanggalNonaktif)}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 max-w-[240px]">
                              <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-semibold text-[10px]">
                                {g.alasanNonaktif || 'Tidak Aktif Mengajar'}
                              </span>
                              {g.catatanRiwayat && (
                                <p className="text-[10px] text-slate-500 mt-1">{g.catatanRiwayat}</p>
                              )}
                            </td>
                            <td className="py-2.5 px-2 text-right whitespace-nowrap">
                              {canEdit && (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => toggleInlineEdit(g)}
                                    aria-label={`Edit Status / Data ${g.nama}`}
                                    className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold border rounded cursor-pointer ${
                                      inlineEditId === g.id
                                        ? 'bg-[#046c4e] text-white border-[#046c4e]'
                                        : 'text-[#046c4e] bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                                    }`}
                                  >
                                    <Pencil className="w-3 h-3" aria-hidden="true" />
                                    <span>{inlineEditId === g.id ? 'Tutup' : 'Edit Status / Data'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openDeleteModal(g)}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                                    <span>Hapus &amp; Catat Riwayat</span>
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                          {canEdit && renderInlineEditRow(g, 6)}
                        </React.Fragment>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bagian B: Log Riwayat Guru Tidak Aktif / Terhapus (dapat diedit, dipulihkan, atau dihapus permanen) */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                2. Riwayat Guru Tidak Aktif &amp; Dihapus ({filteredHistory.length})
              </h3>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-[11px] leading-snug">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                      <th className="py-2 px-2 font-bold w-8">No</th>
                      <th className="py-2 px-2 font-bold">Nama &amp; Mapel Terakhir</th>
                      <th className="py-2 px-2 font-bold">Identitas (L/P, NUPTK, NRG)</th>
                      <th className="py-2 px-2 font-bold">Tanggal &amp; Alasan Nonaktif</th>
                      <th className="py-2 px-2 font-bold">Status &amp; Petugas Catat</th>
                      <th className="py-2 px-2 font-bold text-right">Aksi Riwayat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredHistory.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          Belum ada catatan riwayat guru tidak aktif / terhapus.
                        </td>
                      </tr>
                    ) : (
                      filteredHistory.map((h, idx) => (
                        <tr key={h.id} className="hover:bg-slate-50 align-top">
                          <td className="py-2.5 px-2 font-mono-tabular text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 px-2 max-w-[190px]">
                            <div className="font-semibold text-slate-900">{h.nama}</div>
                            <div className="text-[10px] text-slate-500">
                              [{h.kategoriGtk}] {h.jabatanTerakhir} · {h.mapelTerakhir}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 font-mono-tabular whitespace-nowrap">
                            <div>
                              JK: {h.snapshotData?.jk === 'P' ? 'P (Perempuan)' : 'L (Laki-laki)'} · NUPTK: {h.nuptk || '-'}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {h.nip !== '-' ? `NIP: ${h.nip}` : `NIK: ${h.nik || '-'}`} · NRG: {h.snapshotData?.nrg || '-'}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 max-w-[230px]">
                            <div className="font-semibold text-slate-800 font-mono-tabular">
                              {formatTanggalModern(h.tanggalNonaktif)} · {h.alasanNonaktif}
                            </div>
                            {h.catatanTambahan && (
                              <p className="text-[10px] text-slate-500 mt-0.5">{h.catatanTambahan}</p>
                            )}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded font-semibold text-[10px] ${
                                h.statusRiwayat === 'Dihapus dari Daftar Aktif'
                                  ? 'bg-red-50 text-red-800 border border-red-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {h.statusRiwayat}
                            </span>
                            <div className="text-[10px] text-slate-500 mt-1">
                              {h.dicatatOleh} ({formatTanggalWaktuModern(h.waktuPencatatan)})
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-right whitespace-nowrap">
                            {canEdit && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openHistoryEditModal(h)}
                                  aria-label={`Edit riwayat ${h.nama}`}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer"
                                  title="Edit catatan riwayat"
                                >
                                  <Pencil className="w-3 h-3" aria-hidden="true" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onRestoreGuruFromHistory(h.id, true);
                                    showSuccess(`"${h.nama}" berhasil dipulihkan kembali ke daftar GTK aktif.`);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-[#046c4e] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                                  <span>Pulihkan</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmPurgeHistoryId(h.id)}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                                  <span>Hapus Riwayat</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
        <div id="kelengkapan-active-table-wrap" className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px] leading-snug">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-slate-700">
                <th className="py-2 px-1 font-bold w-6">No</th>
                <th className="py-2 px-1 font-bold">Nama &amp; Unit / Jabatan</th>
                <th className="py-2 px-1 font-bold">Kategori</th>
                <th className="py-2 px-1 font-bold">L/P &amp; Tempat, Tgl Lahir</th>
                <th className="py-2 px-1 font-bold">NUPTK / PegID, NIK &amp; NRG</th>
                <th className="py-2 px-1 font-bold">Status &amp; Pendidikan</th>
                <th className="py-2 px-1 font-bold">Kontak</th>
                <th className="py-2 px-1 font-bold">Berkas Terunggah</th>
                <th className="py-2 px-1 font-bold text-right">Kelengkapan</th>
                <th className="py-2 px-1 font-bold text-right w-[124px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {gtkPagination.items.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500">
                    Tidak ada data Guru atau Tata Usaha aktif yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                gtkPagination.items.map((g, idx) => {
                  const rowNum = gtkPagination.startIndex + idx + 1;
                  const kat = resolveKategoriGtk(g);
                  const docs = g.dokumenKelengkapan ?? [];
                  const ttlFields = extractTempatTanggalLahir(g);
                  return (
                    <React.Fragment key={g.id}>
                      <tr className="hover:bg-slate-50 align-top">
                        <td className="py-2 px-1 font-mono-tabular text-slate-500">{rowNum}</td>
                        <td className="py-2 px-1 max-w-[140px]">
                          <div className="font-semibold text-slate-900">{g.nama}</div>
                          <div className="text-[10px] text-slate-500">{g.jabatan}</div>
                          <div className="text-[10px] text-slate-500">{g.mapelUtama}</div>
                        </td>
                        <td className="py-2 px-1 whitespace-nowrap">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded font-semibold text-[10px] ${
                              kat === 'Tata Usaha'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-emerald-50 text-[#046c4e] border border-emerald-200'
                            }`}
                          >
                            {kat}
                          </span>
                        </td>
                        <td className="py-2 px-1 max-w-[125px]">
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
                          <div className={ttlFields.tempatLahir ? 'font-semibold text-slate-800' : 'text-red-700 font-semibold'}>
                            {ttlFields.tempatLahir || 'Tempat lahir kosong'}
                          </div>
                          <div className="text-[10px] font-mono-tabular text-slate-500">
                            {ttlFields.tanggalLahir || 'Tgl kosong'}
                          </div>
                        </td>
                        <td className="py-2 px-1 font-mono-tabular text-[10.5px] whitespace-nowrap">
                          <div className={g.nuptk ? 'text-slate-800' : 'text-red-700 font-semibold'}>
                            {kat === 'Tata Usaha' ? 'PegID: ' : 'NUPTK: '}
                            {g.nuptk || 'Kosong'}
                          </div>
                          <div className={`text-[10px] ${g.nik ? 'text-slate-500' : 'text-red-700 font-semibold'}`}>
                            NIK: {g.nik || 'Kosong'}
                          </div>
                          <div
                            className={`text-[10px] font-semibold ${
                              g.nrg && g.nrg !== '-' ? 'text-[#046c4e]' : 'text-slate-400'
                            }`}
                          >
                            NRG: {g.nrg && g.nrg !== '-' ? g.nrg : '-'}
                          </div>
                          {resolveStatusSertifikasiGtk(g) === 'Inpassing Kemenag' && (
                            <div className="mt-0.5">
                              <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-semibold">
                                Inpassing Kemenag
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-1 max-w-[130px]">
                          <div className="font-semibold text-slate-800">
                            {g.statusKepegawaian} · TMT {formatTanggalModern(g.tmtMengajar)}
                          </div>
                          <div className="text-[10px] text-slate-500">{g.pendidikan || '-'}</div>
                        </td>
                        <td className="py-2 px-1 max-w-[115px]">
                          <div className="font-mono-tabular text-slate-800 truncate">{g.hp || '-'}</div>
                          <div
                            className={`text-[10px] truncate ${
                              g.email ? 'text-slate-500' : 'text-amber-700 font-semibold'
                            }`}
                            title={g.email}
                          >
                            {g.email || 'Email belum diisi'}
                          </div>
                        </td>
                        <td className="py-2 px-1 max-w-[155px]">
                          {docs.length === 0 ? (
                            <span className="text-[10px] text-slate-400">Belum ada berkas</span>
                          ) : (
                            <ul className="space-y-1 max-w-[150px]">
                              {docs.map((d) => (
                                <li
                                  key={d.id}
                                  className="flex items-center justify-between gap-1 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[10px] min-w-0"
                                >
                                  <span className="truncate text-slate-700" title={`${d.jenisDokumen}: ${d.namaFile}`}>
                                    <strong>{d.jenisDokumen}:</strong> {d.namaFile}
                                  </span>
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteDokumenGtk(g.id, d.id)}
                                      aria-label={`Hapus berkas ${d.namaFile}`}
                                      className="text-red-500 hover:text-red-700 shrink-0 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                        <td className="py-2 px-1 text-right max-w-[95px]">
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
                        <td className="py-2 px-1 text-right">
                          {canEdit && (
                            <div className="inline-flex flex-wrap justify-end gap-1 w-[118px]">
                              <button
                                type="button"
                                onClick={() => toggleInlineEdit(g)}
                                aria-label={`Edit atau nonaktifkan ${g.nama}`}
                                title="Edit langsung data & status keaktifan"
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold border rounded cursor-pointer ${
                                  inlineEditId === g.id
                                    ? 'bg-[#046c4e] text-white border-[#046c4e]'
                                    : 'text-[#046c4e] bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                                }`}
                              >
                                <Pencil className="w-2.5 h-2.5" aria-hidden="true" />
                                <span>{inlineEditId === g.id ? 'Tutup' : 'Edit'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeleteModal(g)}
                                aria-label={`Hapus ${g.nama} dan catat riwayat`}
                                title="Hapus guru & catat riwayat"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 hover:bg-red-50 border border-red-200 rounded cursor-pointer"
                              >
                                <Trash2 className="w-2.5 h-2.5" aria-hidden="true" />
                                <span>Hapus</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedGtkId(g.id);
                                  document.getElementById('gtk-doc-file')?.focus();
                                }}
                                className="px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded cursor-pointer"
                              >
                                + Berkas
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                      {canEdit && renderInlineEditRow(g, 10)}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
          <GtkPaginationBar
            currentPage={gtkPagination.currentPage}
            totalPages={gtkPagination.totalPages}
            totalItems={gtkPagination.totalItems}
            startIndex={gtkPagination.startIndex}
            endIndex={gtkPagination.endIndex}
            showAll={gtkPagination.showAll}
            pageSize={10}
            entityLabel={kategoriTab === 'Guru' ? 'Guru' : kategoriTab === 'Tata Usaha' ? 'Tata Usaha' : 'Guru & TU'}
            onPageChange={(nextPage) => {
              setInlineEditId(null);
              setInlineDraft(null);
              setGtkPage(nextPage);
            }}
            onToggleShowAll={(nextShowAll) => {
              setInlineEditId(null);
              setInlineDraft(null);
              setGtkShowAll(nextShowAll);
              setGtkPage(1);
            }}
          />
        </div>
        )}
      </section>

      {/* Modal Tambah / Lengkapi Data Guru & TU */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gtk-editor-title"
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
              <h3 id="gtk-editor-title" className="text-base font-extrabold text-slate-900">
                {editingId ? 'Lengkapi Biodata Guru / Staf TU' : 'Tambah Data Guru / Staf Tata Usaha'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Tutup form biodata GTK"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditor} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ed-kat" className="block font-semibold text-slate-700 mb-1">
                    Kategori GTK
                  </label>
                  <select
                    id="ed-kat"
                    value={formKategori}
                    onChange={(e) => setFormKategori(e.target.value as KategoriGtk)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Guru">Guru / Pendidik</option>
                    <option value="Tata Usaha">Staf Tata Usaha (TU)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ed-nama" className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap &amp; Gelar *
                  </label>
                  <input
                    id="ed-nama"
                    required
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="ed-nuptk" className="block font-semibold text-slate-700 mb-1">
                    NUPTK / PegID
                  </label>
                  <input
                    id="ed-nuptk"
                    value={formNuptk}
                    onChange={(e) => setFormNuptk(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="ed-nik" className="block font-semibold text-slate-700 mb-1">
                    NIK (16 Digit)
                  </label>
                  <input
                    id="ed-nik"
                    value={formNik}
                    onChange={(e) => setFormNik(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="ed-jk" className="block font-semibold text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    id="ed-jk"
                    value={formJk}
                    onChange={(e) => setFormJk(e.target.value as JenisKelamin)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="L">L - Laki-laki</option>
                    <option value="P">P - Perempuan</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ed-tempat-lahir" className="block font-semibold text-slate-700 mb-1">
                    Tempat Lahir
                  </label>
                  <input
                    id="ed-tempat-lahir"
                    value={formTempatLahir}
                    onChange={(e) => setFormTempatLahir(e.target.value)}
                    placeholder="Contoh: Bogor"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="ed-tgl-lahir" className="block font-semibold text-slate-700 mb-1">
                    Tanggal Lahir
                    {formTanggalLahir && (
                      <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                        ({formatTanggalModern(formTanggalLahir)})
                      </span>
                    )}
                  </label>
                  <input
                    id="ed-tgl-lahir"
                    type="date"
                    value={toIsoDateInput(formTanggalLahir)}
                    onChange={(e) =>
                      setFormTanggalLahir(e.target.value ? formatTanggalModern(e.target.value) : '')
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="ed-pend" className="block font-semibold text-slate-700 mb-1">
                    Pendidikan Terakhir &amp; Prodi
                  </label>
                  <input
                    id="ed-pend"
                    value={formPendidikan}
                    onChange={(e) => setFormPendidikan(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="ed-kepeg" className="block font-semibold text-slate-700 mb-1">
                    Status Kepegawaian
                  </label>
                  <select
                    id="ed-kepeg"
                    value={formStatusKepeg}
                    onChange={(e) => setFormStatusKepegawaian(e.target.value as StatusKepegawaianGuru)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="PNS Kemenag">PNS Kemenag</option>
                    <option value="PNS">PNS</option>
                    <option value="PPPK">PPPK</option>
                    <option value="GTY">GTY</option>
                    <option value="GTT">GTT</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ed-sertifikasi" className="block font-semibold text-slate-700 mb-1">
                    Status Sertifikasi &amp; Inpassing
                  </label>
                  <select
                    id="ed-sertifikasi"
                    value={formStatusSertifikasi}
                    onChange={(e) => {
                      const nextStatus = e.target.value as StatusSertifikasiGuru;
                      setFormStatusSertifikasi(nextStatus);
                      if (nextStatus === 'Belum Bersertifikat') setFormNrg('-');
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Sudah Bersertifikat">Sudah Bersertifikat</option>
                    <option value="Inpassing Kemenag">Inpassing Kemenag</option>
                    <option value="Belum Bersertifikat">Belum Bersertifikat</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ed-nrg" className="block font-semibold text-slate-700 mb-1">
                    NRG (Nomor Registrasi Guru)
                  </label>
                  <input
                    id="ed-nrg"
                    value={formNrg}
                    placeholder="Contoh: 091241008812 atau -"
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormNrg(val);
                      if (val.trim() && val.trim() !== '-' && formStatusSertifikasi === 'Belum Bersertifikat') {
                        setFormStatusSertifikasi('Sudah Bersertifikat');
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="ed-jab" className="block font-semibold text-slate-700 mb-1">
                    Jabatan / Tugas Tambahan
                  </label>
                  <input
                    id="ed-jab"
                    value={formJabatan}
                    onChange={(e) => setFormJabatan(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="ed-mapel" className="block font-semibold text-slate-700 mb-1">
                    {formKategori === 'Tata Usaha' ? 'Bidang / Unit Tugas TU' : 'Mata Pelajaran Diampu'}
                  </label>
                  <input
                    id="ed-mapel"
                    value={formMapel}
                    onChange={(e) => setFormMapel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="ed-tmt" className="block font-semibold text-slate-700 mb-1">
                    TMT Mulai Tugas
                    {formTmt && (
                      <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                        ({formatTanggalModern(formTmt)})
                      </span>
                    )}
                  </label>
                  <input
                    id="ed-tmt"
                    type="date"
                    value={toIsoDateInput(formTmt)}
                    onChange={(e) => setFormTmt(e.target.value ? formatTanggalModern(e.target.value) : '')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="ed-hp" className="block font-semibold text-slate-700 mb-1">
                    No. HP / WhatsApp
                  </label>
                  <input
                    id="ed-hp"
                    value={formHp}
                    onChange={(e) => setFormHp(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="ed-email" className="block font-semibold text-slate-700 mb-1">
                    Email Aktif
                  </label>
                  <input
                    id="ed-email"
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="ed-alamat" className="block font-semibold text-slate-700 mb-1">
                  Alamat Domisili
                </label>
                <input
                  id="ed-alamat"
                  value={formAlamat}
                  onChange={(e) => setFormAlamat(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              {/* Status Keaktifan Mengajar / Tugas */}
              <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ed-status-aktif" className="block font-semibold text-slate-700 mb-1">
                      Status Keaktifan Mengajar / Tugas
                    </label>
                    <select
                      id="ed-status-aktif"
                      value={formStatusAktif}
                      onChange={(e) => setFormStatusAktif(e.target.value as StatusAktifGTK)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-semibold"
                    >
                      <option value="Aktif">Aktif Mengajar / Bertugas</option>
                      <option value="Tidak Aktif">Tidak Aktif Mengajar (Mutasi / Pensiun / Nonaktif)</option>
                    </select>
                  </div>
                  {formStatusAktif === 'Tidak Aktif' && (
                    <div>
                      <label htmlFor="ed-tgl-nonaktif" className="block font-semibold text-slate-700 mb-1">
                        Tanggal Nonaktif
                        {formTglNonaktif && (
                          <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                            ({formatTanggalModern(formTglNonaktif)})
                          </span>
                        )}
                      </label>
                      <input
                        id="ed-tgl-nonaktif"
                        type="date"
                        value={toIsoDateInput(formTglNonaktif)}
                        onChange={(e) =>
                          setFormTglNonaktif(e.target.value ? formatTanggalModern(e.target.value) : '')
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular bg-white"
                      />
                    </div>
                  )}
                </div>
                {formStatusAktif === 'Tidak Aktif' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ed-alasan-nonaktif" className="block font-semibold text-slate-700 mb-1">
                        Alasan Nonaktif
                      </label>
                      <select
                        id="ed-alasan-nonaktif"
                        value={formAlasanNonaktif}
                        onChange={(e) => setFormAlasanNonaktif(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      >
                        {ALASAN_NONAKTIF_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ed-catatan-riwayat" className="block font-semibold text-slate-700 mb-1">
                        Catatan Riwayat
                      </label>
                      <input
                        id="ed-catatan-riwayat"
                        value={formCatatanRiwayat}
                        onChange={(e) => setFormCatatanRiwayat(e.target.value)}
                        placeholder="Nomor SK mutasi / keterangan tambahan"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Simpan Data GTK</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Guru dari Daftar Aktif & Catat Riwayat */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gtk-delete-title"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserMinus className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
                <h3 id="gtk-delete-title" className="text-base font-extrabold text-slate-900">
                  Hapus dari Daftar Aktif &amp; Catat Riwayat
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                aria-label="Tutup dialog hapus guru"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Data <strong>{deleteTarget.nama}</strong> akan dihapus dari daftar aktif GTK, namun <strong>riwayatnya tetap tercatat</strong> pada tab <strong>Tidak Aktif &amp; Riwayat</strong> (dapat dipulihkan atau dihapus permanen kapan saja).
            </p>
            <form onSubmit={handleConfirmDeleteWithHistory} className="space-y-3 text-xs">
              <div>
                <label htmlFor="del-tgl" className="block font-semibold text-slate-700 mb-1">
                  Tanggal Nonaktif / Penghapusan
                  {delTanggal && (
                    <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                      ({formatTanggalModern(delTanggal)})
                    </span>
                  )}
                </label>
                <input
                  id="del-tgl"
                  type="date"
                  required
                  value={toIsoDateInput(delTanggal)}
                  onChange={(e) =>
                    setDelTanggal(e.target.value ? formatTanggalModern(e.target.value) : '')
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular bg-white"
                />
              </div>
              <div>
                <label htmlFor="del-alasan" className="block font-semibold text-slate-700 mb-1">
                  Alasan Berhenti / Tidak Aktif
                </label>
                <select
                  id="del-alasan"
                  value={delAlasan}
                  onChange={(e) => setDelAlasan(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {ALASAN_NONAKTIF_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="del-catatan" className="block font-semibold text-slate-700 mb-1">
                  Catatan Riwayat (Opsional)
                </label>
                <textarea
                  id="del-catatan"
                  rows={2}
                  value={delCatatan}
                  onChange={(e) => setDelCatatan(e.target.value)}
                  placeholder="Contoh: SK Mutasi / Pensiun terbit..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hapus &amp; Simpan Riwayat</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Catatan Riwayat Guru Nonaktif */}
      {editingHistory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gtk-hist-edit-title"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 id="gtk-hist-edit-title" className="text-base font-extrabold text-slate-900">
                Edit Catatan Riwayat Guru Nonaktif
              </h3>
              <button
                type="button"
                onClick={() => setEditingHistory(null)}
                aria-label="Tutup dialog edit riwayat"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveHistoryEdit} className="space-y-3 text-xs">
              <div>
                <label htmlFor="he-nama" className="block font-semibold text-slate-700 mb-1">
                  Nama Lengkap &amp; Gelar
                </label>
                <input
                  id="he-nama"
                  required
                  value={histNama}
                  onChange={(e) => setHistNama(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="he-jab" className="block font-semibold text-slate-700 mb-1">
                    Jabatan Terakhir
                  </label>
                  <input
                    id="he-jab"
                    value={histJabatan}
                    onChange={(e) => setHistJabatan(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="he-mapel" className="block font-semibold text-slate-700 mb-1">
                    Mapel / Unit Terakhir
                  </label>
                  <input
                    id="he-mapel"
                    value={histMapel}
                    onChange={(e) => setHistMapel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="he-tgl" className="block font-semibold text-slate-700 mb-1">
                    Tanggal Nonaktif
                    {histTanggal && (
                      <span className="ml-1.5 text-[10px] font-semibold text-[#046c4e]">
                        ({formatTanggalModern(histTanggal)})
                      </span>
                    )}
                  </label>
                  <input
                    id="he-tgl"
                    type="date"
                    value={toIsoDateInput(histTanggal)}
                    onChange={(e) =>
                      setHistTanggal(e.target.value ? formatTanggalModern(e.target.value) : '')
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono-tabular bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="he-alasan" className="block font-semibold text-slate-700 mb-1">
                    Alasan Nonaktif
                  </label>
                  <select
                    id="he-alasan"
                    value={histAlasan}
                    onChange={(e) => setHistAlasan(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {ALASAN_NONAKTIF_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="he-catatan" className="block font-semibold text-slate-700 mb-1">
                  Catatan Tambahan
                </label>
                <textarea
                  id="he-catatan"
                  rows={2}
                  value={histCatatan}
                  onChange={(e) => setHistCatatan(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingHistory(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#046c4e] hover:bg-[#057a55] rounded-lg cursor-pointer"
                >
                  Simpan Perubahan Riwayat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Permanen Riwayat */}
      {confirmPurgeHistoryId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gtk-purge-title"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 id="gtk-purge-title" className="text-base font-extrabold text-slate-900">
              {confirmPurgeHistoryId === 'ALL'
                ? 'Bersihkan Semua Catatan Riwayat?'
                : 'Hapus Permanen Catatan Riwayat?'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {confirmPurgeHistoryId === 'ALL'
                ? 'Seluruh arsip riwayat guru tidak aktif akan dihapus permanen dan tidak dapat dipulihkan lagi.'
                : 'Catatan riwayat guru tidak aktif ini akan dihapus permanen dari daftar riwayat.'}
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setConfirmPurgeHistoryId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmPurgeHistoryId === 'ALL') {
                    onClearRiwayatGuru();
                    showSuccess('Seluruh catatan riwayat guru tidak aktif telah dihapus permanen.');
                  } else {
                    onDeleteRiwayatGuru(confirmPurgeHistoryId);
                    showSuccess('Catatan riwayat guru berhasil dihapus permanen.');
                  }
                  setConfirmPurgeHistoryId(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
