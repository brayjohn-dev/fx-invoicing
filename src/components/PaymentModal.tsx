import { useState } from 'react';
import { X } from 'lucide-react';
import type { InvoiceDocument, PaymentMethod } from '../types';
import { formatCurrency, generateNextNumber } from '../utils/formatters';
import { supabase } from '../lib/supabase';

interface PaymentModalProps {
  invoice: InvoiceDocument;
  existingReceiptNumbers: string[];
  onClose: () => void;
  onSaved: () => void;
}

export function PaymentModal({
  invoice,
  existingReceiptNumbers,
  onClose,
  onSaved,
}: PaymentModalProps) {
  const remaining = Math.max(0, Number(invoice.total_amount) - Number(invoice.paid_amount));
  const [receiptNumber, setReceiptNumber] = useState(
    generateNextNumber('RCP', existingReceiptNumbers)
  );
  const [amount, setAmount] = useState<number>(remaining > 0 ? remaining : Number(invoice.total_amount));
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (amount <= 0) {
      setError('Payment amount must be greater than zero.');
      return;
    }

    setSaving(true);
    try {
      const { error: insErr } = await supabase.from('payments').insert({
        receipt_number: receiptNumber.trim(),
        invoice_id: invoice.id,
        amount: Number(amount),
        payment_date: paymentDate,
        payment_method: paymentMethod,
        reference_no: referenceNo.trim(),
        notes: notes.trim(),
      });
      if (insErr) throw insErr;

      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to record payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal modal-sm">
        <div className="modal-header">
          <h2 style={{ fontSize: '17px' }}>Record Payment — {invoice.doc_number}</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert alert-error">{error}</div>}

            <div
              style={{
                padding: '12px 14px',
                borderRadius: '8px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
                marginBottom: '16px',
                fontSize: '13px',
              }}
            >
              <div>
                Invoice Total: <strong>{formatCurrency(invoice.total_amount, invoice.currency)}</strong>
              </div>
              <div>
                Remaining Balance: <strong>{formatCurrency(remaining, invoice.currency)}</strong>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Receipt Number</label>
                <input
                  className="input"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label">Amount ({invoice.currency})</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  className="input"
                  value={amount}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label">Payment Date</label>
                <input
                  type="date"
                  className="input"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label">Method</label>
                <select
                  className="select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                >
                  <option value="bank_transfer">Bank Transfer / DuitNow</option>
                  <option value="cash">Cash</option>
                  <option value="card">Credit / Debit Card</option>
                  <option value="ewallet">E-Wallet</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>

              <div className="form-field full">
                <label className="form-label">Reference No.</label>
                <input
                  className="input"
                  placeholder="e.g. TXN-882910"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">Notes</label>
                <textarea
                  className="textarea"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Recording...' : 'Save Payment Receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
