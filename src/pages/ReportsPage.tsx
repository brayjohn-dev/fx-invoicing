import { Download } from 'lucide-react';
import type { CompanySettings, InvoiceDocument, PaymentRecord } from '../types';
import { formatCurrency } from '../utils/formatters';

interface ReportsPageProps {
  documents: InvoiceDocument[];
  payments: PaymentRecord[];
  company: CompanySettings | null;
}

export function ReportsPage({ documents, payments, company }: ReportsPageProps) {
  const currency = company?.default_currency || 'MYR';
  const invoices = documents.filter((d) => d.type === 'invoice');
  const quotations = documents.filter((d) => d.type === 'quotation');

  // Monthly collected revenue
  const monthlyMap = new Map<string, number>();
  for (const p of payments) {
    const month = (p.payment_date || '').slice(0, 7) || 'Unknown';
    monthlyMap.set(month, (monthlyMap.get(month) || 0) + Number(p.amount || 0));
  }
  const monthlyRows = Array.from(monthlyMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const maxMonthVal = Math.max(1, ...monthlyRows.map((r) => r[1]));

  // Status breakdown
  const statusCounts = ['paid', 'partial', 'unpaid', 'overdue', 'draft'].map((st) => {
    const list = invoices.filter((i) => i.status === st);
    return {
      status: st,
      count: list.length,
      total: list.reduce((s, i) => s + Number(i.total_amount || 0), 0),
    };
  });

  // Payment method breakdown
  const methodMap = new Map<string, number>();
  for (const p of payments) {
    methodMap.set(p.payment_method, (methodMap.get(p.payment_method) || 0) + Number(p.amount || 0));
  }

  const totalCollected = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const totalInvoiced = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);

  const exportCSV = () => {
    const headers = ['Type', 'Doc Number', 'Client', 'Issue Date', 'Status', 'Currency', 'Total', 'Paid'];
    const rows = documents.map((d) => [
      d.type,
      d.doc_number,
      `"${(d.client?.company || d.client?.name || '').replace(/"/g, '""')}"`,
      d.issue_date,
      d.status,
      d.currency,
      d.total_amount,
      d.paid_amount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fx-invoicing-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="toolbar">
        <div>
          <h2 style={{ fontSize: '20px' }}>Simple Reporting</h2>
          <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '13px' }}>
            Financial summary across quotations, invoices, and collections.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={exportCSV}>
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total Invoiced</span>
          <div className="kpi-value">{formatCurrency(totalInvoiced, currency)}</div>
          <div className="kpi-sub">{invoices.length} invoice(s)</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Collected</span>
          <div className="kpi-value" style={{ color: 'var(--accent-text)' }}>
            {formatCurrency(totalCollected, currency)}
          </div>
          <div className="kpi-sub">{payments.length} receipt(s)</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Collection Rate</span>
          <div className="kpi-value">
            {totalInvoiced > 0 ? `${Math.round((totalCollected / totalInvoiced) * 100)}%` : '0%'}
          </div>
          <div className="kpi-sub">Collected vs invoiced</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Quote Conversion</span>
          <div className="kpi-value">
            {quotations.length > 0
              ? `${Math.round((quotations.filter((q) => q.status === 'accepted').length / quotations.length) * 100)}%`
              : '0%'}
          </div>
          <div className="kpi-sub">{quotations.length} total quotation(s)</div>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '15px' }}>Monthly Revenue Collected</h3>
          </div>
          <div className="card-body">
            {monthlyRows.length === 0 ? (
              <div className="empty-state">No payment data recorded yet.</div>
            ) : (
              monthlyRows.map(([month, amount]) => (
                <div className="bar-row" key={month}>
                  <span className="bar-label">{month}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${Math.max(4, (amount / maxMonthVal) * 100)}%` }}
                    />
                  </div>
                  <span className="bar-val">{formatCurrency(amount, currency)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '15px' }}>Invoice Status Breakdown</h3>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th className="text-right">Count</th>
                  <th className="text-right">Total Amount</th>
                </tr>
              </thead>
              <tbody>
                {statusCounts.map((row) => (
                  <tr key={row.status}>
                    <td>
                      <span className={`badge badge-${row.status}`}>{row.status}</span>
                    </td>
                    <td className="text-right">{row.count}</td>
                    <td className="text-right" style={{ fontWeight: 600 }}>
                      {formatCurrency(row.total, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '20px' }}>
        <div className="card-header">
          <h3 style={{ fontSize: '15px' }}>Collections by Payment Method</h3>
        </div>
        <div className="card-body">
          {methodMap.size === 0 ? (
            <div className="empty-state">No payments recorded yet.</div>
          ) : (
            Array.from(methodMap.entries()).map(([method, amount]) => (
              <div className="bar-row" key={method}>
                <span className="bar-label" style={{ width: '130px', textTransform: 'capitalize' }}>
                  {method.replace('_', ' ')}
                </span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.max(4, (amount / Math.max(1, totalCollected)) * 100)}%` }}
                  />
                </div>
                <span className="bar-val">{formatCurrency(amount, currency)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
