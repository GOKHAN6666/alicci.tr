import React, { useState, useRef, useEffect, useMemo } from "react";
import emailjs from "emailjs-com";
import "./index.css";
import { Analytics } from "@vercel/analytics/react"; 
import { supabase } from "./supabaseclient";

// ==========================================
// BACKEND SUNUCU ADRESİ
// ==========================================
const BACKEND_URL = "https://alicci-backend-us.onrender.com"; 

// Hızlı Kısayol Butonları
const quickActions = [
  { key: 'tracking', label: '📦 Kargo Takibi' },
  { key: 'size', label: '📏 Beden Rehberi' },
  { key: 'returns', label: '🔄 İade & Değişim' }
];

// ==========================================
// AKILLI ALICCI DESTEK CHATBOT BİLEŞENİ
// ==========================================
function Chatbot({ isOpen, setIsOpen }) {
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: "Merhaba! ALICCI Destek Asistanı'na hoş geldiniz. Siparişiniz, kargo takibi, beden ölçüleri veya iade koşulları hakkında size nasıl yardımcı olabilirim?"
    }
  ]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // AI Yanıt Vermezse veya Bağlantı Koparsa Devreye Girecek Yedek Kural Motoru
  const generateFallbackResponse = (userText) => {
    const text = userText.toLowerCase();

    if (text.includes('alc-') || text.match(/alc\d+/)) {
      const code = userText.toUpperCase().trim();
      return `**${code}** kodlu siparişinizi Kargo Takip panelimizden anlık olarak sorgulayabilirsiniz. Dilerseniz üst menüdeki "Kargo Takip" butonunu kullanabilirsiniz.`;
    }

    if (text.includes('kargo') || text.includes('teslimat') || text.includes('nerede')) {
      return 'Sipariş durumunuzu öğrenmek için **ALC-XXXXXX** formatındaki sipariş kodunuzu buraya yazabilir veya üst menüdeki "Kargo Takip" ekranını kullanabilirsiniz. Siparişinizin size gönderimi ücretsizdir; siparişler onaydan sonra 24-48 saat içinde kargoya verilir.';
    }

    if (text.includes('beden') || text.includes('kalıp') || text.includes('boy')) {
      return 'ALICCI ürünleri oversize/modern kesimdir. Ürün detay sayfasındaki **"📐 Bedenimi Bul"** sihirbazını kullanarak boy ve kilonuza en uygun bedeni hesaplayabilirsiniz.';
    }

    if (text.includes('iade') || text.includes('değişim') || text.includes('iptal')) {
      return 'Teslim aldığınız ürünler için **14 gün** içerisinde cayma hakkınızı kullanabilir veya beden değişimi talep edebilirsiniz. İade kargo masrafı sizden alınmaz. Ürünün kullanılmamış olması gerekmektedir.';
    }

    if (text.includes('kumaş') || text.includes('kalite') || text.includes('yıkama')) {
      return 'Ürünlerimiz %100 birinci sınıf pamuklu kumaşlardan üretilmektedir. 30°C sıcaklıkta, ters çevirerek yıkamanız tavsiye edilir.';
    }

    if (text.includes('iletişim') || text.includes('temsilci') || text.includes('whatsapp') || text.includes('dm')) {
      return 'Müşteri temsilcilerimize WhatsApp veya Instagram DM üzerinden doğrudan ulaşabilirsiniz. Sayfanın altındaki iletişim butonlarını kullanabilirsiniz.';
    }

    return 'Mesajınızı aldım! Size daha iyi yardımcı olabilmem için kargo kodu (ALC-...), beden, iade veya kumaş kalitesi hakkında bir soru sorabilirsiniz.';
  };

  const handleSend = async (textToSend) => {
    const messageText = textToSend || input;
    if (!messageText.trim()) return;

    const userMessage = { id: Date.now(), sender: 'user', text: messageText };
    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInput('');
    setIsTyping(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          history: messages.map(m => ({ sender: m.sender, text: m.text }))
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const botReply = {
          id: Date.now() + 1,
          sender: 'bot',
          text: data.reply || generateFallbackResponse(messageText)
        };
        setMessages((prev) => [...prev, botReply]);
      } else {
        throw new Error("AI Yanıtı Alınamadı");
      }
    } catch (err) {
      console.warn("AI Backend yanıt vermedi, yerel kural motoruna geçiliyor:", err);
      const botReply = {
        id: Date.now() + 1,
        sender: 'bot',
        text: generateFallbackResponse(messageText)
      };
      setMessages((prev) => [...prev, botReply]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="chatbot-container">
      
      {/* 1. Chat Penceresi */}
      <div className={`chatbot-window ${isOpen ? 'open' : ''}`}>
        
        {/* Header */}
        <div className="chatbot-header">
          <div>
            <h3 className="chatbot-title">ALICCI</h3>
            <p className="chatbot-status">
              <span className="chatbot-status-dot"></span>
              Çevrimiçi • AI Destekli
            </p>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="chatbot-close-btn"
            aria-label="Kapat"
          >
            ✕
          </button>
        </div>

        {/* Mesaj Alanı */}
        <div className="chatbot-messages" role="log" aria-live="polite" aria-label="Sohbet mesajları">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`chatbot-message-wrapper ${msg.sender}`}
            >
              <div className={`chatbot-message-bubble ${msg.sender}`}>
                {msg.text.split('**').map((part, idx) => 
                  idx % 2 === 1 ? <strong key={idx}>{part}</strong> : part
                )}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="chatbot-message-wrapper bot">
              <div className="chatbot-typing-indicator" aria-label="Yazıyor">
                <i></i><i></i><i></i>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Hızlı Kısayollar */}
        <div className="chatbot-quick-actions">
          {quickActions.map((action) => (
            <button
              key={action.key}
              onClick={() => handleSend(action.label)}
              className="chatbot-quick-btn"
            >
              {action.label}
            </button>
          ))}
        </div>

        {/* Input Alanı */}
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }} 
          className="chatbot-input-form"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Bir soru sorun..."
            aria-label="Mesajınız"
            className="chatbot-input"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="chatbot-send-btn"
          >
            Gönder
          </button>
        </form>

      </div>

      {/* 2. Açma/Kapama Balon Butonu */}
      <button
        onClick={() => setIsOpen()}
        className={`chatbot-toggle-btn ${isOpen ? 'open' : ''}`}
        aria-label="Sohbeti Aç/Kapat"
      >
        {isOpen ? (
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.25" d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
          </svg>
        ) : (
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="miter" strokeWidth="1.25" d="M4 5.5h16v10.5h-9.2L6 19.8V16H4z" />
            <path strokeLinecap="round" strokeWidth="1.25" d="M8 9.2h8M8 12.4h4.6" />
          </svg>
        )}
      </button>

    </div>
  );
}

// ==========================================
// MODAL ODAK YÖNETİMİ YARDIMCILARI
// ==========================================
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const OVERLAY_SELECTORS = {
  product: ".product-modal",
  sizeCalc: ".size-calc-modal",
  legal: ".legal-modal",
  tracking: ".tracking-modal-content",
  orderOptions: ".order-options-modal",
  confirmation: ".order-confirmation",
  cart: ".cart-panel"
};

const getFocusable = (root) =>
  Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => el.getClientRects().length > 0 && window.getComputedStyle(el).visibility !== "hidden"
  );

// Hero kaç slayttan oluşuyor (kaydırma hesabı ve sayaç bunu kullanır)
const HERO_SLIDE_COUNT = 2;

// Manifesto vitrininin ürün sırası: öne çıkanlar önce (en yeni en başta), sonra diğerleri.
// Hero görseli aynı fotoğrafı tekrar etmesin diye iki yerde de bu fonksiyon kullanılır.
const getManifestoProducts = (products) => {
    const withImage = products.filter((p) => Array.isArray(p.image) && p.image[0]);
    const featuredList = withImage
        .filter(isFeaturedProduct)
        .sort((a, b) => (getCreatedTime(b) || 0) - (getCreatedTime(a) || 0));
    const restList = withImage.filter((p) => !isFeaturedProduct(p));
    return [...featuredList, ...restList];
};

const getRecommendedSize = (height, weight, fitPreference) => {
    let baseSize = "M";

    if (height <= 168 && weight <= 54) {
        baseSize = "S"; 
    } else if (height <= 176 && weight <= 68) {
        baseSize = "M"; 
    } else if (height <= 184 && weight <= 82) {
        baseSize = "L"; 
    } else {
        baseSize = "XL"; 
    }

    if (fitPreference === "oversize") {
        if (baseSize === "S") return "M";
        if (baseSize === "M") return "L";
        if (baseSize === "L") return "XL";
        return "XXL";
    }

    return baseSize;
};

// ==========================================
// MAĞAZA YARDIMCILARI: arama, filtre, sıralama, stok, favoriler
// (Supabase verisine dokunmaz; yalnızca mevcut ürün nesnesini okur)
// ==========================================
const FAVORITES_KEY = "alicciFavorites";
const FAVORITES_LIMIT = 100;
const DEFAULT_SIZES = ["S", "M", "L", "XL", "XXL"];
const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];
const LOW_STOCK_THRESHOLD = 3;
const NEW_PRODUCT_DAYS = 14;

const SORT_OPTIONS = [
    { key: "featured", label: "Önerilen" },
    { key: "price-asc", label: "Fiyat: Düşükten Yükseğe" },
    { key: "price-desc", label: "Fiyat: Yüksekten Düşüğe" },
    { key: "newest", label: "Yeni Eklenenler" },
    { key: "name-asc", label: "Alfabetik (A-Z)" }
];

const EMPTY_FILTERS = { categories: [], sizes: [], inStockOnly: false, priceMin: null, priceMax: null };

// Kategori, ürün kaydında varsa oradan okunur (category / kategori ...).
// Yoksa ürün adındaki anahtar kelimelerden çıkarılır. Hiçbiri bulunamazsa "Diğer".
const CATEGORY_KEYWORDS = [
    ["Polo", ["polo"]],
    ["T-Shirt", ["t shirt", "tshirt", "tisort", "tee"]],
    ["Sweatshirt", ["sweatshirt", "sweat"]],
    ["Hoodie", ["hoodie", "kapusonlu"]],
    ["Gömlek", ["gomlek"]],
    ["Pantolon", ["pantolon", "jogger", "esofman"]],
    ["Şort", ["sort"]],
    ["Ceket", ["ceket", "mont", "kaban"]],
    ["Aksesuar", ["sapka", "kemer", "cuzdan", "corap"]]
];

const readStoredIds = (key) => {
    try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (e) {
        return [];
    }
};

const writeStoredIds = (key, ids) => {
    try {
        localStorage.setItem(key, JSON.stringify(ids));
    } catch (e) {
        /* özel gezinti / dolu depolama: sessizce geç */
    }
};

// Türkçe karakterleri sadeleştirir: "Tişört" -> "tisort", "İ" -> "i"
const normalizeText = (value) =>
    String(value === null || value === undefined ? "" : value)
        .toLocaleLowerCase("tr-TR")
        .replace(/ı/g, "i")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

// Damerau-Levenshtein (yan yana harf değişimini de 1 hata sayar: "plo" -> "polo")
const editDistance = (a, b) => {
    const al = a.length;
    const bl = b.length;
    if (!al) return bl;
    if (!bl) return al;
    let prev2 = null;
    let prev = Array.from({ length: bl + 1 }, (_, j) => j);
    for (let i = 1; i <= al; i++) {
        const cur = [i];
        for (let j = 1; j <= bl; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
            if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                v = Math.min(v, prev2[j - 2] + 1);
            }
            cur[j] = v;
        }
        prev2 = prev;
        prev = cur;
    }
    return prev[bl];
};

const getProductSizes = (product) => {
    let sizes = product && product.sizes;
    if (typeof sizes === "string") {
        try {
            const parsed = JSON.parse(sizes);
            sizes = Array.isArray(parsed) ? parsed : sizes.split(",");
        } catch (e) {
            sizes = sizes.split(",");
        }
    }
    if (Array.isArray(sizes)) {
        const clean = sizes.map((s) => String(s).trim()).filter(Boolean);
        if (clean.length > 0) return clean;
    }
    return DEFAULT_SIZES;
};

const getSoldOutSizes = (product) =>
    Array.isArray(product && product.sold_out_sizes) ? product.sold_out_sizes : [];

const getStockInfo = (product) => {
    const sizes = getProductSizes(product);
    const soldOut = getSoldOutSizes(product);
    const stock = Number(product.stock);
    const allSizesOut = sizes.length > 0 && sizes.every((s) => soldOut.includes(s));
    if (stock === 0 || allSizesOut) return { key: "out", label: "Stokta yok" };
    if (Number.isFinite(stock) && stock > 0 && stock <= LOW_STOCK_THRESHOLD) {
        return { key: "low", label: `Son ${stock} adet` };
    }
    return { key: "in", label: "Stokta" };
};

const isProductAvailable = (product) => getStockInfo(product).key !== "out";

const isSizeAvailable = (product, size) =>
    Number(product.stock) !== 0 &&
    getProductSizes(product).includes(size) &&
    !getSoldOutSizes(product).includes(size);

const getProductCategory = (product) => {
    const explicit = product.category || product.kategori || product.category_name || product.type;
    if (explicit && String(explicit).trim()) return String(explicit).trim();
    const haystack = ` ${normalizeText(product.name)} `;
    for (const [label, keys] of CATEGORY_KEYWORDS) {
        if (keys.some((key) => haystack.includes(` ${key}`))) return label;
    }
    return "";
};

const getCategoryLabel = (product) => getProductCategory(product) || "Diğer";

// Supabase'deki `featured` sütunu: boolean (true/false) ya da 1/0, "true"/"false" olarak gelse de çalışır.
// Sütun henüz yoksa değer undefined olur ve hiçbir ürün öne çıkmış sayılmaz.
const isFeaturedProduct = (product) => {
    const value = product && product.featured;
    return value === true || value === 1 || value === "1" || String(value).toLowerCase() === "true";
};

const getCreatedTime = (product) => {
    const raw = product.created_at || product.createdAt;
    if (!raw) return null;
    const time = Date.parse(raw);
    return Number.isNaN(time) ? null : time;
};

// "tshirt" -> "t shirt" gibi boşluklu yazımları yakalar, ama "sweatshirt" içindeki
// "tshirt"i yakalamaz: eşleşme bir kelimenin BAŞINDA başlamalıdır.
const matchesAtWordStart = (words, token) => {
    const compact = words.join("");
    const starts = new Set();
    let offset = 0;
    for (const word of words) {
        starts.add(offset);
        offset += word.length;
    }
    let from = 0;
    let index = compact.indexOf(token, from);
    while (index !== -1) {
        if (starts.has(index)) return true;
        from = index + 1;
        index = compact.indexOf(token, from);
    }
    return false;
};

// 0 = eşleşme yok. Çok kelimeli aramada her kelime bir yerde eşleşmeli.
const scoreProductForQuery = (product, normalizedQuery) => {
    const tokens = normalizedQuery.split(" ").filter(Boolean);
    if (tokens.length === 0) return 1;

    const name = normalizeText(product.name);
    const nameWords = name.split(" ").filter(Boolean);
    const categoryWords = normalizeText(getProductCategory(product)).split(" ").filter(Boolean);

    let total = 0;
    for (const token of tokens) {
        let best = 0;
        if (nameWords.includes(token)) best = 100;
        else if (nameWords.some((w) => w.startsWith(token))) best = 85;
        else if (matchesAtWordStart(nameWords, token)) best = 65;
        else if (categoryWords.some((w) => w === token || w.startsWith(token))) best = 45;

        if (!best) {
            // Yazım hatası toleransı: kısa kelimelerde 1, uzunlarda 2 harf
            const tolerance = token.length <= 2 ? 0 : token.length <= 5 ? 1 : 2;
            if (tolerance > 0) {
                let bestDistance = Infinity;
                for (const word of nameWords) {
                    const d = Math.min(
                        editDistance(token, word),
                        editDistance(token, word.slice(0, token.length))
                    );
                    if (d < bestDistance) bestDistance = d;
                }
                if (bestDistance <= tolerance) best = 50 - bestDistance * 8;
            }
        }
        if (!best) return 0;
        total += best;
    }
    return total;
};

// Sonuç yokken "Bunu mu demek istediniz?" önerisi
const findSearchSuggestion = (products, normalizedQuery) => {
    const tokens = normalizedQuery.split(" ").filter(Boolean);
    if (tokens.length === 0) return null;
    let best = null;
    for (const product of products) {
        const words = normalizeText(product.name).split(" ").filter(Boolean);
        if (words.length === 0) continue;
        let sum = 0;
        let allClose = true;
        for (const token of tokens) {
            // Kısa kelimelerde birebir eşleşme şart (yanıltıcı öneriyi önler),
            // uzun kelimelerde arama toleransından biraz daha geniş bir mesafe kabul edilir
            const limit = token.length <= 3 ? 0 : Math.max(2, Math.ceil(token.length * 0.4));
            let d = Infinity;
            for (const word of words) {
                d = Math.min(d, editDistance(token, word), editDistance(token, word.slice(0, token.length)));
            }
            if (d > limit) {
                allClose = false;
                break;
            }
            sum += d;
        }
        if (allClose && (!best || sum < best.sum)) best = { sum, name: product.name };
    }
    return best ? best.name : null;
};

const shopIcon = (children) => (
    <svg className="shop-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{children}</svg>
);

const ShopIcons = {
    search: shopIcon(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></>),
    searchEmpty: shopIcon(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /><path d="M8.5 11h5" /></>),
    close: shopIcon(<path d="M6 6l12 12M18 6 6 18" />),
    heart: shopIcon(<path d="M12 20.4s-7.4-4.5-9-9.2C2 8 3.9 5 6.9 5c1.9 0 3.4 1 5.1 2.9C13.7 6 15.2 5 17.1 5c3 0 4.9 3 3.9 6.2-1.6 4.7-9 9.2-9 9.2z" />),
    sliders: shopIcon(<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>),
    chevron: shopIcon(<path d="m6 9 6 6 6-6" />),
    arrow: shopIcon(<path d="M4 12h15M13 6l6 6-6 6" />)
};

