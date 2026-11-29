import React, { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { Lock, Mail, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminLoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@moldecito.com.ar');
  const [password, setPassword] = useState('moldecito2026');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Credenciales incorrectas');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fbf8f9] flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-3">
          <Link to="/" className="inline-flex items-center justify-center gap-2">
            <img src="/assets/logo-moldecito.webp" alt="Moldecito" className="h-11 w-auto" />
            <img src="/assets/logo-text-moldecito.png" alt="moldecito" className="h-7 w-auto" />
          </Link>
          <div>
            <span className="text-xs font-extrabold tracking-[0.22em] text-[#e06c9f] uppercase block">
              Gestión Interna
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#262124] mt-1">
              Panel de Administración
            </h1>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-7 sm:p-8 shadow-sm border border-[#F49BC2]/25 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm font-semibold text-red-700 text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-1.5">
                Email de Administrador
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@moldecito.com.ar"
                  className="w-full pl-10 pr-4 py-3.5 text-base rounded-xl border border-gray-300 focus:outline-none focus:border-black"
                />
                <Mail size={18} className="absolute left-3.5 top-4 text-gray-400" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-800 mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3.5 text-base rounded-xl border border-gray-300 focus:outline-none focus:border-black"
                />
                <Lock size={18} className="absolute left-3.5 top-4 text-gray-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-[#151515] hover:bg-black disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold uppercase tracking-[0.16em] rounded-full transition flex items-center justify-center gap-2 shadow-xs"
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Ingresando...</span>
                </>
              ) : (
                <span>Ingresar al Panel</span>
              )}
            </button>
          </form>

          <div className="p-3.5 rounded-2xl bg-[#FBE4EE]/60 border border-[#F49BC2]/30 text-xs text-gray-700 space-y-1">
            <div className="font-extrabold text-[#d84e85] uppercase tracking-wider">
              Acceso de prueba pre-cargado:
            </div>
            <div>
              <strong>Email:</strong> admin@moldecito.com.ar
            </div>
            <div>
              <strong>Clave:</strong> moldecito2026
            </div>
          </div>
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-600 hover:text-black transition"
          >
            <ArrowLeft size={16} />
            <span>Volver a la tienda pública</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
