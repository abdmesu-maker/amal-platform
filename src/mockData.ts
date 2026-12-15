import { Business, MenuCategory, MenuItem, SupportTicket, AuditLog } from './types';

export const INITIAL_BUSINESSES: Business[] = [
  {
    id: 'b1',
    slug: 'jimma-grand-hotel',
    name: 'Jimma Grand Hotel & Traditional Restaurant',
    tagline: 'Authentic Ethiopian Hospitality & Fine Dining in the Heart of Jimma',
    category: 'Hotel & Restaurant',
    status: 'active',
    subscriptionTier: 'PREMIUM++',
    subscriptionExpires: '2027-12-31',
    logoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=400',
    coverUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=1200',
    description: 'Experience the legendary coffee culture and exquisite traditional Ethiopian platters alongside continental specialties at Jimma Grand Hotel.',
    address: 'Bole Road, near University Main Gate, Jimma',
    city: 'Jimma, Ethiopia',
    phone: '+251 47 111 2345',
    whatsapp: '+251 91 234 5678',
    email: 'info@jimmagrand.et',
    socialLinks: {
      facebook: 'https://facebook.com/JimmaGrand',
      telegram: 'https://t.me/jimmagrand',
      instagram: 'https://instagram.com/jimmagrand'
    },
    openingHours: 'Mon - Sun: 6:00 AM - 11:30 PM',
    languages: ['en', 'am', 'om'],
    theme: {
      primaryColor: '#08261B',
      secondaryColor: '#F5B82E',
      fontFamily: 'Plus Jakarta Sans',
      template: 'bento'
    },
    stats: {
      totalViews: 14820,
      qrScans: 4320,
      favoritesCount: 890
    },
    createdAt: '2025-01-10'
  },
  {
    id: 'b2',
    slug: 'abesha-coffee-house',
    name: 'Abesha Coffee & Doro Wat House',
    tagline: 'The Birthplace of Coffee: Pure Arabica & Cultural Feasts',
    category: 'Café & Restaurant',
    status: 'active',
    subscriptionTier: 'PREMIUM',
    subscriptionExpires: '2027-09-15',
    logoUrl: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&q=80&w=400',
    coverUrl: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&q=80&w=1200',
    description: 'Serving freshly roasted Jimma forest coffee ceremonies, organic honey tea, and spiced Doro Wat prepared to ancient familial standards.',
    address: 'Merkato Square, Jimma',
    city: 'Jimma, Ethiopia',
    phone: '+251 47 211 9876',
    whatsapp: '+251 92 345 6789',
    email: 'hello@abeshacoffee.et',
    socialLinks: {
      telegram: 'https://t.me/abeshacoffee'
    },
    openingHours: 'Daily: 5:30 AM - 9:00 PM',
    languages: ['en', 'am', 'om'],
    theme: {
      primaryColor: '#0F3D2E',
      secondaryColor: '#15803D',
      fontFamily: 'Plus Jakarta Sans',
      template: 'modern'
    },
    stats: {
      totalViews: 9240,
      qrScans: 2840,
      favoritesCount: 654
    },
    createdAt: '2025-03-22'
  },
  {
    id: 'b3',
    slug: 'hidar-juice-pastry',
    name: 'Hidar Fresh Juice & Pastry Corner',
    tagline: 'Refreshing Avocados, Mangoes & Freshly Baked Pastries',
    category: 'Juice Bar & Bakery',
    status: 'active',
    subscriptionTier: 'STANDARD',
    subscriptionExpires: '2026-12-01',
    logoUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=400',
    coverUrl: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=1200',
    description: 'Famous for layered Jimma Special Avocado-Mango layered juices, fresh fruit cocktails, and buttery croissants.',
    address: 'Jiren Roundabout, Jimma',
    city: 'Jimma, Ethiopia',
    phone: '+251 47 312 4455',
    whatsapp: '+251 93 456 7890',
    email: 'contact@hidarjuice.et',
    socialLinks: {
      instagram: 'https://instagram.com/hidarjuice'
    },
    openingHours: 'Mon - Sun: 7:00 AM - 10:00 PM',
    languages: ['en', 'am'],
    theme: {
      primaryColor: '#15803D',
      secondaryColor: '#F5B82E',
      fontFamily: 'Plus Jakarta Sans',
      template: 'classic'
    },
    stats: {
      totalViews: 6120,
      qrScans: 1950,
      favoritesCount: 420
    },
    createdAt: '2025-06-05'
  },
  {
    id: 'b4',
    slug: 'nile-riverside-lounge',
    name: 'Nile Riverside Lounge & Grill',
    tagline: 'Sizzling Tibs, Cold Drinks & Sunset Views',
    category: 'Lounge & Grill',
    status: 'pending',
    subscriptionTier: 'STANDARD',
    subscriptionExpires: '2026-10-30',
    logoUrl: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&q=80&w=400',
    coverUrl: 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&q=80&w=1200',
    description: 'The premier riverside grill offering Awaze Tibs, grilled fish, St. George & Habesha draft beer, and live evening music.',
    address: 'Awetu River Bank, Jimma',
    city: 'Jimma, Ethiopia',
    phone: '+251 47 119 8833',
    whatsapp: '+251 94 567 8901',
    email: 'info@nileriverside.et',
    socialLinks: {
      facebook: 'https://facebook.com/NileRiverside'
    },
    openingHours: 'Tue - Sun: 4:00 PM - 2:00 AM',
    languages: ['en', 'am', 'om'],
    theme: {
      primaryColor: '#08261B',
      secondaryColor: '#22C55E',
      fontFamily: 'Plus Jakarta Sans',
      template: 'minimal'
    },
    stats: {
      totalViews: 1200,
      qrScans: 340,
      favoritesCount: 95
    },
    createdAt: '2026-02-10'
  }
];

