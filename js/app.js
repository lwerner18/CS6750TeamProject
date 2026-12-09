// Main application controller combining the full-screen First-Person 3D Greenway Market store,
// visible wire shopping cart basket with illustrated physical groceries,
// and the compact handlebar-mounted "aisle" Smart Cart 024 tablet

import { renderBasketItemArtwork } from './basketArt.js?v=20261208f';
import {
  DEFAULT_PAPER_NAMES,
  DEFAULT_SAMPLE_IDS,
  ENTRANCE_POS,
  LARGE_TRIP_IDS,
  getCatalogItem,
  isRoutableItem,
  matchCatalogItem,
  matchPaperList,
  searchCatalog,
} from './data.js?v=20261208f';
import { StoreMapRenderer } from './map.js?v=20261208f';
import { optimizeShoppingOrder, yawToCardinalDir } from './router.js?v=20261208f';
import { Store3DEngine } from './store3d.js?v=20261208f';
import { SessionTelemetry } from './telemetry.js?v=20261208f';

const telemetry = new SessionTelemetry();

const state = {
  view: 'scan', // 'scan' | 'review' | 'map'
  tabletFocused: true,
  paperItems: [], // Original handwritten list order shown on Scan list
  items: [],      // Route-optimized store order shown on Review & Store map
  selectedId: null,
  packedIds: new Set(),
  basket: [],
  cartPos: { ...ENTRANCE_POS },
  cartYaw: 0.08,
  isScanning: false,
  nearbyInteraction: null,
  autoTickOnPick: true,
  allowMapTeleport: false,
  preset: 'fresh',
};

// Self-heal if browser served a cached older index.html without #trip-complete-modal
function ensureTripCompleteModal() {
  if (document.getElementById('trip-complete-modal')) return;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div id="trip-complete-modal" class="sim-modal-backdrop trip-complete-backdrop" hidden role="dialog" aria-modal="true" aria-labelledby="trip-complete-title">
      <div class="sim-modal trip-complete-card">
        <div class="trip-complete-hero">
          <div class="trip-complete-check" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="28" height="28">
              <path d="M6.5 14.8l5.1 5.1 10-10.8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <span class="modal-tag">GREENWAY MARKET · TRIP COMPLETE</span>
          <h2 id="trip-complete-title" class="trip-complete-title">All items collected!</h2>
          <p id="trip-complete-sub" class="trip-complete-sub">Every item on your list is in Smart Cart 024.</p>
        </div>
        <div class="trip-complete-body">
          <div id="trip-complete-basket" class="trip-complete-basket" aria-hidden="true"></div>
          <div class="trip-complete-stats">
            <div class="trip-stat"><div class="trip-stat-label">Items grabbed</div><div id="stat-items-grabbed" class="trip-stat-val">0 / 0</div></div>
            <div class="trip-stat"><div class="trip-stat-label">Distance</div><div id="stat-distance" class="trip-stat-val">0 m</div></div>
            <div class="trip-stat"><div class="trip-stat-label">Trip time</div><div id="stat-elapsed" class="trip-stat-val">0:00</div></div>
          </div>
          <div class="trip-complete-actions">
            <button type="button" id="btn-restart-sim" class="primary-lime-btn"><span>Restart simulation</span><span aria-hidden="true">→</span></button>
            <button type="button" id="btn-shop-again-same" class="secondary-white-btn">Shop same list again</button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrapper.firstElementChild);
}

ensureTripCompleteModal();

const els = {
  simShell: document.getElementById('sim-shell'),
  canvas3d: document.getElementById('store-3d-canvas'),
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
  cartStage: document.getElementById('cart-stage'),
  handlebarMiniTablet: document.getElementById('handlebar-mini-tablet'),
  miniProgressCount: document.getElementById('mini-progress-count'),
  embeddedMiniList: document.getElementById('embedded-mini-list'),
  miniMapCart: document.getElementById('mini-map-cart'),
  miniMapTarget: document.getElementById('mini-map-target'),
  miniStopBadge: document.getElementById('mini-stop-badge'),
  miniStopName: document.getElementById('mini-stop-name'),
  miniStopLoc: document.getElementById('mini-stop-loc'),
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
  customItemForm: document.getElementById('custom-item-form'),
  customItemInput: document.getElementById('custom-item-input'),
  customItemSuggestions: document.getElementById('custom-item-suggestions'),
  btnBackToScan: document.getElementById('btn-back-to-scan'),
  btnOpenMap: document.getElementById('btn-open-map'),
  btnReviewList: document.getElementById('btn-review-list'),
  groceryList: document.getElementById('grocery-list-items'),
  mapAddItemForm: document.getElementById('map-add-item-form'),
  mapAddItemInput: document.getElementById('map-add-item-input'),
  mapAddItemSuggestions: document.getElementById('map-add-item-suggestions'),
  listFooter: document.getElementById('list-footer-summary'),
  mapContainer: document.getElementById('store-map-canvas'),
  detailCard: document.getElementById('item-detail-card'),
  // Modals
  basketModal: document.getElementById('basket-modal'),
  basketModalBody: document.getElementById('basket-modal-body'),
  btnCloseBasket: document.getElementById('btn-close-basket'),
  tripCompleteModal: document.getElementById('trip-complete-modal'),
  tripCompleteSub: document.getElementById('trip-complete-sub'),
  tripCompleteBasket: document.getElementById('trip-complete-basket'),
  statItemsGrabbed: document.getElementById('stat-items-grabbed'),
  statDistance: document.getElementById('stat-distance'),
  statElapsed: document.getElementById('stat-elapsed'),
  btnRestartSim: document.getElementById('btn-restart-sim'),
  btnShopAgainSame: document.getElementById('btn-shop-again-same'),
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
let tripCompleteTimer = null;
let shoppingStartedAt = null;
let cartBobPhase = 0;

function isAnyModalOpen() {
  return !els.basketModal.hidden || !els.tripCompleteModal.hidden;
}

function sync3DActiveState() {
  if (!store3d) return;
  const typingInInput = document.activeElement?.tagName === 'INPUT';
  const shouldDrive =
    state.view === 'map' && !state.tabletFocused && !isAnyModalOpen() && !typingInInput;
  store3d.setActive(shouldDrive);
}

function showToast(message) {
  els.shopToast.textContent = message;
  els.shopToast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.shopToast.hidden = true;
  }, 2600);
}

