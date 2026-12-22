import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pill,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { CategoryBadge } from '../components/StatusBadge';

export default function SharedViewPage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchShared() {
      try {
        const res = await api.viewPublicShare(token);
        setData(res);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchShared();
  }, [token]);

  const s = data?.ai_summary_structured || {};

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '32px 16px' }}>
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="flex items-center justify-between mb-6 wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="brand-icon" style={{ width: 34, height: 34 }}>
              <Activity size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800 }}>MediConnect</div>
              <div className="text-xs text-muted">Secure Read-Only Shared Medical Record</div>
            </div>
          </div>
          <span className="badge badge-green">
            <ShieldCheck size={12} /> Verified QR Link
          </span>
        </div>

        {loading && (
          <div className="card card-pad-lg flex items-center gap-3">
            <div className="spinner spinner-dark" />
            <span>Verifying access token…</span>
          </div>
        )}

        {error && (
          <div className="card card-pad-lg">
            <div className="alert alert-error">{error}</div>
          </div>
        )}

        {data && (
          <div className="flex-col gap-4">
            <div className="card card-pad-lg">
              <div className="flex items-center gap-2 wrap mb-2">
                <CategoryBadge category={data.category} />
                {data.label && <span className="badge badge-slate">{data.label}</span>}
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{data.title}</h1>
              <p className="text-sm text-secondary mt-1">
                Patient: <strong>{data.patient_name}</strong> · Provider:{' '}
                {data.provider_name || 'N/A'} · Date: {data.record_date || 'N/A'}
              </p>
              <div className="flex items-center gap-4 text-xs text-muted mt-3 wrap">
                <span className="flex items-center gap-1">
                  <Clock size={13} /> Expires {new Date(data.expires_at).toLocaleString()}
                </span>
                <span>Views remaining: {data.views_remaining}</span>
              </div>
            </div>

            {data.ai_summary && (
              <div className="card card-pad-lg flex-col gap-4">
                <div className="flex items-center gap-2 font-bold">
                  <Sparkles size={18} color="#0d9488" /> AI Clinical Summary
                </div>
                <p className="text-sm">{s.overview || data.ai_summary}</p>

                {s.abnormal_values?.length > 0 && (
                  <div className="alert alert-error" style={{ flexDirection: 'column', gap: 6 }}>
                    <div className="flex items-center gap-2 font-semibold">
                      <AlertTriangle size={15} /> Flagged Values
                    </div>
                    <ul style={{ paddingLeft: 18 }}>
                      {s.abnormal_values.map((v, i) => (
                        <li key={i}>{v}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {s.medications?.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-sm mb-2">
                      <Pill size={15} color="#0284c7" /> Medications
                    </div>
                    <ul style={{ paddingLeft: 18 }} className="text-sm flex-col gap-1">
                      {s.medications.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {s.recommended_actions?.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-sm mb-2">
                      <CheckCircle2 size={15} color="#059669" /> Recommended Actions
                    </div>
                    <ul style={{ paddingLeft: 18 }} className="text-sm flex-col gap-1">
                      {s.recommended_actions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {data.extracted_text && (
              <div className="card card-pad-lg">
                <div className="font-bold mb-2">Extracted Document Text</div>
                <pre className="code-box">{data.extracted_text}</pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
