import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { UtensilsCrossed, ShieldAlert, Store, User, QrCode, Globe, ChevronDown, Check } from 'lucide-react';

export const Header: React.FC = () => {
  const { role, setRole, businesses, activeBusinessId, setActiveBusinessId, currentLanguage, setCurrentLanguage } = useApp();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const activeBusiness = businesses.find(b => b.id === activeBusinessId) || businesses[0];

  const languages = [
    { code: 'en', label: 'English' },
    { code: 'am', label: 'አማርኛ (Amharic)' },
    { code: 'om', label: 'Afaan Oromo' }
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#08261B] text-[#FAF9F5] shadow-lg border-b border-[#0F3D2E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        
        {/* Brand Logo & Tagline */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setRole('visitor')}>
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#15803D] to-[#22C55E] flex items-center justify-center shadow-md">
            <UtensilsCrossed className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-wider bg-gradient-to-r from-white via-[#FAF9F5] to-[#F5B82E] bg-clip-text text-transparent">
                AMAL
              </h1>
              <span className="text-[10px] font-semibold tracking-widest px-2 py-0.5 rounded-full bg-[#15803D]/40 text-[#22C55E] border border-[#22C55E]/30">
                JIMMA SAAS
              </span>
            </div>
            <p className="text-xs text-gray-300 font-medium hidden sm:block">ONE PLATFORM. INFINITE POSSIBILITIES.</p>
          </div>
        </div>

        {/* Quick Role & Business Switcher Bar for Evaluators */}
        <div className="flex items-center gap-3">
          
          {/* Business Selector (visible if in business mode) */}
          {role === 'business' && (
            <div className="relative">
              <select
                value={activeBusinessId}
                onChange={(e) => setActiveBusinessId(e.target.value)}
                className="bg-[#0F3D2E] text-white text-xs sm:text-sm rounded-lg px-3 py-2 border border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
              >
                {businesses.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.subscriptionTier})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Role Switcher */}
          <div className="relative">
            <button
              onClick={() => setRoleMenuOpen(!roleMenuOpen)}
              className="flex items-center gap-2 bg-[#0F3D2E] hover:bg-[#15803D]/60 text-xs sm:text-sm font-medium px-3 py-2 rounded-lg border border-[#15803D] transition-colors"
            >
              {role === 'visitor' && <Globe className="w-4 h-4 text-[#F5B82E]" />}
              {role === 'admin' && <ShieldAlert className="w-4 h-4 text-amber-400" />}
              {role === 'business' && <Store className="w-4 h-4 text-emerald-400" />}
              {role === 'customer' && <User className="w-4 h-4 text-blue-400" />}
              <span className="capitalize">
                {role === 'visitor' ? 'Platform Discover' : role === 'admin' ? 'Super Admin' : role === 'business' ? 'Business Owner' : 'Customer View'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </button>

            {roleMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#0F3D2E] border border-emerald-900 shadow-2xl py-1 z-50 text-sm">
                <div className="px-3 py-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                  Switch Experience
                </div>
                <button
                  onClick={() => { setRole('visitor'); setRoleMenuOpen(false); }}
                  className={`w-full text-left px-4 py-2.5 flex items-center gap-2 hover:bg-[#15803D]/40 ${role === 'visitor' ? 'text-[#F5B82E] font-bold bg-[#15803D]/20' : 'text-white'}`}
                >
                  <Globe className="w-4 h-4" /> Platform Home / Discover
                </button>
                <button
                  onClick={() => { setRole('admin'); setRoleMenuOpen(false); }}
                  className={`w-full text-left px-4 py-2.5 flex items-center gap-2 hover:bg-[#15803D]/40 ${role === 'admin' ? 'text-amber-400 font-bold bg-[#15803D]/20' : 'text-white'}`}
                >
                  <ShieldAlert className="w-4 h-4" /> Super Admin Dashboard
                </button>
                <button
                  onClick={() => { setRole('business'); setRoleMenuOpen(false); }}
                  className={`w-full text-left px-4 py-2.5 flex items-center gap-2 hover:bg-[#15803D]/40 ${role === 'business' ? 'text-emerald-400 font-bold bg-[#15803D]/20' : 'text-white'}`}
                >
                  <Store className="w-4 h-4" /> Business Owner Dashboard
                </button>
                <button
                  onClick={() => { setRole('customer'); setRoleMenuOpen(false); }}
                  className={`w-full text-left px-4 py-2.5 flex items-center gap-2 hover:bg-[#15803D]/40 ${role === 'customer' ? 'text-blue-400 font-bold bg-[#15803D]/20' : 'text-white'}`}
                >
                  <QrCode className="w-4 h-4" /> Customer & QR Scanner
                </button>
              </div>
            )}
          </div>

          {/* Language Switcher */}
          <div className="relative">
            <button
              onClick={() => setLangMenuOpen(!langMenuOpen)}
              className="flex items-center gap-1.5 bg-[#0F3D2E] hover:bg-[#15803D]/60 text-xs sm:text-sm font-medium px-3 py-2 rounded-lg border border-[#15803D]"
            >
              <Globe className="w-4 h-4 text-emerald-400" />
              <span className="uppercase">{currentLanguage}</span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </button>

            {langMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#0F3D2E] border border-emerald-900 shadow-2xl py-1 z-50 text-sm">
                {languages.map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => { setCurrentLanguage(lang.code as any); setLangMenuOpen(false); }}
                    className={`w-full text-left px-4 py-2.5 flex items-center justify-between hover:bg-[#15803D]/40 ${currentLanguage === lang.code ? 'text-[#F5B82E] font-bold bg-[#15803D]/20' : 'text-white'}`}
                  >
                    <span>{lang.label}</span>
                    {currentLanguage === lang.code && <Check className="w-4 h-4 text-[#F5B82E]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </header>
  );
};