function toBasketEntry(item) {
  return {
    key: item.id,
    catalogId: item.id,
    name: item.name,
    qty: item.qty,
    price: item.price ?? 3.99,
    pkgType: item.pkgType || 'box',
    color: item.color || '#355c47',
    accent: item.accent || '#d3ee78',
    sectionTitle: item.shortLocation,
  };
}

function getRoutableItems(items = state.items) {
  return items.filter(isRoutableItem);
}

function getUnavailableItems(items = state.items) {
  return items.filter((i) => !isRoutableItem(i));
}

function getRemainingStops(items = state.items) {
  return getRoutableItems(items).filter((i) => !state.packedIds.has(i.id));
}

function orderItemsForDisplay(items) {
  const packed = items.filter((i) => isRoutableItem(i) && state.packedIds.has(i.id));
  const remaining = items.filter((i) => isRoutableItem(i) && !state.packedIds.has(i.id));
  const unavailable = items.filter((i) => !isRoutableItem(i));
  return [...packed, ...remaining, ...unavailable];
}

// Keep already-picked items cleanly at top and optimize all remaining stops into a zero-backtracking serpentine route
function reoptimizeRemainingItems(anchorPos = null, anchorDir = null) {
  const packed = state.items.filter((i) => isRoutableItem(i) && state.packedIds.has(i.id));
  const unpacked = state.items.filter((i) => isRoutableItem(i) && !state.packedIds.has(i.id));
  const unavailable = getUnavailableItems();
  const startPos = anchorPos || (packed.length > 0 ? state.cartPos : ENTRANCE_POS);
  const startDir =
    anchorDir !== null
      ? anchorDir
      : packed.length > 0
      ? yawToCardinalDir(state.cartYaw)
      : 0; // Facing North from Entrance
  const optimizedUnpacked = optimizeShoppingOrder(unpacked, startPos, startDir);
  state.items = [...packed, ...optimizedUnpacked, ...unavailable];
}

function loadPreset(presetName, { logReset = true } = {}) {
  state.preset = presetName;
  state.isScanning = false;
  state.packedIds = new Set();
  state.basket = [];
  closeAllModals();

  if (presetName === 'midshop') {
    const rawItems = DEFAULT_SAMPLE_IDS.map((id) => ({ ...getCatalogItem(id), available: true }));
    state.paperItems = DEFAULT_PAPER_NAMES.map((name) => ({ name }));
    state.items = optimizeShoppingOrder(rawItems, ENTRANCE_POS);
    // First two logical stops along Produce Blvd (1. Avocados, 2. Bananas) are already in cart
    state.packedIds.add('avocados');
    state.packedIds.add('bananas');
    state.basket.push(
      toBasketEntry(getCatalogItem('avocados')),
      toBasketEntry(getCatalogItem('bananas'))
    );
    state.selectedId = 'sourdough';
    state.view = 'map';
    state.tabletFocused = false;
  } else if (presetName === 'large') {
    const rawItems = LARGE_TRIP_IDS.map((id) => ({ ...getCatalogItem(id), available: true }));
    state.paperItems = rawItems.map((item) => ({ name: item.name }));
    state.items = optimizeShoppingOrder(rawItems, ENTRANCE_POS);
    state.selectedId = state.items[0].id;
    state.view = 'scan';
    state.tabletFocused = true;
  } else {
    state.paperItems = DEFAULT_PAPER_NAMES.map((name) => ({ name }));
    const matched = matchPaperList(DEFAULT_PAPER_NAMES);
    const routable = getRoutableItems(matched);
    const unavailable = getUnavailableItems(matched);
    state.items = [...optimizeShoppingOrder(routable, ENTRANCE_POS), ...unavailable];
    state.selectedId = getRoutableItems(state.items)[0]?.id || null;
    state.view = 'scan';
    state.tabletFocused = true;
  }

  if (store3d) {
    store3d.resetToEntrance();
    if (presetName === 'midshop') {
      // Position cart just past Produce P1, heading naturally toward Bakery B1
      store3d.setMapPosition(136, 118, 0.24);
    }
    const pose = store3d.getMapPose();
    state.cartPos = { x: pose.x, y: pose.y };
    state.cartYaw = pose.yaw;
    store3d.refreshNearby();
  }

  if (logReset) {
    telemetry.reset(presetName);
  }
  shoppingStartedAt = presetName === 'midshop' ? Date.now() : null;

  renderAll();
  sync3DActiveState();
}

