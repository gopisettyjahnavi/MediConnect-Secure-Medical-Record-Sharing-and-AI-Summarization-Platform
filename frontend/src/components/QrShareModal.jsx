import React, { useState } from 'react';
import { Check, Copy, ExternalLink, QrCode, X } from 'lucide-react';
import { api } from '../api/client';

export default function QrShareModal({ record, onClose, onCreated }) {
  const [label, setLabel] = useState('Doctor Consultation');
  const [expiresHours, setExpiresHours] = useState(24);
  const [maxViews, setMaxViews] = useState(5);
  const [includeSummary, setIncludeSummary] = useState(true);
  const [includeText, setIncludeText] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [share, setShare] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  if (!record) return null;

  const handleGenerate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const created = await api.createShare({
        record_id: record.id,
        label,
        expires_in_hours: Number(expiresHours),
        max_views: Number(maxViews),
        include_ai_summary: includeSummary,
        include_extracted_text: includeText,
      });
      setShare(created);
      onCreated?.(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (!share) return;
    navigator.clipboard.writeText(share.share_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Share via QR Code</h2>
            <p className="text-xs text-muted">{record.title}</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {error && <div className="alert alert-error mb-4">{error}</div>}

          {!share ? (
            <form onSubmit={handleGenerate} className="flex-col gap-4">
              <div className="form-group">
                <label className="form-label">Share Label</label>
                <input
                  className="input"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g., Dr. Sharma OPD Visit"
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Expires In</label>
                  <select
                    className="select"
                    value={expiresHours}
                    onChange={(e) => setExpiresHours(e.target.value)}
                  >
                    <option value={1}>1 hour</option>
                    <option value={6}>6 hours</option>
                    <option value={24}>24 hours</option>
                    <option value={72}>3 days</option>
                    <option value={168}>7 days</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Max Views</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={100}
                    value={maxViews}
                    onChange={(e) => setMaxViews(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex-col gap-2 text-sm">
                <label className="flex items-center gap-2" style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={includeSummary}
                    onChange={(e) => setIncludeSummary(e.target.checked)}
                  />
                  <span>Include AI Clinical Summary</span>
                </label>
                <label className="flex items-center gap-2" style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={includeText}
                    onChange={(e) => setIncludeText(e.target.checked)}
                  />
                  <span>Include Extracted OCR Text</span>
                </label>
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="spinner" /> Generating QR…
                  </>
                ) : (
                  <>
                    <QrCode size={16} /> Generate Secure QR Link
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="flex-col items-center gap-4" style={{ textAlign: 'center' }}>
              <div className="qr-frame">
                <img src={share.qr_code_base64} alt="MediConnect Share QR Code" />
              </div>
              <div className="text-sm text-secondary">
                Expires{' '}
                <strong>{new Date(share.expires_at).toLocaleString()}</strong> · Max{' '}
                <strong>{share.max_views} views</strong>
              </div>
              <div className="flex gap-2" style={{ width: '100%' }}>
                <input className="input text-xs" readOnly value={share.share_url} />
                <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="flex gap-2 wrap">
                <a
                  href={`/shared/${share.token}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  <ExternalLink size={14} /> Preview Shared View
                </a>
                <a
                  href={share.qr_code_base64}
                  download={`mediconnect-qr-${share.id.slice(0, 8)}.png`}
                  className="btn btn-secondary btn-sm"
                >
                  Download QR
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
