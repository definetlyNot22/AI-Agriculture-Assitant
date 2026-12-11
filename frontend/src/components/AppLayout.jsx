import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Sprout,
  LayoutDashboard,
  ScanSearch,
  Wheat,
  CloudSun,
  MessageSquareText,
  History,
  UserCircle,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Farmer Dashboard', icon: LayoutDashboard },
  { to: '/disease-detection', label: 'Disease Detection', icon: ScanSearch },
  { to: '/crop-recommendation', label: 'Crop Recommendation', icon: Wheat },
  { to: '/weather', label: 'Weather Advisory', icon: CloudSun },
  { to: '/chatbot', label: 'AI Farming Chat', icon: MessageSquareText },
  { to: '/history', label: 'History & Reports', icon: History },
  { to: '/profile', label: 'User Profile', icon: UserCircle },
];

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
      isActive
        ? 'bg-agri-700 text-white shadow-sm'
        : 'text-slate-600 hover:bg-agri-50 hover:text-agri-800'
    }`;

  return (
    <div className="min-h-screen bg-agri-50/50 flex flex-col lg:flex-row">
      {/* Mobile Top Navbar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-emerald-100 px-4 py-3 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2 text-agri-800 font-bold">
          <div className="h-8 w-8 rounded-lg bg-agri-700 text-white flex items-center justify-center">
            <Sprout className="h-5 w-5" />
          </div>
          <span>SmartAgri AI</span>
        </Link>
        <button
          onClick={() => setSidebarOpen((v) => !v)}
          className="p-2 rounded-lg text-slate-600 hover:bg-agri-50"
          aria-label="Toggle navigation"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-68 bg-white border-r border-emerald-100 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 overflow-y-auto">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-agri-900 font-extrabold text-lg mb-6"
          >
            <div className="h-9 w-9 rounded-xl bg-agri-700 text-white flex items-center justify-center shadow-sm">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <span className="block leading-tight">SmartAgri</span>
              <span className="block text-[11px] font-medium text-agri-600">
                AI Decision Assistant
              </span>
            </div>
          </Link>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={navLinkClass}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-emerald-100 bg-agri-50/40">
          <div className="mb-3 px-2">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {user?.full_name || 'Farmer'}
            </p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            {user?.location && (
              <p className="text-xs text-agri-700 mt-0.5 truncate">{user.location}</p>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-red-700 hover:bg-red-50 transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