function setView(nextView) {
  state.view = nextView;
  state.tabletFocused = nextView !== 'map';
  if (nextView === 'map' && !shoppingStartedAt) {
    shoppingStartedAt = Date.now();
  }
  telemetry.log('view_change', { view: nextView });
  renderAll();
  sync3DActiveState();
}

function setTabletFocused(focused) {
  if (state.view !== 'map') return;
  state.tabletFocused = focused;
  telemetry.log('tablet_focus_toggled', { focused });
  renderLayoutPosture();
  renderNearbyPrompt();
  scrollActiveGroceryRowIntoView(true);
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
    ? '⤡ Back to split view'
    : '⤢ Fullscreen';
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
  const source =
    state.paperItems.length > 0
      ? state.paperItems
      : state.items.map((item) => ({ name: item.name }));
  for (const item of source.slice(0, 8)) {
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
  const matchedCount = getRoutableItems().length;
  const missingCount = getUnavailableItems().length;
  els.reviewCount.textContent =
    missingCount > 0
      ? `${matchedCount} matched · ${missingCount} not in store`
      : `${matchedCount} ${matchedCount === 1 ? 'item' : 'items'} matched`;

  orderItemsForDisplay(state.items).forEach((item, idx) => {
    const available = isRoutableItem(item);
    const suggestions = available
      ? []
      : searchCatalog(item.name.split(/\s+/)[0] || item.name, {
          excludeIds: state.items.map((i) => i.id),
          limit: 2,
        });

    const row = document.createElement('div');
    row.className = `review-item-row${available ? '' : ' is-unavailable'}`;
    row.innerHTML = `
      <span class="item-index-badge">${idx + 1}</span>
      <div class="review-item-info">
        <div class="review-item-name">${escapeHtml(item.name)}</div>
        <div class="review-item-meta">${
          available
            ? `${escapeHtml(item.qty)} · ${escapeHtml(item.shortLocation)} · ${escapeHtml(item.shelfDetail)}`
            : 'No match in Greenway Market · Remove or pick a substitute'
        }</div>
        ${
          !available && suggestions.length
            ? `<div class="review-subs">${suggestions
                .map(
                  (s) =>
                    `<button type="button" class="review-sub-chip" data-sub-id="${escapeHtml(s.id)}">Replace with ${escapeHtml(s.name)}</button>`
                )
                .join('')}</div>`
            : ''
        }
      </div>
      <span class="review-match-pill${available ? '' : ' is-missing'}">${available ? 'Matched' : 'Not in store'}</span>
      <button type="button" class="review-remove-btn" aria-label="Remove ${escapeHtml(item.name)}">×</button>
    `;
    row.querySelector('.review-remove-btn').addEventListener('click', () => removeItemFromList(item.id));
    row.querySelectorAll('[data-sub-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = suggestions.find((s) => s.id === btn.dataset.subId);
        if (!sub) return;
        replaceUnavailableItem(item.id, sub);
      });
    });
    els.reviewList.appendChild(row);
  });

  els.btnOpenMap.disabled = getRoutableItems().length === 0;
}

function resolveAndAddItemName(rawName, source = 'review') {
  const raw = String(rawName || '').trim();
  if (!raw) return false;

  const exactOrAlias = matchCatalogItem(raw);
  const fuzzy = exactOrAlias ? [] : searchCatalog(raw, { excludeIds: state.items.map((i) => i.id), limit: 1 });
  const catalogHit = exactOrAlias || fuzzy[0] || null;

  if (!catalogHit) {
    showToast(`“${raw}” isn’t carried at Greenway Market — pick a catalog item`);
    return false;
  }

  if (state.items.some((i) => i.id === catalogHit.id)) {
    if (isRoutableItem(catalogHit)) selectItem(catalogHit.id, source);
    showToast(`${catalogHit.name} is already on your list (${catalogHit.shortLocation})`);
    return false;
  }

  addItemToList({ ...catalogHit, available: true }, source);
  return true;
}

function addItemToList(item, source = 'review') {
  if (state.items.some((i) => i.id === item.id)) return;
  clearTimeout(tripCompleteTimer);
  state.items.push({ ...item, available: item.available !== false });

  // When adding mid-trip on Store Map, slot it smoothly into your route from your current cart position & heading!
  if (state.view === 'map') {
    reoptimizeRemainingItems(state.cartPos, yawToCardinalDir(state.cartYaw));
  } else {
    reoptimizeRemainingItems();
  }

  const firstUnpacked = getRemainingStops()[0];
  if (!state.selectedId || !isRoutableItem(state.items.find((i) => i.id === state.selectedId)) || state.packedIds.has(state.selectedId)) {
    state.selectedId = firstUnpacked?.id || getRoutableItems()[0]?.id || null;
  } else if (firstUnpacked?.id === item.id) {
    state.selectedId = item.id;
  }

  telemetry.log('list_item_added', {
    itemId: item.id,
    name: item.name,
    location: item.shortLocation,
    source,
  });
  store3d?.refreshNearby();
  renderAll();

  if (source === 'map' || source === 'review') {
    const newIdx = state.items.findIndex((i) => i.id === item.id);
    showToast(`Added ${item.name} (#${newIdx + 1} · ${item.shortLocation})`);
  }
}

