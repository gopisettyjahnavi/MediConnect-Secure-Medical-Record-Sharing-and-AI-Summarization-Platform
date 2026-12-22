import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'patient',
    blood_group: '',
    specialization: '',
    phone: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        role: form.role,
        phone: form.phone || null,
        blood_group: form.role === 'patient' ? form.blood_group || null : null,
        specialization: form.role === 'doctor' ? form.specialization || null : null,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
          <h1 style={{ fontSize: '2.1rem', fontWeight: 800, lineHeight: 1.18 }}>
            Create your secure health vault.
          </h1>
          <p style={{ color: '#cbd5e1', marginTop: 14, maxWidth: 420 }}>
            Patients manage and share records via QR codes. Doctors review shared summaries
            with full audit trails.
          </p>
        </div>
        <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
          Passwords are hashed with bcrypt and protected by JWT tokens.
        </div>
      </div>

      <div className="auth-panel">
        <div className="card card-pad-lg auth-card">
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Create Account</h2>
          <p className="text-sm text-muted mt-1 mb-6">Get started in under a minute</p>

          {error && <div className="alert alert-error mb-4">{error}</div>}

          <form onSubmit={handleSubmit} className="flex-col gap-3">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="input"
                value={form.full_name}
                onChange={update('full_name')}
                placeholder="Aarav Mehta"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password (min 8 characters)</label>
              <input
                className="input"
                type="password"
                minLength={8}
                value={form.password}
                onChange={update('password')}
                required
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="select" value={form.role} onChange={update('role')}>
                  <option value="patient">Patient</option>
                  <option value="doctor">Doctor</option>
                </select>
              </div>
              {form.role === 'patient' ? (
                <div className="form-group">
                  <label className="form-label">Blood Group</label>
                  <input
                    className="input"
                    value={form.blood_group}
                    onChange={update('blood_group')}
                    placeholder="O+"
                  />
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Specialization</label>
                  <input
                    className="input"
                    value={form.specialization}
                    onChange={update('specialization')}
                    placeholder="Cardiology"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block mt-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner" /> Creating…
                </>
              ) : (
                <>
                  <UserPlus size={16} /> Create Account
                </>
              )}
            </button>
          </form>

          <p className="text-sm text-secondary mt-4" style={{ textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
