// Main application controller combining the full-screen First-Person 3D Greenway Market store,
// visible wire shopping cart basket with illustrated physical groceries,
// and the compact handlebar-mounted "aisle" Smart Cart 024 tablet

import { renderBasketItemArtwork } from './basketArt.js';
import {
  CATALOG,
  DEFAULT_SAMPLE_IDS,
  ENTRANCE_POS,
  LARGE_TRIP_IDS,
  createCustomItem,
  getCatalogItem,
} from './data.js';
import { StoreMapRenderer } from './map.js';
import { Store3DEngine } from './store3d.js';
import { SessionTelemetry } from './telemetry.js';

const telemetry = new SessionTelemetry();

const state = {
  view: 'scan', // 'scan' | 'review' | 'map'
  tabletFocused: true,
  items: [],
  selectedId: null,
  packedIds: new Set(),
  basket: [],
  cartPos: { ...ENTRANCE_POS },
  cartYaw: 0.08,
  routeToCheckout: false,
  isScanning: false,
  nearbyInteraction: null,
  activeShelf: null,
  autoTickOnPick: false,
  allowMapTeleport: false,
  preset: 'fresh',
};

const els = {
  simShell: document.getElementById('sim-shell'),
  canvas3d: document.getElementById('store-3d-canvas'),
  fpCartRig: document.getElementById('fp-cart-rig'),
  cartStage: document.getElementById('cart-stage'),
  btnOpenBasket: document.getElementById('btn-open-basket'),
  hudBasketCount: document.getElementById('hud-basket-count'),
  basketVisualItems: document.getElementById('basket-visual-items'),
  shopToast: document.getElementById('shop-toast'),
  steerButtons: document.querySelectorAll('[data-steer]'),
  nearbyWrap: document.getElementById('nearby-prompt-wrap'),
  btnNearbyAction: document.getElementById('btn-nearby-action'),
  nearbyIcon: document.getElementById('nearby-action-icon'),
  nearbyTitle: document.getElementById('nearby-action-title'),
  nearbySub: document.getElementById('nearby-action-sub'),
  btnToggleFocus: document.getElementById('btn-toggle-focus'),
  tabletFocusLabel: document.getElementById('tablet-focus-label'),
  // Tablet chrome & views
  stepScan: document.getElementById('step-scan'),
  stepMap: document.getElementById('step-map'),
  viewScan: document.getElementById('view-scan'),
  viewReview: document.getElementById('view-review'),
  viewMap: document.getElementById('view-map'),
  paperList: document.getElementById('paper-list-items'),
  scannerViewfinder: document.getElementById('scanner-viewfinder'),
  scannerStatus: document.getElementById('scanner-status-text'),
  btnScanSample: document.getElementById('btn-scan-sample'),
  reviewList: document.getElementById('review-items-list'),
  reviewCount: document.getElementById('review-count-label'),
  catalogChips: document.getElementById('catalog-quick-add'),
  customItemForm: document.getElementById('custom-item-form'),
  customItemInput: document.getElementById('custom-item-input'),
  btnBackToScan: document.getElementById('btn-back-to-scan'),
  btnOpenMap: document.getElementById('btn-open-map'),
  btnReviewList: document.getElementById('btn-review-list'),
  groceryList: document.getElementById('grocery-list-items'),
  listFooter: document.getElementById('list-footer-summary'),
  mapContainer: document.getElementById('store-map-canvas'),
  detailCard: document.getElementById('item-detail-card'),
  // Modals
  shelfModal: document.getElementById('shelf-modal'),
  shelfModalBadge: document.getElementById('shelf-modal-badge'),
  shelfModalTitle: document.getElementById('shelf-modal-title'),
  shelfModalSub: document.getElementById('shelf-modal-sub'),
  shelfTiersBody: document.getElementById('shelf-tiers-body'),
  btnCloseShelf: document.getElementById('btn-close-shelf'),
  basketModal: document.getElementById('basket-modal'),
  basketModalBody: document.getElementById('basket-modal-body'),
  btnCloseBasket: document.getElementById('btn-close-basket'),
  checkoutModal: document.getElementById('checkout-modal'),
  checkoutModalBody: document.getElementById('checkout-modal-body'),
  btnCloseCheckout: document.getElementById('btn-close-checkout'),
  // Test controls
  controlsToggle: document.getElementById('demo-controls-toggle'),
  controlsPanel: document.getElementById('demo-controls-panel'),
  controlsClose: document.getElementById('demo-controls-close'),
  presetButtons: document.querySelectorAll('[data-preset]'),
  toggleAutoTick: document.getElementById('toggle-auto-tick'),
  toggleMapTeleport: document.getElementById('toggle-map-teleport'),
  btnResetDemo: document.getElementById('btn-reset-demo'),
  btnExportJson: document.getElementById('btn-export-json'),
  btnExportCsv: document.getElementById('btn-export-csv'),
  telemetrySummary: document.getElementById('telemetry-summary'),
};