function replaceUnavailableItem(unavailableId, substitute) {
  const idx = state.items.findIndex((i) => i.id === unavailableId);
  if (idx < 0) return;
  if (state.items.some((i) => i.id === substitute.id)) {
    removeItemFromList(unavailableId);
    selectItem(substitute.id, 'substitute');
    showToast(`${substitute.name} is already on your list`);
    return;
  }
  state.items.splice(idx, 1);
  addItemToList({ ...substitute, available: true }, 'substitute');
  telemetry.log('unavailable_replaced', {
    from: unavailableId,
    to: substitute.id,
    name: substitute.name,
  });
}

function removeItemFromList(itemId) {
  const removed = state.items.find((i) => i.id === itemId);
  state.items = state.items.filter((i) => i.id !== itemId);
  state.packedIds.delete(itemId);
  if (state.view === 'map') {
    reoptimizeRemainingItems(state.cartPos, yawToCardinalDir(state.cartYaw));
  } else {
    reoptimizeRemainingItems();
  }
  if (state.selectedId === itemId) {
    const nextUnpacked = getRemainingStops()[0];
    state.selectedId = nextUnpacked?.id || getRoutableItems()[0]?.id || null;
  }
  if (removed) telemetry.log('list_item_removed', { itemId, name: removed.name });
  store3d?.refreshNearby();
  renderAll();
}

function renderGroceryList() {
  const prevScrollTop = els.groceryList.scrollTop;
  els.groceryList.innerHTML = '';
  let selectedRowEl = null;
  const displayItems = orderItemsForDisplay(state.items);

  displayItems.forEach((item, idx) => {
    const available = isRoutableItem(item);
    const isSelected = available && state.selectedId === item.id;
    const isPacked = available && state.packedIds.has(item.id);

    const row = document.createElement('div');
    row.className = `grocery-row${isSelected ? ' is-selected' : ''}${isPacked ? ' is-packed' : ''}${available ? '' : ' is-unavailable'}`;
    row.setAttribute('role', 'button');
    row.setAttribute('tabindex', '0');

    row.innerHTML = `
      <span class="item-index-badge${isSelected ? ' is-selected' : ''}${available ? '' : ' is-missing'}">${available ? idx + 1 : '!'}</span>
      <div class="grocery-row-text">
        <div class="grocery-row-name">${escapeHtml(item.name)}</div>
        <div class="grocery-row-meta">${
          available
            ? `${escapeHtml(item.qty)} · ${escapeHtml(item.shortLocation)}`
            : 'Not in this store · Remove to continue'
        }</div>
      </div>
      ${
        available
          ? `<button
        type="button"
        class="grocery-check-btn${isPacked ? ' is-checked' : ''}"
        aria-label="${isPacked ? 'Uncheck' : 'Check'} ${escapeHtml(item.name)}"
        aria-pressed="${String(isPacked)}"
      >
        ${isPacked ? '<svg viewBox="0 0 14 14" width="10" height="10" aria-hidden="true"><path d="M2.5 7.3L5.6 10.3L11.5 3.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}
      </button>`
          : `<button type="button" class="grocery-remove-unavailable" aria-label="Remove ${escapeHtml(item.name)}">Remove</button>`
      }
    `;

    row.addEventListener('click', (e) => {
      if (e.target.closest('.grocery-check-btn') || e.target.closest('.grocery-remove-unavailable')) return;
      if (!available) {
        showToast(`${item.name} isn’t carried here — remove it or pick a substitute on Review`);
        return;
      }
      selectItem(item.id, 'list');
    });

    const checkBtn = row.querySelector('.grocery-check-btn');
    checkBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePackItem(item.id);
    });

    row.querySelector('.grocery-remove-unavailable')?.addEventListener('click', (e) => {
      e.stopPropagation();
      removeItemFromList(item.id);
      showToast(`Removed ${item.name} (not carried at Greenway Market)`);
    });

    if (isSelected) {
      selectedRowEl = row;
    }

    els.groceryList.appendChild(row);
  });

  // Restore previous scroll offset before smoothly scrolling to keep the active & upcoming items visible
  els.groceryList.scrollTop = prevScrollTop;
  scrollActiveGroceryRowIntoView(false, selectedRowEl);

  const routable = getRoutableItems();
  const packedCount = routable.filter((i) => state.packedIds.has(i.id)).length;
  const totalCount = routable.length;
  const missingCount = getUnavailableItems().length;
  const missingNote = missingCount > 0 ? ` · ${missingCount} not in store` : '';
  els.listFooter.innerHTML =
    totalCount > 0 && packedCount === totalCount
      ? `<strong>${packedCount}</strong> of ${totalCount} in cart · All done!${missingNote}`
      : `<strong>${packedCount}</strong> of ${totalCount} in cart · Tick again to undo${missingNote}`;
}

