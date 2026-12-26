import { useState } from 'react';
import { Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import type { Client } from '../types';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface ClientsPageProps {
  clients: Client[];
  onRefresh: () => void;
}

export function ClientsPage({ clients, onRefresh }: ClientsPageProps) {
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openModal = (client?: Client) => {
    setEditing(client || null);
    setName(client?.name || '');
    setCompany(client?.company || '');
    setEmail(client?.email || '');
    setPhone(client?.phone || '');
    setAddress(client?.address || '');
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { name: name.trim(), company: company.trim(), email: email.trim(), phone: phone.trim(), address: address.trim() };
      if (editing) {
        const { error: err } = await supabase.from('clients').update(payload).eq('id', editing.id);
        if (err) throw err;
      } else {
        const { error: err } = await supabase.from('clients').insert(payload);
        if (err) throw err;
      }
      setModalOpen(false);
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save client');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: Client) => {
    if (!confirm(`Delete client ${c.name}?`)) return;
    const { error: err } = await supabase.from('clients').delete().eq('id', c.id);
    if (err) alert(err.message);
    else onRefresh();
  };

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.company.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="button" className="btn btn-primary" onClick={() => openModal()}>
          <Plus size={16} /> Add Client
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Contact Name</th>
                <th>Company</th>
                <th>Email</th>
                <th>Phone</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600 }}>{c.name}</td>
                  <td>{c.company || '—'}</td>
                  <td>{c.email || '—'}</td>
                  <td>{c.phone || '—'}</td>
                  <td className="text-right">
                    <div style={{ display: 'inline-flex', gap: '4px' }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openModal(c)}>
                        <Edit2 size={15} />
                      </button>
                      {profile?.role === 'admin' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => handleDelete(c)}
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
                  <td colSpan={5} className="empty-state">
                    <h3>No clients yet</h3>
                    <p style={{ margin: 0 }}>Add your first client to start creating quotations and invoices.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal modal-sm">
            <div className="modal-header">
              <h2 style={{ fontSize: '17px' }}>{editing ? 'Edit Client' : 'Add Client'}</h2>
              <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {error && <div className="alert alert-error">{error}</div>}
                <div className="form-grid">
                  <div className="form-field full">
                    <label className="form-label">Contact Name *</label>
                    <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Company Name</label>
                    <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Email</label>
                    <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Phone</label>
                    <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Address</label>
                    <textarea className="textarea" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
