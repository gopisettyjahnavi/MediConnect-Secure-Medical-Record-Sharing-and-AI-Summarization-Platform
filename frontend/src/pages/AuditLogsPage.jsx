import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import Layout from '../components/Layout';
import { api } from '../api/client';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await api.listAuditLogs();
        setLogs(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <Layout
      title="Security Audit Logs"
      subtitle="Role-scoped log of authentication, record access, AI summaries, and QR share events"
    >
      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div className="card">
        {loading ? (
          <div className="card-pad text-sm text-muted">Loading audit logs…</div>
        ) : !logs.length ? (
          <div className="card-pad" style={{ textAlign: 'center', padding: '44px 20px' }}>
            <ShieldCheck size={34} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
            <div className="font-semibold">No audit events recorded yet</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>User</th>
                  <th>Resource</th>
                  <th>Details</th>
                  <th>IP</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <span className="badge badge-blue">{log.action}</span>
                    </td>
                    <td className="text-sm">{log.user_email || 'Public QR'}</td>
                    <td className="text-secondary text-sm">{log.resource_type}</td>
                    <td className="text-secondary text-sm">{log.details || '—'}</td>
                    <td className="text-muted text-xs">{log.ip_address || '—'}</td>
                    <td className="text-muted text-xs">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