let mapRenderer = null;
let store3d = null;
let toastTimer = null;
let cartBobPhase = 0;

function isAnyModalOpen() {
  return !els.shelfModal.hidden || !els.basketModal.hidden || !els.checkoutModal.hidden;
}

function sync3DActiveState() {
  if (!store3d) return;
  const shouldDrive = state.view === 'map' && !state.tabletFocused && !isAnyModalOpen();
  store3d.setActive(shouldDrive);
}

function showToast(message) {
  els.shopToast.textContent = message;
  els.shopToast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.shopToast.hidden = true;
  }, 2800);
}

function loadPreset(presetName, { logReset = true } = {}) {
  state.preset = presetName;
  state.isScanning = false;
  state.routeToCheckout = false;
  state.packedIds = new Set();
  state.basket = [];
  closeAllModals();

  if (presetName === 'midshop') {
    state.items = DEFAULT_SAMPLE_IDS.map((id) => ({ ...getCatalogItem(id) }));
    state.packedIds.add('bananas');
    state.packedIds.add('avocados');
    state.basket.push(
      { key: 'bananas', catalogId: 'bananas', name: 'Bananas', qty: '6 pieces', price: 1.89, pkgType: 'fruit', color: '#e8c93a', accent: '#fff3a1', sectionTitle: 'Produce · P1' },
      { key: 'avocados', catalogId: 'avocados', name: 'Avocados', qty: '2 pieces', price: 2.99, pkgType: 'fruit', color: '#3c5733', accent: '#8cb565', sectionTitle: 'Produce · P2' }
    );
    state.selectedId = 'sourdough';
    state.view = 'map';
    state.tabletFocused = false;
  } else if (presetName === 'large') {
    state.items = LARGE_TRIP_IDS.map((id) => ({ ...getCatalogItem(id) }));
    state.selectedId = state.items[0].id;
    state.view = 'scan';
    state.tabletFocused = true;
  } else {
    state.items = DEFAULT_SAMPLE_IDS.map((id) => ({ ...getCatalogItem(id) }));
    state.selectedId = state.items[0].id;
    state.view = 'scan';
    state.tabletFocused = true;
  }

  if (store3d) {
    store3d.resetToEntrance();
    const pose = store3d.getMapPose();
    state.cartPos = { x: pose.x, y: pose.y };
    state.cartYaw = pose.yaw;
  }

  if (logReset) {
    telemetry.reset(presetName);
  }

  renderAll();
  sync3DActiveState();
}

function setView(nextView) {
  state.view = nextView;
  state.tabletFocused = nextView !== 'map';
  telemetry.log('view_change', { view: nextView });
  renderAll();
  sync3DActiveState();
}

function setTabletFocused(focused) {
  if (state.view !== 'map') return;
  state.tabletFocused = focused;
  telemetry.log('tablet_focus_toggled', { focused });
  renderLayoutPosture();
  sync3DActiveState();
}

function renderAll() {
  renderLayoutPosture();
  renderTopSteps();
  renderVisibleScreen();
  renderPaperList();
  renderReviewScreen();
  renderGroceryList();
  renderMapAndDetail();
  renderBasketHUD();
  renderNearbyPrompt();
  renderDemoControls();
}

function renderLayoutPosture() {
  els.simShell.classList.toggle('is-tablet-focused', state.tabletFocused);
  const showToggle = state.view === 'map';
  els.btnToggleFocus.hidden = !showToggle;
  els.tabletFocusLabel.textContent = state.tabletFocused
    ? '⤡ Back to cart'
    : '⤢ Zoom tablet';
}

function renderTopSteps() {
  const isMap = state.view === 'map';
  els.stepScan.classList.toggle('is-active', !isMap);
  els.stepMap.classList.toggle('is-active', isMap);
  els.stepScan.setAttribute('aria-current', !isMap ? 'step' : 'false');
  els.stepMap.setAttribute('aria-current', isMap ? 'step' : 'false');
}

function renderVisibleScreen() {
  els.viewScan.hidden = state.view !== 'scan';
  els.viewReview.hidden = state.view !== 'review';
  els.viewMap.hidden = state.view !== 'map';
}

function renderPaperList() {
  els.paperList.innerHTML = '';
  for (const item of state.items.slice(0, 8)) {
    const li = document.createElement('li');
    li.className = 'paper-list-row';
    li.innerHTML = `
      <span class="paper-checkbox" aria-hidden="true"></span>
      <span class="paper-item-name">${escapeHtml(item.name)}</span>
    `;
    els.paperList.appendChild(li);
  }
}

