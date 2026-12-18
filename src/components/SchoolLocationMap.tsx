import React, { useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Route,
  ShieldCheck,
} from 'lucide-react';
import {
  SCHOOL_IDENTITY,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsSearchUrl,
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsAppUrl,
} from '../utils/schoolLocation';

export const SchoolLocationMap: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const mapsSearchUrl = buildGoogleMapsSearchUrl();
  const mapsDirectionsUrl = buildGoogleMapsDirectionsUrl();
  const telUrl = buildTelUrl();
  const whatsappUrl = buildWhatsAppUrl();
  const mailtoUrl = buildMailtoUrl();

  const handleCopyAddress = async () => {
    const fullText = `${SCHOOL_IDENTITY.nama} — ${SCHOOL_IDENTITY.alamatLengkap}`;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullText);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = fullText;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        ok = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <section
      id="lokasi-madrasah"
      className="bg-slate-50 border-t border-slate-200 py-16 scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#046c4e]">
              Akses Kampus &amp; Sekretariat
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Lokasi MTsS Nurrosyidiyah Kota Bogor
            </h3>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Informasi alamat resmi madrasah, jam pelayanan Tata Usaha &amp; PPDB, serta pintasan langsung petunjuk arah di Google Maps.
            </p>
          </div>
          <div className="text-xs font-mono-tabular text-slate-600 bg-white border border-slate-200 px-3.5 py-2 rounded-xl w-fit">
            NSM {SCHOOL_IDENTITY.nsm} · NPSN {SCHOOL_IDENTITY.npsn}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Kartu Lokasi Utama & Panduan Akses */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between">
            <div>
              <div className="bg-gradient-to-br from-[#046c4e] via-emerald-800 to-slate-900 text-white p-6 relative overflow-hidden">
                <div className="absolute inset-0 islamic-pattern opacity-45" />
                <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                      <MapPin className="w-6 h-6 text-amber-300" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        {SCHOOL_IDENTITY.yayasan}
                      </span>
                      <h4 className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                        {SCHOOL_IDENTITY.nama}
                      </h4>
                      <p className="text-xs text-emerald-100 mt-1">
                        {SCHOOL_IDENTITY.wilayah}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 border border-white/20 px-3 py-1.5 rounded-xl text-amber-200">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Terakreditasi &quot;{SCHOOL_IDENTITY.akreditasi}&quot;</span>
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#046c4e] flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" aria-hidden="true" />
                      <span>Alamat Lengkap Kampus &amp; Sekretariat</span>
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                    {SCHOOL_IDENTITY.alamatLengkap}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Route className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
                      <span>Patokan Akses Jalan</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      {SCHOOL_IDENTITY.aksesJalan}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#d97706]" aria-hidden="true" />
                      <span>Wilayah Administrasi</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      {SCHOOL_IDENTITY.wilayah}, Jawa Barat 16162
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 pb-6 pt-2 flex flex-wrap items-center gap-3">
              <a
                href={mapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 bg-[#046c4e] hover:bg-[#057a55] text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-xl shadow-sm transition"
              >
                <Navigation className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>Petunjuk Arah (Google Maps)</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              </a>

              <a
                href={mapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold px-4 py-3 rounded-xl transition"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lihat di Google Maps</span>
              </a>

              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold px-4 py-3 rounded-xl transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#046c4e]" aria-hidden="true" />
                    <span className="text-[#046c4e]">Alamat Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin Alamat</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Kartu Informasi Jam Layanan & Kontak */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#046c4e]">
                  Pelayanan Tamu &amp; Orang Tua Siswa
                </span>
                <h4 className="text-lg font-extrabold text-slate-900 mt-1">
                  Jam Operasional &amp; Kontak TU
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Melayani konsultasi PPDB Online, legalisir dokumen, serta administrasi peserta didik.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Clock className="w-4 h-4 text-[#d97706]" aria-hidden="true" />
                  <span>Jam Pelayanan Tata Usaha &amp; PPDB</span>
                </div>
                <div className="space-y-1.5 text-slate-600 pt-1">
                  {SCHOOL_IDENTITY.jamLayanan.map((item) => (
                    <div
                      key={item.hari}
                      className="flex items-center justify-between gap-2 pb-1.5 last:pb-0 border-b last:border-b-0 border-slate-200/70"
                    >
                      <span>{item.hari}</span>
                      <strong className="font-mono-tabular text-slate-900">{item.waktu}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Phone className="w-4 h-4 text-[#046c4e]" aria-hidden="true" />
                  <span>Kontak Resmi Sekretariat</span>
                </div>
                <div className="space-y-2 text-slate-600 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span>Telepon Madrasah</span>
                    <a
                      href={telUrl}
                      aria-label={`Hubungi telepon madrasah ${SCHOOL_IDENTITY.telepon}`}
                      className="font-mono-tabular font-bold text-slate-900 hover:text-[#046c4e] hover:underline transition"
                    >
                      {SCHOOL_IDENTITY.telepon}
                    </a>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>WhatsApp Panitia PPDB</span>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Chat WhatsApp Panitia PPDB ${SCHOOL_IDENTITY.whatsappPpdb}`}
                      className="font-mono-tabular font-bold text-[#046c4e] hover:text-[#057a55] hover:underline inline-flex items-center gap-1 transition"
                    >
                      <span>{SCHOOL_IDENTITY.whatsappPpdb}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                    <span className="inline-flex items-center gap-1 shrink-0">
                      <Mail className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>Email</span>
                    </span>
                    <a
                      href={mailtoUrl}
                      aria-label={`Kirim email ke ${SCHOOL_IDENTITY.email}`}
                      className="font-bold text-slate-900 hover:text-[#046c4e] hover:underline truncate transition"
                    >
                      {SCHOOL_IDENTITY.email}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-[#046c4e] text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-xl shadow-xs transition"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Chat Langsung Panitia PPDB via WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              </a>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 leading-relaxed">
                <strong>Info Kunjungan:</strong> Silakan klik nomor WhatsApp PPDB atau telepon di atas sebelum berkunjung untuk memastikan petugas Tata Usaha siap melayani Anda.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
