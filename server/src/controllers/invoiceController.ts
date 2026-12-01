import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as invoiceService from '../services/invoiceService';
import * as reportService from '../services/reportService';
import { BadRequestError } from '../utils/errors';

export async function listInvoices(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await invoiceService.listInvoicesForUser(req.user!._id.toString(), req.user!.role, {
      search: req.query.search as string | undefined,
      paymentStatus: req.query.paymentStatus as string | undefined,
      transactionStatus: req.query.transactionStatus as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 15,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getInvoiceById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const invoice = await invoiceService.getInvoiceById(
      req.params.id,
      req.user!._id.toString(),
      req.user!.role
    );
    res.json({ success: true, data: invoice });
  } catch (err) {
    next(err);
  }
}

export async function getInvoiceByTransaction(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const invoice = await invoiceService.getInvoiceByTransactionId(
      req.params.transactionId,
      req.user!._id.toString(),
      req.user!.role
    );
    res.json({ success: true, data: invoice });
  } catch (err) {
    next(err);
  }
}

export async function downloadInvoicePdf(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const invoice = await invoiceService.getInvoiceById(
      req.params.id,
      req.user!._id.toString(),
      req.user!.role
    );
    const pdfBuffer = await invoiceService.generateInvoicePdfBuffer(invoice);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Invoice-${invoice.invoiceNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function getAdminReport(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const report = await reportService.generateTransactionReport({
      preset: (req.query.preset as reportService.ReportFilters['preset']) || 'all',
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
      crop: req.query.crop as string | undefined,
      paymentStatus: req.query.paymentStatus as string | undefined,
      orderStatus: req.query.orderStatus as string | undefined,
    });
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}

export async function exportAdminReport(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const format = ((req.query.format as string) || 'csv').toLowerCase();
    const report = await reportService.generateTransactionReport({
      preset: (req.query.preset as reportService.ReportFilters['preset']) || 'all',
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
      crop: req.query.crop as string | undefined,
      paymentStatus: req.query.paymentStatus as string | undefined,
      orderStatus: req.query.orderStatus as string | undefined,
    });

    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === 'csv') {
      const csv = reportService.exportReportCsv(report);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="AgriConnect-Report-${dateStamp}.csv"`);
      return res.send(csv);
    }

    if (format === 'xlsx' || format === 'excel') {
      const buf = await reportService.exportReportExcel(report);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="AgriConnect-Report-${dateStamp}.xlsx"`);
      return res.send(buf);
    }

    if (format === 'pdf') {
      const buf = await reportService.exportReportPdf(report);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="AgriConnect-Report-${dateStamp}.pdf"`);
      return res.send(buf);
    }

    throw new BadRequestError('Unsupported export format. Use pdf, xlsx, or csv.');
  } catch (err) {
    next(err);
  }
}
