import React, { useState } from 'react';
import { JalurPPDB, PilarPancaCinta, RingkasanRombel, TrenBulanan } from '../../types/madrasah';

interface RombelChartProps {
  data: RingkasanRombel[];
  selectedRombel: string;
  onSelectRombel: (rombel: string) => void;
}

export const RombelDistributionChart: React.FC<RombelChartProps> = ({
  data,
  selectedRombel,
  onSelectRombel,
}) => {
  const [hoveredRombel, setHoveredRombel] = useState<string | null>(null);
  const maxVal = Math.max(3, ...data.map((d) => d.total));
  const activeItem =
    data.find((d) => d.rombel === (hoveredRombel ?? selectedRombel)) ?? data[0];

  if (data.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Tidak ada data rombel untuk filter yang dipilih.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#046c4e]" aria-hidden="true" />
            Laki-laki
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#d97706]" aria-hidden="true" />
            Perempuan
          </span>
        </div>
        {activeItem && (
          <div className="font-mono-tabular text-xs text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1 rounded-lg">
            <strong>{activeItem.rombel}</strong> · {activeItem.total} siswa ({activeItem.laki}L / {activeItem.perempuan}P) · Nilai {activeItem.rataNilai} · Hadir {activeItem.kehadiranPersen}%
          </div>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <div
          className="min-w-[540px] flex items-end gap-2 h-44 pt-4 pb-2 px-2 border-b border-slate-200"
          role="list"
          aria-label="Grafik distribusi siswa per rombel"
        >
          {data.map((item) => {
            const totalHeightPct = Math.max(6, (item.total / maxVal) * 100);
            const lakiPct = item.total > 0 ? (item.laki / item.total) * 100 : 0;
            const prPct = item.total > 0 ? (item.perempuan / item.total) * 100 : 0;
            const isSelected = selectedRombel === item.rombel;
            const isHovered = hoveredRombel === item.rombel;

            return (
              <button
                key={item.rombel}
                type="button"
                onClick={() => onSelectRombel(isSelected ? '' : item.rombel)}
                onMouseEnter={() => setHoveredRombel(item.rombel)}
                onMouseLeave={() => setHoveredRombel(null)}
                aria-label={`Filter rombel ${item.rombel}: ${item.total} siswa`}
                aria-pressed={isSelected}
                className={`group flex-1 min-w-[30px] h-full flex flex-col justify-end items-center gap-1.5 rounded-lg px-0.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#046c4e] ${
                  isSelected ? 'bg-emerald-50/80' : isHovered ? 'bg-slate-50' : ''
                }`}
              >
                <span className="font-mono-tabular text-[11px] font-semibold text-slate-700">
                  {item.total}
                </span>
                <div
                  className={`w-full max-w-[28px] rounded-t-md overflow-hidden flex flex-col justify-end transition-transform duration-150 ${
                    isSelected ? 'ring-2 ring-[#046c4e] ring-offset-1' : ''
                  }`}
                  style={{ height: `${totalHeightPct}%` }}
                >
                  {item.perempuan > 0 && (
                    <div
                      className="w-full bg-[#d97706] transition-opacity"
                      style={{ height: `${prPct}%` }}
                    />
                  )}
                  {item.laki > 0 && (
                    <div
                      className="w-full bg-[#046c4e] transition-opacity"
                      style={{ height: `${lakiPct}%` }}
                    />
                  )}
                </div>
                <span
                  className={`font-mono-tabular text-[10px] font-semibold whitespace-nowrap ${
                    isSelected ? 'text-[#046c4e]' : 'text-slate-500'
                  }`}
                >
                  {item.rombel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Klik batang rombel untuk memfilter seluruh dasbor berdasarkan kelas tersebut.
      </p>
    </div>
  );
};

interface TrendChartProps {
  data: TrenBulanan[];
}

export const AttendanceAcademicTrendChart: React.FC<TrendChartProps> = ({ data }) => {
  const [activeIndex, setActiveIndex] = useState<number>(data.length - 1);
  const width = 520;
  const height = 210;
  const padX = 38;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const minY = 75;
  const maxY = 100;

  const getX = (idx: number) =>
    data.length <= 1 ? padX + plotW / 2 : padX + (idx / (data.length - 1)) * plotW;
  const getY = (val: number) => {
    const clamped = Math.max(minY, Math.min(maxY, val));
    return padY + ((maxY - clamped) / (maxY - minY)) * plotH;
  };

  const kehadiranPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.kehadiran).toFixed(1)}`)
    .join(' ');

  const nilaiPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.rataNilai).toFixed(1)}`)
    .join(' ');

  const kehadiranArea = `${kehadiranPath} L ${getX(data.length - 1).toFixed(1)} ${(padY + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padY + plotH).toFixed(1)} Z`;

  const current = data[activeIndex] ?? data[0];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-0.5 bg-[#046c4e]" aria-hidden="true" />
            Kehadiran (%)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-0.5 bg-[#d97706]" aria-hidden="true" />
            Rata-Rata Nilai RDM
          </span>
        </div>
        {current && (
          <div className="font-mono-tabular text-xs text-slate-700 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
            <strong>{current.bulan} 2026</strong> · Hadir {current.kehadiran}% · Nilai {current.rataNilai} · {current.entriJurnal} jurnal
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-52 overflow-visible"
        role="img"
        aria-label="Grafik tren bulanan kehadiran dan rata-rata nilai RDM"
      >
        <defs>
          <linearGradient id="kehadiranFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#046c4e" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#046c4e" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[75, 80, 85, 90, 95, 100].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {tick}
              </text>
            </g>
          );
        })}

        <path d={kehadiranArea} fill="url(#kehadiranFill)" />
        <path d={kehadiranPath} fill="none" stroke="#046c4e" strokeWidth="2.5" strokeLinejoin="round" />
        <path d={nilaiPath} fill="none" stroke="#d97706" strokeWidth="2.5" strokeLinejoin="round" />

        {data.map((d, i) => {
          const cx = getX(i);
          const cyH = getY(d.kehadiran);
          const cyN = getY(d.rataNilai);
          const isSelected = activeIndex === i;

          return (
            <g key={d.bulan}>
              {isSelected && (
                <line
                  x1={cx}
                  y1={padY}
                  x2={cx}
                  y2={padY + plotH}
                  stroke="#94a3b8"
                  strokeDasharray="2 2"
                />
              )}
              <circle
                cx={cx}
                cy={cyH}
                r={isSelected ? 5 : 3.5}
                fill="#046c4e"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle
                cx={cx}
                cy={cyN}
                r={isSelected ? 5 : 3.5}
                fill="#d97706"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={height - 4}
                textAnchor="middle"
                className={`text-[11px] font-semibold ${
                  isSelected ? 'fill-[#046c4e]' : 'fill-slate-500'
                }`}
              >
                {d.bulan}
              </text>
              <rect
                x={cx - 24}
                y={padY}
                width={48}
                height={plotH + 20}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => setActiveIndex(i)}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

interface PancaCintaChartProps {
  data: Array<{
    pilar: PilarPancaCinta;
    labelPendek: string;
    jumlah: number;
    persen: number;
  }>;
  onSelectPilar?: (pilar: PilarPancaCinta) => void;
}

export const PancaCintaChart: React.FC<PancaCintaChartProps> = ({ data, onSelectPilar }) => {
  const maxCount = Math.max(1, ...data.map((d) => d.jumlah));

  return (
    <div className="space-y-3">
      {data.map((item) => {
        const widthPct = Math.max(4, (item.jumlah / maxCount) * 100);
        const isLow = item.jumlah === 0;
        return (
          <button
            key={item.pilar}
            type="button"
            onClick={() => onSelectPilar?.(item.pilar)}
            className="w-full text-left group rounded-lg p-2 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
              <span className="font-semibold text-slate-800 group-hover:text-[#046c4e] transition-colors truncate">
                {item.pilar}
              </span>
              <span className="font-mono-tabular text-slate-600 shrink-0">
                {item.jumlah} jurnal ({item.persen}%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isLow ? 'bg-amber-400' : 'bg-[#046c4e]'
                }`}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
};

interface DonutProps {
  data: Array<{
    jalur: JalurPPDB;
    jumlah: number;
    diterima: number;
    persen: number;
  }>;
  total: number;
  selectedJalur: 'Semua' | JalurPPDB;
  onSelectJalur: (jalur: 'Semua' | JalurPPDB) => void;
  layout?: 'horizontal' | 'vertical';
}

const JALUR_COLORS: Record<JalurPPDB, string> = {
  Reguler: '#046c4e',
  Tahfidz: '#0ea5e9',
  Prestasi: '#d97706',
  Afirmasi: '#6366f1',
};

export const DonutBreakdownChart: React.FC<DonutProps> = ({
  data,
  total,
  selectedJalur,
  onSelectJalur,
  layout = 'horizontal',
}) => {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <div
      className={
        layout === 'vertical'
          ? 'flex flex-col items-center gap-4'
          : 'flex flex-col sm:flex-row items-center gap-6'
      }
    >
      <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" role="img" aria-label="Proporsi pendaftar PPDB per jalur">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="18" />
          {total > 0 &&
            data.map((item) => {
              const segLen = (item.jumlah / total) * circumference;
              const offset = -cumulativePct * circumference;
              cumulativePct += item.jumlah / total;
              const isSelected = selectedJalur === item.jalur;
              return (
                <circle
                  key={item.jalur}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={JALUR_COLORS[item.jalur]}
                  strokeWidth={isSelected ? '21' : '18'}
                  strokeDasharray={`${segLen} ${circumference - segLen}`}
                  strokeDashoffset={offset}
                  className="cursor-pointer transition-all"
                  onClick={() => onSelectJalur(isSelected ? 'Semua' : item.jalur)}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-mono-tabular text-2xl font-extrabold text-slate-900">{total}</span>
          <span className="text-[11px] font-medium text-slate-500">Pendaftar</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {data.map((item) => {
          const isSelected = selectedJalur === item.jalur;
          return (
            <button
              key={item.jalur}
              type="button"
              onClick={() => onSelectJalur(isSelected ? 'Semua' : item.jalur)}
              aria-pressed={isSelected}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-emerald-50 border-[#046c4e] text-slate-900'
                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: JALUR_COLORS[item.jalur] }}
                  aria-hidden="true"
                />
                {item.jalur}
              </span>
              <span className="font-mono-tabular text-slate-600">
                <strong className="text-slate-900">{item.jumlah}</strong> · {item.diterima} diterima ({item.persen}%)
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
