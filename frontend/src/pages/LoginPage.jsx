import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, LogIn, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, enterDemoMode } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('patient@mediconnect.demo');
  const [password, setPassword] = useState('Patient@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    setError('');
    try {
      const { auth_url } = await api.googleOAuthUrl();
      window.location.href = auth_url;
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="flex items-center gap-2">
          <div className="brand-icon">
            <Activity size={20} />
          </div>
          <span style={{ fontWeight: 800, fontSize: '1.2rem' }}>MediConnect</span>
        </div>

        <div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, lineHeight: 1.18 }}>
            Secure health records powered by AI &amp; RAG.
          </h1>
          <p style={{ color: '#cbd5e1', marginTop: 14, maxWidth: 420 }}>
            Upload reports, extract text with OCR, generate clinical summaries with Groq or
            OpenAI, and share safely via expiring QR codes.
          </p>
          <div className="flex-col gap-3 mt-6" style={{ maxWidth: 400 }}>
            <div className="flex items-center gap-3 text-sm">
              <ShieldCheck size={18} color="#5eead4" />
              <span>JWT + OAuth 2.0 + Role-Based Access Control</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Sparkles size={18} color="#5eead4" />
              <span>LangChain + FAISS Semantic Medical Q&amp;A</span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
          Demo credentials pre-filled for local FastAPI backend.
        </div>
      </div>

      <div className="auth-panel">
        <div className="card card-pad-lg auth-card">
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Sign in to MediConnect</h2>
          <p className="text-sm text-muted mt-1 mb-6">
            Access your encrypted medical record vault
          </p>

          {error && <div className="alert alert-error mb-4">{error}</div>}

          <form onSubmit={handleSubmit} className="flex-col gap-4">
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" /> Signing in…
                </>
              ) : (
                <>
                  <LogIn size={16} /> Sign In
                </>
              )}
            </button>
          </form>

          <div className="flex-col gap-2 mt-4">
            <button
              type="button"
              className="btn btn-secondary btn-block"
              onClick={handleGoogleOAuth}
            >
              Continue with Google (OAuth 2.0)
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-block"
              style={{ border: '1px dashed var(--border-strong)' }}
              onClick={handleDemo}
            >
              <Sparkles size={15} color="#0d9488" /> Explore Offline Demo Mode
            </button>
          </div>

          <p className="text-xs text-muted mt-4" style={{ textAlign: 'center' }}>
            Demo doctor: <code>doctor@mediconnect.demo</code> / <code>Doctor@123</code>
          </p>

          <p className="text-sm text-secondary mt-4" style={{ textAlign: 'center' }}>
            New to MediConnect?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
