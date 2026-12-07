// Main application controller for the "aisle" Smart Cart browser simulation
import {
  CATALOG,
  CHECKOUT_POS,
  DEFAULT_SAMPLE_IDS,
  ENTRANCE_POS,
  LARGE_TRIP_IDS,
  createCustomItem,
  getCatalogItem,
} from './data.js';
import { StoreMapRenderer } from './map.js';
import { SessionTelemetry } from './telemetry.js';

const telemetry = new SessionTelemetry();

const state = {
  view: 'scan', // 'scan' | 'review' | 'map'
  items: [],
  selectedId: null,
  packedIds: new Set(),
  cartPos: { ...ENTRANCE_POS },
  routeToCheckout: false,
  isScanning: false,
  autoMoveCart: true,
  showHardwareFrame: true,
  preset: 'fresh',
};

// DOM references
const els = {
  stage: document.getElementById('cart-stage'),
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
  // Demo controls outside hardware bezel
  controlsToggle: document.getElementById('demo-controls-toggle'),
  controlsPanel: document.getElementById('demo-controls-panel'),
  controlsClose: document.getElementById('demo-controls-close'),
  presetButtons: document.querySelectorAll('[data-preset]'),
  toggleAutoMove: document.getElementById('toggle-auto-move'),
  toggleHardware: document.getElementById('toggle-hardware'),
  btnResetDemo: document.getElementById('btn-reset-demo'),
  btnExportJson: document.getElementById('btn-export-json'),
  btnExportCsv: document.getElementById('btn-export-csv'),
  telemetrySummary: document.getElementById('telemetry-summary'),
};

let mapRenderer = null;

function loadPreset(presetName, { logReset = true } = {}) {
  state.preset = presetName;
  state.isScanning = false;
  state.routeToCheckout = false;
  state.cartPos = { ...ENTRANCE_POS };
  state.packedIds = new Set();

  if (presetName === 'midshop') {
    // Matches the exact Store Map screenshot state (2 of 6 packed, Bananas selected)
    state.items = DEFAULT_SAMPLE_IDS.map((id) => ({ ...getCatalogItem(id) }));
    state.packedIds.add('bananas');
    state.packedIds.add('avocados');
    state.selectedId = 'bananas';
    state.view = 'map';
  } else if (presetName === 'large') {
    state.items = LARGE_TRIP_IDS.map((id) => ({ ...getCatalogItem(id) }));
    state.selectedId = state.items[0].id;
    state.view = 'scan';
  } else {
    // Default fresh end-to-end demo starting at Scan list
    state.items = DEFAULT_SAMPLE_IDS.map((id) => ({ ...getCatalogItem(id) }));
    state.selectedId = state.items[0].id;
    state.view = 'scan';
  }

  if (logReset) {
    telemetry.reset(presetName);
  }

  renderAll();
}

function setView(nextView) {
  if (state.view === nextView) return;
  state.view = nextView;
  telemetry.log('view_change', { view: nextView });
  renderAll();
}

function renderAll() {
  renderTopSteps();
  renderVisibleScreen();
  renderPaperList();
  renderReviewScreen();
  renderGroceryList();
  renderMapAndDetail();
  renderDemoControls();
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
  els.stage.classList.toggle('is-frameless', !state.showHardwareFrame);
}

function renderPaperList() {
  els.paperList.innerHTML = '';
  const visibleItems = state.items.slice(0, 8);
  for (const item of visibleItems) {
    const li = document.createElement('li');
    li.className = 'paper-list-row';
    li.dataset.itemId = item.id;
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
    setTimeout(() => {
      row.classList.add('is-matched');
    }, 150 + idx * 110);
  });

  const totalDelay = 350 + rows.length * 110 + 260;
  setTimeout(() => {
    els.scannerStatus.textContent = `Matched ${state.items.length} items to Greenway Market`;
  }, totalDelay - 220);

  setTimeout(() => {
    state.isScanning = false;
    els.scannerViewfinder.classList.remove('is-scanning');
    els.btnScanSample.disabled = false;
    els.scannerStatus.textContent = 'Position your paper list inside the guide';
    setView('review');
  }, totalDelay + 240);
}