function scrollActiveGroceryRowIntoView(instant = false, rowOverride = null) {
  requestAnimationFrame(() => {
    const container = els.groceryList;
    if (!container || container.clientHeight === 0) return;

    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    if (maxScroll === 0) return;

    const activeRow =
      rowOverride ||
      container.querySelector('.grocery-row.is-selected') ||
      container.querySelector('.grocery-row:not(.is-packed)');

    if (!activeRow) {
      // All items checked off: gently keep the end of the list visible
      container.scrollTo({ top: maxScroll, behavior: instant ? 'auto' : 'smooth' });
      return;
    }

    // Keep 1 completed item above the active row for context while revealing upcoming items below
    const contextAbove = activeRow.offsetHeight + 4;
    const idealTop = Math.min(maxScroll, Math.max(0, activeRow.offsetTop - contextAbove));

    container.scrollTo({
      top: idealTop,
      behavior: instant ? 'auto' : 'smooth',
    });
  });
}

function selectItem(itemId, source = 'list') {
  const item = state.items.find((i) => i.id === itemId);
  if (!item || !isRoutableItem(item)) return;
  state.selectedId = itemId;
  telemetry.log('item_selected', { itemId, name: item.name, source });
  store3d?.refreshNearby();
  renderGroceryList();
  renderMapAndDetail();
  renderDemoControls();
}

function togglePackItem(itemId) {
  const item = state.items.find((i) => i.id === itemId);
  if (!item || !isRoutableItem(item)) return;

  const willPack = !state.packedIds.has(itemId);
  if (willPack) {
    state.packedIds.add(itemId);
    telemetry.log('item_packed', { itemId, name: item.name, packedCount: state.packedIds.size });
  } else {
    state.packedIds.delete(itemId);
    telemetry.log('item_unpacked', { itemId, name: item.name, packedCount: state.packedIds.size });
  }

  const remainingUnpacked = getRemainingStops();
  if (remainingUnpacked.length === 0 && getRoutableItems().length > 0) {
    state.selectedId = null;
    showToast('All store items on your list are in the cart!');
    scheduleTripComplete();
  } else {
    clearTimeout(tripCompleteTimer);
    if (willPack && state.selectedId === itemId) {
      state.selectedId = remainingUnpacked[0].id;
    } else if (!willPack && !state.selectedId) {
      state.selectedId = itemId;
    }
  }

  renderGroceryList();
  renderMapAndDetail();
  renderDemoControls();
}

function getMapRenderState() {
  return {
    items: getRoutableItems(),
    selectedId: state.selectedId,
    packedIds: state.packedIds,
    cartPos: state.cartPos,
    cartYaw: state.cartYaw,
  };
}

function updateHandlebarMiniCartDot() {
  if (!els.miniMapCart) return;
  els.miniMapCart.setAttribute('cx', state.cartPos.x.toFixed(1));
  els.miniMapCart.setAttribute('cy', state.cartPos.y.toFixed(1));
}

function renderHandlebarMiniTablet() {
  if (!els.miniProgressCount || !els.miniStopBadge || !els.miniStopName || !els.miniStopLoc) return;

  const routable = getRoutableItems();
  const total = routable.length;
  const packed = routable.filter((i) => state.packedIds.has(i.id)).length;
  els.miniProgressCount.textContent = `${packed}/${total}`;
  updateHandlebarMiniCartDot();

  // Render live 3-item miniature landscape list matching the active scroll position
  if (els.embeddedMiniList) {
    const activeIdx = Math.max(
      0,
      routable.findIndex((i) => i.id === state.selectedId || !state.packedIds.has(i.id))
    );
    const startIdx = Math.max(0, Math.min(activeIdx - 1, Math.max(0, routable.length - 3)));
    const visibleSlice = routable.slice(startIdx, startIdx + 3);
    els.embeddedMiniList.innerHTML = visibleSlice
      .map((it, offset) => {
        const realIdx = startIdx + offset;
        const isSel = it.id === state.selectedId;
        const isDone = state.packedIds.has(it.id);
        return `
          <span class="emb-list-row${isSel ? ' is-sel' : ''}${isDone ? ' is-done' : ''}">
            <span class="emb-list-num">${isDone ? '✓' : realIdx + 1}</span>
            <span class="emb-list-name">${escapeHtml(it.name)}</span>
          </span>
        `;
      })
      .join('');
  }

  if (total > 0 && packed === total) {
    els.miniStopBadge.textContent = '✓';
    els.miniStopName.textContent = 'All collected';
    els.miniStopLoc.textContent = 'Trip complete';
    if (els.miniMapTarget) els.miniMapTarget.setAttribute('opacity', '0');
    return;
  }

  const idx = routable.findIndex((i) => i.id === state.selectedId);
  const item = idx >= 0 ? routable[idx] : routable.find((i) => !state.packedIds.has(i.id)) || routable[0];
  if (!item) {
    els.miniStopBadge.textContent = '–';
    els.miniStopName.textContent = 'No items';
    els.miniStopLoc.textContent = 'Add items';
    if (els.miniMapTarget) els.miniMapTarget.setAttribute('opacity', '0');
    return;
  }

  const displayIdx = routable.findIndex((i) => i.id === item.id);
  els.miniStopBadge.textContent = String(displayIdx >= 0 ? displayIdx + 1 : 1);
  els.miniStopName.textContent = item.name;
  els.miniStopLoc.textContent = item.shortLocation;
  if (els.miniMapTarget) {
    els.miniMapTarget.setAttribute('opacity', '1');
    els.miniMapTarget.setAttribute('cx', String(item.pin?.x ?? item.accessPoint.x));
    els.miniMapTarget.setAttribute('cy', String(item.pin?.y ?? item.accessPoint.y));
  }
}

