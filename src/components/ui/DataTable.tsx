import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import { exportTableExcel, exportTablePDF } from '../../lib/export';
import { EmptyState, InputClass, PillButton } from './Primitives';

export interface DataColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  filterOptions?: string[];
  align?: 'left' | 'right' | 'center';
  defaultHidden?: boolean;
  render: (row: T) => React.ReactNode;
  exportValue: (row: T) => string | number;
  sortValue?: (row: T) => string | number;
  mobilePrimary?: boolean;
  mobileLabel?: string;
}

interface DataTableProps<T extends { id: string }> {
  title: string;
  fileName: string;
  data: T[];
  columns: DataColumn<T>[];
  searchPlaceholder?: string;
  searchText?: (row: T) => string;
  onRowClick?: (row: T) => void;
  pageSize?: number;
  toolbarExtra?: React.ReactNode;
  preparer?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<T extends { id: string }>({
  title,
  fileName,
  data,
  columns,
  searchPlaceholder = 'Search records...',
  searchText,
  onRowClick,
  pageSize = 12,
  toolbarExtra,
  preparer = 'CBR Shop User',
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search or filters, or add a new record.',
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [colFilters, setColFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [showColPicker, setShowColPicker] = useState(false);
  const [hiddenCols, setHiddenCols] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    columns.forEach((c) => {
      if (c.defaultHidden) init[c.key] = true;
    });
    return init;
  });

  const visibleCols = useMemo(
    () => columns.filter((c) => !hiddenCols[c.key]),
    [columns, hiddenCols],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((row) => {
      if (q) {
        const hay = searchText
          ? searchText(row).toLowerCase()
          : columns.map((c) => String(c.exportValue(row))).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      for (const [key, val] of Object.entries(colFilters)) {
        if (!val) continue;
        const col = columns.find((c) => c.key === key);
        if (col && String(col.exportValue(row)) !== val) return false;
      }
      return true;
    });
  }, [data, query, colFilters, columns, searchText]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return filtered;
    return [...filtered].sort((a, b) => {
      const av = col.sortValue ? col.sortValue(a) : col.exportValue(a);
      const bv = col.sortValue ? col.sortValue(b) : col.exportValue(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [filtered, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const handleExcel = () => {
    exportTableExcel(
      fileName,
      title,
      visibleCols.map((c) => ({ header: c.label, accessor: c.exportValue })),
      sorted,
    );
  };

  const handlePDF = () => {
    exportTablePDF(
      title,
      fileName,
      visibleCols.map((c) => ({ header: c.label, accessor: c.exportValue })),
      sorted,
      preparer,
    );
  };

  const filterableCols = columns.filter((c) => c.filterOptions && c.filterOptions.length > 0);

  return (
    <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700/80 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className={`${InputClass} pl-9`}
            />
          </div>
          {filterableCols.map((fc) => (
            <select
              key={fc.key}
              value={colFilters[fc.key] || ''}
              onChange={(e) => {
                setColFilters((prev) => ({ ...prev, [fc.key]: e.target.value }));
                setPage(1);
              }}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 min-h-[40px] focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={`Filter by ${fc.label}`}
            >
              <option value="">All {fc.label}</option>
              {fc.filterOptions?.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ))}
          {toolbarExtra}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 relative">
          <PillButton variant="secondary" size="sm" onClick={() => setShowColPicker((v) => !v)}>
            <Columns3 className="w-3.5 h-3.5" />
            Columns
          </PillButton>
          {showColPicker && (
            <div className="absolute right-0 top-10 z-30 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-2 space-y-1">
              {columns.map((col) => (
                <label key={col.key} className="flex items-center gap-2 px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!hiddenCols[col.key]}
                    onChange={() =>
                      setHiddenCols((prev) => ({ ...prev, [col.key]: !prev[col.key] }))
                    }
                    className="rounded border-slate-300"
                  />
                  <span>{col.label}</span>
                </label>
              ))}
            </div>
          )}
          <PillButton variant="green" size="sm" onClick={handleExcel}>
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel
          </PillButton>
          <PillButton variant="indigo" size="sm" onClick={handlePDF}>
            <Download className="w-3.5 h-3.5" />
            PDF
          </PillButton>
        </div>
      </div>

      {/* Body */}
      {pageRows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <>
          {/* Desktop flat high-contrast table */}
          <div className="hidden md:block overflow-x-auto max-h-[62vh]">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  {visibleCols.map((col) => (
                    <th
                      key={col.key}
                      className={`px-3.5 py-2.5 text-xs font-bold whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {col.sortable !== false ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className="inline-flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-300"
                        >
                          <span>{col.label}</span>
                          {sortKey === col.key ? (
                            sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {pageRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`bg-white dark:bg-slate-900 hover:bg-blue-50/60 dark:hover:bg-slate-800/70 transition-colors ${
                      onRowClick ? 'cursor-pointer' : ''
                    }`}
                  >
                    {visibleCols.map((col) => (
                      <td
                        key={col.key}
                        className={`px-3.5 py-2.5 text-slate-800 dark:text-slate-200 ${
                          col.align === 'right' ? 'text-right tabular-nums' : col.align === 'center' ? 'text-center' : 'text-left'
                        }`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile responsive card list */}
          <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
            {pageRows.map((row) => (
              <div
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`p-4 bg-white dark:bg-slate-900 ${onRowClick ? 'active:bg-blue-50 dark:active:bg-slate-800 cursor-pointer' : ''}`}
              >
                <div className="space-y-1.5">
                  {visibleCols.slice(0, 6).map((col, idx) => (
                    <div
                      key={col.key}
                      className={`flex items-start justify-between gap-3 ${idx === 0 ? 'pb-1.5 border-b border-slate-100 dark:border-slate-800' : ''}`}
                    >
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                        {col.mobileLabel || col.label}
                      </span>
                      <div className="text-right text-sm font-medium text-slate-900 dark:text-slate-100">
                        {col.render(row)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Footer pagination */}
          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
            <span className="tabular-nums">
              Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, sorted.length)} of {sorted.length} records
            </span>
            <div className="flex items-center gap-2">
              <PillButton
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </PillButton>
              <span className="tabular-nums font-semibold text-slate-800 dark:text-slate-200 px-1">
                {currentPage} / {totalPages}
              </span>
              <PillButton
                variant="secondary"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </PillButton>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
