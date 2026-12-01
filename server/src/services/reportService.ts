import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { Transaction } from '../models/Transaction';
import { Invoice } from '../models/Invoice';

export interface ReportFilters {
  preset?: 'today' | 'last7days' | 'this_month' | 'last_month' | 'custom' | 'all';
  dateFrom?: string;
  dateTo?: string;
  crop?: string;
  paymentStatus?: string;
  orderStatus?: string;
}

export interface TransactionReportRow {
  transactionId: string;
  orderId: string;
  transactionNumber: string;
  invoiceNumber: string;
  date: string;
  crop: string;
  category: string;
  quantity: number;
  unit: string;
  agreedPrice: number;
  totalAmount: number;
  platformFee: number;
  farmerAmount: number;
  paymentStatus: string;
  orderStatus: string;
  farmerName: string;
  buyerName: string;
}

export interface TransactionReportData {
  generatedAt: string;
  dateRangeLabel: string;
  filters: ReportFilters;
  summary: {
    totalCount: number;
    totalValue: number;
    paidValue: number;
    completedCount: number;
    pendingCount: number;
    cancelledCount: number;
    paidCount: number;
    unpaidCount: number;
  };
  dateSeries: Array<{ date: string; count: number; value: number }>;
  cropDistribution: Array<{ crop: string; count: number; value: number; quantity: number }>;
  paymentDistribution: Array<{ status: string; count: number; value: number }>;
  rows: TransactionReportRow[];
}

function resolveDateRange(filters: ReportFilters): { start?: Date; end?: Date; label: string } {
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  if (filters.preset === 'today') {
    return { start: startOfDay(now), end: endOfDay(now), label: 'Today' };
  }
  if (filters.preset === 'last7days') {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { start: startOfDay(start), end: endOfDay(now), label: 'Last 7 Days' };
  }
  if (filters.preset === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start: startOfDay(start), end: endOfDay(now), label: 'This Month' };
  }
  if (filters.preset === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return { start: startOfDay(start), end: endOfDay(end), label: 'Last Month' };
  }
  if (filters.dateFrom || filters.dateTo) {
    const start = filters.dateFrom ? startOfDay(new Date(filters.dateFrom)) : undefined;
    const end = filters.dateTo ? endOfDay(new Date(filters.dateTo)) : undefined;
    const label = `${filters.dateFrom || 'Start'} to ${filters.dateTo || 'Present'}`;
    return { start, end, label };
  }
  return { label: 'All Time' };
}

