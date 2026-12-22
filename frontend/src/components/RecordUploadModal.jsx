import React, { useRef, useState } from 'react';
import { FileUp, Upload, X } from 'lucide-react';
import { api } from '../api/client';

export default function RecordUploadModal({ onClose, onUploaded }) {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('lab_report');
  const [providerName, setProviderName] = useState('');
  const [recordDate, setRecordDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [autoProcess, setAutoProcess] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    if (!title) {
      setTitle(selected.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF, image, or text medical record.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title.trim());
      formData.append('category', category);
      if (providerName.trim()) formData.append('provider_name', providerName.trim());
      if (recordDate) formData.append('record_date', recordDate);
      if (notes.trim()) formData.append('notes', notes.trim());
      formData.append('auto_process', String(autoProcess));

      const created = await api.uploadRecord(formData);
      onUploaded(created);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Upload Medical Record</h2>
            <p className="text-xs text-muted">
              Supports PDF, PNG, JPG, WEBP, TIFF, or TXT (auto OCR + AI summary)
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body flex-col gap-4">
            {error && <div className="alert alert-error">{error}</div>}

            <div
              className={`dropzone ${file ? 'has-file' : ''}`}
              onClick={() => fileRef.current?.click()}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.tiff,.bmp,.txt,.md"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <FileUp size={28} color="#0d9488" style={{ margin: '0 auto 8px' }} />
              {file ? (
                <div>
                  <div className="font-semibold text-sm">{file.name}</div>
                  <div className="text-xs text-muted">
                    {(file.size / 1024).toFixed(1)} KB — Click to replace
                  </div>
                </div>
              ) : (
                <div>
                  <div className="font-semibold text-sm">Click to select a file</div>
                  <div className="text-xs text-muted">Max 15 MB · Encrypted storage</div>
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Record Title *</label>
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Complete Blood Count — Apollo Lab"
                required
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="lab_report">Lab Report</option>
                  <option value="prescription">Prescription</option>
                  <option value="imaging">Imaging / Scan</option>
                  <option value="discharge_summary">Discharge Summary</option>
                  <option value="vaccination">Vaccination</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Record Date</label>
                <input
                  className="input"
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Hospital / Lab / Physician</label>
              <input
                className="input"
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                placeholder="e.g., Fortis Hospital, Dr. Priya Sharma"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Personal Notes (Optional)</label>
              <textarea
                className="textarea"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Context for your doctor or future reference…"
              />
            </div>

            <label className="flex items-center gap-2 text-sm" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={autoProcess}
                onChange={(e) => setAutoProcess(e.target.checked)}
              />
              <span>
                Automatically run <strong>PyMuPDF / Tesseract OCR</strong>,{' '}
                <strong>AI Summarization</strong>, and index in <strong>FAISS</strong>
              </span>
            </label>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner" /> Processing…
                </>
              ) : (
                <>
                  <Upload size={16} /> Upload &amp; Process
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
