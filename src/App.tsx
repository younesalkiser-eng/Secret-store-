import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './lib/supabase';
import { 
  ShoppingBag, Search, DollarSign, Menu, X, Heart, 
  Home, Grid, User, LogOut, Package, Clock, 
  RefreshCcw, Truck, CheckCircle, Trash2, Edit3, PlusCircle,
  Copy, Phone, MapPin, AlertTriangle, ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// ================= CONFIG =================
const CONFIG = {
  rates: { SAR: 3.75, YER_N: 532.00, YER_S: 1573.00 },
  symbols: { SAR: 'ر.س', YER_N: 'ر.ي', YER_S: 'ر.ي.ج' },
  adminPhone: '967775957660',
  adminEmail: 'admin@secretstore.com',
  payments: [
    { id: 'k_n', name: 'كريمي شمالي', platform: 'Kurimi', number: '3113593023', color: '#10b981', region: 'YER_N' },
    { id: 'k_s', name: 'كريمي سعودي', platform: 'Kurimi', number: '3113609361', color: '#059669', region: 'SAR' },
    { id: 'k_g', name: 'كريمي جنوبي', platform: 'Kurimi', number: '3142250868', color: '#0d9488', region: 'YER_S' },
    { id: 'jeeb', name: 'نقطة جيب', platform: 'Jeeb', number: '544831', color: '#2563eb', region: 'ALL' },
    { id: 'jawali', name: 'نقطة جوالي', platform: 'Jawali', number: '910142', color: '#7c3aed', region: 'ALL' },
    { id: 'floosk', name: 'نقطة فلوسك', platform: 'Floosk', number: '926685', color: '#ea580c', region: 'ALL' },
    { id: 'k_point', name: 'نقطة كريمي', platform: 'Kurimi Point', number: '1361041', color: '#0891b2', region: 'ALL' }
  ],
  defaultSizes: ['S', 'M', 'L', 'XL', 'XXL'],
  defaultColors: [
    { name: 'أسود', hex: '#111' }, { name: 'أبيض', hex: '#f5f5f5' }, { name: 'رمادي', hex: '#999' },
    { name: 'كحلي', hex: '#1a365d' }, { name: 'بني', hex: '#8B4513' }, { name: 'أخضر', hex: '#2d5016' },
    { name: 'وردي', hex: '#e91e63' }, { name: 'بيج', hex: '#d4a574' }
  ],
  cats: ['نسائي', 'بناتي', 'ولادي', 'عروض', 'جديد']
};

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  images: string[]; // Added list of images
  stock: number;
  cats: string[];
  sale: boolean;
  desc?: string;
  sizes?: string[];
  colors?: string[];
}

interface CartItem {
  id: string;
  qty: number;
  size: string;
  color: string;
  product?: string;
  price?: number;
  img?: string;
}

interface Order {
  id: string;
  tracking: string;
  customer: string;
  phone: string;
  address: string;
  notes: string;
  total: number;
  currency: string;
  payment: string;
  status: string;
  date: string;
  items: any[];
}

