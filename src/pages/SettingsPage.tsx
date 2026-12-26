import { useState } from 'react';
import type { CompanySettings } from '../types';
import { supabase } from '../lib/supabase';

interface SettingsPageProps {
  company: CompanySettings | null;
  onRefresh: () => void;
}

export function SettingsPage({ company, onRefresh }: SettingsPageProps) {
  const [companyName, setCompanyName] = useState(company?.company_name || 'FX Invoicing Sdn Bhd');
  const [regNo, setRegNo] = useState(company?.registration_no || '');
  const [email, setEmail] = useState(company?.email || '');
  const [phone, setPhone] = useState(company?.phone || '');
  const [address, setAddress] = useState(company?.address || '');
  const [defaultCurrency, setDefaultCurrency] = useState(company?.default_currency || 'MYR');
  const [defaultTaxRate, setDefaultTaxRate] = useState(company?.default_tax_rate ?? 0);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    const { error } = await supabase
      .from('company_settings')
      .update({
        company_name: companyName.trim(),
        registration_no: regNo.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        default_currency: defaultCurrency,
        default_tax_rate: Number(defaultTaxRate || 0),
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);

    setSaving(false);
    if (!error) {
      setSavedMsg('Company settings saved.');
      onRefresh();
    }
  };

  return (
    <div style={{ maxWidth: '720px' }}>
      <div className="toolbar">
        <div>
          <h2 style={{ fontSize: '20px' }}>Company Settings</h2>
          <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '13px' }}>
            Appears on all generated Quotation, Invoice, and Receipt PDFs.
          </p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSave} className="card-body">
          {savedMsg && <div className="alert alert-success">{savedMsg}</div>}
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Company Name</label>
              <input className="input" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
            </div>
            <div className="form-field">
              <label className="form-label">Registration / SSM No.</label>
              <input className="input" value={regNo} onChange={(e) => setRegNo(e.target.value)} />
            </div>
            <div className="form-field">
              <label className="form-label">Business Email</label>
              <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="form-field">
              <label className="form-label">Phone</label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="form-field full">
              <label className="form-label">Business Address</label>
              <textarea className="textarea" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="form-field">
              <label className="form-label">Default Currency</label>
              <select className="select" value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value)}>
                <option value="MYR">MYR (RM)</option>
                <option value="USD">USD ($)</option>
                <option value="SGD">SGD (S$)</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Default Tax Rate (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                className="input"
                value={defaultTaxRate}
                onChange={(e) => setDefaultTaxRate(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>

          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
