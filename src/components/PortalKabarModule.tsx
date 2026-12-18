import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  Edit3,
  FileText,
  ImagePlus,
  Link2,
  Megaphone,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ItemPengumumanPortal,
  KategoriPengumumanPortal,
} from '../types/madrasah';
import { formatTanggalModern, todayIsoDate } from '../utils/dateFormat';
import {
  KATEGORI_PENGUMUMAN_LIST,
  MAX_PORTAL_PHOTOS_PER_ITEM,
  buildPengumumanItem,
  filterPengumumanItems,
  getPengumumanPhotos,
  isValidPortalPhotoUrl,
} from '../utils/portalKabar';

interface PortalKabarModuleProps {
  items: ItemPengumumanPortal[];
  activeUserNama: string;
  onSaveItem: (item: ItemPengumumanPortal, isEdit: boolean) => void;
  onDeleteItem: (id: string) => void;
}

function compressImageToDataUrl(file: File, maxWidth = 1000, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result ?? '');
      if (!rawUrl) {
        reject(new Error('Berkas gambar kosong.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses.'));
      img.src = rawUrl;
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

function getCategoryIcon(kategori: KategoriPengumumanPortal) {
  switch (kategori) {
    case 'Surat Edaran':
      return <FileText className="w-3.5 h-3.5 text-indigo-700" aria-hidden="true" />;
    case 'Prestasi':
      return <Award className="w-3.5 h-3.5 text-[#d97706]" aria-hidden="true" />;
    case 'Agenda':
      return <CalendarCheck2 className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />;
    default:
      return <Megaphone className="w-3.5 h-3.5 text-[#046c4e]" aria-hidden="true" />;
  }
}

function getCategoryBadgeClasses(kategori: KategoriPengumumanPortal): string {
  switch (kategori) {
    case 'Surat Edaran':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'Prestasi':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Agenda':
      return 'bg-teal-50 text-teal-800 border-teal-200';
    default:
      return 'bg-emerald-50 text-[#046c4e] border-emerald-200';
  }
}

export const PortalKabarModule: React.FC<PortalKabarModuleProps> = ({
  items,
  activeUserNama,
  onSaveItem,
  onDeleteItem,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kategori, setKategori] = useState<KategoriPengumumanPortal>('Pengumuman');
  const [judul, setJudul] = useState('');
  const [nomorSurat, setNomorSurat] = useState('');
  const [tanggal, setTanggal] = useState(todayIsoDate());
  const [penulis, setPenulis] = useState(activeUserNama || 'Tata Usaha Madrasah');
  const [ringkasan, setRingkasan] = useState('');
  const [detail, setDetail] = useState('');
  const [sorotan, setSorotan] = useState(false);
  const [fotoUrls, setFotoUrls] = useState<string[]>([]);
  const [photoLinkInput, setPhotoLinkInput] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [filterKategori, setFilterKategori] = useState<'Semua' | KategoriPengumumanPortal>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const stats = useMemo(() => {
    const totalFoto = items.reduce((acc, item) => acc + getPengumumanPhotos(item).length, 0);
    return {
      total: items.length,
      pengumuman: items.filter((i) => i.kategori === 'Pengumuman').length,
      suratEdaran: items.filter((i) => i.kategori === 'Surat Edaran').length,
      prestasi: items.filter((i) => i.kategori === 'Prestasi').length,
      agenda: items.filter((i) => i.kategori === 'Agenda').length,
      totalFoto,
    };
  }, [items]);

  const filteredItems = useMemo(
    () => filterPengumumanItems(items, filterKategori, searchQuery),
    [items, filterKategori, searchQuery]
  );

  const resetForm = () => {
    setEditingId(null);
    setKategori('Pengumuman');
    setJudul('');
    setNomorSurat('');
    setTanggal(todayIsoDate());
    setPenulis(activeUserNama || 'Tata Usaha Madrasah');
    setRingkasan('');
    setDetail('');
    setSorotan(false);
    setFotoUrls([]);
    setPhotoLinkInput('');
    setFormError(null);
  };

  const handleStartEdit = (item: ItemPengumumanPortal) => {
    setEditingId(item.id);
    setKategori(item.kategori);
    setJudul(item.judul);
    setNomorSurat(item.nomorSurat ?? '');
    setTanggal(item.tanggal);
    setPenulis(item.penulis);
    setRingkasan(item.ringkasan);
    setDetail(item.detail);
    setSorotan(Boolean(item.sorotan));
    setFotoUrls(getPengumumanPhotos(item));
    setFormError(null);
    setNotice(`Sedang menyunting ${item.kategori}: "${item.judul}"`);
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = MAX_PORTAL_PHOTOS_PER_ITEM - fotoUrls.length;
    if (remainingSlots <= 0) {
      setFormError(`Maksimal ${MAX_PORTAL_PHOTOS_PER_ITEM} foto dokumentasi per publikasi.`);
      return;
    }

    const chosen = files.slice(0, remainingSlots);
    const invalid = chosen.find((f) => !f.type.startsWith('image/'));
    if (invalid) {
      setFormError('Semua berkas dokumentasi harus berupa foto (JPG, PNG, atau WebP).');
      return;
    }

    setUploadingPhoto(true);
    setFormError(null);
    try {
      const encoded = await Promise.all(chosen.map((file) => compressImageToDataUrl(file)));
      setFotoUrls((prev) => [...prev, ...encoded].slice(0, MAX_PORTAL_PHOTOS_PER_ITEM));
      setNotice(`${encoded.length} foto dokumentasi berhasil dilampirkan.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memproses foto dokumentasi.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAddPhotoUrl = () => {
    const url = photoLinkInput.trim();
    if (!url) return;
    if (!isValidPortalPhotoUrl(url)) {
      setFormError('Tautan foto harus diawali /, https://, atau http://.');
      return;
    }
    if (fotoUrls.length >= MAX_PORTAL_PHOTOS_PER_ITEM) {
      setFormError(`Maksimal ${MAX_PORTAL_PHOTOS_PER_ITEM} foto dokumentasi per publikasi.`);
      return;
    }
    if (!fotoUrls.includes(url)) {
      setFotoUrls((prev) => [...prev, url]);
    }
    setPhotoLinkInput('');
    setFormError(null);
  };

  const handleRemovePhoto = (index: number) => {
    setFotoUrls((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { item, error } = buildPengumumanItem(
      {
        kategori,
        judul,
        nomorSurat,
        tanggal,
        ringkasan,
        detail,
        penulis,
        sorotan,
        fotoUrls,
      },
      editingId ?? undefined
    );

    if (error || !item) {
      setFormError(error ?? 'Periksa kembali isian kolom tulisan.');
      return;
    }

    const wasEdit = Boolean(editingId);
    onSaveItem(item, wasEdit);
    setNotice(
      wasEdit
        ? `Perubahan ${item.kategori} "${item.judul}" berhasil disimpan ke Portal Publik.`
        : `${item.kategori} "${item.judul}" berhasil dipublikasikan dan langsung tampil di Portal Publik.`
    );
    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Ringkasan Statistik Publikasi */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Semua Kabar</span>
          <div className="font-mono-tabular text-2xl font-extrabold text-slate-900 mt-1">
            {stats.total}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-[#046c4e] uppercase">Pengumuman</span>
          <div className="font-mono-tabular text-2xl font-extrabold text-[#046c4e] mt-1">
            {stats.pengumuman}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-indigo-700 uppercase">Surat Edaran</span>
          <div className="font-mono-tabular text-2xl font-extrabold text-indigo-700 mt-1">
            {stats.suratEdaran}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-amber-700 uppercase">Prestasi</span>
          <div className="font-mono-tabular text-2xl font-extrabold text-[#d97706] mt-1">
            {stats.prestasi}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-teal-700 uppercase">Agenda</span>
          <div className="font-mono-tabular text-2xl font-extrabold text-teal-700 mt-1">
            {stats.agenda}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Foto Terlampir</span>
          <div className="font-mono-tabular text-2xl font-extrabold text-slate-900 mt-1">
            {stats.totalFoto}
          </div>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-950 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#046c4e] shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Tutup pemberitahuan"
            className="text-emerald-700 hover:text-emerald-900 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Tulis Kabar / Pengumuman / Surat Edaran & Upload Foto */}
        <section
          aria-labelledby="judul-composer-kabar"
          className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2
                id="judul-composer-kabar"
                className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2"
              >
                <FileText className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
                <span>
                  {editingId
                    ? 'Edit Kabar / Pengumuman / Surat Edaran'
                    : 'Tulis Kabar, Pengumuman & Surat Edaran'}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tulisan dan dokumentasi foto yang dipublikasikan langsung muncul di halaman depan portal.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-bold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Batal Edit
              </button>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <span className="block font-bold text-slate-700 mb-1.5">
                Pilih Kategori Publikasi *
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Kategori publikasi">
                {KATEGORI_PENGUMUMAN_LIST.map((kat) => {
                  const active = kategori === kat;
                  return (
                    <button
                      key={kat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setKategori(kat)}
                      className={`px-3 py-2 rounded-xl font-bold border transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                        active
                          ? 'bg-[#046c4e] text-white border-[#046c4e] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span>{kat}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="kabar-judul" className="block font-bold text-slate-700 mb-1">
                {kategori === 'Surat Edaran'
                  ? 'Perihal / Judul Surat Edaran *'
                  : `Judul ${kategori} *`}
              </label>
              <input
                id="kabar-judul"
                required
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder={
                  kategori === 'Surat Edaran'
                    ? 'Contoh: Surat Edaran Pembagian Rapor Semester Ganjil 2026/2027'
                    : 'Tuliskan judul kabar, pengumuman, prestasi, atau agenda...'
                }
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#046c4e] outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="kabar-nomor-surat" className="block font-bold text-slate-700 mb-1">
                  Nomor Surat {kategori === 'Surat Edaran' ? '(Disarankan)' : '(Opsional)'}
                </label>
                <input
                  id="kabar-nomor-surat"
                  value={nomorSurat}
                  onChange={(e) => setNomorSurat(e.target.value)}
                  placeholder="019/MTs.10.22/SE/XII/2026"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="kabar-tanggal" className="block font-bold text-slate-700 mb-1">
                  Tanggal Publikasi *
                </label>
                <input
                  id="kabar-tanggal"
                  type="date"
                  required
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="kabar-penulis" className="block font-bold text-slate-700 mb-1">
                  Nama Penulis / Penerbit *
                </label>
                <input
                  id="kabar-penulis"
                  required
                  value={penulis}
                  onChange={(e) => setPenulis(e.target.value)}
                  placeholder="Kepala Madrasah / Tata Usaha"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label htmlFor="kabar-ringkasan" className="block font-bold text-slate-700 mb-1">
                  Ringkasan Singkat (Opsional)
                </label>
                <input
                  id="kabar-ringkasan"
                  value={ringkasan}
                  onChange={(e) => setRingkasan(e.target.value)}
                  placeholder="Kosongkan untuk otomatis dari isi"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label htmlFor="kabar-detail" className="block font-bold text-slate-700 mb-1">
                Kolom Isi Tulisan Lengkap (Pengumuman / Surat Edaran / Redaksi Bebas) *
              </label>
              <textarea
                id="kabar-detail"
                required
                rows={5}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="Tuliskan isi pengumuman, naskah lengkap surat edaran (salam pembuka, poin informasi, jadwal, penutup), berita prestasi siswa, atau rincian agenda kegiatan madrasah..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl leading-relaxed focus:ring-2 focus:ring-[#046c4e] outline-none"
              />
            </div>

            {/* Area Upload Dokumentasi Foto */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
                    <span>Dokumentasi Foto ({fotoUrls.length}/{MAX_PORTAL_PHOTOS_PER_ITEM})</span>
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Unggah foto kegiatan, piala prestasi, atau lampiran pindaian surat edaran (JPG/PNG/WebP).
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="kabar-foto-upload"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#046c4e] hover:bg-[#057a55] text-white font-bold cursor-pointer transition shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploadingPhoto ? 'Memproses...' : 'Upload Foto'}</span>
                  </label>
                  <input
                    id="kabar-foto-upload"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={handleUploadPhotos}
                    className="sr-only"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <label htmlFor="kabar-foto-url" className="sr-only">
                  Atau masukkan tautan foto
                </label>
                <div className="relative flex-1">
                  <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="kabar-foto-url"
                    type="text"
                    value={photoLinkInput}
                    onChange={(e) => setPhotoLinkInput(e.target.value)}
                    placeholder="Atau tempel tautan/path foto (https://... atau /assets/...)"
                    className="w-full pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-xl"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold rounded-xl cursor-pointer shrink-0"
                >
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tambah</span>
                </button>
              </div>

              {fotoUrls.length > 0 && (
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {fotoUrls.map((url, idx) => (
                    <div
                      key={`${url.slice(0, 32)}-${idx}`}
                      className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-white group"
                    >
                      <img
                        src={url}
                        alt={`Lampiran foto dokumentasi ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        aria-label={`Hapus foto lampiran ${idx + 1}`}
                        className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-slate-900/80 hover:bg-red-600 text-white shadow cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                id="kabar-sorotan"
                type="checkbox"
                checked={sorotan}
                onChange={(e) => setSorotan(e.target.checked)}
                className="rounded border-slate-300 text-[#046c4e]"
              />
              <Sparkles className="w-3.5 h-3.5 text-[#d97706]" aria-hidden="true" />
              <span>Tandai sebagai Kabar Utama / Sorotan Portal</span>
            </label>

            <div className="pt-1 flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={uploadingPhoto}
                className="flex-1 bg-[#046c4e] hover:bg-[#057a55] disabled:opacity-60 text-white font-bold py-2.5 px-5 rounded-xl transition cursor-pointer shadow-xs"
              >
                {editingId ? 'Simpan Perubahan Publikasi' : 'Publikasikan ke Portal'}
              </button>
            </div>
          </form>
        </section>

        {/* Daftar Publikasi Aktif */}
        <section
          aria-labelledby="judul-daftar-kabar"
          className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h2
              id="judul-daftar-kabar"
              className="text-sm font-extrabold text-slate-900 uppercase tracking-wider"
            >
              Daftar Publikasi Portal ({filteredItems.length})
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 text-xs">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul, isi, atau nomor surat..."
                aria-label="Cari kabar atau nomor surat"
                className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
            <select
              aria-label="Filter kategori publikasi"
              value={filterKategori}
              onChange={(e) =>
                setFilterKategori(e.target.value as 'Semua' | KategoriPengumumanPortal)
              }
              className="px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold text-slate-700"
            >
              <option value="Semua">Semua Kategori</option>
              {KATEGORI_PENGUMUMAN_LIST.map((kat) => (
                <option key={kat} value={kat}>
                  {kat}
                </option>
              ))}
            </select>
          </div>

          {filteredItems.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-300 text-xs text-slate-500">
              Belum ada kabar, surat edaran, prestasi, atau agenda yang cocok dengan filter pencarian.
            </div>
          ) : (
            <div className="space-y-3 max-h-[760px] overflow-y-auto pr-1">
              {filteredItems.map((item) => {
                const photos = getPengumumanPhotos(item);
                return (
                  <article
                    key={item.id}
                    className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border font-bold ${getCategoryBadgeClasses(item.kategori)}`}
                        >
                          {getCategoryIcon(item.kategori)}
                          <span>{item.kategori}</span>
                        </span>
                        {item.nomorSurat && (
                          <span className="font-mono-tabular px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold">
                            No: {item.nomorSurat}
                          </span>
                        )}
                        {item.sorotan && (
                          <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 font-bold">
                            Sorotan
                          </span>
                        )}
                      </div>
                      <time dateTime={item.tanggal} className="font-mono-tabular text-slate-500 whitespace-nowrap shrink-0 pt-0.5">
                        {formatTanggalModern(item.tanggal)}
                      </time>
                    </div>

                    <div className="flex gap-3 items-start">
                      {photos[0] && (
                        <img
                          src={photos[0]}
                          alt={`Thumbnail ${item.judul}`}
                          className="w-20 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                          {item.judul}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2 mt-1">
                          {item.ringkasan}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500">
                        {item.penulis}
                        {photos.length > 0 ? ` · ${photos.length} foto dokumentasi` : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          aria-label={`Edit ${item.judul}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#046c4e] text-[#046c4e] font-bold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteItem(item.id);
                            if (editingId === item.id) resetForm();
                            setNotice(`Publikasi "${item.judul}" telah dihapus dari portal.`);
                          }}
                          aria-label={`Hapus ${item.judul}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-red-300 text-red-600 font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