function triggerScanAnimation() {
  if (state.isScanning) return;
  state.isScanning = true;
  telemetry.log('scan_triggered', { itemCount: state.items.length });

  els.scannerViewfinder.classList.add('is-scanning');
  els.btnScanSample.disabled = true;
  els.scannerStatus.textContent = 'Reading items from your list...';

  const rows = Array.from(els.paperList.querySelectorAll('.paper-list-row'));
  rows.forEach((row, idx) => {
    setTimeout(() => row.classList.add('is-matched'), 140 + idx * 105);
  });

  const totalDelay = 340 + rows.length * 105 + 240;
  setTimeout(() => {
    els.scannerStatus.textContent = `Matched ${state.items.length} items to Greenway Market`;
  }, totalDelay - 200);

  setTimeout(() => {
    state.isScanning = false;
    els.scannerViewfinder.classList.remove('is-scanning');
    els.btnScanSample.disabled = false;
    els.scannerStatus.textContent = 'Position your paper list inside the guide';
    setView('review');
  }, totalDelay + 220);
}

function renderReviewScreen() {
  els.reviewList.innerHTML = '';
  els.reviewCount.textContent = `${state.items.length} ${state.items.length === 1 ? 'item' : 'items'} matched`;

  state.items.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'review-item-row';
    row.innerHTML = `
      <span class="item-index-badge">${idx + 1}</span>
      <div class="review-item-info">
        <div class="review-item-name">${escapeHtml(item.name)}</div>
        <div class="review-item-meta">${escapeHtml(item.qty)} · ${escapeHtml(item.shortLocation)} · ${escapeHtml(item.shelfDetail)}</div>
      </div>
      <span class="review-match-pill">Matched</span>
      <button type="button" class="review-remove-btn" aria-label="Remove ${escapeHtml(item.name)}">×</button>
    `;
    row.querySelector('.review-remove-btn').addEventListener('click', () => removeItemFromList(item.id));
    els.reviewList.appendChild(row);
  });

  const existingIds = new Set(state.items.map((i) => i.id));
  const suggestions = CATALOG.filter((c) => !existingIds.has(c.id)).slice(0, 8);
  els.catalogChips.innerHTML = '';
  for (const sug of suggestions) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'catalog-chip';
    chip.innerHTML = `<span class="chip-plus">+</span> ${escapeHtml(sug.name)} <span class="chip-loc">${escapeHtml(sug.shortLocation)}</span>`;
    chip.addEventListener('click', () => addItemToList({ ...sug }));
    els.catalogChips.appendChild(chip);
  }
  els.btnOpenMap.disabled = state.items.length === 0;
}

function addItemToList(item) {
  if (state.items.some((i) => i.id === item.id)) return;
  state.items.push(item);
  if (!state.selectedId) state.selectedId = item.id;
  state.routeToCheckout = false;
  telemetry.log('list_item_added', { itemId: item.id, name: item.name, location: item.shortLocation });
  renderAll();
}

function removeItemFromList(itemId) {
  const removed = state.items.find((i) => i.id === itemId);
  state.items = state.items.filter((i) => i.id !== itemId);
  state.packedIds.delete(itemId);
  if (state.selectedId === itemId) state.selectedId = state.items[0]?.id || null;
  if (removed) telemetry.log('list_item_removed', { itemId, name: removed.name });
  renderAll();
}

function renderGroceryList() {
  els.groceryList.innerHTML = '';
  state.items.forEach((item, idx) => {
    const isSelected = !state.routeToCheckout && state.selectedId === item.id;
    const isPacked = state.packedIds.has(item.id);

    const row = document.createElement('div');
    row.className = `grocery-row${isSelected ? ' is-selected' : ''}${isPacked ? ' is-packed' : ''}`;
    row.setAttribute('role', 'button');
    row.setAttribute('tabindex', '0');

    row.innerHTML = `
      <span class="item-index-badge${isSelected ? ' is-selected' : ''}">${idx + 1}</span>
      <div class="grocery-row-text">
        <div class="grocery-row-name">${escapeHtml(item.name)}</div>
        <div class="grocery-row-meta">${escapeHtml(item.qty)} · ${escapeHtml(item.shortLocation)}</div>
      </div>
      <button
        type="button"
        class="grocery-check-btn${isPacked ? ' is-checked' : ''}"
        aria-label="${isPacked ? 'Uncheck' : 'Check'} ${escapeHtml(item.name)}"
        aria-pressed="${String(isPacked)}"
      >
        ${isPacked ? '<svg viewBox="0 0 14 14" width="10" height="10" aria-hidden="true"><path d="M2.5 7.3L5.6 10.3L11.5 3.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}
      </button>
    `;

    row.addEventListener('click', (e) => {
      if (e.target.closest('.grocery-check-btn')) return;
      selectItem(item.id, 'list');
    });

    row.querySelector('.grocery-check-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      togglePackItem(item.id);
    });

    els.groceryList.appendChild(row);
  });

  const packedCount = state.items.filter((i) => state.packedIds.has(i.id)).length;
  const totalCount = state.items.length;
  els.listFooter.innerHTML =
    totalCount > 0 && packedCount === totalCount
      ? `<strong>${packedCount}</strong> of ${totalCount} in cart · Head to Checkouts!`
      : `<strong>${packedCount}</strong> of ${totalCount} in cart · Tick again to undo`;
}

