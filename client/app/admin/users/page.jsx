'use client';

import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import StatusPill from '@/components/StatusPill';
import DataTable from '@/components/DataTable';
import Pagination from '@/components/Pagination';
import { FilterBar } from '@/components/OpsControls';
import { api } from '@/lib/api';
import { ROLES } from '@/lib/constants';
import { useApiData } from '@/hooks/useApiData';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const PAGE_SIZE = 50;

export default function UserManagement() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: ROLES.OPERATOR,
    companyName: '',
  });
  const q = useDebouncedValue(search);

  const {
    data: users,
    meta,
    loading,
    error,
    reload,
  } = useApiData(
    () => api.getUsers({ limit: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE, q, role }),
    [page, q, role],
  );
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  const change = async (row, patch) => {
    setActionError('');
    setSuccess('');
    try {
      await api.updateUser(row._id, patch);
      await reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const resetPassword = async (id, password) => {
    setActionError('');
    setSuccess('');
    try {
      await api.resetUserPassword(id, password);
      setSuccess('Password updated. Share the new password with the user.');
      await reload();
      return true;
    } catch (err) {
      setActionError(err.message);
      return false;
    }
  };

  const createAccount = async (event) => {
    event.preventDefault();
    setActionError('');
    setSuccess('');
    setCreating(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      };
      if (form.companyName.trim()) payload.companyName = form.companyName.trim();
      await api.createUser(payload);
      setForm({ name: '', email: '', password: '', role: ROLES.OPERATOR, companyName: '' });
      setSuccess('Account created. The user can now sign in.');
      await reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleFilter = (setter) => (value) => {
    setPage(1);
    setter(value);
  };

  return (
    <Protected roles={[ROLES.ADMIN]}>
      <Layout title="User Management" subtitle="Manage roles and account access (admin only)">
        {error && (
          <div className="alert error mb-16">
            {error}{' '}
            <button className="btn btn-ghost btn-sm" onClick={reload}>
              Retry
            </button>
          </div>
        )}
        {actionError && <div className="alert error mb-16">{actionError}</div>}
        {success && <div className="alert info mb-16">{success}</div>}

        <div className="card mb-22">
          <div className="card-header">
            <h3>Create an account</h3>
            <span className="pill blue">
              <UserPlus size={11} /> Admin
            </span>
          </div>
          <form className="card-body" onSubmit={createAccount}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="new-name">Full name</label>
                <input
                  id="new-name"
                  className="form-control"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Khushi Kushwah"
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-email">Email</label>
                <input
                  id="new-email"
                  type="email"
                  className="form-control"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@company.com"
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-password">Temporary password</label>
                <input
                  id="new-password"
                  type="password"
                  className="form-control"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 8 characters"
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-role">Role</label>
                <select
                  id="new-role"
                  className="form-control"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  {Object.values(ROLES).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group full">
                <label htmlFor="new-company">Company name (optional, for customer accounts)</label>
                <input
                  id="new-company"
                  className="form-control"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="Leave blank for staff accounts"
                />
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>
                <UserPlus size={13} /> {creating ? 'Creating...' : 'Create account'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>All users</h3>
            <span className="text-sm text-muted">
              {loading ? 'Loading…' : `${meta?.total ?? users?.length ?? 0} accounts`}
            </span>
          </div>
          <FilterBar
            search={search}
            onSearch={handleFilter(setSearch)}
            filters={[
              {
                key: 'role',
                label: 'All roles',
                value: role,
                onChange: handleFilter(setRole),
                options: Object.values(ROLES).map((option) => ({ value: option, label: option })),
              },
            ]}
          />
          <DataTable
            columns={[
              {
                header: 'Name',
                key: 'name',
                render: (row) => <span className="strong">{row.name}</span>,
              },
              { header: 'Email', key: 'email' },
              { header: 'Company', key: 'company', render: (row) => row.company?.name || '—' },
              { header: 'Role', key: 'role', render: (row) => <StatusPill value={row.role} /> },
              {
                header: 'Active',
                key: 'isActive',
                render: (row) => <StatusPill value={row.isActive ? 'confirmed' : 'rejected'} />,
              },
              {
                header: 'Change role',
                render: (row) => (
                  <select
                    className="form-control form-control-compact"
                    aria-label={`Change role for ${row.name}`}
                    value={row.role}
                    onChange={(event) => change(row, { role: event.target.value })}
                  >
                    {Object.values(ROLES).map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ),
              },
              {
                header: 'Access',
                render: (row) => (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => change(row, { isActive: !row.isActive })}
                    >
                      {row.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <ResetPasswordAction row={row} onSave={resetPassword} />
                  </div>
                ),
              },
            ]}
            rows={users || []}
            loading={loading}
          />
          <Pagination meta={meta} onPage={setPage} disabled={loading} />
        </div>
      </Layout>
    </Protected>
  );
}

function ResetPasswordAction({ row, onSave }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (password.length < 8) {
      setLocalError('Use at least 8 characters');
      return;
    }
    setLocalError('');
    setBusy(true);
    const ok = await onSave(row._id, password);
    setBusy(false);
    if (ok) {
      setPassword('');
      setOpen(false);
    }
  };

  if (!open) {
    return (
      <button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
        Reset password
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}
    >
      <input
        type="password"
        className="form-control form-control-compact"
        style={{ width: 140 }}
        placeholder="New password"
        aria-label={`New password for ${row.name}`}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
        Save
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => {
          setOpen(false);
          setPassword('');
          setLocalError('');
        }}
      >
        Cancel
      </button>
      {localError && (
        <span className="text-sm" style={{ color: '#dc2626' }}>
          {localError}
        </span>
      )}
    </form>
  );
}
