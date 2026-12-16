import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  UserRole,
  Business,
  MenuCategory,
  MenuItem,
  SupportTicket,
  AuditLog,
  BusinessStatus,
  SubscriptionTier,
} from '../types';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'business_owner' | 'customer';
  status: string;
}

interface AppContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  authUser: AuthUser | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  activeBusinessId: string;
  setActiveBusinessId: (id: string) => void;
  businesses: Business[];
  categories: MenuCategory[];
  products: MenuItem[];
  tickets: SupportTicket[];
  auditLogs: AuditLog[];
  currentLanguage: 'en' | 'am' | 'om';
  setCurrentLanguage: (lang: 'en' | 'am' | 'om') => void;
  favorites: string[];
  toggleFavorite: (itemId: string) => void;
  recentlyViewed: string[];
  addRecentlyViewed: (businessId: string) => void;
  updateBusinessStatus: (id: string, status: BusinessStatus) => Promise<void>;
  updateBusinessSubscription: (id: string, tier: SubscriptionTier, expires: string) => Promise<void>;
  createBusiness: (business: Omit<Business, 'id' | 'stats' | 'createdAt'> & { password: string; name: string }) => Promise<void>;
  updateBusinessProfile: (business: Business) => Promise<void>;
  addCategory: (category: Omit<MenuCategory, 'id'>) => Promise<void>;
  updateCategory: (category: MenuCategory) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  addProduct: (product: Omit<MenuItem, 'id'>) => Promise<void>;
  updateProduct: (product: MenuItem) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  toggleProductAvailability: (productId: string) => Promise<void>;
  createSupportTicket: (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => Promise<void>;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => Promise<void>;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(body.error || 'Request failed');
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const path = window.location.pathname;
  const publicSlug = path.startsWith('/m/') ? path.slice(3) : '';
  const [role, setRole] = useState<UserRole>(publicSlug ? 'customer' : 'visitor');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [activeBusinessId, setActiveBusinessId] = useState('');
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [products, setProducts] = useState<MenuItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [currentLanguage, setCurrentLanguage] = useState<'en' | 'am' | 'om'>(() => {
    const saved = localStorage.getItem('amal_language');
    return saved === 'am' || saved === 'om' ? saved : 'en';
  });
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('amal_favorites') || '[]'); } catch { return []; }
  });
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    localStorage.setItem('amal_language', currentLanguage);
  }, [currentLanguage]);

  useEffect(() => {
    localStorage.setItem('amal_favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    api<AuthUser>('/api/auth/me').then(user => {
      setAuthUser(user);
      if (path === '/admin' && user.role === 'super_admin') {
        setRole('admin');
        api<any[]>('/api/admin/businesses').then(rows => setBusinesses(rows.map(row => ({
          id: row.id, slug: row.slug, name: row.name, tagline: row.tagline || '', category: row.category,
          status: row.status as BusinessStatus, membershipRole: row.membership_role, subscriptionTier: 'STANDARD' as SubscriptionTier, subscriptionExpires: '',
          logoUrl: row.logo_url || '', coverUrl: row.cover_url || '', description: row.description || '',
          address: row.address || '', city: row.city || 'Jimma, Ethiopia', phone: row.phone || '',
          whatsapp: row.whatsapp || '', email: row.email || '', socialLinks: {},
          openingHours: row.opening_hours || '', languages: row.languages || ['en'], theme: row.theme || {},
          stats: { totalViews: 0, qrScans: 0, favoritesCount: 0 }, createdAt: row.created_at || '',
        })))).catch(() => setBusinesses([]));
        api<any[]>('/api/admin/support-tickets').then(rows => setTickets(rows.map(row => ({
          id: row.id, businessId: row.business_id, businessName: row.business_name,
          subject: row.subject, message: row.message, priority: row.priority,
          status: row.status, createdAt: row.created_at,
        })))).catch(() => setTickets([]));
      }
      if (path === '/dashboard' && user.role === 'business_owner') {
        setRole('business');
        api<any[]>('/api/me/businesses').then(rows => {
          const mapped = rows.map(row => ({
            id: row.id, slug: row.slug, name: row.name, tagline: row.tagline || '', category: row.category,
            status: row.status as BusinessStatus, membershipRole: row.membership_role, subscriptionTier: 'STANDARD' as SubscriptionTier, subscriptionExpires: '',
            logoUrl: row.logo_url || '', coverUrl: row.cover_url || '', description: row.description || '',
            address: row.address || '', city: row.city || 'Jimma, Ethiopia', phone: row.phone || '',
            whatsapp: row.whatsapp || '', email: row.email || '', socialLinks: {},
            openingHours: row.opening_hours || '', languages: row.languages || ['en'], theme: row.theme || {},
            stats: { totalViews: 0, qrScans: 0, favoritesCount: 0 }, createdAt: row.created_at || '',
          }));
          setBusinesses(mapped);
          if (mapped[0]) setActiveBusinessId(mapped[0].id);
        }).catch(() => setBusinesses([]));
      }
    }).catch(() => setAuthUser(null));
  }, []);

  useEffect(() => {
    if (publicSlug || path === '/admin' || path === '/dashboard') return;
    api<any[]>('/api/public/businesses').then(rows => setBusinesses(rows.map(row => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      tagline: row.tagline || '',
      category: row.category,
      status: row.status,
      subscriptionTier: 'STANDARD' as SubscriptionTier,
      subscriptionExpires: '',
      logoUrl: row.logo_url || '',
      coverUrl: row.cover_url || '',
      description: row.description || '',
      address: row.address || '',
      city: row.city || 'Jimma, Ethiopia',
      phone: row.phone || '',
      whatsapp: row.whatsapp || '',
      email: '',
      socialLinks: {},
      openingHours: row.opening_hours || '',
      languages: row.languages || ['en'],
      theme: row.theme || {},
      stats: { totalViews: 0, qrScans: 0, favoritesCount: 0 },
      createdAt: row.created_at || '',
    })))).catch(() => setBusinesses([]));
  }, [publicSlug, path]);

  useEffect(() => {
    if (!publicSlug) return;
    fetch(`/api/public/menus/${encodeURIComponent(publicSlug)}`, { credentials: 'include' })
      .then(async response => {
        if (!response.ok) throw new Error(response.status === 404 ? 'Menu unavailable' : 'Unable to load menu');
        return response.json();
      })
      .then((payload: any) => {
        const publicBusiness: Business = {
          id: payload.business.slug,
          slug: payload.business.slug,
          name: payload.business.name,
          tagline: payload.business.tagline || '',
          category: payload.business.category,
          status: payload.business.status,
          subscriptionTier: 'STANDARD' as SubscriptionTier,
          subscriptionExpires: '',
          logoUrl: payload.business.logo_url || '',
          coverUrl: payload.business.cover_url || '',
          description: payload.business.description || '',
          address: payload.business.address || '',
          city: payload.business.city || 'Jimma, Ethiopia',
          phone: payload.business.phone || '',
          whatsapp: payload.business.whatsapp || '',
          email: '',
          socialLinks: {},
          openingHours: payload.business.opening_hours || '',
          languages: payload.business.languages || ['en'],
          theme: payload.business.theme || { primaryColor: '#08261B', secondaryColor: '#F5B82E', fontFamily: 'Plus Jakarta Sans', template: 'modern' },
          stats: { totalViews: 0, qrScans: 0, favoritesCount: 0 },
          createdAt: '',
        };
        setBusinesses([publicBusiness]);
        setActiveBusinessId(publicBusiness.slug);
        setCategories(payload.categories.map((category: any) => ({
          id: category.id,
          businessId: publicBusiness.id,
          name: category.name,
          description: category.description,
          displayOrder: category.displayOrder,
          isActive: category.isActive,
        })));
        setProducts(payload.categories.flatMap((category: any) => category.products.map((product: any) => ({
          id: product.id,
          businessId: publicBusiness.id,
          categoryId: product.categoryId,
          name: product.name,
          description: product.description,
          priceETB: Number(product.priceETB),
          promotionalPriceETB: product.promotionalPriceETB == null ? undefined : Number(product.promotionalPriceETB),
          image: product.image || '',
          videoUrl: product.videoUrl,
          isAvailable: product.isAvailable,
          isRecommended: product.isRecommended,
          isPopular: product.isPopular,
          tags: product.tags,
          ingredients: product.ingredients,
          allergens: product.allergens,
          displayOrder: 0,
        }))));
      })
      .catch(error => showToast(error.message, 'error'));
  }, [publicSlug]);

  useEffect(() => {
    if (!activeBusinessId || publicSlug || path !== '/dashboard') return;
    let cancelled = false;

    Promise.all([
      api<any[]>(`/api/businesses/${activeBusinessId}/categories`),
      api<any[]>(`/api/businesses/${activeBusinessId}/products`),
      api<any[]>(`/api/businesses/${activeBusinessId}/support-tickets`),
    ])
      .then(([categoryRows, productRows, ticketRows]) => {
        if (cancelled) return;
        setCategories(categoryRows.map(row => ({
          id: row.id,
          businessId: row.business_id,
          name: row.name || { en: '', am: '', om: '' },
          description: row.description || { en: '', am: '', om: '' },
          displayOrder: Number(row.display_order || 0),
          isActive: Boolean(row.is_active),
        })));
        setProducts(productRows.map(row => ({
          id: row.id,
          businessId: row.business_id,
          categoryId: row.category_id,
          name: row.name || { en: '', am: '', om: '' },
          description: row.description || { en: '', am: '', om: '' },
          priceETB: Number(row.price_etb || 0),
          promotionalPriceETB: row.promotional_price_etb == null ? undefined : Number(row.promotional_price_etb),
          image: row.image_url || '',
          videoUrl: row.video_url || undefined,
          isAvailable: Boolean(row.is_available),
          isRecommended: Boolean(row.is_recommended),
          isPopular: Boolean(row.is_popular),
          tags: Array.isArray(row.tags) ? row.tags : [],
          ingredients: row.ingredients || { en: [], am: [], om: [] },
          allergens: Array.isArray(row.allergens) ? row.allergens : [],
          displayOrder: Number(row.display_order || 0),
        })));
        setTickets(ticketRows.map(row => ({
          id: row.id, businessId: activeBusinessId,
          businessName: businesses.find(item => item.id === activeBusinessId)?.name || '',
          subject: row.subject, message: row.message, priority: row.priority,
          status: row.status, createdAt: row.created_at,
        })));
      })
      .catch(error => {
        if (!cancelled) showToast(error.message || 'Unable to load this business menu', 'error');
      });

    return () => {
      cancelled = true;
    };
  }, [activeBusinessId, publicSlug, path]);

  const login = async (email: string, password: string) => {
    const user = await api<AuthUser>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    setAuthUser(user);
    setRole(user.role === 'super_admin' ? 'admin' : user.role === 'business_owner' ? 'business' : 'customer');
    return user;
  };

  const logout = async () => {
    await api<void>('/api/auth/logout', { method: 'POST', body: '{}' });
    setAuthUser(null);
    setRole('visitor');
  };

  const updateBusinessStatus = async (id: string, status: BusinessStatus) => {
    await api(`/api/admin/businesses/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    setBusinesses(previous => previous.map(business => business.id === id ? { ...business, status } : business));
  };

  const updateBusinessSubscription = async () => {
    throw new Error('Subscription management requires manual payment verification and is not yet enabled');
  };

  const createBusiness = async (business: Omit<Business, 'id' | 'stats' | 'createdAt'> & { password: string; name: string }) => {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: business.email,
        password: business.password,
        name: business.name,
        businessName: business.name,
        category: business.category,
        phone: business.phone,
        whatsapp: business.whatsapp,
        address: business.address,
      }),
    });
  };

  const updateBusinessProfile = async (business: Business) => {
    if (!business.id) throw new Error('Business ID is unavailable');
    await api(`/api/businesses/${business.id}/profile`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: business.name, tagline: business.tagline, phone: business.phone,
        whatsapp: business.whatsapp, address: business.address,
        description: business.description, openingHours: business.openingHours,
      }),
    });
    setBusinesses(previous => previous.map(item => item.id === business.id ? business : item));
  };

  const addCategory = async (category: Omit<MenuCategory, 'id'>) => {
    if (!activeBusinessId) throw new Error('No active business');
    const created = await api<any>(`/api/businesses/${activeBusinessId}/categories`, {
      method: 'POST',
      body: JSON.stringify({ name: category.name, description: category.description, displayOrder: category.displayOrder }),
    });
    setCategories(previous => [...previous, { ...category, id: created.id }]);
  };
  const updateCategory = async (category: MenuCategory) => {
    if (!activeBusinessId) throw new Error('No active business');
    await api(`/api/businesses/${activeBusinessId}/categories/${category.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: category.name, description: category.description,
        displayOrder: category.displayOrder, isActive: category.isActive,
      }),
    });
    setCategories(previous => previous.map(item => item.id === category.id ? category : item));
  };
  const deleteCategory = async (categoryId: string) => {
    if (!activeBusinessId) throw new Error('No active business');
    await api<void>(`/api/businesses/${activeBusinessId}/categories/${categoryId}`, { method: 'DELETE' });
    setCategories(previous => previous.filter(item => item.id !== categoryId));
  };

  const addProduct = async (product: Omit<MenuItem, 'id'>) => {
    if (!activeBusinessId) throw new Error('No active business');
    const created = await api<any>(`/api/businesses/${activeBusinessId}/products`, {
      method: 'POST',
      body: JSON.stringify({
        categoryId: product.categoryId,
        name: product.name,
        description: product.description,
        priceETB: product.priceETB,
        promotionalPriceETB: product.promotionalPriceETB,
        imageUrl: product.image,
        videoUrl: product.videoUrl,
        isAvailable: product.isAvailable,
        isRecommended: product.isRecommended,
        isPopular: product.isPopular,
        tags: product.tags,
        ingredients: product.ingredients,
        allergens: product.allergens,
        displayOrder: product.displayOrder,
      }),
    });
    setProducts(previous => [...previous, { ...product, id: created.id }]);
  };
  const updateProduct = async (product: MenuItem) => {
    if (!activeBusinessId) throw new Error('No active business');
    await api(`/api/businesses/${activeBusinessId}/products/${product.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        categoryId: product.categoryId, name: product.name, description: product.description,
        priceETB: product.priceETB, promotionalPriceETB: product.promotionalPriceETB ?? null,
        imageUrl: product.image || null, videoUrl: product.videoUrl || null,
        isAvailable: product.isAvailable, isRecommended: product.isRecommended, isPopular: product.isPopular,
        tags: product.tags, ingredients: product.ingredients, allergens: product.allergens,
        displayOrder: product.displayOrder,
      }),
    });
    setProducts(previous => previous.map(item => item.id === product.id ? product : item));
  };
  const deleteProduct = async (productId: string) => {
    if (!activeBusinessId) throw new Error('No active business');
    await api<void>(`/api/businesses/${activeBusinessId}/products/${productId}`, { method: 'DELETE' });
    setProducts(previous => previous.filter(item => item.id !== productId));
  };
  const toggleProductAvailability = async (productId: string) => {
    const product = products.find(item => item.id === productId);
    if (!product) throw new Error('Product not found');
    await updateProduct({ ...product, isAvailable: !product.isAvailable });
  };
  const createSupportTicket = async (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => {
    const created = await api<any>(`/api/businesses/${ticket.businessId}/support-tickets`, {
      method: 'POST',
      body: JSON.stringify({ subject: ticket.subject, message: ticket.message, priority: ticket.priority }),
    });
    setTickets(previous => [{
      ...ticket, id: created.id, createdAt: created.created_at, status: created.status,
    }, ...previous]);
    showToast('Support request submitted successfully', 'success');
  };
  const updateTicketStatus = async (ticketId: string, status: SupportTicket['status']) => {
    await api(`/api/admin/support-tickets/${ticketId}`, {
      method: 'PATCH', body: JSON.stringify({ status }),
    });
    setTickets(previous => previous.map(ticket => ticket.id === ticketId ? { ...ticket, status } : ticket));
  };

  const toggleFavorite = (itemId: string) => {
    setFavorites(previous => previous.includes(itemId) ? previous.filter(id => id !== itemId) : [...previous, itemId]);
  };
  const addRecentlyViewed = (businessId: string) => {
    setRecentlyViewed(previous => [businessId, ...previous.filter(id => id !== businessId)].slice(0, 5));
  };

  return (
    <AppContext.Provider value={{
      role, setRole, authUser, login, logout, activeBusinessId, setActiveBusinessId,
      businesses, categories, products, tickets, auditLogs, currentLanguage, setCurrentLanguage,
      favorites, toggleFavorite, recentlyViewed, addRecentlyViewed,
      updateBusinessStatus, updateBusinessSubscription, createBusiness, updateBusinessProfile,
      addCategory, updateCategory, deleteCategory, addProduct, updateProduct, deleteProduct,
      toggleProductAvailability, createSupportTicket, updateTicketStatus, toast, showToast,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