function selectItem(itemId, source = 'list') {
  state.routeToCheckout = false;
  state.selectedId = itemId;
  const item = state.items.find((i) => i.id === itemId);
  if (item) {
    telemetry.log('item_selected', { itemId, name: item.name, source });
  }
  renderGroceryList();
  renderMapAndDetail();
  renderDemoControls();
}

function togglePackItem(itemId) {
  const item = state.items.find((i) => i.id === itemId);
  if (!item) return;

  const willPack = !state.packedIds.has(itemId);
  if (willPack) {
    state.packedIds.add(itemId);
    telemetry.log('item_packed', { itemId, name: item.name, packedCount: state.packedIds.size });
  } else {
    state.packedIds.delete(itemId);
    state.routeToCheckout = false;
    telemetry.log('item_unpacked', { itemId, name: item.name, packedCount: state.packedIds.size });
  }

  const allPacked = state.items.length > 0 && state.items.every((i) => state.packedIds.has(i.id));
  if (allPacked) {
    state.routeToCheckout = true;
    showToast('All items ticked! Push your cart to Checkouts at the front.');
  }

  renderGroceryList();
  renderMapAndDetail();
  renderDemoControls();
}

function getMapRenderState() {
  return {
    items: state.items,
    selectedId: state.selectedId,
    packedIds: state.packedIds,
    cartPos: state.cartPos,
    cartYaw: state.cartYaw,
    routeToCheckout: state.routeToCheckout,
  };
}

function renderMapAndDetail() {
  if (!mapRenderer) {
    mapRenderer = new StoreMapRenderer(els.mapContainer, {
      onPinSelect: (itemId) => selectItem(itemId, 'map_pin'),
      onCheckoutClick: () => {
        state.routeToCheckout = true;
        telemetry.log('checkout_selected');
        renderGroceryList();
        renderMapAndDetail();
      },
      onWalkwayClick: (targetPos) => {
        if (!state.allowMapTeleport) return;
        store3d?.setMapPosition(targetPos.x, targetPos.y);
      },
      onCartDrag: (pos) => {
        if (!state.allowMapTeleport) return;
        store3d?.setMapPosition(pos.x, pos.y);
      },
    });
  }

  mapRenderer.setTeleportEnabled(state.allowMapTeleport);
  mapRenderer.render(getMapRenderState());
  renderDetailBanner();
}

function renderDetailBanner() {
  if (state.routeToCheckout) {
    const packedCount = state.items.filter((i) => state.packedIds.has(i.id)).length;
    els.detailCard.innerHTML = `
      <div class="detail-badge" aria-hidden="true">✓</div>
      <div class="detail-primary">
        <div class="detail-title">Checkouts</div>
        <div class="detail-sub">${packedCount} of ${state.items.length} ticked · ${state.basket.length} in basket</div>
      </div>
      <div class="detail-divider" aria-hidden="true"></div>
      <div class="detail-col">
        <div class="detail-label">NEXT STOP</div>
        <div class="detail-value">Front Lanes 01–03</div>
      </div>
      <div class="detail-col detail-col-look">
        <div class="detail-label">ACTION</div>
        <div class="detail-look-value">Push cart &amp; press E</div>
      </div>
    `;
    return;
  }

  const idx = state.items.findIndex((i) => i.id === state.selectedId);
  const item = idx >= 0 ? state.items[idx] : state.items[0];
  if (!item) {
    els.detailCard.innerHTML = `
      <div class="detail-primary">
        <div class="detail-title">No items on your list yet</div>
        <div class="detail-sub">Tap "Review my list" to add groceries.</div>
      </div>
    `;
    return;
  }

  els.detailCard.innerHTML = `
    <div class="detail-badge">${idx >= 0 ? idx + 1 : 1}</div>
    <div class="detail-primary">
      <div class="detail-title">${escapeHtml(item.name)}</div>
      <div class="detail-sub">${escapeHtml(item.qty)} · ${escapeHtml(item.category)}</div>
    </div>
    <div class="detail-divider" aria-hidden="true"></div>
    <div class="detail-col">
      <div class="detail-label">${escapeHtml(item.zoneHeader)}</div>
      <div class="detail-value">${escapeHtml(item.shelfDetail)}</div>
    </div>
    <div class="detail-col detail-col-look">
      <div class="detail-label">LOOK FOR</div>
      <div class="detail-look-value">${escapeHtml(item.lookFor)}</div>
    </div>
  `;
}

