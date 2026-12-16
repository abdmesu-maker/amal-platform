export type UserRole = 'admin' | 'business' | 'customer' | 'visitor';

export type SubscriptionTier = 'STANDARD' | 'PREMIUM' | 'PREMIUM++';

export type BusinessStatus = 'active' | 'pending' | 'suspended' | 'rejected';

export interface Business {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: string; // e.g., 'Restaurant', 'Cafe', 'Hotel', 'Juice House', 'Bakery'
  status: BusinessStatus;
  membershipRole?: 'owner' | 'manager' | 'staff';
  subscriptionTier: SubscriptionTier;
  subscriptionExpires: string;
  logoUrl: string;
  coverUrl: string;
  description: string;
  address: string;
  city: string; // Default 'Jimma, Ethiopia'
  phone: string;
  whatsapp: string;
  email: string;
  socialLinks: {
    facebook?: string;
    instagram?: string;
    telegram?: string;
  };
  openingHours: string;
  languages: ('en' | 'am' | 'om')[];
  theme: {
    primaryColor: string; // hex
    secondaryColor: string;
    fontFamily: string;
    template: 'modern' | 'classic' | 'bento' | 'minimal';
  };
  stats: {
    totalViews: number;
    qrScans: number;
    favoritesCount: number;
  };
  createdAt: string;
}

export interface MenuCategory {
  id: string;
  businessId: string;
  name: {
    en: string;
    am: string;
    om: string;
  };
  description?: {
    en: string;
    am: string;
    om: string;
  };
  displayOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  businessId: string;
  categoryId: string;
  name: {
    en: string;
    am: string;
    om: string;
  };
  description: {
    en: string;
    am: string;
    om: string;
  };
  priceETB: number;
  promotionalPriceETB?: number;
  image: string;
  videoUrl?: string;
  isAvailable: boolean;
  isRecommended: boolean;
  isPopular: boolean;
  tags: string[]; // e.g. ['Spicy', 'Vegetarian', 'Chef Special', 'Traditional']
  ingredients: {
    en: string[];
    am: string[];
    om: string[];
  };
  allergens?: string[];
  displayOrder: number;
}

export interface SupportTicket {
  id: string;
  businessId: string;
  businessName: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
  priority: 'low' | 'medium' | 'high';
}

export interface AuditLog {
  id: string;
  action: string;
  actor: string;
  role: string;
  details: string;
  timestamp: string;
}

export interface CustomerFavorite {
  businessId: string;
  itemId?: string;
  addedAt: string;
}
