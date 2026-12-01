import { useState } from 'react';
import { X, Download, Printer, Sprout, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { api } from '../../config/api';
import toast from 'react-hot-toast';

export interface InvoiceRecord {
  _id: string;
  invoiceNumber: string;
  transactionId: string;
  orderId: string;
  transactionNumber: string;
  invoiceDate: string;
  farmerDetails: {
    name: string;
    phone?: string;
    location?: string;
    state?: string;
    district?: string;
  };
  buyerDetails: {
    name: string;
    phone?: string;
    companyName?: string;
    businessType?: string;
    address?: string;
    gstNumber?: string;
  };
  itemDetails: {
    cropName: string;
    category: string;
    qualityGrade: string;
    quantity: number;
    unit: string;
    pricePerUnit: number;
  };
  subtotal: number;
  platformFee: number;
  farmerNetAmount: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  transactionStatus: string;
}

export async function downloadInvoicePdfById(invoiceId: string, invoiceNumber: string) {
  const res = await api.get(`/invoices/${invoiceId}/pdf`, { responseType: 'blob' });
  const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `Invoice-${invoiceNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export function InvoiceModal({ invoice, onClose }: { invoice: InvoiceRecord; onClose: () => void }) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadInvoicePdfById(invoice._id, invoice.invoiceNumber);
      toast.success(`Downloaded Invoice-${invoice.invoiceNumber}.pdf`);
    } catch {
      toast.error('Failed to download invoice PDF');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const payBadge =
    invoice.paymentStatus === 'paid'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : invoice.paymentStatus === 'refunded'
      ? 'bg-purple-100 text-purple-800 border-purple-300'
      : invoice.paymentStatus === 'failed'
      ? 'bg-red-100 text-red-800 border-red-300'
      : 'bg-amber-100 text-amber-800 border-amber-300';

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-gray-200 my-6">
        {/* Action Bar (hidden when printing) */}
        <div className="bg-gray-50 border-b border-gray-200 px-5 py-3 flex items-center justify-between print:hidden">
          <span className="font-bold text-gray-800 text-sm">Invoice Preview — {invoice.invoiceNumber}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-100 flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print Invoice
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="px-3 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#2D6A4F] disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> {downloading ? 'Generating PDF...' : 'Download PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/15 rounded-xl">
                <Sprout className="w-6 h-6 text-emerald-200" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold tracking-tight">AgriConnect AI</h2>
                <p className="text-xs text-emerald-100">Intelligent Farmer-to-Market Direct Trading Platform</p>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-xs uppercase tracking-wider text-emerald-200 font-semibold">Trade Invoice</p>
              <p className="text-base font-extrabold">{invoice.invoiceNumber}</p>
              <p className="text-xs text-emerald-100">
                Date: {new Date(invoice.invoiceDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
              </p>
            </div>
          </div>

          {/* Transaction & Payment Status Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs">
            <div className="space-y-1">
              <p className="text-gray-500">
                Order ID: <strong className="text-gray-900">{invoice.orderId}</strong>
              </p>
              <p className="text-gray-500">
                Transaction ID: <strong className="text-gray-900">{invoice.transactionNumber}</strong>
              </p>
              <p className="text-gray-500">
                Order Status:{' '}
                <strong className="text-gray-900 uppercase">{invoice.transactionStatus.replace(/_/g, ' ')}</strong>
              </p>
            </div>
            <div className={`px-3 py-1.5 rounded-full border font-bold uppercase flex items-center gap-1.5 ${payBadge}`}>
              {invoice.paymentStatus === 'paid' ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : invoice.paymentStatus === 'failed' ? (
                <AlertCircle className="w-3.5 h-3.5" />
              ) : (
                <Clock className="w-3.5 h-3.5" />
              )}
              Payment: {invoice.paymentStatus}
            </div>
          </div>

          {/* Seller & Buyer Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="border border-gray-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold uppercase text-emerald-700">Seller (Farmer)</p>
              <p className="font-bold text-gray-900">{invoice.farmerDetails.name}</p>
              {invoice.farmerDetails.phone && <p className="text-xs text-gray-600">Phone: {invoice.farmerDetails.phone}</p>}
              <p className="text-xs text-gray-600">
                Location:{' '}
                {[invoice.farmerDetails.location, invoice.farmerDetails.district, invoice.farmerDetails.state]
                  .filter(Boolean)
                  .join(', ') || 'India'}
              </p>
            </div>
            <div className="border border-gray-200 rounded-xl p-4 space-y-1">
              <p className="text-xs font-bold uppercase text-blue-700">Buyer</p>
              <p className="font-bold text-gray-900">
                {invoice.buyerDetails.companyName || invoice.buyerDetails.name}
              </p>
              <p className="text-xs text-gray-600">
                Contact: {invoice.buyerDetails.name}
                {invoice.buyerDetails.phone ? ` (${invoice.buyerDetails.phone})` : ''}
              </p>
              {invoice.buyerDetails.address && <p className="text-xs text-gray-600">Address: {invoice.buyerDetails.address}</p>}
              {invoice.buyerDetails.gstNumber && <p className="text-xs text-gray-600">GSTIN: {invoice.buyerDetails.gstNumber}</p>}
            </div>
          </div>

          {/* Product Details Table */}
          <div className="overflow-x-auto border border-gray-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="bg-emerald-50 text-emerald-900 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Crop / Product</th>
                  <th className="px-4 py-3">Grade</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Price / Unit</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="px-4 py-3 font-semibold text-gray-900">{invoice.itemDetails.cropName}</td>
                  <td className="px-4 py-3 text-gray-700">Grade {invoice.itemDetails.qualityGrade}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {invoice.itemDetails.quantity} {invoice.itemDetails.unit}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    ₹{invoice.itemDetails.pricePerUnit.toLocaleString('en-IN')}/{invoice.itemDetails.unit}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-gray-900">
                    ₹{invoice.subtotal.toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Amount Calculation */}
          <div className="flex justify-end">
            <div className="w-full sm:w-80 space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>₹{invoice.subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Applicable Taxes</span>
                <span>₹{invoice.taxAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Discount</span>
                <span>- ₹{invoice.discountAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Platform Fee (1.5% in settlement)</span>
                <span>₹{invoice.platformFee.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between items-center bg-[#1B4332] text-white px-4 py-3 rounded-xl font-bold text-base">
                <span>Final Total</span>
                <span>₹{invoice.totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 pt-4 text-center text-xs text-gray-500">
            This is an automatically generated AgriConnect AI trade invoice linked to Transaction {invoice.transactionNumber}.
          </div>
        </div>
      </div>
    </div>
  );
}
