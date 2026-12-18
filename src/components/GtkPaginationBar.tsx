import React from 'react';
import { ChevronLeft, ChevronRight, Layers, ListFilter } from 'lucide-react';

interface GtkPaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  showAll: boolean;
  pageSize?: number;
  entityLabel?: string;
  onPageChange: (page: number) => void;
  onToggleShowAll: (showAll: boolean) => void;
  className?: string;
}

export const GtkPaginationBar: React.FC<GtkPaginationBarProps> = ({
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  showAll,
  pageSize = 10,
  entityLabel = 'Guru & TU',
  onPageChange,
  onToggleShowAll,
  className = '',
}) => {
  if (totalItems === 0) return null;

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 text-xs ${className}`}
    >
      <div className="text-slate-600 font-medium">
        {showAll ? (
          <span>
            Menampilkan <strong className="text-slate-900 font-mono-tabular">semua {totalItems}</strong>{' '}
            data {entityLabel}
          </span>
        ) : (
          <span>
            Menampilkan{' '}
            <strong className="text-slate-900 font-mono-tabular">
              {startIndex + 1}–{endIndex}
            </strong>{' '}
            dari <strong className="text-slate-900 font-mono-tabular">{totalItems}</strong> data{' '}
            {entityLabel}
            {totalPages > 1 && (
              <span className="text-slate-500">
                {' '}
                · Halaman <strong className="text-slate-800 font-mono-tabular">{currentPage}</strong>/{totalPages}
              </span>
            )}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
          role="group"
          aria-label={`Mode tampilan ${entityLabel}`}
        >
          <button
            type="button"
            onClick={() => onToggleShowAll(false)}
            aria-pressed={!showAll}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
              !showAll
                ? 'bg-[#046c4e] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListFilter className="w-3 h-3" aria-hidden="true" />
            <span>{pageSize} / Halaman</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleShowAll(true)}
            aria-pressed={showAll}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
              showAll
                ? 'bg-[#046c4e] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3 h-3" aria-hidden="true" />
            <span>Tampilkan Semua ({totalItems})</span>
          </button>
        </div>

        {!showAll && totalPages > 1 && (
          <nav aria-label={`Navigasi halaman ${entityLabel}`} className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              aria-label="Halaman sebelumnya"
              className="inline-flex items-center gap-0.5 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sebelumnya</span>
            </button>

            {pageNumbers.map((pageNum) => {
              const isActive = pageNum === currentPage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => onPageChange(pageNum)}
                  aria-label={`Halaman ${pageNum}`}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-w-[28px] px-2 py-1 text-[11px] font-bold font-mono-tabular rounded-md border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#046c4e] text-white border-[#046c4e]'
                      : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              aria-label="Halaman berikutnya"
              className="inline-flex items-center gap-0.5 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
};