export default function App() {
  // ================= STATE =================
  const [session, setSession] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(localStorage.getItem('ss_isAdmin') === 'true');
  const [page, setPage] = useState('home');
  const [currency, setCurrency] = useState(localStorage.getItem('ss_cur') || 'SAR');
  const [cart, setCart] = useState<CartItem[]>(JSON.parse(localStorage.getItem('ss_cart') || '[]'));
  const [wishlist, setWishlist] = useState<string[]>(JSON.parse(localStorage.getItem('ss_wish') || '[]'));
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCurrencyModalOpen, setIsCurrencyModalOpen] = useState(false);
  const [adminTab, setAdminTab] = useState('orders');
  const [toasts, setToasts] = useState<string[]>([]);
  const [trackingCode, setTrackingCode] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  
  // Auth states
  const [authTab, setAuthTab] = useState('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regPassConfirm, setRegPassConfirm] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [adminPin, setAdminPin] = useState('');

  // Admin Product Form State
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [apName, setApName] = useState('');
  const [apPrice, setApPrice] = useState('');
  const [apStock, setApStock] = useState('');
  const [apDesc, setApDesc] = useState('');
  const [apImg, setApImg] = useState('');
  const [apImages, setApImages] = useState<string[]>([]); // Multiple images state
  const [apCats, setApCats] = useState<string[]>([]);
  const [apSizes, setApSizes] = useState<string[]>([]);
  const [apColors, setApColors] = useState<string[]>([]);
  const [apCustomSizes, setApCustomSizes] = useState('');
  const [apCustomColors, setApCustomColors] = useState('');

  // ================= EFFECTS =================
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const loadData = async () => {
      // Products
      const { data: prodData } = await supabase.from('products').select('*');
      if (prodData) setProducts(prodData);
      
      // Orders (for admin)
      if (isAdmin) {
        const { data: ordData } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
        if (ordData) setOrders(ordData);
      } else {
        // Only load user's orders or keep empty
        setOrders(JSON.parse(localStorage.getItem('ss_orders') || '[]'));
      }
    };
    loadData();
  }, [isAdmin]);

  useEffect(() => {
    localStorage.setItem('ss_cur', currency);
    localStorage.setItem('ss_cart', JSON.stringify(cart));
    localStorage.setItem('ss_wish', JSON.stringify(wishlist));
    localStorage.setItem('ss_isAdmin', isAdmin.toString());
    localStorage.setItem('ss_orders', JSON.stringify(orders));
  }, [currency, cart, wishlist, isAdmin, orders]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % 3);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  // ================= UTILS =================
  const formatPrice = (usd: number) => {
    const converted = Math.round(usd * (CONFIG.rates as any)[currency]);
    return `${converted.toLocaleString('ar-EG')} ${(CONFIG.symbols as any)[currency]}`;
  };

  const showToast = (msg: string) => {
    setToasts(prev => [...prev, msg]);
    setTimeout(() => {
      setToasts(prev => prev.slice(1));
    }, 2500);
  };

  const isYER_S = currency === 'YER_S';

  // ================= ACTIONS =================
  const doLogin = async () => {
    if (!loginEmail || !loginPass) {
      setAuthError('يرجى إدخال البريد وكلمة المرور');
      return;
    }
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: loginPass });
    if (error) setAuthError(error.message);
    
    // Check admin PIN if entered
    if (adminPin === '775957660779225741') {
      setIsAdmin(true);
    }
  };

  const doGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
  };

  const doRegister = async () => {
    if (!regName || !regEmail || !regPass || !regPassConfirm) {
      setAuthError('يرجى ملء جميع الحقول');
      return;
    }
    if (regPass !== regPassConfirm) {
      setAuthError('كلمات المرور غير متطابقة');
      return;
    }
    const { error } = await supabase.auth.signUp({
      email: regEmail,
      password: regPass,
      options: { data: { full_name: regName } }
    });
    if (error) setAuthError(error.message);
    else setAuthSuccess('✅ تم إنشاء الحساب بنجاح! تحقق من بريدك');
  };

  const doLogout = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setUser(null);
    setSession(null);
  };

  const toggleWish = (id: string) => {
    setWishlist(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const addToCart = (p: Product, size?: string, color?: string) => {
    if (p.stock < 1) return;
    const finalSize = size || (p.sizes && p.sizes[0]) || CONFIG.defaultSizes[0];
    const finalColor = color || (p.colors && p.colors[0]) || CONFIG.defaultColors[0].name;
    
    setCart(prev => {
      const existing = prev.find(item => item.id === p.id && item.size === finalSize && item.color === finalColor);
      if (existing) {
        return prev.map(item => item === existing ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { id: p.id, qty: 1, size: finalSize, color: finalColor }];
    });
    showToast(`✅ تمت إضافة "${p.name}"`);
  };

  const updateCartQty = (index: number, delta: number) => {
    setCart(prev => prev.map((item, i) => {
      if (i === index) {
        const newQty = Math.max(1, item.qty + delta);
        return { ...item, qty: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const payment = formData.get('payment') as string;
    if (!payment) {
      showToast('⚠️ يرجى اختيار وسيلة دفع');
      return;
    }

    const total = cart.reduce((acc, item) => {
      const p = products.find(x => x.id === item.id);
      return acc + (p ? p.price * item.qty : 0);
    }, 0);

    const tracking = `SS-${Date.now().toString().slice(-6)}-${(Math.floor(Math.random() * 1000)).toString().padStart(3, '0')}`;
    
    const newOrder = {
      tracking,
      customer: formData.get('name'),
      phone: formData.get('phone'),
      address: `${formData.get('city')}، ${formData.get('address')}`,
      notes: formData.get('notes'),
      total,
      currency,
      payment,
      status: 'pending',
      date: new Date().toISOString(),
      items: cart.map(i => {
        const p = products.find(prod => prod.id === i.id);
        return {
          id: i.id,
          qty: i.qty,
          size: i.size,
          color: i.color,
          product: p?.name,
          img: p?.image
        };
      })
    };

    // Save to database if session exists, else local state
    if (session) {
      const { error } = await supabase.from('orders').insert([newOrder]);
      if (error) {
         showToast('❌ فشل في إرسال الطلب للسيفر');
      }
    }
    
    setOrders(prev => [newOrder as any, ...prev]);
    setCart([]);
    setPage('success');
    setTrackingCode(tracking);

    // WhatsApp Notification
    const adminMsg = `🚨 طلب جديد #${tracking}\n👤 ${newOrder.customer}\n📱 ${newOrder.phone}\n💰 ${formatPrice(total)}\n💳 ${payment}`;
    window.open(`https://wa.me/967782428248?text=${encodeURIComponent(adminMsg)}`, '_blank');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "bagz0ybc");

    try {
      showToast('⏳ جاري رفع الصورة...');
      const res = await fetch("https://api.cloudinary.com/v1_1/djxdxnz8m/image/upload", {
        method: "POST",
        body: formData
      });
      const data = await res.json();
      if (data.secure_url) {
        setApImages(prev => [...prev.slice(0, 4), data.secure_url]); // Max 5
        showToast('✅ تم رفع الصورة بنجاح');
      }
    } catch (err) {
      showToast('❌ فشل رفع الصورة');
    }
  };

  const saveProduct = async () => {
    const finalSizes = [...new Set([...apSizes, ...apCustomSizes.split(',').map(s => s.trim()).filter(Boolean)])];
    const finalColors = [...new Set([...apColors, ...apCustomColors.split(',').map(c => c.trim()).filter(Boolean)])];

    if (!apName || !apPrice || apCats.length === 0) {
      showToast('⚠️ أكمل البيانات المطلوبة');
      return;
    }

    const productData = {
      name: apName,
      price: parseFloat(apPrice),
      stock: parseInt(apStock) || 0,
      desc: apDesc,
      image: apImg || apImages[0] || 'https://via.placeholder.com/400x300?text=No+Image',
      images: apImages,
      cats: apCats,
      sizes: finalSizes,
      colors: finalColors,
      sale: apCats.includes('عروض')
    };

    let error;
    if (editingProduct) {
      const { error: err } = await supabase.from('products').update(productData).eq('id', editingProduct.id);
      error = err;
    } else {
      const { error: err } = await supabase.from('products').insert([productData]);
      error = err;
    }

    if (error) showToast(`❌ فشل الحفظ: ${error.message}`);
    else {
      showToast('✅ تم حفظ المنتج بنجاح');
      clearProductForm();
      // Reload products
      const { data } = await supabase.from('products').select('*');
      if (data) setProducts(data);
    }
  };

  const clearProductForm = () => {
    setEditingProduct(null);
    setApName('');
    setApPrice('');
    setApStock('');
    setApDesc('');
    setApImg('');
    setApImages([]);
    setApCats([]);
    setApSizes([]);
    setApColors([]);
    setApCustomSizes('');
    setApCustomColors('');
  };

  const editProduct = (p: Product) => {
    setEditingProduct(p);
    setApName(p.name);
    setApPrice(p.price?.toString() || '0');
    setApStock(p.stock?.toString() || '0');
    setApDesc(p.desc || '');
    setApImg(p.image);
    setApImages(p.images || [p.image]);
    setApCats(p.cats || []);
    setApSizes(p.sizes || []);
    setApColors(p.colors || []);
    showToast('📝 جاري تعديل المنتج');
  };

  const deleteProduct = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) showToast('❌ فشل الحذف');
    else {
      setProducts(prev => prev.filter(p => p.id !== id));
      showToast('🗑️ تم حذف المنتج');
    }
  };

  const updateOrderStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('orders').update({ status }).eq('id', id);
    if (error) showToast('❌ فشل التحديث');
    else {
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
      showToast('✅ تم تحديث الحالة');
    }
  };

  // ================= RENDERING HELPERS =================
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (p.cats && p.cats.some(c => c.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesCategory = activeCategory === 'all' || (p.cats && p.cats.includes(activeCategory)) || (activeCategory === 'عروض' && p.sale);
    return matchesSearch && matchesCategory;
  });

  const cartTotal = cart.reduce((acc, item) => {
    const p = products.find(x => x.id === item.id);
    return acc + (p ? p.price * item.qty : 0);
  }, 0);

  if (loading) return <div className="min-h-screen flex items-center justify-center">⏳ جاري التحميل...</div>;

  if (!session) {
    return (
      <div className="auth-page">
        <div className="logo-big">SEC<span>R</span>ET</div>
        <p className="tagline">المتجر السري للفتيات</p>
        <div className="auth-box">
          <div className="auth-tabs">
            <div className={`auth-tab ${authTab === 'login' ? 'active' : ''}`} onClick={() => setAuthTab('login')}>تسجيل الدخول</div>
            <div className={`auth-tab ${authTab === 'register' ? 'active' : ''}`} onClick={() => setAuthTab('register')}>إنشاء حساب</div>
          </div>
          
          {authTab === 'login' ? (
            <div>
              <div className="field"><label>البريد الإلكتروني</label><input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} placeholder="example@email.com" /></div>
              <div className="field"><label>كلمة المرور</label><input type="password" value={loginPass} onChange={e => setLoginPass(e.target.value)} placeholder="••••••••" /></div>
              <button className="btn-main" onClick={doLogin}>دخول</button>
              <div className="divider">أو</div>
              <button className="btn-google" onClick={doGoogleLogin}>
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="18" />
                المتابعة عبر جوجل
              </button>
            </div>
          ) : (
            <div>
              <div className="field"><label>الاسم الكامل</label><input type="text" value={regName} onChange={e => setRegName(e.target.value)} placeholder="أدخل اسمك الكامل" /></div>
              <div className="field"><label>البريد الإلكتروني</label><input type="email" value={regEmail} onChange={e => setRegEmail(e.target.value)} placeholder="example@email.com" /></div>
              <div className="field"><label>كلمة المرور</label><input type="password" value={regPass} onChange={e => setRegPass(e.target.value)} placeholder="••••••••" /></div>
              <div className="field"><label>تأكيد كلمة المرور</label><input type="password" value={regPassConfirm} onChange={e => setRegPassConfirm(e.target.value)} placeholder="••••••••" /></div>
              <button className="btn-main" onClick={doRegister}>إنشاء حساب جديد</button>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-dashed border-gray-200">
            <div className="field">
              <label className="text-[11px] text-gray-400">رمز الأدمن (اختياري)</label>
              <input type="password" value={adminPin} onChange={e => setAdminPin(e.target.value)} placeholder="أدخل رمز الأدمن" />
            </div>
          </div>
          
          {authError && <div className="error">{authError}</div>}
          {authSuccess && <div className="success-msg">{authSuccess}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Toast Manager */}
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[500] space-y-2">
        {toasts.map((msg, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="toast">
            {msg}
          </motion.div>
        ))}
      </div>

      {/* TOP BAR */}
      <div className="top-bar">
        <div className="icons">
          <div className="badge" data-count={cart.length} onClick={() => setPage('cart')}>
            <ShoppingBag />
          </div>
          <Search onClick={() => setPage('categories')} />
        </div>
        <div className="logo" onClick={() => setPage('home')}>SEC<span>R</span>ET</div>
        <div className="icons">
          <DollarSign onClick={() => setIsCurrencyModalOpen(true)} />
          <Menu onClick={() => setIsSidebarOpen(true)} />
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="search-bar">
        <div className="inner">
          <Search className="w-[18px] h-[18px] !stroke-gray-400" />
          <input 
            type="text" 
            placeholder="البحث عن منتج، فئة، أو ماركة" 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* CATEGORIES BUTTONS */}
      <div className="cats">
        <button className={activeCategory === 'all' ? 'active' : ''} onClick={() => {setActiveCategory('all'); setPage('home');}}>الكل</button>
        {CONFIG.cats.map(c => (
          <button key={c} className={activeCategory === c ? 'active' : ''} onClick={() => {setActiveCategory(c); setPage('home');}}>{c === 'عروض' ? '🔥 ' + c : c}</button>
        ))}
      </div>

      {/* PAGES */}
      <main className="pb-[80px]">
        {page === 'home' && (
          <div className="page active">
            {/* HERO SLIDER */}
            <div className="hero">
              <AnimatePresence mode="wait">
                <motion.div 
                  key={currentSlide}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="hero-slide active"
                >
                  <img src={
                    currentSlide === 0 ? "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&q=80" :
                    currentSlide === 1 ? "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80" :
                    "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&q=80"
                  } alt="" />
                  <div className="hero-content">
                    <h2>{currentSlide === 0 ? 'نسائي' : currentSlide === 1 ? 'مجموعة جديدة' : 'ولادي'}</h2>
                    <div className="pct">{currentSlide === 0 ? '50%' : currentSlide === 1 ? 'جديد' : '30%'}</div>
                    <div className="sub">{currentSlide === 0 ? 'لفترة محدودة فقط' : currentSlide === 1 ? 'تصاميم عصرية 2026' : 'خصم على المجموعة الفاخرة'}</div>
                    <button className="btn" onClick={() => setActiveCategory(currentSlide === 0 ? 'نسائي' : currentSlide === 1 ? 'بناتي' : 'ولادي')}>تسوق الآن</button>
                  </div>
                </motion.div>
              </AnimatePresence>
              <div className="dots">
                {[0,1,2].map(i => (
                  <span key={i} className={currentSlide === i ? 'active' : ''} onClick={() => setCurrentSlide(i)}></span>
                ))}
              </div>
            </div>

            <div className="promo-bar">🔥 عروض حصرية | خصومات تصل إلى 70% 🤩</div>

            <div className="section">
              <div className="section-head">
                <h2>جديدنا</h2>
                <a onClick={() => setPage('all-products')}>عرض الكل</a>
              </div>
              <div className="products-grid">
                {products.slice(0, 8).map(p => (
                  <ProductCard key={p.id} product={p} 
                    onOpen={() => { setSelectedProduct(p); setPage('product'); }} 
                    onToggleWish={() => toggleWish(p.id)}
                    isLiked={wishlist.includes(p.id)}
                    onAddToCart={() => addToCart(p)}
                    formatPrice={formatPrice}
                    isYER_S={isYER_S}
                  />
                ))}
              </div>
            </div>

            <div className="section">
              <div className="section-head">
                <h2>🔥 عروض خاصة</h2>
                <a onClick={() => setActiveCategory('عروض')}>المزيد</a>
              </div>
              <div className="products-grid">
                {products.filter(p => p.sale).map(p => (
                  <ProductCard key={p.id} product={p} 
                    onOpen={() => { setSelectedProduct(p); setPage('product'); }} 
                    onToggleWish={() => toggleWish(p.id)}
                    isLiked={wishlist.includes(p.id)}
                    onAddToCart={() => addToCart(p)}
                    formatPrice={formatPrice}
                    isYER_S={isYER_S}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {page === 'categories' && (
          <div className="page active px-4">
            <div className="py-6">
              <h2 className="text-3xl font-black text-black mb-1">اكتشفي مجموعتنا</h2>
              <p className="text-gray-400 text-sm">تسوقي حسب الفئة التي تفضلينها</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CONFIG.cats.map((c, idx) => {
                const images = [
                  "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=400&q=80",
                  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&q=80",
                  "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=400&q=80",
                  "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=400&q=80",
                  "https://images.unsplash.com/photo-1564257631407-4deb1f99d992?w=400&q=80"
                ];
                const count = products.filter(p => p.cats?.includes(c)).length;
                
                return (
                  <motion.div 
                    key={c}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => { setActiveCategory(c); setPage('home'); }}
                    className={`relative h-44 rounded-3xl overflow-hidden shadow-lg group cursor-pointer ${idx === 0 ? 'sm:col-span-2' : ''}`}
                  >
                    <img src={images[idx % images.length]} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={c} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute bottom-5 right-5 text-white">
                      <div className="text-xs font-bold uppercase tracking-widest text-white/70 mb-1">
                        {c === 'عروض' ? '🔥 تخفيضات' : c === 'جديد' ? '✨ وصل حديثاً' : 'قسم'}
                      </div>
                      <h3 className="text-2xl font-black">{c}</h3>
                      <div className="flex items-center gap-2 mt-1">
                         <span className="w-8 h-[2px] bg-red-600" />
                         <span className="text-[10px] font-bold">{count} منتج متوفر</span>
                      </div>
                    </div>
                    <div className="absolute top-5 left-5 bg-white/10 backdrop-blur-md p-2 rounded-full border border-white/20 opacity-0 group-hover:opacity-100 transition-opacity">
                       <ArrowRight className="w-5 h-5 text-white rotate-180" />
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-10 p-6 bg-black rounded-3xl text-white relative overflow-hidden">
               <div className="relative z-10">
                  <h4 className="text-xl font-bold mb-2">انضمي لنشرتنا</h4>
                  <p className="text-white/60 text-xs mb-4">احصلي على آخر العروض والمنتجات الحصرية فور وصولها</p>
                  <div className="flex gap-2">
                     <input type="email" placeholder="بريدك الإلكتروني" className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-sm focus:outline-none" />
                     <button className="bg-white text-black font-bold px-4 py-2 rounded-xl text-sm">اشتراك</button>
                  </div>
               </div>
               <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-red-600/20 rounded-full blur-3xl" />
            </div>
          </div>
        )}

        {page === 'product' && selectedProduct && (
          <div className="page active px-4 detail-page">
            <button className="detail-back mb-4" onClick={() => setPage('home')}>
              <ArrowRight className="rotate-180 ml-2" /> العودة للرئيسية
            </button>
            
            {/* Multi-Image Gallery */}
            <div className="relative group">
               <div className="detail-img shadow-lg">
                  <motion.img 
                    key={apImg || selectedProduct.image}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    src={apImg || selectedProduct.image} 
                    alt={selectedProduct.name} 
                    className="w-full h-full object-cover"
                  />
               </div>
               {selectedProduct.images && selectedProduct.images.length > 1 && (
                 <div className="flex gap-2 overflow-x-auto py-2 px-1 scrollbar-hide">
                    {selectedProduct.images.map((img, idx) => (
                      <img 
                        key={idx} 
                        src={img} 
                        onClick={() => setApImg(img)}
                        className={`w-16 h-20 object-cover rounded-lg cursor-pointer border-2 transition-all ${apImg === img || (!apImg && selectedProduct.image === img) ? 'border-black scale-105' : 'border-transparent opacity-70'}`}
                      />
                    ))}
                 </div>
               )}
            </div>

            <div className="mt-4">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-black mb-1">{selectedProduct.name}</h1>
                  <p className="text-sm text-gray-400">فئة: {selectedProduct.cats?.join('، ')}</p>
                </div>
                <div className="bg-red-50 text-red-600 p-2 rounded-full" onClick={() => toggleWish(selectedProduct.id)}>
                  <Heart className={wishlist.includes(selectedProduct.id) ? "fill-current" : ""} />
                </div>
              </div>
              
              <div className="detail-price-row mt-4 items-center">
                <span className="detail-price text-3xl">{formatPrice(selectedProduct.price)}</span>
                {selectedProduct.sale && (
                  <>
                    <span className="detail-old text-lg line-through text-gray-400 ml-2">{formatPrice(selectedProduct.price * 1.3)}</span>
                    <span className="bg-red-600 text-white text-[10px] px-2 py-1 rounded-full font-bold">خصم 30%</span>
                  </>
                )}
              </div>
              
              {isYER_S && (
                <div className="bg-orange-50 text-orange-700 p-3 rounded-xl border border-orange-200 mt-3 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-[11px] font-bold">⚠️ تنويه: الأسعار بالريال الجنوبي غير مستقرة وتتغير حسب الصرف اللحظي.</span>
                </div>
              )}
              
              <div className="mt-6">
                <h3 className="font-bold border-b pb-2 mb-3">وصف المنتج</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{selectedProduct.desc || 'لا يوجد وصف مفصل حالياً، منتج مميز وحصري.'}</p>
              </div>
              
              <div className="detail-section mt-6">
                <h3 className="font-bold mb-3">اختر المقاس</h3>
                <div className="size-options">
                  {(selectedProduct.sizes || CONFIG.defaultSizes).map(s => (
                    <button key={s} className={`size-btn ${selectedSize === s ? 'active' : ''}`} onClick={() => setSelectedSize(s)}>{s}</button>
                  ))}
                </div>
              </div>

              <div className="detail-section mt-6">
                <h3 className="font-bold mb-3">اختر اللون</h3>
                <div className="color-options">
                  {(selectedProduct.colors || CONFIG.defaultColors.map(c => c.name)).map(c => {
                    const hex = CONFIG.defaultColors.find(cc => cc.name === c)?.hex || '#999';
                    return <button key={c} className={`color-btn ${selectedColor === c ? 'active' : ''}`} style={{ background: hex }} onClick={() => setSelectedColor(c)} title={c}></button>
                  })}
                </div>
              </div>

              <div className="flex items-center gap-4 mt-8 pb-10">
                <div className="flex-1">
                  <p className={`text-xs font-bold mb-2 flex items-center gap-1 ${selectedProduct.stock < 5 ? 'text-red-500' : 'text-green-600'}`}>
                    {selectedProduct.stock < 1 ? <><X className="w-4 h-4"/> نافد من المخزون</> : selectedProduct.stock < 5 ? <><AlertTriangle className="w-4 h-4"/> متبقي {selectedProduct.stock} قطع فقط!</> : <><CheckCircle className="w-4 h-4"/> متوفر في المخزون</>}
                  </p>
                  <button 
                    className="detail-add w-full !mt-0 shadow-xl disabled:bg-gray-300 transform active:scale-95 transition-all py-4" 
                    onClick={() => {
                      if(!selectedSize) return showToast('⚠️ يرجى اختيار المقاس المناسب');
                      if(!selectedColor) return showToast('⚠️ يرجى اختيار اللون المفضل');
                      addToCart(selectedProduct, selectedSize, selectedColor);
                    }}
                    disabled={selectedProduct.stock < 1}
                  >
                    {selectedProduct.stock < 1 ? 'نفد المخزون' : '🛒 إضافة إلى السلة'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {page === 'cart' && (
          <div className="page active cart-page px-2">
            <div className="cart-header">🛒 سلة التسوق ({cart.length})</div>
            {!cart.length ? (
              <div className="empty-cart"><div className="icon">🛒</div><p>سلة التسوق فارغة</p><button className="btn-main max-w-[200px] mx-auto" onClick={() => setPage('home')}>تصفح المنتجات</button></div>
            ) : (
              <>
                <div className="space-y-2">
                  {cart.map((item, idx) => {
                    const p = products.find(prod => prod.id === item.id);
                    return (
                      <div key={idx} className="cart-item">
                        <img src={p?.image} alt="" />
                        <div className="ci-info">
                          <div className="ci-name">{p?.name}</div>
                          <div className="ci-meta">{item.color} {item.size}</div>
                          <div className="ci-price">{formatPrice((p?.price || 0) * item.qty)}</div>
                          <div className="ci-controls">
                            <button onClick={() => updateCartQty(idx, -1)}>−</button>
                            <span>{item.qty}</span>
                            <button onClick={() => updateCartQty(idx, 1)}>+</button>
                          </div>
                          <button className="ci-del" onClick={() => removeFromCart(idx)}>🗑️ حذف</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="cart-summary mt-4">
                  <div className="shipping-note">
                    📦 <strong>رسوم الشحن:</strong> تُحدد عبر التواصل واتساب. <a href="https://wa.me/967782428248" target="_blank" className="font-bold underline">تواصل للموقع 📲</a>
                  </div>
                  <div className="row flex justify-between text-[13px] mb-2"><span>المجموع الفرعي</span><span>{formatPrice(cartTotal)}</span></div>
                  <div className="row total flex justify-between font-bold border-t pt-2 mt-1"><span>الإجمالي</span><span>{formatPrice(cartTotal)}</span></div>
                  <button className="checkout-btn w-full bg-black text-white p-3 rounded-lg mt-3" onClick={() => setPage('checkout')}>إتمام الطلب</button>
                </div>
              </>
            )}
          </div>
        )}

        {page === 'checkout' && (
          <div className="page active checkout-page px-2">
            <h2>💳 إتمام الطلب</h2>
            <form onSubmit={submitOrder} className="mt-4">
              <div className="form-row flex gap-2 mb-2"><input required name="name" className="flex-1 p-3 border rounded-lg" placeholder="الاسم الكامل" /><input required name="phone" className="flex-1 p-3 border rounded-lg" type="tel" placeholder="رقم الهاتف" /></div>
              <div className="form-row flex gap-2 mb-2"><input required name="city" className="flex-1 p-3 border rounded-lg" placeholder="المدينة" /><input required name="address" className="flex-1 p-3 border rounded-lg" placeholder="العنوان التفصيلي" /></div>
              <textarea name="notes" className="w-full p-3 border rounded-lg h-20 mb-2" placeholder="ملاحظات (اختياري)"></textarea>
              
              <div className="payment-section mt-4">
                <h3 className="mb-2 font-bold">💳 وسيلة الدفع</h3>
                {CONFIG.payments.filter(m => m.region === 'ALL' || m.region === currency).map(m => (
                  <label key={m.id} className="pay-card block w-full border-2 rounded-xl p-3 mb-2 cursor-pointer has-[:checked]:border-black has-[:checked]:bg-gray-50">
                    <input type="radio" name="payment" value={m.name} className="hidden" />
                    <div className="pc-top flex items-center gap-3">
                      <div className="pc-logo w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold" style={{ background: m.color }}>{m.platform[0]}</div>
                      <div className="flex-1">
                        <div className="pc-name font-bold">{m.name}</div>
                        <div className="pc-sub text-[11px] text-gray-500">{m.region === 'ALL' ? 'الكل' : m.region}</div>
                      </div>
                    </div>
                    <div className="hidden peer-checked:flex mt-3 p-3 bg-gray-100 rounded-lg justify-between items-center text-sm font-mono">
                      <code>{m.number}</code>
                      <button type="button" className="bg-black text-white px-3 py-1 rounded text-[10px]" onClick={(e) => { e.preventDefault(); navigator.clipboard.writeText(m.number); showToast('✅ تم النسخ'); }}>نسخ</button>
                    </div>
                  </label>
                ))}
              </div>

              <div className="checkout-total bg-white p-4 rounded-lg mt-4">
                <div className="row flex justify-between mb-1"><span>المجموع</span><span>{formatPrice(cartTotal)}</span></div>
                <div className="row flex justify-between font-bold border-t pt-2 mt-2"><span>الإجمالي (بدون شحن)</span><span>{formatPrice(cartTotal)}</span></div>
              </div>
              <button type="submit" className="submit-order w-full bg-black text-white p-4 rounded-lg mt-4 font-bold">✅ تأكيد الطلب</button>
            </form>
          </div>
        )}

        {page === 'success' && (
          <div className="page active success-page">
            <div className="check-circle"><CheckCircle className="text-white w-10 h-10" /></div>
            <h2>تم استلام طلبك بنجاح! 🎉</h2>
            <p className="text-gray-400 text-sm">شكراً لثقتك بسيكرت ستور</p>
            <div className="tracking-box border-2 p-4 rounded-xl m-5 cursor-pointer" onClick={() => { navigator.clipboard.writeText(trackingCode); showToast('✅ تم النسخ'); }}>
              <span className="text-gray-400 text-sm">كود التتبع</span>
              <code className="text-2xl font-black block mt-1">{trackingCode}</code>
              <small className="text-gray-400">انقر للنسخ</small>
            </div>
            <div className="max-w-[300px] mx-auto space-y-2">
              <button className="btn-main w-full" onClick={() => setPage('track')}>📍 تتبع الطلب</button>
              <button className="btn-main w-full bg-white text-black border border-gray-200" onClick={() => setPage('home')}>🏠 الرئيسية</button>
            </div>
          </div>
        )}

        {page === 'track' && (
          <div className="page active px-2">
            <h2 className="text-lg font-black mt-3">📍 تتبع طلبك</h2>
            <div className="flex gap-2 my-4">
              <input 
                className="flex-1 p-3 border rounded-lg" 
                placeholder="أدخل كود التتبع" 
                value={trackingCode} 
                onChange={e => setTrackingCode(e.target.value.toUpperCase())} 
              />
              <button className="bg-black text-white px-5 py-3 rounded-lg font-bold" onClick={async () => {
                const { data } = await supabase.from('orders').select('*').eq('tracking', trackingCode).single();
                if (data) setTrackedOrder(data);
                else showToast('❌ كود غير صحيح');
              }}>بحث</button>
            </div>
            {trackedOrder && (
              <div className="bg-white rounded-xl shadow-md p-4 mt-4">
                <div className="text-center font-bold mb-4 p-2 bg-gray-100 rounded-lg">الحالة: {trackedOrder.status}</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>الاسم:</span><span>{trackedOrder.customer}</span></div>
                  <div className="flex justify-between"><span>العنوان:</span><span>{trackedOrder.address}</span></div>
                  <div className="flex justify-between"><span>المبلغ:</span><span>{formatPrice(trackedOrder.total)}</span></div>
                </div>
              </div>
            )}
          </div>
        )}

        {page === 'wishlist' && (
          <div className="page active px-2">
             <div className="section-head mt-3"><h2>❤️ المفضلة</h2></div>
             <div className="products-grid">
               {products.filter(p => wishlist.includes(p.id)).map(p => (
                 <ProductCard key={p.id} product={p} 
                    onOpen={() => { setSelectedProduct(p); setPage('product'); }} 
                    onToggleWish={() => toggleWish(p.id)}
                    isLiked={true}
                    onAddToCart={() => addToCart(p)}
                    formatPrice={formatPrice}
                    isYER_S={isYER_S}
                  />
               ))}
               {!wishlist.length && <div className="text-center py-20 text-gray-400">لا توجد منتجات في المفضلة</div>}
             </div>
          </div>
        )}

        {page === 'profile' && (
          <div className="page active profile-page px-4">
            <div className="profile-header shadow-xl relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-xl" />
               <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-12 -mb-12 blur-lg" />
               
              <div className="avatar ring-4 ring-white/20 shadow-2xl relative z-10">👤</div>
              <div className="relative z-10">
                <h3 className="text-xl">{user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'مستخدم سيكرت'}</h3>
                <p className="text-white/60 text-xs font-mono">{user?.email}</p>
                <div className="bg-white/20 inline-block px-3 py-1 rounded-full text-[10px] mt-2 font-bold uppercase tracking-wider">عضوية ذهبية</div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-6">
               <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 items-center flex flex-col">
                  <span className="text-2xl font-black text-black">{wishlist.length}</span>
                  <span className="text-[10px] text-gray-400 font-bold uppercase">قائمة الأمنيات</span>
               </div>
               <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 items-center flex flex-col">
                  <span className="text-2xl font-black text-black">{orders.length}</span>
                  <span className="text-[10px] text-gray-400 font-bold uppercase">إجمالي الطلبات</span>
               </div>
            </div>

            <div className="profile-menu shadow-sm">
              <button onClick={() => setPage('track')} className="hover:bg-gray-50">
                 <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">📍</div>
                 <div className="flex-1">تتبع الطلبات</div>
                 <ArrowRight className="w-4 h-4 opacity-30 rotate-180" />
              </button>
              <button onClick={() => setPage('wishlist')} className="hover:bg-gray-50">
                 <div className="w-8 h-8 rounded-full bg-red-50 text-red-600 flex items-center justify-center">❤️</div>
                 <div className="flex-1">المفضلة</div>
                 <ArrowRight className="w-4 h-4 opacity-30 rotate-180" />
              </button>
              <button onClick={() => setPage('cart')} className="hover:bg-gray-50">
                 <div className="w-8 h-8 rounded-full bg-green-50 text-green-600 flex items-center justify-center">🛒</div>
                 <div className="flex-1">سلة التسوق</div>
                 <ArrowRight className="w-4 h-4 opacity-30 rotate-180" />
              </button>
              <button onClick={() => setIsCurrencyModalOpen(true)} className="hover:bg-gray-50">
                 <div className="w-8 h-8 rounded-full bg-yellow-50 text-yellow-600 flex items-center justify-center">💱</div>
                 <div className="flex-1">تغيير العملة</div>
                 <ArrowRight className="w-4 h-4 opacity-30 rotate-180" />
              </button>
              <div className="h-4 bg-gray-50" />
              <button onClick={() => isAdmin ? setPage('admin') : setPage('admin-login')} className="hover:bg-gray-50 text-black font-bold">
                 <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">🔒</div>
                 <div className="flex-1">{isAdmin ? 'لوحة الأدمن' : 'دخول الأدمن'}</div>
                 <ArrowRight className="w-4 h-4 opacity-30 rotate-180" />
              </button>
              <button onClick={doLogout} className="logout hover:bg-red-50">
                 <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center">🚪</div>
                 <div className="flex-1">تسجيل الخروج</div>
              </button>
            </div>
            
            <p className="text-center text-[10px] text-gray-300 mt-10">SECRET STORE v2.0 © 2026</p>
          </div>
        )}

        {page === 'admin-login' && (
          <div className="page active px-2 flex flex-col items-center justify-center pt-20">
             <div className="auth-box">
                <h3 className="mb-4 text-center font-bold">دخول الأدمن</h3>
                <input type="password" value={adminPin} onChange={e => setAdminPin(e.target.value)} placeholder="أدخل رمز الأدمن" className="w-full mb-4" />
                <button className="btn-main" onClick={() => { if(adminPin === '775957660779225741') { setIsAdmin(true); setPage('admin'); } else showToast('❌ الرمز خطأ');}}>دخول</button>
             </div>
          </div>
        )}

        {page === 'admin' && isAdmin && (
          <div className="page active admin-page px-2">
            <div className="admin-header flex justify-between items-center bg-gray-900 text-white p-4 rounded-xl my-3">
              <div><h2>لوحة التحكم</h2></div>
              <button onClick={() => setIsAdmin(false)} className="bg-white/20 px-3 py-1 rounded">خروج</button>
            </div>
            
            <div className="admin-stats">
              <div className="stat-card">
                <div className="stat-num">{orders.length}</div>
                <div className="stat-label">إجمالي الطلبات</div>
              </div>
              <div className="stat-card">
                <div className="stat-num">{products.length}</div>
                <div className="stat-label">المنتجات</div>
              </div>
            </div>

            <div className="admin-tabs flex gap-2 my-4">
              <button className={adminTab === 'orders' ? 'active' : ''} onClick={() => setAdminTab('orders')}>📦 الطلبات</button>
              <button className={adminTab === 'products' ? 'active' : ''} onClick={() => setAdminTab('products')}>👕 المنتجات</button>
            </div>

            {adminTab === 'orders' ? (
              <div className="space-y-4">
                {orders.map(o => (
                  <div key={o.id} className="admin-order-card bg-white p-4 rounded-xl shadow-sm">
                    <div className="flex justify-between items-center border-b pb-2 mb-3">
                      <h4 className="font-bold">#{o.tracking} | {o.customer}</h4>
                      <select 
                        className="p-1 border rounded bg-gray-50 text-xs" 
                        value={o.status} 
                        onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                      >
                        <option value="pending">⏳ انتظار</option>
                        <option value="processing">🔄 معالجة</option>
                        <option value="shipped">🚚 شحن</option>
                        <option value="delivered">✅ توصيل</option>
                        <option value="rejected">❌ مرفوض</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] bg-gray-50 p-2 rounded-lg">
                       <div><strong>الهاتف:</strong> {o.phone}</div>
                       <div><strong>المبلغ:</strong> {formatPrice(o.total)}</div>
                       <div><strong>الدفع:</strong> {o.payment}</div>
                       <div><strong>العملة:</strong> {o.currency}</div>
                    </div>
                    {o.items && (
                      <div className="mt-3 space-y-2">
                        {o.items.map((i, idx) => (
                           <div key={idx} className="admin-order-item flex gap-2 items-center border p-2 rounded-lg">
                              <img src={i.img} className="w-10 h-14 object-cover" />
                              <div className="text-[11px]">
                                <div className="font-bold">{i.product}</div>
                                <div className="text-gray-500">الكمية: {i.qty} | {i.size} | {i.color}</div>
                              </div>
                           </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {/* 🔧 FIXED: Products Tab logic correctly implemented */}
                <div className="add-product-form bg-white p-4 rounded-xl">
                  <h3 className="font-bold mb-3">{editingProduct ? 'تعديل منتج' : '+ إضافة منتج'}</h3>
                  <input value={apName} onChange={e => setApName(e.target.value)} placeholder="اسم المنتج" />
                  <div className="flex gap-2 mb-2">
                    <input className="flex-1" type="number" value={apPrice} onChange={e => setApPrice(e.target.value)} placeholder="السعر (USD)" />
                    <input className="flex-1" type="number" value={apStock} onChange={e => setApStock(e.target.value)} placeholder="المخزون" />
                  </div>
                  <textarea value={apDesc} onChange={e => setApDesc(e.target.value)} placeholder="وصف المنتج التفصيلي" className="w-full border p-2 mb-2 rounded h-24" />
                  
                  <div className="mb-4">
                     <div className="text-xs font-bold mb-2">صور المنتج (حتى 5 صور):</div>
                     <div className="flex flex-wrap gap-2 mb-2">
                        {apImages.map((img, idx) => (
                           <div key={idx} className="relative w-16 h-20 bg-gray-100 rounded-lg overflow-hidden border">
                              <img src={img} className="w-full h-full object-cover" />
                              <button onClick={() => setApImages(prev => prev.filter((_, i) => i !== idx))} className="absolute top-0 right-0 bg-red-600 text-white w-5 h-5 flex items-center justify-center text-[10px] rounded-bl-lg">X</button>
                           </div>
                        ))}
                        {apImages.length < 5 && (
                           <div className="w-16 h-20 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:border-black" onClick={() => document.getElementById('ap-file')?.click()}>
                              <PlusCircle className="w-6 h-6 text-gray-400" />
                           </div>
                        )}
                     </div>
                     <input type="file" id="ap-file" className="hidden" onChange={handleImageUpload} />
                  </div>

                  <div className="text-xs font-bold my-2">الفئات المختارة:</div>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {CONFIG.cats.map(c => (
                      <label key={c} className="flex items-center gap-1 border p-1 rounded bg-gray-50 text-[10px]">
                        <input type="checkbox" checked={apCats.includes(c)} onChange={(e) => {
                          if (e.target.checked) setApCats([...apCats, c]);
                          else setApCats(apCats.filter(x => x !== c));
                        }} /> {c}
                      </label>
                    ))}
                  </div>

                  <div className="text-xs font-bold my-2">المقاسات المتاحة:</div>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {CONFIG.defaultSizes.map(s => (
                      <label key={s} className={`flex items-center gap-1 border p-2 rounded-lg cursor-pointer ${apSizes.includes(s) ? 'bg-black text-white' : 'bg-gray-50'}`}>
                        <input type="checkbox" className="hidden" checked={apSizes.includes(s)} onChange={(e) => {
                          if (e.target.checked) setApSizes([...apSizes, s]);
                          else setApSizes(apSizes.filter(x => x !== s));
                        }} /> <span className="text-[10px] font-bold">{s}</span>
                      </label>
                    ))}
                  </div>
                  <input value={apCustomSizes} onChange={e => setApCustomSizes(e.target.value)} placeholder="أضف مقاسات أخرى (مفصولة بفاصلة مثل: 40,41,42)" className="w-full border p-2 mb-3 rounded text-xs" />

                  <div className="text-xs font-bold my-2">الألوان المتاحة:</div>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {CONFIG.defaultColors.map(c => (
                      <label key={c.name} className={`flex items-center gap-1 border p-2 rounded-lg cursor-pointer ${apColors.includes(c.name) ? 'bg-black text-white' : 'bg-gray-50'}`}>
                        <input type="checkbox" className="hidden" checked={apColors.includes(c.name)} onChange={(e) => {
                          if (e.target.checked) setApColors([...apColors, c.name]);
                          else setApColors(apColors.filter(x => x !== c.name));
                        }} /> 
                        <div className="w-3 h-3 rounded-full border border-white/20" style={{ background: c.hex }} />
                        <span className="text-[10px] font-bold">{c.name}</span>
                      </label>
                    ))}
                  </div>
                  <input value={apCustomColors} onChange={e => setApCustomColors(e.target.value)} placeholder="أضف ألوان أخرى (مفصولة بفاصلة مثل: ليموني, بنفجسي)" className="w-full border p-2 mb-4 rounded text-xs" />
                  <button className="add-btn-admin w-full bg-black text-white p-4 rounded-xl font-bold shadow-lg transform active:scale-95 transition-all" onClick={saveProduct}>
                    {editingProduct ? '💾 تحديث المنتج' : '➕ إضافة المنتج للكتالوج'}
                  </button>
                  {editingProduct && <button className="w-full bg-gray-100 text-gray-500 p-2 rounded-lg mt-2 text-xs" onClick={clearProductForm}>إلغاء التعديل</button>}
                </div>

                <div className="admin-table overflow-hidden rounded-xl border mt-5">
                  <table>
                    <thead>
                      <tr>
                        <th>الاسم</th>
                        <th>السعر</th>
                        <th>المخزون</th>
                        <th>إجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(p => (
                        <tr key={p.id}>
                          <td>{p.name}</td>
                          <td>{p.price} $</td>
                          <td className={p.stock < 5 ? 'text-red-500' : ''}>{p.stock}</td>
                          <td className="space-x-2 space-x-reverse flex">
                            <button className="text-blue-500" onClick={() => editProduct(p)}><Edit3 className="w-4 h-4" /></button>
                            <button className="text-red-500" onClick={() => deleteProduct(p.id)}><Trash2 className="w-4 h-4" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* BOTTOM NAV */}
      <div className="bottom-nav">
        <button className={page === 'home' ? 'active' : ''} onClick={() => setPage('home')}><Home />الرئيسية</button>
        <button className={page === 'categories' ? 'active' : ''} onClick={() => setPage('categories')}><Grid />فئات</button>
        <button className={page === 'cart' ? 'active' : ''} onClick={() => setPage('cart')}><ShoppingBag />السلة</button>
        <button className={page === 'wishlist' ? 'active' : ''} onClick={() => setPage('wishlist')}><Heart />المفضلة</button>
        <button className={page === 'profile' ? 'active' : ''} onClick={() => setPage('profile')}><User />حسابي</button>
      </div>

      {/* MODALS & SIDEBARS */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="sidebar-overlay show" onClick={() => setIsSidebarOpen(false)} />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} className="sidebar show">
              <button className="sidebar-close" onClick={() => setIsSidebarOpen(false)}><X /></button>
              <div className="sidebar-header">
                <div className="sb-avatar">👤</div>
                <div><h3>{user?.user_metadata?.full_name || 'مستخدم'}</h3><p className="text-[10px] opacity-60">{user?.email}</p></div>
              </div>
              <nav className="flex flex-col">
                <button onClick={() => { setPage('home'); setIsSidebarOpen(false); }} className="p-4 text-right flex gap-3"><Home className="w-5 h-5"/> الرئيسية</button>
                <button onClick={() => { setPage('categories'); setIsSidebarOpen(false); }} className="p-4 text-right flex gap-3"><Grid className="w-5 h-5"/> الفئات</button>
                <button onClick={() => { setPage('cart'); setIsSidebarOpen(false); }} className="p-4 text-right flex gap-3"><ShoppingBag className="w-5 h-5"/> السلة</button>
                <button onClick={() => { setPage('track'); setIsSidebarOpen(false); }} className="p-4 text-right flex gap-3"><Truck className="w-5 h-5"/> تتبع الطلب</button>
                <div className="h-[1px] bg-gray-100 my-2" />
                <button onClick={() => { setIsCurrencyModalOpen(true); setIsSidebarOpen(false); }} className="p-4 text-right flex gap-3"><RefreshCcw className="w-5 h-5"/> تغيير العملة</button>
                <div className="h-[1px] bg-gray-100 my-2" />
                <button onClick={doLogout} className="p-4 text-right flex gap-3 text-red-500"><LogOut className="w-5 h-5"/> خروج</button>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isCurrencyModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 bg-black/50 z-[1000] flex items-end justify-center"
            onClick={() => setIsCurrencyModalOpen(false)}
          >
            <motion.div 
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} 
              className="bg-white w-full max-w-lg rounded-t-2xl p-6"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-center font-bold mb-5">💱 اختر العملة</h3>
              <div className="space-y-3">
                {Object.keys(CONFIG.rates).map(cur => (
                   <div key={cur} className={`currency-option ${currency === cur ? 'active' : ''}`} onClick={() => { setCurrency(cur); setIsCurrencyModalOpen(false); showToast(`✅ تم تغيير العملة إلى ${cur}`);}}>
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{cur === 'SAR' ? '🇸' : cur === 'YER_N' ? '🇾' : '🇪'}</span>
                        <span className="font-bold">{cur === 'SAR' ? 'ريال سعودي' : cur === 'YER_N' ? 'ريال يمني شمالي' : 'ريال يمني جنوبي'}</span>
                      </div>
                      <span className="text-xs text-gray-400">1 USD = {(CONFIG.rates as any)[cur]}</span>
                   </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProductCard({ product, onOpen, onToggleWish, isLiked, onAddToCart, formatPrice, isYER_S }: any) {
  return (
    <div className="product-card" onClick={onOpen}>
      <div className="img-wrap">
        <img src={product.image} alt={product.name} />
        <button 
          className={`fav ${isLiked ? 'liked' : ''}`} 
          onClick={e => { e.stopPropagation(); onToggleWish(); }}
        >
          <Heart />
        </button>
      </div>
      <div className="info">
        <div className="name">{product.name}</div>
        <div className="price-row">
          <span className="price">{formatPrice(product.price)}</span>
          {isYER_S && <span className="price-warning">⚠️</span>}
        </div>
      </div>
      <button 
        className="add-btn" 
        onClick={e => { e.stopPropagation(); onAddToCart(); }} 
        disabled={product.stock < 1}
      >
        {product.stock < 1 ? 'نفد' : '🛒 أضف'}
      </button>
    </div>
  );
}
