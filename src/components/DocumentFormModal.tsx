import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { Client, CompanySettings, DocumentItem, DocumentStatus, DocumentType, InvoiceDocument } from '../types';
import { formatCurrency, generateNextNumber } from '../utils/formatters';
import { supabase } from '../lib/supabase';

interface DocumentFormModalProps {
  type: DocumentType;
  editingDoc: InvoiceDocument | null;
  clients: Client[];
  existingNumbers: string[];
  company: CompanySettings | null;
  onClose: () => void;
  onSaved: () => void;
}

export function DocumentFormModal({
  type,
  editingDoc,
  clients,
  existingNumbers,
  company,
  onClose,
  onSaved,
}: DocumentFormModalProps) {
  const isQuote = type === 'quotation';
  const defaultPrefix = isQuote ? 'QT' : 'INV';

  const [docNumber, setDocNumber] = useState(
    editingDoc?.doc_number || generateNextNumber(defaultPrefix, existingNumbers)
  );
  const [clientId, setClientId] = useState(editingDoc?.client_id || clients[0]?.id || '');
  const [status, setStatus] = useState<DocumentStatus>(
    editingDoc?.status || (isQuote ? 'draft' : 'unpaid')
  );
  const [issueDate, setIssueDate] = useState(
    editingDoc?.issue_date || new Date().toISOString().slice(0, 10)
  );
  const [dueDate, setDueDate] = useState(
    editingDoc?.due_date ||
      new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [currency, setCurrency] = useState(
    editingDoc?.currency || company?.default_currency || 'MYR'
  );
  const [taxRate, setTaxRate] = useState<number>(
    editingDoc?.tax_rate ?? company?.default_tax_rate ?? 0
  );
  const [discountAmount, setDiscountAmount] = useState<number>(
    editingDoc?.discount_amount ?? 0
  );
  const [notes, setNotes] = useState(editingDoc?.notes || '');
  const [items, setItems] = useState<DocumentItem[]>(
    editingDoc?.items && editingDoc.items.length > 0
      ? editingDoc.items
      : [{ description: '', quantity: 1, unit_price: 0, total: 0 }]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!clientId && clients.length > 0) {
      setClientId(clients[0].id);
    }
  }, [clients, clientId]);

  const updateItem = (idx: number, field: keyof DocumentItem, value: string | number) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = { ...item, [field]: value };
        const qty = Number(updated.quantity) || 0;
        const price = Number(updated.unit_price) || 0;
        updated.total = Number((qty * price).toFixed(2));
        return updated;
      })
    );
  };

  const addItem = () => {
    setItems((prev) => [...prev, { description: '', quantity: 1, unit_price: 0, total: 0 }]);
  };

  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = Number(items.reduce((sum, it) => sum + Number(it.total || 0), 0).toFixed(2));
  const taxAmount = Number(((subtotal * Number(taxRate || 0)) / 100).toFixed(2));
  const totalAmount = Math.max(
    0,
    Number((subtotal + taxAmount - Number(discountAmount || 0)).toFixed(2))
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!clientId) {
      setError('Please select or create a client first.');
      return;
    }
    if (items.some((it) => !it.description.trim())) {
      setError('Every line item must have a description.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type,
        doc_number: docNumber.trim(),
        client_id: clientId,
        status,
        issue_date: issueDate,
        due_date: dueDate || null,
        currency,
        subtotal,
        tax_rate: Number(taxRate || 0),
        tax_amount: taxAmount,
        discount_amount: Number(discountAmount || 0),
        total_amount: totalAmount,
        notes,
        updated_at: new Date().toISOString(),
      };

      let docId = editingDoc?.id;
      if (editingDoc) {
        const { error: upErr } = await supabase
          .from('documents')
          .update(payload)
          .eq('id', editingDoc.id);
        if (upErr) throw upErr;

        const { error: delErr } = await supabase
          .from('document_items')
          .delete()
          .eq('document_id', editingDoc.id);
        if (delErr) throw delErr;
      } else {
        const { data: inserted, error: insErr } = await supabase
          .from('documents')
          .insert(payload)
          .select('id')
          .single();
        if (insErr) throw insErr;
        docId = inserted.id;
      }

      if (docId) {
        const itemRows = items.map((it, idx) => ({
          document_id: docId,
          description: it.description.trim(),
          quantity: Number(it.quantity),
          unit_price: Number(it.unit_price),
          total: Number(it.total),
          sort_order: idx,
        }));
        const { error: itemsErr } = await supabase.from('document_items').insert(itemRows);
        if (itemsErr) throw itemsErr;
      }

      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save document');
    } finally {
      setSaving(false);
    }
  };

  const statusOptions: DocumentStatus[] = isQuote
    ? ['draft', 'sent', 'accepted', 'rejected']
    : ['draft', 'unpaid', 'partial', 'paid', 'overdue'];

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-header">
          <h2 style={{ fontSize: '17px' }}>
            {editingDoc ? `Edit ${isQuote ? 'Quotation' : 'Invoice'}` : `New ${isQuote ? 'Quotation' : 'Invoice'}`}
          </h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="modal-body">
            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-grid" style={{ marginBottom: '20px' }}>
              <div className="form-field">
                <label className="form-label">Document Number</label>
                <input
                  className="input"
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label">Client</label>
                <select
                  className="select"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  required
                >
                  {clients.length === 0 && <option value="">No clients available</option>}
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company ? `${c.company} (${c.name})` : c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Issue Date</label>
                <input
                  type="date"
                  className="input"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label">{isQuote ? 'Valid Until' : 'Due Date'}</label>
                <input
                  type="date"
                  className="input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Status</label>
                <select
                  className="select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                >
                  {statusOptions.map((st) => (
                    <option key={st} value={st}>
                      {st.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Currency</label>
                <select
                  className="select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="MYR">MYR (RM)</option>
                  <option value="USD">USD ($)</option>
                  <option value="SGD">SGD (S$)</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span className="form-label">Line Items</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>
                  <Plus size={14} /> Add Item
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 80px 115px 100px 36px',
                      gap: '8px',
                      alignItems: 'center',
                    }}
                  >
                    <input
                      className="input"
                      placeholder="Item or service description"
                      value={item.description}
                      onChange={(e) => updateItem(idx, 'description', e.target.value)}
                      required
                    />
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      className="input"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => updateItem(idx, 'quantity', parseFloat(e.target.value) || 0)}
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="input"
                      placeholder="Unit price"
                      value={item.unit_price}
                      onChange={(e) => updateItem(idx, 'unit_price', parseFloat(e.target.value) || 0)}
                    />
                    <div style={{ textAlign: 'right', fontWeight: 600, fontSize: '13px' }}>
                      {formatCurrency(item.total, currency)}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => removeItem(idx)}
                      disabled={items.length <= 1}
                      title="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-grid" style={{ marginTop: '18px' }}>
              <div className="form-field">
                <label className="form-label">Tax Rate (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  className="input"
                  value={taxRate}
                  onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Discount ({currency})</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">Notes / Payment Terms</label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Optional payment instructions or notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                marginTop: '16px',
                padding: '14px 16px',
                borderRadius: '10px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Subtotal: <strong>{formatCurrency(subtotal, currency)}</strong> &nbsp;|&nbsp; Tax:{' '}
                <strong>{formatCurrency(taxAmount, currency)}</strong>
              </div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--accent-text)' }}>
                Total: {formatCurrency(totalAmount, currency)}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingDoc ? 'Save Changes' : `Create ${isQuote ? 'Quotation' : 'Invoice'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