// =========================================================
// PHYSICAL WIRE CART BASKET RENDERER, SHELF BROWSING & CHECKOUT
// =========================================================

function renderNearbyPrompt() {
  const nearby = state.nearbyInteraction;
  if (!nearby || state.view !== 'map' || state.tabletFocused || isAnyModalOpen()) {
    els.nearbyWrap.hidden = true;
    return;
  }

  els.nearbyWrap.hidden = false;
  if (nearby.type === 'checkout') {
    els.nearbyIcon.textContent = '✓';
    els.nearbyTitle.textContent = 'Check out at Lane 01';
    els.nearbySub.textContent = `${state.basket.length} item${state.basket.length === 1 ? '' : 's'} in your basket · Press E or click`;
  } else {
    els.nearbyIcon.textContent = '🛍';
    els.nearbyTitle.textContent = `Browse ${nearby.section.title}`;
    els.nearbySub.textContent = `${nearby.section.bayTag} · Press E or click shelf`;
  }
}

function renderBasketHUD() {
  els.hudBasketCount.textContent = String(state.basket.length);
  els.basketVisualItems.innerHTML = '';

  if (state.basket.length === 0) {
    const hint = document.createElement('div');
    hint.className = 'basket-empty-hint';
    hint.textContent = 'Cart basket empty — push to an aisle & press E to pick items';
    els.basketVisualItems.appendChild(hint);
    return;
  }

  // Render crisp illustrated physical grocery items sitting inside the wire basket!
  for (const item of state.basket.slice(0, 10)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'basket-physical-item';
    btn.setAttribute('aria-label', `${item.name} in cart basket — click to inspect`);
    btn.innerHTML = `
      <span class="basket-item-tooltip">${escapeHtml(item.name)}</span>
      ${renderBasketItemArtwork(item)}
    `;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openBasketModal();
    });
    els.basketVisualItems.appendChild(btn);
  }
}

function openShelfModal(section) {
  state.activeShelf = section;
  telemetry.log('shelf_opened', { sectionId: section.id, title: section.title });

  els.shelfModalBadge.textContent = section.bayTag.toUpperCase();
  els.shelfModalTitle.textContent = section.title;
  els.shelfModalSub.textContent = `${section.subtitle} — Click any item to drop it into your cart.`;

  renderShelfTiers(section);
  els.shelfModal.hidden = false;
  renderNearbyPrompt();
  sync3DActiveState();
}

