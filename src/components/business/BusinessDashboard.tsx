import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Store, Utensils, QrCode, PieChart, BarChart3, Settings, Plus, Trash2, Edit, Download, Copy, Check, Image, Video } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { BusinessOrdersPanel } from './BusinessOrdersPanel';
import { BusinessReportsPanel } from './BusinessReportsPanel';
import { BusinessSubscriptionPanel } from './BusinessSubscriptionPanel';

export const BusinessDashboard: React.FC = () => {
  const { 
    businesses, activeBusinessId, categories, products, tickets, showToast, 
    updateBusinessProfile, addCategory, updateCategory, deleteCategory, 
    addProduct, updateProduct, deleteProduct, toggleProductAvailability,
    createSupportTicket
  } = useApp();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'menu' | 'orders' | 'reports' | 'subscription' | 'qr' | 'profile' | 'support'>('dashboard');
  
  // Modal states
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);

  // New Category Form
  const [catForm, setCatForm] = useState({ nameEn: '', nameAm: '', nameOm: '' });
  
  // New Product Form
  const [prodForm, setProdForm] = useState({
    categoryId: categories[0]?.id || '',
    nameEn: '', nameAm: '', nameOm: '',
    descEn: '', descAm: '', descOm: '',
    priceETB: 200,
    promoPriceETB: undefined as number | undefined,
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=600',
    videoUrl: '',
    isRecommended: false,
    isPopular: false,
    tags: 'Traditional'
  });

  // Support Form
  const [supportForm, setSupportForm] = useState({ subject: '', message: '', priority: 'medium' as const });
  const [profileForm, setProfileForm] = useState({ name: '', tagline: '', phone: '', whatsapp: '', address: '' });

  const activeBiz = businesses.find(b => b.id === activeBusinessId) || businesses[0];
  useEffect(() => {
    if (!activeBiz) return;
    setProfileForm({
      name: activeBiz.name, tagline: activeBiz.tagline, phone: activeBiz.phone,
      whatsapp: activeBiz.whatsapp, address: activeBiz.address,
    });
  }, [activeBiz?.id]);
  const bizCategories = activeBiz ? categories.filter(c => c.businessId === activeBiz.id) : [];
  const bizProducts = activeBiz ? products.filter(p => p.businessId === activeBiz.id) : [];

  // Fail closed if membership metadata is missing; the API remains the authorization boundary.
  const membershipRole = activeBiz?.membershipRole || 'staff';
  const canManageMenu = membershipRole === 'owner' || membershipRole === 'manager';
  const isBusinessOwner = membershipRole === 'owner';
  const canGenerateQr = canManageMenu;
  const publicUrl = activeBiz ? `${window.location.origin}/m/${activeBiz.slug}` : '';

  if (!activeBiz) {
    return (
      <main className="min-h-screen bg-[#FAF9F5] text-[#08261B] flex items-center justify-center p-6">
        <section className="max-w-md rounded-2xl bg-white border border-gray-200 p-8 text-center space-y-3 shadow-lg">
          <h1 className="text-xl font-black">Business workspace unavailable</h1>
          <p className="text-sm text-gray-600">Your business workspace could not be loaded. Refresh this page or contact AMAL support if the problem continues.</p>
          <button onClick={() => window.location.reload()} className="px-5 py-3 rounded-xl bg-[#08261B] text-white font-bold text-sm">Refresh workspace</button>
        </section>
      </main>
    );
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const existing = bizCategories.find(item => item.id === editingCategoryId);
    const category = {
      id: editingCategoryId || '',
      businessId: activeBiz.id,
      name: { en: catForm.nameEn, am: catForm.nameAm || catForm.nameEn, om: catForm.nameOm || catForm.nameEn },
      displayOrder: existing?.displayOrder ?? bizCategories.length + 1,
      isActive: existing?.isActive ?? true,
    };
    if (editingCategoryId) await updateCategory(category);
    else await addCategory(category);
    setEditingCategoryId(null);
    setCatForm({ nameEn: '', nameAm: '', nameOm: '' });
    setCatModalOpen(false);
  };

  const handlePhotoUpload = async (file?: File) => {
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      showToast('Choose a JPEG, PNG, or WebP image.', 'error');
      return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      showToast('Menu photos must be smaller than 5 MB.', 'error');
      return;
    }
    setPhotoUploading(true);
    try {
      const response = await fetch(`/api/businesses/${encodeURIComponent(activeBiz.id)}/menu-images`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Photo upload failed');
      setProdForm(previous => ({ ...previous, image: payload.imageUrl }));
      showToast('Menu photo uploaded successfully.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Photo upload failed.', 'error');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const existing = bizProducts.find(item => item.id === editingProductId);
    const product = {
      businessId: activeBiz.id,
      categoryId: prodForm.categoryId || bizCategories[0]?.id || '',
      name: { en: prodForm.nameEn, am: prodForm.nameAm || prodForm.nameEn, om: prodForm.nameOm || prodForm.nameEn },
      description: { en: prodForm.descEn, am: prodForm.descAm || prodForm.descEn, om: prodForm.descOm || prodForm.descEn },
      priceETB: Number(prodForm.priceETB),
      promotionalPriceETB: prodForm.promoPriceETB ? Number(prodForm.promoPriceETB) : undefined,
      image: prodForm.image,
      videoUrl: prodForm.videoUrl || undefined,
      isAvailable: existing?.isAvailable ?? true,
      isRecommended: prodForm.isRecommended,
      isPopular: prodForm.isPopular,
      tags: prodForm.tags.split(',').map(t => t.trim()).filter(Boolean),
      ingredients: existing?.ingredients || { en: [], am: [], om: [] },
      allergens: existing?.allergens || [],
      displayOrder: existing?.displayOrder ?? bizProducts.length + 1,
    };
    if (editingProductId && existing) await updateProduct({ ...product, id: existing.id });
    else await addProduct(product);
    setEditingProductId(null);
    setProdModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#08261B] flex flex-col md:flex-row">
      
      {/* Business Sidebar */}
      <aside className="w-full md:w-64 bg-[#08261B] text-white p-6 space-y-6 shrink-0 border-r border-[#0F3D2E]">
        <div className="flex items-center gap-3 pb-6 border-b border-[#0F3D2E]">
          <img src={activeBiz.logoUrl} alt={activeBiz.name} className="w-11 h-11 rounded-xl object-cover border border-emerald-700" />
          <div>
            <h2 className="font-extrabold text-sm line-clamp-1">{activeBiz.name}</h2>
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-900/80 text-emerald-300 font-bold">
              {activeBiz.subscriptionTier}
            </span>
          </div>
        </div>

        <nav className="space-y-1.5 text-sm">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'dashboard' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <PieChart className="w-4 h-4 text-emerald-400" /> Business Dashboard
          </button>
          <button
            onClick={() => setActiveTab('menu')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'menu' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <Utensils className="w-4 h-4 text-[#F5B82E]" /> Menu Management ({bizProducts.length})
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'orders' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <Utensils className="w-4 h-4 text-[#F5B82E]" /> Customer Orders
          </button>
          {(membershipRole === 'owner' || membershipRole === 'manager') && <button
            onClick={() => setActiveTab('reports')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'reports' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <BarChart3 className="w-4 h-4 text-emerald-400" /> Reports & Performance
          </button>}
          {isBusinessOwner && <button
            onClick={() => setActiveTab('subscription')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'subscription' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <Store className="w-4 h-4 text-[#F5B82E]" /> Subscription & Billing
          </button>}
          {canGenerateQr && activeBiz.status === 'active' && <button
            onClick={() => setActiveTab('qr')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'qr' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <QrCode className="w-4 h-4 text-blue-400" /> QR Code Generator
          </button>}
          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'profile' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <Store className="w-4 h-4 text-purple-400" /> Business Profile
          </button>
          <button
            onClick={() => setActiveTab('support')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'support' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <Settings className="w-4 h-4 text-amber-400" /> Support & Help
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 sm:p-10 space-y-8 overflow-y-auto">
        
        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-black text-[#08261B]">{membershipRole === 'owner' ? 'Business Owner Dashboard' : membershipRole === 'manager' ? 'Business Manager Dashboard' : 'Staff Dashboard'}</h1>
                <p className="text-sm text-gray-600">Manage the digital menu and QR access for {activeBiz.name}.</p>
                {canGenerateQr && activeBiz.status !== 'active' && (
                  <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
                    Your business menu is awaiting approval. You can prepare categories and products now; public menu access and QR downloads unlock after approval.
                  </p>
                )}
              </div>
              {canGenerateQr && activeBiz.status === 'active' && <button
                onClick={() => setActiveTab('qr')}
                className="px-6 py-3 rounded-xl bg-[#08261B] text-white font-bold text-xs flex items-center gap-2 shadow-lg hover:bg-[#0F3D2E]"
              >
                <QrCode className="w-4 h-4 text-[#F5B82E]" /> Get Table QR Code
              </button>}
            </div>

            {/* Live inventory counts — engagement analytics are not enabled yet. */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-200 space-y-2">
                <span className="text-xs font-bold text-gray-500 uppercase">Menu Categories</span>
                <div className="text-3xl font-black text-[#08261B]">{bizCategories.length.toLocaleString()}</div>
                <div className="text-xs text-gray-500">Categories in this menu</div>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-200 space-y-2">
                <span className="text-xs font-bold text-gray-500 uppercase">Menu Items</span>
                <div className="text-3xl font-black text-[#08261B]">{bizProducts.length.toLocaleString()}</div>
                <div className="text-xs text-gray-500">Products configured</div>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-200 space-y-2">
                <span className="text-xs font-bold text-gray-500 uppercase">Available Items</span>
                <div className="text-3xl font-black text-[#08261B]">{bizProducts.filter(item => item.isAvailable).length.toLocaleString()}</div>
                <div className="text-xs text-gray-500">Currently marked available</div>
              </div>
            </div>

            {/* Popular Items Showcase */}
            <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-200 space-y-6">
              <h3 className="font-extrabold text-lg text-[#08261B]">Popular & Recommended Dishes</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {bizProducts.filter(p => p.isPopular || p.isRecommended).map(item => (
                  <div key={item.id} className="p-4 rounded-xl border border-gray-200 flex items-center gap-4 bg-gray-50">
                    <img src={item.image} alt={item.name.en} className="w-16 h-16 rounded-lg object-cover" />
                    <div>
                      <h4 className="font-bold text-sm text-[#08261B]">{item.name.en}</h4>
                      <p className="text-xs text-[#15803D] font-extrabold mt-1">{item.priceETB} ETB</p>
                      <span className="inline-block px-2 py-0.5 mt-1 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                        {item.tags[0] || 'Popular'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {activeTab === 'orders' && <BusinessOrdersPanel businessId={activeBiz.id} />}
        {activeTab === 'reports' && (membershipRole === 'owner' || membershipRole === 'manager') && <BusinessReportsPanel businessId={activeBiz.id} />}
        {activeTab === 'subscription' && isBusinessOwner && <BusinessSubscriptionPanel businessId={activeBiz.id} />}

        {/* MENU MANAGEMENT TAB */}
        {activeTab === 'menu' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-black text-[#08261B]">Digital Menu Management</h1>
                <p className="text-sm text-gray-600">Organize categories, add food items with photographs, videos, and ETB pricing.</p>
              </div>
              {canManageMenu && <div className="flex items-center gap-3">
                <button
                  onClick={() => { setEditingCategoryId(null); setCatForm({ nameEn: '', nameAm: '', nameOm: '' }); setCatModalOpen(true); }}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-100 text-[#08261B] font-bold text-xs border border-gray-300 shadow-sm"
                >
                  + Add Category
                </button>
                <button
                  onClick={() => { setEditingProductId(null); setProdForm({ ...prodForm, categoryId: bizCategories[0]?.id || '' }); setProdModalOpen(true); }}
                  className="px-5 py-2.5 rounded-xl bg-[#08261B] hover:bg-[#0F3D2E] text-white font-bold text-xs shadow-lg"
                >
                  + Add Menu Item
                </button>
              </div>}
            </div>

            {/* Categories & Products list */}
            <div className="space-y-8">
              {bizCategories.map(cat => {
                const catItems = bizProducts.filter(p => p.categoryId === cat.id);
                return (
                  <div key={cat.id} className="bg-white rounded-2xl p-6 shadow-xl border border-gray-200 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                      <div>
                        <h3 className="font-black text-lg text-[#08261B]">{cat.name.en} <span className="text-xs font-normal text-gray-500">({cat.name.am} / {cat.name.om})</span></h3>
                        <p className="text-xs text-gray-500">{cat.description?.en}</p>
                      </div>
                      {canManageMenu && <div className="flex items-center gap-3"><button
                        onClick={() => { setEditingCategoryId(cat.id); setCatForm({ nameEn: cat.name.en, nameAm: cat.name.am, nameOm: cat.name.om }); setCatModalOpen(true); }}
                        className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
                      >Edit Category</button><button
                        onClick={() => deleteCategory(cat.id)}
                        className="text-red-500 hover:text-red-700 text-xs font-bold"
                      >
                        Delete Category
                      </button></div>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {catItems.map(item => (
                        <div key={item.id} className="p-4 rounded-xl border border-gray-200 flex items-center justify-between gap-4 bg-gray-50">
                          <div className="flex items-center gap-4">
                            <img src={item.image} alt={item.name.en} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                            <div>
                              <div className="font-bold text-sm text-[#08261B]">{item.name.en}</div>
                              <div className="text-xs text-[#15803D] font-extrabold mt-0.5">
                                {item.promotionalPriceETB ? (
                                  <span>
                                    <span className="line-through text-gray-400 mr-1.5">{item.priceETB} ETB</span>
                                    <span className="text-red-600">{item.promotionalPriceETB} ETB</span>
                                  </span>
                                ) : (
                                  <span>{item.priceETB} ETB</span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 mt-1">
                                <span className={`w-2 h-2 rounded-full ${item.isAvailable ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                                <span className="text-[10px] text-gray-500 font-semibold">{item.isAvailable ? 'Available' : 'Sold Out'}</span>
                              </div>
                            </div>
                          </div>

                          {canManageMenu && <div className="flex items-center gap-2"><button
                              onClick={() => {
                                setEditingProductId(item.id);
                                setProdForm({
                                  categoryId: item.categoryId, nameEn: item.name.en, nameAm: item.name.am, nameOm: item.name.om,
                                  descEn: item.description.en, descAm: item.description.am, descOm: item.description.om,
                                  priceETB: item.priceETB, promoPriceETB: item.promotionalPriceETB,
                                  image: item.image, videoUrl: item.videoUrl || '',
                                  isRecommended: item.isRecommended, isPopular: item.isPopular, tags: item.tags.join(', '),
                                });
                                setProdModalOpen(true);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-100 text-blue-800"
                            >Edit</button>
                            <button
                              onClick={() => toggleProductAvailability(item.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${item.isAvailable ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}
                            >
                              {item.isAvailable ? 'Mark Sold Out' : 'Mark Available'}
                            </button>
                            <button
                              onClick={() => deleteProduct(item.id)}
                              className="p-1.5 rounded-lg bg-red-100 text-red-600 hover:bg-red-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* QR CODE GENERATOR TAB */}
        {activeTab === 'qr' && canGenerateQr && activeBiz.status === 'active' && (
          <div className="space-y-8 animate-fade-in">
            <div>
              <h1 className="text-3xl font-black text-[#08261B]">Real QR Code Generator</h1>
              <p className="text-sm text-gray-600">Download printable table tent QR codes linking instantly to your public digital menu.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              <div className="lg:col-span-6 bg-white rounded-3xl p-8 shadow-2xl border border-gray-200 text-center space-y-6">
                <div className="inline-block p-6 bg-white rounded-3xl shadow-xl border-4 border-[#08261B]">
                  <QRCodeSVG
                    id="amal-qr-code"
                    value={publicUrl}
                    size={220}
                    level="H"
                    includeMargin={true}
                    fgColor="#08261B"
                  />
                </div>

                <div className="space-y-2">
                  <h3 className="font-extrabold text-lg text-[#08261B]">{activeBiz.name}</h3>
                  <p className="text-xs text-gray-500 font-mono bg-gray-100 py-1.5 px-3 rounded-lg inline-block">
                    {publicUrl}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-4 pt-4">
                  <button
                    onClick={handleCopyLink}
                    className="px-6 py-3 rounded-xl bg-[#08261B] hover:bg-[#0F3D2E] text-white font-bold text-xs flex items-center gap-2 shadow-lg"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    {copiedLink ? 'Copied Public Link!' : 'Copy Menu Link'}
                  </button>
                  <a href={`/api/businesses/${activeBusinessId}/qr.png`} download="amal-menu-qr.png"
                    className="px-6 py-3 rounded-xl bg-emerald-700 text-white font-bold text-xs">
                    Download PNG
                  </a>
                  <a href={`/api/businesses/${activeBusinessId}/qr.svg`} download="amal-menu-qr.svg"
                    className="px-6 py-3 rounded-xl bg-white border border-gray-300 text-[#08261B] font-bold text-xs">
                    Download SVG
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-200 space-y-4">
                  <h3 className="font-extrabold text-lg text-[#08261B]">Printable Table Tent Design</h3>
                  <p className="text-xs text-gray-600">
                    QR codes are vector-encoded for scanning with standard Android and iOS camera apps.
                  </p>

                  <ul className="space-y-3 text-xs text-gray-700">
                    <li className="flex items-center gap-2">✓ Encodes direct URL: <code className="text-emerald-700 font-bold">amal.et/m/{activeBiz.slug}</code></li>
                    <li className="flex items-center gap-2">✓ High error correction level (H) for durable printing</li>
                    <li className="flex items-center gap-2">✓ Opens the public menu directly; no customer app or account required</li>
                  </ul>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h1 className="text-3xl font-black text-[#08261B]">Business Profile Management</h1>
              <p className="text-sm text-gray-600">Update your restaurant branding, contact numbers, and opening hours.</p>
            </div>

            <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-200 space-y-6 max-w-2xl">
              <form onSubmit={(e) => { e.preventDefault(); updateBusinessProfile({ ...activeBiz, ...profileForm }); }} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Business Name</label>
                  <input
                    type="text"
                    disabled={!isBusinessOwner}
                    value={profileForm.name}
                    onChange={e => setProfileForm(previous => ({ ...previous, name: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Tagline</label>
                  <input
                    type="text"
                    disabled={!isBusinessOwner}
                    value={profileForm.tagline}
                    onChange={e => setProfileForm(previous => ({ ...previous, tagline: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      disabled={!isBusinessOwner}
                      onChange={e => setProfileForm(previous => ({ ...previous, phone: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">WhatsApp Contact</label>
                    <input
                      type="text"
                      value={profileForm.whatsapp}
                      disabled={!isBusinessOwner}
                      onChange={e => setProfileForm(previous => ({ ...previous, whatsapp: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Address / Location</label>
                  <input
                    type="text"
                    disabled={!isBusinessOwner}
                    value={profileForm.address}
                    onChange={e => setProfileForm(previous => ({ ...previous, address: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                  />
                </div>

                {isBusinessOwner && <button
                  type="submit"
                  className="px-8 py-3.5 rounded-xl bg-[#08261B] hover:bg-[#0F3D2E] text-white font-bold text-sm shadow-lg"
                >
                  Save Profile Changes
                </button>}
              </form>
            </div>
          </div>
        )}

        {/* SUPPORT TAB */}
        {activeTab === 'support' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h1 className="text-3xl font-black text-[#08261B]">Support & Help Desk</h1>
              <p className="text-sm text-gray-600">Contact AMAL platform administrators for assistance or custom requests.</p>
            </div>

            <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-200 max-w-xl space-y-6">
              <form onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await createSupportTicket({
                    businessId: activeBiz.id,
                    businessName: activeBiz.name,
                    subject: supportForm.subject,
                    message: supportForm.message,
                    priority: supportForm.priority
                  });
                  setSupportForm({ subject: '', message: '', priority: 'medium' });
                } catch (error) {
                  showToast(error instanceof Error ? error.message : 'Unable to submit support request', 'error');
                }
              }} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Request for additional table QR codes"
                    value={supportForm.subject}
                    onChange={e => setSupportForm({...supportForm, subject: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Message</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Describe how we can help you..."
                    value={supportForm.message}
                    onChange={e => setSupportForm({...supportForm, message: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="px-8 py-3.5 rounded-xl bg-[#08261B] hover:bg-[#0F3D2E] text-white font-bold text-sm shadow-lg"
                >
                  Submit Support Ticket
                </button>
              </form>
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-black text-[#08261B]">Your support requests</h2>
              {tickets.filter(ticket => ticket.businessId === activeBiz.id).length === 0 ? (
                <p className="rounded-2xl bg-white border border-gray-200 p-5 text-sm text-gray-500">No support requests submitted yet.</p>
              ) : tickets.filter(ticket => ticket.businessId === activeBiz.id).map(ticket => (
                <article key={ticket.id} className="rounded-2xl bg-white border border-gray-200 p-5 space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-bold text-[#08261B]">{ticket.subject}</h3>
                    <span className="text-xs font-bold capitalize text-emerald-700">{ticket.status.replace('_', ' ')}</span>
                  </div>
                  <p className="text-sm text-gray-600">{ticket.message}</p>
                  <p className="text-xs text-gray-400">Priority: {ticket.priority} · {new Date(ticket.createdAt).toLocaleString()}</p>
                </article>
              ))}
            </div>
          </div>
        )}

      </main>

      {/* Add Category Modal */}
      {canManageMenu && catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6">
            <h3 className="text-xl font-black text-[#08261B]">{editingCategoryId ? 'Edit Menu Category' : 'Add New Menu Category'}</h3>
            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Category Name (English)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Traditional Platters"
                  value={catForm.nameEn}
                  onChange={e => setCatForm({...catForm, nameEn: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Category Name (Amharic)</label>
                <input
                  type="text"
                  placeholder="e.g. የባህርይ ምግቦች"
                  value={catForm.nameAm}
                  onChange={e => setCatForm({...catForm, nameAm: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Category Name (Afaan Oromo)</label>
                <input
                  type="text"
                  placeholder="e.g. Nyaata Aadaa"
                  value={catForm.nameOm}
                  onChange={e => setCatForm({...catForm, nameOm: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#08261B] text-white font-bold text-xs shadow-md"
                >
                  {editingCategoryId ? 'Save Category' : 'Add Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {canManageMenu && prodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-black text-[#08261B]">{editingProductId ? 'Edit Menu Item' : 'Add New Menu Item'}</h3>
            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Category</label>
                <select
                  value={prodForm.categoryId}
                  onChange={e => setProdForm({...prodForm, categoryId: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm bg-white font-bold"
                >
                  {bizCategories.map(c => (
                    <option key={c.id} value={c.id}>{c.name.en}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Item Name (English)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Special Tibs"
                  value={prodForm.nameEn}
                  onChange={e => setProdForm({...prodForm, nameEn: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Price (ETB)</label>
                  <input
                    type="number"
                    required
                    value={prodForm.priceETB}
                    onChange={e => setProdForm({...prodForm, priceETB: Number(e.target.value)})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Promotional Price (ETB)</label>
                  <input
                    type="number"
                    placeholder="Optional sale price"
                    value={prodForm.promoPriceETB || ''}
                    onChange={e => setProdForm({...prodForm, promoPriceETB: e.target.value ? Number(e.target.value) : undefined})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Description (English)</label>
                <textarea
                  rows={2}
                  placeholder="Ingredients, preparation style..."
                  value={prodForm.descEn}
                  onChange={e => setProdForm({...prodForm, descEn: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Menu Photo</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={photoUploading}
                  onChange={event => { void handlePhotoUpload(event.target.files?.[0]); event.currentTarget.value = ''; }}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#08261B] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
                />
                <p className="text-xs text-gray-500">JPEG, PNG, or WebP · maximum 5 MB. {photoUploading ? 'Uploading photo…' : 'Your photo is stored privately and shown on your published menu.'}</p>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Or use an image URL</label>
                <input
                  type="url"
                  value={prodForm.image}
                  onChange={e => setProdForm({...prodForm, image: e.target.value})}
                  placeholder="https://…"
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm font-mono text-xs"
                />
                {prodForm.image && <img src={prodForm.image} alt="Menu item preview" className="h-28 w-28 rounded-xl border border-gray-200 object-cover" />}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Video Presentation URL (Optional)</label>
                <input
                  type="text"
                  placeholder="MP4 or video link"
                  value={prodForm.videoUrl}
                  onChange={e => setProdForm({...prodForm, videoUrl: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm font-mono text-xs"
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.isRecommended}
                    onChange={e => setProdForm({...prodForm, isRecommended: e.target.checked})}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Mark as Recommended</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.isPopular}
                    onChange={e => setProdForm({...prodForm, isPopular: e.target.checked})}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Mark as Popular</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#08261B] text-white font-bold text-xs shadow-md"
                >
                  {editingProductId ? 'Save Changes' : 'Add Menu Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