export async function generateTransactionReport(filters: ReportFilters = {}): Promise<TransactionReportData> {
  const { start, end, label } = resolveDateRange(filters);
  const query: Record<string, unknown> = {};

  if (start || end) {
    const df: Record<string, Date> = {};
    if (start && !Number.isNaN(start.getTime())) df.$gte = start;
    if (end && !Number.isNaN(end.getTime())) df.$lte = end;
    if (Object.keys(df).length > 0) query.createdAt = df;
  }

  if (filters.paymentStatus && filters.paymentStatus !== 'all') {
    query.paymentStatus = filters.paymentStatus;
  }
  if (filters.orderStatus && filters.orderStatus !== 'all') {
    query.orderStatus = filters.orderStatus;
  }

  const txns = await Transaction.find(query)
    .sort({ createdAt: -1 })
    .populate('productId', 'title category quantityUnit')
    .populate('farmerId', 'name')
    .populate('buyerId', 'name')
    .lean();

  const txnIds = txns.map((t) => t._id);
  const invoices = await Invoice.find({ transactionId: { $in: txnIds } })
    .select('transactionId invoiceNumber')
    .lean();
  const invoiceMap = new Map(invoices.map((inv) => [inv.transactionId.toString(), inv.invoiceNumber]));

  let rows: TransactionReportRow[] = txns.map((t) => {
    const prod = t.productId as unknown as { title?: string; category?: string; quantityUnit?: string } | null;
    const farmer = t.farmerId as unknown as { name?: string } | null;
    const buyer = t.buyerId as unknown as { name?: string } | null;
    return {
      transactionId: t._id.toString(),
      orderId: t.orderId,
      transactionNumber: t.transactionNumber,
      invoiceNumber: invoiceMap.get(t._id.toString()) || 'PENDING',
      date: new Date(t.createdAt).toISOString(),
      crop: prod?.title || prod?.category || 'Produce',
      category: prod?.category || 'Other',
      quantity: t.quantity,
      unit: prod?.quantityUnit || 'kg',
      agreedPrice: t.agreedPrice,
      totalAmount: t.totalAmount,
      platformFee: t.platformFee,
      farmerAmount: t.farmerAmount,
      paymentStatus: t.paymentStatus || 'pending',
      orderStatus: t.orderStatus || t.status || 'pending',
      farmerName: farmer?.name || 'Farmer',
      buyerName: buyer?.name || 'Buyer',
    };
  });

  if (filters.crop && filters.crop !== 'all') {
    const cropLower = filters.crop.trim().toLowerCase();
    rows = rows.filter(
      (r) => r.category.toLowerCase() === cropLower || r.crop.toLowerCase().includes(cropLower)
    );
  }

  // Summary calculations from real filtered DB records
  const totalCount = rows.length;
  const totalValue = rows.reduce((s, r) => s + r.totalAmount, 0);
  const paidRows = rows.filter((r) => r.paymentStatus === 'paid');
  const paidValue = paidRows.reduce((s, r) => s + r.totalAmount, 0);
  const completedCount = rows.filter((r) => r.orderStatus === 'completed').length;
  const cancelledCount = rows.filter((r) => ['cancelled', 'refunded'].includes(r.orderStatus)).length;
  const pendingCount = rows.filter((r) => !['completed', 'cancelled', 'refunded'].includes(r.orderStatus)).length;
  const paidCount = paidRows.length;
  const unpaidCount = rows.filter((r) => ['pending', 'failed'].includes(r.paymentStatus)).length;

  // Date-wise aggregation
  const byDate = new Map<string, { date: string; count: number; value: number }>();
  for (const r of rows) {
    const day = r.date.slice(0, 10);
    const prev = byDate.get(day) || { date: day, count: 0, value: 0 };
    prev.count += 1;
    prev.value += r.totalAmount;
    byDate.set(day, prev);
  }
  const dateSeries = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));

  // Crop-wise aggregation
  const byCrop = new Map<string, { crop: string; count: number; value: number; quantity: number }>();
  for (const r of rows) {
    const key = r.category || 'Other';
    const prev = byCrop.get(key) || { crop: key, count: 0, value: 0, quantity: 0 };
    prev.count += 1;
    prev.value += r.totalAmount;
    prev.quantity += r.quantity;
    byCrop.set(key, prev);
  }
  const cropDistribution = Array.from(byCrop.values()).sort((a, b) => b.value - a.value);

  // Payment status aggregation
  const byPay = new Map<string, { status: string; count: number; value: number }>();
  for (const r of rows) {
    const prev = byPay.get(r.paymentStatus) || { status: r.paymentStatus, count: 0, value: 0 };
    prev.count += 1;
    prev.value += r.totalAmount;
    byPay.set(r.paymentStatus, prev);
  }
  const paymentDistribution = Array.from(byPay.values());

  return {
    generatedAt: new Date().toISOString(),
    dateRangeLabel: label,
    filters,
    summary: {
      totalCount,
      totalValue,
      paidValue,
      completedCount,
      pendingCount,
      cancelledCount,
      paidCount,
      unpaidCount,
    },
    dateSeries,
    cropDistribution,
    paymentDistribution,
    rows,
  };
}

