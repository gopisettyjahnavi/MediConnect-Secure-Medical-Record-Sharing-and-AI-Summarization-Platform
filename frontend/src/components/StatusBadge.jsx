import React from 'react';

const STATUS_MAP = {
  uploaded: { label: 'Uploaded', cls: 'badge-slate' },
  ocr_completed: { label: 'OCR Done', cls: 'badge-blue' },
  summarized: { label: 'AI Summarized', cls: 'badge-green' },
  failed: { label: 'Failed', cls: 'badge-red' },
};

const CATEGORY_MAP = {
  lab_report: { label: 'Lab Report', cls: 'badge-teal' },
  prescription: { label: 'Prescription', cls: 'badge-blue' },
  imaging: { label: 'Imaging', cls: 'badge-amber' },
  discharge_summary: { label: 'Discharge', cls: 'badge-slate' },
  vaccination: { label: 'Vaccination', cls: 'badge-green' },
  other: { label: 'Other', cls: 'badge-slate' },
};

export function StatusBadge({ status }) {
  const meta = STATUS_MAP[status] || { label: status || 'Unknown', cls: 'badge-slate' };
  return <span className={`badge ${meta.cls}`}>{meta.label}</span>;
}

export function CategoryBadge({ category }) {
  const meta = CATEGORY_MAP[category] || { label: category || 'Other', cls: 'badge-slate' };
  return <span className={`badge ${meta.cls}`}>{meta.label}</span>;
}

export function RoleBadge({ role }) {
  const map = {
    patient: 'badge-teal',
    doctor: 'badge-blue',
    admin: 'badge-amber',
  };
  return <span className={`badge ${map[role] || 'badge-slate'}`}>{role}</span>;
}
