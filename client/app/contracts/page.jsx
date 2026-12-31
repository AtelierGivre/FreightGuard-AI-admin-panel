'use client';

import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import DataTable from '@/components/DataTable';
import { api } from '@/lib/api';
import { useApiData } from '@/hooks/useApiData';
import { useToast } from '@/context/ToastContext';

const emptyForm = { carrierName: '', port: '', freeDays: 4, dayRule: 'calendar' };

export default function Contracts() {
  const notify = useToast();
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  const {
    data: contracts,
    loading,
    error,
    reload,
  } = useApiData(() => api.getContracts({ q: query }), [query]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const addContract = async (event) => {
    event.preventDefault();
    if (saving) return;
    setFormError('');
    setSaving(true);
    try {
      await api.createContract({ ...form, freeDays: Number(form.freeDays) });
      setShowAdd(false);
      setForm(emptyForm);
      await reload();
      notify('Contract added. New audits will use these terms when carrier and port match.');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Protected>
      <Layout
        title="Contracts"
        subtitle="Tariff terms used by the rules engine"
        actions={
          <button className="btn btn-primary" onClick={() => setShowAdd((current) => !current)}>
            <Plus size={15} /> Add contract
          </button>
        }
      >
        {error && <div className="alert error mb-20">{error}</div>}

        {showAdd && (
          <div className="card mb-20">
            <div className="card-header">
              <h3>New contract</h3>
            </div>
            <div className="card-body">
              {formError && <div className="alert error mb-16">{formError}</div>}
              <form className="form-grid" onSubmit={addContract}>
                <div className="form-group">
                  <label>Carrier name</label>
                  <input
                    className="form-control"
                    required
                    value={form.carrierName}
                    onChange={(e) => setForm({ ...form, carrierName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Port</label>
                  <input
                    className="form-control"
                    required
                    value={form.port}
                    onChange={(e) => setForm({ ...form, port: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Free days</label>
                  <input
                    className="form-control"
                    type="number"
                    min="0"
                    required
                    value={form.freeDays}
                    onChange={(e) => setForm({ ...form, freeDays: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Day rule</label>
                  <select
                    className="form-control"
                    value={form.dayRule}
                    onChange={(e) => setForm({ ...form, dayRule: e.target.value })}
                  >
                    <option value="calendar">Calendar</option>
                    <option value="business">Business</option>
                  </select>
                </div>
                <div className="form-group full">
                  <button className="btn btn-primary" type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Save contract'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="card">
          <div className="filter-bar">
            <div className="filter-bar-input">
              <Search size={15} aria-hidden="true" />
              <input
                className="form-control"
                type="search"
                aria-label="Search contracts"
                placeholder="Search carrier, port, or container type"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            {q && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQ('')}>
                Clear
              </button>
            )}
          </div>
          <DataTable
            loading={loading}
            columns={['Carrier', 'Port', 'Free days', 'Day rule', 'Currency']}
            rows={(contracts || []).map((c) => [
              c.carrierName,
              c.port,
              c.freeDays,
              c.dayRule,
              c.currency || 'USD',
            ])}
            empty={
              query
                ? 'No contracts match this search. Try a different carrier or port.'
                : 'No contracts yet. Add the carrier terms you want audits checked against.'
            }
          />
        </div>
      </Layout>
    </Protected>
  );
}