function escapeCsv(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportReportCsv(report: TransactionReportData): string {
  const headers = [
    'Order ID',
    'Transaction Number',
    'Invoice Number',
    'Date',
    'Crop',
    'Category',
    'Quantity',
    'Unit',
    'Agreed Price (INR)',
    'Total Amount (INR)',
    'Payment Status',
    'Order Status',
    'Farmer',
    'Buyer',
  ];

  const lines = [headers.map(escapeCsv).join(',')];
  for (const r of report.rows) {
    lines.push(
      [
        r.orderId,
        r.transactionNumber,
        r.invoiceNumber,
        new Date(r.date).toLocaleDateString('en-IN'),
        r.crop,
        r.category,
        r.quantity,
        r.unit,
        r.agreedPrice,
        r.totalAmount,
        r.paymentStatus,
        r.orderStatus,
        r.farmerName,
        r.buyerName,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }
  return lines.join('\r\n');
}

export async function exportReportExcel(report: TransactionReportData): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AgriConnect AI';
  workbook.created = new Date();

  const summarySheet = workbook.addWorksheet('Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 28 },
    { header: 'Value', key: 'value', width: 24 },
  ];
  summarySheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  summarySheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B4332' } };

  summarySheet.addRows([
    { metric: 'Report Period', value: report.dateRangeLabel },
    { metric: 'Generated At', value: new Date(report.generatedAt).toLocaleString('en-IN') },
    { metric: 'Total Transactions', value: report.summary.totalCount },
    { metric: 'Total Transaction Value (INR)', value: report.summary.totalValue },
    { metric: 'Paid Volume (INR)', value: report.summary.paidValue },
    { metric: 'Completed Orders', value: report.summary.completedCount },
    { metric: 'Pending / Active Orders', value: report.summary.pendingCount },
    { metric: 'Cancelled / Refunded Orders', value: report.summary.cancelledCount },
    { metric: 'Paid Count', value: report.summary.paidCount },
    { metric: 'Unpaid Count', value: report.summary.unpaidCount },
  ]);

  const txSheet = workbook.addWorksheet('Transactions');
  txSheet.columns = [
    { header: 'Order ID', key: 'orderId', width: 22 },
    { header: 'Transaction ID', key: 'transactionNumber', width: 22 },
    { header: 'Invoice Number', key: 'invoiceNumber', width: 22 },
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Crop', key: 'crop', width: 24 },
    { header: 'Qty', key: 'qty', width: 12 },
    { header: 'Price/Unit', key: 'agreedPrice', width: 14 },
    { header: 'Total Amount', key: 'totalAmount', width: 16 },
    { header: 'Payment Status', key: 'paymentStatus', width: 15 },
    { header: 'Order Status', key: 'orderStatus', width: 18 },
    { header: 'Farmer', key: 'farmerName', width: 20 },
    { header: 'Buyer', key: 'buyerName', width: 20 },
  ];
  txSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  txSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B4332' } };

  for (const r of report.rows) {
    txSheet.addRow({
      orderId: r.orderId,
      transactionNumber: r.transactionNumber,
      invoiceNumber: r.invoiceNumber,
      date: new Date(r.date).toLocaleDateString('en-IN'),
      crop: r.crop,
      qty: `${r.quantity} ${r.unit}`,
      agreedPrice: r.agreedPrice,
      totalAmount: r.totalAmount,
      paymentStatus: r.paymentStatus,
      orderStatus: r.orderStatus,
      farmerName: r.farmerName,
      buyerName: r.buyerName,
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function exportReportPdf(report: TransactionReportData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Brand Header
    doc.rect(0, 0, doc.page.width, 78).fill('#1B4332');
    doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold').text('AgriConnect AI — Transaction Report', 40, 20);
    doc
      .fontSize(9.5)
      .font('Helvetica')
      .fillColor('#D8F3DC')
      .text(`Date Range: ${report.dateRangeLabel}   |   Generated: ${new Date(report.generatedAt).toLocaleString('en-IN')}`, 40, 46);

    // Summary Cards Grid
    doc.fillColor('#111827').fontSize(11).font('Helvetica-Bold').text('Executive Summary', 40, 94);
    const stats = [
      ['Total Transactions', String(report.summary.totalCount)],
      ['Total Value', `INR ${report.summary.totalValue.toLocaleString('en-IN')}`],
      ['Paid / Unpaid', `${report.summary.paidCount} / ${report.summary.unpaidCount}`],
      ['Completed / Cancelled', `${report.summary.completedCount} / ${report.summary.cancelledCount}`],
    ];
    let sx = 40;
    for (const [label, val] of stats) {
      doc.roundedRect(sx, 112, 122, 46, 5).fillAndStroke('#F3F4F6', '#D1D5DB');
      doc.fillColor('#6B7280').fontSize(8).font('Helvetica').text(label, sx + 8, 120, { width: 106 });
      doc.fillColor('#111827').fontSize(10.5).font('Helvetica-Bold').text(val, sx + 8, 134, { width: 106 });
      sx += 130;
    }

    // Table Header
    let y = 176;
    const drawTableHeader = () => {
      doc.rect(40, y, 515, 22).fill('#ECFDF5');
      doc.fillColor('#1B4332').fontSize(8).font('Helvetica-Bold');
      doc.text('Order / Invoice', 46, y + 7);
      doc.text('Date', 160, y + 7);
      doc.text('Crop', 220, y + 7);
      doc.text('Amount', 330, y + 7);
      doc.text('Payment', 405, y + 7);
      doc.text('Status', 470, y + 7);
      y += 26;
    };

    drawTableHeader();

    for (const r of report.rows) {
      if (y > 760) {
        doc.addPage();
        y = 45;
        drawTableHeader();
      }
      doc.fillColor('#111827').fontSize(7.8).font('Helvetica');
      doc.text(`${r.orderId}\n${r.invoiceNumber}`, 46, y, { width: 110 });
      doc.text(new Date(r.date).toLocaleDateString('en-IN'), 160, y + 4);
      doc.text(`${r.crop} (${r.quantity}${r.unit})`, 220, y, { width: 105 });
      doc.font('Helvetica-Bold').text(`INR ${r.totalAmount.toLocaleString('en-IN')}`, 330, y + 4);
      doc.font('Helvetica').text((r.paymentStatus || 'pending').toUpperCase(), 405, y + 4);
      doc.text((r.orderStatus || 'pending').replace(/_/g, ' '), 470, y + 4, { width: 80 });
      doc.moveTo(40, y + 24).lineTo(555, y + 24).stroke('#E5E7EB');
      y += 28;
    }

    // Page numbering
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc
        .fillColor('#6B7280')
        .fontSize(8)
        .font('Helvetica')
        .text(`AgriConnect AI • Page ${i + 1} of ${range.count}`, 40, 800, { align: 'center', width: 515 });
    }

    doc.end();
  });
}