function renderReviewScreen() {
  if (!els.reviewList) return;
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
      <button type="button" class="review-remove-btn" aria-label="Remove ${escapeHtml(item.name)}" title="Remove item">×</button>
    `;
    row.querySelector('.review-remove-btn').addEventListener('click', () => {
      removeItemFromList(item.id);
    });
    els.reviewList.appendChild(row);
  });

  // Render quick-add catalog suggestions not already in the list
  const existingIds = new Set(state.items.map((i) => i.id));
  const suggestions = CATALOG.filter((c) => !existingIds.has(c.id)).slice(0, 8);
  els.catalogChips.innerHTML = '';

  for (const sug of suggestions) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'catalog-chip';
    chip.innerHTML = `<span class="chip-plus">+</span> ${escapeHtml(sug.name)} <span class="chip-loc">${escapeHtml(sug.shortLocation)}</span>`;
    chip.addEventListener('click', () => {
      addItemToList({ ...sug });
    });
    els.catalogChips.appendChild(chip);
  }

  els.btnOpenMap.disabled = state.items.length === 0;
}

function addItemToList(item) {
  if (state.items.some((i) => i.id === item.id)) return;
  state.items.push(item);
  if (!state.selectedId) {
    state.selectedId = item.id;
  }
  state.routeToCheckout = false;
  telemetry.log('list_item_added', { itemId: item.id, name: item.name, location: item.shortLocation });
  renderAll();
}

function removeItemFromList(itemId) {
  const removed = state.items.find((i) => i.id === itemId);
  state.items = state.items.filter((i) => i.id !== itemId);
  state.packedIds.delete(itemId);
  if (state.selectedId === itemId) {
    state.selectedId = state.items[0]?.id || null;
  }
  if (removed) {
    telemetry.log('list_item_removed', { itemId, name: removed.name });
  }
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
    row.setAttribute('aria-pressed', String(isSelected));

    row.innerHTML = `
      <span class="item-index-badge${isSelected ? ' is-selected' : ''}">${idx + 1}</span>
      <div class="grocery-row-text">
        <div class="grocery-row-name">${escapeHtml(item.name)}</div>
        <div class="grocery-row-meta">${escapeHtml(item.qty)} · ${escapeHtml(item.shortLocation)}</div>
      </div>
      <button
        type="button"
        class="grocery-check-btn${isPacked ? ' is-checked' : ''}"
        aria-label="${isPacked ? 'Remove ' + escapeHtml(item.name) + ' from cart' : 'Mark ' + escapeHtml(item.name) + ' in cart'}"
        aria-pressed="${String(isPacked)}"
      >
        ${isPacked ? '<svg viewBox="0 0 14 14" width="12" height="12" aria-hidden="true"><path d="M2.5 7.3L5.6 10.3L11.5 3.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}
      </button>
    `;

    row.addEventListener('click', (e) => {
      if (e.target.closest('.grocery-check-btn')) return;
      selectItem(item.id, 'list');
    });

    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        selectItem(item.id, 'keyboard');
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePackItem(item.id);
      }
    });

    row.querySelector('.grocery-check-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      togglePackItem(item.id);
    });

    els.groceryList.appendChild(row);
  });

  const packedCount = state.items.filter((i) => state.packedIds.has(i.id)).length;
  const totalCount = state.items.length;

  if (totalCount > 0 && packedCount === totalCount) {
    els.listFooter.innerHTML = `<strong>${packedCount}</strong> of ${totalCount} in cart · All done!`;
  } else {
    els.listFooter.innerHTML = `<strong>${packedCount}</strong> of ${totalCount} in cart · Tick again to undo`;
  }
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

  // Keep user oriented on the item they interacted with (or guide to checkouts if trip complete)
  const allPacked = state.items.length > 0 && state.items.every((i) => state.packedIds.has(i.id));

  if (willPack && state.autoMoveCart && mapRenderer) {
    mapRenderer.animateCartAlongRoute(
      state.cartPos,
      item.accessPoint,
      (pos) => {
        state.cartPos = pos;
        mapRenderer.render(getMapRenderState());
      },
      (finalPos) => {
        state.cartPos = finalPos;
        if (allPacked) {
          state.routeToCheckout = true;
          telemetry.log('trip_completed', { itemCount: state.items.length });
        }
        renderGroceryList();
        renderMapAndDetail();
        renderDemoControls();
      }
    );
  } else if (allPacked) {
    state.routeToCheckout = true;
    telemetry.log('trip_completed', { itemCount: state.items.length });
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
        telemetry.log('cart_moved', { x: Math.round(targetPos.x), y: Math.round(targetPos.y), method: 'click' });
        mapRenderer.animateCartAlongRoute(
          state.cartPos,
          targetPos,
          (pos) => {
            state.cartPos = pos;
            mapRenderer.render(getMapRenderState());
          },
          (finalPos) => {
            state.cartPos = finalPos;
            renderDemoControls();
          }
        );
      },
      onCartDrag: (pos, finished) => {
        state.cartPos = pos;
        mapRenderer.render(getMapRenderState());
        if (finished) {
          telemetry.log('cart_moved', { x: Math.round(pos.x), y: Math.round(pos.y), method: 'drag' });
          renderDemoControls();
        }
      },
    });
  }

  mapRenderer.render(getMapRenderState());
  renderDetailBanner();
}

function renderDetailBanner() {
  if (state.routeToCheckout) {
    const packedCount = state.items.filter((i) => state.packedIds.has(i.id)).length;
    els.detailCard.innerHTML = `
      <div class="detail-badge is-checkout" aria-hidden="true">✓</div>
      <div class="detail-primary">
        <div class="detail-title">Ready for Checkouts</div>
        <div class="detail-sub">${packedCount} of ${state.items.length} items packed in cart</div>
      </div>
      <div class="detail-divider" aria-hidden="true"></div>
      <div class="detail-col">
        <div class="detail-label">NEXT STOP</div>
        <div class="detail-value">Front Checkouts · Lanes 01–03</div>
      </div>
      <div class="detail-col detail-col-action">
        <button type="button" class="detail-checkout-btn" id="btn-roll-checkout">Move cart here →</button>
      </div>
    `;
    const rollBtn = document.getElementById('btn-roll-checkout');
    rollBtn?.addEventListener('click', () => {
      telemetry.log('cart_moved', { x: CHECKOUT_POS.x, y: CHECKOUT_POS.y, method: 'checkout_cta' });
      mapRenderer.animateCartAlongRoute(state.cartPos, CHECKOUT_POS, (pos) => {
        state.cartPos = pos;
        mapRenderer.render(getMapRenderState());
      });
    });
    return;
  }

  const idx = state.items.findIndex((i) => i.id === state.selectedId);
  const item = idx >= 0 ? state.items[idx] : state.items[0];
  if (!item) {
    els.detailCard.innerHTML = `
      <div class="detail-primary">
        <div class="detail-title">No items on your list yet</div>
        <div class="detail-sub">Click "Review my list" to add groceries.</div>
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

function renderDemoControls() {
  els.presetButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.preset === state.preset);
  });
  els.toggleAutoMove.checked = state.autoMoveCart;
  els.toggleHardware.checked = state.showHardwareFrame;

  const summary = telemetry.getSummary();
  els.telemetrySummary.textContent = `${summary.totalEvents} events · ${summary.packs} packed · ${summary.selects} item taps · ${summary.cartMoves} cart moves`;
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

