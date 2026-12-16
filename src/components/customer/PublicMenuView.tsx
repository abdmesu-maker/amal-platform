import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CustomerOrderPanel } from './CustomerOrderPanel';
import { Search, Phone, MessageSquare, Share2, Heart, Play, X, Check, Globe, Sparkles, MapPin, Clock, ArrowLeft } from 'lucide-react';

export const PublicMenuView: React.FC = () => {
  const { businesses, activeBusinessId, categories, products, currentLanguage, setCurrentLanguage, favorites, toggleFavorite } = useApp();
  
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'menu' | 'info' | 'favorites'>('menu');
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [videoModalUrl, setVideoModalUrl] = useState<string | null>(null);

  const activeBiz = businesses.find(b => b.id === activeBusinessId) || businesses[0];
  if (!activeBiz) {
    return (
      <main className="min-h-screen bg-[#FAF9F5] flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-black text-[#08261B]">Menu unavailable</h1>
          <p className="text-sm text-gray-600">This business menu does not exist or is not currently active.</p>
          <a href="/" className="inline-block px-6 py-3 rounded-xl bg-[#08261B] text-white font-bold">Return to AMAL</a>
        </div>
      </main>
    );
  }
  const bizCategories = categories.filter(c => c.businessId === activeBiz.id);
  const bizProducts = products.filter(p => p.businessId === activeBiz.id);

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
  const filteredProducts = bizProducts.filter(item => {
    const matchesCat = selectedCategory === 'all' || item.categoryId === selectedCategory;
    const searchableText = [
      item.name?.en, item.name?.am, item.name?.om,
      item.description?.en, item.description?.am, item.description?.om,
    ].filter(Boolean).join(' ').toLocaleLowerCase();
    return matchesCat && (!normalizedSearch || searchableText.includes(normalizedSearch));
  });

  const translations = {
    en: {
      search: 'Search menu items...',
      all: 'All Items',
      recommended: 'Recommended',
      available: 'Available',
      soldOut: 'Sold Out',
      etb: 'ETB',
      ingredients: 'Ingredients',
      allergens: 'Allergens',
      watchVideo: 'Watch Video',
      contact: 'Contact',
      whatsapp: 'WhatsApp',
      call: 'Call Now',
      share: 'Share Menu',
      info: 'Business Info',
      favorites: 'Favorites'
    },
    am: {
      search: 'ምግቦችን ይፈልጉ...',
      all: 'ሁሉም',
      recommended: 'ለእርስዎ የተመረጡ',
      available: 'ዝግጁ',
      soldOut: 'አልቋል',
      etb: 'ብር',
      ingredients: 'ግብዓቶች',
      allergens: 'አለርጂ',
      watchVideo: 'ቪዲዮ ይመልከቱ',
      contact: 'አግኙን',
      whatsapp: 'ዋትስአፕ',
      call: 'ይደውሉ',
      share: 'ሼር ያድርጉ',
      info: 'የንግድ መረጃ',
      favorites: 'የተወደዱ'
    },
    om: {
      search: 'Nyaata barbaadi...',
      all: 'Hundaa',
      recommended: 'Gorsa Addaa',
      available: 'Jira',
      soldOut: 'Dhumateera',
      etb: 'ETB',
      ingredients: 'Qabiyyee',
      allergens: 'Aleerjii',
      watchVideo: 'Viidiyoo Ilaali',
      contact: 'Nu Quunnamaa',
      whatsapp: 'WhatsApp',
      call: 'Bilbili',
      share: 'Qoodi',
      info: 'Odeeffannoo',
      favorites: 'Jaallataman'
    }
  };

  const t = translations[currentLanguage];

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#08261B] pb-24">
      
      {/* Mobile Top Bar */}
      <div className="sticky top-0 z-30 bg-[#08261B] text-white shadow-md px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => window.location.assign('/')}
          className="flex items-center gap-1.5 text-xs text-gray-300 hover:text-white font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> AMAL Platform
        </button>

        <div className="flex items-center gap-2">
          {/* Language Selector Pill */}
          <select
            value={currentLanguage}
            onChange={(e) => setCurrentLanguage(e.target.value as any)}
            className="bg-[#0F3D2E] text-white text-xs px-2.5 py-1 rounded-lg border border-emerald-800 focus:outline-none"
          >
            <option value="en">English</option>
            <option value="am">አማርኛ</option>
            <option value="om">Afaan Oromo</option>
          </select>
        </div>
      </div>

      {/* Business Cover & Header */}
      <div className="relative bg-[#08261B] text-white">
        <div className="h-48 sm:h-64 w-full relative overflow-hidden">
          <img src={activeBiz.coverUrl} alt={activeBiz.name} className="w-full h-full object-cover opacity-80" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08261B] via-transparent to-transparent"></div>
        </div>

        <div className="max-w-4xl mx-auto px-4 -mt-16 relative z-10 pb-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 text-center sm:text-left">
            <img
              src={activeBiz.logoUrl}
              alt={activeBiz.name}
              className="w-24 h-24 rounded-2xl border-4 border-[#FAF9F5] shadow-2xl object-cover bg-white"
            />
            <div className="space-y-1">
              <span className="px-3 py-1 rounded-full bg-[#15803D] text-[#FAF9F5] text-[10px] font-black uppercase tracking-wider">
                {activeBiz.category}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-white">{activeBiz.name}</h1>
              <p className="text-xs text-gray-300">{activeBiz.tagline}</p>
            </div>
          </div>

          {/* Contact & WhatsApp Action Buttons */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2">
            <a
              href={`https://wa.me/${activeBiz.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-[#22C55E] hover:bg-green-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg"
            >
              <MessageSquare className="w-4 h-4" /> {t.whatsapp}
            </a>
            <a
              href={`tel:${activeBiz.phone}`}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#15803D] text-white font-bold text-xs flex items-center justify-center gap-2 border border-emerald-800"
            >
              <Phone className="w-4 h-4" /> {t.call}
            </a>
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                alert('Menu link copied to clipboard!');
              }}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 backdrop-blur-sm border border-white/20"
            >
              <Share2 className="w-4 h-4" /> {t.share}
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs (Menu / Info / Favorites) */}
      <div className="sticky top-12 z-20 bg-[#FAF9F5]/90 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-around">
          <button
            onClick={() => setActiveTab('menu')}
            className={`py-3 px-6 text-sm font-bold border-b-2 transition-all ${activeTab === 'menu' ? 'border-[#15803D] text-[#15803D]' : 'border-transparent text-gray-500'}`}
          >
            Digital Menu
          </button>
          <button
            onClick={() => setActiveTab('info')}
            className={`py-3 px-6 text-sm font-bold border-b-2 transition-all ${activeTab === 'info' ? 'border-[#15803D] text-[#15803D]' : 'border-transparent text-gray-500'}`}
          >
            {t.info}
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`py-3 px-6 text-sm font-bold border-b-2 transition-all ${activeTab === 'favorites' ? 'border-[#15803D] text-[#15803D]' : 'border-transparent text-gray-500'}`}
          >
            {t.favorites} ({favorites.length})
          </button>
        </div>
      </div>

      {/* Main Content View */}
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        
        {activeTab === 'menu' && (
          <div className="space-y-6 animate-fade-in">
            
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder={t.search}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-2xl bg-white border border-gray-300 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]"
              />
            </div>

            {/* Category horizontal scroll */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-sm ${selectedCategory === 'all' ? 'bg-[#08261B] text-white' : 'bg-white text-gray-700 border border-gray-200'}`}
              >
                {t.all}
              </button>
              {bizCategories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-sm ${selectedCategory === cat.id ? 'bg-[#08261B] text-white' : 'bg-white text-gray-700 border border-gray-200'}`}
                >
                  {cat.name[currentLanguage] || cat.name.en}
                </button>
              ))}
            </div>

            {/* Product Cards List */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredProducts.map(item => {
                const isFav = favorites.includes(item.id);
                const itemName = item.name[currentLanguage] || item.name.en;
                const itemDesc = item.description[currentLanguage] || item.description.en;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl overflow-hidden shadow-lg border border-gray-200 flex flex-col justify-between group hover:shadow-xl transition-all"
                  >
                    <div className="relative h-44 overflow-hidden bg-gray-100">
                      <img
                        src={item.image}
                        alt={itemName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"
                        onClick={() => setSelectedProduct(item)}
                      />

                      {/* Favorite Button */}
                      <button
                        onClick={() => toggleFavorite(item.id)}
                        className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md shadow-md transition-transform active:scale-95 ${isFav ? 'bg-red-500 text-white' : 'bg-white/80 text-gray-700'}`}
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>

                      {/* Video Button if videoUrl exists */}
                      {item.videoUrl && (
                        <button
                          onClick={() => setVideoModalUrl(item.videoUrl || null)}
                          className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full bg-black/70 text-white text-xs font-bold flex items-center gap-1.5 backdrop-blur-sm"
                        >
                          <Play className="w-3.5 h-3.5 fill-current text-[#F5B82E]" /> {t.watchVideo}
                        </button>
                      )}
                    </div>

                    <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <h3 
                            className="font-extrabold text-base text-[#08261B] cursor-pointer hover:text-[#15803D]"
                            onClick={() => setSelectedProduct(item)}
                          >
                            {itemName}
                          </h3>
                        </div>
                        <p className="text-xs text-gray-600 line-clamp-2">{itemDesc}</p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <div className="text-sm font-extrabold text-[#15803D]">
                          {item.promotionalPriceETB ? (
                            <div className="flex items-center gap-2">
                              <span className="line-through text-gray-400 text-xs">{item.priceETB} {t.etb}</span>
                              <span className="text-red-600 font-black">{item.promotionalPriceETB} {t.etb}</span>
                            </div>
                          ) : (
                            <span>{item.priceETB} {t.etb}</span>
                          )}
                        </div>

                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${item.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                          {item.isAvailable ? t.available : t.soldOut}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <CustomerOrderPanel businessSlug={activeBiz.slug} products={bizProducts} language={currentLanguage} />
          </div>
        )}

        {activeTab === 'info' && (
          <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-200 space-y-6 animate-fade-in">
            <h3 className="text-2xl font-black text-[#08261B]">{activeBiz.name}</h3>
            <p className="text-sm text-gray-700 leading-relaxed">{activeBiz.description}</p>

            <div className="space-y-4 pt-4 border-t border-gray-100 text-sm">
              <div className="flex items-center gap-3 text-gray-700">
                <MapPin className="w-5 h-5 text-[#15803D] shrink-0" />
                <span>{activeBiz.address}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700">
                <Clock className="w-5 h-5 text-[#15803D] shrink-0" />
                <span>{activeBiz.openingHours}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700">
                <Phone className="w-5 h-5 text-[#15803D] shrink-0" />
                <span>{activeBiz.phone}</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'favorites' && (
          <div className="space-y-4 animate-fade-in">
            <h3 className="text-xl font-black text-[#08261B]">Your Saved Favorite Dishes</h3>
            {favorites.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center shadow-lg border border-gray-200 space-y-3">
                <Heart className="w-12 h-12 text-gray-300 mx-auto" />
                <p className="text-sm text-gray-500">No favorite items saved yet. Tap the heart icon on any dish.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {bizProducts.filter(p => favorites.includes(p.id)).map(item => (
                  <div key={item.id} className="bg-white rounded-2xl p-4 shadow-lg border border-gray-200 flex items-center gap-4">
                    <img src={item.image} alt={item.name.en} className="w-16 h-16 rounded-xl object-cover" />
                    <div>
                      <h4 className="font-bold text-sm text-[#08261B]">{item.name[currentLanguage] || item.name.en}</h4>
                      <p className="text-xs text-[#15803D] font-extrabold mt-1">{item.priceETB} {t.etb}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl space-y-6">
            <div className="relative h-64">
              <img src={selectedProduct.image} alt={selectedProduct.name.en} className="w-full h-full object-cover" />
              <button
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center font-bold"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black text-[#08261B]">
                  {selectedProduct.name[currentLanguage] || selectedProduct.name.en}
                </h3>
                <span className="text-lg font-extrabold text-[#15803D]">
                  {selectedProduct.promotionalPriceETB ? (
                    <span className="flex flex-col items-end">
                      <span className="text-xs text-gray-400 line-through">{selectedProduct.priceETB} {t.etb}</span>
                      <span>{selectedProduct.promotionalPriceETB} {t.etb}</span>
                    </span>
                  ) : (
                    <span>{selectedProduct.priceETB} {t.etb}</span>
                  )}
                </span>
              </div>

              <p className="text-sm text-gray-600 leading-relaxed">
                {selectedProduct.description[currentLanguage] || selectedProduct.description.en}
              </p>

              <div className="pt-4 border-t border-gray-100">
                <h4 className="text-xs font-bold uppercase text-gray-500 mb-2">{t.ingredients}:</h4>
                <div className="flex flex-wrap gap-2">
                  {(selectedProduct.ingredients[currentLanguage] || selectedProduct.ingredients.en).map((ing: string, i: number) => (
                    <span key={i} className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                      {ing}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setSelectedProduct(null)}
                className="w-full py-3.5 rounded-xl bg-[#08261B] text-white font-bold text-sm mt-4 shadow-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Preview Modal */}
      {videoModalUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative max-w-2xl w-full bg-black rounded-3xl overflow-hidden shadow-2xl">
            <button
              onClick={() => setVideoModalUrl(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center font-bold backdrop-blur-md"
            >
              <X className="w-5 h-5" />
            </button>
            <video
              src={videoModalUrl}
              controls
              autoPlay
              className="w-full h-auto max-h-[80vh]"
            />
          </div>
        </div>
      )}

    </div>
  );
};
