// Muaz's Merchfinder — Application Logic
(() => {
  'use strict';

  const FREE_SHIPPING_USD = 75;
  const SHIPPING_FEE_USD = 6.99;
  const MYR_RATE = 4.45; // Demo display conversion rate

  const STORAGE_KEYS = {
    cart: 'mmf_cart_v1',
    orders: 'mmf_orders_v1',
    prefs: 'mmf_prefs_v1'
  };

  const PROMO_CODES = {
    LILAC10: { type: 'percent', value: 0.10, label: '10% off Direct Pay subtotal' },
    COSMOS: { type: 'shipping', value: 0, label: 'Free shipping unlocked' },
    NEON15: { type: 'percent', value: 0.15, label: '15% off (secret code!)' }
  };

  const state = {
    nav: 'discover',
    artistId: 'all',
    category: 'all',
    mode: 'all', // all | sale | direct | external
    search: '',
    sort: 'featured',
    spotlightIdx: 0,
    cart: loadJSON(STORAGE_KEYS.cart, []),
    orders: loadJSON(STORAGE_KEYS.orders, []),
    prefs: loadJSON(STORAGE_KEYS.prefs, { skipRedirectPreview: false, currency: 'USD' }),
    promoCode: null,
    selectedSizeByItem: {},
    checkoutMethod: 'card',
    pendingRedirectItem: null
  };

  const artistsById = Object.fromEntries(window.ARTISTS.map(a => [a.id, a]));
  const itemsById = Object.fromEntries(window.MERCH_ITEMS.map(i => [i.id, i]));
  const featuredItems = window.MERCH_ITEMS.filter(i => i.featured);

  // Helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch { /* ignore storage quota */ }
  }

  function fmtPrice(usd) {
    if (state.prefs.currency === 'MYR') {
      return `RM${(usd * MYR_RATE).toFixed(2)}`;
    }
    return `$${usd.toFixed(2)}`;
  }

  function getDiscountPct(item) {
    if (!item.originalPrice || item.originalPrice <= item.price) return 0;
    return Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100);
  }

  function getCartTotals() {
    let subtotal = 0;
    let retailTotal = 0;
    let count = 0;
    for (const entry of state.cart) {
      const item = itemsById[entry.id];
      if (!item) continue;
      subtotal += item.price * entry.qty;
      retailTotal += (item.originalPrice || item.price) * entry.qty;
      count += entry.qty;
    }
    const itemSavings = Math.max(0, retailTotal - subtotal);

    let promoDiscount = 0;
    let freeShipByPromo = false;
    if (state.promoCode && PROMO_CODES[state.promoCode]) {
      const promo = PROMO_CODES[state.promoCode];
      if (promo.type === 'percent') promoDiscount = subtotal * promo.value;
      if (promo.type === 'shipping') freeShipByPromo = true;
    }

    const afterPromo = Math.max(0, subtotal - promoDiscount);
    const shipping = count === 0
      ? 0
      : (freeShipByPromo || afterPromo >= FREE_SHIPPING_USD ? 0 : SHIPPING_FEE_USD);

    return {
      count,
      subtotal,
      retailTotal,
      itemSavings,
      promoDiscount,
      totalSavings: itemSavings + promoDiscount,
      shipping,
      total: afterPromo + shipping
    };
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, s => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[s]));
  }

  function showToast(msg, variant = 'default') {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = `toast ${variant === 'lime' ? 'lime' : ''}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  // Filter logic
  function getFilteredItems() {
    const q = state.search.trim().toLowerCase();
    let list = window.MERCH_ITEMS.filter(item => {
      if (state.artistId !== 'all' && item.artistId !== state.artistId) return false;
      if (state.category !== 'all' && item.category !== state.category) return false;
      if (state.mode === 'sale' && !item.originalPrice) return false;
      if (state.mode === 'direct' && !item.directPay) return false;
      if (state.mode === 'external' && item.directPay) return false;
      if (q) {
        const artist = artistsById[item.artistId];
        const hay = `${item.title} ${artist.name} ${artist.genre} ${item.category} ${item.store} ${item.edition || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (state.sort) {
      case 'discount':
        list.sort((a, b) => getDiscountPct(b) - getDiscountPct(a) || a.price - b.price);
        break;
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'artist':
        list.sort((a, b) => artistsById[a.artistId].name.localeCompare(artistsById[b.artistId].name));
        break;
      default:
        list.sort((a, b) => (Number(b.featured) - Number(a.featured)) || (getDiscountPct(b) - getDiscountPct(a)));
    }
    return list;
  }

  // Stats & Announcement Counters
  function renderStats() {
    const saleItems = window.MERCH_ITEMS.filter(i => i.originalPrice);
    const directItems = window.MERCH_ITEMS.filter(i => i.directPay);
    const maxDisc = Math.max(...saleItems.map(getDiscountPct));

    document.getElementById('announceDealsCount').textContent = saleItems.length;
    document.getElementById('navDealsBadge').textContent = saleItems.length;
    document.getElementById('navDirectBadge').textContent = directItems.length;
    document.getElementById('statTotalItems').textContent = window.MERCH_ITEMS.length;
    document.getElementById('statSaleItems').textContent = saleItems.length;
    document.getElementById('statDirectItems').textContent = directItems.length;
    document.getElementById('maxDiscountPill').textContent = `Up to ${maxDisc}% off`;
    document.getElementById('currencyToggle').textContent = state.prefs.currency === 'MYR' ? 'MYR (RM)' : 'USD ($)';
    document.getElementById('skipRedirectPref').checked = !!state.prefs.skipRedirectPreview;

    const ordersBadge = document.getElementById('ordersCountBadge');
    ordersBadge.textContent = state.orders.length;
    ordersBadge.classList.toggle('hidden', state.orders.length === 0);
  }

  // Spotlight Carousel
  function renderSpotlight() {
    const item = featuredItems[state.spotlightIdx % featuredItems.length];
    const artist = artistsById[item.artistId];
    const disc = getDiscountPct(item);

    const card = document.getElementById('spotlightCard');
    card.innerHTML = `
      <div class="spotlight-top-meta">
        <span class="spot-kicker">SPOTLIGHT DROP · ${state.spotlightIdx + 1}/${featuredItems.length}</span>
        <div style="display:flex;gap:0.35rem;">
          ${disc ? `<span class="badge badge-discount">−${disc}% OFF</span>` : ''}
          ${item.directPay
            ? `<span class="badge badge-direct">⚡ Direct Pay</span>`
            : `<span class="badge badge-external">External ↗</span>`}
        </div>
      </div>
      <div class="spotlight-art" data-open-product="${item.id}">
        ${window.renderMerchArt(item, 'spot')}
      </div>
      <div class="spotlight-info-row">
        <div>
          <div class="spotlight-artist">${escapeHtml(artist.name)}</div>
          <h3 class="spotlight-title">${escapeHtml(item.title)}</h3>
          <div class="spotlight-store">via ${escapeHtml(item.store)}</div>
        </div>
        <div class="spotlight-pricing">
          <div class="spotlight-price-now">${fmtPrice(item.price)}</div>
          ${item.originalPrice ? `<div class="spotlight-price-was">${fmtPrice(item.originalPrice)}</div>` : ''}
        </div>
      </div>
      <div class="spotlight-actions">
        ${item.directPay
          ? `<button type="button" class="btn btn-lime btn-sm" data-add-cart="${item.id}">⚡ Add to Bag</button>
             <button type="button" class="btn btn-secondary btn-sm" data-redirect="${item.id}">Visit Store ↗</button>`
          : `<button type="button" class="btn btn-primary btn-sm" data-redirect="${item.id}">Go to ${escapeHtml(item.store)} ↗</button>
             <button type="button" class="btn btn-secondary btn-sm" data-open-product="${item.id}">Details</button>`}
      </div>
    `;

    const dots = document.getElementById('spotDots');
    dots.innerHTML = featuredItems.map((fi, idx) =>
      `<button type="button" class="spot-dot ${idx === state.spotlightIdx ? 'active' : ''}" data-spot-idx="${idx}" aria-label="Spotlight item ${idx + 1}: ${escapeHtml(fi.title)}"></button>`
    ).join('');
  }

  // Artists Rail & Active Artist Banner
  function renderArtists() {
    const rail = document.getElementById('artistRail');
    const allCount = window.MERCH_ITEMS.length;

    const allPill = `
      <button type="button" class="artist-pill ${state.artistId === 'all' ? 'active' : ''}" data-artist="all">
        <span class="artist-avatar" style="background:linear-gradient(135deg,#58111A,#C8A2C8);color:#110507;">ALL</span>
        <span class="artist-pill-name">All Artists</span>
        <span class="artist-pill-count">${allCount}</span>
      </button>
    `;

    const pills = window.ARTISTS.map(a => {
      const count = window.MERCH_ITEMS.filter(i => i.artistId === a.id).length;
      return `
        <button type="button" class="artist-pill ${state.artistId === a.id ? 'active' : ''}" data-artist="${a.id}">
          <span class="artist-avatar" style="background:linear-gradient(135deg,${a.palette.bg},${a.palette.accent});">${a.monogram}</span>
          <span class="artist-pill-name">${escapeHtml(a.name)}</span>
          <span class="artist-pill-count">${count}</span>
        </button>
      `;
    }).join('');

    rail.innerHTML = allPill + pills;

    // Footer artist links
    const footerList = document.getElementById('footerArtistLinks');
    footerList.innerHTML = window.ARTISTS.map(a =>
      `<li><button type="button" class="footer-link-btn" data-footer-artist="${a.id}">${escapeHtml(a.name)}</button></li>`
    ).join('');

    // Banner for selected single artist
    const banner = document.getElementById('artistBanner');
    if (state.artistId === 'all') {
      banner.classList.add('hidden');
      banner.innerHTML = '';
    } else {
      const a = artistsById[state.artistId];
      const count = window.MERCH_ITEMS.filter(i => i.artistId === a.id).length;
      const saleCount = window.MERCH_ITEMS.filter(i => i.artistId === a.id && i.originalPrice).length;
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <div class="artist-banner-left">
          <div class="artist-banner-avatar" style="background:linear-gradient(135deg,${a.palette.bg},${a.palette.accent});">${a.monogram}</div>
          <div>
            <h3>${escapeHtml(a.name)} <span class="badge badge-lilac" style="vertical-align:middle;margin-left:0.35rem;">${escapeHtml(a.genre)}</span></h3>
            <p>${escapeHtml(a.tagline)} · <strong>${count}</strong> drops (${saleCount} on sale)</p>
          </div>
        </div>
        <div class="artist-banner-actions">
          <button type="button" class="btn btn-primary btn-sm" data-redirect-url="${escapeHtml(a.officialUrl)}" data-redirect-store="${escapeHtml(a.officialStore)}" data-redirect-label="${escapeHtml(a.name)} Official Merch">
            Visit ${escapeHtml(a.officialStore)} ↗
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-artist="all">Clear</button>
        </div>
      `;
    }
  }

  // Deals Scroller
  function renderDealsBand() {
    const scroller = document.getElementById('dealsScroller');
    const deals = window.MERCH_ITEMS
      .filter(i => i.originalPrice)
      .sort((a, b) => getDiscountPct(b) - getDiscountPct(a));

    scroller.innerHTML = deals.map(item => {
      const artist = artistsById[item.artistId];
      const disc = getDiscountPct(item);
      return `
        <article class="deal-mini-card">
          <div class="deal-mini-art" data-open-product="${item.id}">
            ${window.renderMerchArt(item, 'deal')}
            <span class="badge badge-discount">−${disc}% OFF</span>
            ${item.dealTag ? `<span class="deal-end-tag">${escapeHtml(item.dealTag)}</span>` : ''}
          </div>
          <div class="deal-mini-meta">
            <span class="deal-mini-artist">${escapeHtml(artist.name)} · ${escapeHtml(item.store)}</span>
            <div class="deal-mini-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
          </div>
          <div class="deal-mini-bottom">
            <div class="price-stack">
              <span class="price-current">${fmtPrice(item.price)}</span>
              <span class="price-old">${fmtPrice(item.originalPrice)}</span>
            </div>
            ${item.directPay
              ? `<button type="button" class="btn btn-lime btn-sm" data-add-cart="${item.id}">⚡ Bag</button>`
              : `<button type="button" class="btn btn-ghost btn-sm" data-redirect="${item.id}">Store ↗</button>`}
          </div>
        </article>
      `;
    }).join('');
  }

  // Category Chips & Filter UI
  function renderFilterToolbar() {
    const chipWrap = document.getElementById('categoryChips');
    chipWrap.innerHTML = window.CATEGORIES.map(c =>
      `<button type="button" class="cat-chip ${state.category === c.id ? 'active' : ''}" data-category="${c.id}">
        <span aria-hidden="true">${c.icon}</span> ${escapeHtml(c.label)}
      </button>`
    ).join('');

    document.querySelectorAll('#modeFilter .seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === state.mode);
    });

    document.querySelectorAll('.main-nav .nav-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nav === state.nav);
    });

    document.getElementById('sortSelect').value = state.sort;
  }

  // Active Filter Summary Chips
  function renderActiveChips() {
    const wrap = document.getElementById('activeFilters');
    const chips = [];
    if (state.artistId !== 'all') {
      chips.push({ label: `Artist: ${artistsById[state.artistId].name}`, clear: 'artist' });
    }
    if (state.category !== 'all') {
      const cat = window.CATEGORIES.find(c => c.id === state.category);
      chips.push({ label: `Category: ${cat.label}`, clear: 'category' });
    }
    if (state.mode !== 'all') {
      const modeLabel = { sale: 'On Sale Only', direct: 'Direct Pay Only', external: 'External Store Only' }[state.mode];
      chips.push({ label: modeLabel, clear: 'mode' });
    }
    if (state.search.trim()) {
      chips.push({ label: `Search: "${state.search.trim()}"`, clear: 'search' });
    }

    wrap.classList.toggle('hidden', chips.length === 0);
    document.getElementById('clearAllFiltersBtn').classList.toggle('hidden', chips.length === 0);

    wrap.innerHTML = chips.map(ch =>
      `<span class="active-chip">${escapeHtml(ch.label)} <button type="button" data-clear-filter="${ch.clear}" aria-label="Remove filter">✕</button></span>`
    ).join('');
  }

  // Catalog Grid
  function renderGrid() {
    const items = getFilteredItems();
    const grid = document.getElementById('merchGrid');
    const empty = document.getElementById('emptyState');

    const heading = document.getElementById('catalogHeading');
    const subtitle = document.getElementById('catalogSubtitle');
    if (state.mode === 'sale') {
      heading.textContent = 'Discounted Merch Drops';
      subtitle.textContent = 'Every marked-down vinyl, hoodie, bag, and collectible currently live.';
    } else if (state.mode === 'direct') {
      heading.textContent = 'Merchfinder Direct Pay';
      subtitle.textContent = 'Items you can add to bag and pay for right inside Muaz’s Merchfinder.';
    } else if (state.artistId !== 'all') {
      heading.textContent = `${artistsById[state.artistId].name} Merch`;
      subtitle.textContent = artistsById[state.artistId].tagline;
    } else {
      heading.textContent = 'All Merch Drops';
      subtitle.textContent = 'Sourced from official artist stores & independent record shops worldwide.';
    }

    document.getElementById('resultsCount').textContent = `Showing ${items.length} of ${window.MERCH_ITEMS.length} drops`;

    if (items.length === 0) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    grid.innerHTML = items.map(item => {
      const artist = artistsById[item.artistId];
      const disc = getDiscountPct(item);
      const saveAmt = item.originalPrice ? (item.originalPrice - item.price) : 0;

      return `
        <article class="merch-card ${item.directPay ? 'is-direct' : ''}">
          <div class="card-media" data-open-product="${item.id}">
            ${window.renderMerchArt(item, 'grid')}
            <div class="card-badges-tl">
              ${disc ? `<span class="badge badge-discount">−${disc}% OFF</span>` : ''}
            </div>
            <div class="card-badges-tr">
              ${item.directPay
                ? `<span class="badge badge-direct">⚡ Direct Pay</span>`
                : `<span class="badge badge-external">External ↗</span>`}
            </div>
            <span class="quick-inspect-hint">Quick view</span>
          </div>
          <div class="card-body">
            <div class="card-meta-row">
              <span class="card-artist">${escapeHtml(artist.name)}</span>
              <span class="card-category">${escapeHtml(item.category)}</span>
            </div>
            <h3 class="card-title" data-open-product="${item.id}">${escapeHtml(item.title)}</h3>
            <div class="card-source">from <strong>${escapeHtml(item.store)}</strong></div>
            <div class="card-price-row">
              <div class="price-stack">
                <span class="price-current">${fmtPrice(item.price)}</span>
                ${item.originalPrice ? `<span class="price-old">${fmtPrice(item.originalPrice)}</span>` : ''}
              </div>
              ${saveAmt > 0 ? `<span class="save-label">Save ${fmtPrice(saveAmt)}</span>` : ''}
            </div>
            <div class="card-actions">
              ${item.directPay
                ? `<button type="button" class="btn btn-lime btn-sm btn-main" data-add-cart="${item.id}">Add to Bag</button>
                   <button type="button" class="icon-redirect-btn" data-redirect="${item.id}" title="Visit ${escapeHtml(item.store)}" aria-label="Redirect to ${escapeHtml(item.store)}">↗</button>`
                : `<button type="button" class="btn btn-secondary btn-sm btn-main" data-redirect="${item.id}">Go to Store ↗</button>
                   <button type="button" class="icon-redirect-btn" data-open-product="${item.id}" title="Quick view details" aria-label="Quick view details">👁</button>`}
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // Cart Operations
  function addToCart(itemId, customSize = null) {
    const item = itemsById[itemId];
    if (!item || !item.directPay) return;
    const size = item.sizes ? (customSize || state.selectedSizeByItem[itemId] || item.sizes[Math.min(1, item.sizes.length - 1)]) : null;

    const existing = state.cart.find(c => c.id === itemId && c.size === size);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ id: itemId, size, qty: 1 });
    }
    saveJSON(STORAGE_KEYS.cart, state.cart);
    renderCart();
    showToast(`Added "${item.title}" to Direct Pay bag`, 'lime');
  }

  function updateCartQty(idx, delta) {
    if (!state.cart[idx]) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
    saveJSON(STORAGE_KEYS.cart, state.cart);
    renderCart();
  }

  function removeCartItem(idx) {
    state.cart.splice(idx, 1);
    saveJSON(STORAGE_KEYS.cart, state.cart);
    renderCart();
  }

  function renderCart() {
    const totals = getCartTotals();
    document.getElementById('cartCount').textContent = totals.count;
    document.getElementById('drawerItemCount').textContent = `(${totals.count})`;

    const shipBar = document.getElementById('drawerShippingBar');
    if (totals.subtotal >= FREE_SHIPPING_USD || (state.promoCode && PROMO_CODES[state.promoCode]?.type === 'shipping')) {
      shipBar.innerHTML = `<span class="lime-text"><strong>✓ Free shipping unlocked</strong> on this Direct Pay order!</span><div class="ship-track"><div class="ship-fill" style="width:100%"></div></div>`;
    } else {
      const remain = Math.max(0, FREE_SHIPPING_USD - totals.subtotal);
      const pct = Math.min(100, (totals.subtotal / FREE_SHIPPING_USD) * 100);
      shipBar.innerHTML = `Add <strong>${fmtPrice(remain)}</strong> more for free shipping<div class="ship-track"><div class="ship-fill" style="width:${pct}%"></div></div>`;
    }

    const itemsWrap = document.getElementById('drawerItems');
    const footerWrap = document.getElementById('drawerFooter');

    if (state.cart.length === 0) {
      itemsWrap.innerHTML = `
        <div class="cart-empty">
          <div style="font-size:2rem;color:var(--lilac-400);">⚡</div>
          <h3>Your Direct Pay bag is empty</h3>
          <p>Add any item tagged <strong>Direct Pay</strong> to check out right here inside Muaz’s Merchfinder.</p>
          <button type="button" class="btn btn-secondary btn-sm" id="browseDirectFromCart">Browse Direct Pay</button>
        </div>
      `;
      footerWrap.innerHTML = '';
      const browseBtn = document.getElementById('browseDirectFromCart');
      if (browseBtn) {
        browseBtn.addEventListener('click', () => {
          closeCart();
          setMode('direct', true);
        });
      }
      return;
    }

    itemsWrap.innerHTML = state.cart.map((entry, idx) => {
      const item = itemsById[entry.id];
      if (!item) return '';
      const artist = artistsById[item.artistId];
      return `
        <div class="cart-item">
          <div class="cart-item-art">${window.renderMerchArt(item, 'cart-' + idx)}</div>
          <div class="cart-item-info">
            <div class="cart-item-top">
              <div class="cart-item-title">${escapeHtml(item.title)}</div>
              <button type="button" class="cart-remove-btn" data-remove-cart="${idx}" aria-label="Remove item">✕</button>
            </div>
            <div class="cart-item-meta">${escapeHtml(artist.name)}${entry.size ? ` · Size ${escapeHtml(entry.size)}` : ''}</div>
            <div class="cart-item-bottom">
              <div class="qty-control">
                <button type="button" data-qty-idx="${idx}" data-qty-delta="-1" aria-label="Decrease quantity">−</button>
                <span>${entry.qty}</span>
                <button type="button" data-qty-idx="${idx}" data-qty-delta="1" aria-label="Increase quantity">+</button>
              </div>
              <span class="cart-line-price">${fmtPrice(item.price * entry.qty)}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    footerWrap.innerHTML = `
      ${state.promoCode
        ? `<div class="promo-applied">
            <span>Code <strong>${state.promoCode}</strong> · ${PROMO_CODES[state.promoCode].label}</span>
            <button type="button" id="removePromoBtn">Remove</button>
           </div>`
        : `<form class="promo-row" id="promoForm">
            <input type="text" class="promo-input" id="promoInput" placeholder="Promo (try LILAC10)" />
            <button type="submit" class="btn btn-secondary btn-sm">Apply</button>
           </form>`}
      ${totals.totalSavings > 0 ? `<div class="savings-banner">You're saving ${fmtPrice(totals.totalSavings)} on this bag</div>` : ''}
      <div class="summary-lines">
        <div class="summary-line"><span>Subtotal</span><span>${fmtPrice(totals.subtotal)}</span></div>
        ${totals.promoDiscount > 0 ? `<div class="summary-line lime-text"><span>Promo (${state.promoCode})</span><span>−${fmtPrice(totals.promoDiscount)}</span></div>` : ''}
        <div class="summary-line"><span>Shipping</span><span>${totals.shipping === 0 ? 'FREE' : fmtPrice(totals.shipping)}</span></div>
        <div class="summary-line total"><span>Total</span><span>${fmtPrice(totals.total)}</span></div>
      </div>
      <button type="button" class="btn btn-lime" id="openCheckoutBtn" style="width:100%;">
        Checkout Directly · ${fmtPrice(totals.total)}
      </button>
    `;

    const promoForm = document.getElementById('promoForm');
    if (promoForm) {
      promoForm.addEventListener('submit', e => {
        e.preventDefault();
        const code = document.getElementById('promoInput').value.trim().toUpperCase();
        if (PROMO_CODES[code]) {
          state.promoCode = code;
          renderCart();
          showToast(`Promo ${code} applied!`, 'lime');
        } else {
          showToast('Try promo code LILAC10 or COSMOS');
        }
      });
    }
    const removePromo = document.getElementById('removePromoBtn');
    if (removePromo) {
      removePromo.addEventListener('click', () => {
        state.promoCode = null;
        renderCart();
      });
    }
    const checkoutBtn = document.getElementById('openCheckoutBtn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', openCheckoutModal);
    }
  }

  function openCart() {
    document.getElementById('cartBackdrop').classList.remove('hidden');
    const drawer = document.getElementById('cartDrawer');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    renderCart();
  }

  function closeCart() {
    document.getElementById('cartBackdrop').classList.add('hidden');
    const drawer = document.getElementById('cartDrawer');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }

  // Product Quick-View Modal
  function openProductModal(itemId) {
    const item = itemsById[itemId];
    if (!item) return;
    const artist = artistsById[item.artistId];
    const disc = getDiscountPct(item);
    const activeSize = item.sizes
      ? (state.selectedSizeByItem[item.id] || item.sizes[Math.min(1, item.sizes.length - 1)])
      : null;

    const body = document.getElementById('productModalContent');
    body.innerHTML = `
      <div class="pm-grid">
        <div class="pm-art-box">
          ${window.renderMerchArt(item, 'modal')}
          <div class="pm-badges">
            ${disc ? `<span class="badge badge-discount">−${disc}% OFF</span>` : ''}
            ${item.directPay ? `<span class="badge badge-direct">⚡ Direct Pay</span>` : `<span class="badge badge-external">External ↗</span>`}
          </div>
        </div>
        <div class="pm-details">
          <div class="pm-artist">${escapeHtml(artist.name)} · ${escapeHtml(item.category)}</div>
          <h2 class="pm-title" id="pmTitle">${escapeHtml(item.title)}</h2>
          <div class="pm-price-line">
            <span class="pm-price-now">${fmtPrice(item.price)}</span>
            ${item.originalPrice ? `<span class="pm-price-was">${fmtPrice(item.originalPrice)}</span>` : ''}
            ${disc ? `<span class="save-label">Save ${fmtPrice(item.originalPrice - item.price)}</span>` : ''}
          </div>
          <p class="pm-desc">${escapeHtml(item.description)}</p>
          <div class="pm-specs">
            <div class="pm-spec-box">
              <span class="pm-spec-label">Source Store</span>
              <span class="pm-spec-val">${escapeHtml(item.store)}</span>
            </div>
            <div class="pm-spec-box">
              <span class="pm-spec-label">Condition</span>
              <span class="pm-spec-val">${escapeHtml(item.condition || 'New')}</span>
            </div>
            <div class="pm-spec-box" style="grid-column:span 2;">
              <span class="pm-spec-label">Edition</span>
              <span class="pm-spec-val">${escapeHtml(item.edition || 'Official Release')}</span>
            </div>
          </div>
          ${item.sizes ? `
            <div class="size-picker">
              <span class="size-picker-label">Select Size</span>
              <div class="size-options">
                ${item.sizes.map(sz => `<button type="button" class="size-btn ${sz === activeSize ? 'active' : ''}" data-pick-size="${sz}" data-pick-item="${item.id}">${sz}</button>`).join('')}
              </div>
            </div>
          ` : ''}
          <div class="pm-mode-box ${item.directPay ? 'direct' : 'external'}">
            ${item.directPay
              ? `<strong>⚡ Direct Pay enabled:</strong> You can buy this item straight inside Muaz’s Merchfinder or still jump to <strong>${escapeHtml(item.store)}</strong> if you prefer.`
              : `<strong>External Store Only:</strong> Clicking below redirects you directly to <strong>${escapeHtml(item.store)}</strong> to complete checkout on their website.`}
          </div>
          <div class="pm-actions">
            ${item.directPay
              ? `<button type="button" class="btn btn-lime" data-modal-add="${item.id}">Add to Bag · ${fmtPrice(item.price)}</button>
                 <button type="button" class="btn btn-secondary" data-redirect="${item.id}">Store ↗</button>`
              : `<button type="button" class="btn btn-primary" data-redirect="${item.id}">Redirect to ${escapeHtml(item.store)} ↗</button>`}
            <button type="button" class="btn btn-ghost" data-copy-link="${escapeHtml(item.url)}">Copy URL</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('productModalBackdrop').classList.remove('hidden');
  }

  function closeProductModal() {
    document.getElementById('productModalBackdrop').classList.add('hidden');
  }

  // External Redirect Modal
  function triggerRedirect({ store, url, label, price = null }) {
    if (state.prefs.skipRedirectPreview) {
      window.open(url, '_blank', 'noopener,noreferrer');
      showToast(`Redirecting to ${store}...`);
      return;
    }

    const content = document.getElementById('redirectModalContent');
    content.innerHTML = `
      <div class="redirect-header">
        <div class="redirect-icon">↗</div>
        <div>
          <h2 id="rmTitle">Leaving Muaz's Merchfinder</h2>
          <p>Redirecting to external store</p>
        </div>
      </div>
      <div class="redirect-item-preview">
        <div>
          <div style="font-size:0.72rem;color:var(--lilac-300);text-transform:uppercase;font-weight:700;">${escapeHtml(store)}</div>
          <div style="font-weight:700;">${escapeHtml(label)}</div>
        </div>
        ${price !== null ? `<span style="font-family:var(--font-mono);font-weight:700;">${fmtPrice(price)}</span>` : ''}
      </div>
      <div class="redirect-url-box">${escapeHtml(url)}</div>
      <p class="redirect-note">
        We’ll open <strong>${escapeHtml(store)}</strong> in a new browser tab. Payments, shipping, and returns for external links are handled directly by that merchant.
      </p>
      <label class="switch-row">
        <input type="checkbox" id="modalSkipRedirect" ${state.prefs.skipRedirectPreview ? 'checked' : ''} />
        <span>Skip this preview next time</span>
      </label>
      <div class="redirect-actions">
        <button type="button" class="btn btn-ghost" id="cancelRedirectBtn">Stay Here</button>
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" id="confirmRedirectLink">
          Continue to ${escapeHtml(store)} ↗
        </a>
      </div>
    `;

    document.getElementById('redirectModalBackdrop').classList.remove('hidden');

    document.getElementById('cancelRedirectBtn').addEventListener('click', closeRedirectModal);
    document.getElementById('confirmRedirectLink').addEventListener('click', () => {
      const chk = document.getElementById('modalSkipRedirect');
      if (chk && chk.checked) {
        state.prefs.skipRedirectPreview = true;
        saveJSON(STORAGE_KEYS.prefs, state.prefs);
        document.getElementById('skipRedirectPref').checked = true;
      }
      closeRedirectModal();
      showToast(`Opened ${store} in a new tab`);
    });
  }

  function closeRedirectModal() {
    document.getElementById('redirectModalBackdrop').classList.add('hidden');
  }

  // Checkout Modal (Simulated Direct Pay)
  function openCheckoutModal() {
    if (state.cart.length === 0) return;
    closeCart();
    renderCheckoutForm();
    document.getElementById('checkoutModalBackdrop').classList.remove('hidden');
  }

  function closeCheckoutModal() {
    document.getElementById('checkoutModalBackdrop').classList.add('hidden');
  }

  function renderCheckoutForm() {
    const totals = getCartTotals();
    const wrap = document.getElementById('checkoutModalContent');

    wrap.innerHTML = `
      <div class="cm-header">
        <span class="demo-pill">⚡ DEMO CHECKOUT · NO REAL CHARGE</span>
        <h2 id="cmTitle">Merchfinder Direct Pay</h2>
      </div>
      <div class="cm-grid">
        <form id="checkoutForm" class="form-stack" novalidate>
          <div>
            <div style="font-size:0.74rem;font-weight:600;color:var(--lilac-200);margin-bottom:0.4rem;">Payment Method</div>
            <div class="pay-methods">
              <button type="button" class="pay-method-btn ${state.checkoutMethod === 'card' ? 'active' : ''}" data-pay-method="card">💳 Card</button>
              <button type="button" class="pay-method-btn ${state.checkoutMethod === 'fpx' ? 'active' : ''}" data-pay-method="fpx">🏦 FPX Bank</button>
              <button type="button" class="pay-method-btn ${state.checkoutMethod === 'apple' ? 'active' : ''}" data-pay-method="apple"> Apple Pay</button>
            </div>
          </div>
          <div class="field">
            <label for="coName">Full Name</label>
            <input id="coName" type="text" placeholder="Muaz Ahmad" value="" required />
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="coEmail">Email for Receipt</label>
              <input id="coEmail" type="email" placeholder="you@example.com" required />
            </div>
            <div class="field">
              <label for="coCountry">Country</label>
              <select id="coCountry">
                <option value="Malaysia">Malaysia</option>
                <option value="United States">United States</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="Singapore">Singapore</option>
                <option value="Japan">Japan</option>
                <option value="Australia">Australia</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label for="coAddress">Shipping Address</label>
            <input id="coAddress" type="text" placeholder="123 Jalan Vinyl, Kuala Lumpur" required />
          </div>
          ${state.checkoutMethod === 'card' ? `
            <div class="field">
              <label for="coCard">Card Number (demo)</label>
              <input id="coCard" type="text" inputmode="numeric" maxlength="19" placeholder="4242 4242 4242 4242" />
            </div>
            <div class="form-row-2">
              <div class="field">
                <label for="coExp">Expiry</label>
                <input id="coExp" type="text" maxlength="5" placeholder="08/29" />
              </div>
              <div class="field">
                <label for="coCvc">CVC</label>
                <input id="coCvc" type="text" maxlength="4" placeholder="123" />
              </div>
            </div>
          ` : state.checkoutMethod === 'fpx' ? `
            <div class="field">
              <label for="coBank">Select Bank (Simulated FPX)</label>
              <select id="coBank">
                <option>Maybank2u</option>
                <option>CIMB Clicks</option>
                <option>Public Bank</option>
                <option>RHB Now</option>
                <option>Hong Leong Connect</option>
              </select>
            </div>
          ` : `
            <div class="pm-mode-box direct">
              Simulated express wallet ready. Tap below to confirm your demo payment with Apple Pay.
            </div>
          `}
          <div class="form-error hidden" id="checkoutError"></div>
          <button type="submit" class="btn btn-lime" style="margin-top:0.35rem;">
            Pay ${fmtPrice(totals.total)} Directly
          </button>
        </form>

        <div class="cm-summary-box">
          <h3>Order Summary (${totals.count})</h3>
          <div class="cm-mini-list">
            ${state.cart.map(entry => {
              const it = itemsById[entry.id];
              return `<div class="cm-mini-row"><span>${entry.qty}× ${escapeHtml(it.title)}${entry.size ? ` (${entry.size})` : ''}</span><span>${fmtPrice(it.price * entry.qty)}</span></div>`;
            }).join('')}
          </div>
          <div class="summary-lines" style="border-top:1px solid var(--cosmos-border);padding-top:0.55rem;">
            <div class="summary-line"><span>Subtotal</span><span>${fmtPrice(totals.subtotal)}</span></div>
            ${totals.promoDiscount > 0 ? `<div class="summary-line lime-text"><span>Promo (${state.promoCode})</span><span>−${fmtPrice(totals.promoDiscount)}</span></div>` : ''}
            <div class="summary-line"><span>Shipping</span><span>${totals.shipping === 0 ? 'FREE' : fmtPrice(totals.shipping)}</span></div>
            <div class="summary-line total"><span>Total</span><span>${fmtPrice(totals.total)}</span></div>
          </div>
          ${totals.totalSavings > 0 ? `<div class="savings-banner">Total savings: ${fmtPrice(totals.totalSavings)}</div>` : ''}
        </div>
      </div>
    `;

    // Card formatting
    const cardInput = document.getElementById('coCard');
    if (cardInput) {
      cardInput.addEventListener('input', e => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
        e.target.value = digits.replace(/(.{4})/g, '$1 ').trim();
      });
    }
    const expInput = document.getElementById('coExp');
    if (expInput) {
      expInput.addEventListener('input', e => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
        e.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
      });
    }

    wrap.querySelectorAll('[data-pay-method]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.checkoutMethod = btn.dataset.payMethod;
        renderCheckoutForm();
      });
    });

    document.getElementById('checkoutForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('coName').value.trim();
      const email = document.getElementById('coEmail').value.trim();
      const address = document.getElementById('coAddress').value.trim();
      const country = document.getElementById('coCountry').value;
      const err = document.getElementById('checkoutError');

      if (!name || !email.includes('@') || !address) {
        err.textContent = 'Please enter your name, a valid email, and shipping address.';
        err.classList.remove('hidden');
        return;
      }
      err.classList.add('hidden');
      processDemoPayment({ name, email, address, country, totals });
    });
  }

  function processDemoPayment({ name, email, address, country, totals }) {
    const wrap = document.getElementById('checkoutModalContent');
    wrap.innerHTML = `
      <div class="processing-state">
        <img src="favicon.svg" alt="Processing" class="spiral-spinner" />
        <h2 style="font-family:var(--font-display);margin:0 0 0.4rem;">Confirming Direct Pay…</h2>
        <p style="color:var(--text-muted);margin:0;">Processing your simulated payment of ${fmtPrice(totals.total)} via ${state.checkoutMethod.toUpperCase()}.</p>
      </div>
    `;

    setTimeout(() => {
      const orderId = `MMF-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const order = {
        id: orderId,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        customer: name,
        email,
        address: `${address}, ${country}`,
        method: state.checkoutMethod.toUpperCase(),
        currency: state.prefs.currency,
        totalUsd: totals.total,
        savingsUsd: totals.totalSavings,
        items: state.cart.map(entry => ({
          id: entry.id,
          title: itemsById[entry.id].title,
          artist: artistsById[itemsById[entry.id].artistId].name,
          size: entry.size,
          qty: entry.qty,
          priceUsd: itemsById[entry.id].price
        }))
      };

      state.orders.unshift(order);
      saveJSON(STORAGE_KEYS.orders, state.orders);
      state.cart = [];
      state.promoCode = null;
      saveJSON(STORAGE_KEYS.cart, state.cart);
      renderCart();
      renderStats();

      wrap.innerHTML = `
        <div class="receipt-state">
          <div class="receipt-check">✓</div>
          <h2 style="font-family:var(--font-display);margin:0 0 0.25rem;">Order Confirmed!</h2>
          <p style="color:var(--text-secondary);margin:0;">Thanks, <strong>${escapeHtml(name)}</strong>! Receipt sent to ${escapeHtml(email)} (simulated).</p>
          <div class="receipt-box">
            <div class="summary-line" style="margin-bottom:0.45rem;"><span>Order ID</span><span class="receipt-id">${order.id}</span></div>
            <div class="summary-line" style="margin-bottom:0.45rem;"><span>Payment</span><span>${order.method} · Direct Pay</span></div>
            <div class="summary-line" style="margin-bottom:0.65rem;"><span>Ship to</span><span style="text-align:right;max-width:60%;">${escapeHtml(order.address)}</span></div>
            <div style="border-top:1px solid var(--cosmos-border);padding-top:0.55rem;display:flex;flex-direction:column;gap:0.32rem;">
              ${order.items.map(it => `<div class="summary-line"><span>${it.qty}× ${escapeHtml(it.title)}${it.size ? ` (${it.size})` : ''}</span><span>${fmtPrice(it.priceUsd * it.qty)}</span></div>`).join('')}
            </div>
            <div class="summary-line total"><span>Paid</span><span>${fmtPrice(order.totalUsd)}</span></div>
          </div>
          <div style="display:flex;gap:0.65rem;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="receiptDoneBtn">Keep Exploring</button>
            <button type="button" class="btn btn-secondary" id="receiptOrdersBtn">View Order History</button>
          </div>
        </div>
      `;

      document.getElementById('receiptDoneBtn').addEventListener('click', closeCheckoutModal);
      document.getElementById('receiptOrdersBtn').addEventListener('click', () => {
        closeCheckoutModal();
        openOrdersModal();
      });
    }, 1150);
  }

  // Order History Modal
  function openOrdersModal() {
    const wrap = document.getElementById('ordersModalContent');
    if (state.orders.length === 0) {
      wrap.innerHTML = `
        <div class="cm-header">
          <h2 id="omTitle">Direct Pay Order History</h2>
        </div>
        <div class="empty-state" style="padding:2.5rem 1rem;">
          <div class="empty-icon">◈</div>
          <h3>No Direct Pay orders yet</h3>
          <p>Any demo purchase you complete inside Muaz's Merchfinder will appear here.</p>
        </div>
      `;
    } else {
      wrap.innerHTML = `
        <div class="cm-header">
          <span class="demo-pill">SAVED LOCALLY IN BROWSER</span>
          <h2 id="omTitle">Order History (${state.orders.length})</h2>
        </div>
        ${state.orders.map(o => `
          <div class="order-card">
            <div class="order-card-top">
              <span class="receipt-id">${escapeHtml(o.id)}</span>
              <span class="badge badge-lilac">${escapeHtml(o.date)} · ${escapeHtml(o.method)}</span>
            </div>
            <div class="order-items-text">${o.items.map(i => `${i.qty}× ${escapeHtml(i.title)}${i.size ? ` (${i.size})` : ''}`).join(' • ')}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:0.5rem;font-size:0.84rem;">
              <span style="color:var(--text-muted);">${escapeHtml(o.address)}</span>
              <strong style="font-family:var(--font-mono);color:var(--lime-400);">${fmtPrice(o.totalUsd)}</strong>
            </div>
          </div>
        `).join('')}
      `;
    }
    document.getElementById('ordersModalBackdrop').classList.remove('hidden');
  }

  function closeOrdersModal() {
    document.getElementById('ordersModalBackdrop').classList.add('hidden');
  }

  // State Setters
  function setMode(mode, shouldScroll = false) {
    state.mode = mode;
    if (mode === 'sale') state.nav = 'deals';
    else if (mode === 'direct') state.nav = 'direct';
    else state.nav = 'discover';
    refreshCatalog();
    if (shouldScroll) {
      document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function resetAllFilters() {
    state.artistId = 'all';
    state.category = 'all';
    state.mode = 'all';
    state.search = '';
    state.sort = 'featured';
    state.nav = 'discover';
    document.getElementById('globalSearch').value = '';
    refreshCatalog();
  }

  function refreshCatalog() {
    renderArtists();
    renderFilterToolbar();
    renderActiveChips();
    renderGrid();
  }

  function renderAll() {
    renderStats();
    renderSpotlight();
    renderDealsBand();
    refreshCatalog();
    renderCart();
  }

  // Event Binding (Delegated)
  document.addEventListener('click', e => {
    const t = e.target;

    const openProd = t.closest('[data-open-product]');
    if (openProd) {
      openProductModal(openProd.dataset.openProduct);
      return;
    }

    const addBtn = t.closest('[data-add-cart]');
    if (addBtn) {
      addToCart(addBtn.dataset.addCart);
      return;
    }

    const modalAdd = t.closest('[data-modal-add]');
    if (modalAdd) {
      const id = modalAdd.dataset.modalAdd;
      addToCart(id);
      closeProductModal();
      openCart();
      return;
    }

    const pickSize = t.closest('[data-pick-size]');
    if (pickSize) {
      const id = pickSize.dataset.pickItem;
      state.selectedSizeByItem[id] = pickSize.dataset.pickSize;
      pickSize.parentElement.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
      pickSize.classList.add('active');
      return;
    }

    const redirBtn = t.closest('[data-redirect]');
    if (redirBtn) {
      const item = itemsById[redirBtn.dataset.redirect];
      if (item) {
        triggerRedirect({ store: item.store, url: item.url, label: item.title, price: item.price });
      }
      return;
    }

    const redirUrlBtn = t.closest('[data-redirect-url]');
    if (redirUrlBtn) {
      triggerRedirect({
        store: redirUrlBtn.dataset.redirectStore,
        url: redirUrlBtn.dataset.redirectUrl,
        label: redirUrlBtn.dataset.redirectLabel
      });
      return;
    }

    const copyBtn = t.closest('[data-copy-link]');
    if (copyBtn) {
      const url = copyBtn.dataset.copyLink;
      navigator.clipboard?.writeText(url).then(() => showToast('Store link copied!')).catch(() => showToast(url));
      return;
    }

    const artistBtn = t.closest('[data-artist]');
    if (artistBtn) {
      state.artistId = artistBtn.dataset.artist;
      refreshCatalog();
      return;
    }

    const footerArtist = t.closest('[data-footer-artist]');
    if (footerArtist) {
      state.artistId = footerArtist.dataset.footerArtist;
      state.nav = 'artists';
      refreshCatalog();
      document.getElementById('artistsSection').scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const footerNav = t.closest('[data-footer-nav]');
    if (footerNav) {
      const v = footerNav.dataset.footerNav;
      setMode(v === 'deals' ? 'sale' : 'direct', true);
      return;
    }

    const footerCat = t.closest('[data-footer-cat]');
    if (footerCat) {
      state.category = footerCat.dataset.footerCat;
      state.mode = 'all';
      state.nav = 'discover';
      refreshCatalog();
      document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const catBtn = t.closest('[data-category]');
    if (catBtn) {
      state.category = catBtn.dataset.category;
      refreshCatalog();
      return;
    }

    const modeBtn = t.closest('#modeFilter .seg-btn');
    if (modeBtn) {
      setMode(modeBtn.dataset.mode, false);
      return;
    }

    const clearChip = t.closest('[data-clear-filter]');
    if (clearChip) {
      const which = clearChip.dataset.clearFilter;
      if (which === 'artist') state.artistId = 'all';
      if (which === 'category') state.category = 'all';
      if (which === 'mode') { state.mode = 'all'; state.nav = 'discover'; }
      if (which === 'search') { state.search = ''; document.getElementById('globalSearch').value = ''; }
      refreshCatalog();
      return;
    }

    const navBtn = t.closest('.main-nav .nav-pill');
    if (navBtn) {
      const n = navBtn.dataset.nav;
      state.nav = n;
      if (n === 'discover') {
        state.mode = 'all';
        refreshCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (n === 'deals') {
        setMode('sale', true);
      } else if (n === 'direct') {
        setMode('direct', true);
      } else if (n === 'artists') {
        renderFilterToolbar();
        document.getElementById('artistsSection').scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    const spotDot = t.closest('[data-spot-idx]');
    if (spotDot) {
      state.spotlightIdx = Number(spotDot.dataset.spotIdx);
      renderSpotlight();
      return;
    }

    const qtyBtn = t.closest('[data-qty-idx]');
    if (qtyBtn) {
      updateCartQty(Number(qtyBtn.dataset.qtyIdx), Number(qtyBtn.dataset.qtyDelta));
      return;
    }

    const rmCart = t.closest('[data-remove-cart]');
    if (rmCart) {
      removeCartItem(Number(rmCart.dataset.removeCart));
      return;
    }
  });

  // Direct listeners
  document.getElementById('spotPrev').addEventListener('click', () => {
    state.spotlightIdx = (state.spotlightIdx - 1 + featuredItems.length) % featuredItems.length;
    renderSpotlight();
  });
  document.getElementById('spotNext').addEventListener('click', () => {
    state.spotlightIdx = (state.spotlightIdx + 1) % featuredItems.length;
    renderSpotlight();
  });

  document.getElementById('globalSearch').addEventListener('input', e => {
    state.search = e.target.value;
    refreshCatalog();
  });
  document.getElementById('sortSelect').addEventListener('change', e => {
    state.sort = e.target.value;
    refreshCatalog();
  });

  document.getElementById('heroDealsBtn').addEventListener('click', () => setMode('sale', true));
  document.getElementById('heroDirectBtn').addEventListener('click', () => setMode('direct', true));
  document.getElementById('viewAllDealsBtn').addEventListener('click', () => setMode('sale', true));
  document.getElementById('clearAllFiltersBtn').addEventListener('click', resetAllFilters);
  document.getElementById('emptyResetBtn').addEventListener('click', resetAllFilters);
  document.getElementById('brandHome').addEventListener('click', e => {
    e.preventDefault();
    resetAllFilters();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('cartToggleBtn').addEventListener('click', openCart);
  document.getElementById('closeCartBtn').addEventListener('click', closeCart);
  document.getElementById('cartBackdrop').addEventListener('click', closeCart);

  document.getElementById('closeProductModal').addEventListener('click', closeProductModal);
  document.getElementById('productModalBackdrop').addEventListener('click', e => {
    if (e.target.id === 'productModalBackdrop') closeProductModal();
  });

  document.getElementById('closeRedirectModal').addEventListener('click', closeRedirectModal);
  document.getElementById('redirectModalBackdrop').addEventListener('click', e => {
    if (e.target.id === 'redirectModalBackdrop') closeRedirectModal();
  });

  document.getElementById('closeCheckoutModal').addEventListener('click', closeCheckoutModal);
  document.getElementById('checkoutModalBackdrop').addEventListener('click', e => {
    if (e.target.id === 'checkoutModalBackdrop') closeCheckoutModal();
  });

  document.getElementById('ordersBtn').addEventListener('click', openOrdersModal);
  document.getElementById('closeOrdersModal').addEventListener('click', closeOrdersModal);
  document.getElementById('ordersModalBackdrop').addEventListener('click', e => {
    if (e.target.id === 'ordersModalBackdrop') closeOrdersModal();
  });

  document.getElementById('copyPromoBtn').addEventListener('click', () => {
    navigator.clipboard?.writeText('LILAC10').catch(() => {});
    showToast('Copied promo code LILAC10!', 'lime');
  });

  document.getElementById('currencyToggle').addEventListener('click', () => {
    state.prefs.currency = state.prefs.currency === 'USD' ? 'MYR' : 'USD';
    saveJSON(STORAGE_KEYS.prefs, state.prefs);
    renderAll();
    showToast(`Currency switched to ${state.prefs.currency}`);
  });

  document.getElementById('skipRedirectPref').addEventListener('change', e => {
    state.prefs.skipRedirectPreview = e.target.checked;
    saveJSON(STORAGE_KEYS.prefs, state.prefs);
    showToast(e.target.checked ? 'Direct redirects enabled' : 'Redirect preview enabled');
  });

  // Escape key closes open overlays
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeProductModal();
      closeRedirectModal();
      closeCheckoutModal();
      closeOrdersModal();
      closeCart();
    }
  });

  // Gentle auto-advance on spotlight every 6.5s when user isn't hovering
  let spotHover = false;
  const spotEl = document.querySelector('.hero-spotlight');
  spotEl.addEventListener('mouseenter', () => { spotHover = true; });
  spotEl.addEventListener('mouseleave', () => { spotHover = false; });
  setInterval(() => {
    if (!spotHover) {
      state.spotlightIdx = (state.spotlightIdx + 1) % featuredItems.length;
      renderSpotlight();
    }
  }, 6500);

  // Boot!
  renderAll();
})();
