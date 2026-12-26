import { useEffect, useState } from 'react';
import type { Profile, UserRole, UserStatus } from '../types';
import { supabase } from '../lib/supabase';
import { formatDate } from '../utils/formatters';
import { useAuth } from '../contexts/AuthContext';

export function UsersPage() {
  const { profile: currentProfile } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });
    if (data) setUsers(data as Profile[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const updateUser = async (id: string, patch: { role?: UserRole; status?: UserStatus }) => {
    setBusyId(id);
    await supabase.from('profiles').update(patch).eq('id', id);
    await fetchUsers();
    setBusyId(null);
  };

  return (
    <div>
      <div className="toolbar">
        <div>
          <h2 style={{ fontSize: '20px' }}>User Management</h2>
          <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '13px' }}>
            Manage team member roles and account access. New users can register from the Sign In page.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th className="text-right">Controls</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === currentProfile?.id;
                return (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>
                      {u.full_name || '—'} {isSelf && <span style={{ color: 'var(--text-muted)', fontSize: '11.5px' }}>(You)</span>}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge badge-${u.role}`}>{u.role}</span>
                    </td>
                    <td>
                      <span className={`badge badge-${u.status}`}>{u.status}</span>
                    </td>
                    <td>{formatDate(u.created_at)}</td>
                    <td className="text-right">
                      <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                        <select
                          className="select"
                          style={{ width: 'auto', padding: '5px 8px', fontSize: '12.5px' }}
                          value={u.role}
                          disabled={isSelf || busyId === u.id}
                          onChange={(e) => updateUser(u.id, { role: e.target.value as UserRole })}
                        >
                          <option value="admin">Admin</option>
                          <option value="staff">Staff</option>
                        </select>
                        <button
                          type="button"
                          className={`btn btn-sm ${u.status === 'active' ? 'btn-danger' : 'btn-secondary'}`}
                          disabled={isSelf || busyId === u.id}
                          onClick={() =>
                            updateUser(u.id, { status: u.status === 'active' ? 'inactive' : 'active' })
                          }
                        >
                          {u.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No users found.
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
