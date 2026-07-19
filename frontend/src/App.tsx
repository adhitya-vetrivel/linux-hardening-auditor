import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Shield, LayoutDashboard, Upload, History, FileText } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import UploadPage from './pages/UploadPage';
import AuditDetailPage from './pages/AuditDetailPage';
import HistoryPage from './pages/HistoryPage';

function Sidebar() {
  const links = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/upload', icon: Upload, label: 'New Audit' },
    { to: '/history', icon: History, label: 'Audit History' },
  ];

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-dark-900 border-r border-dark-700 flex flex-col z-50">
      <div className="p-6 border-b border-dark-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-cyber-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyber-600/30">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Hardening</h1>
            <p className="text-xs text-dark-400">Linux Auditor</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                isActive
                  ? 'bg-cyber-600/10 text-cyber-400 border border-cyber-600/20'
                  : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800'
              }`
            }
          >
            <link.icon className="w-5 h-5" />
            <span className="font-medium">{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-dark-700">
        <div className="card-hover p-4 text-center">
          <FileText className="w-8 h-8 text-cyber-500 mx-auto mb-2" />
          <p className="text-xs text-dark-400">Analyze Linux configs</p>
          <p className="text-xs text-dark-500">No system modifications</p>
        </div>
      </div>
    </aside>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-dark-950">
        <Sidebar />
        <main className="ml-64 p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/audit/:id" element={<AuditDetailPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