// ==========================================
// ÜRÜN KARTI: görsel geçişi, favori, stok durumu, beden özeti
// ==========================================
const ProductCard = ({ product, openProductModal, closeCart, isFavorite = false, onToggleFavorite, variant = "grid", index = 0, number }) => {
    const [activeImage, setActiveImage] = useState(0);

    const handleClick = () => {
        if (closeCart) closeCart();
        openProductModal(product);
    };

    // Dokunmatik cihazlarda görseller yatay kaydırılır; noktalar buna göre güncellenir
    const handleMediaScroll = (e) => {
        const el = e.currentTarget;
        const next = Math.round(el.scrollLeft / (el.clientWidth || 1));
        setActiveImage((current) => (current === next ? current : next));
    };

    const allImages = Array.isArray(product.image) && product.image.length > 0 ? product.image : ["/logo.png"];
    const images = allImages.slice(0, 5);
    const stock = getStockInfo(product);
    const sizes = getProductSizes(product);
    const soldOutSizes = getSoldOutSizes(product);

    const created = getCreatedTime(product);
    const isNew = created !== null && Date.now() - created < NEW_PRODUCT_DAYS * 86400000;
    let badge = null;
    if (stock.key === "out") badge = { kind: "out", text: "Tükendi" };
    else if (isNew) badge = { kind: "new", text: "Yeni" };

    return (
        <div
            className={`pc pc--${variant} ${stock.key === "out" ? "is-out" : ""}`}
            style={{ "--pc-i": Math.min(index, 10) }}
            data-reveal=""
        >
            <div className="pc-frame">
                <div className="pc-media" onClick={handleClick} onScroll={handleMediaScroll}>
                    {images.map((src, i) => (
                        <img
                            key={`${src}-${i}`}
                            className="pc-img"
                            src={src}
                            alt={i === 0 ? product.name : `${product.name} - görsel ${i + 1}`}
                            loading="lazy"
                            decoding="async"
                            draggable="false"
                        />
                    ))}
                </div>

                {badge && <span className={`pc-badge pc-badge--${badge.kind}`}>{badge.text}</span>}

                {onToggleFavorite && (
                    <button
                        type="button"
                        className={`pc-fav ${isFavorite ? "is-active" : ""}`}
                        aria-pressed={isFavorite}
                        aria-label={isFavorite ? `${product.name} ürününü favorilerden çıkar` : `${product.name} ürününü favorilere ekle`}
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(product);
                        }}
                    >
                        {ShopIcons.heart}
                    </button>
                )}

                <div className="pc-peek" aria-hidden="true">
                    <span className="pc-peek-no">N° {String(number || index + 1).padStart(2, "0")}</span>
                    <span className="pc-peek-cta">İncele →</span>
                </div>

                {images.length > 1 && (
                    <div className="pc-dots" aria-hidden="true">
                        {images.map((_, i) => (
                            <span key={i} className={`pc-dot ${i === activeImage ? "is-active" : ""}`} />
                        ))}
                    </div>
                )}
            </div>

            <div className="pc-info">
                <button type="button" className="pc-name" onClick={handleClick}>
                    {product.name}
                </button>
                <div className="pc-meta">
                    <span className="pc-price">{product.price} TL</span>
                    {stock.key !== "in" && (
                        <span className={`pc-stock pc-stock--${stock.key}`}>
                            <span className="pc-stock-dot" aria-hidden="true" />
                            {stock.label}
                        </span>
                    )}
                </div>
                <div className="pc-sizes">
                    {sizes.map((size) => {
                        const out = soldOutSizes.includes(size);
                        return (
                            <span key={size} className={`pc-size ${out ? "is-out" : ""}`}>
                                {size}
                                {out && <span className="shop-sr-only"> tükendi</span>}
                            </span>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

const ProductSkeleton = () => (
    <div className="pc pc--skeleton" aria-hidden="true">
        <div className="pc-frame">
            <div className="pc-media pc-skel-block" />
        </div>
        <div className="pc-info">
            <div className="pc-skel-line" />
            <div className="pc-skel-line pc-skel-line--short" />
        </div>
    </div>
);

// ==========================================
// ALICCI İMZASI: yüklenme animasyonu
// Harfler tek tek yükselir, ince çizgi çizilir, perde yukarı kalkar.
// Oturum başına bir kez gösterilir; dokununca geçilebilir; en geç 3.2 sn sürer.
// ==========================================
const INTRO_SEEN_KEY = "alicciIntroSeen";
const INTRO_MIN_MS = 900;
const INTRO_MAX_MS = 3200;
const BRAND_LETTERS = "ALICCI".split("");

const BrandLoader = ({ ready }) => {
    const [phase, setPhase] = useState(() => {
        try {
            if (sessionStorage.getItem(INTRO_SEEN_KEY)) return "off";
        } catch (e) {
            /* sessionStorage kapalıysa animasyon her açılışta oynar */
        }
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "off";
        return "on";
    });
    const [minElapsed, setMinElapsed] = useState(false);

    const isDark = (() => {
        try {
            return localStorage.getItem("darkMode") === "true";
        } catch (e) {
            return false;
        }
    })();

    useEffect(() => {
        if (phase !== "on") return undefined;
        const minTimer = setTimeout(() => setMinElapsed(true), INTRO_MIN_MS);
        const maxTimer = setTimeout(() => setPhase("out"), INTRO_MAX_MS);
        return () => {
            clearTimeout(minTimer);
            clearTimeout(maxTimer);
        };
    }, [phase]);

    useEffect(() => {
        if (phase === "on" && minElapsed && ready) setPhase("out");
    }, [phase, minElapsed, ready]);

    useEffect(() => {
        if (phase !== "out") return undefined;
        try {
            sessionStorage.setItem(INTRO_SEEN_KEY, "1");
        } catch (e) {
            /* yoksay */
        }
        const doneTimer = setTimeout(() => setPhase("off"), 900);
        return () => clearTimeout(doneTimer);
    }, [phase]);

    if (phase === "off") return null;

    return (
        <div
            className={`brand-loader ${phase === "out" ? "is-leaving" : ""} ${isDark ? "is-dark" : ""}`}
            role="status"
            aria-label="ALICCI yükleniyor"
            onClick={() => setPhase((current) => (current === "on" ? "out" : current))}
        >
            <div className="brand-loader-inner">
                <div className="brand-loader-word" aria-hidden="true">
                    {BRAND_LETTERS.map((letter, i) => (
                        <span key={i} className="brand-loader-mask">
                            <span className="brand-loader-letter" style={{ "--i": i }}>{letter}</span>
                        </span>
                    ))}
                </div>
                <div className="brand-loader-rule" aria-hidden="true"><span /></div>
                <div className="brand-loader-note" aria-hidden="true">Sessiz Lüks</div>
            </div>
        </div>
    );
};

function App() {
    const [products, setProducts] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [isProductClosing, setIsProductClosing] = useState(false);
    const [selectedSize, setSelectedSize] = useState("");
    const [cartItems, setCartItems] = useState([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isCartClosing, setIsCartClosing] = useState(false); 
    const [currentModalImageIndex, setCurrentModalImageIndex] = useState(0);
    const [showOrderOptionsModal, setShowOrderOptionsModal] = useState(false);
    const [isShopierLoading, setIsShopierLoading] = useState(false);
    // Sepet değişmediği sürece aynı Shopier ürününü/linkini tekrar
    // kullanmak için basit bir önbellek. Kullanıcı "Kartla Öde"ye
    // birden fazla kez basarsa (hata sonrası tekrar deneme, geri gelip
    // tekrar tıklama vs.) her seferinde Shopier'da yeni bir ürün
    // oluşturmak yerine, sepet aynıysa mevcut linke yönlendiriyoruz.
    const shopierCheckoutCache = useRef(null);

    // DM siparişi: aynı sepet için tekrar sipariş oluşmasın, işlem sürerken butonlar kilitli kalsın
    const orderLockRef = useRef(false);
    const dmOrderCache = useRef(null);
    const [isOrderSubmitting, setIsOrderSubmitting] = useState(false);
    const [lastOrder, setLastOrder] = useState(null);
    const [siteTestimonials, setSiteTestimonials] = useState([]);
    const [isLoadingTestimonials, setIsLoadingTestimonials] = useState(false);
    const [testimonialName, setTestimonialName] = useState("");
    const [testimonialRating, setTestimonialRating] = useState(0);
    const [testimonialHoverRating, setTestimonialHoverRating] = useState(0);
    const [testimonialComment, setTestimonialComment] = useState("");
    const [testimonialHoneypot, setTestimonialHoneypot] = useState("");
    const [isSubmittingTestimonial, setIsSubmittingTestimonial] = useState(false);
    const [testimonialSubmitted, setTestimonialSubmitted] = useState(false);
    const [showTestimonialForm, setShowTestimonialForm] = useState(false);
    const [showTrackingModal, setShowTrackingModal] = useState(false);
    const [isTrackingClosing, setIsTrackingClosing] = useState(false);
    const [showConfirmationModal, setShowConfirmationModal] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isMobileMenuClosing, setIsMobileMenuClosing] = useState(false); 
    const [currentSection, setCurrentSection] = useState("home");
    const [isLoading, setIsLoading] = useState(true);
    const [isDarkMode, setIsDarkMode] = useState(false);

    // Scroll-driven hero state
    const heroRef = useRef(null);
    const [heroActiveSlide, setHeroActiveSlide] = useState(0);
    // Navbar: sayfa kaydırılınca küçülüp buzlu cama dönüşür
    const [isNavScrolled, setIsNavScrolled] = useState(false);
    
    // AI Chatbot State'i
    const [isChatbotOpen, setIsChatbotOpen] = useState(false);

    // Yasal Sayfalar Modal State'i
    const [activeLegalModal, setActiveLegalModal] = useState(null); // 'terms', 'privacy', 'returns', 'contact'
    const [isLegalClosing, setIsLegalClosing] = useState(false);

    const [showSizeCalcModal, setShowSizeCalcModal] = useState(false);
    const [isSizeCalcClosing, setIsSizeCalcClosing] = useState(false);
    const [modalTiltStyle, setModalTiltStyle] = useState({});
    
    const [calcHeight, setCalcHeight] = useState(170);
    const [calcWeight, setCalcWeight] = useState(65);
    const [calcFit, setCalcFit] = useState("oversize");
    const [calcResult, setCalcResult] = useState(null);
    
    const [couponInput, setCouponInput] = useState("");
    const [discount, setDiscount] = useState(0);
    const [appliedCouponCode, setAppliedCouponCode] = useState(""); 
    
    const [toast, setToast] = useState(null);
    const [removingId, setRemovingId] = useState(null);

    const [trackingCodeInput, setTrackingCodeInput] = useState("");
    const [searchedOrder, setSearchedOrder] = useState(null);
    const [trackingError, setTrackingError] = useState("");
    const [isTrackingLoading, setIsTrackingLoading] = useState(false);

    // Iyzico Entegrasyon State'leri
    const [showIyzicoModal, setShowIyzicoModal] = useState(false);
    const [isIyzicoClosing, setIsIyzicoClosing] = useState(false);
    const [isIyzicoLoading, setIsIyzicoLoading] = useState(false);
    const [iyzicoFormHtml, setIyzicoFormHtml] = useState("");

    const form = useRef();

    // ==========================================
    // MAĞAZA: ARAMA / FİLTRE / SIRALAMA / FAVORİLER / SON GÖRÜNTÜLENENLER
    // ==========================================
    const [searchQuery, setSearchQuery] = useState("");
    const [sortKey, setSortKey] = useState("featured");
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [favoriteIds, setFavoriteIds] = useState(() => readStoredIds(FAVORITES_KEY));
    const filterButtonRef = useRef(null);
    const filterCloseRef = useRef(null);

    // Fiyat aralığı, kategori ve beden seçenekleri mevcut ürünlerden türetilir
    const shopMeta = useMemo(() => {
        const prices = products.map((p) => Number(p.price)).filter((n) => Number.isFinite(n));
        const rawMin = prices.length ? Math.min(...prices) : 0;
        const rawMax = prices.length ? Math.max(...prices) : 0;
        const step = rawMax - rawMin >= 100 ? 10 : 1;

        const categoryCounts = new Map();
        const sizeSet = new Set();
        const availableSizes = new Set();
        products.forEach((p) => {
            const label = getCategoryLabel(p);
            categoryCounts.set(label, (categoryCounts.get(label) || 0) + 1);
            getProductSizes(p).forEach((s) => {
                sizeSet.add(s);
                if (isSizeAvailable(p, s)) availableSizes.add(s);
            });
        });

        const sizeRank = (s) => {
            const i = SIZE_ORDER.indexOf(s);
            return i === -1 ? 100 : i;
        };

        return {
            priceMin: Math.floor(rawMin / step) * step,
            priceMax: Math.ceil(rawMax / step) * step,
            step,
            hasPriceRange: prices.length > 0 && rawMax > rawMin,
            categories: Array.from(categoryCounts.entries()),
            sizes: Array.from(sizeSet).sort((a, b) => sizeRank(a) - sizeRank(b) || a.localeCompare(b)),
            availableSizes
        };
    }, [products]);

    const normalizedQuery = normalizeText(searchQuery);

    // Arama + filtre + sıralama tek geçişte
    // Ürünün kararlı N° numarası: filtre veya sıralama değişse de aynı kalır
    const productNo = (item) => String(products.findIndex((x) => x.id === item.id) + 1).padStart(2, "0");

    const visibleProducts = useMemo(() => {
        const times = products.map(getCreatedTime);
        const hasDates = times.some((t) => t !== null);
        const numericIds = products.every((p) => Number.isFinite(Number(p.id)));
        const newestKey = (p, idx) =>
            hasDates ? (getCreatedTime(p) || 0) : numericIds ? Number(p.id) : idx;

        const entries = [];
        products.forEach((p, idx) => {
            if (filters.categories.length > 0 && !filters.categories.includes(getCategoryLabel(p))) return;
            const price = Number(p.price);
            if (filters.priceMin !== null && price < filters.priceMin) return;
            if (filters.priceMax !== null && price > filters.priceMax) return;
            if (filters.inStockOnly && !isProductAvailable(p)) return;
            if (filters.sizes.length > 0 && !filters.sizes.some((s) => isSizeAvailable(p, s))) return;

            let score = 0;
            if (normalizedQuery) {
                score = scoreProductForQuery(p, normalizedQuery);
                if (score <= 0) return;
            }
            entries.push({ p, idx, score });
        });

        entries.sort((a, b) => {
            switch (sortKey) {
                case "price-asc":
                    return (Number(a.p.price) - Number(b.p.price)) || (a.idx - b.idx);
                case "price-desc":
                    return (Number(b.p.price) - Number(a.p.price)) || (a.idx - b.idx);
                case "newest":
                    return (newestKey(b.p, b.idx) - newestKey(a.p, a.idx)) || (a.idx - b.idx);
                case "name-asc":
                    return String(a.p.name).localeCompare(String(b.p.name), "tr") || (a.idx - b.idx);
                default:
                    // Önerilen: arama varsa alaka sırası, yoksa mevcut sıra
                    return (b.score - a.score) || (a.idx - b.idx);
            }
        });

        return entries.map((e) => e.p);
    }, [products, filters, normalizedQuery, sortKey]);

    const searchSuggestion = useMemo(
        () => (normalizedQuery && visibleProducts.length === 0 ? findSearchSuggestion(products, normalizedQuery) : null),
        [products, normalizedQuery, visibleProducts.length]
    );

    const favoriteProducts = useMemo(() => {
        const byId = new Map(products.map((p) => [String(p.id), p]));
        return favoriteIds.map((id) => byId.get(id)).filter(Boolean);
    }, [products, favoriteIds]);

    const priceLo = filters.priceMin !== null ? filters.priceMin : shopMeta.priceMin;
    const priceHi = filters.priceMax !== null ? filters.priceMax : shopMeta.priceMax;

    const toggleFilterValue = (key, value) => {
        setFilters((prev) => ({
            ...prev,
            [key]: prev[key].includes(value) ? prev[key].filter((v) => v !== value) : [...prev[key], value]
        }));
    };

    const setPriceRange = (lo, hi) => {
        setFilters((prev) => ({
            ...prev,
            priceMin: lo <= shopMeta.priceMin ? null : lo,
            priceMax: hi >= shopMeta.priceMax ? null : hi
        }));
    };

    const clearFilters = () => setFilters(EMPTY_FILTERS);

    const clearSearchAndFilters = () => {
        setSearchQuery("");
        setFilters(EMPTY_FILTERS);
    };

    const activeChips = [];
    filters.categories.forEach((c) =>
        activeChips.push({ key: `c-${c}`, label: c, remove: () => toggleFilterValue("categories", c) })
    );
    filters.sizes.forEach((s) =>
        activeChips.push({ key: `s-${s}`, label: `Beden ${s}`, remove: () => toggleFilterValue("sizes", s) })
    );
    if (filters.priceMin !== null || filters.priceMax !== null) {
        activeChips.push({
            key: "price",
            label: `${priceLo} – ${priceHi} TL`,
            remove: () => setFilters((prev) => ({ ...prev, priceMin: null, priceMax: null }))
        });
    }
    if (filters.inStockOnly) {
        activeChips.push({
            key: "stock",
            label: "Stokta olanlar",
            remove: () => setFilters((prev) => ({ ...prev, inStockOnly: false }))
        });
    }
    const activeFilterCount = activeChips.length;

    const toggleFavorite = (product) => {
        const id = String(product.id);
        const alreadyFavorite = favoriteIds.includes(id);
        setFavoriteIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev].slice(0, FAVORITES_LIMIT)
        );
        if (!alreadyFavorite) showToast("Favorilere eklendi.");
    };

    const openFilters = () => setIsFilterOpen(true);
    const closeFilters = () => setIsFilterOpen(false);

    // Favoriler tarayıcıda saklanır (diğer sekmelerle de eşitlenir)
    useEffect(() => {
        writeStoredIds(FAVORITES_KEY, favoriteIds);
    }, [favoriteIds]);

    useEffect(() => {
        const onStorage = (e) => {
            if (e.key === FAVORITES_KEY) setFavoriteIds(readStoredIds(FAVORITES_KEY));
        };
        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    // Kaydırınca ortaya çıkan öğeler: [data-reveal] olanlar görünür alana girince data-in alır.
    // (React'in yönetmediği bir öznitelik olduğu için yeniden render'larda silinmez.)
    useEffect(() => {
        const nodes = Array.from(document.querySelectorAll("[data-reveal]:not([data-in])"));
        if (nodes.length === 0) return undefined;
        const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduceMotion || !("IntersectionObserver" in window)) {
            nodes.forEach((node) => node.setAttribute("data-in", ""));
            return undefined;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.setAttribute("data-in", "");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
        );
        nodes.forEach((node) => observer.observe(node));
        return () => observer.disconnect();
    }, [products, visibleProducts, favoriteProducts, isLoading]);

    // Filtre çekmecesi: ESC ile kapanır, arka plan kaymaz, odak taşınır
    useEffect(() => {
        if (!isFilterOpen) return undefined;
        const onKeyDown = (e) => {
            if (e.key === "Escape") setIsFilterOpen(false);
        };
        document.addEventListener("keydown", onKeyDown);
        document.documentElement.classList.add("shop-scroll-lock");
        const focusTimer = setTimeout(() => {
            if (filterCloseRef.current) filterCloseRef.current.focus({ preventScroll: true });
        }, 60);
        const openerButton = filterButtonRef.current;
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.documentElement.classList.remove("shop-scroll-lock");
            clearTimeout(focusTimer);
            if (openerButton) openerButton.focus({ preventScroll: true });
        };
    }, [isFilterOpen]);

    const WHATSAPP_NUMBER = "905511903118";
    const INSTAGRAM_USERNAME = "alicci.official";
    const STORE_EMAIL = "alicci.tr@gmail.com";
    const STORE_PHONE = "+90 551 190 31 18";
    const STORE_ADDRESS = "Agahefendi Mah. 2054 sk. Sorgun / Yozgat, Türkiye";
    // TEYİT GEREKLİ: İade için ön bilgilendirmede belirtilecek taşıyıcı (kargo firması). Boşsa metinlerde taşıyıcı adı gösterilmez.
    const RETURN_CARRIER_NAME = "";
    // TEYİT GEREKLİ: Vergi dairesi ve vergi numarası. Boşsa sözleşmede gösterilmez.
    const STORE_TAX_OFFICE = "";
    const STORE_TAX_NUMBER = "";

    // AI Chatbot Açma/Kapama ve Diğer Modalları Temizleme Yönetimi
    const toggleChatbot = (explicitState) => {
        const nextState = typeof explicitState === 'boolean' ? explicitState : !isChatbotOpen;
        if (nextState) {
            setSelectedProduct(null);
            setIsCartOpen(false);
            setShowTrackingModal(false);
            setShowSizeCalcModal(false);
            setShowOrderOptionsModal(false);
            setIsMobileMenuOpen(false);
            setShowIyzicoModal(false);
            setActiveLegalModal(null);
        }
        setIsChatbotOpen(nextState);
    };

    const openLegalModal = (type) => {
        setIsChatbotOpen(false);
        setActiveLegalModal(type);
        setIsLegalClosing(false);
    };

    const closeLegalModal = () => {
        setIsLegalClosing(true);
        setTimeout(() => {
            setActiveLegalModal(null);
            setIsLegalClosing(false);
        }, 300);
    };

    const showToast = (message) => {
        setToast(message);
        setTimeout(() => setToast(null), 3000);
    };

    useEffect(() => {
        if (BACKEND_URL) {
            console.log("Backend uyandırma sinyali gönderiliyor...");
            fetch(BACKEND_URL)
                .then((res) => {
                    if (res.ok) {
                        console.log("Backend başarıyla uyandırıldı ve hazır! ⚡");
                    }
                })
                .catch((err) => {
                    console.warn("Backend uyandırılırken bir sorun oluştu (uykuda olabilir, uyanıyor):", err);
                });
        }
    }, []);

    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("active");
                }
            });
        }, { threshold: 0.05 });

        const revealElements = document.querySelectorAll(".reveal");
        revealElements.forEach((el) => observer.observe(el));

        return () => {
            revealElements.forEach((el) => observer.unobserve(el));
        };
    }, [products, isLoading]);

    useEffect(() => {
        setDiscount(0);
        setCouponInput("");
        setAppliedCouponCode("");
    }, [cartItems]);

    useEffect(() => {
        let ticking = false;

        const computeHeroSlide = () => {
            ticking = false;
            const section = heroRef.current;
            if (!section) return;

            const rect = section.getBoundingClientRect();
            const viewportHeight = window.innerHeight || 1;
            const scrollDistance = Math.max(1, section.offsetHeight - viewportHeight);
            const progress = Math.min(1, Math.max(0, -rect.top / scrollDistance));
            const nextSlide = Math.min(HERO_SLIDE_COUNT - 1, Math.floor(progress * HERO_SLIDE_COUNT + 0.05));

            setHeroActiveSlide((current) => current === nextSlide ? current : nextSlide);
        };

        // ÖNEMLİ: Ham 'scroll' eventi saniyede onlarca kez ateşlenebiliyor;
        // her seferinde getBoundingClientRect/offsetHeight çağırmak tarayıcıya
        // sayfa düzenini yeniden hesaplattırıyor (layout reflow) ve özellikle
        // mobilde donmaya (jank) yol açıyordu. requestAnimationFrame ile bu
        // hesaplamayı frame başına en fazla 1 kere çalışacak şekilde sınırlıyoruz.
        const handleHeroScroll = () => {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(computeHeroSlide);
            }
        };

        window.addEventListener("scroll", handleHeroScroll, { passive: true });
        window.addEventListener("resize", handleHeroScroll);
        computeHeroSlide();

        return () => {
            window.removeEventListener("scroll", handleHeroScroll);
            window.removeEventListener("resize", handleHeroScroll);
        };
    }, [products.length]);

    useEffect(() => {
        const preventInstallPrompt = (e) => {
            e.preventDefault();
        };
        window.addEventListener("beforeinstallprompt", preventInstallPrompt);
        return () => window.removeEventListener("beforeinstallprompt", preventInstallPrompt);
    }, []);

    useEffect(() => {
        const savedTheme = localStorage.getItem("darkMode") === "true";
        setIsDarkMode(savedTheme);
        if (savedTheme) {
            document.body.classList.add("dark-mode");
        }
    }, []);

    const toggleDarkMode = () => {
        const newTheme = !isDarkMode;
        setIsDarkMode(newTheme);
        localStorage.setItem("darkMode", newTheme);
        if (newTheme) {
            document.body.classList.add("dark-mode");
        } else {
            document.body.classList.remove("dark-mode");
        }
    };

    useEffect(() => {
        const fetchSiteTestimonials = async () => {
            setIsLoadingTestimonials(true);
            const { data, error } = await supabase
                .from("testimonials")
                .select("*")
                .eq("approved", true)
                .order("created_at", { ascending: false })
                .limit(12);
            setIsLoadingTestimonials(false);
            if (!error) setSiteTestimonials(data || []);
        };
        fetchSiteTestimonials();
    }, []);

    const handleSubmitTestimonial = async () => {
        // Honeypot: bot ise bu alan dolu gelir, sessizce yut
        if (testimonialHoneypot) {
            setTestimonialSubmitted(true);
            return;
        }
        if (!testimonialName.trim() || testimonialRating === 0 || !testimonialComment.trim()) {
            showToast("Lütfen isim, puan ve yorum alanlarını doldur.");
            return;
        }
        setIsSubmittingTestimonial(true);
        const { error } = await supabase.from("testimonials").insert([{
            customer_name: testimonialName.trim(),
            rating: testimonialRating,
            comment: testimonialComment.trim(),
            approved: false,
        }]);
        setIsSubmittingTestimonial(false);
        if (error) {
            showToast("Yorum gönderilemedi, tekrar dene.");
            return;
        }
        setTestimonialSubmitted(true);
        setTestimonialName("");
        setTestimonialRating(0);
        setTestimonialComment("");
    };

    useEffect(() => {
        const fetchProducts = async () => {
            setIsLoading(true);
            const { data, error } = await supabase.from("products").select("*");
            if (error) {
                console.error("Ürünler çekilirken hata oluştu:", error);
            } else {
                const normalizedData = (data || []).map(prod => {
                    let finalImages = ["/logo.png"]; 
                    const rawImg = prod.image_url || prod.image;
                    
                    if (rawImg) {
                        if (Array.isArray(rawImg)) {
                            finalImages = rawImg;
                        } else if (typeof rawImg === "string") {
                            if (rawImg.startsWith("[") && rawImg.endsWith("]")) {
                                try {
                                    finalImages = JSON.parse(rawImg);
                                } catch (e) {
                                    finalImages = [rawImg];
                                }
                            } else {
                                finalImages = [rawImg];
                            }
                        }
                    }

                    let finalSoldOutSizes = [];
                    if (prod.sold_out_sizes) {
                        if (Array.isArray(prod.sold_out_sizes)) {
                            finalSoldOutSizes = prod.sold_out_sizes;
                        } else if (typeof prod.sold_out_sizes === "string") {
                            if (prod.sold_out_sizes.startsWith("[") && prod.sold_out_sizes.endsWith("]")) {
                                try {
                                    finalSoldOutSizes = JSON.parse(prod.sold_out_sizes);
                                } catch (e) {
                                    finalSoldOutSizes = prod.sold_out_sizes.split(",").map(s => s.trim());
                                }
                            } else {
                                finalSoldOutSizes = prod.sold_out_sizes.split(",").map(s => s.trim());
                            }
                        }
                    }
                    
                    return {
                        ...prod,
                        image: finalImages,
                        sold_out_sizes: finalSoldOutSizes,
                        stock: prod.stock !== undefined ? Number(prod.stock) : 10
                    };
                });
                setProducts(normalizedData);
            }
            setIsLoading(false);
        };

        fetchProducts();
    }, []);

    useEffect(() => {
        const storedCartItems = localStorage.getItem("alicciCartItems");
        if (storedCartItems) {
            try {
                setCartItems(JSON.parse(storedCartItems));
            } catch (e) {
                console.error("Sepet verisi yüklenirken hata:", e);
                localStorage.removeItem("alicciCartItems");
            }
        }
    }, []);
    
    useEffect(() => {
        localStorage.setItem("alicciCartItems", JSON.stringify(cartItems));
    }, [cartItems]);

    // NAVBAR SCROLL EFEKTİ
    // Her scroll olayında değil, frame başına en fazla 1 kez çalışır ve
    // state sadece eşik aşıldığında değişir (gereksiz render yok).
    // 24px'te "scrolled", 8px'in altında tekrar normal: titreme (flicker) olmaz.
    useEffect(() => {
        let ticking = false;
        const update = () => {
            ticking = false;
            const y = window.scrollY || document.documentElement.scrollTop || 0;
            setIsNavScrolled((prev) => (prev ? y > 8 : y > 24));
        };
        const onScroll = () => {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        update();
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // Menü ya da sepet açıkken sohbet balonu üstlerine binmesin, arka plan kaymasın (CSS sınıfı)
    useEffect(() => {
        const root = document.documentElement;
        root.classList.toggle("shop-overlay-open", Boolean(isCartOpen || isMobileMenuOpen));
        return () => root.classList.remove("shop-overlay-open");
    }, [isCartOpen, isMobileMenuOpen]);

    // SCROLL ENGELLEME (no-scroll) EFEKTİ
    useEffect(() => {
        const isAnyModalOpen = selectedProduct || showOrderOptionsModal || showConfirmationModal || showTrackingModal || isCartOpen || isMobileMenuOpen || showSizeCalcModal || isSizeCalcClosing || showIyzicoModal || isIyzicoClosing || activeLegalModal;
        if (isAnyModalOpen) {
            document.body.classList.add('no-scroll');
        } else {
            document.body.classList.remove('no-scroll');
        }
        return () => {
            document.body.classList.remove('no-scroll');
        };
    }, [selectedProduct, showOrderOptionsModal, showConfirmationModal, showTrackingModal, isCartOpen, isMobileMenuOpen, showSizeCalcModal, isSizeCalcClosing, showIyzicoModal, isIyzicoClosing, activeLegalModal]);

    useEffect(() => {
        if (!showIyzicoModal || !iyzicoFormHtml) return;

        const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
        const srcRegex = /src=["'](.*?)["']/i;
        let match;
        const scriptsToAppend = [];

        while ((match = scriptRegex.exec(iyzicoFormHtml)) !== null) {
            const scriptEl = document.createElement("script");
            scriptEl.type = "text/javascript";
            
            const srcMatch = match[0].match(srcRegex);
            if (srcMatch && srcMatch[1]) {
                scriptEl.src = srcMatch[1];
            } else {
                scriptEl.text = match[1];
            }
            scriptsToAppend.push(scriptEl);
        }

        scriptsToAppend.forEach((script) => {
            document.body.appendChild(script);
        });

        return () => {
            scriptsToAppend.forEach((script) => {
                if (document.body.contains(script)) {
                    document.body.removeChild(script);
                }
            });
        };
    }, [iyzicoFormHtml, showIyzicoModal]);

    const openProductModal = (product) => {
        setIsChatbotOpen(false);
        setSelectedProduct(product);
        setIsProductClosing(false);
        setCurrentModalImageIndex(0);
        setSelectedSize("");

        // Analytics: ürün görüntülendi
        if (typeof window !== "undefined" && window.gtag) {
            window.gtag("event", "view_item", {
                currency: "TRY",
                value: product.price,
                items: [{ item_id: String(product.id), item_name: product.name, price: product.price }],
            });
        }
        if (typeof window !== "undefined" && window.fbq) {
            window.fbq("track", "ViewContent", {
                content_ids: [String(product.id)],
                content_name: product.name,
                currency: "TRY",
                value: product.price,
            });
        }
    };

    const closeProductModal = () => {
        setIsProductClosing(true);
        setTimeout(() => {
            setSelectedProduct(null);
            setIsProductClosing(false);
        }, 300);
    };

    const closeSizeCalcModal = () => {
        setIsSizeCalcClosing(true);
        setTimeout(() => {
            setShowSizeCalcModal(false);
            setIsSizeCalcClosing(false);
            setModalTiltStyle({}); 
        }, 300);
    };

    const handleModalMouseMove = (e) => {
        const card = e.currentTarget;
        const box = card.getBoundingClientRect();
        const x = e.clientX - box.left - box.width / 2;
        const y = e.clientY - box.top - box.height / 2;
        
        const rotateX = -(y / (box.height / 2)) * 6;
        const rotateY = (x / (box.width / 2)) * 6;
        
        setModalTiltStyle({
            transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.015)`,
            transition: "transform 0.08s cubic-bezier(0.25, 1, 0.5, 1)"
        });
    };

    const handleModalMouseLeave = () => {
        setModalTiltStyle({
            transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)",
            transition: "transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)"
        });
    };

    const nextModalImage = (e) => {
        if (e) e.stopPropagation();
        if (selectedProduct && selectedProduct.image) {
            setCurrentModalImageIndex((prevIndex) =>
                (prevIndex + 1) % selectedProduct.image.length
            );
        }
    };

    const prevModalImage = (e) => {
        if (e) e.stopPropagation();
        if (selectedProduct && selectedProduct.image) {
            setCurrentModalImageIndex((prevIndex) =>
                (prevIndex - 1 + selectedProduct.image.length) % selectedProduct.image.length
            );
        }
    };

    const handleAddToCart = () => {
        if (!selectedSize) {
            showToast("Lütfen bir beden seçin.");
            return;
        }
        if (selectedProduct) {
            const isSizeSoldOut = selectedProduct.sold_out_sizes?.includes(selectedSize);
            if (selectedProduct.stock === 0 || isSizeSoldOut) {
                showToast("Bu ürün veya beden maalesef tükendi.");
                return;
            }

            const existingItemIndex = cartItems.findIndex(
                (item) => item.id === selectedProduct.id && item.size === selectedSize
            );

            if (existingItemIndex > -1) {
                const updatedCartItems = [...cartItems];
                updatedCartItems[existingItemIndex].quantity += 1;
                setCartItems(updatedCartItems);
            } else {
                setCartItems([
                    ...cartItems,
                    { ...selectedProduct, quantity: 1, size: selectedSize },
                ]);
            }
            closeProductModal();
            setIsChatbotOpen(false);
            setIsCartOpen(true);

            // Analytics: sepete eklendi
            if (typeof window !== "undefined" && window.gtag) {
                window.gtag("event", "add_to_cart", {
                    currency: "TRY",
                    value: selectedProduct.price,
                    items: [{ item_id: String(selectedProduct.id), item_name: selectedProduct.name, price: selectedProduct.price, item_variant: selectedSize }],
                });
            }
            if (typeof window !== "undefined" && window.fbq) {
                window.fbq("track", "AddToCart", {
                    content_ids: [String(selectedProduct.id)],
                    content_name: selectedProduct.name,
                    currency: "TRY",
                    value: selectedProduct.price,
                });
            }
        }
    };

    const removeFromCart = (itemToRemove) => {
        const uniqueId = `${itemToRemove.id}-${itemToRemove.size}`;
        setRemovingId(uniqueId);

        setTimeout(() => {
            setCartItems(
                cartItems.filter(
                    (item) => !(item.id === itemToRemove.id && item.size === itemToRemove.size)
                )
            );
            setRemovingId(null);
            showToast("Ürün sepetten kaldırıldı.");
        }, 400);
    };

    // --- Sepet arayüzü yardımcıları (yalnızca gösterim + adet düğmeleri) ---
    // changeCartQuantity: sepetteki satırın adedini 1..99 arasında değiştirir.
    // handleAddToCart / removeFromCart / getTotalPrice / ödeme mantığı AYNEN korunur;
    // toplam ve ödeme zaten cartItems üzerinden hesaplandığı için yeni adet kendiliğinden yansır.
    const changeCartQuantity = (itemToChange, delta) => {
        setCartItems((prev) =>
            prev.map((item) =>
                item.id === itemToChange.id && item.size === itemToChange.size
                    ? { ...item, quantity: Math.min(99, Math.max(1, item.quantity + delta)) }
                    : item
            )
        );
    };

    const formatTL = (value) => {
        const n = Number(value);
        if (!Number.isFinite(n)) return String(value);
        return Number.isInteger(n) ? String(n) : n.toFixed(2);
    };

    const closeCart = () => {
        setIsCartClosing(true);
        setTimeout(() => {
            setIsCartOpen(false);
            setIsCartClosing(false);
        }, 300);
    };

    const handleApplyCoupon = async () => {
        const cleanInput = couponInput.trim(); 
        if (!cleanInput) return;

        const today = new Date().toISOString().split('T')[0]; 

        const { data, error } = await supabase
            .from("coupons")
            .select("*")
            .ilike("code", cleanInput);

        if (error || !data || data.length === 0) {
            setDiscount(0);
            setAppliedCouponCode("");
            showToast("Geçersiz kupon kodu!");
            return;
        }

        const coupon = data[0];

        if (!coupon.is_active) {
            setDiscount(0);
            setAppliedCouponCode("");
            showToast("Bu kupon artık geçerli değil!");
            return;
        }

        if (coupon.is_used) {
            setDiscount(0);
            setAppliedCouponCode("");
            showToast("Bu kupon kodu daha önce kullanılmış!");
            return;
        }

        if (coupon.expiry_date && coupon.expiry_date < today) {
            setDiscount(0);
            setAppliedCouponCode("");
            showToast("Bu kuponun son kullanma tarihi geçmiş!");
            return;
        }

        const discountValue = coupon.discount_percentage / 100;
        setDiscount(discountValue);
        setAppliedCouponCode(coupon.code);
        showToast(`Kupon başarıyla uygulandı! %${coupon.discount_percentage} İndirim kazandınız.`);
    };
    
    const getTotalPrice = () => {
        const subtotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
        const finalTotal = subtotal - (subtotal * discount);
        return Number.isInteger(finalTotal) ? finalTotal : finalTotal.toFixed(2);
    };

    const handleShopierCheckout = async () => {
        if (cartItems.length === 0) {
            showToast("Sepetiniz boş.");
            return;
        }

        const totalPrice = getTotalPrice();
        // Sepetin "imzası": ürünler + beden + adet + toplam tutar aynıysa
        // aynı sipariş denemesi kabul edilir.
        const cartSignature = JSON.stringify(cartItems) + "|" + totalPrice;

        if (typeof window !== "undefined" && window.gtag) {
            window.gtag("event", "begin_checkout", { currency: "TRY" });
        }
        if (typeof window !== "undefined" && window.fbq) {
            window.fbq("track", "InitiateCheckout");
        }

        // Sepet son başarılı denemeyle birebir aynıysa, Shopier'da yeni
        // bir ürün oluşturmadan doğrudan var olan linke yönlendir.
        if (shopierCheckoutCache.current && shopierCheckoutCache.current.signature === cartSignature) {
            closeCart();
            window.location.href = shopierCheckoutCache.current.redirectUrl;
            return;
        }

        setIsShopierLoading(true);
        try {
            const response = await fetch(`${BACKEND_URL}/api/shopier-checkout`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    cartItems: JSON.stringify(cartItems),
                    totalPrice,
                }),
            });

            const data = await response.json();

            if (!response.ok || !data.redirectUrl) {
                throw new Error(data.error || "Ödeme başlatılamadı.");
            }

            shopierCheckoutCache.current = { signature: cartSignature, redirectUrl: data.redirectUrl };

            closeCart();
            window.location.href = data.redirectUrl;
        } catch (error) {
            console.error("Shopier Checkout Hatası:", error);
            showToast("Ödeme başlatılırken bir hata oluştu, lütfen tekrar dene.");
            setIsShopierLoading(false);
        }
    };

    const handleCheckout = async () => {
        if (cartItems.length === 0) {
            showToast("Sepetiniz boş.");
            return;
        }

        setIsChatbotOpen(false);
        setIsIyzicoLoading(true);
        setShowIyzicoModal(true);
        setIsIyzicoClosing(false);
        closeCart();

        try {
            const response = await fetch(`${BACKEND_URL}/api/iyzico-checkout`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    cartItems,
                    totalPrice: getTotalPrice(),
                    discount,
                    appliedCouponCode
                }),
            });

            if (!response.ok) {
                throw new Error("Ödeme oturumu başlatılamadı.");
            }

            const data = await response.json();
            
            if (data && data.checkoutFormContent) {
                setIyzicoFormHtml(data.checkoutFormContent);
            } else {
                throw new Error("Ödeme form içeriği alınamadı.");
            }
        } catch (error) {
            console.error("Iyzico hatası:", error);
            showToast("Ödeme sistemi yüklenirken hata oluştu.");
            setShowIyzicoModal(false);
        } finally {
            setIsIyzicoLoading(false);
        }
    };

    const closeIyzicoModal = () => {
        setIsIyzicoClosing(true);
        setTimeout(() => {
            setShowIyzicoModal(false);
            setIsIyzicoClosing(false);
            setIyzicoFormHtml("");
        }, 300);
    };

    const closeOrderOptionsModal = () => {
        setShowOrderOptionsModal(false);
    };

    const openTrackingModal = () => {
        setIsChatbotOpen(false);
        setShowTrackingModal(true);
        setIsTrackingClosing(false);
        setSearchedOrder(null);
        setTrackingCodeInput("");
        setTrackingError("");
    };

    const closeTrackingModal = () => {
        setIsTrackingClosing(true);
        setTimeout(() => {
            setShowTrackingModal(false);
            setIsTrackingClosing(false);
        }, 300);
    };

    const generateOrderCode = () => {
        return `ALC-${Math.floor(100000 + Math.random() * 900000)}`;
    };

    const handleCreateOrder = async (platform) => {
        if (cartItems.length === 0) return;
        if (orderLockRef.current) return;
        orderLockRef.current = true;
        setIsOrderSubmitting(true);

        try {
            const totalPrice = getTotalPrice();
            // Aynı sepet (ürün, beden, adet, tutar, kupon) için yeni sipariş oluşturma:
            // varsa daha önce oluşturulan sipariş kodu yeniden kullanılır.
            const cartSignature = JSON.stringify(cartItems) + "|" + totalPrice + "|" + appliedCouponCode;
            let orderCode;

            if (dmOrderCache.current && dmOrderCache.current.signature === cartSignature) {
                orderCode = dmOrderCache.current.orderCode;
            } else {
                orderCode = generateOrderCode();

                const { error } = await supabase.from("orders").insert([
                    {
                        order_code: orderCode,
                        cart_items: cartItems,
                        total_price: totalPrice,
                        status: "Onay Bekleniyor"
                    }
                ]);

                if (error) {
                    console.error("Sipariş kaydedilirken hata oluştu:", error);
                    showToast("Bir hata oluştu, lütfen tekrar deneyin.");
                    return;
                }

                if (appliedCouponCode) {
                    const { error: couponError } = await supabase
                        .from('coupons')
                        .update({ 
                            is_used: true, 
                            used_at: new Date().toISOString()
                        })
                        .eq('code', appliedCouponCode);

                    if (couponError) {
                        console.error("Kupon güncellenirken bir hata oluştu:", couponError);
                    }
                }

                dmOrderCache.current = { signature: cartSignature, orderCode };
            }

            // Bağlantı otomatik açılmaz; müşteri onay ekranındaki gerçek bağlantıya kendisi tıklar.
            const message = `Merhaba, ${orderCode} kodlu siparişimi onaylamak istiyorum:\n\n` +
                `${cartItems.map(item => `- ${item.name} (${item.size}) x${item.quantity}`).join('\n')}\n\n` +
                `Toplam: ${totalPrice} TL`;

            setLastOrder({
                code: orderCode,
                platform,
                whatsappUrl: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
            });
            setShowOrderOptionsModal(false);
            openConfirmationModal();
        } catch (err) {
            console.error("Sipariş oluşturulurken beklenmeyen hata:", err);
            showToast("Bir hata oluştu, lütfen tekrar deneyin.");
        } finally {
            orderLockRef.current = false;
            setIsOrderSubmitting(false);
        }
    };

    const handleCopyOrderCode = async () => {
        if (!lastOrder) return;
        const code = lastOrder.code;
        try {
            await navigator.clipboard.writeText(code);
            showToast("Sipariş kodu kopyalandı.");
            return;
        } catch (e) {
            // Pano erişimi yoksa eski yöntemle dene
        }
        try {
            const area = document.createElement("textarea");
            area.value = code;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.opacity = "0";
            document.body.appendChild(area);
            area.select();
            const copied = document.execCommand("copy");
            document.body.removeChild(area);
            showToast(copied ? "Sipariş kodu kopyalandı." : "Kopyalanamadı, kodu elle seçip kopyalayın.");
        } catch (e) {
            showToast("Kopyalanamadı, kodu elle seçip kopyalayın.");
        }
    };

    const handleTrackOrder = async () => {
        if (!trackingCodeInput.trim()) {
            setTrackingError("Lütfen sipariş kodunuzu girin.");
            return;
        }
        
        let cleanCode = trackingCodeInput.replace(/\s+/g, '').toUpperCase().replace(/-/g, '');
        
        if (!cleanCode.startsWith('ALC')) {
            cleanCode = 'ALC' + cleanCode;
        }
        
        if (cleanCode.length > 3 && cleanCode[3] !== '-') {
            cleanCode = cleanCode.slice(0, 3) + '-' + cleanCode.slice(3);
        }

        setIsTrackingLoading(true);
        setTrackingError("");
        setSearchedOrder(null);

        try {
            const response = await fetch(`${BACKEND_URL}/api/track-order`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: cleanCode }),
            });

            const data = await response.json();
            setIsTrackingLoading(false);

            if (!response.ok) {
                setTrackingError(data.error || "Sipariş bulunamadı. Lütfen kodu kontrol edin (Örn: ALC-123456).");
                return;
            }

            setSearchedOrder(data.order);
        } catch (err) {
            setIsTrackingLoading(false);
            setTrackingError("Bir bağlantı hatası oluştu, lütfen tekrar deneyin.");
        }
    };

    const handleContactFormSubmit = async (e) => {
        e.preventDefault();

        try {
            await emailjs.sendForm(
                "service_iyppib9",
                "template_ftuypl8",
                form.current,
                "5dI_FI0HT2oHrlQj5"
            );
            showToast("Mesajınız başarıyla gönderildi!");
            e.target.reset();
        } catch (error) {
            console.error("Mesaj gönderilirken hata oluştu:", error);
            showToast("Mesajınız gönderilirken bir hata oluştu. Lütfen tekrar deneyin.");
        }
    };

    const openConfirmationModal = () => {
        setShowConfirmationModal(true);
    };

    const closeConfirmationModal = () => {
        setShowConfirmationModal(false);
    };

    const closeMobileMenu = () => {
        if (!isMobileMenuOpen) return;
        setIsMobileMenuClosing(true);
        setTimeout(() => {
            setIsMobileMenuOpen(false);
            setIsMobileMenuClosing(false);
        }, 350);
    };

    const toggleMobileMenu = () => {
        if (isMobileMenuOpen) {
            closeMobileMenu();
        } else {
            setIsMobileMenuOpen(true);
        }
    };

    const handleNavLinkClick = (sectionId, customAction = null) => {
        if (customAction) {
            customAction();
        } else {
            setCurrentSection(sectionId);
            const element = document.getElementById(sectionId);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
        if (isMobileMenuOpen) {
            closeMobileMenu(); 
        }
    };

    // Escape: en üstteki açık katmanı kapatır (mevcut kapatma fonksiyonları kullanılır)
    useEffect(() => {
        const onEscape = (e) => {
            if (e.key !== "Escape" || isFilterOpen) return;
            if (showConfirmationModal) closeConfirmationModal();
            else if (showOrderOptionsModal) closeOrderOptionsModal();
            else if (showIyzicoModal && !isIyzicoClosing) closeIyzicoModal();
            else if (activeLegalModal && !isLegalClosing) closeLegalModal();
            else if (showSizeCalcModal && !isSizeCalcClosing) closeSizeCalcModal();
            else if (showTrackingModal && !isTrackingClosing) closeTrackingModal();
            else if (selectedProduct && !isProductClosing) closeProductModal();
            else if (isCartOpen && !isCartClosing) closeCart();
            else if (isMobileMenuOpen && !isMobileMenuClosing) closeMobileMenu();
            else if (isChatbotOpen) setIsChatbotOpen(false);
        };
        document.addEventListener("keydown", onEscape);
        return () => document.removeEventListener("keydown", onEscape);
    });

    // Modal odak yönetimi: Tab modal içinde döner, kapanınca odak açan öğeye döner
    const focusStackRef = useRef([]);
    const lastTriggerRef = useRef(null);
    const overlayKeys = [
        selectedProduct && "product",
        showSizeCalcModal && "sizeCalc",
        activeLegalModal && "legal",
        showTrackingModal && "tracking",
        showOrderOptionsModal && "orderOptions",
        showConfirmationModal && "confirmation",
        isCartOpen && "cart"
    ].filter(Boolean).join(",");

    // Modalı açan öğeyi takip et
    useEffect(() => {
        const findTrigger = (target) => {
            if (!target || !target.closest) return null;
            const el = target.closest(FOCUSABLE_SELECTOR);
            if (el) return el;
            const card = target.closest(".pc");
            return card ? card.querySelector(".pc-name") : null;
        };
        const onPointerDown = (e) => {
            const t = findTrigger(e.target);
            if (t) lastTriggerRef.current = t;
        };
        const onFocusIn = (e) => {
            if (e.target.getAttribute && e.target.getAttribute("role") === "dialog") return;
            lastTriggerRef.current = e.target;
        };
        document.addEventListener("pointerdown", onPointerDown, true);
        document.addEventListener("focusin", onFocusIn);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown, true);
            document.removeEventListener("focusin", onFocusIn);
        };
    }, []);

    // Açılışta odağı modala taşı, kapanınca açan öğeye geri ver
    useEffect(() => {
        const stack = focusStackRef.current;
        const open = overlayKeys ? overlayKeys.split(",") : [];
        let restore = null;
        for (let i = stack.length - 1; i >= 0; i--) {
            if (!open.includes(stack[i].key)) {
                restore = stack[i].opener;
                stack.splice(i, 1);
            }
        }
        open.forEach((key) => {
            if (!stack.some((item) => item.key === key)) {
                stack.push({ key, opener: lastTriggerRef.current });
            }
        });
        const top = stack[stack.length - 1];
        if (top) {
            const dialog = document.querySelector(OVERLAY_SELECTORS[top.key]);
            if (dialog && restore && dialog.contains(restore) && document.contains(restore)) {
                restore.focus({ preventScroll: true });
            } else if (dialog && !dialog.contains(document.activeElement)) {
                if (!dialog.hasAttribute("tabindex")) dialog.setAttribute("tabindex", "-1");
                dialog.focus({ preventScroll: true });
            }
        } else if (restore && document.contains(restore)) {
            restore.focus({ preventScroll: true });
            if (document.activeElement !== restore && restore.closest(".nav-menu")) {
                const burger = document.querySelector(".hamburger");
                if (burger) burger.focus({ preventScroll: true });
            }
        }
    }, [overlayKeys]);

    // Tab / Shift+Tab odağı açık modalın dışına çıkarmaz
    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key !== "Tab") return;
            const stack = focusStackRef.current;
            const top = stack[stack.length - 1];
            if (!top) return;
            const dialog = document.querySelector(OVERLAY_SELECTORS[top.key]);
            if (!dialog) return;
            const items = getFocusable(dialog);
            if (items.length === 0) {
                e.preventDefault();
                dialog.focus({ preventScroll: true });
                return;
            }
            const first = items[0];
            const last = items[items.length - 1];
            const active = document.activeElement;
            const inside = dialog.contains(active) && active !== dialog;
            if (e.shiftKey) {
                if (!inside || active === first) {
                    e.preventDefault();
                    last.focus({ preventScroll: true });
                }
            } else if (!inside || active === last) {
                e.preventDefault();
                first.focus({ preventScroll: true });
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, []);

    return (
        <>
            <BrandLoader ready={!isLoading} />

            <style>{`
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                @keyframes fade-out { from { opacity: 1; } to { opacity: 0; } }
                @keyframes slide-up { from { transform: scale(0.95) translateY(20px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }
                @keyframes slide-down { from { transform: scale(1) translateY(0); opacity: 1; } to { transform: scale(0.95) translateY(20px); opacity: 0; } }
                @keyframes cart-slide-out { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100%); opacity: 0; } }

                /* LÜKS YUMUŞAK GEÇİŞ VE GLASSMORPHISM ANIMASYONLARI */
                @keyframes fadeIn {
                    from {
                        opacity: 0.35;
                        transform: scale(0.985);
                    }
                    to {
                        opacity: 1;
                        transform: scale(1);
                    }
                }

                .animate-fadeIn {
                    animation: fadeIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                }

                .product-modal-image-wrapper {
                    position: relative;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 100%;
                    overflow: hidden;
                    border-radius: 12px;
                    background: rgba(0, 0, 0, 0.02);
                }
                body.dark-mode .product-modal-image-wrapper {
                    background: rgba(255, 255, 255, 0.02);
                }

                /* GLASSMORPHISM GEZİNME BUTONLARI */
                .modal-nav-glass-btn {
                    position: absolute;
                    top: 50%;
                    transform: translateY(-50%);
                    width: 42px;
                    height: 42px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.45);
                    backdrop-filter: blur(12px);
                    -webkit-backdrop-filter: blur(12px);
                    border: 1px solid rgba(255, 255, 255, 0.5);
                    color: #111;
                    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    opacity: 0;
                    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                    z-index: 10;
                }

                .product-modal-image-wrapper:hover .modal-nav-glass-btn {
                    opacity: 1;
                }

                .modal-nav-glass-btn.left {
                    left: 12px;
                }

                .modal-nav-glass-btn.right {
                    right: 12px;
                }

                .modal-nav-glass-btn:hover {
                    background: rgba(255, 255, 255, 0.85);
                    transform: translateY(-50%) scale(1.08);
                }

                .modal-nav-glass-btn:active {
                    transform: translateY(-50%) scale(0.95);
                }

                body.dark-mode .modal-nav-glass-btn {
                    background: rgba(0, 0, 0, 0.45);
                    border: 1px solid rgba(255, 255, 255, 0.15);
                    color: #fff;
                }

                body.dark-mode .modal-nav-glass-btn:hover {
                    background: rgba(0, 0, 0, 0.8);
                }

                /* GEZİNME NOKTALARI (DOTS) */
                .modal-image-dots {
                    position: absolute;
                    bottom: 12px;
                    left: 50%;
                    transform: translateX(-50%);
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    z-index: 10;
                    padding: 4px 8px;
                    background: rgba(0, 0, 0, 0.25);
                    backdrop-filter: blur(8px);
                    -webkit-backdrop-filter: blur(8px);
                    border-radius: 20px;
                }

                .modal-dot {
                    height: 6px;
                    width: 6px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.5);
                    cursor: pointer;
                    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                }

                .modal-dot.active {
                    width: 18px;
                    border-radius: 10px;
                    background: #ffffff;
                }

                /* PRODUCT CARD YUKARI KALKMA VE FADE-IN STİLLERİ */
                .product-card {
                    cursor: pointer;
                    position: relative;
                }
                .product-card.reveal {
                    opacity: 0;
                    transform: translateY(40px) scale(0.98);
                    transition: opacity 0.85s cubic-bezier(0.16, 1, 0.3, 1), 
                                transform 0.85s cubic-bezier(0.16, 1, 0.3, 1),
                                box-shadow 0.3s ease;
                }
                .product-card.reveal.active {
                    opacity: 1;
                    transform: translateY(0) scale(1);
                }
                .product-card.reveal.active:hover {
                    transform: translateY(-6px);
                    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.08);
                }
                body.dark-mode .product-card.reveal.active:hover {
                    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.4);
                }

                .product-image-wrapper {
                    position: relative;
                    width: 100%;
                    overflow: hidden;
                    border-radius: 4px;
                }
                .product-card-image {
                    width: 100%;
                    display: block;
                    transition: opacity 0.4s ease;
                }
                .product-card-image.secondary {
                    position: absolute;
                    top: 0;
                    left: 0;
                    opacity: 0;
                }
                .product-card:hover .product-card-image.secondary {
                    opacity: 1;
                }
                .product-card:hover .product-card-image.primary {
                    opacity: 0;
                }

                /* YENİ GELİŞMİŞ FOOTER STİLLERİ */
                .site-footer {
                    background-color: #0d0d0d;
                    color: #fff;
                    padding: 60px 20px 25px;
                    border-top: 1px solid rgba(255, 255, 255, 0.1);
                    font-family: 'Poppins', sans-serif;
                    margin-top: 60px;
                }
                body.dark-mode .site-footer {
                    background-color: #050505;
                    border-top-color: rgba(255, 255, 255, 0.05);
                }
                .footer-container {
                    max-width: 1200px;
                    margin: 0 auto;
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
                    gap: 40px;
                }
                .footer-column h4 {
                    font-size: 14px;
                    font-weight: 700;
                    letter-spacing: 1.5px;
                    text-transform: uppercase;
                    margin-bottom: 20px;
                    color: #ffffff;
                    position: relative;
                }
                .footer-column h4::after {
                    content: '';
                    display: block;
                    width: 24px;
                    height: 2px;
                    background: #ffffff;
                    margin-top: 6px;
                }
                .footer-column p {
                    font-size: 12.5px;
                    color: #aaa;
                    line-height: 1.7;
                    margin: 0 0 10px 0;
                }
                .footer-column ul {
                    list-style: none;
                    padding: 0;
                    margin: 0;
                }
                .footer-column ul li {
                    margin-bottom: 12px;
                }
                .footer-column ul li button, .footer-column ul li a {
                    background: none;
                    border: none;
                    color: #aaa;
                    font-size: 13px;
                    cursor: pointer;
                    padding: 0;
                    text-align: left;
                    transition: color 0.2s ease, transform 0.2s ease;
                    text-decoration: none;
                    display: inline-block;
                }
                .footer-column ul li button:hover, .footer-column ul li a:hover {
                    color: #fff;
                    transform: translateX(4px);
                }
                .footer-bottom {
                    max-width: 1200px;
                    margin: 40px auto 0;
                    padding-top: 20px;
                    border-top: 1px solid rgba(255, 255, 255, 0.08);
                    display: flex;
                    flex-wrap: wrap;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 12px;
                    color: #777;
                }
                .legal-modal-body {
                    line-height: 1.7;
                    font-size: 13px;
                    color: inherit;
                    text-align: left;
                    max-height: 65vh;
                    overflow-y: auto;
                    padding-right: 10px;
                }
                .legal-modal-body h3 {
                    font-size: 15px;
                    margin-top: 18px;
                    margin-bottom: 8px;
                    font-weight: 700;
                    letter-spacing: 0.5px;
                }

                /* CHATBOT STİLLERİ */
                .chatbot-container {
                    position: fixed;
                    bottom: 24px;
                    right: 24px;
                    z-index: 9999999;
                    font-family: sans-serif;
                }
                .chatbot-window {
                    position: absolute;
                    bottom: 70px;
                    right: 0;
                    width: 340px;
                    height: 480px;
                    background-color: #fff;
                    border-radius: 16px;
                    box-shadow: 0 20px 40px rgba(0,0,0,0.25);
                    border: 1px solid #e5e5e5;
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                    opacity: 0;
                    transform: translateY(20px) scale(0.9);
                    pointer-events: none;
                    transform-origin: bottom right;
                    transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1), transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                }
                body.dark-mode .chatbot-window {
                    background-color: #1a1a1a;
                    border-color: #333;
                    color: #fff;
                }
                .chatbot-window.open {
                    opacity: 1;
                    transform: translateY(0) scale(1);
                    pointer-events: all;
                }
                .chatbot-header {
                    background-color: #000;
                    color: #fff;
                    padding: 14px 18px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                body.dark-mode .chatbot-header {
                    background-color: #111;
                    border-bottom: 1px solid #222;
                }
                .chatbot-title {
                    margin: 0;
                    font-size: 12px;
                    font-weight: bold;
                    letter-spacing: 1px;
                    color: #fff;
                }
                .chatbot-status {
                    margin: 3px 0 0 0;
                    font-size: 10px;
                    color: #34d399;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }
                .chatbot-status-dot {
                    width: 6px;
                    height: 6px;
                    border-radius: 50%;
                    background-color: #34d399;
                    display: inline-block;
                }
                .chatbot-close-btn {
                    background: none;
                    border: none;
                    color: #aaa;
                    font-size: 16px;
                    cursor: pointer;
                    padding: 4px;
                }
                .chatbot-close-btn:hover {
                    color: #fff;
                }
                .chatbot-messages {
                    flex: 1;
                    padding: 14px;
                    overflow-y: auto;
                    background-color: #f9f9f9;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    font-size: 12px;
                }
                body.dark-mode .chatbot-messages {
                    background-color: #121212;
                }
                .chatbot-message-wrapper {
                    display: flex;
                }
                .chatbot-message-wrapper.user {
                    justify-content: flex-end;
                }
                .chatbot-message-wrapper.bot {
                    justify-content: flex-start;
                }
                .chatbot-message-bubble {
                    max-width: 82%;
                    padding: 10px 14px;
                    border-radius: 14px;
                    line-height: 1.4;
                    box-shadow: 0 2px 5px rgba(0,0,0,0.03);
                }
                .chatbot-message-bubble.user {
                    background-color: #000;
                    color: #fff;
                    border: none;
                }
                body.dark-mode .chatbot-message-bubble.user {
                    background-color: #fff;
                    color: #000;
                }
                .chatbot-message-bubble.bot {
                    background-color: #fff;
                    color: #111;
                    border: 1px solid #eee;
                }
                body.dark-mode .chatbot-message-bubble.bot {
                    background-color: #222;
                    color: #eee;
                    border-color: #333;
                }
                .chatbot-typing-indicator {
                    background-color: #fff;
                    border: 1px solid #eee;
                    padding: 8px 12px;
                    border-radius: 12px;
                    color: #888;
                }
                body.dark-mode .chatbot-typing-indicator {
                    background-color: #222;
                    border-color: #333;
                    color: #aaa;
                }
                .chatbot-quick-actions {
                    padding: 8px;
                    background-color: #fff;
                    border-top: 1px solid #eee;
                    display: flex;
                    gap: 6px;
                    overflow-x: auto;
                }
                body.dark-mode .chatbot-quick-actions {
                    background-color: #1a1a1a;
                    border-color: #2d2d2d;
                }
                .chatbot-quick-btn {
                    font-size: 11px;
                    background-color: #f0f0f0;
                    color: #333;
                    padding: 6px 12px;
                    border-radius: 20px;
                    border: none;
                    cursor: pointer;
                    white-space: nowrap;
                    transition: background-color 0.2s;
                }
                body.dark-mode .chatbot-quick-btn {
                    background-color: #2a2a2a;
                    color: #ddd;
                }
                .chatbot-quick-btn:hover {
                    background-color: #e0e0e0;
                }
                body.dark-mode .chatbot-quick-btn:hover {
                    background-color: #3a3a3a;
                }
                .chatbot-input-form {
                    padding: 10px;
                    background-color: #fff;
                    border-top: 1px solid #eee;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                body.dark-mode .chatbot-input-form {
                    background-color: #1a1a1a;
                    border-color: #2d2d2d;
                }
                .chatbot-input {
                    flex: 1;
                    padding: 8px 12px;
                    background-color: #f4f4f4;
                    border: 1px solid #ddd;
                    border-radius: 20px;
                    font-size: 12px;
                    outline: none;
                    color: #000;
                }
                body.dark-mode .chatbot-input {
                    background-color: #252525;
                    border-color: #3d3d3d;
                    color: #fff;
                }
                .chatbot-send-btn {
                    background-color: #000;
                    color: #fff;
                    border: none;
                    padding: 8px 14px;
                    border-radius: 20px;
                    cursor: pointer;
                    font-size: 12px;
                    transition: opacity 0.2s;
                }
                body.dark-mode .chatbot-send-btn {
                    background-color: #fff;
                    color: #000;
                }
                .chatbot-send-btn:disabled {
                    opacity: 0.4;
                    cursor: not-allowed;
                }
                .chatbot-toggle-btn {
                    background-color: #000;
                    color: #fff;
                    border-radius: 50%;
                    box-shadow: 0 10px 25px rgba(0,0,0,0.3);
                    border: 1px solid #333;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 56px;
                    height: 56px;
                    transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.2s;
                    float: right;
                }
                body.dark-mode .chatbot-toggle-btn {
                    background-color: #fff;
                    color: #000;
                    border-color: #fff;
                }
                .chatbot-toggle-btn.open {
                    transform: rotate(90deg);
                }
                .chatbot-toggle-btn svg {
                    width: 24px;
                    height: 24px;
                }

                @keyframes avatar-breathe {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.04); }
                }

                @keyframes avatar-head-bob {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-2px); }
                }

                @keyframes avatar-arm-sway-left {
                    0%, 100% { transform: rotate(0deg); }
                    50% { transform: rotate(-8deg); }
                }

                @keyframes avatar-arm-sway-right {
                    0%, 100% { transform: rotate(0deg); }
                    50% { transform: rotate(8deg); }
                }

                .avatar-breathing-layer {
                    animation: avatar-breathe 2s ease-in-out infinite;
                    transform-origin: bottom center;
                }
                .avatar-head {
                    animation: avatar-head-bob 2s ease-in-out infinite;
                    transform-origin: 18px 11px;
                }
                .avatar-arm-left {
                    animation: avatar-arm-sway-left 2s ease-in-out infinite;
                    transform-origin: 8.5px 22.5px;
                }
                .avatar-arm-right {
                    animation: avatar-arm-sway-right 2s ease-in-out infinite;
                    transform-origin: 27.5px 22.5px;
                }

                .product-card.sold-out {
                    opacity: 0.55;
                }
                .sold-out-badge {
                    position: absolute;
                    top: 12px;
                    left: 12px;
                    background-color: #ff3b30;
                    color: #fff;
                    font-size: 10px;
                    font-weight: 800;
                    padding: 5px 10px;
                    letter-spacing: 1.5px;
                    text-transform: uppercase;
                    z-index: 10;
                    border-radius: 2px;
                    box-shadow: 0 4px 10px rgba(0,0,0,0.15);
                }
                .size-select button.size-sold-out {
                    opacity: 0.35;
                    text-decoration: line-through;
                    position: relative;
                    cursor: not-allowed;
                    background-color: rgba(0,0,0,0.05);
                }
                body.dark-mode .size-select button.size-sold-out {
                    background-color: rgba(255,255,255,0.05);
                }

                .marquee-wrapper {
                    width: 100%;
                    overflow: hidden;
                    background-color: #000;
                    color: #fff;
                    padding: 10px 0;
                    user-select: none;
                    display: flex;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                }
                body.dark-mode .marquee-wrapper {
                    background-color: #111;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
                }
                .marquee-track {
                    display: flex;
                    width: max-content;
                    animation: marquee-anim 25s linear infinite;
                }
                .marquee-track span {
                    font-size: 11px;
                    font-weight: 700;
                    letter-spacing: 2.5px;
                    text-transform: uppercase;
                    white-space: nowrap;
                    padding-right: 40px;
                    flex-shrink: 0;
                }
                @keyframes marquee-anim {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }

                .backdrop-blur-sm {
                    backdrop-filter: blur(4px) !important;
                    -webkit-backdrop-filter: blur(4px) !important;
                }

                /* ===== NAVBAR: sabit (sticky) + scroll'da şık dönüşüm ===== */
                html { scroll-padding-top: 72px; }
                #home { scroll-margin-top: -72px; }

                nav, html body nav {
                    display: flex !important;
                    flex-direction: row !important;
                    justify-content: space-between !important;
                    align-items: center !important;
                    width: 100% !important;
                    padding: 15px 20px !important;
                    box-sizing: border-box !important;
                    background-color: #fff !important;
                    border-bottom: 1px solid transparent !important;
                    position: sticky !important;
                    top: 0 !important;
                    z-index: 999999 !important;
                    transition:
                        padding 0.45s cubic-bezier(0.16, 1, 0.3, 1),
                        background-color 0.45s ease,
                        border-color 0.45s ease,
                        box-shadow 0.45s ease !important;
                }
                body.dark-mode nav, html body.dark-mode nav {
                    background-color: #111 !important;
                }
                nav h1 {
                    margin: 0 !important;
                    font-size: 24px !important;
                    transform-origin: left center;
                    will-change: transform;
                    transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), letter-spacing 0.45s ease;
                }

                /* Buzlu cam katmanı: nav'ın kendisine değil ::before'a uygulanır.
                   (nav'a backdrop-filter verirsek mobil menü çekmecesi bozulur.) */
                nav::before {
                    content: "";
                    position: absolute;
                    inset: 0;
                    z-index: -1;
                    pointer-events: none;
                    opacity: 0;
                    background: rgba(255, 255, 255, 0.82);
                    -webkit-backdrop-filter: saturate(160%) blur(12px);
                    backdrop-filter: saturate(160%) blur(12px);
                    transition: opacity 0.45s ease;
                }

                html body nav.nav-scrolled {
                    padding-top: 9px !important;
                    padding-bottom: 9px !important;
                    background-color: transparent !important;
                    border-bottom-color: rgba(0, 0, 0, 0.06) !important;
                    box-shadow: 0 6px 28px rgba(0, 0, 0, 0.07) !important;
                }
                nav.nav-scrolled::before { opacity: 1; }
                nav.nav-scrolled h1 {
                    transform: scale(0.84);
                    letter-spacing: 1.5px;
                }

                html body.dark-mode nav.nav-scrolled {
                    background-color: transparent !important;
                    border-bottom-color: rgba(255, 255, 255, 0.08) !important;
                    box-shadow: 0 6px 28px rgba(0, 0, 0, 0.45) !important;
                }
                body.dark-mode nav::before { background: rgba(17, 17, 17, 0.78); }

                /* Ürün/sepet/yasal vb. pencere açıkken navbar karartmanın ALTINDA kalsın
                   (mobil menü açıkken değil: çekmece nav içinde olduğu için üstte kalmalı) */
                html body nav.nav-under-overlay { z-index: 100 !important; }

                @media (prefers-reduced-motion: reduce) {
                    nav, html body nav, nav h1, nav::before { transition: none !important; }
                }

                .cart-panel { z-index: 1000001 !important; }
                .cart-panel.closing { animation: cart-slide-out 0.3s ease forwards !important; }
                .toast-container { z-index: 9999999 !important; }

                .tracking-search-box {
                    display: flex !important;
                    flex-direction: row !important;
                    align-items: center !important;
                    gap: 10px !important;
                    width: 100% !important;
                    margin-bottom: 15px !important;
                    box-sizing: border-box !important;
                }
                .tracking-search-box input {
                    flex: 1 !important;
                    width: 100% !important;
                    min-width: 120px !important;
                    padding: 12px !important;
                    border: 1px solid #ccc !important;
                    border-radius: 4px !important;
                    color: #000 !important;
                    background-color: #fff !important;
                    user-select: text !important;
                    -webkit-user-select: text !important;
                    pointer-events: auto !important;
                    box-sizing: border-box !important;
                }
                .tracking-search-box button {
                    width: auto !important;
                    padding: 12px 25px !important;
                    background: #000 !important;
                    color: #fff !important;
                    border: none !important;
                    border-radius: 4px !important;
                    cursor: pointer !important;
                    white-space: nowrap !important;
                    flex-shrink: 0 !important;
                    box-sizing: border-box !important;
                }
                body.dark-mode .tracking-search-box button {
                    background: #fff !important;
                    color: #000 !important;
                }

                .animated-truck-road {
                    position: relative;
                    width: 100%;
                    height: 40px;
                    background: rgba(128, 128, 128, 0.08);
                    border-radius: 6px;
                    margin-top: 15px;
                    overflow: hidden;
                }
                .animated-truck-road::before {
                    content: "";
                    position: absolute;
                    bottom: 8px;
                    left: 0;
                    width: 100%;
                    height: 2px;
                    background: repeating-linear-gradient(90deg, #ccc, #ccc 10px, transparent 10px, transparent 20px);
                }
                body.dark-mode .animated-truck-road::before {
                    background: repeating-linear-gradient(90deg, #555, #555 10px, transparent 10px, transparent 20px);
                }
                .animated-truck {
                    position: absolute;
                    bottom: 10px;
                    left: -50px;
                    animation: truck-drive 10s linear infinite;
                    display: flex;
                    align-items: center;
                }
                .animated-truck.waiting {
                    left: 20px !important; 
                    animation: none !important;
                }
                .animated-truck svg {
                    animation: truck-bounce 0.4s ease-in-out infinite alternate;
                }
                .animated-truck.waiting svg {
                    animation: truck-idle 0.25s ease-in-out infinite alternate;
                }
                @keyframes truck-drive {
                    0% { left: -50px; }
                    100% { left: 105%; }
                }
                @keyframes truck-bounce {
                    0% { transform: translateY(0) rotate(0deg); }
                    100% { transform: translateY(-2px) rotate(1deg); }
                }
                @keyframes truck-idle {
                    0% { transform: translateY(0); }
                    100% { transform: translateY(-1.5px); }
                }

                nav .nav-controls, html body nav .nav-controls { 
                    display: flex !important; 
                    align-items: center !important; 
                    gap: 15px !important;
                    margin-left: auto !important;
                    position: relative !important;
                    inset: auto !important;
                }
                
                .hamburger, nav .hamburger, html body nav .hamburger {
                    display: none !important;
                    cursor: pointer !important;
                    align-items: center !important;
                    justify-content: center !important;
                    position: relative !important;
                    top: auto !important;
                    left: auto !important;
                    right: auto !important;
                    bottom: auto !important;
                    margin: 0 !important;
                    transform: none !important;
                    z-index: 5 !important;
                }

                .secondary-checkout-btn {
                    margin-top: 10px !important;
                    background-color: transparent !important;
                    color: inherit !important;
                    border: 1px solid rgba(128, 128, 128, 0.4) !important;
                }
                .secondary-checkout-btn:hover {
                    background-color: rgba(128, 128, 128, 0.1) !important;
                }

                .find-my-size-btn, .size-disclaimer, .size-calc-modal-title, .size-calc-result-box {
                    font-family: 'Poppins', sans-serif !important;
                }

                @media (max-width: 768px) {
                    .marquee-track span {
                        font-size: 10px;
                        letter-spacing: 2px;
                        padding-right: 30px;
                    }

                    nav .hamburger, html body nav .hamburger { 
                        display: flex !important; 
                    }
                    nav .theme-toggle-btn, html body nav .theme-toggle-btn { 
                        display: none !important; 
                    }
                    
                    .mobile-theme-toggle { 
                        display: block !important; 
                        margin-top: 10px; 
                        padding-top: 15px; 
                        border-top: 1px solid rgba(128, 128, 128, 0.2); 
                        color: inherit; 
                        font-weight: bold; 
                    }
                    
                    nav ul.nav-menu, html body nav .nav-menu, html body nav ul {
                        display: flex !important;
                        flex-direction: column !important;
                        justify-content: flex-start !important;
                        position: fixed !important;
                        top: 0 !important;
                        right: 0 !important;
                        width: 280px !important;
                        height: 100vh !important;
                        background-color: #fff !important;
                        margin: 0 !important;
                        padding: 80px 0 0 0 !important;
                        box-shadow: -5px 0 15px rgba(0, 0, 0, 0.1) !important;
                        z-index: 1000000 !important;
                        box-sizing: border-box !important;
                        
                        transform: translateX(100%) !important;
                        opacity: 0 !important;
                        visibility: hidden !important;
                        transition: transform 0.35s cubic-bezier(0.32, 0.94, 0.6, 1), opacity 0.3s ease, visibility 0.35s !important;
                    }
                    
                    body.dark-mode nav ul.nav-menu, body.dark-mode html body nav .nav-menu { 
                        background-color: #1a1a1a !important; 
                        color: #fff !important; 
                    }
                    
                    nav ul.nav-menu.open, html body nav .nav-menu.open { 
                        transform: translateX(0) !important; 
                        opacity: 1 !important;
                        visibility: visible !important;
                    }
                    nav ul.nav-menu.closing, html body nav .nav-menu.closing { 
                        transform: translateX(100%) !important; 
                        opacity: 0 !important;
                        transition: transform 0.35s cubic-bezier(0.4, 0, 1, 1), opacity 0.3s ease !important;
                    }

                    nav ul.nav-menu li, html body nav .nav-menu li {
                        width: 100% !important;
                        padding: 18px 25px !important;
                        text-align: left !important;
                        box-sizing: border-box !important;
                        border-bottom: 1px solid rgba(128, 128, 128, 0.1) !important;
                        list-style: none !important;
                        cursor: pointer !important;
                    }
                    nav ul.nav-menu li:hover, html body nav .nav-menu li:hover {
                        background-color: rgba(128, 128, 128, 0.05) !important;
                    }
                    
                    .menu-backdrop { 
                        position: fixed !important;
                        top: 0 !important;
                        left: 0 !important;
                        width: 100vw !important;
                        height: 100vh !important;
                        background-color: rgba(0, 0, 0, 0.25) !important;
                        backdrop-filter: blur(8px) !important;
                        -webkit-backdrop-filter: blur(8px) !important;
                        z-index: 99998 !important;
                    }
                }

                @media (min-width: 769px) { 
                    .mobile-theme-toggle, 
                    nav ul.nav-menu li.mobile-theme-toggle, 
                    html body nav .nav-menu li.mobile-theme-toggle { 
                        display: none !important; 
                    }
                    
                    nav ul.nav-menu, html body nav .nav-menu {
                        display: flex !important;
                        flex-direction: row !important;
                        gap: 35px !important;
                        list-style: none !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        position: absolute !important;
                        left: 50% !important;
                        top: 50% !important;
                        transform: translate(-50%, -50%) !important;
                        opacity: 1 !important;
                        visibility: visible !important;
                        width: auto !important;
                        height: auto !important;
                        background: transparent !important;
                        box-shadow: none !important;
                    }
                    nav ul.nav-menu li, html body nav .nav-menu li {
                        cursor: pointer !important;
                        width: auto !important;
                        padding: 0 !important;
                        border: none !important;
                        letter-spacing: 0.5px !important;
                        display: inline-block !important;
                        transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1) !important;
                    }
                    nav ul.nav-menu li:hover, html body nav .nav-menu li:hover {
                        opacity: 0.55 !important; 
                        transform: translateY(-1px) !important; 
                    }
                    nav ul.nav-menu li { position: relative !important; }
                    nav ul.nav-menu li::after {
                        content: "";
                        position: absolute;
                        left: 0;
                        bottom: -5px;
                        width: 100%;
                        height: 1px;
                        background: currentColor;
                        transform: scaleX(0);
                        transform-origin: left center;
                        transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
                    }
                    nav ul.nav-menu li:hover::after { transform: scaleX(1); }
                }
            `}</style>

            <nav className={`${isNavScrolled ? "nav-scrolled" : ""} ${(selectedProduct || showOrderOptionsModal || showConfirmationModal || showTrackingModal || isCartOpen || showSizeCalcModal || isSizeCalcClosing || showIyzicoModal || isIyzicoClosing || activeLegalModal) ? "nav-under-overlay" : ""}`.trim()}>
                <h1>ALICCI</h1>
                <ul
                    className={`nav-menu ${isMobileMenuOpen ? "open" : ""} ${isMobileMenuClosing ? "closing" : ""}`}
                    onKeyDown={(e) => {
                        if ((e.key === "Enter" || e.key === " ") && e.target.tagName === "LI") {
                            e.preventDefault();
                            e.target.click();
                        }
                    }}
                >
                    <li className="menu-head">
                        <span className="menu-head-brand">ALICCI</span>
                        <button type="button" className="menu-close" aria-label="Menüyü kapat" onClick={(e) => { e.stopPropagation(); closeMobileMenu(); }}>
                            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" /></svg>
                        </button>
                    </li>
                    <li tabIndex={0} role="link" onClick={() => handleNavLinkClick("home")}>Ana Sayfa</li>
                    <li tabIndex={0} role="link" onClick={() => handleNavLinkClick("products")}>Ürünler</li>
                    <li tabIndex={0} role="link" onClick={() => favoriteProducts.length > 0
                        ? handleNavLinkClick("favorites")
                        : handleNavLinkClick(null, () => showToast("Favori listeniz boş. Ürünlerdeki kalp simgesine dokunarak ekleyebilirsiniz."))
                    }>
                        Favoriler{favoriteProducts.length > 0 && <span className="nav-fav-count">{favoriteProducts.length}</span>}
                    </li>
                    <li tabIndex={0} role="link" onClick={() => handleNavLinkClick("about")}>Hakkımızda</li>
                    <li tabIndex={0} role="link" onClick={() => handleNavLinkClick("contact")}>İletişim</li>
                    <li tabIndex={0} role="link" onClick={() => handleNavLinkClick(null, openTrackingModal)}>Kargo Takip</li>
                    <li className="mobile-cart-button" tabIndex={0} role="button" onClick={() => {
                        setIsChatbotOpen(false);
                        if (isCartOpen) closeCart();
                        else setIsCartOpen(true);
                        closeMobileMenu();
                    }}>
                        <svg className="menu-cart-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 8h12l-1 12H7L6 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
                        <span className="menu-cart-label" aria-hidden="true">Sepetim</span>
                        {cartItems.length > 0 && <span className="menu-cart-count" aria-hidden="true">{cartItems.length}</span>}
                        Sepetim {cartItems.length > 0 && `(${cartItems.length})`}
                    </li>
                    <li className="mobile-theme-toggle" tabIndex={0} role="button" onClick={toggleDarkMode}>
                        {isDarkMode ? "☀️ Açık Temaya Geç" : "🌙 Karanlık Temaya Geç"}
                    </li>
                </ul>

                <div className="nav-controls">
                    <button type="button" className="theme-toggle-btn" onClick={toggleDarkMode} aria-label={isDarkMode ? "Açık temaya geç" : "Karanlık temaya geç"}>
                        {isDarkMode ? "☀️" : "🌙"}
                    </button>
                    <div className="hamburger" onClick={toggleMobileMenu} role="button" tabIndex={0} aria-label="Menüyü aç veya kapat" aria-expanded={isMobileMenuOpen} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleMobileMenu(); } }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="3" y1="12" x2="21" y2="12"></line>
                            <line x1="3" y1="6" x2="21" y2="6"></line>
                            <line x1="3" y1="18" x2="21" y2="18"></line>
                        </svg>
                        {cartItems.length > 0 && (
                            <span className="cart-count mobile-hamburger-cart-count">
                                {cartItems.length}
                            </span>
                        )}
                    </div>
                </div>
            </nav>

            <div className="marquee-wrapper" aria-hidden="true">
                <div className="marquee-track">
                    <span>LIMITED DROP • TIMELESS PIECES • %100 PREMIUM COTTON • FREE SHIPPING • DISCOVER THE ART OF STREETWEAR • ALICCI • LIMITED DROP • TIMELESS PIECES • %100 PREMIUM COTTON • FREE SHIPPING • DISCOVER THE ART OF STREETWEAR • ALICCI •</span>
                    <span>LIMITED DROP • TIMELESS PIECES • %100 PREMIUM COTTON • FREE SHIPPING • DISCOVER THE ART OF STREETWEAR • ALICCI • LIMITED DROP • TIMELESS PIECES • %100 PREMIUM COTTON • FREE SHIPPING • DISCOVER THE ART OF STREETWEAR • ALICCI •</span>
                </div>
            </div>

            {(isMobileMenuOpen || isMobileMenuClosing) && (
                <div 
                    className="modal-backdrop menu-backdrop" 
                    onClick={closeMobileMenu} 
                    style={{ 
                        animation: isMobileMenuClosing ? "fade-out 0.3s ease forwards" : "fade-in 0.3s ease forwards"
                    }} 
                />
            )}

            {(isCartOpen || isCartClosing) && (
                <div 
                    className="modal-backdrop cart-backdrop" 
                    onClick={closeCart} 
                    style={{ 
                        animation: isCartClosing ? "fade-out 0.3s ease forwards" : "fade-in 0.3s ease forwards",
                        zIndex: 100000 
                    }} 
                />
            )}

            <div className={`cart-panel ${isCartOpen ? "open" : ""} ${isCartClosing ? "closing" : ""}`} role="dialog" aria-modal={isCartOpen ? "true" : undefined} aria-label="Sepet">
                <div className="cp-eyebrow">Sepet{cartItems.length > 0 ? ` · ${cartItems.length} ürün` : ""}</div>
                <h3>Sepetiniz</h3>
                <ul className={cartItems.length === 0 ? "cp-list cp-list--empty" : "cp-list"}>
                    {cartItems.length === 0 ? (
                        <p>Sepetinizde ürün bulunmamaktadır.</p>
                    ) : (
                        cartItems.map((item, index) => (
                            <li key={`${item.id}-${item.size}-${index}`} className={removingId === `${item.id}-${item.size}` ? 'removing' : ''}>
                                <img
                                    className="cp-thumb"
                                    src={(Array.isArray(item.image) && item.image[0]) || "/logo.png"}
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                    draggable="false"
                                />
                                <div className="item-details">
                                    <span>{item.name}<span className="cp-size-paren"> ({item.size})</span></span>
                                    <span className="cp-meta">Beden {item.size} · {item.price} TL</span>
                                    <span className="item-quantity">
                                        Adet: {item.quantity} x {item.price} TL
                                    </span>
                                </div>
                                <div className="cp-controls">
                                    <div className="cp-stepper" role="group" aria-label={`${item.name} adedi`}>
                                        <button
                                            type="button"
                                            className="cp-step"
                                            aria-label="Adedi azalt"
                                            disabled={item.quantity <= 1}
                                            onClick={() => changeCartQuantity(item, -1)}
                                        >
                                            &minus;
                                        </button>
                                        <span className="cp-qty" aria-live="polite">{item.quantity}</span>
                                        <button
                                            type="button"
                                            className="cp-step"
                                            aria-label="Adedi artır"
                                            disabled={item.quantity >= 99}
                                            onClick={() => changeCartQuantity(item, 1)}
                                        >
                                            +
                                        </button>
                                    </div>
                                    <span className="cp-line-price">{formatTL(item.price * item.quantity)} TL</span>
                                </div>
                                <button
                                    className="remove-item-button"
                                    aria-label={`${item.name} ürününü sepetten kaldır`}
                                    onClick={() => removeFromCart(item)}
                                >
                                    &times;
                                </button>
                            </li>
                        ))
                    )}
                </ul>

                {cartItems.length === 0 && (
                    <div className="cp-empty">
                        <div className="cp-empty-title">Henüz<br />boş.</div>
                        <div className="cp-empty-text">Beğendiğiniz parçalar burada görünecek.</div>
                        <button
                            type="button"
                            className="cp-empty-cta"
                            onClick={() => {
                                closeCart();
                                setTimeout(() => handleNavLinkClick("products"), 340);
                            }}
                        >
                            Koleksiyonu Keşfet
                            {ShopIcons.arrow}
                        </button>
                    </div>
                )}

                {cartItems.length > 0 && (
                    <div className="coupon-container">
                        <input 
                            type="text" 
                            placeholder="Kupon Kodu" 
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value)}
                        />
                        <button className="coupon-btn" onClick={handleApplyCoupon}>Uygula</button>
                    </div>
                )}

                {cartItems.length > 0 && (() => {
                    const subtotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
                    const payable = Number(getTotalPrice());
                    const discountAmount = Math.round((subtotal - payable) * 100) / 100;
                    return (
                        <div className="cp-summary" aria-live="polite">
                            <div className="cp-row">
                                <span>Ara Toplam</span>
                                <span>{formatTL(subtotal)} TL</span>
                            </div>
                            {discount > 0 && (
                                <div className="cp-row cp-row--discount">
                                    <span>İndirim (%{Math.round(discount * 10000) / 100})</span>
                                    <span>&minus;{formatTL(discountAmount)} TL</span>
                                </div>
                            )}
                            <div className="cp-row">
                                <span>Kargo</span>
                                <span>Ücretsiz</span>
                            </div>
                            <div className="cp-row cp-row--total">
                                <span>Ödenecek Tutar</span>
                                <span>{formatTL(payable)} TL</span>
                            </div>
                        </div>
                    );
                })()}
                {cartItems.length > 0 && (
                    <>
                    <div className="total">
                        Toplam: {getTotalPrice()} TL 
                        {discount > 0 && <span className="discount-label"> (%{(discount * 100)} İndirim Uygulandı)</span>}
                    </div>
                    <p className="cart-shipping-note">Kargo ücretsizdir.</p>
                    </>
                )}
                {cartItems.length > 0 && (
                    <>
                        <button onClick={handleShopierCheckout} disabled={isShopierLoading}>
                            {isShopierLoading ? "Yönlendiriliyor..." : "Kartla Öde (Shopier)"}
                        </button>
                        <p className="checkout-note">Kartla ödeme, Shopier'ın güvenli ödeme sayfasında tamamlanır.</p>
                        <button className="secondary-checkout-btn" onClick={() => {
                            closeCart();
                            setShowOrderOptionsModal(true);
                            if (typeof window !== "undefined" && window.gtag) {
                                window.gtag("event", "begin_checkout", { currency: "TRY" });
                            }
                            if (typeof window !== "undefined" && window.fbq) {
                                window.fbq("track", "InitiateCheckout");
                            }
                        }}>WhatsApp / DM ile Sipariş Ver</button>
                    </>
                )}
                <button className="close-modal close-modal-small" onClick={closeCart}>
                    &times;
                </button>
            </div>

            <main>
                <section
                    id="home"
                    ref={heroRef}
                    className="hero-scroll-section"
                    aria-label="ALICCI giriş bölümü"
                >
                    {(() => {
                        const heroImages = [];
                        products.forEach((product) => {
                            (product.image || []).forEach((image) => {
                                if (image && !heroImages.includes(image)) heroImages.push(image);
                            });
                        });

                        // Manifesto vitrininde kullanılan fotoğrafları hero'da tekrar etme
                        const manifestoProducts = getManifestoProducts(products);
                        const manifestoSrcs = new Set();
                        if (manifestoProducts[0]) manifestoSrcs.add(manifestoProducts[0].image[0]);
                        if (manifestoProducts[1]) manifestoSrcs.add(manifestoProducts[1].image[0]);
                        else if (manifestoProducts[0] && manifestoProducts[0].image[1]) manifestoSrcs.add(manifestoProducts[0].image[1]);

                        const firstImage = heroImages[0] || null;
                        const secondImage = heroImages.find((src) => !manifestoSrcs.has(src)) || heroImages[1] || firstImage;

                        const slides = [
                            {
                                eyebrow: "ALICCI",
                                title: "Sessiz Lüks.",
                                text: "Gösterişten uzak. Detaylarda güçlü. Zamansız.",
                                video: "https://uunncptklxipioiwgbav.supabase.co/storage/v1/object/public/urunler/yaka-etiketi-luks-mark.mp4",
                                image: firstImage,
                                action: "Koleksiyonu Keşfet",
                            },
                            {
                                eyebrow: "TEMEL PARÇALAR",
                                title: "Bugün değil, yıllarca.",
                                text: "Modası geçmeyen, sade parçalar.",
                                image: secondImage,
                                action: "Koleksiyonu Keşfet",
                            },
                        ];

                        return (
                            <div className="hero-scroll-sticky">
                                <div className="hero-scroll-media">
                                    {slides.map((slide, index) => (
                                        <div
                                            key={`${slide.eyebrow}-${index}`}
                                            className={`hero-scroll-slide ${index === heroActiveSlide ? "is-active" : ""} ${!slide.image && !slide.video ? "no-image" : ""}`}
                                            aria-hidden={index !== heroActiveSlide}
                                        >
                                            {slide.video ? (
                                                <video
                                                    className="hero-scroll-image"
                                                    src={slide.video}
                                                    autoPlay
                                                    muted
                                                    loop
                                                    playsInline
                                                    preload="auto"
                                                />
                                            ) : slide.image ? (
                                                <img
                                                    src={slide.image}
                                                    alt={index === 0 ? "ALICCI ürün görseli" : `${slide.eyebrow} görseli`}
                                                    className="hero-scroll-image"
                                                    loading={index === 0 ? "eager" : "lazy"}
                                                />
                                            ) : null}
                                            <div className="hero-scroll-overlay"></div>
                                        </div>
                                    ))}
                                </div>

                                <div className="hero-scroll-content">
                                    {slides.map((slide, index) => (
                                        <div
                                            key={`content-${index}`}
                                            className={`hero-scroll-copy ${index === heroActiveSlide ? "is-active" : ""}`}
                                        >
                                            <span className="hero-scroll-eyebrow">{slide.eyebrow}</span>
                                            <h2>{slide.title}</h2>
                                            <p>{slide.text}</p>
                                            <button onClick={() => handleNavLinkClick("products")}>
                                                {slide.action}
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                <div className="hero-scroll-bottom">
                                    <span>KAYDIRARAK KEŞFEDİN</span>
                                    <span className="hero-scroll-line"></span>
                                </div>

                                <div className="hero-scroll-progress" aria-hidden="true">
                                    {slides.map((_, index) => (
                                        <span key={index} className={index === heroActiveSlide ? "active" : ""}></span>
                                    ))}
                                </div>

                                <div className="hero-scroll-index">
                                    0{heroActiveSlide + 1} <span>/ 0{slides.length}</span>
                                </div>
                            </div>
                        );
                    })()}
                </section>

                {(() => {
                    // Editoryal bölüm: Supabase'de `featured` işaretli ürünler vitrini doldurur
                    // (birden fazlaysa en yeni eklenen büyük görsele gelir). İşaretli ürün yoksa
                    // varsayılan davranış sürer: ilk iki ürün. Tek ürün işaretliyse küçük görsel
                    // varsayılandan, aynı ürünü tekrar etmeden dolar.
                    const pieces = getManifestoProducts(products).map((p) => ({ src: p.image[0], product: p }));
                    if (pieces.length === 0) return null;
                    const big = pieces[0];
                    let small = pieces.length > 1 ? pieces[1] : null;
                    if (!small && Array.isArray(big.product.image) && big.product.image[1]) {
                        small = { src: big.product.image[1], product: big.product };
                    }
                    const caption = (piece, no) => (
                        <figcaption className="ed-caption">
                            <span className="ed-caption-no">N° {no}</span>
                            <span className="ed-caption-name">{piece.product.name}</span>
                        </figcaption>
                    );
                    return (
                        <section id="manifesto" className="ed-manifesto" aria-label="ALICCI">
                            <div className="ed-grid">
                                <div className="ed-copy">
                                    <div className="ed-eyebrow" data-reveal="">N° 01 — Manifesto</div>
                                    <h2 className="ed-title" data-reveal="mask">
                                        <span className="ed-line"><span style={{ "--l": 0 }}>Sadelik</span></span>{" "}
                                        <span className="ed-line"><span style={{ "--l": 1 }}>bir tavırdır.</span></span>
                                    </h2>
                                    <p className="ed-text" data-reveal="" style={{ "--rd": "260ms" }}>
                                        Temiz çizgiler, premium dokular ve modern bir siluet.
                                    </p>
                                    <button
                                        type="button"
                                        className="ed-link"
                                        data-reveal=""
                                        style={{ "--rd": "360ms" }}
                                        onClick={() => handleNavLinkClick("products")}
                                    >
                                        Koleksiyonu Keşfet
                                        {ShopIcons.arrow}
                                    </button>
                                </div>

                                <figure className="ed-figure ed-figure--tall" data-reveal="clip">
                                    <button
                                        type="button"
                                        className="ed-media"
                                        aria-label={`${big.product.name} ürününü incele`}
                                        onClick={() => openProductModal(big.product)}
                                    >
                                        <img src={big.src} alt={big.product.name} loading="lazy" decoding="async" draggable="false" />
                                    </button>
                                    {caption(big, productNo(big.product))}
                                </figure>

                                {small && (
                                    <figure className="ed-figure ed-figure--small" data-reveal="clip" style={{ "--rd": "180ms" }}>
                                        <button
                                            type="button"
                                            className="ed-media"
                                            aria-label={`${small.product.name} ürününü incele`}
                                            onClick={() => openProductModal(small.product)}
                                        >
                                            <img src={small.src} alt={small.product.name} loading="lazy" decoding="async" draggable="false" />
                                        </button>
                                        {caption(small, productNo(small.product))}
                                    </figure>
                                )}
                            </div>
                        </section>
                    );
                })()}

                <section id="products" className="products">
                    <h3 data-reveal="">Ürünlerimiz</h3>
                    <div className="shop-shell">
                        <div className="shop-toolbar">
                            <div className="shop-search">
                                <span className="shop-search-icon">{ShopIcons.search}</span>
                                <input
                                    className="shop-search-input"
                                    type="text"
                                    inputMode="search"
                                    enterKeyHint="search"
                                    autoComplete="off"
                                    autoCorrect="off"
                                    autoCapitalize="off"
                                    spellCheck={false}
                                    placeholder="Ürün ara"
                                    aria-label="Ürün ara"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Escape") setSearchQuery("");
                                        if (e.key === "Enter") e.currentTarget.blur();
                                    }}
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        className="shop-search-clear"
                                        aria-label="Aramayı temizle"
                                        onClick={() => setSearchQuery("")}
                                    >
                                        {ShopIcons.close}
                                    </button>
                                )}
                            </div>

                            <div className="shop-controls">
                                <button
                                    type="button"
                                    ref={filterButtonRef}
                                    className="shop-btn shop-btn--outline"
                                    onClick={openFilters}
                                    aria-haspopup="dialog"
                                >
                                    {ShopIcons.sliders}
                                    <span className="shop-btn-text">Filtrele</span>
                                    {activeFilterCount > 0 && <span className="shop-btn-badge">{activeFilterCount}</span>}
                                </button>

                                <label className="shop-sort">
                                    <span className="shop-sr-only">Sırala</span>
                                    <select value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
                                        {SORT_OPTIONS.map((option) => (
                                            <option key={option.key} value={option.key}>{option.label}</option>
                                        ))}
                                    </select>
                                    {ShopIcons.chevron}
                                </label>
                            </div>
                        </div>

                        {activeChips.length > 0 && (
                            <div className="shop-chips">
                                {activeChips.map((chip) => (
                                    <button
                                        key={chip.key}
                                        type="button"
                                        className="shop-chip"
                                        onClick={chip.remove}
                                        aria-label={`${chip.label} filtresini kaldır`}
                                    >
                                        {chip.label}
                                        {ShopIcons.close}
                                    </button>
                                ))}
                                <button type="button" className="shop-link" onClick={clearFilters}>Filtreleri temizle</button>
                            </div>
                        )}

                        {!isLoading && visibleProducts.length > 0 && (
                            <div className="shop-resultbar" role="status" aria-live="polite">
                                {visibleProducts.length} ürün
                            </div>
                        )}

                        {isLoading ? (
                            <div className="shop-grid">
                                {Array.from({ length: 4 }).map((_, index) => (
                                    <ProductSkeleton key={index} />
                                ))}
                            </div>
                        ) : products.length === 0 ? (
                            <div className="shop-empty" role="status">
                                <div className="shop-empty-icon">{ShopIcons.searchEmpty}</div>
                                <div className="shop-empty-title">Koleksiyon yakında burada</div>
                                <div className="shop-empty-text">Şu an görüntülenecek ürün bulunmuyor. Lütfen daha sonra tekrar deneyin.</div>
                            </div>
                        ) : visibleProducts.length === 0 ? (
                            <div className="shop-empty" role="status">
                                <div className="shop-empty-icon">{ShopIcons.searchEmpty}</div>
                                <div className="shop-empty-title">
                                    {searchQuery.trim()
                                        ? `“${searchQuery.trim()}” için sonuç bulunamadı`
                                        : "Bu filtrelere uygun ürün bulunamadı"}
                                </div>
                                <div className="shop-empty-text">
                                    {activeFilterCount > 0
                                        ? "Aktif filtreleri değiştirerek ya da kaldırarak tekrar deneyebilirsiniz."
                                        : "Yazımı kontrol edebilir veya farklı bir arama deneyebilirsiniz."}
                                </div>
                                {searchSuggestion && (
                                    <button type="button" className="shop-link shop-suggest" onClick={() => setSearchQuery(searchSuggestion)}>
                                        Bunu mu demek istediniz: <strong>{searchSuggestion}</strong>?
                                    </button>
                                )}
                                <button type="button" className="shop-btn shop-btn--solid" onClick={clearSearchAndFilters}>
                                    Tüm Ürünleri Göster
                                </button>
                            </div>
                        ) : (
                            <div className="shop-grid">
                                {visibleProducts.map((product, i) => (
                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                        index={i}
                                        number={productNo(product)}
                                        openProductModal={openProductModal}
                                        closeCart={closeCart}
                                        isFavorite={favoriteIds.includes(String(product.id))}
                                        onToggleFavorite={toggleFavorite}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {favoriteProducts.length > 0 && (
                    <section id="favorites" className="shop-collection" aria-label="Favorilerim">
                        <div className="shop-shell">
                            <div className="shop-section-head">
                                <h3 className="shop-section-title">Favorilerim</h3>
                                <span className="shop-section-count">{favoriteProducts.length} ürün</span>
                            </div>
                            <div className="shop-grid">
                                {favoriteProducts.map((product, i) => (
                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                        index={i}
                                        number={productNo(product)}
                                        openProductModal={openProductModal}
                                        closeCart={closeCart}
                                        isFavorite={true}
                                        onToggleFavorite={toggleFavorite}
                                    />
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                <section id="about" className="about reveal">
                    <h3>Hakkımızda</h3>
                    <p>ALICCI, zamansız şıklığı ve modern tasarımları bir araya getiren bir giyim markasıdır.</p>
                    <p>Sürdürülebilir moda ilkelerini benimseyerek, çevreye duyarlı üretim süreçlerini destekliyor ve uzun ömürlü, kaliteli ürünler sunmaya özen gösteriyoruz.</p>
                </section>

                <section id="contact" className="contact reveal">
                    <h3>İletişim</h3>
                    <form ref={form} onSubmit={handleContactFormSubmit}>
                        <input type="text" name="user_name" placeholder="Adınız Soyadınız" required />
                        <input type="email" name="user_email" placeholder="E-posta Adresiniz" required />
                        <textarea name="message" placeholder="Mesajınız" required></textarea>
                        <button type="submit">Gönder</button>
                    </form>
                    <div className="contact-dm-buttons">
                        <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="themed-social-button whatsapp-contact">WhatsApp ile İletişime Geç</a>
                        <a href={`https://www.instagram.com/${INSTAGRAM_USERNAME}`} target="_blank" rel="noopener noreferrer" className="themed-social-button instagram-contact">Instagram ile İletişime Geç</a>
                    </div>
                </section>

                <section className="testimonials-section" id="testimonials">
                    <h2 className="testimonials-heading">Müşterilerimiz Ne Diyor?</h2>

                    {isLoadingTestimonials && <p style={{ textAlign: 'center', opacity: 0.6 }}>Yükleniyor...</p>}

                    {!isLoadingTestimonials && siteTestimonials.length === 0 && (
                        <p style={{ textAlign: 'center', opacity: 0.6 }}>İlk değerlendirmeyi siz paylaşın.</p>
                    )}

                    <div className="testimonials-grid">
                        {siteTestimonials.map((t) => (
                            <div key={t.id} className="testimonial-card">
                                <span className="testimonial-stars">
                                    {"★".repeat(t.rating)}{"☆".repeat(5 - t.rating)}
                                </span>
                                <p className="testimonial-comment">"{t.comment}"</p>
                                <p className="testimonial-author">— {t.customer_name}</p>
                            </div>
                        ))}
                    </div>

                    <div className="testimonial-form">
                        {testimonialSubmitted ? (
                            <p className="testimonial-thanks">Teşekkürler! Yorumun incelendikten sonra yayınlanacak.</p>
                        ) : !showTestimonialForm ? (
                            <div className="testimonial-cta">
                                <p className="testimonial-cta-text">Sen de deneyimini paylaşmak ister misin?</p>
                                <button
                                    className="testimonial-cta-btn"
                                    onClick={() => setShowTestimonialForm(true)}
                                >
                                    Yorum Yap
                                </button>
                            </div>
                        ) : (
                            <>
                                <p className="testimonial-form-title">Bizimle deneyimini paylaş</p>
                                <div className="review-star-picker">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <span
                                            key={star}
                                            className="review-star-pick"
                                            onMouseEnter={() => setTestimonialHoverRating(star)}
                                            onMouseLeave={() => setTestimonialHoverRating(0)}
                                            onClick={() => setTestimonialRating(star)}
                                        >
                                            {(testimonialHoverRating || testimonialRating) >= star ? "★" : "☆"}
                                        </span>
                                    ))}
                                </div>
                                <input
                                    type="text"
                                    placeholder="Adın"
                                    value={testimonialName}
                                    onChange={(e) => setTestimonialName(e.target.value)}
                                    className="review-input"
                                />
                                {/* Honeypot alanı — botlar için gizli, insanlar görmez/doldurmaz */}
                                <input
                                    type="text"
                                    name="website"
                                    value={testimonialHoneypot}
                                    onChange={(e) => setTestimonialHoneypot(e.target.value)}
                                    style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
                                    tabIndex={-1}
                                    autoComplete="off"
                                />
                                <textarea
                                    placeholder="Deneyimini yaz..."
                                    value={testimonialComment}
                                    onChange={(e) => setTestimonialComment(e.target.value)}
                                    className="review-textarea"
                                    rows={3}
                                />
                                <button
                                    className="review-submit-btn"
                                    onClick={handleSubmitTestimonial}
                                    disabled={isSubmittingTestimonial}
                                >
                                    {isSubmittingTestimonial ? "Gönderiliyor..." : "Yorumu Gönder"}
                                </button>
                                <p className="testimonial-moderation-note">Yorumlar onaylandıktan sonra yayınlanır.</p>
                            </>
                        )}
                    </div>
                </section>
            </main>

            {/* ==========================================
                GÜNCELLENMİŞ AKTİF MÜŞTERİ YASAL FOOTER
               ========================================== */}
            <footer className="site-footer">
                <div className="footer-container">
                    
                    {/* Kolon 1: Marka & Açıklama */}
                    <div className="footer-column">
                        <h4>ALICCI</h4>
                        <p>Zamansız sokak modası ve lüks giyim anlayışını premium %100 pamuklu kumaşlarla birleştiriyoruz.</p>
                        <p style={{ marginTop: '15px', opacity: 0.7 }}>Agahefendi Mah. 2504sk. Sorgun / Yozgat</p>
                    </div>

                    {/* Kolon 2: Müşteri Hizmetleri & Kısayollar */}
                    <div className="footer-column">
                        <h4>Müşteri Hizmetleri</h4>
                        <ul>
                            <li><button onClick={() => handleNavLinkClick("products")}>Ürün Koleksiyonu</button></li>
                            <li><button onClick={openTrackingModal}>Kargo Takibi & Sorgulama</button></li>
                            <li><button onClick={() => openLegalModal('returns')}>İade & Değişim Koşulları</button></li>
                            <li><button onClick={() => openLegalModal('contact')}>İletişim & Açık Adres</button></li>
                        </ul>
                    </div>

                    {/* Kolon 3: Yasal Sözleşmeler & Politikalar */}
                    <div className="footer-column">
                        <h4>Yasal Sayfalar</h4>
                        <ul>
                            <li><button onClick={() => openLegalModal('terms')}>Mesafeli Satış Sözleşmesi</button></li>
                            <li><button onClick={() => openLegalModal('privacy')}>Gizlilik ve Çerez Politikası</button></li>
                            <li><button onClick={() => openLegalModal('returns')}>İptal ve İade Sözleşmesi</button></li>
                        </ul>
                    </div>

                    {/* Kolon 4: İletişim Kanalları */}
                    <div className="footer-column">
                        <h4>Bize Ulaşın</h4>
                        <p><strong>Telefon:</strong> <a href={`tel:${WHATSAPP_NUMBER}`} style={{ color: '#aaa', textDecoration: 'none' }}>{STORE_PHONE}</a></p>
                        <p><strong>E-posta:</strong> <a href={`mailto:${STORE_EMAIL}`} style={{ color: '#aaa', textDecoration: 'none' }}>{STORE_EMAIL}</a></p>
                        <p><strong>Sosyal:</strong> <a href={`https://www.instagram.com/${INSTAGRAM_USERNAME}`} target="_blank" rel="noopener noreferrer" style={{ color: '#fff', textDecoration: 'underline' }}>@{INSTAGRAM_USERNAME}</a></p>
                        <p style={{ fontSize: '11px', marginTop: '10px', color: '#777' }}>Destek Asistanı 7/24 yanıt verir.</p>
                    </div>

                </div>

                <div className="ed-ghost" aria-hidden="true" data-reveal="clip">
                    <div className="ed-ghost-text">ALICCI</div>
                </div>

                <div className="footer-bottom">
                    <p>&copy; 2026 ALICCI. Tüm Hakları Saklıdır.</p>
                    <p style={{ fontSize: '11px', opacity: 0.6 }}>Kartlı ödemeler Shopier'ın güvenli ödeme sayfasında alınır.</p>
                </div>
            </footer>

            {/* ==========================================
                YASAL POLİTİKALAR & İLETİŞİM MODALI
               ========================================== */}
            {(activeLegalModal || isLegalClosing) && (
                <div 
                    className="modal-backdrop" 
                    onClick={closeLegalModal}
                    style={{ 
                        zIndex: 1000008, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        animation: isLegalClosing ? "fade-out 0.3s ease forwards" : "fade-in 0.3s ease forwards"
                    }}
                >
                    <div 
                        className="modal-content-base legal-modal" role="dialog" aria-modal="true" aria-label="Yasal bilgiler" 
                        onClick={(e) => e.stopPropagation()} 
                        style={{ 
                            maxWidth: '650px', 
                            width: '90%',
                            padding: '30px', 
                            borderRadius: '12px',
                            backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
                            color: isDarkMode ? '#ffffff' : '#111111',
                            boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
                            border: isDarkMode ? '1px solid #333' : '1px solid #eee',
                            animation: isLegalClosing ? "slide-down 0.3s ease forwards" : "slide-up 0.3s ease forwards"
                        }}
                    >
                        <button 
                            className="close-modal close-modal-small" 
                            onClick={closeLegalModal}
                            style={{ color: isDarkMode ? '#fff' : '#000' }}
                        >
                            &times;
                        </button>

                        {/* 1. MESAFELİ SATIŞ SÖZLEŞMESİ */}
                        {activeLegalModal === 'terms' && (
                            <div>
                                <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '15px', textTransform: 'uppercase' }}>
                                    Mesafeli Satış Sözleşmesi
                                </h2>
                                <div className="legal-modal-body">
                                    <h3>1. TARAFLAR</h3>
                                    <p>İşbu Sözleşme, <strong>ALICCI Tekstil & Moda</strong> (Satıcı) ile alicci-tr.vercel.app adresi üzerinden sipariş oluşturan Müşteri (Alıcı) arasında kurulmuştur.</p>

                                    <h3>2. SATICI BİLGİLERİ</h3>
                                    <p><strong>Unvan:</strong> ALICCI Tekstil & Moda</p>
                                    <p><strong>Adres:</strong> {STORE_ADDRESS}</p>
                                    <p><strong>E-Posta:</strong> {STORE_EMAIL}</p>
                                    <p><strong>Telefon:</strong> {STORE_PHONE}</p>
                                    {STORE_TAX_OFFICE && <p><strong>Vergi Dairesi:</strong> {STORE_TAX_OFFICE}</p>}
                                    {STORE_TAX_NUMBER && <p><strong>Vergi Numarası:</strong> {STORE_TAX_NUMBER}</p>}

                                    <h3>3. KONU</h3>
                                    <p>İşbu sözleşmenin konusu, ALICI'nın SATICI'ya ait web sitesinden elektronik ortamda siparişini yaptığı ürünün satışı ve teslimi ile ilgili 6502 sayılı Tüketicinin Korunması Hakkında Kanun hükümleri gereğince tarafların hak ve yükümlülüklerinin saptanmasıdır.</p>

                                    <h3>4. TESLİMAT VE SEVKİYAT</h3>
                                    <p>Sipariş edilen ürünler, onay aşamasından sonra en geç 24-48 saat içerisinde anlaşmalı kargo şirketine teslim edilir. Sipariş durumunuzu sitemizdeki Kargo Takip bölümünden sipariş kodunuzla sorgulayabilirsiniz. Siparişin size gönderimi (ilk gönderim) için kargo ücreti alınmaz; bu ücret ALICCI tarafından karşılanır.</p>

                                    <h3>5. CAYMA HAKKI</h3>
                                    <p>ALICI, sözleşme konusu ürünün kendisine veya gösterdiği adresteki kişi/kuruluşa tesliminden itibaren <strong>14 (on dört) gün</strong> içinde hiçbir hukuki ve cezai sorumluluk üstlenmeksizin cayma hakkını kullanabilir. Cayma hakkı kapsamındaki iade kargo masrafı alıcıdan talep edilmez; iade kargosuna ilişkin bilgiler İade &amp; Değişim Koşulları bölümünde yer almaktadır.</p>
                                </div>
                            </div>
                        )}

                        {/* 2. GİZLİLİK VE ÇEREZ POLİTİKASI */}
                        {activeLegalModal === 'privacy' && (
                            <div>
                                <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '15px', textTransform: 'uppercase' }}>
                                    Gizlilik ve Çerez Politikası
                                </h2>
                                <div className="legal-modal-body">
                                    <h3>1. KİŞİSEL VERİLERİN KORUNMASI</h3>
                                    <p>ALICCI olarak kişisel verilerinizin güvenliğine yüksek önem veriyoruz. 6698 sayılı KVKK kapsamında, alışveriş yaparken paylaştığınız ad, soyad, e-posta, teslimat adresi ve telefon numaranız yalnızca siparişinizin tamamlanması amacıyla işlenir.</p>

                                    <h3>2. ÖDEME GÜVENLİĞİ</h3>
                                    <p>Kredi kartı bilgileriniz hiçbir şekilde ALICCI sunucularında saklanmaz. Ödeme işlemleri doğrudan Shopier altyapısı üzerinden bankanızla sizin aranızda gerçekleşir.</p>

                                    <h3>3. ÇEREZ (COOKIE) KULLANIMI</h3>
                                    <p>Web sitemizde alışveriş deneyiminizi iyileştirmek, sepetinizi hatırlamak ve oturum tercihlerinizi kaydetmek amacıyla çerezler kullanılmaktadır. Dilediğiniz zaman tarayıcı ayarlarınızdan çerezleri engelleyebilirsiniz.</p>
                                </div>
                            </div>
                        )}

                        {/* 3. İPTAL VE İADE KOŞULLARI */}
                        {activeLegalModal === 'returns' && (
                            <div>
                                <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '15px', textTransform: 'uppercase' }}>
                                    İptal ve İade Koşulları
                                </h2>
                                <div className="legal-modal-body">
                                    <h3>1. İADE ŞARTLARI</h3>
                                    <p>ALICCI'dan satın aldığınız ürünleri, teslimat tarihinden itibaren <strong>14 gün</strong> içerisinde sebep göstermeksizin iade edebilir veya beden değişimi yapabilirsiniz.</p>

                                    <h3>2. İADE KOŞULLARI</h3>
                                    <p>• İade edilecek ürünlerin kullanılmamış, yıkanmamış, etiketi sökülmemiş ve tekrar satılabilir özelliğini kaybetmemiş olması gerekmektedir.</p>
                                    <p>• Ürün ile birlikte gönderilen orijinal ambalaj ve faturanın da iade paketinde bulunması zorunludur.</p>

                                    <h3>3. İADE SÜRECİ</h3>
                                    <p>İade talebinizi web sitemizdeki İletişim sayfasından veya WhatsApp Destek hattımızdan bize bildirebilirsiniz. Tarafınıza iletilecek iade kargo kodu ile ürünü geri gönderebilirsiniz.</p>

                                    <h3>4. İADE KARGOSU</h3>
                                    <p>Cayma hakkı kapsamındaki iadelerde kargo masrafı sizden alınmaz; bu masraf ALICCI tarafından karşılanır.{RETURN_CARRIER_NAME ? ` İade için belirlenen taşıyıcı: ${RETURN_CARRIER_NAME}.` : ""}</p>
                                    {RETURN_CARRIER_NAME && <p>Belirtilen taşıyıcının bulunduğunuz yerde şubesi bulunmuyorsa, iade edilecek ürünün sizden alınması ilave bir masraf talep edilmeksizin ALICCI tarafından sağlanır.</p>}

                                    <h3>5. ÜCRET İADESİ</h3>
                                    <p>ALICCI, cayma hakkına konu ürünün iade için belirlenen taşıyıcıya teslim edildiği tarihten itibaren on dört gün içinde, tahsil ettiği tüm ödemeleri iade eder. Ödemenin hesabınıza yansıma süresi bankanızın işlem sürelerine göre değişebilir.</p>
                                </div>
                            </div>
                        )}

                        {/* 4. İLETİŞİM VE DETAYLAR */}
                        {activeLegalModal === 'contact' && (
                            <div>
                                <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '15px', textTransform: 'uppercase' }}>
                                    Kurumsal İletişim Bilgileri
                                </h2>
                                <div className="legal-modal-body">
                                    <p>Sorularınız, iş birlikleri veya sipariş desteği için aşağıdaki iletişim kanallarından bize ulaşabilirsiniz:</p>
                                    
                                    <h3>AÇIK ADRES</h3>
                                    <p>{STORE_ADDRESS}</p>

                                    <h3>E-POSTA ADRESİ</h3>
                                    <p>{STORE_EMAIL}</p>

                                    <h3>MÜŞTERİ HİZMETLERİ & WHATSAPP</h3>
                                    <p>{STORE_PHONE}</p>

                                   
                                    <div style={{ marginTop: '20px' }}>
                                        <a 
                                            href={`https://wa.me/${WHATSAPP_NUMBER}`} 
                                            target="_blank" 
                                            rel="noopener noreferrer" 
                                            className="themed-social-button whatsapp-contact"
                                            style={{ textDecoration: 'none', display: 'inline-block', textAlign: 'center' }}
                                        >
                                            WhatsApp Üzerinden Canlı Destek Al
                                        </a>
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            )}

            {(selectedProduct || isProductClosing) && (
                <div className="modal-backdrop" onClick={closeProductModal} style={{ animation: isProductClosing ? "fade-out 0.3s ease forwards" : "fade-in 0.3s ease forwards" }}>
                    <div className="modal-content-base product-modal" role="dialog" aria-modal="true" aria-label="Ürün detayı" onClick={(e) => e.stopPropagation()} style={{ animation: isProductClosing ? "slide-down 0.3s ease forwards" : "slide-up 0.3s ease forwards" }}>
                        <button className="close-modal close-modal-small" onClick={closeProductModal}>&times;</button>
                        {selectedProduct && (
                            <div className="product-modal-content-wrapper">
                                {/* LÜKS CAM EFEKTLİ (GLASSMORPHISM) & ANIMASYONLU GÖRSEL GALERİSİ */}
                                <div className="product-modal-image-wrapper">
                                    <img 
                                        key={currentModalImageIndex}
                                        src={selectedProduct.image ? selectedProduct.image[currentModalImageIndex] : "/logo.png"} 
                                        alt={selectedProduct.name} 
                                        className="product-modal-image zoomable-image animate-fadeIn" 
                                        loading="lazy"
                                    />
                                    
                                    {selectedProduct.image && selectedProduct.image.length > 1 && (
                                        <>
                                            {/* Sol Buton */}
                                            <button 
                                                type="button"
                                                className="modal-nav-glass-btn left" 
                                                onClick={prevModalImage}
                                                aria-label="Önceki Görsel"
                                            >
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
                                                    <polyline points="15 18 9 12 15 6"></polyline>
                                                </svg>
                                            </button>

                                            {/* Sağ Buton */}
                                            <button 
                                                type="button"
                                                className="modal-nav-glass-btn right" 
                                                onClick={nextModalImage}
                                                aria-label="Sonraki Görsel"
                                            >
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
                                                    <polyline points="9 18 15 12 9 6"></polyline>
                                                </svg>
                                            </button>

                                            {/* Alt İndikatör Noktaları */}
                                            <div className="modal-image-dots">
                                                {selectedProduct.image.map((_, idx) => (
                                                    <span
                                                        key={idx}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setCurrentModalImageIndex(idx);
                                                        }}
                                                        className={`modal-dot ${idx === currentModalImageIndex ? "active" : ""}`}
                                                    />
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="product-info-mobile-order" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                                    <h2>{selectedProduct.name}</h2>
                                    <p className="modal-price" style={{ fontSize: '1.3em', fontWeight: '600', margin: '4px 0 12px' }}>
                                        {selectedProduct.price} TL
                                    </p>
                                    <p className="desc">{selectedProduct.description || "Bu ürün ALICCI koleksiyonunun zarif parçalarındandır."}</p>
                                    
                                    <div className="size-select" style={{ marginBottom: '10px' }}>
                                        <p style={{ margin: '0 0 10px 0', fontSize: '13px', fontWeight: '600' }}>Beden Seç:</p>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                            {(selectedProduct.sizes && selectedProduct.sizes.length > 0 ? selectedProduct.sizes : ["S", "M", "L", "XL", "XXL"]).map((size) => {
                                                const isSizeSoldOut = selectedProduct.sold_out_sizes?.includes(size);
                                                return (
                                                    <button 
                                                        key={size} 
                                                        className={`${selectedSize === size ? "selected" : ""} ${isSizeSoldOut ? "size-sold-out" : ""}`} 
                                                        onClick={() => !isSizeSoldOut && setSelectedSize(size)}
                                                        disabled={isSizeSoldOut || selectedProduct.stock === 0}
                                                    >
                                                        {size} {isSizeSoldOut && "(Tükendi)"}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div style={{ marginBottom: '20px', textAlign: 'left' }}>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setIsChatbotOpen(false);
                                                setShowSizeCalcModal(true);
                                                setCalcResult(null);
                                            }}
                                            className="find-my-size-btn"
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: isDarkMode ? '#bbb' : '#333',
                                                cursor: 'pointer',
                                                fontSize: '12.5px',
                                                fontWeight: '600',
                                                textDecoration: 'underline',
                                                padding: 0,
                                                letterSpacing: '0.5px',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}
                                        >
                                            📐 Bedenimi Bul
                                        </button>
                                    </div>

                                    <button 
                                        className="add-to-cart-button" 
                                        onClick={handleAddToCart} 
                                        disabled={!selectedSize || selectedProduct.stock === 0 || selectedProduct.sold_out_sizes?.includes(selectedSize)}
                                        style={{ marginBottom: '20px' }}
                                    >
                                        {selectedProduct.stock === 0 
                                            ? "TÜKENDİ" 
                                            : selectedSize && selectedProduct.sold_out_sizes?.includes(selectedSize)
                                                ? "Seçilen Beden Tükendi"
                                                : !selectedSize
                                            ? "Önce Beden Seçin"
                                            : "Sepete Ekle"
                                        }
                                    </button>

                                    <p className="pm-assurance">Ücretsiz kargo · 14 gün içinde iade · İade masrafı sizden alınmaz</p>

                                    <div 
                                        className="size-disclaimer" 
                                        style={{ 
                                            marginTop: 'auto', 
                                            padding: '10px 0', 
                                            borderTop: isDarkMode ? '1px solid #2d2d2d' : '1px solid #f0f0f0',
                                            fontSize: '11px', 
                                            lineHeight: '1.4',
                                            opacity: 0.6,
                                            textAlign: 'left'
                                        }}
                                    >
                                        * Kalıplar kumaş esnekliğine ve kesim tarzına bağlı olarak değişiklik gösterebilir. Ölçümler el yapımı olduğu için küçük sapmalar yaşanabilir. Tarzınıza en uygun bedeni seçtiğinizden emin olun.
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {(showSizeCalcModal || isSizeCalcClosing) && (
                <div 
                    className="modal-backdrop" 
                    onClick={closeSizeCalcModal}
                    style={{ 
                        zIndex: 1000005, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        animation: isSizeCalcClosing ? "fade-out 0.3s ease forwards" : "fade-in 0.3s ease forwards"
                    }}
                >
                    <div 
                        className="modal-content-base size-calc-modal" role="dialog" aria-modal="true" aria-label="Beden yardımcısı" 
                        onClick={(e) => e.stopPropagation()} 
                        onMouseMove={handleModalMouseMove}
                        onMouseLeave={handleModalMouseLeave}
                        style={{ 
                            maxWidth: '360px', 
                            padding: '25px', 
                            borderRadius: '8px',
                            backgroundColor: isDarkMode ? '#1a1a1a' : '#ffffff',
                            color: isDarkMode ? '#ffffff' : '#000000',
                            boxShadow: isDarkMode ? '0 20px 50px rgba(0,0,0,0.5)' : '0 20px 50px rgba(0,0,0,0.15)',
                            border: isDarkMode ? '1px solid #333' : '1px solid #eee',
                            animation: isSizeCalcClosing ? "slide-down 0.3s cubic-bezier(0.32, 0.94, 0.6, 1) forwards" : "slide-up 0.3s cubic-bezier(0.32, 0.94, 0.6, 1) forwards",
                            transformStyle: "preserve-3d",
                            willChange: "transform",
                            ...modalTiltStyle
                        }}
                    >
                        <button 
                            className="close-modal close-modal-small" 
                            onClick={closeSizeCalcModal}
                            style={{ color: isDarkMode ? '#fff' : '#000' }}
                        >
                            &times;
                        </button>
                        
                        <h3 className="size-calc-modal-title" style={{ margin: '0 0 5px 0', fontSize: '15px', fontWeight: '800', color: isDarkMode ? '#fff' : '#000', textTransform: 'uppercase', letterSpacing: '1px' }}>
                            ALICCI Beden Sihirbazı
                        </h3>
                        <p style={{ fontSize: '11px', opacity: 0.6, margin: '0 0 20px 0' }}>En doğru streetwear kalıbını bulmak için bilgileri girin.</p>
                        
                        <div style={{ marginBottom: '15px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px', fontWeight: '500' }}>
                                <span>Boy</span>
                                <span style={{ color: isDarkMode ? '#fff' : '#000', fontWeight: 'bold' }}>{calcHeight} cm</span>
                            </div>
                            <input 
                                type="range" min="150" max="210" value={calcHeight} 
                                onChange={(e) => setCalcHeight(Number(e.target.value))}
                                style={{ width: '100%', accentColor: isDarkMode ? '#fff' : '#000', cursor: 'pointer' }}
                            />
                        </div>

                        <div style={{ marginBottom: '15px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px', fontWeight: '500' }}>
                                <span>Kilo</span>
                                <span style={{ color: isDarkMode ? '#fff' : '#000', fontWeight: 'bold' }}>{calcWeight} kg</span>
                            </div>
                            <input 
                                type="range" min="40" max="120" value={calcWeight} 
                                onChange={(e) => setCalcWeight(Number(e.target.value))}
                                style={{ width: '100%', accentColor: isDarkMode ? '#fff' : '#000', cursor: 'pointer' }}
                            />
                        </div>

                        <div style={{ 
                            display: 'flex', 
                            justifyContent: 'center', 
                            alignItems: 'flex-end', 
                            height: '105px', 
                            marginBottom: '20px',
                            background: isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)',
                            borderBottom: isDarkMode ? '1px dashed #333' : '1px dashed #ddd',
                            paddingBottom: '4px',
                            overflow: 'hidden',
                            borderRadius: '4px'
                        }}>
                            <div style={{
                                transform: `scaleX(${0.65 + ((calcWeight - 40) / 80) * 0.7}) scaleY(${0.72 + ((calcHeight - 150) / 60) * 0.55})`,
                                transformOrigin: 'bottom center',
                                transition: 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)', 
                                color: isDarkMode ? '#ffffff' : '#000000',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center'
                            }}>
                                <div className="avatar-breathing-layer">
                                    <svg width="36" height="75" viewBox="0 0 36 75" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <circle className="avatar-head" cx="18" cy="11" r="6.5" fill="currentColor" />
                                        <rect x="10" y="21" width="16" height="30" rx="5" fill="currentColor" />
                                        <rect x="12" y="53" width="4.5" height="20" rx="1.5" fill="currentColor" />
                                        <rect x="19.5" y="53" width="4.5" height="20" rx="1.5" fill="currentColor" />
                                        <rect className="avatar-arm-left" x="4.5" y="22.5" width="4" height="22" rx="1.5" fill="currentColor" />
                                        <rect className="avatar-arm-right" x="27.5" y="22.5" width="4" height="22" rx="1.5" fill="currentColor" />
                                    </svg>
                                </div>
                            </div>
                        </div>

                        <div style={{ marginBottom: '20px' }}>
                            <span style={{ fontSize: '12px', display: 'block', marginBottom: '8px', fontWeight: '500' }}>Giyim Tarzı</span>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <button 
                                    type="button"
                                    onClick={() => setCalcFit('regular')}
                                    style={{
                                        padding: '10px', fontSize: '11px', fontWeight: '600', border: '1px solid', borderRadius: '4px', cursor: 'pointer', transition: 'all 0.2s',
                                        borderColor: calcFit === 'regular' ? (isDarkMode ? '#fff' : '#000') : (isDarkMode ? '#444' : '#ccc'),
                                        backgroundColor: calcFit === 'regular' ? (isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)') : 'transparent',
                                        color: 'inherit'
                                    }}
                                >
                                    Tam Otursun (Regular)
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => setCalcFit('oversize')}
                                    style={{
                                        padding: '10px', fontSize: '11px', fontWeight: '600', border: '1px solid', borderRadius: '4px', cursor: 'pointer', transition: 'all 0.2s',
                                        borderColor: calcFit === 'oversize' ? (isDarkMode ? '#fff' : '#000') : (isDarkMode ? '#444' : '#ccc'),
                                        backgroundColor: calcFit === 'oversize' ? (isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)') : 'transparent',
                                        color: 'inherit'
                                    }}
                                >
                                     Bol Olsun (Oversize)
                                </button>
                            </div>
                        </div>

                        <button 
                            type="button"
                            onClick={() => {
                                const recommended = getRecommendedSize(calcHeight, calcWeight, calcFit);
                                setCalcResult(recommended);
                            }}
                            style={{ 
                                width: '100%', 
                                padding: '12px', 
                                backgroundColor: isDarkMode ? '#ffffff' : '#000000', 
                                color: isDarkMode ? '#000000' : '#ffffff', 
                                border: 'none', 
                                borderRadius: '4px', 
                                fontWeight: 'bold', 
                                fontSize: '12px', 
                                cursor: 'pointer', 
                                textTransform: 'uppercase', 
                                letterSpacing: '1px' 
                            }}
                        >
                            Önerilen Bedeni Gör
                        </button>

                        {calcResult && (
                            <div 
                                className="size-calc-result-box"
                                style={{ 
                                    marginTop: '20px', 
                                    padding: '15px', 
                                    background: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)', 
                                    border: isDarkMode ? '1px dashed #555' : '1px dashed #bbb', 
                                    borderRadius: '4px', 
                                    textAlign: 'center',
                                    animation: 'fade-in 0.3s ease'
                                }}
                            >
                                <p style={{ fontSize: '11px', margin: 0, opacity: 0.7 }}>Sizin için ideal ALICCI kalıbı:</p>
                                <p style={{ fontSize: '24px', fontWeight: '900', color: isDarkMode ? '#fff' : '#000', margin: '5px 0 12px 0', letterSpacing: '1px' }}>{calcResult}</p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const isSizeSoldOut = selectedProduct?.sold_out_sizes?.includes(calcResult);
                                        if (isSizeSoldOut) {
                                            showToast(`Önerilen beden (${calcResult}) maalesef tükendi.`);
                                        } else {
                                            setSelectedSize(calcResult);
                                            showToast(`Beden olarak ${calcResult} seçildi!`);
                                            closeSizeCalcModal();
                                        }
                                    }}
                                    style={{ 
                                        background: isDarkMode ? '#fff' : '#000', 
                                        color: isDarkMode ? '#000' : '#fff', 
                                        border: 'none', 
                                        padding: '8px 16px', 
                                        borderRadius: '4px', 
                                        fontSize: '11px', 
                                        fontWeight: '700', 
                                        cursor: 'pointer',
                                        textTransform: 'uppercase'
                                    }}
                                >
                                    Bu Bedeni Uygula
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {showOrderOptionsModal && (
                <div className="modal-backdrop" onClick={closeOrderOptionsModal}>
                    <div className="modal-content-base order-options-modal" role="dialog" aria-modal="true" aria-label="Sipariş seçenekleri" onClick={(e) => e.stopPropagation()}>
                        <button className="close-modal close-modal-small" onClick={closeOrderOptionsModal}>&times;</button>
                        <h2>Siparişinizi Tamamlayın</h2>
                        <p>Siparişiniz için ödeme yapmak üzere bizimle iletişime geçebilirsiniz:</p>
                        <div className="contact-dm-buttons">
                            <button className="themed-social-button whatsapp-contact" disabled={isOrderSubmitting} onClick={() => handleCreateOrder("whatsapp")}>
                                WhatsApp ile Sipariş Ver
                            </button>
                            <button className="themed-social-button instagram-contact" disabled={isOrderSubmitting} onClick={() => handleCreateOrder("instagram")}>
                                Instagram DM ile Sipariş Ver
                            </button>
                        </div>
                        {isOrderSubmitting && <p className="oc-pending" aria-live="polite">Siparişiniz oluşturuluyor...</p>}
                    </div>
                </div>
            )}

            {showTrackingModal && (
                <div className="modal-backdrop" style={{ animation: isTrackingClosing ? "fade-out 0.3s ease forwards" : "fade-in 0.3s ease forwards" }} onClick={closeTrackingModal}>
                    <div className="modal-content-base tracking-modal-content" role="dialog" aria-modal="true" aria-label="Kargo takip" style={{ animation: isTrackingClosing ? "slide-down 0.3s ease forwards" : "slide-up 0.3s ease forwards" }} onClick={(e) => e.stopPropagation()}>
                        <button className="close-modal close-modal-small" onClick={closeTrackingModal}>&times;</button>
                        <h2>Kargo Takip Paneli</h2>
                        <p style={{ fontSize: '13px', marginBottom: '15px', opacity: 0.8 }}>Sipariş verirken size verilen ALC ile başlayan sipariş kodunu giriniz.</p>
                        
                        <div className="tracking-search-box">
                            <input 
                                type="text" 
                                placeholder="Örn: ALC-123456" 
                                value={trackingCodeInput}
                                onChange={(e) => setTrackingCodeInput(e.target.value)}
                            />
                            <button onClick={handleTrackOrder} disabled={isTrackingLoading}>
                                {isTrackingLoading ? (
                                    <><span className="spinner"></span> Sorgulanıyor...</>
                                ) : (
                                    "Sorgula"
                                )}
                            </button>
                        </div>

                        {trackingError && <p style={{ color: 'red', fontSize: '13px' }}>{trackingError}</p>}

                        {searchedOrder && (
                            <div className="tracking-result tracking-result-wrapper" style={{ background: 'rgba(128,128,128,0.1)', padding: '15px', borderRadius: '4px', textAlign: 'left', marginTop: '15px' }}>
                                <p><strong>Sipariş Kodu:</strong> {searchedOrder.order_code}</p>
                                <p><strong>Durum:</strong> 
                                    <span style={{ 
                                        color: searchedOrder.status === 'Kargoda' || searchedOrder.status === 'Teslim Edildi' ? '#34c759' : 
                                               searchedOrder.status === 'İptal Edildi' ? '#ff3b30' : '#ff9500', 
                                        fontWeight: 'bold',
                                        marginLeft: '5px'
                                    }}>
                                        {searchedOrder.status}
                                    </span>
                                </p>
                                <p><strong>Kargo Firması:</strong> {searchedOrder.cargo_company || '-'}</p>
                                <p><strong>Kargo Takip No:</strong> {searchedOrder.cargo_tracker_code || '-'}</p>
                                <p><strong>Toplam Tutar:</strong> {searchedOrder.total_price} TL</p>

                                {searchedOrder.status === "Kargoda" ? (
                                    <div className="animated-truck-road">
                                        <div className="animated-truck">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="20" viewBox="0 0 24 24" fill="none" stroke={isDarkMode ? "#fff" : "#000"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <rect x="1" y="3" width="15" height="13"></rect>
                                                <polygon points="16 8 20 8 23 11 23 16 16 16 8"></polygon>
                                                <circle cx="5.5" cy="18.5" r="2.5"></circle>
                                                <circle cx="18.5" cy="18.5" r="2.5"></circle>
                                            </svg>
                                        </div>
                                    </div>
                                ) : searchedOrder.status === "Onay Bekleniyor" ? (
                                    <div className="animated-truck-road">
                                        <div className="animated-truck waiting">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff9500" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <rect x="1" y="3" width="15" height="13"></rect>
                                                <polygon points="16 8 20 8 23 11 23 16 16 16 8"></polygon>
                                                <circle cx="5.5" cy="18.5" r="2.5"></circle>
                                                <circle cx="18.5" cy="18.5" r="2.5"></circle>
                                            </svg>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        )}

                        <div className="contact-dm-buttons tracking-dm-buttons" style={{ marginTop: '20px', borderTop: '1px solid rgba(128,128,128,0.2)', paddingTop: '15px' }}>
                            <p style={{ fontSize: '12px', marginBottom: '10px' }}>Sorun mu yaşıyorsunuz? Doğrudan destek alın:</p>
                            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="themed-social-button whatsapp-contact">WhatsApp Destek</a>
                        </div>
                    </div>
                </div>
            )}

            {showConfirmationModal && (
                <div className="modal-backdrop" onClick={closeConfirmationModal}>
                    <div className="modal-content-base order-confirmation" role="dialog" aria-modal="true" aria-label="Sipariş onayı" onClick={(e) => e.stopPropagation()}>
                        <button className="close-modal close-modal-small" onClick={closeConfirmationModal}>&times;</button>
                        <h2>Siparişiniz oluşturuldu</h2>
                        {lastOrder && (
                            <>
                                <div className="oc-code-box">
                                    <div className="oc-code-label">Sipariş kodunuz</div>
                                    <div className="oc-code">{lastOrder.code}</div>
                                    <button type="button" className="oc-copy" onClick={handleCopyOrderCode}>Kodu Kopyala</button>
                                </div>
                                {lastOrder.platform === "whatsapp" ? (
                                    <>
                                        <p>Siparişinizi tamamlamak için aşağıdaki bağlantıya dokunup mesajı <strong>göndermeyi unutmayın.</strong></p>
                                        <a className="oc-link" href={lastOrder.whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp'ta Mesajı Gönder</a>
                                    </>
                                ) : (
                                    <>
                                        <p>Kodu kopyalayıp Instagram'dan bize <strong>DM ile iletin.</strong></p>
                                        <a className="oc-link" href={`https://www.instagram.com/${INSTAGRAM_USERNAME}`} target="_blank" rel="noopener noreferrer">Instagram Profilini Aç</a>
                                    </>
                                )}
                                <p className="oc-note">Bu kodu saklayın; Kargo Takip bölümünde siparişinizi bu kodla sorgulayabilirsiniz.</p>
                            </>
                        )}
                        <button type="button" onClick={closeConfirmationModal}>Anladım</button>
                    </div>
                </div>
            )}

            {(showIyzicoModal || isIyzicoClosing) && (
                <div 
                    className="fixed inset-0 z-[1000010] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm transition-opacity duration-300"
                    style={{ 
                        animation: isIyzicoClosing ? "fade-out 0.3s ease forwards" : "fade-in 0.3s ease forwards"
                    }}
                    onClick={closeIyzicoModal}
                >
                    <div 
                        className="relative w-full max-w-[550px] max-h-[90vh] overflow-y-auto bg-white dark:bg-[#1a1a1a] rounded-lg p-6 shadow-2xl border border-gray-100 dark:border-[#333] transition-all duration-300"
                        style={{ 
                            animation: isIyzicoClosing ? "slide-down 0.3s cubic-bezier(0.32, 0.94, 0.6, 1) forwards" : "slide-up 0.3s cubic-bezier(0.32, 0.94, 0.6, 1) forwards"
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button 
                            className="absolute top-4 right-4 text-2xl font-bold cursor-pointer hover:opacity-70 dark:text-white text-black bg-transparent border-none outline-none"
                            onClick={closeIyzicoModal}
                        >
                            &times;
                        </button>
                        
                        <h3 className="text-lg font-extrabold uppercase tracking-wider mb-1 dark:text-white text-black font-sans">
                            ALICCI GÜVENLİ ÖDEME
                        </h3>
                        <p className="text-xs opacity-60 mb-6 dark:text-gray-400 text-gray-600 font-sans">
                            256-bit SSL korumalı Iyzico altyapısıyla ödemenizi güvenle tamamlayın.
                        </p>

                        {isIyzicoLoading ? (
                            <div className="flex flex-col items-center justify-center py-16 gap-4">
                                <div className="w-8 h-8 border-4 border-black dark:border-white border-t-transparent rounded-full animate-spin"></div>
                                <p className="text-sm font-semibold opacity-75 font-sans">Ödeme formu hazırlanıyor, lütfen bekleyin...</p>
                            </div>
                        ) : (
                            <div 
                                id="iyzipay-checkout-form" 
                                className="responsive w-full min-h-[300px]"
                                dangerouslySetInnerHTML={{ __html: iyzicoFormHtml }}
                            />
                        )}
                    </div>
                </div>
            )}
            
            {/* ==========================================
                FİLTRE ÇEKMECESİ (masaüstü: sağ panel, mobil: alttan açılan sheet)
               ========================================== */}
            <div className={`shop-drawer-root ${isFilterOpen ? "is-open" : ""}`} aria-hidden={!isFilterOpen}>
                <div className="shop-drawer-backdrop" onClick={closeFilters} />
                <div className="shop-drawer" role="dialog" aria-modal="true" aria-labelledby="shop-filter-title">
                    <div className="shop-drawer-grabber" aria-hidden="true" />
                    <div className="shop-drawer-head">
                        <div id="shop-filter-title" className="shop-drawer-title">Filtreler</div>
                        <button
                            type="button"
                            ref={filterCloseRef}
                            className="shop-icon-btn"
                            onClick={closeFilters}
                            aria-label="Filtreleri kapat"
                        >
                            {ShopIcons.close}
                        </button>
                    </div>

                    <div className="shop-drawer-body">
                        {shopMeta.categories.length > 1 && (
                            <div className="shop-filter-group">
                                <div className="shop-filter-label">Kategori</div>
                                <div className="shop-pill-row">
                                    {shopMeta.categories.map(([label, count]) => (
                                        <button
                                            key={label}
                                            type="button"
                                            className={`shop-pill ${filters.categories.includes(label) ? "is-on" : ""}`}
                                            aria-pressed={filters.categories.includes(label)}
                                            onClick={() => toggleFilterValue("categories", label)}
                                        >
                                            {label}
                                            <span className="shop-pill-count">{count}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {shopMeta.hasPriceRange && (
                            <div className="shop-filter-group">
                                <div className="shop-filter-label">Fiyat Aralığı</div>
                                <div className="shop-range" style={{
                                    "--lo": `${((priceLo - shopMeta.priceMin) / Math.max(1, shopMeta.priceMax - shopMeta.priceMin)) * 100}%`,
                                    "--hi": `${((priceHi - shopMeta.priceMin) / Math.max(1, shopMeta.priceMax - shopMeta.priceMin)) * 100}%`
                                }}>
                                    <div className="shop-range-track" />
                                    <input
                                        type="range"
                                        aria-label="En düşük fiyat"
                                        min={shopMeta.priceMin}
                                        max={shopMeta.priceMax}
                                        step={shopMeta.step}
                                        value={priceLo}
                                        style={{ zIndex: priceLo >= shopMeta.priceMax - (shopMeta.priceMax - shopMeta.priceMin) * 0.1 ? 5 : 3 }}
                                        onChange={(e) => setPriceRange(Math.min(Number(e.target.value), priceHi - shopMeta.step), priceHi)}
                                    />
                                    <input
                                        type="range"
                                        aria-label="En yüksek fiyat"
                                        min={shopMeta.priceMin}
                                        max={shopMeta.priceMax}
                                        step={shopMeta.step}
                                        value={priceHi}
                                        style={{ zIndex: 4 }}
                                        onChange={(e) => setPriceRange(priceLo, Math.max(Number(e.target.value), priceLo + shopMeta.step))}
                                    />
                                </div>
                                <div className="shop-range-values">
                                    <span>{priceLo} TL</span>
                                    <span>{priceHi} TL</span>
                                </div>
                            </div>
                        )}

                        {shopMeta.sizes.length > 0 && (
                            <div className="shop-filter-group">
                                <div className="shop-filter-label">Beden</div>
                                <div className="shop-pill-row">
                                    {shopMeta.sizes.map((size) => {
                                        const selectable = shopMeta.availableSizes.has(size) || filters.sizes.includes(size);
                                        return (
                                            <button
                                                key={size}
                                                type="button"
                                                disabled={!selectable}
                                                className={`shop-pill ${filters.sizes.includes(size) ? "is-on" : ""}`}
                                                aria-pressed={filters.sizes.includes(size)}
                                                onClick={() => toggleFilterValue("sizes", size)}
                                            >
                                                {size}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="shop-filter-group">
                            <div className="shop-filter-label">Stok Durumu</div>
                            <label className="shop-switch">
                                <input
                                    type="checkbox"
                                    checked={filters.inStockOnly}
                                    onChange={(e) => setFilters((prev) => ({ ...prev, inStockOnly: e.target.checked }))}
                                />
                                <span className="shop-switch-ui" aria-hidden="true" />
                                <span className="shop-switch-text">Sadece stokta olanlar</span>
                            </label>
                        </div>
                    </div>

                    <div className="shop-drawer-foot">
                        <button
                            type="button"
                            className="shop-btn shop-btn--ghost"
                            onClick={clearFilters}
                            disabled={activeFilterCount === 0}
                        >
                            Temizle
                        </button>
                        <button type="button" className="shop-btn shop-btn--solid" onClick={closeFilters}>
                            {visibleProducts.length} Ürünü Göster
                        </button>
                    </div>
                </div>
            </div>

            {toast && (
                <div className="toast-container">
                    <div className="toast-message">{toast}</div>
                </div>
            )}

            {/* Akıllı Müşteri Destek Chatbot Bileşeni */}
            <Chatbot isOpen={isChatbotOpen} setIsOpen={toggleChatbot} />

            <Analytics />
        </>
    );
}

export default App;
