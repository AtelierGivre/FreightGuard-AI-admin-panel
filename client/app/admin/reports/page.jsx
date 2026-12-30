'use client';

import { useState } from 'react';
import {
  FileText,
  Scale,
  ClipboardCheck,
  CircleDollarSign,
  AlertCircle,
  History,
  Users,
  Download,
} from 'lucide-react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import { api } from '@/lib/api';
import { STAFF_ROLES } from '@/lib/constants';
import { useApiData } from '@/hooks/useApiData';

const reports = [
  {
    type: 'invoices',
    title: 'Invoice register',
    desc: 'All invoices with billed amount, audit status, SLA, and assigned owner.',
    icon: FileText,
    countKey: 'invoices',
  },
  {
    type: 'disputes',
    title: 'Dispute register',
    desc: 'All disputes with status, disputed amount, due date, and owner.',
    icon: Scale,
    countKey: 'disputes',
  },
  {
    type: 'review-queue',
    title: 'Flag review log',
    desc: 'Line level verdicts, flag reasons, confidence, SLA, and reviewer notes.',
    icon: ClipboardCheck,
    countKey: 'flags',
  },
  {
    type: 'recoveries',
    title: 'Recovery and fees',
    desc: 'Recovered amounts, fee percentage, fee amount, and billing status.',
    icon: CircleDollarSign,
    countKey: 'recoveries',
  },
  {
    type: 'attention',
    title: 'Needs attention',
    desc: 'Overdue items, upcoming deadlines, and unassigned active work.',
    icon: AlertCircle,
    countKey: 'ops',
  },
  {
    type: 'audit-logs',
    title: 'Activity trail',
    desc: 'Decisions, assignments, and account changes with actor and timestamp.',
    icon: History,
  },
  {
    type: 'users',
    title: 'User directory',
    desc: 'Accounts, roles, companies, active state, and last login.',
    icon: Users,
    countKey: 'users',
  },
];

const countFor = (stats, key) => {
  if (!stats || !key) return null;
  if (key === 'ops') return (stats.ops?.overdue ?? 0) + (stats.ops?.dueSoon ?? 0);
  if (key === 'flags') return stats.flags?.total;
  return stats[key]?.total ?? stats[key];
};

export default function ReportsPage() {
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');
  const { data: stats } = useApiData(() => api.getAdminStats(), []);

  const download = async (type) => {
    setError('');
    setDownloading(type);
    try {
      await api.downloadReport(type);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading('');
    }
  };

  return (
    <Protected roles={STAFF_ROLES}>
      <Layout title="Reports" subtitle="Download operational CSV reports">
        {error && <div className="alert error mb-16">{error}</div>}

        <div className="card mb-22">
          <div
            className="card-body"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 20,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <div>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                EXPORT CENTER
              </div>
              <h3 style={{ fontSize: 20, margin: 0 }}>Reports for every part of the workflow</h3>
              <p
                className="text-sm text-muted"
                style={{ marginTop: 8, maxWidth: 720, lineHeight: 1.8 }}
              >
                Each report downloads as a CSV file with the current data. Use the filters on list
                pages to narrow a view before exporting.
              </p>
            </div>
          </div>
        </div>

        <div className="kpi-grid">
          {reports.map((report) => {
            const Icon = report.icon;
            const count = countFor(stats, report.countKey);
            return (
              <div
                className="card"
                key={report.type}
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div className="card-body" style={{ flex: 1, paddingBottom: 8 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div
                      className="kpi-icon"
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        width: 36,
                        height: 36,
                        borderRadius: 11,
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    {count !== null && count !== undefined && (
                      <span className="pill slate">{count}</span>
                    )}
                  </div>
                  <h4 style={{ fontSize: 15, margin: '14px 0 6px' }}>{report.title}</h4>
                  <p className="text-sm text-muted" style={{ lineHeight: 1.7, margin: 0 }}>
                    {report.desc}
                  </p>
                </div>
                <div style={{ padding: '0 20px 20px' }}>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => download(report.type)}
                    disabled={downloading === report.type}
                  >
                    <Download size={13} />{' '}
                    {downloading === report.type ? 'Preparing...' : 'Download CSV'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Layout>
    </Protected>
  );
}