function renderShelfTiers(section) {
  els.shelfTiersBody.innerHTML = '';

  for (const tier of section.tiers) {
    const block = document.createElement('div');
    block.className = 'shelf-tier-block';
    block.innerHTML = `
      <div class="shelf-tier-label">
        <span>${escapeHtml(tier.label)}</span>
      </div>
      <div class="shelf-products-grid"></div>
    `;

    const grid = block.querySelector('.shelf-products-grid');

    for (const prod of tier.products) {
      const prodKey = prod.catalogId || prod.id;
      const inBasket = state.basket.some((b) => b.key === prodKey);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `shelf-product-card${inBasket ? ' in-basket' : ''}`;
      card.innerHTML = `
        <div class="product-pkg-preview" style="background:${prod.accent}44">
          ${renderBasketItemArtwork(prod)}
        </div>
        <div class="product-card-name">${escapeHtml(prod.name)}</div>
        <div class="product-card-cue">${escapeHtml(prod.visualCue)} · ${escapeHtml(prod.qty)}</div>
        <div class="product-card-foot">
          <span>$${prod.price.toFixed(2)}</span>
          <span class="product-action-pill">${inBasket ? 'In cart ✓' : '+ Put in cart'}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        toggleBasketProduct(prod, section);
        renderShelfTiers(section);
      });

      grid.appendChild(card);
    }

    els.shelfTiersBody.appendChild(block);
  }
}

function toggleBasketProduct(prod, section) {
  const prodKey = prod.catalogId || prod.id;
  const existingIdx = state.basket.findIndex((b) => b.key === prodKey);
  const matchingListItem = state.items.find(
    (item) =>
      item.id === prod.catalogId ||
      item.name.toLowerCase() === prod.name.toLowerCase()
  );

  if (existingIdx >= 0) {
    state.basket.splice(existingIdx, 1);
    telemetry.log('basket_item_removed', { name: prod.name, sectionId: section.id });
    showToast(`Put ${prod.name} back on the shelf`);
  } else {
    state.basket.push({
      key: prodKey,
      catalogId: prod.catalogId || null,
      name: prod.name,
      qty: prod.qty,
      price: prod.price,
      pkgType: prod.pkgType,
      color: prod.color,
      accent: prod.accent,
      sectionTitle: section.title,
    });
    telemetry.log('basket_item_added', {
      name: prod.name,
      sectionId: section.id,
      onList: Boolean(matchingListItem),
    });

    if (state.autoTickOnPick && matchingListItem) {
      state.packedIds.add(matchingListItem.id);
      renderGroceryList();
      renderMapAndDetail();
      showToast(`Dropped ${prod.name} into cart & ticked on tablet!`);
    } else {
      showToast(`Dropped ${prod.name} into cart — tick it off on your handlebar screen`);
    }
  }

  renderBasketHUD();
  renderDemoControls();
}

function openBasketModal() {
  renderBasketModalBody();
  els.basketModal.hidden = false;
  renderNearbyPrompt();
  sync3DActiveState();
}

function renderBasketModalBody() {
  if (state.basket.length === 0) {
    els.basketModalBody.innerHTML = `
      <div class="basket-empty">
        Your shopping cart is empty.<br />
        Push your cart to an aisle or department and press <strong>E</strong> (or click the shelf) to pick up groceries.
      </div>
    `;
    return;
  }

  els.basketModalBody.innerHTML = '';
  const total = state.basket.reduce((sum, i) => sum + i.price, 0);

  for (const item of state.basket) {
    const row = document.createElement('div');
    row.className = 'basket-item-row';
    row.innerHTML = `
      <div style="display:flex; align-items:center; gap:12px;">
        <div style="transform:scale(0.72); width:46px; height:40px; display:flex; align-items:center; justify-content:center;">
          ${renderBasketItemArtwork(item)}
        </div>
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <div class="basket-item-meta">${escapeHtml(item.qty)} · Picked from ${escapeHtml(item.sectionTitle)} · $${item.price.toFixed(2)}</div>
        </div>
      </div>
      <button type="button" class="secondary-white-btn">Return to shelf</button>
    `;
    row.querySelector('button').addEventListener('click', () => {
      state.basket = state.basket.filter((b) => b.key !== item.key);
      telemetry.log('basket_item_removed', { name: item.name, source: 'basket_modal' });
      renderBasketHUD();
      renderBasketModalBody();
      renderDemoControls();
    });
    els.basketModalBody.appendChild(row);
  }

  const foot = document.createElement('div');
  foot.className = 'basket-item-row';
  foot.innerHTML = `<strong>Estimated cart total (${state.basket.length} items)</strong><strong>$${total.toFixed(2)}</strong>`;
  els.basketModalBody.appendChild(foot);
}

function openCheckoutModal() {
  const summary = telemetry.getSummary();
  const matched = [];
  const missed = [];
  const usedBasketKeys = new Set();

  for (const listItem of state.items) {
    const found = state.basket.find(
      (b) =>
        !usedBasketKeys.has(b.key) &&
        (b.catalogId === listItem.id || b.name.toLowerCase() === listItem.name.toLowerCase())
    );
    if (found) {
      usedBasketKeys.add(found.key);
      matched.push({ listItem, basketItem: found, ticked: state.packedIds.has(listItem.id) });
    } else {
      missed.push(listItem);
    }
  }

  const extras = state.basket.filter((b) => !usedBasketKeys.has(b.key));
  const totalPrice = state.basket.reduce((sum, b) => sum + b.price, 0);
  const tickedCount = state.items.filter((i) => state.packedIds.has(i.id)).length;

  telemetry.log('checkout_completed', {
    matchedCount: matched.length,
    listCount: state.items.length,
    missedCount: missed.length,
    extraCount: extras.length,
    tickedCount,
    distanceM: summary.distanceM,
    elapsedSec: summary.elapsedSec,
  });

  const mins = Math.floor(summary.elapsedSec / 60);
  const secs = summary.elapsedSec % 60;
  const timeStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

  els.checkoutModalBody.innerHTML = `
    <div class="receipt-score-grid">
      <div class="receipt-stat">
        <div class="receipt-stat-label">List Accuracy</div>
        <div class="receipt-stat-val">${matched.length}/${state.items.length}</div>
      </div>
      <div class="receipt-stat">
        <div class="receipt-stat-label">Tablet Ticked</div>
        <div class="receipt-stat-val">${tickedCount}/${state.items.length}</div>
      </div>
      <div class="receipt-stat">
        <div class="receipt-stat-label">Trip Time</div>
        <div class="receipt-stat-val">${timeStr}</div>
      </div>
      <div class="receipt-stat">
        <div class="receipt-stat-label">Cart Distance</div>
        <div class="receipt-stat-val">${summary.distanceM} m</div>
      </div>
    </div>

    <div class="receipt-section">
      <h3>Grocery List Verification</h3>
      <ul class="receipt-list">
        ${matched
          .map(
            (m) => `
          <li>
            <span>✓ <strong>${escapeHtml(m.listItem.name)}</strong> (${escapeHtml(m.basketItem.qty)})</span>
            <span class="tag-ok">${m.ticked ? 'In cart & ticked' : 'In cart (not ticked)'} · $${m.basketItem.price.toFixed(2)}</span>
          </li>`
          )
          .join('')}
        ${missed
          .map(
            (m) => `
          <li>
            <span>✕ <strong>${escapeHtml(m.name)}</strong> (${escapeHtml(m.shortLocation)})</span>
            <span class="tag-miss">Missing from cart</span>
          </li>`
          )
          .join('')}
        ${extras
          .map(
            (e) => `
          <li>
            <span>+ <strong>${escapeHtml(e.name)}</strong> (${escapeHtml(e.sectionTitle)})</span>
            <span class="tag-warn">Extra / not on list · $${e.price.toFixed(2)}</span>
          </li>`
          )
          .join('')}
      </ul>
    </div>

    <div class="receipt-section">
      <h3>Receipt Total &amp; Study Telemetry</h3>
      <ul class="receipt-list">
        <li><span>Total rung up (${state.basket.length} items)</span><strong>$${totalPrice.toFixed(2)}</strong></li>
        <li><span>Shelves browsed</span><strong>${summary.shelvesOpened}</strong></li>
        <li><span>Smart cart item taps</span><strong>${summary.selects}</strong></li>
      </ul>
    </div>

    <div class="checkout-actions-row">
      <button type="button" id="btn-checkout-json" class="secondary-white-btn">Export session JSON</button>
      <button type="button" id="btn-checkout-csv" class="secondary-white-btn">Export CSV</button>
      <button type="button" id="btn-checkout-restart" class="primary-lime-btn" style="width:auto; padding:9px 18px;">Start new trip →</button>
    </div>
  `;

  document.getElementById('btn-checkout-json').addEventListener('click', exportJSON);
  document.getElementById('btn-checkout-csv').addEventListener('click', exportCSV);
  document.getElementById('btn-checkout-restart').addEventListener('click', () => loadPreset('fresh'));

  els.checkoutModal.hidden = false;
  renderNearbyPrompt();
  sync3DActiveState();
}

function closeAllModals() {
  els.shelfModal.hidden = true;
  els.basketModal.hidden = true;
  els.checkoutModal.hidden = true;
  state.activeShelf = null;
  renderNearbyPrompt();
  sync3DActiveState();
}

function triggerNearbyInteraction(interaction = state.nearbyInteraction) {
  if (!interaction) return;
  if (interaction.type === 'checkout') {
    openCheckoutModal();
  } else if (interaction.type === 'shelf') {
    openShelfModal(interaction.section);
  }
}

function renderDemoControls() {
  els.presetButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.preset === state.preset);
  });
  els.toggleAutoTick.checked = state.autoTickOnPick;
  els.toggleMapTeleport.checked = state.allowMapTeleport;

  const s = telemetry.getSummary();
  els.telemetrySummary.textContent = `${s.distanceM}m pushed · ${s.shelvesOpened} shelves · ${state.basket.length} in cart · ${s.packs} ticked`;
}

function exportJSON() {
  downloadFile(`aisle-session-${telemetry.sessionId}.json`, telemetry.toJSON(), 'application/json');
}

function exportCSV() {
  downloadFile(`aisle-session-${telemetry.sessionId}.csv`, telemetry.toCSV(), 'text/csv');
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function updateCartRigMotion(speed = 0, turnVel = 0) {
  if (Math.abs(speed) > 0.08) {
    cartBobPhase += Math.abs(speed) * 0.045;
  }
  const bobY = Math.abs(speed) > 0.08 ? Math.sin(cartBobPhase) * 2.4 : 0;
  const swayX = Math.max(-7, Math.min(7, -turnVel * 3.2));
  els.simShell.style.setProperty('--cart-bob-y', `${bobY.toFixed(1)}px`);
  els.simShell.style.setProperty('--cart-sway-x', `${swayX.toFixed(1)}px`);
}

function init3DEngine() {
  store3d = new Store3DEngine(els.canvas3d, {
    onPoseChange: (pose) => {
      state.cartPos = { x: pose.x, y: pose.y };
      state.cartYaw = pose.yaw;
      telemetry.setDistanceM(pose.distanceM);
      updateCartRigMotion(pose.speed || 0, pose.turnVel || 0);
      if (mapRenderer) {
        mapRenderer.updateCartPose(state.cartPos, state.cartYaw);
      }
    },
    onNearbyChange: (nearby) => {
      state.nearbyInteraction = nearby;
      renderNearbyPrompt();
    },
    onSceneClick: (nearby) => {
      if (state.view === 'map' && !state.tabletFocused && !isAnyModalOpen()) {
        triggerNearbyInteraction(nearby);
      }
    },
  });
}

function bindEvents() {
  els.stepScan.addEventListener('click', () => setView('scan'));
  els.stepMap.addEventListener('click', () => setView('map'));
  els.btnScanSample.addEventListener('click', triggerScanAnimation);
  els.btnBackToScan.addEventListener('click', () => setView('scan'));
  els.btnOpenMap.addEventListener('click', () => setView('map'));
  els.btnReviewList.addEventListener('click', () => setView('review'));

  els.btnToggleFocus.addEventListener('click', () => setTabletFocused(!state.tabletFocused));
  els.btnNearbyAction.addEventListener('click', () => triggerNearbyInteraction());
  els.btnOpenBasket.addEventListener('click', openBasketModal);

  els.btnCloseShelf.addEventListener('click', closeAllModals);
  els.btnCloseBasket.addEventListener('click', closeAllModals);
  els.btnCloseCheckout.addEventListener('click', closeAllModals);

  for (const modal of [els.shelfModal, els.basketModal, els.checkoutModal]) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeAllModals();
    });
  }

  const activeSteer = { up: false, down: false, left: false, right: false };
  const updatePad = () => {
    const fwd = (activeSteer.up ? 1 : 0) - (activeSteer.down ? 1 : 0);
    const turn = (activeSteer.right ? 1 : 0) - (activeSteer.left ? 1 : 0);
    store3d?.setPadInput(fwd, turn);
  };

  els.steerButtons.forEach((btn) => {
    const dir = btn.dataset.steer;
    const press = (e) => {
      e.preventDefault();
      activeSteer[dir] = true;
      btn.classList.add('is-pressed');
      updatePad();
    };
    const release = () => {
      activeSteer[dir] = false;
      btn.classList.remove('is-pressed');
      updatePad();
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('pointercancel', release);
  });

  els.customItemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = els.customItemInput.value.trim();
    if (!raw) return;
    const lower = raw.toLowerCase();
    const existingCatalog = CATALOG.find(
      (c) => c.name.toLowerCase() === lower || c.name.toLowerCase().includes(lower)
    );
    const alreadyInList = existingCatalog && state.items.some((i) => i.id === existingCatalog.id);
    const toAdd = existingCatalog && !alreadyInList ? { ...existingCatalog } : createCustomItem(raw);
    addItemToList(toAdd);
    els.customItemInput.value = '';
  });

  window.addEventListener('keydown', (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;

    if (e.key === 'Escape' && isAnyModalOpen()) {
      e.preventDefault();
      closeAllModals();
      return;
    }

    if (e.key === 'Tab' && state.view === 'map' && !isAnyModalOpen()) {
      e.preventDefault();
      setTabletFocused(!state.tabletFocused);
      return;
    }

    if (e.key.toLowerCase() === 'e' && state.view === 'map') {
      if (!els.shelfModal.hidden) {
        e.preventDefault();
        closeAllModals();
      } else if (!state.tabletFocused && !isAnyModalOpen() && state.nearbyInteraction) {
        e.preventDefault();
        triggerNearbyInteraction();
      }
    }
  });

  els.controlsToggle.addEventListener('click', () => {
    const willOpen = els.controlsPanel.hidden;
    els.controlsPanel.hidden = !willOpen;
    els.controlsToggle.setAttribute('aria-expanded', String(willOpen));
    renderDemoControls();
  });

  els.controlsClose.addEventListener('click', () => {
    els.controlsPanel.hidden = true;
    els.controlsToggle.setAttribute('aria-expanded', 'false');
  });

  els.presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
  });

  els.toggleAutoTick.addEventListener('change', (e) => {
    state.autoTickOnPick = e.target.checked;
  });

  els.toggleMapTeleport.addEventListener('change', (e) => {
    state.allowMapTeleport = e.target.checked;
    mapRenderer?.setTeleportEnabled(state.allowMapTeleport);
  });

  els.btnResetDemo.addEventListener('click', () => loadPreset(state.preset));
  els.btnExportJson.addEventListener('click', exportJSON);
  els.btnExportCsv.addEventListener('click', exportCSV);
}

function initFromQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const preset = params.get('preset');
  const view = params.get('view');

  if (preset === 'midshop' || preset === 'large' || preset === 'fresh') {
    loadPreset(preset);
  } else {
    loadPreset('fresh');
  }

  if (view === 'map' || view === 'review' || view === 'scan') {
    setView(view);
  }
}

init3DEngine();
bindEvents();
initFromQueryParams();