function renderMapAndDetail() {
  if (!mapRenderer) {
    mapRenderer = new StoreMapRenderer(els.mapContainer, {
      onPinSelect: (itemId) => selectItem(itemId, 'map_pin'),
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
  renderHandlebarMiniTablet();
}

function renderDetailBanner() {
  const routable = getRoutableItems();
  const allPacked =
    routable.length > 0 && routable.every((i) => state.packedIds.has(i.id));
  if (allPacked && !state.selectedId) {
    els.detailCard.innerHTML = `
      <div class="detail-badge" aria-hidden="true">✓</div>
      <div class="detail-primary">
        <div class="detail-title">List complete</div>
        <div class="detail-sub">${routable.length} of ${routable.length} store items in your cart</div>
      </div>
      <div class="detail-divider" aria-hidden="true"></div>
      <div class="detail-col">
        <div class="detail-label">STATUS</div>
        <div class="detail-value">All items collected</div>
      </div>
      <div class="detail-col detail-col-look">
        <div class="detail-label">TIP</div>
        <div class="detail-look-value">Tap any item to revisit</div>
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
// DIRECT 1-CLICK / PRESS-E ADD TO CART + WIRE BASKET VIEW
// =========================================================

function renderNearbyPrompt() {
  const nearby = state.nearbyInteraction;
  if (!nearby || nearby.type !== 'item' || state.view !== 'map' || state.tabletFocused || isAnyModalOpen()) {
    els.nearbyWrap.hidden = true;
    return;
  }

  const item = nearby.item;
  els.nearbyWrap.hidden = false;
  els.nearbyIcon.innerHTML = renderBasketItemArtwork(item);
  els.nearbyTitle.textContent = `Add ${item.name} to cart`;
  els.nearbySub.textContent = `${item.shortLocation} · ${item.shelfDetail} · Click or press E`;
}

function addNearbyItemToCart(item) {
  if (!item || state.basket.some((b) => b.key === item.id)) return;

  state.basket.push(toBasketEntry(item));
  telemetry.log('basket_item_added', {
    itemId: item.id,
    name: item.name,
    location: item.shortLocation,
  });

  if (state.autoTickOnPick) {
    state.packedIds.add(item.id);
    telemetry.log('item_packed', { itemId: item.id, name: item.name, packedCount: state.packedIds.size, auto: true });

    const pickedOutOfOrder = state.selectedId !== item.id;
    if (pickedOutOfOrder) {
      // Dynamically re-optimize all remaining stops from current cart pose & heading so you never backtrack!
      reoptimizeRemainingItems(state.cartPos, yawToCardinalDir(state.cartYaw));
    }

    const remainingUnpacked = getRemainingStops();
    if (remainingUnpacked.length === 0 && getRoutableItems().length > 0) {
      state.selectedId = null;
      showToast(`Added ${item.name} — all store items collected!`);
      scheduleTripComplete();
    } else {
      const nextStop = remainingUnpacked[0];
      state.selectedId = nextStop.id;
      showToast(`Added ${item.name} to cart — next up: ${nextStop.name}`);
    }
    renderGroceryList();
    renderMapAndDetail();
  } else {
    showToast(`Added ${item.name} to cart — tick its box on your cart screen`);
  }

  renderBasketHUD();
  store3d?.refreshNearby();
  renderNearbyPrompt();
  renderDemoControls();
}

function renderBasketHUD() {
  els.basketVisualItems.innerHTML = '';

  if (state.basket.length === 0) {
    return;
  }

  const leftWing = document.createElement('div');
  leftWing.className = 'basket-wing basket-wing-left';

  const rightWing = document.createElement('div');
  rightWing.className = 'basket-wing basket-wing-right';

  state.basket.slice(0, 8).forEach((item, idx) => {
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
    if (idx % 2 === 0) {
      leftWing.appendChild(btn);
    } else {
      rightWing.appendChild(btn);
    }
  });

  els.basketVisualItems.appendChild(leftWing);
  els.basketVisualItems.appendChild(rightWing);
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
        Push your cart to an item on your map and press <strong>E</strong> (or click) to drop it in.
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
          <div class="basket-item-meta">${escapeHtml(item.qty)} · ${escapeHtml(item.sectionTitle)} · $${item.price.toFixed(2)}</div>
        </div>
      </div>
      <button type="button" class="secondary-white-btn">Remove</button>
    `;
    row.querySelector('button').addEventListener('click', () => {
      state.basket = state.basket.filter((b) => b.key !== item.key);
      if (state.autoTickOnPick) {
        state.packedIds.delete(item.key);
        if (!state.selectedId) state.selectedId = item.key;
      }
      telemetry.log('basket_item_removed', { name: item.name, source: 'basket_modal' });
      renderBasketHUD();
      renderBasketModalBody();
      renderGroceryList();
      renderMapAndDetail();
      store3d?.refreshNearby();
      renderDemoControls();
    });
    els.basketModalBody.appendChild(row);
  }

  const foot = document.createElement('div');
  foot.className = 'basket-item-row';
  foot.innerHTML = `<strong>Estimated cart total (${state.basket.length} items)</strong><strong>$${total.toFixed(2)}</strong>`;
  els.basketModalBody.appendChild(foot);
}

function formatDuration(totalSec) {
  const sec = Math.max(0, Math.round(totalSec));
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function scheduleTripComplete() {
  clearTimeout(tripCompleteTimer);
  tripCompleteTimer = setTimeout(() => {
    const routable = getRoutableItems();
    const allCollected =
      routable.length > 0 && routable.every((i) => state.packedIds.has(i.id));
    if (allCollected) {
      // Drop unavailable leftovers before ending — they were never shoppable
      if (getUnavailableItems().length > 0) {
        state.items = routable;
      }
      openTripCompleteModal();
    }
  }, 520);
}

function openTripCompleteModal() {
  clearTimeout(toastTimer);
  els.shopToast.hidden = true;
  els.basketModal.hidden = true;

  const summary = telemetry.getSummary();
  const shoppingSec = shoppingStartedAt
    ? Math.max(1, Math.round((Date.now() - shoppingStartedAt) / 1000))
    : summary.elapsedSec;
  const collected = getRoutableItems();
  const totalCount = collected.length;

  els.tripCompleteSub.textContent = `All ${totalCount} ${totalCount === 1 ? 'item' : 'items'} on your list are in Smart Cart 024.`;
  els.statItemsGrabbed.textContent = `${totalCount} / ${totalCount}`;
  els.statDistance.textContent = `${Math.round(summary.distanceM)} m`;
  els.statElapsed.textContent = formatDuration(shoppingSec);

  els.tripCompleteBasket.innerHTML = '';
  collected.slice(0, 12).forEach((item) => {
    const slot = document.createElement('div');
    slot.className = 'trip-complete-basket-item';
    slot.title = item.name;
    slot.innerHTML = renderBasketItemArtwork(item);
    els.tripCompleteBasket.appendChild(slot);
  });

  telemetry.log('simulation_completed', {
    itemCount: totalCount,
    distanceM: summary.distanceM,
    shoppingSec,
  });

  els.tripCompleteModal.hidden = false;
  renderNearbyPrompt();
  renderDemoControls();
  sync3DActiveState();
}

function restartSameList() {
  clearTimeout(tripCompleteTimer);
  state.packedIds = new Set();
  state.basket = [];
  const routable = getRoutableItems().map((item) => ({ ...item, available: true }));
  const unavailable = getUnavailableItems();
  state.items = [...optimizeShoppingOrder(routable, ENTRANCE_POS, 0), ...unavailable];
  state.selectedId = getRoutableItems()[0]?.id ?? null;
  state.view = 'map';
  state.tabletFocused = false;
  closeAllModals();

  if (store3d) {
    store3d.resetToEntrance();
    const pose = store3d.getMapPose();
    state.cartPos = { x: pose.x, y: pose.y };
    state.cartYaw = pose.yaw;
    store3d.refreshNearby();
  }

  telemetry.reset(state.preset);
  shoppingStartedAt = Date.now();
  renderAll();
  sync3DActiveState();
}

function closeAllModals() {
  clearTimeout(tripCompleteTimer);
  els.basketModal.hidden = true;
  els.tripCompleteModal.hidden = true;
  renderNearbyPrompt();
  sync3DActiveState();
}

function triggerNearbyInteraction(interaction = state.nearbyInteraction) {
  if (!interaction || interaction.type !== 'item') return;
  addNearbyItemToCart(interaction.item);
}

function renderDemoControls() {
  els.presetButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.preset === state.preset);
  });
  els.toggleAutoTick.checked = state.autoTickOnPick;
  els.toggleMapTeleport.checked = state.allowMapTeleport;

  const s = telemetry.getSummary();
  els.telemetrySummary.textContent = `${s.distanceM}m pushed · ${state.basket.length} in cart · ${s.packs} ticked · ${s.selects} screen taps`;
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

function attachCatalogTypeahead({ form, input, menu, source, onSettled = null }) {
  if (!form || !input || !menu) return;

  let activeIndex = -1;
  let results = [];

  const hideMenu = () => {
    menu.hidden = true;
    menu.innerHTML = '';
    activeIndex = -1;
    results = [];
    input.setAttribute('aria-expanded', 'false');
  };

  const renderMenu = () => {
    menu.innerHTML = '';
    if (!results.length) {
      if (input.value.trim()) {
        menu.innerHTML = `<div class="typeahead-empty">No match in Greenway Market</div>`;
        menu.hidden = false;
        input.setAttribute('aria-expanded', 'true');
      } else {
        hideMenu();
      }
      return;
    }

    results.forEach((item, idx) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = `typeahead-option${idx === activeIndex ? ' is-active' : ''}`;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', String(idx === activeIndex));
      option.innerHTML = `
        <span class="typeahead-option-name">${escapeHtml(item.name)}</span>
        <span class="typeahead-option-meta">${escapeHtml(item.shortLocation)}</span>
      `;
      option.addEventListener('mousedown', (e) => {
        e.preventDefault();
        commitItem(item);
      });
      menu.appendChild(option);
    });
    menu.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };

  const refresh = () => {
    results = searchCatalog(input.value, {
      excludeIds: state.items.map((i) => i.id),
      limit: 6,
    });
    activeIndex = results.length ? 0 : -1;
    renderMenu();
  };

  const commitItem = (item) => {
    hideMenu();
    input.value = '';
    addItemToList({ ...item, available: true }, source);
    onSettled?.();
  };

  const commitFromInput = () => {
    const ok = resolveAndAddItemName(input.value, source);
    if (ok) {
      hideMenu();
      input.value = '';
      onSettled?.();
    } else {
      refresh();
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (activeIndex >= 0 && results[activeIndex]) {
      commitItem(results[activeIndex]);
    } else {
      commitFromInput();
    }
  });

  input.addEventListener('input', refresh);
  input.addEventListener('focus', refresh);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      if (!results.length) return;
      e.preventDefault();
      activeIndex = (activeIndex + 1) % results.length;
      renderMenu();
    } else if (e.key === 'ArrowUp') {
      if (!results.length) return;
      e.preventDefault();
      activeIndex = (activeIndex - 1 + results.length) % results.length;
      renderMenu();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      hideMenu();
      input.blur();
    }
  });

  input.addEventListener('blur', () => {
    setTimeout(hideMenu, 120);
  });
}

