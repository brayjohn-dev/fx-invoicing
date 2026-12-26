import { DollarSign, FileCheck2, FileText, Receipt, Plus } from 'lucide-react';
import type { CompanySettings, InvoiceDocument, PaymentRecord } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import type { NavTab } from '../components/Layout';

interface DashboardPageProps {
  documents: InvoiceDocument[];
  payments: PaymentRecord[];
  company: CompanySettings | null;
  onNavigate: (tab: NavTab) => void;
  onNewQuotation: () => void;
  onNewInvoice: () => void;
}

export function DashboardPage({
  documents,
  payments,
  company,
  onNavigate,
  onNewQuotation,
  onNewInvoice,
}: DashboardPageProps) {
  const currency = company?.default_currency || 'MYR';
  const invoices = documents.filter((d) => d.type === 'invoice');
  const quotations = documents.filter((d) => d.type === 'quotation');

  const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalInvoiced = invoices.reduce((sum, inv) => sum + Number(inv.total_amount || 0), 0);
  const totalPaidOnInvoices = invoices.reduce((sum, inv) => sum + Number(inv.paid_amount || 0), 0);
  const outstanding = Math.max(0, totalInvoiced - totalPaidOnInvoices);
  const paidCount = invoices.filter((i) => i.status === 'paid').length;
  const openQuotesCount = quotations.filter((q) => q.status === 'draft' || q.status === 'sent').length;

  return (
    <div>
      <div className="toolbar">
        <div>
          <h2 style={{ fontSize: '20px' }}>Overview</h2>
          <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '13px' }}>
            Real-time summary of quotations, invoices, and payment receipts.
          </p>
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-secondary" onClick={onNewQuotation}>
            <Plus size={16} /> New Quotation
          </button>
          <button type="button" className="btn btn-primary" onClick={onNewInvoice}>
            <Plus size={16} /> New Invoice
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Collected</span>
            <div className="kpi-icon" style={{ background: 'var(--success-bg)', color: 'var(--accent)' }}>
              <DollarSign size={18} />
            </div>
          </div>
          <div className="kpi-value">{formatCurrency(totalRevenue, currency)}</div>
          <div className="kpi-sub">{payments.length} payment receipt(s)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Outstanding Balance</span>
            <div className="kpi-icon" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
              <FileText size={18} />
            </div>
          </div>
          <div className="kpi-value">{formatCurrency(outstanding, currency)}</div>
          <div className="kpi-sub">{invoices.length - paidCount} unpaid/partial invoice(s)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Paid Invoices</span>
            <div className="kpi-icon" style={{ background: 'var(--info-bg)', color: 'var(--info)' }}>
              <Receipt size={18} />
            </div>
          </div>
          <div className="kpi-value">{paidCount} / {invoices.length}</div>
          <div className="kpi-sub">Completed invoices</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Open Quotations</span>
            <div className="kpi-icon" style={{ background: '#f1f5f9', color: 'var(--navy)' }}>
              <FileCheck2 size={18} />
            </div>
          </div>
          <div className="kpi-value">{openQuotesCount}</div>
          <div className="kpi-sub">{quotations.length} total quotation(s)</div>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '15px' }}>Recent Invoices</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('invoices')}>
              View all
            </button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client</th>
                  <th>Status</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoices.slice(0, 5).map((inv) => (
                  <tr key={inv.id}>
                    <td style={{ fontWeight: 600 }}>{inv.doc_number}</td>
                    <td>{inv.client?.company || inv.client?.name || '—'}</td>
                    <td>
                      <span className={`badge badge-${inv.status}`}>{inv.status}</span>
                    </td>
                    <td className="text-right" style={{ fontWeight: 600 }}>
                      {formatCurrency(inv.total_amount, inv.currency)}
                    </td>
                  </tr>
                ))}
                {invoices.length === 0 && (
                  <tr>
                    <td colSpan={4} className="empty-state">
                      No invoices yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '15px' }}>Recent Payment Receipts</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('payments')}>
              View all
            </button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Date</th>
                  <th>Method</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.slice(0, 5).map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.receipt_number}</td>
                    <td>{formatDate(p.payment_date)}</td>
                    <td style={{ textTransform: 'capitalize' }}>{p.payment_method.replace('_', ' ')}</td>
                    <td className="text-right" style={{ fontWeight: 600, color: 'var(--accent-text)' }}>
                      {formatCurrency(p.amount, p.invoice?.currency || currency)}
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={4} className="empty-state">
                      No payment receipts recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
