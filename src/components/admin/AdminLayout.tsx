import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  FolderTree,
  Settings,
  Users,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ADMIN_NAV = [
  { name: 'Resumen', path: '/admin', icon: LayoutDashboard, end: true },
  { name: 'Pedidos', path: '/admin/ordenes', icon: ShoppingBag, end: false },
  { name: 'Clientes', path: '/admin/clientes', icon: Users, end: false },
  { name: 'Productos', path: '/admin/productos', icon: Package, end: false },
  { name: 'Categorías', path: '/admin/categorias', icon: FolderTree, end: false },
  { name: 'Configuración', path: '/admin/configuracion', icon: Settings, end: false },
];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Lock background page scroll while mobile admin sidebar drawer is open
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebarOpen]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fbf8f9] text-sm font-bold text-gray-500">
        Cargando panel de administración...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#fbf8f9] flex flex-col lg:flex-row text-[#262124]">
      {/* Mobile Top Header */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-gray-200 px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 text-gray-800 hover:text-black rounded-lg"
            aria-label="Abrir menú admin"
          >
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <img src="/assets/logo-moldecito.webp" alt="Moldecito" className="h-8 w-auto" />
            <span className="font-extrabold text-sm uppercase tracking-wider text-[#262124]">
              Admin
            </span>
          </div>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-[#FBE4EE] text-[#d84e85]"
        >
          <span>Ver tienda</span>
          <ExternalLink size={13} />
        </Link>
      </div>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="fixed -inset-y-40 inset-x-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 bg-white shadow-[0_160px_0_0_#ffffff,0_25px_50px_-12px_rgba(0,0,0,0.25)] z-10 flex flex-col justify-between after:content-[''] after:absolute after:inset-x-0 after:top-full after:h-40 after:bg-white">
            <div className="flex-1 overflow-y-auto overscroll-contain p-6 pb-2 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <img src="/assets/logo-moldecito.webp" alt="Moldecito" className="h-8 w-auto" />
                  <img src="/assets/logo-text-moldecito.png" alt="moldecito" className="h-5 w-auto" />
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="p-1 text-gray-500 hover:text-black"
                >
                  <X size={20} />
                </button>
              </div>

              <nav className="space-y-1.5">
                {ADMIN_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition ${
                          isActive
                            ? 'bg-[#FBE4EE] text-[#d84e85]'
                            : 'text-gray-700 hover:bg-gray-100 hover:text-black'
                        }`
                      }
                    >
                      <Icon size={18} />
                      <span>{item.name}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="p-6 pt-4 border-t border-gray-100 space-y-2 bg-white">
              <div className="px-3 py-2 text-xs text-gray-500">
                Sesión: <strong className="text-gray-800">{user.email}</strong>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold text-red-600 hover:bg-red-50 transition"
              >
                <LogOut size={18} />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-gray-200/80 justify-between p-6">
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2">
              <img src="/assets/logo-moldecito.webp" alt="Moldecito" className="h-9 w-auto" />
              <div>
                <img src="/assets/logo-text-moldecito.png" alt="moldecito" className="h-5 w-auto" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#e06c9f] block mt-0.5">
                  Panel Admin
                </span>
              </div>
            </Link>
          </div>

          <nav className="space-y-1.5">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition ${
                      isActive
                        ? 'bg-[#FBE4EE] text-[#d84e85] shadow-2xs'
                        : 'text-gray-700 hover:bg-gray-100/80 hover:text-black'
                    }`
                  }
                >
                  <Icon size={18} strokeWidth={2} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-6 border-t border-gray-100">
          <Link
            to="/"
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-800 transition"
          >
            <span>Ver tienda pública</span>
            <ExternalLink size={14} />
          </Link>

          <div className="px-2 text-xs text-gray-500 truncate">
            {user.name} ({user.role})
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition"
          >
            <LogOut size={15} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
