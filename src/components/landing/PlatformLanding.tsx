import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { QrCode, Store, ShieldCheck, Globe, ArrowRight, CheckCircle2, Phone, MapPin, Sparkles, Plus, Star } from 'lucide-react';

export const PlatformLanding: React.FC = () => {
  const { businesses, setActiveBusinessId, createBusiness, login, showToast } = useApp();
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  
  // New business form state
  const [form, setForm] = useState({
    name: '',
    tagline: '',
    category: 'Restaurant',
    description: '',
    address: 'Jimma, Ethiopia',
    phone: '',
    whatsapp: '',
    email: '',
    password: '',
    subscriptionTier: 'STANDARD' as const
  });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.email || form.password.length < 12) {
      showToast('Business name, phone, email, and a 12-character password are required', 'error');
      return;
    }
    const slug = form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    try {
      await createBusiness({
      slug,
      name: form.name,
      tagline: form.tagline || 'Exquisite hospitality in Jimma',
      category: form.category,
      status: 'pending',
      subscriptionTier: form.subscriptionTier,
      password: form.password,
      subscriptionExpires: '2027-12-31',
      logoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=400',
      coverUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=1200',
      description: form.description || 'Welcome to our digital menu.',
      address: form.address,
      city: 'Jimma, Ethiopia',
      phone: form.phone,
      whatsapp: form.whatsapp || form.phone,
      email: form.email || 'info@business.et',
      socialLinks: {},
      openingHours: 'Mon - Sun: 8:00 AM - 10:00 PM',
      languages: ['en', 'am', 'om'],
      theme: {
        primaryColor: '#08261B',
        secondaryColor: '#F5B82E',
        fontFamily: 'Plus Jakarta Sans',
        template: 'modern'
      }
      });
      setRegisterModalOpen(false);
      showToast('Registration submitted for approval. Please sign in after approval.', 'success');
    } catch (error: any) {
      showToast(error.message || 'Registration failed', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#08261B]">
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#08261B] via-[#0F3D2E] to-[#15803D] text-white py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#FAF9F5_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#15803D]/60 border border-[#22C55E]/40 text-[#22C55E] text-xs font-bold tracking-wide">
              <Sparkles className="w-4 h-4 text-[#F5B82E]" /> JIMMA’S PREMIER DIGITAL MENU & QR SAAS
            </div>
            
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight">
              ONE PLATFORM. <br />
              <span className="bg-gradient-to-r from-emerald-400 via-green-300 to-[#F5B82E] bg-clip-text text-transparent">
                INFINITE POSSIBILITIES.
              </span>
            </h1>
            
            <p className="text-lg text-gray-200 max-w-2xl font-normal leading-relaxed">
              Empowering restaurants, hotels, cafés, and juice houses in Jimma and across Ethiopia to create, customize, and publish blazing-fast digital menus with real scannable QR codes. No app downloads required for customers.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-4">
              <button
                onClick={() => setRegisterModalOpen(true)}
                className="px-8 py-4 rounded-xl bg-[#F5B82E] hover:bg-[#e0a624] text-[#08261B] font-extrabold text-base shadow-xl flex items-center gap-3 transition-all transform hover:-translate-y-0.5"
              >
                <Plus className="w-5 h-5" /> Register Your Business
              </button>
              <button
                onClick={() => setLoginModalOpen(true)}
                className="px-8 py-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-base border border-white/20 backdrop-blur-md transition-all"
              >
                Sign In
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-emerald-900/60 text-gray-300">
              <div>
                <div className="text-2xl sm:text-3xl font-black text-white">100%</div>
                <div className="text-xs text-gray-400">Scannable QR Codes</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-black text-[#F5B82E]">3+</div>
                <div className="text-xs text-gray-400">Languages Supported</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-400">ETB</div>
                <div className="text-xs text-gray-400">Local Currency Ready</div>
              </div>
            </div>

          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-sm bg-gray-900 rounded-[40px] p-4 shadow-2xl border-4 border-emerald-800">
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-32 h-6 bg-gray-900 rounded-b-2xl z-20"></div>
              <div className="bg-[#08261B] rounded-[32px] overflow-hidden text-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-400 font-bold uppercase tracking-wider">Live Preview</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                </div>
                <div className="text-center py-6 space-y-2">
                  <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-tr from-[#15803D] to-[#F5B82E] flex items-center justify-center shadow-lg">
                    <QrCode className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="font-bold text-lg">Scan to View Menu</h3>
                  <p className="text-xs text-gray-300">Point phone camera at any AMAL table QR code</p>
                </div>
                <div className="bg-[#0F3D2E] p-3.5 rounded-xl border border-emerald-800 text-xs space-y-1">
                  <div className="font-semibold text-[#F5B82E]">Jimma Grand Hotel Menu</div>
                  <div className="text-gray-300">Grand Beyaynetu • 450 ETB</div>
                </div>
                <button
                  onClick={() => window.location.assign('/m/jimma-grand-hotel')}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-[#15803D] hover:opacity-95 text-white font-bold text-sm shadow-md text-center block"
                >
                  Open Digital Menu Now
                </button>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Featured Jimma Businesses Showcase */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <h2 className="text-xs uppercase font-extrabold tracking-widest text-[#15803D]">JIMMA HOSPITALITY NETWORK</h2>
          <h3 className="text-3xl sm:text-4xl font-black text-[#08261B]">Explore Featured Businesses</h3>
          <p className="text-gray-600">Discover top-rated hotels, traditional coffee houses, juice bars, and lounges powered by AMAL Digital Menu.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {businesses.map((biz) => (
            <div
              key={biz.id}
              className="bg-white rounded-2xl overflow-hidden shadow-xl border border-gray-200 hover:shadow-2xl transition-all duration-300 flex flex-col group"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={biz.coverUrl}
                  alt={biz.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#08261B]/80 text-[#F5B82E] text-xs font-bold backdrop-blur-sm border border-[#F5B82E]/30">
                  {biz.subscriptionTier}
                </div>
                <div className="absolute -bottom-6 left-6 w-14 h-14 rounded-xl border-4 border-white overflow-hidden shadow-md bg-white">
                  <img src={biz.logoUrl} alt={biz.name} className="w-full h-full object-cover" />
                </div>
              </div>

              <div className="p-6 pt-8 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#15803D] uppercase tracking-wider">{biz.category}</div>
                  <h4 className="font-extrabold text-xl text-[#08261B] line-clamp-1">{biz.name}</h4>
                  <p className="text-xs text-gray-600 line-clamp-2">{biz.description}</p>
                </div>

                <div className="space-y-2 text-xs text-gray-500 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                    <span className="line-clamp-1">{biz.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>{biz.phone}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-4">
                  <button
                    onClick={() => window.location.assign(`/m/${biz.slug}`)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#08261B] hover:bg-[#0F3D2E] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-md"
                  >
                    <span>View Menu</span> <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => window.location.assign('/dashboard')}
                    className="py-2.5 px-4 rounded-xl bg-[#FAF9F5] hover:bg-gray-100 text-[#08261B] font-bold text-xs border border-gray-300 flex items-center gap-1.5"
                  >
                    <Store className="w-3.5 h-3.5 text-[#15803D]" /> Dashboard
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Subscription Tiers Section */}
      <section className="bg-[#FAF9F5] py-20 px-4 sm:px-6 lg:px-8 border-t border-gray-200">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <h2 className="text-xs uppercase font-extrabold tracking-widest text-[#15803D]">FLEXIBLE SAAS PLANS</h2>
            <h3 className="text-3xl sm:text-4xl font-black text-[#08261B]">Choose the Perfect Tier for Your Business</h3>
            <p className="text-gray-600">Transparent pricing designed for independent coffee houses, hotels, and multi-branch restaurants.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Standard */}
            <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-200 flex flex-col justify-between">
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">STANDARD</span>
                  <div className="text-xl font-black text-[#08261B] mt-2">Pricing on request</div>
                  <p className="text-xs text-gray-600 mt-2">Essential digital menu presence for cozy cafés and juice bars.</p>
                </div>
                <ul className="space-y-3 text-sm text-gray-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Digital business presence</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Real QR code generation</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Basic menu customization</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Essential scan analytics</li>
                </ul>
              </div>
              <button
                onClick={() => setRegisterModalOpen(true)}
                className="mt-8 w-full py-3 rounded-xl bg-[#08261B] text-white font-bold text-sm hover:bg-[#0F3D2E] transition-colors"
              >
                Get Started Standard
              </button>
            </div>

            {/* Premium */}
            <div className="bg-gradient-to-br from-[#08261B] to-[#0F3D2E] text-white rounded-3xl p-8 shadow-2xl border-2 border-[#F5B82E] flex flex-col justify-between relative transform md:-translate-y-4">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 px-4 py-1 rounded-full bg-[#F5B82E] text-[#08261B] text-xs font-black tracking-widest uppercase shadow-md">
                MOST POPULAR
              </div>
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold text-[#F5B82E] uppercase tracking-widest">PREMIUM</span>
                  <div className="text-xl font-black text-white mt-2">Pricing on request</div>
                  <p className="text-xs text-gray-300 mt-2">Advanced media options and promotional features for busy restaurants.</p>
                </div>
                <ul className="space-y-3 text-sm text-gray-200">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#F5B82E]" /> Everything in Standard</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#F5B82E]" /> Food presentation video uploads</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#F5B82E]" /> Promotional discount pricing</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#F5B82E]" /> Multi-language (English, Amharic, Oromo)</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#F5B82E]" /> Advanced analytics & item popularity</li>
                </ul>
              </div>
              <button
                onClick={() => setRegisterModalOpen(true)}
                className="mt-8 w-full py-3.5 rounded-xl bg-[#F5B82E] text-[#08261B] font-black text-sm hover:bg-[#e0a624] transition-colors shadow-lg"
              >
                Choose Premium Plan
              </button>
            </div>

            {/* Premium++ */}
            <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-200 flex flex-col justify-between">
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest">PREMIUM++</span>
                  <div className="text-xl font-black text-[#08261B] mt-2">Pricing on request</div>
                  <p className="text-xs text-gray-600 mt-2">Complete advanced management, multi-branch & table QR codes for grand hotels.</p>
                </div>
                <ul className="space-y-3 text-sm text-gray-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Everything in Premium</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Multi-branch business support</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Table-specific QR code generator</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Dedicated account manager</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Priority 24/7 support</li>
                </ul>
              </div>
              <button
                onClick={() => setRegisterModalOpen(true)}
                className="mt-8 w-full py-3 rounded-xl bg-[#08261B] text-white font-bold text-sm hover:bg-[#0F3D2E] transition-colors"
              >
                Go Premium++
              </button>
            </div>

          </div>
        </div>
      </section>

      {loginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6">
            <h3 className="text-2xl font-black text-[#08261B]">Sign in to AMAL</h3>
            <form
              onSubmit={async event => {
                event.preventDefault();
                try {
                  const user = await login(loginForm.email, loginForm.password);
                  setLoginModalOpen(false);
                  window.location.assign(user.role === 'super_admin' ? '/admin' : user.role === 'business_owner' ? '/dashboard' : '/');
                } catch (error: any) {
                  showToast(error.message || 'Login failed', 'error');
                }
              }}
              className="space-y-4"
            >
              <input type="email" required placeholder="Email" value={loginForm.email}
                onChange={e => setLoginForm({...loginForm, email: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-gray-300" />
              <input type="password" required placeholder="Password" value={loginForm.password}
                onChange={e => setLoginForm({...loginForm, password: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-gray-300" />
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setLoginModalOpen(false)} className="px-5 py-3 rounded-xl bg-gray-100 font-bold">Cancel</button>
                <button type="submit" className="px-6 py-3 rounded-xl bg-[#08261B] text-white font-bold">Sign In</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Business Registration Modal */}
      {registerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-gray-200 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black text-[#08261B]">Register Your Business</h3>
                <p className="text-xs text-gray-500">Join AMAL Digital Menu and launch your QR code menu today.</p>
              </div>
              <button
                onClick={() => setRegisterModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Business Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jimma Royal Cafe & Lounge"
                  value={form.name}
                  onChange={e => setForm({...form, name: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-[#15803D] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={e => setForm({...form, category: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-[#15803D] focus:outline-none bg-white"
                  >
                    <option value="Restaurant">Restaurant</option>
                    <option value="Café">Café & Coffee</option>
                    <option value="Hotel">Hotel & Dining</option>
                    <option value="Juice Bar">Juice Bar</option>
                    <option value="Bakery">Bakery</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Subscription Tier</label>
                  <select
                    value={form.subscriptionTier}
                    onChange={e => setForm({...form, subscriptionTier: e.target.value as any})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-[#15803D] focus:outline-none bg-white"
                  >
                    <option value="STANDARD">Standard</option>
                    <option value="PREMIUM">Premium</option>
                    <option value="PREMIUM++">Premium++</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Tagline</label>
                <input
                  type="text"
                  placeholder="e.g. Finest roast coffee and authentic dishes in Jimma"
                  value={form.tagline}
                  onChange={e => setForm({...form, tagline: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-[#15803D] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={e => setForm({...form, email: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    minLength={12}
                    value={form.password}
                    onChange={e => setForm({...form, password: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="+251 91..."
                    value={form.phone}
                    onChange={e => setForm({...form, phone: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-[#15803D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">WhatsApp</label>
                  <input
                    type="text"
                    placeholder="+251 91..."
                    value={form.whatsapp}
                    onChange={e => setForm({...form, whatsapp: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-[#15803D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Location / Address</label>
                <input
                  type="text"
                  placeholder="e.g. Bole Road, Jimma"
                  value={form.address}
                  onChange={e => setForm({...form, address: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-[#15803D] focus:outline-none"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRegisterModalOpen(false)}
                  className="px-6 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-8 py-3 rounded-xl bg-[#08261B] hover:bg-[#0F3D2E] text-white font-bold text-sm shadow-lg"
                >
                  Complete Registration & Open Dashboard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
