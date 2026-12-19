import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  BarChart3,
  Cog,
  PackagePlus,
  Search,
  Truck,
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeAlertsCount: number;
  activeOrdersCount: number;
  onOpenBroadcast: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Network', shortLabel: 'Network', icon: Activity },
  { to: '/finder', label: 'Part Finder', shortLabel: 'Find', icon: Search },
  { to: '/inventory', label: 'List Stock', shortLabel: 'Stock', icon: PackagePlus },
  { to: '/orders', label: 'Dispatch', shortLabel: 'Dispatch', icon: Truck },
  { to: '/pilot', label: 'Pilot Stats', shortLabel: 'Pilot', icon: BarChart3 },
];

export default function Layout({
  children,
  activeAlertsCount,
  activeOrdersCount,
  onOpenBroadcast,
}: LayoutProps) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Industrial Header */}
      <header className="sticky top-0 z-40 bg-[#0F172A] text-white border-b border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <NavLink to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="h-9 w-9 rounded-lg bg-orange-600 flex items-center justify-center shadow-inner group-hover:bg-orange-500 transition-colors">
              <Cog className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-lg leading-none">
                  Spare<span className="text-orange-400">Link</span>
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Nagpur Live
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-none mt-0.5 hidden sm:block">
                MIDC Hingna · Butibori · MIHAN
              </p>
            </div>
          </NavLink>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.to === '/orders' && activeOrdersCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-emerald-500 px-1.5 py-0.2 text-[10px] font-mono font-bold text-slate-950">
                      {activeOrdersCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Urgent Quick CTA */}
          <div className="flex items-center gap-2">
            {activeAlertsCount > 0 && (
              <NavLink
                to="/"
                className="hidden lg:inline-flex items-center gap-1.5 rounded-lg bg-orange-500/15 border border-orange-500/40 px-2.5 py-1.5 text-xs font-medium text-orange-300 hover:bg-orange-500/25 transition-colors"
              >
                <span className="h-2 w-2 rounded-full bg-orange-500 animate-ping" />
                {activeAlertsCount} Line-Down
              </NavLink>
            )}
            <button
              onClick={onOpenBroadcast}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-500 active:scale-[0.98] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-all cursor-pointer"
            >
              <AlertOctagon className="h-4 w-4 shrink-0" />
              <span className="hidden xs:inline">Line-Down</span>
              <span>Alert</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 md:pb-10">
        {children}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200 bg-white py-5 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">SpareLink Nagpur</span>
            <span>·</span>
            <span>Hyperlocal Industrial Spare Parts Exchange (MIDC Hingna, Butibori, MIHAN)</span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px]">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100 text-slate-600">
              AI Recognition, OCR & Courier GPS: Simulated Prototype
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              Live Database Synced
            </span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-[#EA580C]' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {item.to === '/orders' && activeOrdersCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 h-4 min-w-4 px-1 rounded-full bg-emerald-500 text-[9px] font-mono font-bold text-white flex items-center justify-center">
                      {activeOrdersCount}
                    </span>
                  )}
                </div>
                <span>{item.shortLabel}</span>
                {isActive && (
                  <span className="absolute top-0 inset-x-4 h-0.5 bg-[#EA580C] rounded-b" />
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
