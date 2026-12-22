import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        className="flex items-center justify-between"
        style={{ minHeight: '100vh', justifyContent: 'center', gap: 12 }}
      >
        <div className="spinner spinner-dark" style={{ width: 24, height: 24 }} />
        <span className="text-secondary text-sm">Loading MediConnect…</span>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return children;
}
