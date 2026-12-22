import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Plus, QrCode, Search, Trash2 } from 'lucide-react';
import Layout from '../components/Layout';
import RecordUploadModal from '../components/RecordUploadModal';
import RecordDetailModal from '../components/RecordDetailModal';
import QrShareModal from '../components/QrShareModal';
import { CategoryBadge, StatusBadge } from '../components/StatusBadge';
import { api } from '../api/client';

export default function RecordsPage() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [activeRecord, setActiveRecord] = useState(null);
  const [shareRecord, setShareRecord] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listRecords(search, category);
      setRecords(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
  }, [load]);

  const handleDelete = async (rec) => {
    if (!window.confirm(`Delete "${rec.title}" permanently?`)) return;
    try {
      await api.deleteRecord(rec.id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Layout
      title="Medical Records"
      subtitle="Upload, search, run OCR/AI summarization, and share records"
      actions={
        <button className="btn btn-primary btn-sm" onClick={() => setShowUpload(true)}>
          <Plus size={15} /> Upload Record
        </button>
      }
    >
      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div className="card card-pad mb-4 flex gap-3 wrap items-center">
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search
            size={16}
            color="#94a3b8"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, provider, summary, or OCR text…"
          />
        </div>
        <select
          className="select"
          style={{ width: 'auto', minWidth: 180 }}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All Categories</option>
          <option value="lab_report">Lab Report</option>
          <option value="prescription">Prescription</option>
          <option value="imaging">Imaging / Scan</option>
          <option value="discharge_summary">Discharge Summary</option>
          <option value="vaccination">Vaccination</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="card-pad text-sm text-muted">Loading records…</div>
        ) : !records.length ? (
          <div className="card-pad" style={{ textAlign: 'center', padding: '44px 20px' }}>
            <div className="font-semibold">No matching records found</div>
            <p className="text-sm text-muted mt-1">
              Try clearing your filter or upload a new medical document.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Record</th>
                  <th>Category</th>
                  <th>Provider</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec.id}>
                    <td>
                      <div className="font-semibold">{rec.title}</div>
                      <div className="text-xs text-muted">
                        {rec.original_filename} · {(rec.file_size_bytes / 1024).toFixed(1)} KB
                      </div>
                    </td>
                    <td>
                      <CategoryBadge category={rec.category} />
                    </td>
                    <td className="text-secondary">{rec.provider_name || '—'}</td>
                    <td className="text-secondary">{rec.record_date || '—'}</td>
                    <td>
                      <StatusBadge status={rec.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setActiveRecord(rec)}
                          title="View Details"
                        >
                          <Eye size={14} /> View
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setShareRecord(rec)}
                          title="Share QR"
                        >
                          <QrCode size={14} />
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(rec)}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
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
        <QrShareModal record={shareRecord} onClose={() => setShareRecord(null)} />
      )}
    </Layout>
  );
}
