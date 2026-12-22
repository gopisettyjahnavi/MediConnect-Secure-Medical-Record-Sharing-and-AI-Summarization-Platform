import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Database,
  FileText,
  Plus,
  QrCode,
  Sparkles,
} from 'lucide-react';
import Layout from '../components/Layout';
import RecordUploadModal from '../components/RecordUploadModal';
import RecordDetailModal from '../components/RecordDetailModal';
import QrShareModal from '../components/QrShareModal';
import { CategoryBadge, StatusBadge } from '../components/StatusBadge';
import { api } from '../api/client';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [activeRecord, setActiveRecord] = useState(null);
  const [shareRecord, setShareRecord] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.dashboard();
      setStats(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cards = [
    {
      label: 'Total Records',
      value: stats?.total_records ?? '—',
      icon: FileText,
      bg: '#f0fdfa',
      color: '#0d9488',
    },
    {
      label: 'AI Summarized',
      value: stats?.summarized_records ?? '—',
      icon: Sparkles,
      bg: '#e0f2fe',
      color: '#0284c7',
    },
    {
      label: 'Indexed in FAISS',
      value: stats?.indexed_records ?? '—',
      icon: Database,
      bg: '#d1fae5',
      color: '#059669',
    },
    {
      label: 'Active QR Shares',
      value: stats?.active_shares ?? '—',
      icon: QrCode,
      bg: '#fef3c7',
      color: '#d97706',
    },
  ];

  return (
    <Layout
      title="Dashboard"
      subtitle="Overview of your medical vault, AI summaries, and shared links"
      actions={
        <>
          <Link to="/assistant" className="btn btn-secondary btn-sm">
            <Bot size={15} /> Ask AI
          </Link>
          <button className="btn btn-primary btn-sm" onClick={() => setShowUpload(true)}>
            <Plus size={15} /> Upload Record
          </button>
        </>
      }
    >
      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div className="stats-grid mb-6">
        {cards.map(({ label, value, icon: Icon, bg, color }) => (
          <div className="card stat-card" key={label}>
            <div>
              <div className="stat-value">{value}</div>
              <div className="stat-label">{label}</div>
            </div>
            <div className="stat-icon" style={{ background: bg, color }}>
              <Icon size={22} />
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div
          className="flex items-center justify-between"
          style={{ padding: '18px 20px', borderBottom: '1px solid var(--border)' }}
        >
          <div>
            <h2 style={{ fontSize: '1.02rem', fontWeight: 700 }}>Recent Medical Records</h2>
            <p className="text-xs text-muted">
              Click any record to inspect its OCR text, AI summary, or generate a QR code
            </p>
          </div>
          <Link to="/records" className="btn btn-ghost btn-sm">
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="card-pad text-sm text-muted">Loading records…</div>
        ) : !stats?.recent_records?.length ? (
          <div className="card-pad" style={{ textAlign: 'center', padding: '40px 20px' }}>
            <FileText size={32} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
            <div className="font-semibold">No medical records yet</div>
            <p className="text-sm text-muted mt-1 mb-4">
              Upload your first lab report, scan, or prescription.
            </p>
            <button className="btn btn-primary btn-sm" onClick={() => setShowUpload(true)}>
              <Plus size={14} /> Upload Record
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Provider</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_records.map((rec) => (
                  <tr
                    key={rec.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setActiveRecord(rec)}
                  >
                    <td>
                      <div className="font-semibold">{rec.title}</div>
                      <div className="text-xs text-muted">{rec.original_filename}</div>
                    </td>
                    <td>
                      <CategoryBadge category={rec.category} />
                    </td>
                    <td className="text-secondary">{rec.provider_name || '—'}</td>
                    <td className="text-secondary">{rec.record_date || '—'}</td>
                    <td>
                      <StatusBadge status={rec.status} />
                    </td>
                    <td
                      style={{ textAlign: 'right' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setShareRecord(rec)}
                      >
                        <QrCode size={14} /> Share
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showUpload && (
        <RecordUploadModal onClose={() => setShowUpload(false)} onUploaded={load} />
      )}
      {activeRecord && (
        <RecordDetailModal
          record={activeRecord}
          onClose={() => setActiveRecord(null)}
          onUpdated={(updated) => {
            setActiveRecord(updated);
            load();
          }}
          onShare={(rec) => {
            setActiveRecord(null);
            setShareRecord(rec);
          }}
        />
      )}
      {shareRecord && (
        <QrShareModal
          record={shareRecord}
          onClose={() => setShareRecord(null)}
          onCreated={load}
        />
      )}
    </Layout>
  );
}