function updateCartRigMotion(speed = 0, turnVel = 0) {
  if (Math.abs(speed) > 0.08) {
    cartBobPhase += Math.min(Math.abs(speed), 4.6) * 0.035;
  }
  const bobY = Math.abs(speed) > 0.08 ? Math.sin(cartBobPhase) * 2.0 : 0;
  const swayX = Math.max(-6, Math.min(6, -turnVel * 2.6));
  els.simShell.style.setProperty('--cart-bob-y', `${bobY.toFixed(1)}px`);
  els.simShell.style.setProperty('--cart-sway-x', `${swayX.toFixed(1)}px`);
}

function init3DEngine() {
  store3d = new Store3DEngine(els.canvas3d, {
    getCandidateItems: () =>
      getRoutableItems().filter((item) => !state.basket.some((b) => b.key === item.id)),
    getSelectedId: () => state.selectedId,
    onPoseChange: (pose) => {
      state.cartPos = { x: pose.x, y: pose.y };
      state.cartYaw = pose.yaw;
      telemetry.setDistanceM(pose.distanceM);
      updateCartRigMotion(pose.speed || 0, pose.turnVel || 0);
      if (mapRenderer) {
        mapRenderer.updateCartPose(state.cartPos, state.cartYaw);
      }
      updateHandlebarMiniCartDot();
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

  els.handlebarMiniTablet?.addEventListener('click', () => {
    if (!els.cartStage) return;
    els.cartStage.classList.remove('is-linked-pulse');
    void els.cartStage.offsetWidth;
    els.cartStage.classList.add('is-linked-pulse');
    showToast('Enlarged landscape handlebar screen is shown below for readability');
  });

  els.btnCloseBasket.addEventListener('click', closeAllModals);
  els.basketModal.addEventListener('click', (e) => {
    if (e.target === els.basketModal) closeAllModals();
  });

  els.btnRestartSim.addEventListener('click', () => {
    loadPreset(state.preset === 'large' ? 'large' : 'fresh');
  });
  els.btnShopAgainSame.addEventListener('click', restartSameList);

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

  attachCatalogTypeahead({
    form: els.customItemForm,
    input: els.customItemInput,
    menu: els.customItemSuggestions,
    source: 'review',
  });

  attachCatalogTypeahead({
    form: els.mapAddItemForm,
    input: els.mapAddItemInput,
    menu: els.mapAddItemSuggestions,
    source: 'map',
    onSettled: () => {
      els.mapAddItemInput?.blur();
      sync3DActiveState();
    },
  });

  els.mapAddItemInput?.addEventListener('focus', () => {
    sync3DActiveState();
  });

  els.mapAddItemInput?.addEventListener('blur', () => {
    // Delay so suggestion mousedown can fire first
    setTimeout(() => sync3DActiveState(), 120);
  });

  window.addEventListener('keydown', (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;

    if (e.key === 'Escape' && !els.basketModal.hidden) {
      e.preventDefault();
      els.basketModal.hidden = true;
      renderNearbyPrompt();
      sync3DActiveState();
      return;
    }

    if (e.key === 'Tab' && state.view === 'map' && !isAnyModalOpen()) {
      e.preventDefault();
      setTabletFocused(!state.tabletFocused);
      return;
    }

    if (e.key.toLowerCase() === 'e' && state.view === 'map' && !state.tabletFocused && !isAnyModalOpen()) {
      if (state.nearbyInteraction) {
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
