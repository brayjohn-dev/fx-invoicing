import { useState } from 'react';
import { ArrowRightLeft, CreditCard, Download, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import type { CompanySettings, DocumentType, InvoiceDocument } from '../types';
import { formatCurrency, formatDate, generateNextNumber } from '../utils/formatters';
import { downloadDocumentPDF } from '../utils/pdfGenerator';
import { supabase } from '../lib/supabase';

interface DocumentsPageProps {
  type: DocumentType;
  documents: InvoiceDocument[];
  allDocuments: InvoiceDocument[];
  company: CompanySettings | null;
  onNew: () => void;
  onEdit: (doc: InvoiceDocument) => void;
  onRecordPayment: (invoice: InvoiceDocument) => void;
  onRefresh: () => void;
}

export function DocumentsPage({
  type,
  documents,
  allDocuments,
  company,
  onNew,
  onEdit,
  onRecordPayment,
  onRefresh,
}: DocumentsPageProps) {
  const isQuote = type === 'quotation';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = documents.filter((d) => {
    const q = search.toLowerCase();
    const matchText =
      d.doc_number.toLowerCase().includes(q) ||
      (d.client?.name || '').toLowerCase().includes(q) ||
      (d.client?.company || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || d.status === statusFilter;
    return matchText && matchStatus;
  });

  const handleDelete = async (doc: InvoiceDocument) => {
    if (!confirm(`Delete ${doc.doc_number}?`)) return;
    setBusyId(doc.id);
    await supabase.from('documents').delete().eq('id', doc.id);
    setBusyId(null);
    onRefresh();
  };

  const handleConvertToInvoice = async (quote: InvoiceDocument) => {
    setBusyId(quote.id);
    try {
      const existingInvNumbers = allDocuments
        .filter((d) => d.type === 'invoice')
        .map((d) => d.doc_number);
      const newInvNumber = generateNextNumber('INV', existingInvNumbers);

      const { data: inv, error: invErr } = await supabase
        .from('documents')
        .insert({
          type: 'invoice',
          doc_number: newInvNumber,
          client_id: quote.client_id,
          status: 'unpaid',
          issue_date: new Date().toISOString().slice(0, 10),
          due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          currency: quote.currency,
          subtotal: quote.subtotal,
          tax_rate: quote.tax_rate,
          tax_amount: quote.tax_amount,
          discount_amount: quote.discount_amount,
          total_amount: quote.total_amount,
          paid_amount: 0,
          notes: quote.notes,
          converted_from_id: quote.id,
        })
        .select('id')
        .single();

      if (invErr) throw invErr;

      if (inv && quote.items && quote.items.length > 0) {
        const itemsPayload = quote.items.map((it, idx) => ({
          document_id: inv.id,
          description: it.description,
          quantity: it.quantity,
          unit_price: it.unit_price,
          total: it.total,
          sort_order: idx,
        }));
        await supabase.from('document_items').insert(itemsPayload);
      }

      await supabase.from('documents').update({ status: 'accepted' }).eq('id', quote.id);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const statuses = isQuote
    ? ['all', 'draft', 'sent', 'accepted', 'rejected']
    : ['all', 'draft', 'unpaid', 'partial', 'paid', 'overdue'];

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder={`Search ${isQuote ? 'quotations' : 'invoices'}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select"
            style={{ width: 'auto' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? 'All Statuses' : s.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className="btn btn-primary" onClick={onNew}>
          <Plus size={16} /> New {isQuote ? 'Quotation' : 'Invoice'}
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{isQuote ? 'Quotation #' : 'Invoice #'}</th>
                <th>Client</th>
                <th>Issue Date</th>
                <th>{isQuote ? 'Valid Until' : 'Due Date'}</th>
                <th>Status</th>
                <th className="text-right">Total</th>
                {!isQuote && <th className="text-right">Balance</th>}
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((doc) => {
                const balance = Math.max(0, Number(doc.total_amount) - Number(doc.paid_amount));
                return (
                  <tr key={doc.id}>
                    <td style={{ fontWeight: 700 }}>{doc.doc_number}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{doc.client?.company || doc.client?.name || '—'}</div>
                      {doc.client?.company && (
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{doc.client.name}</div>
                      )}
                    </td>
                    <td>{formatDate(doc.issue_date)}</td>
                    <td>{formatDate(doc.due_date)}</td>
                    <td>
                      <span className={`badge badge-${doc.status}`}>{doc.status}</span>
                    </td>
                    <td className="text-right" style={{ fontWeight: 600 }}>
                      {formatCurrency(doc.total_amount, doc.currency)}
                    </td>
                    {!isQuote && (
                      <td className="text-right" style={{ color: balance > 0 ? 'var(--warning)' : 'var(--accent-text)', fontWeight: 600 }}>
                        {formatCurrency(balance, doc.currency)}
                      </td>
                    )}
                    <td className="text-right">
                      <div style={{ display: 'inline-flex', gap: '4px' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Download PDF"
                          onClick={() => downloadDocumentPDF(doc, company)}
                        >
                          <Download size={15} />
                        </button>
                        {isQuote && doc.status !== 'accepted' && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            title="Convert to Invoice"
                            disabled={busyId === doc.id}
                            onClick={() => handleConvertToInvoice(doc)}
                          >
                            <ArrowRightLeft size={15} />
                          </button>
                        )}
                        {!isQuote && balance > 0 && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            title="Record Payment"
                            onClick={() => onRecordPayment(doc)}
                            style={{ color: 'var(--accent)' }}
                          >
                            <CreditCard size={15} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Edit"
                          onClick={() => onEdit(doc)}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Delete"
                          disabled={busyId === doc.id}
                          onClick={() => handleDelete(doc)}
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={isQuote ? 7 : 8} className="empty-state">
                    <h3>No {isQuote ? 'quotations' : 'invoices'} found</h3>
                    <p style={{ margin: 0 }}>Click the button above to create your first {type}.</p>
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
