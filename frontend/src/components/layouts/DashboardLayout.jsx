import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity, CalendarDays, ClipboardList, FileText, LayoutDashboard,
  LogOut, Menu, Stethoscope, Users, X, Bell, HeartPulse, CalendarPlus,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Brand from '../Brand';

const menus = {
  patient: [
    ['Overview', '/patient', LayoutDashboard],
    ['Appointments', '/patient/appointments', CalendarDays],
    ['Queue tracking', '/patient/queue', Activity],
    ['Medical records', '/patient/records', FileText],
  ],
  doctor: [
    ['Overview', '/doctor', LayoutDashboard],
    ['Appointments', '/doctor/appointments', ClipboardList],
    ['Prescription', '/doctor/prescription', FileText],
    ['Schedule', '/doctor/schedule', CalendarDays],
    ['Patient queue', '/doctor/queue', Users],
    ['Profile', '/doctor/profile', HeartPulse],
  ],
  admin: [
    ['Overview', '/admin', LayoutDashboard],
    ['Doctors', '/admin/doctors', Stethoscope],
    ['Patients', '/admin/patients', Users],
    ['Appointments', '/admin/appointments', CalendarDays],
    ['Departments', '/admin/departments', ClipboardList],
    ['Reception booking', '/admin/reception', CalendarPlus],
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const items = menus[user?.role?.toLowerCase()] || [];
  const parts = (user?.name || '').split(' ');
  const shownName = /^dr\.?$/i.test(parts[0]) ? parts.slice(0, 2).join(' ') : parts[0];
  const leave = () => {
    logout();
    nav('/login');
  };

  return (
    <div className="min-h-screen bg-[#f7f8f4]">
      {open && (
        <button
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#e9ece5] bg-white px-5 py-6 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between">
          <Brand />
          <button className="lg:hidden" onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>

        <div className="mt-10 rounded-2xl bg-[#f1f5ef] p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-forest">
            <HeartPulse />
          </div>
          <p className="mt-3 text-sm font-bold">{user?.name}</p>
          <p className="text-xs capitalize text-[#829087]">{user?.role?.toLowerCase()} account</p>
        </div>

        <p className="mb-3 mt-8 px-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#a0aaa2]">
          Workspace
        </p>

        <nav className="flex-1 space-y-1">
          {items.map(([label, to, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${
                  isActive
                    ? 'bg-[#eaf1e9] text-forest'
                    : 'text-[#718078] hover:bg-[#f7f8f4] hover:text-forest'
                }`
              }
              onClick={() => setOpen(false)}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={leave}
          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[#9b6258] hover:bg-[#fbefed]"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-[#e9ece5] bg-white/90 px-5 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-xl p-2 text-forest lg:hidden" onClick={() => setOpen(true)}>
              <Menu />
            </button>
            <div>
              <p className="text-xs text-[#89938b]">MediCare workspace</p>
              <p className="text-sm font-bold">Welcome back, {shownName}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="relative rounded-xl bg-[#f4f6f1] p-2.5 text-forest">
              <Bell size={18} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-terracotta" />
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e7eee5] text-sm font-bold text-forest">
              {user?.name?.[0] || 'M'}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] p-5 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}