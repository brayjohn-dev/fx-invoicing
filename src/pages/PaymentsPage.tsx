import { useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import type { CompanySettings, InvoiceDocument, PaymentRecord } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { downloadReceiptPDF } from '../utils/pdfGenerator';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface PaymentsPageProps {
  payments: PaymentRecord[];
  invoices: InvoiceDocument[];
  company: CompanySettings | null;
  onRecordPayment: (invoice: InvoiceDocument) => void;
  onRefresh: () => void;
}

export function PaymentsPage({
  payments,
  invoices,
  company,
  onRecordPayment,
  onRefresh,
}: PaymentsPageProps) {
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedInvId, setSelectedInvId] = useState('');

  const unpaidInvoices = invoices.filter(
    (inv) => Number(inv.total_amount) - Number(inv.paid_amount) > 0
  );

  const filtered = payments.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.receipt_number.toLowerCase().includes(q) ||
      (p.invoice?.doc_number || '').toLowerCase().includes(q) ||
      (p.reference_no || '').toLowerCase().includes(q) ||
      (p.invoice?.client?.name || '').toLowerCase().includes(q) ||
      (p.invoice?.client?.company || '').toLowerCase().includes(q)
    );
  });

  const handleQuickRecord = () => {
    const target = unpaidInvoices.find((i) => i.id === selectedInvId) || unpaidInvoices[0];
    if (target) onRecordPayment(target);
  };

  const handleDelete = async (p: PaymentRecord) => {
    if (!confirm(`Delete receipt ${p.receipt_number}?`)) return;
    await supabase.from('payments').delete().eq('id', p.id);
    onRefresh();
  };

  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search receipts, invoice #, ref..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="toolbar-group">
          {unpaidInvoices.length > 0 && (
            <>
              <select
                className="select"
                style={{ width: 'auto' }}
                value={selectedInvId || unpaidInvoices[0]?.id}
                onChange={(e) => setSelectedInvId(e.target.value)}
              >
                {unpaidInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.doc_number} — {inv.client?.company || inv.client?.name}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-primary" onClick={handleQuickRecord}>
                <Plus size={16} /> Record Payment
              </button>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Invoice #</th>
                <th>Client</th>
                <th>Date</th>
                <th>Method</th>
                <th>Reference</th>
                <th className="text-right">Amount</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 700 }}>{p.receipt_number}</td>
                  <td style={{ fontWeight: 600 }}>{p.invoice?.doc_number || '—'}</td>
                  <td>{p.invoice?.client?.company || p.invoice?.client?.name || '—'}</td>
                  <td>{formatDate(p.payment_date)}</td>
                  <td style={{ textTransform: 'capitalize' }}>{p.payment_method.replace('_', ' ')}</td>
                  <td>{p.reference_no || '—'}</td>
                  <td className="text-right" style={{ fontWeight: 700, color: 'var(--accent-text)' }}>
                    {formatCurrency(p.amount, p.invoice?.currency || company?.default_currency || 'MYR')}
                  </td>
                  <td className="text-right">
                    <div style={{ display: 'inline-flex', gap: '4px' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Download Receipt PDF"
                        onClick={() => downloadReceiptPDF(p, p.invoice, company)}
                      >
                        <Download size={15} />
                      </button>
                      {profile?.role === 'admin' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Delete Receipt"
                          onClick={() => handleDelete(p)}
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="empty-state">
                    <h3>No payment receipts yet</h3>
                    <p style={{ margin: 0 }}>Record a payment from an unpaid invoice to generate a receipt.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
