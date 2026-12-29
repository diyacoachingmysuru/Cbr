import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatDateDDMMYYYY, getTodayIST } from './date';

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number;
}

export function exportTableExcel<T>(
  fileName: string,
  sheetName: string,
  columns: ExportColumn<T>[],
  rows: T[],
): void {
  const data = rows.map((row) => {
    const rec: Record<string, string | number> = {};
    columns.forEach((col) => {
      rec[col.header] = col.accessor(row);
    });
    return rec;
  });
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${fileName}_${getTodayIST()}.xlsx`);
}

export function exportMultiSheetExcel(
  fileName: string,
  sheets: { name: string; headers: string[]; rows: (string | number)[][] }[],
): void {
  const wb = XLSX.utils.book_new();
  sheets.forEach((sheet) => {
    const aoa = [sheet.headers, ...sheet.rows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  });
  XLSX.writeFile(wb, `${fileName}_${getTodayIST()}.xlsx`);
}

export function exportTablePDF<T>(
  title: string,
  fileName: string,
  columns: ExportColumn<T>[],
  rows: T[],
  preparer = 'CBR Shop Management',
): void {
  const pdf = new jsPDF({ orientation: columns.length > 7 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const dateStr = formatDateDDMMYYYY(getTodayIST());

  pdf.setFillColor(30, 64, 175);
  pdf.rect(0, 0, pdf.internal.pageSize.getWidth(), 18, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(12);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`CBR Shop, Central Workshop Mysuru — ${title}`, 12, 8);
  pdf.setFontSize(8.5);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`South Western Railway  |  Generated: ${dateStr} (IST)  |  Prepared by: ${preparer}`, 12, 13.5);

  autoTable(pdf, {
    startY: 22,
    head: [columns.map((c) => c.header)],
    body: rows.map((r) => columns.map((c) => String(c.accessor(r)))),
    styles: { fontSize: 7.5, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { fillColor: [30, 64, 175], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [241, 245, 249] },
    margin: { left: 10, right: 10, bottom: 14 },
    didDrawPage: () => {
      const pageCount = pdf.getNumberOfPages();
      const pageNum = pdf.getCurrentPageInfo().pageNumber;
      const w = pdf.internal.pageSize.getWidth();
      const h = pdf.internal.pageSize.getHeight();
      pdf.setFontSize(7.5);
      pdf.setTextColor(100, 116, 139);
      pdf.text(`CBR Shop Management · ${dateStr}`, 10, h - 6);
      pdf.text(`Page ${pageNum} of ${pageCount}`, w - 10, h - 6, { align: 'right' });
    },
  });

  pdf.save(`${fileName}_${getTodayIST()}.pdf`);
}

export interface ReportPdfSection {
  title: string;
  summaryText?: string;
  remarks?: string;
  headers: string[];
  rows: (string | number)[][];
}

export function exportMeetingReportPDF(
  title: string,
  subtitle: string,
  preparer: string,
  kpis: { label: string; value: string | number }[],
  sections: ReportPdfSection[],
): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  const dateStr = formatDateDDMMYYYY(getTodayIST());

  // Header band
  pdf.setFillColor(30, 58, 138);
  pdf.rect(0, 0, w, 24, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text(title, 12, 10);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.text('Carriage Body Repair Shop · Central Workshop, Ashokapuram, Mysuru (SWR)', 12, 15.5);
  pdf.text(`${subtitle}   |   Date: ${dateStr} (IST)   |   Prepared by: ${preparer}`, 12, 20.5);

  let y = 30;
  // Executive summary KPI strip
  if (kpis.length > 0) {
    const perRow = 4;
    const boxW = (w - 24 - (perRow - 1) * 3) / perRow;
    kpis.forEach((k, idx) => {
      const col = idx % perRow;
      const row = Math.floor(idx / perRow);
      const bx = 12 + col * (boxW + 3);
      const by = y + row * 16;
      pdf.setFillColor(239, 246, 255);
      pdf.setDrawColor(191, 219, 254);
      pdf.roundedRect(bx, by, boxW, 13.5, 2, 2, 'FD');
      pdf.setTextColor(30, 64, 175);
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'bold');
      pdf.text(String(k.value), bx + 3, by + 6);
      pdf.setTextColor(71, 85, 105);
      pdf.setFontSize(6.5);
      pdf.setFont('helvetica', 'normal');
      pdf.text(k.label, bx + 3, by + 10.5);
    });
    y += Math.ceil(kpis.length / perRow) * 16 + 4;
  }

  sections.forEach((sec) => {
    if (y > h - 38) {
      pdf.addPage();
      y = 16;
    }
    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(10.5);
    pdf.setFont('helvetica', 'bold');
    pdf.text(sec.title, 12, y);
    y += 4;
    if (sec.summaryText) {
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(71, 85, 105);
      pdf.text(sec.summaryText, 12, y);
      y += 4;
    }

    if (sec.rows.length > 0) {
      autoTable(pdf, {
        startY: y,
        head: [sec.headers],
        body: sec.rows.map((r) => r.map(String)),
        styles: { fontSize: 7.2, cellPadding: 1.8, overflow: 'linebreak' },
        headStyles: { fillColor: [30, 64, 175], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: 12, right: 12, bottom: 16 },
      });
      const lastTable = (pdf as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      y = (lastTable?.finalY ?? y) + 5;
    } else {
      pdf.setFontSize(7.8);
      pdf.setTextColor(100, 116, 139);
      pdf.text('No records matching the selected filter.', 12, y + 2);
      y += 7;
    }

    if (sec.remarks && sec.remarks.trim()) {
      const lines = pdf.splitTextToSize(`Remarks: ${sec.remarks.trim()}`, w - 28);
      const boxH = lines.length * 4 + 4;
      if (y + boxH > h - 16) {
        pdf.addPage();
        y = 16;
      }
      pdf.setFillColor(254, 249, 195);
      pdf.setDrawColor(253, 224, 71);
      pdf.roundedRect(12, y, w - 24, boxH, 1.5, 1.5, 'FD');
      pdf.setTextColor(113, 63, 18);
      pdf.setFontSize(7.5);
      pdf.setFont('helvetica', 'normal');
      pdf.text(lines, 14, y + 4.5);
      y += boxH + 6;
    } else {
      y += 3;
    }
  });

  // Page numbers on all pages
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setFontSize(7.5);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`CBR Shop Management · ${dateStr} · Prepared by ${preparer}`, 12, h - 6);
    pdf.text(`Page ${i} of ${totalPages}`, w - 12, h - 6, { align: 'right' });
  }

  pdf.save(`CBR_Meeting_Report_${getTodayIST()}.pdf`);
}