function bindEvents() {
  els.stepScan.addEventListener('click', () => setView('scan'));
  els.stepMap.addEventListener('click', () => setView('map'));

  els.btnScanSample.addEventListener('click', triggerScanAnimation);
  els.btnBackToScan.addEventListener('click', () => setView('scan'));
  els.btnOpenMap.addEventListener('click', () => setView('map'));
  els.btnReviewList.addEventListener('click', () => setView('review'));

  els.customItemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = els.customItemInput.value.trim();
    if (!raw) return;

    // Check if an existing catalog item matches the typed query
    const lower = raw.toLowerCase();
    const existingCatalog = CATALOG.find(
      (c) =>
        c.name.toLowerCase() === lower ||
        c.name.toLowerCase().includes(lower)
    );
    const alreadyInList = existingCatalog && state.items.some((i) => i.id === existingCatalog.id);
    const toAdd = existingCatalog && !alreadyInList ? { ...existingCatalog } : createCustomItem(raw);

    addItemToList(toAdd);
    els.customItemInput.value = '';
  });

  // Keyboard shortcuts for Store Map view
  window.addEventListener('keydown', (e) => {
    if (state.view !== 'map') return;
    if (document.activeElement?.tagName === 'INPUT') return;
    if (state.items.length === 0) return;

    const currentIdx = state.items.findIndex((i) => i.id === state.selectedId);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = state.items[(currentIdx + 1) % state.items.length];
      selectItem(next.id, 'keyboard');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = state.items[(currentIdx - 1 + state.items.length) % state.items.length];
      selectItem(prev.id, 'keyboard');
    }
  });

  // Collapsible Demo / Usability Testing Controls outside the tablet frame
  els.controlsToggle.addEventListener('click', () => {
    const isHidden = els.controlsPanel.hidden;
    els.controlsPanel.hidden = !isHidden;
    els.controlsToggle.setAttribute('aria-expanded', String(isHidden));
    renderDemoControls();
  });

  els.controlsClose.addEventListener('click', () => {
    els.controlsPanel.hidden = true;
    els.controlsToggle.setAttribute('aria-expanded', 'false');
  });

  els.presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      loadPreset(btn.dataset.preset);
    });
  });

  els.toggleAutoMove.addEventListener('change', (e) => {
    state.autoMoveCart = e.target.checked;
  });

  els.toggleHardware.addEventListener('change', (e) => {
    state.showHardwareFrame = e.target.checked;
    renderVisibleScreen();
  });

  els.btnResetDemo.addEventListener('click', () => {
    loadPreset(state.preset);
  });

  els.btnExportJson.addEventListener('click', () => {
    downloadFile(
      `aisle-session-${telemetry.sessionId}.json`,
      telemetry.toJSON(),
      'application/json'
    );
  });

  els.btnExportCsv.addEventListener('click', () => {
    downloadFile(
      `aisle-session-${telemetry.sessionId}.csv`,
      telemetry.toCSV(),
      'text/csv'
    );
  });
}

function initFromQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const preset = params.get('preset');
  const view = params.get('view');
  const frame = params.get('frame');

  if (frame === '0' || frame === 'false') {
    state.showHardwareFrame = false;
  }

  if (preset === 'midshop' || preset === 'large' || preset === 'fresh') {
    loadPreset(preset);
  } else {
    loadPreset('fresh');
  }

  if (view === 'map' || view === 'review' || view === 'scan') {
    state.view = view;
    renderAll();
  }
}

bindEvents();
initFromQueryParams();
