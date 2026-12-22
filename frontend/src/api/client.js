const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const TOKEN_KEY = 'mediconnect_access_token';
const REFRESH_KEY = 'mediconnect_refresh_token';
const DEMO_KEY = 'mediconnect_demo_mode';

export const DEMO_USER = {
  id: 'demo-patient-1',
  email: 'patient@mediconnect.demo',
  full_name: 'Aarav Mehta',
  role: 'patient',
  blood_group: 'O+',
  phone: '+91 98765 43210',
  is_active: true,
  created_at: new Date().toISOString(),
};

const INITIAL_DEMO_RECORDS = [
  {
    id: 'demo-rec-1',
    owner_id: DEMO_USER.id,
    title: 'Annual Blood Panel & HbA1c',
    category: 'lab_report',
    provider_name: 'Apollo Diagnostics',
    record_date: '2026-11-18',
    notes: 'Annual preventive health screening.',
    original_filename: 'apollo_cbc_hba1c_2026.pdf',
    content_type: 'application/pdf',
    file_size_bytes: 248120,
    storage_backend: 'local',
    status: 'summarized',
    ocr_engine: 'pymupdf',
    ai_provider_used: 'groq:llama-3.3-70b-versatile',
    is_indexed_for_rag: true,
    extracted_text:
      'Complete Blood Count (CBC) & Metabolic Panel\nPatient: Aarav Mehta | Date: 2026-11-18 | Lab: Apollo Diagnostics\nHemoglobin: 14.1 g/dL (Ref: 13.5-17.5)\nWBC Count: 6.4 x10^3/uL (Ref: 4.0-11.0)\nPlatelets: 245 x10^3/uL (Ref: 150-450)\nFasting Glucose: 108 mg/dL (Ref: 70-99) [HIGH]\nHbA1c: 5.9% (Ref: <5.7%) [ELEVATED]\nTotal Cholesterol: 194 mg/dL | LDL: 118 mg/dL | HDL: 46 mg/dL\nVitamin D (25-OH): 19 ng/mL (Ref: 30-100) [LOW]\nDoctor Note: Start Vitamin D3 60,000 IU weekly for 8 weeks. Recheck HbA1c & Vitamin D in 3 months.',
    ai_summary:
      'Blood counts and cholesterol are within healthy ranges. Fasting glucose (108 mg/dL) and HbA1c (5.9%) are mildly elevated in the prediabetes range. Vitamin D is low at 19 ng/mL. Weekly Vitamin D3 supplementation and lifestyle changes are recommended with a 3-month recheck.',
    ai_summary_structured: {
      overview:
        'Preventive blood panel shows healthy blood counts and lipids, mildly elevated glycemic markers (prediabetes range), and Vitamin D deficiency.',
      key_findings: [
        'Hemoglobin 14.1 g/dL, WBC 6.4, Platelets 245 — all normal.',
        'Total Cholesterol 194 mg/dL, LDL 118 mg/dL — acceptable.',
      ],
      medications: ['Cholecalciferol (Vitamin D3) 60,000 IU once weekly for 8 weeks'],
      abnormal_values: [
        'Fasting Glucose: 108 mg/dL (High; ref 70-99)',
        'HbA1c: 5.9% (Elevated; ref <5.7%)',
        'Vitamin D (25-OH): 19 ng/mL (Low; ref 30-100)',
      ],
      recommended_actions: [
        'Increase regular physical activity and limit refined carbs.',
        'Repeat HbA1c and Vitamin D labs in 3 months.',
      ],
      disclaimer:
        'AI-generated summary for informational purposes only. Always consult a licensed physician.',
    },
    created_at: '2026-11-18T09:30:00Z',
    updated_at: '2026-11-18T09:32:00Z',
  },
  {
    id: 'demo-rec-2',
    owner_id: DEMO_USER.id,
    title: 'Seasonal Allergy Prescription',
    category: 'prescription',
    provider_name: 'Fortis Clinic',
    record_date: '2026-12-04',
    notes: 'Follow up if symptoms persist beyond 2 weeks.',
    original_filename: 'fortis_prescription_dec2026.png',
    content_type: 'image/png',
    file_size_bytes: 142880,
    storage_backend: 'local',
    status: 'summarized',
    ocr_engine: 'tesseract',
    ai_provider_used: 'groq:llama-3.3-70b-versatile',
    is_indexed_for_rag: true,
    extracted_text:
      'Outpatient Prescription — Fortis Clinic\nPatient: Aarav Mehta | Date: 2026-12-04 | Physician: Dr. Priya Sharma\nChief Complaint: Seasonal allergic rhinitis & mild dry cough\nMedications:\n1. Cetirizine 10 mg — 1 tablet at bedtime for 7 days\n2. Fluticasone Nasal Spray 50 mcg — 2 sprays each nostril once daily for 14 days\n3. Continue Vitamin D3 60,000 IU weekly\nAdvice: Warm saline gargles, hydrate well, avoid dust exposure.',
    ai_summary:
      'Short-term outpatient regimen for seasonal allergic rhinitis and mild dry cough: Cetirizine 10 mg (7 days) and Fluticasone nasal spray (14 days), while continuing weekly Vitamin D3.',
    ai_summary_structured: {
      overview: 'Outpatient treatment plan for seasonal allergic rhinitis and mild dry cough.',
      key_findings: ['Diagnosis: Seasonal allergic rhinitis with mild dry cough.'],
      medications: [
        'Cetirizine 10 mg — once at bedtime for 7 days',
        'Fluticasone Nasal Spray 50 mcg — 2 sprays per nostril daily for 14 days',
        'Vitamin D3 60,000 IU — continue weekly',
      ],
      abnormal_values: [],
      recommended_actions: [
        'Warm saline gargles and adequate hydration.',
        'Follow up if fever or shortness of breath develops.',
      ],
      disclaimer:
        'AI-generated summary for informational purposes only. Always consult a licensed physician.',
    },
    created_at: '2026-12-04T14:15:00Z',
    updated_at: '2026-12-04T14:16:00Z',
  },
];

