import React, { useCallback, useEffect, useState } from 'react';
import { Ban, Copy, ExternalLink, QrCode } from 'lucide-react';
import Layout from '../components/Layout';
import { api } from '../api/client';

export default function SharesPage() {
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listShares();
      setShares(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRevoke = async (shareId) => {
    if (!window.confirm('Revoke this QR share link immediately?')) return;
    try {
      await api.revokeShare(shareId);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Layout
      title="QR Share Links"
      subtitle="Manage expiring, view-limited QR links shared with doctors or caregivers"
    >
      {error && <div className="alert alert-error mb-4">{error}</div>}

      {loading ? (
        <div className="card card-pad text-sm text-muted">Loading share links…</div>
      ) : !shares.length ? (
        <div className="card card-pad" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <QrCode size={36} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
          <div className="font-semibold">No QR share links yet</div>
          <p className="text-sm text-muted mt-1">
            Open any record from Dashboard or Medical Records and click “Share via QR”.
          </p>
        </div>
      ) : (
        <div className="grid-2">
          {shares.map((s) => {
            const expired = new Date(s.expires_at) <= new Date();
            const exhausted = s.view_count >= s.max_views;
            const status = s.is_revoked
              ? { label: 'Revoked', cls: 'badge-red' }
              : expired
                ? { label: 'Expired', cls: 'badge-slate' }
                : exhausted
                  ? { label: 'Max Views Reached', cls: 'badge-amber' }
                  : { label: 'Active', cls: 'badge-green' };

            return (
              <div className="card card-pad flex gap-4 wrap" key={s.id}>
                <div className="qr-frame" style={{ padding: 10 }}>
                  <img
                    src={s.qr_code_base64}
                    alt="QR Code"
                    style={{ width: 120, height: 120 }}
                  />
                </div>
                <div style={{ flex: 1, minWidth: 190 }} className="flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm">{s.record_title}</span>
                      <span className={`badge ${status.cls}`}>{status.label}</span>
                    </div>
                    <div className="text-xs text-muted mt-1">
                      {s.label || 'Shared Link'} · Views: {s.view_count}/{s.max_views}
                    </div>
                    <div className="text-xs text-muted">
                      Expires: {new Date(s.expires_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex gap-2 wrap mt-2">
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => navigator.clipboard.writeText(s.share_url)}
                    >
                      <Copy size={13} /> Copy
                    </button>
                    <a
                      href={`/shared/${s.token}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      <ExternalLink size={13} /> Open
                    </a>
                    {!s.is_revoked && !expired && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleRevoke(s.id)}
                      >
                        <Ban size={13} /> Revoke
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
