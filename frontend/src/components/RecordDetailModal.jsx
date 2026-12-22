import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Pill,
  QrCode,
  ScanText,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { CategoryBadge, StatusBadge } from './StatusBadge';

export default function RecordDetailModal({ record, onClose, onUpdated, onShare }) {
  const [tab, setTab] = useState('summary');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  if (!record) return null;
  const s = record.ai_summary_structured || {};

  const handleOcr = async () => {
    setBusy('ocr');
    setError('');
    try {
      const updated = await api.runOcr(record.id);
      onUpdated(updated);
      setTab('text');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const handleSummarize = async () => {
    setBusy('ai');
    setError('');
    try {
      const updated = await api.summarizeRecord(record.id);
      onUpdated(updated);
      setTab('summary');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="flex items-center gap-2 wrap mb-1">
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{record.title}</h2>
              <CategoryBadge category={record.category} />
              <StatusBadge status={record.status} />
            </div>
            <p className="text-xs text-muted">
              {record.provider_name || 'Unknown Provider'} · {record.record_date || 'No date'} ·{' '}
              {record.original_filename}
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {error && <div className="alert alert-error mb-4">{error}</div>}

          <div className="flex items-center justify-between wrap gap-2 mb-4">
            <div className="flex gap-2 wrap">
              <button
                className="btn btn-secondary btn-sm"
                onClick={handleOcr}
                disabled={busy !== ''}
              >
                <ScanText size={14} /> {busy === 'ocr' ? 'Running OCR…' : 'Re-run OCR'}
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={handleSummarize}
                disabled={busy !== ''}
              >
                <Sparkles size={14} /> {busy === 'ai' ? 'Summarizing…' : 'Regenerate AI Summary'}
              </button>
            </div>
            <div className="flex gap-2 wrap">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => api.downloadRecord(record)}
              >
                <Download size={14} /> Download
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => onShare(record)}>
                <QrCode size={14} /> Share via QR
              </button>
            </div>
          </div>

          <div className="tabs">
            <button
              className={`tab-btn ${tab === 'summary' ? 'active' : ''}`}
              onClick={() => setTab('summary')}
            >
              AI Summary
            </button>
            <button
              className={`tab-btn ${tab === 'text' ? 'active' : ''}`}
              onClick={() => setTab('text')}
            >
              Extracted OCR Text
            </button>
            <button
              className={`tab-btn ${tab === 'meta' ? 'active' : ''}`}
              onClick={() => setTab('meta')}
            >
              Metadata
            </button>
          </div>

          {tab === 'summary' && (
            <div className="flex-col gap-4">
              {record.ai_summary ? (
                <>
                  <div className="alert alert-info">
                    <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <div className="font-semibold mb-1">Clinical Overview</div>
                      <div>{s.overview || record.ai_summary}</div>
                      {record.ai_provider_used && (
                        <div className="text-xs" style={{ marginTop: 6, opacity: 0.8 }}>
                          Generated via: {record.ai_provider_used}
                        </div>
                      )}
                    </div>
                  </div>

                  {s.abnormal_values?.length > 0 && (
                    <div className="card card-pad" style={{ borderColor: '#fecaca' }}>
                      <div className="flex items-center gap-2 font-semibold text-sm mb-2" style={{ color: '#b91c1c' }}>
                        <AlertTriangle size={16} /> Flagged / Abnormal Values
                      </div>
                      <ul style={{ paddingLeft: 18 }} className="text-sm flex-col gap-1">
                        {s.abnormal_values.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {s.medications?.length > 0 && (
                    <div className="card card-pad">
                      <div className="flex items-center gap-2 font-semibold text-sm mb-2" style={{ color: '#0369a1' }}>
                        <Pill size={16} /> Medications Identified
                      </div>
                      <ul style={{ paddingLeft: 18 }} className="text-sm flex-col gap-1">
                        {s.medications.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {s.key_findings?.length > 0 && (
                    <div className="card card-pad">
                      <div className="font-semibold text-sm mb-2">Key Findings</div>
                      <ul style={{ paddingLeft: 18 }} className="text-sm flex-col gap-1 text-secondary">
                        {s.key_findings.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {s.recommended_actions?.length > 0 && (
                    <div className="card card-pad" style={{ borderColor: '#a7f3d0' }}>
                      <div className="flex items-center gap-2 font-semibold text-sm mb-2" style={{ color: '#047857' }}>
                        <CheckCircle2 size={16} /> Recommended Next Steps
                      </div>
                      <ul style={{ paddingLeft: 18 }} className="text-sm flex-col gap-1">
                        {s.recommended_actions.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="text-xs text-muted">
                    {s.disclaimer ||
                      'AI-generated summary for informational purposes only. Always consult a licensed physician.'}
                  </p>
                </>
              ) : (
                <div className="alert alert-warning">
                  No AI summary yet. Click “Regenerate AI Summary” above after OCR extraction.
                </div>
              )}
            </div>
          )}

          {tab === 'text' && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted">
                  OCR Engine: <strong>{record.ocr_engine || 'N/A'}</strong>
                </span>
              </div>
              <pre className="code-box">
                {record.extracted_text || 'No text extracted yet. Click "Re-run OCR".'}
              </pre>
            </div>
          )}

          {tab === 'meta' && (
            <div className="grid-2 text-sm">
              <div className="card card-pad">
                <div className="text-xs text-muted">Storage Backend</div>
                <div className="font-semibold">{record.storage_backend}</div>
              </div>
              <div className="card card-pad">
                <div className="text-xs text-muted">File Size</div>
                <div className="font-semibold">
                  {(record.file_size_bytes / 1024).toFixed(1)} KB
                </div>
              </div>
              <div className="card card-pad">
                <div className="text-xs text-muted">MIME Type</div>
                <div className="font-semibold">{record.content_type}</div>
              </div>
              <div className="card card-pad">
                <div className="text-xs text-muted">Indexed for RAG (FAISS)</div>
                <div className="font-semibold">
                  {record.is_indexed_for_rag ? 'Yes' : 'Pending'}
                </div>
              </div>
              {record.notes && (
                <div className="card card-pad" style={{ gridColumn: '1 / -1' }}>
                  <div className="text-xs text-muted mb-1">Personal Notes</div>
                  <div>{record.notes}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