let demoRecords = [...INITIAL_DEMO_RECORDS];
let demoShares = [];
let demoLogs = [
  {
    id: 'log-1',
    user_email: DEMO_USER.email,
    action: 'RECORD_SUMMARIZE',
    resource_type: 'medical_record',
    resource_id: 'demo-rec-2',
    details: 'Provider: groq:llama-3.3-70b-versatile',
    ip_address: '127.0.0.1',
    created_at: '2026-12-04T14:16:00Z',
  },
  {
    id: 'log-2',
    user_email: DEMO_USER.email,
    action: 'RECORD_UPLOAD',
    resource_type: 'medical_record',
    resource_id: 'demo-rec-1',
    details: "Uploaded 'Annual Blood Panel & HbA1c'",
    ip_address: '127.0.0.1',
    created_at: '2026-11-18T09:30:00Z',
  },
];

export function isDemoMode() {
  return localStorage.getItem(DEMO_KEY) === 'true';
}

export function setDemoMode(enabled) {
  if (enabled) localStorage.setItem(DEMO_KEY, 'true');
  else localStorage.removeItem(DEMO_KEY);
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function storeTokens(accessToken, refreshToken) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(DEMO_KEY);
}

// Minimal SVG-based QR preview for offline frontend demo mode only
// (Real backend uses Python qrcode PNG generator!)
function makeDemoQrDataUri(label) {
  const safe = encodeURIComponent(label.slice(0, 12));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
    <rect width="180" height="180" fill="#ffffff"/>
    <rect x="14" y="14" width="46" height="46" fill="#0f172a"/><rect x="22" y="22" width="30" height="30" fill="#fff"/><rect x="29" y="29" width="16" height="16" fill="#0f172a"/>
    <rect x="120" y="14" width="46" height="46" fill="#0f172a"/><rect x="128" y="22" width="30" height="30" fill="#fff"/><rect x="135" y="29" width="16" height="16" fill="#0f172a"/>
    <rect x="14" y="120" width="46" height="46" fill="#0f172a"/><rect x="22" y="128" width="30" height="30" fill="#fff"/><rect x="29" y="135" width="16" height="16" fill="#0f172a"/>
    <g fill="#0f172a">
      <rect x="74" y="20" width="10" height="10"/><rect x="94" y="20" width="10" height="10"/>
      <rect x="74" y="40" width="20" height="10"/><rect x="104" y="40" width="10" height="10"/>
      <rect x="20" y="74" width="14" height="10"/><rect x="44" y="74" width="22" height="10"/>
      <rect x="76" y="74" width="14" height="14"/><rect x="100" y="74" width="20" height="10"/>
      <rect x="130" y="74" width="24" height="10"/><rect x="28" y="96" width="30" height="10"/>
      <rect x="70" y="98" width="24" height="12"/><rect x="104" y="96" width="18" height="14"/>
      <rect x="134" y="98" width="22" height="22"/><rect x="74" y="124" width="14" height="14"/>
      <rect x="96" y="124" width="28" height="12"/><rect x="74" y="148" width="26" height="12"/>
      <rect x="114" y="144" width="18" height="16"/><rect x="142" y="144" width="18" height="16"/>
    </g>
    <text x="90" y="176" text-anchor="middle" font-size="8" fill="#0d9488" font-family="sans-serif">DEMO QR (${safe})</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error(
      `Cannot reach FastAPI backend at ${API_BASE}. Start the backend server or use "Explore Demo Mode".`
    );
  }

  if (res.status === 204) return null;
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    throw new Error((data && data.detail) || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  baseUrl: API_BASE,

  // Auth
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: async () => (isDemoMode() ? DEMO_USER : request('/auth/me')),
  googleOAuthUrl: () => request('/auth/oauth/google/login'),

  // Dashboard & Records
  dashboard: async () => {
    if (isDemoMode()) {
      const activeShares = demoShares.filter((s) => !s.is_revoked).length;
      const totalViews = demoShares.reduce((sum, s) => sum + s.view_count, 0);
      return {
        total_records: demoRecords.length,
        summarized_records: demoRecords.filter((r) => r.ai_summary).length,
        indexed_records: demoRecords.filter((r) => r.is_indexed_for_rag).length,
        active_shares: activeShares,
        total_share_views: totalViews,
        recent_records: demoRecords.slice(0, 5),
      };
    }
    return request('/records/dashboard');
  },

  listRecords: async (search = '', category = '') => {
    if (isDemoMode()) {
      return demoRecords.filter((r) => {
        const matchCat = !category || r.category === category;
        const t = search.toLowerCase();
        const matchSearch =
          !t ||
          r.title.toLowerCase().includes(t) ||
          (r.provider_name || '').toLowerCase().includes(t) ||
          (r.ai_summary || '').toLowerCase().includes(t);
        return matchCat && matchSearch;
      });
    }
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    const qs = params.toString();
    return request(`/records${qs ? `?${qs}` : ''}`);
  },

  uploadRecord: async (formData) => {
    if (isDemoMode()) {
      const file = formData.get('file');
      const title = formData.get('title') || 'Uploaded Record';
      const newRec = {
        id: `demo-rec-${Date.now()}`,
        owner_id: DEMO_USER.id,
        title,
        category: formData.get('category') || 'lab_report',
        provider_name: formData.get('provider_name') || 'Uploaded Locally',
        record_date: formData.get('record_date') || new Date().toISOString().slice(0, 10),
        notes: formData.get('notes') || '',
        original_filename: file ? file.name : 'document.pdf',
        content_type: file ? file.type : 'application/pdf',
        file_size_bytes: file ? file.size : 1024,
        storage_backend: 'local',
        status: 'summarized',
        ocr_engine: 'demo-ocr',
        ai_provider_used: 'offline-demo',
        is_indexed_for_rag: true,
        extracted_text: `Demo OCR preview for "${title}" (${file ? file.name : 'file'}).\nConnect the FastAPI backend to run real PyMuPDF / Tesseract OCR extraction.`,
        ai_summary: `Demo summary for "${title}". Start the FastAPI backend with Groq or OpenAI key for live AI summarization.`,
        ai_summary_structured: {
          overview: `Uploaded "${title}" in offline demo mode.`,
          key_findings: ['File captured in browser preview state.'],
          medications: [],
          abnormal_values: [],
          recommended_actions: ['Run the FastAPI backend to enable real OCR and LLM summaries.'],
          disclaimer: 'Demo preview mode — not clinical advice.',
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoRecords = [newRec, ...demoRecords];
      demoLogs = [
        {
          id: `log-${Date.now()}`,
          user_email: DEMO_USER.email,
          action: 'RECORD_UPLOAD',
          resource_type: 'medical_record',
          resource_id: newRec.id,
          details: `Uploaded '${newRec.title}' (demo mode)`,
          ip_address: '127.0.0.1',
          created_at: new Date().toISOString(),
        },
        ...demoLogs,
      ];
      return newRec;
    }
    return request('/records/upload', { method: 'POST', body: formData });
  },

  runOcr: async (recordId) => {
    if (isDemoMode()) return demoRecords.find((r) => r.id === recordId);
    return request(`/records/${recordId}/ocr`, { method: 'POST' });
  },

  summarizeRecord: async (recordId, provider) => {
    if (isDemoMode()) return demoRecords.find((r) => r.id === recordId);
    return request(`/records/${recordId}/summarize`, {
      method: 'POST',
      body: JSON.stringify(provider ? { provider } : {}),
    });
  },

  deleteRecord: async (recordId) => {
    if (isDemoMode()) {
      demoRecords = demoRecords.filter((r) => r.id !== recordId);
      return null;
    }
    return request(`/records/${recordId}`, { method: 'DELETE' });
  },

  downloadRecord: async (record) => {
    if (isDemoMode()) {
      const blob = new Blob([record.extracted_text || record.title], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${record.original_filename}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/records/${record.id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = record.original_filename || 'record';
    a.click();
    URL.revokeObjectURL(url);
  },

  // RAG
  reindexRag: async () => {
    if (isDemoMode()) return { indexed_records: demoRecords.length, vector_backend: 'demo-faiss' };
    return request('/rag/index', { method: 'POST' });
  },

  queryRag: async (question, recordIds = null) => {
    if (isDemoMode()) {
      const q = question.toLowerCase();
      const matched = demoRecords.filter((r) => {
        const hay = `${r.title} ${r.ai_summary} ${r.extracted_text}`.toLowerCase();
        return q.split(/\s+/).some((w) => w.length > 2 && hay.includes(w));
      });
      const sources = (matched.length ? matched : demoRecords).slice(0, 2).map((r) => ({
        record_id: r.id,
        title: r.title,
        snippet: (r.ai_summary || r.extracted_text || '').slice(0, 220),
        score: 0.88,
      }));
      return {
        answer:
          `Based on your ${sources.length} matched record(s) (Demo RAG Preview):\n\n` +
          sources.map((s) => `• ${s.title}: ${s.snippet}`).join('\n\n') +
          `\n\nStart the FastAPI backend with GROQ_API_KEY or OPENAI_API_KEY for full LangChain + FAISS retrieval-augmented answers.`,
        sources,
        provider: 'demo-rag',
        indexed_records: demoRecords.length,
      };
    }
    return request('/rag/query', {
      method: 'POST',
      body: JSON.stringify({ question, record_ids: recordIds, top_k: 4 }),
    });
  },

  // Shares
  createShare: async (payload) => {
    if (isDemoMode()) {
      const rec = demoRecords.find((r) => r.id === payload.record_id) || demoRecords[0];
      const token = `demo-${Math.random().toString(36).slice(2, 12)}`;
      const shareUrl = `${window.location.origin}/shared/${token}`;
      const share = {
        id: `share-${Date.now()}`,
        record_id: rec.id,
        record_title: rec.title,
        token,
        label: payload.label || 'Doctor Visit',
        share_url: shareUrl,
        qr_code_base64: makeDemoQrDataUri(token),
        expires_at: new Date(Date.now() + payload.expires_in_hours * 3600000).toISOString(),
        max_views: payload.max_views,
        view_count: 0,
        is_revoked: false,
        include_ai_summary: payload.include_ai_summary,
        include_extracted_text: payload.include_extracted_text,
        created_at: new Date().toISOString(),
      };
      demoShares = [share, ...demoShares];
      return share;
    }
    return request('/share', { method: 'POST', body: JSON.stringify(payload) });
  },

  listShares: async () => {
    if (isDemoMode()) return demoShares;
    return request('/share');
  },

  revokeShare: async (shareId) => {
    if (isDemoMode()) {
      demoShares = demoShares.map((s) => (s.id === shareId ? { ...s, is_revoked: true } : s));
      return demoShares.find((s) => s.id === shareId);
    }
    return request(`/share/${shareId}/revoke`, { method: 'POST' });
  },

  viewPublicShare: async (token) => {
    if (isDemoMode() || token.startsWith('demo-')) {
      const share = demoShares.find((s) => s.token === token);
      if (share && share.is_revoked) throw new Error('This share link has been revoked');
      const rec =
        (share && demoRecords.find((r) => r.id === share.record_id)) || demoRecords[0];
      if (share) share.view_count += 1;
      return {
        title: rec.title,
        category: rec.category,
        provider_name: rec.provider_name,
        record_date: rec.record_date,
        original_filename: rec.original_filename,
        content_type: rec.content_type,
        patient_name: DEMO_USER.full_name,
        ai_summary: rec.ai_summary,
        ai_summary_structured: rec.ai_summary_structured,
        extracted_text: rec.extracted_text,
        expires_at:
          (share && share.expires_at) || new Date(Date.now() + 86400000).toISOString(),
        views_remaining: share ? Math.max(0, share.max_views - share.view_count) : 9,
        label: (share && share.label) || 'Demo Shared Consultation',
      };
    }
    return request(`/share/public/${token}`);
  },

  // Audit
  listAuditLogs: async () => {
    if (isDemoMode()) return demoLogs;
    return request('/admin/audit-logs');
  },
};