export const INITIAL_CATEGORIES: MenuCategory[] = [
  // Jimma Grand Hotel (b1)
  {
    id: 'c1',
    businessId: 'b1',
    name: {
      en: 'Traditional Platters',
      am: 'የባህርይ ምግቦች',
      om: 'Nyaata Aadaa'
    },
    description: {
      en: 'Served with injera, made from high-grade teff flour with traditional spiced stews.',
      am: 'ከጤፍ እንጀራ እና ከተለያዩ ወጦች ጋር የሚቀርብ።',
      om: 'Injera qulqulluu fi marqaafi wotiiwwan aadaatiin dhiyaata.'
    },
    displayOrder: 1,
    isActive: true
  },
  {
    id: 'c2',
    businessId: 'b1',
    name: {
      en: 'Coffee & Hot Drinks',
      am: 'ቡና እና ትኩስ መጠጦች',
      om: 'Bunna fi Dhugaatii Ho’aa'
    },
    description: {
      en: 'Authentic Jimma forest coffee ceremony & spiced tea.',
      am: 'የጅማ ጫካ የቡና ሥነ-ሥርዓት እና ቅመም ሻይ።',
      om: 'Bunna Jimmaa fi shaayii qamamii aadaa.'
    },
    displayOrder: 2,
    isActive: true
  },
  {
    id: 'c3',
    businessId: 'b1',
    name: {
      en: 'Grills & Tibs',
      am: 'ጥብስ እና ስጋዎች',
      om: 'Foon Qalamee fi Tibs'
    },
    description: {
      en: 'Sizzling beef and lamb tibs cooked with rosemary and berbere.',
      am: 'በሮዝሜሪ እና በርበሬ የተዘጋጀ ትኩስ የጥብስ ምርጫ።',
      om: 'Foon loonii fi hoolaa qamalla'
    },
    displayOrder: 3,
    isActive: true
  },
  // Abesha Coffee House (b2)
  {
    id: 'c4',
    businessId: 'b2',
    name: {
      en: 'Coffee & Ceremonies',
      am: 'ቡና እና የቡና እራት',
      om: 'Sirna Bunna'
    },
    description: {
      en: 'Traditional clay pot coffee roasted live.',
      am: 'በሸክላ ጀበና የሚፈላ የጅማ ቡና።',
      om: 'Bunna jabanaa aadaa.'
    },
    displayOrder: 1,
    isActive: true
  },
  {
    id: 'c5',
    businessId: 'b2',
    name: {
      en: 'Breakfast & Snacks',
      am: 'ቁርስ እና መክሰስ',
      om: 'Raashii Ganamaa'
    },
    description: {
      en: 'Chechebsa, Genfo, and organic honey.',
      am: 'ጨጨብሳ፣ ገንፎ እና ንጹህ ማር።',
      om: 'Chechebsaa, Genfoo fi damma qulqulluu.'
    },
    displayOrder: 2,
    isActive: true
  },
  // Hidar Juice Bar (b3)
  {
    id: 'c6',
    businessId: 'b3',
    name: {
      en: 'Special Layered Juices',
      am: 'ልዩ የፍራፍሬ ጭማቂዎች',
      om: 'Juusii Addaa'
    },
    description: {
      en: 'Avocado, Mango, Papaya & Strawberry layers.',
      am: 'አቮካዶ፣ ማንጎ፣ ፓፓያ እና እንጆሪ የተደራረቡ ጭማቂዎች።',
      om: 'Juusii Avokaadoo, Maangoo fi Papayyaa.'
    },
    displayOrder: 1,
    isActive: true
  },
  {
    id: 'c7',
    businessId: 'b3',
    name: {
      en: 'Pastries & Cake',
      am: 'នំ እና ኬኮች',
      om: 'Keekii fi Paastrii'
    },
    description: {
      en: 'Freshly baked daily pastries.',
      am: 'በእለቱ የተጋገሩ ጣፋጭ ኬኮች።',
      om: 'Keekii haarawa.'
    },
    displayOrder: 2,
    isActive: true
  }
];

