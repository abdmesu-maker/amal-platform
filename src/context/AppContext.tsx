import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserRole, Business, MenuCategory, MenuItem, SupportTicket, AuditLog, BusinessStatus, SubscriptionTier } from '../types';
import { INITIAL_BUSINESSES, INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_SUPPORT_TICKETS, INITIAL_AUDIT_LOGS } from '../mockData';

interface AppContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  activeBusinessId: string;
  setActiveBusinessId: (id: string) => void;
  businesses: Business[];
  categories: MenuCategory[];
  products: MenuItem[];
  tickets: SupportTicket[];
  auditLogs: AuditLog[];
  currentLanguage: 'en' | 'am' | 'om';
  setCurrentLanguage: (lang: 'en' | 'am' | 'om') => void;
  favorites: string[]; // item IDs
  toggleFavorite: (itemId: string) => void;
  recentlyViewed: string[]; // business IDs
  addRecentlyViewed: (businessId: string) => void;
  
  // Actions
  updateBusinessStatus: (id: string, status: BusinessStatus) => void;
  updateBusinessSubscription: (id: string, tier: SubscriptionTier, expires: string) => void;
  createBusiness: (business: Omit<Business, 'id' | 'stats' | 'createdAt'>) => void;
  updateBusinessProfile: (business: Business) => void;
  
  // Menu management
  addCategory: (category: Omit<MenuCategory, 'id'>) => void;
  updateCategory: (category: MenuCategory) => void;
  deleteCategory: (categoryId: string) => void;
  
  addProduct: (product: Omit<MenuItem, 'id'>) => void;
  updateProduct: (product: MenuItem) => void;
  deleteProduct: (productId: string) => void;
  toggleProductAvailability: (productId: string) => void;
  
  // Support & Audit
  createSupportTicket: (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  
  // Notifications
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole>('visitor');
  const [activeBusinessId, setActiveBusinessId] = useState<string>('b1');
  const [businesses, setBusinesses] = useState<Business[]>(() => {
    const saved = localStorage.getItem('amal_businesses');
    return saved ? JSON.parse(saved) : INITIAL_BUSINESSES;
  });
  
  const [categories, setCategories] = useState<MenuCategory[]>(() => {
    const saved = localStorage.getItem('amal_categories');
    return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
  });
  
  const [products, setProducts] = useState<MenuItem[]>(() => {
    const saved = localStorage.getItem('amal_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [tickets, setTickets] = useState<SupportTicket[]>(() => {
    const saved = localStorage.getItem('amal_tickets');
    return saved ? JSON.parse(saved) : INITIAL_SUPPORT_TICKETS;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const saved = localStorage.getItem('amal_logs');
    return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
  });

  const [currentLanguage, setCurrentLanguage] = useState<'en' | 'am' | 'om'>('en');
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('amal_favorites');
    return saved ? JSON.parse(saved) : [];
  });

  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    const saved = localStorage.getItem('amal_recent');
    return saved ? JSON.parse(saved) : ['b1', 'b2'];
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    localStorage.setItem('amal_businesses', JSON.stringify(businesses));
  }, [businesses]);

  useEffect(() => {
    localStorage.setItem('amal_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('amal_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('amal_tickets', JSON.stringify(tickets));
  }, [tickets]);

  useEffect(() => {
    localStorage.setItem('amal_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('amal_favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('amal_recent', JSON.stringify(recentlyViewed));
  }, [recentlyViewed]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const logAction = (action: string, details: string) => {
    const newLog: AuditLog = {
      id: 'log_' + Date.now(),
      action,
      actor: role === 'admin' ? 'Super Admin' : role === 'business' ? 'Business Owner' : 'Customer',
      role: role.toUpperCase(),
      details,
      timestamp: new Date().toLocaleString()
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const updateBusinessStatus = (id: string, status: BusinessStatus) => {
    setBusinesses(prev => prev.map(b => b.id === id ? { ...b, status } : b));
    logAction('BUSINESS_STATUS_CHANGE', `Changed status of business ${id} to ${status}`);
    showToast(`Business status updated to ${status}`, 'success');
  };

  const updateBusinessSubscription = (id: string, tier: SubscriptionTier, expires: string) => {
    setBusinesses(prev => prev.map(b => b.id === id ? { ...b, subscriptionTier: tier, subscriptionExpires: expires } : b));
    logAction('SUBSCRIPTION_UPDATE', `Updated business ${id} subscription to ${tier}`);
    showToast(`Subscription updated to ${tier}`, 'success');
  };

  const createBusiness = (businessData: Omit<Business, 'id' | 'stats' | 'createdAt'>) => {
    const newId = 'b_' + Date.now();
    const newBusiness: Business = {
      ...businessData,
      id: newId,
      stats: { totalViews: 120, qrScans: 45, favoritesCount: 12 },
      createdAt: new Date().toISOString().split('T')[0]
    };
    setBusinesses(prev => [newBusiness, ...prev]);
    logAction('BUSINESS_CREATED', `Registered new business: ${newBusiness.name}`);
    showToast('Business registered successfully!', 'success');
  };

  const updateBusinessProfile = (updated: Business) => {
    setBusinesses(prev => prev.map(b => b.id === updated.id ? updated : b));
    logAction('BUSINESS_UPDATED', `Updated profile for ${updated.name}`);
    showToast('Business profile saved successfully!', 'success');
  };

  const addCategory = (catData: Omit<MenuCategory, 'id'>) => {
    const newCat: MenuCategory = {
      ...catData,
      id: 'c_' + Date.now()
    };
    setCategories(prev => [...prev, newCat]);
    logAction('CATEGORY_CREATED', `Added category: ${newCat.name.en}`);
    showToast('Category added successfully!', 'success');
  };

  const updateCategory = (updated: MenuCategory) => {
    setCategories(prev => prev.map(c => c.id === updated.id ? updated : c));
    showToast('Category updated!', 'success');
  };

  const deleteCategory = (categoryId: string) => {
    setCategories(prev => prev.filter(c => c.id !== categoryId));
    setProducts(prev => prev.filter(p => p.categoryId !== categoryId));
    showToast('Category and associated products removed', 'info');
  };

  const addProduct = (prodData: Omit<MenuItem, 'id'>) => {
    const newProd: MenuItem = {
      ...prodData,
      id: 'p_' + Date.now()
    };
    setProducts(prev => [newProd, ...prev]);
    logAction('PRODUCT_CREATED', `Added menu item: ${newProd.name.en}`);
    showToast('Menu item added successfully!', 'success');
  };

  const updateProduct = (updated: MenuItem) => {
    setProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
    showToast('Menu item updated successfully!', 'success');
  };

  const deleteProduct = (productId: string) => {
    setProducts(prev => prev.filter(p => p.id !== productId));
    showToast('Menu item deleted', 'info');
  };

  const toggleProductAvailability = (productId: string) => {
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, isAvailable: !p.isAvailable } : p));
    showToast('Item availability toggled', 'success');
  };

  const createSupportTicket = (ticketData: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => {
    const newTicket: SupportTicket = {
      ...ticketData,
      id: 't_' + Date.now(),
      status: 'open',
      createdAt: new Date().toLocaleString()
    };
    setTickets(prev => [newTicket, ...prev]);
    showToast('Support ticket submitted successfully!', 'success');
  };

  const updateTicketStatus = (ticketId: string, status: SupportTicket['status']) => {
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status } : t));
    showToast(`Ticket status updated to ${status}`, 'success');
  };

  const toggleFavorite = (itemId: string) => {
    setFavorites(prev => 
      prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]
    );
    showToast('Favorites updated', 'success');
  };

  const addRecentlyViewed = (businessId: string) => {
    setRecentlyViewed(prev => [businessId, ...prev.filter(id => id !== businessId)].slice(0, 5));
  };

  return (
    <AppContext.Provider
      value={{
        role,
        setRole,
        activeBusinessId,
        setActiveBusinessId,
        businesses,
        categories,
        products,
        tickets,
        auditLogs,
        currentLanguage,
        setCurrentLanguage,
        favorites,
        toggleFavorite,
        recentlyViewed,
        addRecentlyViewed,
        updateBusinessStatus,
        updateBusinessSubscription,
        createBusiness,
        updateBusinessProfile,
        addCategory,
        updateCategory,
        deleteCategory,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductAvailability,
        createSupportTicket,
        updateTicketStatus,
        toast,
        showToast
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
