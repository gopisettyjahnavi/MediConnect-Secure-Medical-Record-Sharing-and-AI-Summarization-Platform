import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  FileScan,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const FEATURES = [
  {
    icon: FileScan,
    title: 'PyMuPDF & Tesseract OCR',
    desc: 'Upload lab reports, prescriptions, and scanned PDFs. Text is extracted automatically for search and analysis.',
  },
  {
    icon: Sparkles,
    title: 'AI Clinical Summarization',
    desc: 'Groq / OpenAI LLM turns complex reports into clear overviews, abnormal value alerts, medications, and next steps.',
  },
  {
    icon: Bot,
    title: 'LangChain + FAISS RAG',
    desc: 'Ask natural-language questions across your entire medical history and receive source-cited answers.',
  },
  {
    icon: QrCode,
    title: 'Expiring QR Code Sharing',
    desc: 'Generate time-limited, view-capped, revocable QR links for instant doctor consultations.',
  },
  {
    icon: Lock,
    title: 'JWT, OAuth 2.0 & RBAC',
    desc: 'Role-based access control for Patients, Doctors, and Admins backed by encrypted JWT sessions.',
  },
  {
    icon: ShieldCheck,
    title: 'Full Security Audit Logs',
    desc: 'Every upload, summary, download, and QR share view is recorded for complete transparency.',
  },
];

export default function LandingPage() {
  return (
    <div>
      <nav className="landing-nav">
        <div
          className="container flex items-center justify-between"
          style={{ height: 68 }}
        >
          <div className="flex items-center gap-2">
            <div className="brand-icon" style={{ width: 34, height: 34 }}>
              <Activity size={18} />
            </div>
            <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>MediConnect</span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn btn-ghost">
              Sign In
            </Link>
            <Link to="/register" className="btn btn-primary">
              Get Started <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </nav>

      <section className="landing-hero">
        <div className="container" style={{ maxWidth: 880, textAlign: 'center' }}>
          <div className="pill mb-4">
            <ShieldCheck size={14} /> Secure Medical Record Sharing &amp; AI Summarization
          </div>
          <h1 className="hero-title">
            Your medical records, <span>summarized &amp; shared</span> securely in seconds.
          </h1>
          <p
            className="text-secondary mt-4"
            style={{ fontSize: '1.08rem', maxWidth: 660, margin: '18px auto 0' }}
          >
            Built with React, FastAPI, PostgreSQL, SQLAlchemy, PyMuPDF/Tesseract OCR,
            Groq/OpenAI summarization, LangChain + FAISS RAG, and expiring QR sharing.
          </p>
          <div
            className="flex items-center justify-between gap-3 wrap mt-6"
            style={{ justifyContent: 'center' }}
          >
            <Link to="/register" className="btn btn-primary btn-lg">
              Create Free Account <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="btn btn-secondary btn-lg">
              Sign In / Demo Mode
            </Link>
          </div>
        </div>
      </section>

      <section style={{ padding: '60px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800 }}>
              End-to-End Healthcare Record Platform
            </h2>
            <p className="text-muted mt-1">
              Everything patients and doctors need in one secure workspace.
            </p>
          </div>

          <div className="grid-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div className="card card-pad" key={title}>
                <div
                  className="stat-icon mb-4"
                  style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                >
                  <Icon size={22} />
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{title}</h3>
                <p className="text-sm text-secondary mt-2">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer
        style={{
          borderTop: '1px solid var(--border)',
          background: '#fff',
          padding: '22px 0',
          textAlign: 'center',
        }}
      >
        <div className="container text-xs text-muted">
          MediConnect · React · FastAPI · PostgreSQL · SQLAlchemy · LangChain · FAISS ·
          Tesseract OCR · PyMuPDF · QR Code Sharing
        </div>
      </footer>
    </div>
  );
}