export const INITIAL_PRODUCTS: MenuItem[] = [
  // Jimma Grand Hotel (b1)
  {
    id: 'p1',
    businessId: 'b1',
    categoryId: 'c1',
    name: {
      en: 'Grand Beyaynetu (Vegetarian Platter)',
      am: 'ልዩ የጾም በያይነት',
      om: 'Beyaynetu Atakiltii'
    },
    description: {
      en: 'A colorful assortment of lentils, split peas, collard greens, shiro, and vegetable salads over soft injera.',
      am: 'ምስር ወጥ፣ ክክ፣ ጎመን፣ ሽሮ እና የተለያዩ አትክልቶች በለስላሳ እንጀራ ላይ የሚቀርብ።',
      om: 'Atakiltii garaagaraa injera laafaa irratti dhiyaatu.'
    },
    priceETB: 450,
    promotionalPriceETB: 399,
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=600',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-plate-with-vegetables-and-meat-close-up-41551-large.mp4',
    isAvailable: true,
    isRecommended: true,
    isPopular: true,
    tags: ['Vegetarian', 'Traditional', 'Chef Special'],
    ingredients: {
      en: ['Teff Injera', 'Red Lentils', 'Yellow Split Peas', 'Collard Greens', 'Chickpea Flour Shiro'],
      am: ['የጤፍ እንጀራ', 'ምስር ወጥ', 'ክክ', 'የሐበሻ ጎመን', 'የሽሮ ወጥ'],
      om: ['Injera Teff', 'Misir', 'Kik', 'Gomen', 'Shiro']
    },
    allergens: ['None'],
    displayOrder: 1
  },
  {
    id: 'p2',
    businessId: 'b1',
    categoryId: 'c1',
    name: {
      en: 'Doro Wat Special (Spiced Chicken Stew)',
      am: 'ልዩ የዶሮ ወጥ ከእንቁላል ጋር',
      om: 'Doro Wot Addaa'
    },
    description: {
      en: 'Slow-simmered farm chicken in rich berbere sauce with clarified butter (niter kibe) and hard-boiled egg.',
      am: 'በበርበሬ እና በጥሩ ቅቤ ለሰዓታት የተከተፈ የሀገር ውስጥ ዶሮ ከእንቁላል ጋር።',
      om: 'Lukkuu qullaa’aa berberee fi qibeetiin tolche.'
    },
    priceETB: 680,
    image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&q=80&w=600',
    isAvailable: true,
    isRecommended: true,
    isPopular: true,
    tags: ['Spicy', 'Traditional', 'Best Seller'],
    ingredients: {
      en: ['Farm Chicken', 'Berbere Spice', 'Red Onions', 'Niter Kibe', 'Boiled Egg', 'Injera'],
      am: ['የሀገር ዶሮ', 'በርበሬ', 'ቀይ ሽንኩርት', 'የገበያ ቅቤ', 'እንቁላል', 'እንጀራ'],
      om: ['Lukkuu', 'Berbere', 'Qullubbii', 'Qibe', 'Injera']
    },
    allergens: ['Eggs'],
    displayOrder: 2
  },
  {
    id: 'p3',
    businessId: 'b1',
    categoryId: 'c2',
    name: {
      en: 'Jimma Forest Coffee Ceremony Cup',
      am: 'የጅማ ጫካ የቡና ፍላፍል',
      om: 'Bunna Jimmaa Qulqulluu'
    },
    description: {
      en: 'Freshly roasted Arabica beans brewed in a traditional clay jabana, served with popcorn.',
      am: 'በሸክላ ጀበና የተፈላ ትኩስ የአረቢካ ቡና ከነቆሎ ጋር።',
      om: 'Bunna jabanaa aadaa qamadii wajjin.'
    },
    priceETB: 80,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&q=80&w=600',
    isAvailable: true,
    isRecommended: true,
    isPopular: true,
    tags: ['Coffee', 'Traditional', 'Must Try'],
    ingredients: {
      en: ['Jimma Arabica Coffee Beans', 'Fresh Water', 'Popcorn'],
      am: ['የአረቢካ ቡና ጥራጥሬ', 'ውሃ', 'ነቆሎ'],
      om: ['Bunna Arabika', 'Bishaan', 'Qamadii']
    },
    displayOrder: 1
  },
  {
    id: 'p4',
    businessId: 'b1',
    categoryId: 'c3',
    name: {
      en: 'Awaze Tibs (Sizzling Beef Cubes)',
      am: 'አዋዜ ጥብስ',
      om: 'Tibs Awazee'
    },
    description: {
      en: 'Tender beef cubes tossed in spicy Awaze sauce, garlic, onions, and fresh green peppers.',
      am: 'ለስላሳ ስጋ በአዋዜ ቅመም፣ ሽንኩርት እና አረንጓዴ ቃሪያ የተጠበሰ።',
      om: 'Foon loonii awazee fi qullubbii wajjin qallame.'
    },
    priceETB: 520,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=600',
    isAvailable: true,
    isRecommended: false,
    isPopular: true,
    tags: ['Meat', 'Spicy', 'Popular'],
    ingredients: {
      en: ['Beef Cubes', 'Awaze Paste', 'Garlic', 'Green Chilies', 'Rosemary'],
      am: ['የስጋ ቁርጥራጮች', 'አዋዜ', 'ነጭ ሽንኩርት', 'ቃሪያ', 'ሮዝሜሪ'],
      om: ['Foon', 'Awazee', 'Qullubbii adii', 'Qariyaa']
    },
    displayOrder: 1
  },

  // Abesha Coffee House (b2)
  {
    id: 'p5',
    businessId: 'b2',
    categoryId: 'c5',
    name: {
      en: 'Traditional Chechebsa with Honey & Butter',
      am: 'የቤተሰብ ጨጨብሳ በንጹህ ማር እና ቅቤ',
      om: 'Chechebsaa Aadaa Damma Wajjin'
    },
    description: {
      en: 'Shredded flatbread fried in spiced butter and berbere, drizzled with organic highland honey.',
      am: 'የተከተፈ ዳቦ በቅቤ እና በርበሬ ተደርጎ በንጹህ ማር የሚቀርብ።',
      om: 'Daabboo qallame qibeefi damma qulqulluu wajjin.'
    },
    priceETB: 220,
    promotionalPriceETB: 180,
    image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&q=80&w=600',
    isAvailable: true,
    isRecommended: true,
    isPopular: true,
    tags: ['Breakfast', 'Traditional', 'Sweet'],
    ingredients: {
      en: ['Wheat Flour Bread', 'Niter Kibe', 'Berbere', 'Highland Honey'],
      am: ['የስንዳ ዳቦ', 'ቅቤ', 'በርበሬ', 'ማር'],
      om: ['Daabboo qamadii', 'Qibe', 'Berbere', 'Damma']
    },
    displayOrder: 1
  },

  // Hidar Juice Bar (b3)
  {
    id: 'p6',
    businessId: 'b3',
    categoryId: 'c6',
    name: {
      en: 'Jimma Special 3-Layer Juice',
      am: 'ጅማ ስፔሻል 3-ደረጃ ፍራፍሬ ጭማቂ',
      om: 'Juusii Sadarkaa 3 Addaa Jimmaa'
    },
    description: {
      en: 'Stunning layers of fresh avocado, mango, and strawberry juice topped with fruit chunks.',
      am: 'የአቮካዶ፣ ማንጎ እና እንጆሪ ውብ ንብርብር ጭማቂ።',
      om: 'Avokaadoo, maangoo fiistiraawberii walitti qindaa’e.'
    },
    priceETB: 160,
    image: 'https://images.unsplash.com/photo-1622543925917-763c33d1a66f?auto=format&fit=crop&q=80&w=600',
    isAvailable: true,
    isRecommended: true,
    isPopular: true,
    tags: ['Juice', 'Fresh', 'Vitamin Rich'],
    ingredients: {
      en: ['Avocado', 'Mango', 'Strawberry', 'Sugar Syrup', 'Lime'],
      am: ['አቮካዶ', 'ማንጎ', 'እንጆሪ', 'ስኳር ርሮ', 'ሎሚ'],
      om: ['Avokaadoo', 'Maangoo', 'Stiraawberii', 'Bishaan sukkara']
    },
    displayOrder: 1
  }
];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 't1',
    businessId: 'b3',
    businessName: 'Hidar Fresh Juice & Pastry Corner',
    subject: 'Request for custom QR print templates',
    message: 'Hello AMAL support, can you provide high-res SVG table tent templates for our new juice bar tables?',
    status: 'open',
    createdAt: '2026-12-14 10:30 AM',
    priority: 'medium'
  },
  {
    id: 't2',
    businessId: 'b2',
    businessName: 'Abesha Coffee & Doro Wat House',
    subject: 'Upgrade to Premium++ subscription',
    message: 'We want to add our second branch in Jimma town. Please help us upgrade our plan.',
    status: 'in_progress',
    createdAt: '2026-12-12 02:15 PM',
    priority: 'high'
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log1',
    action: 'BUSINESS_APPROVED',
    actor: 'Super Admin (Alemayehu)',
    role: 'Super Admin',
    details: 'Approved business registration for Jimma Grand Hotel & Traditional Restaurant',
    timestamp: '2025-01-10 09:14 AM'
  },
  {
    id: 'log2',
    action: 'SUBSCRIPTION_UPGRADED',
    actor: 'Super Admin (Alemayehu)',
    role: 'Super Admin',
    details: 'Upgraded Jimma Grand Hotel to PREMIUM++ tier',
    timestamp: '2025-06-01 11:20 AM'
  },
  {
    id: 'log3',
    action: 'MENU_ITEM_PUBLISHED',
    actor: 'Moges Tadesse',
    role: 'Business Owner',
    details: 'Added Grand Beyaynetu to Jimma Grand Hotel menu',
    timestamp: '2026-12-10 04:00 PM'
  }
];
