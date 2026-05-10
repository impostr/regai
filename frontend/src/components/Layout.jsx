import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Shield, FileText, CheckSquare,
  AlertTriangle, ClipboardList, Activity
} from 'lucide-react';

const NAV = [
  { to: '/',            icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/anonymise',   icon: Shield,           label: 'Anonymise' },
  { to: '/summarise',   icon: FileText,         label: 'Summarise' },
  { to: '/completeness',icon: CheckSquare,      label: 'Completeness' },
  { to: '/classify',    icon: AlertTriangle,    label: 'Classify SAE' },
  { to: '/inspect',     icon: ClipboardList,    label: 'Inspect' },
];

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 bg-white border-r border-slate-100 flex flex-col">
        {/* Logo */}
        <div className="px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-sm">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-slate-900 text-base leading-none">RegAI</span>
              <p className="text-[10px] text-slate-400 mt-0.5">CDSCO Regulatory Platform</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-brand-600' : 'text-slate-400'}`} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-slate-100">
          <div className="text-[10px] text-slate-400 text-center">
            <p>CDSCO-IndiaAI Hackathon</p>
            <p className="mt-0.5">GPT-4o Powered</p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
