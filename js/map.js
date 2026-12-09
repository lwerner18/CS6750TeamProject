// Interactive SVG floorplan renderer for Greenway Market
// Supports live 60fps cart pose + heading cone updates from the 3D walking simulation

import {
  AISLE_BAYS,
  AISLES,
  ENTRANCE_POS,
  MAP_VIEWBOX,
  ZONES,
} from './data.js?v=20261208h';
import {
  findRoute,
  pathExitDir,
  pathLengthPx,
  pointsToRoundedSvgPath,
  snapToWalkway,
  yawToCardinalDir,
} from './router.js?v=20261208h';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (text !== null) {
    node.textContent = text;
  }
  return node;
}

export class StoreMapRenderer {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.svg = null;
    this.routePreviewEl = null;
    this.routePathEl = null;
    this.pinsLayer = null;
    this.cartLayer = null;
    this.cartGroupEl = null;
    this.headingConeEl = null;
    this.youLabelEl = null;

    this.cartPos = { ...ENTRANCE_POS };
    this.cartYaw = 0;
    this.allowMapTeleport = false;
    this.currentRenderState = null;

    this.isDragging = false;
    this.dragMoved = false;
    this.animFrame = null;

    this.buildStaticMap();
  }

  buildStaticMap() {
    this.container.innerHTML = '';

    const svg = el('svg', {
      viewBox: `0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`,
      class: 'store-map-svg',
      role: 'img',
      'aria-label': 'Greenway Market ground floor interactive store map',
    });

    // Subtle floor background
    svg.appendChild(
      el('rect', {
        x: 0.5,
        y: 0.5,
        width: MAP_VIEWBOX.width - 1,
        height: MAP_VIEWBOX.height - 1,
        rx: 13,
        fill: '#F9F9F5',
        stroke: '#EAECE5',
        'stroke-width': 1,
      })
    );

    // PRODUCE section (P1, P2, P3)
    svg.appendChild(
      el('text', { x: 24, y: 61, class: 'map-section-label' }, 'PRODUCE')
    );

    for (const zone of [ZONES.produceP1, ZONES.produceP2, ZONES.produceP3]) {
      const g = el('g', { class: 'map-zone-produce' });
      g.appendChild(
        el('rect', {
          x: zone.x,
          y: zone.y,
          width: zone.w,
          height: zone.h,
          rx: 10,
          fill: '#DCE3CC',
        })
      );
      g.appendChild(
        el(
          'text',
          {
            x: zone.x + zone.w / 2,
            y: zone.y + zone.h / 2 + 4,
            'text-anchor': 'middle',
            class: 'map-zone-code',
          },
          zone.label
        )
      );
      svg.appendChild(g);
    }

    // BAKERY · B1
    const bakery = ZONES.bakery;
    svg.appendChild(
      el('rect', {
        x: bakery.x,
        y: bakery.y,
        width: bakery.w,
        height: bakery.h,
        rx: 10,
        fill: '#E5DCD0',
      })
    );
    svg.appendChild(
      el(
        'text',
        {
          x: bakery.x + bakery.w / 2,
          y: bakery.y + bakery.h / 2 + 3.5,
          'text-anchor': 'middle',
          class: 'map-dept-label bakery-label',
        },
        bakery.label
      )
    );

    // DELI & CAFE · C1
    const deli = ZONES.deli;
    svg.appendChild(
      el('rect', {
        x: deli.x,
        y: deli.y,
        width: deli.w,
        height: deli.h,
        rx: 10,
        fill: '#E5E1D8',
      })
    );
    svg.appendChild(
      el(
        'text',
        {
          x: deli.x + deli.w / 2,
          y: deli.y + deli.h / 2 + 3.5,
          'text-anchor': 'middle',
          class: 'map-dept-label deli-label',
        },
        deli.label
      )
    );

    // DAIRY · D1
    const dairy = ZONES.dairy;
    svg.appendChild(
      el('rect', {
        x: dairy.x,
        y: dairy.y,
        width: dairy.w,
        height: dairy.h,
        rx: 10,
        fill: '#DBE4E8',
      })
    );
    svg.appendChild(
      el(
        'text',
        {
          x: dairy.x + dairy.w / 2,
          y: dairy.y + dairy.h / 2 + 3.5,
          'text-anchor': 'middle',
          class: 'map-dept-label dairy-label',
        },
        dairy.label
      )
    );

    // AISLES 01 - 09 (North & South shelving blocks separated by center cross-aisle)
    for (const aisle of AISLES) {
      const cx = aisle.x + aisle.w / 2;

      svg.appendChild(
        el(
          'text',
          {
            x: cx,
            y: AISLE_BAYS.northY - 8,
            'text-anchor': 'middle',
            class: 'map-aisle-num',
          },
          aisle.id
        )
      );

      for (const block of [
        { y: AISLE_BAYS.northY, h: AISLE_BAYS.northH },
        { y: AISLE_BAYS.southY, h: AISLE_BAYS.southH },
      ]) {
        svg.appendChild(
          el('rect', {
            x: aisle.x,
            y: block.y,
            width: aisle.w,
            height: block.h,
            rx: 5.5,
            fill: '#E3E4DC',
          })
        );

        // Subtle internal bay dividers matching Figma shelf grid
        svg.appendChild(
          el('line', {
            x1: cx,
            y1: block.y + 6,
            x2: cx,
            y2: block.y + block.h - 6,
            stroke: '#F6F6F2',
            'stroke-width': 1.1,
          })
        );
        for (const ratio of [0.34, 0.67]) {
          const ly = block.y + block.h * ratio;
          svg.appendChild(
            el('line', {
              x1: aisle.x + 5,
              y1: ly,
              x2: aisle.x + aisle.w - 5,
              y2: ly,
              stroke: '#F6F6F2',
              'stroke-width': 1.1,
            })
          );
        }
      }

      svg.appendChild(
        el(
          'text',
          {
            x: cx,
            y: AISLE_BAYS.southY + AISLE_BAYS.southH + 16,
            'text-anchor': 'middle',
            class: 'map-aisle-name',
          },
          aisle.label
        )
      );
    }

    // ENTRANCE label & passive architectural front lanes
    svg.appendChild(
      el('text', { x: 24, y: 326, class: 'map-section-label' }, 'ENTRANCE')
    );

    const frontGroup = el('g', { class: 'map-front-lanes', 'aria-hidden': 'true' });
    for (const lane of ZONES.frontCounters) {
      frontGroup.appendChild(
        el('rect', {
          x: lane.x,
          y: lane.y,
          width: lane.w,
          height: lane.h,
          rx: 5.5,
          fill: '#E2E5DD',
        })
      );
    }
    svg.appendChild(frontGroup);

    // Route path layer (subtle upcoming trip preview + bold active next-stop leg)
    const routeLayer = el('g', { class: 'map-route-layer' });
    this.routePreviewEl = el('path', {
      class: 'map-route-preview',
      fill: 'none',
      stroke: 'rgba(122, 154, 62, 0.44)',
      'stroke-width': 2.2,
      'stroke-dasharray': '3 5',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    this.routePathEl = el('path', {
      class: 'map-route-path',
      fill: 'none',
      stroke: '#7A9A3E',
      'stroke-width': 2.7,
      'stroke-dasharray': '4.5 5',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    routeLayer.appendChild(this.routePreviewEl);
    routeLayer.appendChild(this.routePathEl);
    svg.appendChild(routeLayer);

    // Dynamic layers
    this.pinsLayer = el('g', { class: 'map-pins-layer' });
    this.cartLayer = el('g', { class: 'map-cart-layer' });
    svg.appendChild(this.pinsLayer);
    svg.appendChild(this.cartLayer);

    // Build reusable persistent blue "You" cart marker with facing cone
    this.buildCartMarker();

    // Optional click-to-teleport on walkways (disabled in authentic walk mode unless toggled)
    svg.addEventListener('click', (e) => {
      if (!this.allowMapTeleport) return;
      if (this.dragMoved) {
        this.dragMoved = false;
        return;
      }
      if (e.target.closest('.map-pin-group') || e.target.closest('.map-cart-marker')) {
        return;
      }
      const pt = this.clientToSvgPoint(e.clientX, e.clientY);
      const snapped = snapToWalkway(pt);
      if (this.callbacks.onWalkwayClick) {
        this.callbacks.onWalkwayClick(snapped);
      }
    });

    this.svg = svg;
    this.container.appendChild(svg);
  }

  buildCartMarker() {
    this.cartLayer.innerHTML = '';
    const cartG = el('g', {
      class: 'map-cart-marker',
      transform: `translate(${this.cartPos.x}, ${this.cartPos.y})`,
      'aria-label': 'Your cart position',
    });

    // Live facing cone pointing in the 3D camera direction (yaw = 0 points UP / -Y)
    this.headingConeEl = el('path', {
      d: 'M 0 0 L -15 -28 A 32 32 0 0 1 15 -28 Z',
      fill: 'rgba(59, 104, 245, 0.22)',
      class: 'cart-heading-cone',
    });
    cartG.appendChild(this.headingConeEl);

    cartG.appendChild(
      el('circle', {
        cx: 0,
        cy: 0,
        r: 15,
        fill: 'rgba(59, 104, 245, 0.16)',
      })
    );

    cartG.appendChild(
      el('circle', {
        cx: 0,
        cy: 0,
        r: 10.5,
        fill: '#3B68F5',
        stroke: '#FFFFFF',
        'stroke-width': 1.6,
      })
    );

    cartG.appendChild(
      el(
        'text',
        {
          x: 0,
          y: 3.8,
          'text-anchor': 'middle',
          fill: '#FFFFFF',
          class: 'cart-marker-letter',
        },
        'A'
      )
    );

    this.youLabelEl = el(
      'text',
      {
        x: 16,
        y: 3.5,
        'text-anchor': 'start',
        fill: '#3B68F5',
        class: 'cart-you-label',
      },
      'You'
    );
    cartG.appendChild(this.youLabelEl);

    this.attachDragHandlers(cartG);
    this.cartGroupEl = cartG;
    this.cartLayer.appendChild(cartG);
  }

  clientToSvgPoint(clientX, clientY) {
    const rect = this.svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * MAP_VIEWBOX.width;
    const y = ((clientY - rect.top) / rect.height) * MAP_VIEWBOX.height;
    return { x, y };
  }

  setTeleportEnabled(enabled) {
    this.allowMapTeleport = Boolean(enabled);
    this.svg?.classList.toggle('is-teleport-enabled', this.allowMapTeleport);
  }

  // Only enforce heading momentum inside narrow vertical aisles (avoid flicker at open intersections)
  getEffectiveCartDir() {
    const snap = snapToWalkway(this.cartPos);
    const inVerticalAisle =
      snap.segmentId &&
      snap.segmentId.startsWith('V') &&
      Math.abs(snap.y - 78) > 14 &&
      Math.abs(snap.y - 178) > 14 &&
      Math.abs(snap.y - 294) > 14;
    if (!inVerticalAisle) return 4; // DIR_NONE (free turning in open concourses)
    const dir = yawToCardinalDir(this.cartYaw);
    return dir === 0 || dir === 2 ? dir : 4;
  }

  updatePreviewRoute(renderState) {
    if (!this.routePreviewEl) return;
    const { items, selectedId, packedIds } = renderState;
    const remaining = items.filter((item) => item?.accessPoint && !packedIds.has(item.id));
    if (remaining.length < 2) {
      this.routePreviewEl.setAttribute('d', '');
      this.routePreviewEl.style.opacity = '0';
      return;
    }

    const selIdx = remaining.findIndex((item) => item.id === selectedId);
    const chain = selIdx >= 0 ? remaining.slice(selIdx) : remaining;
    if (chain.length < 2) {
      this.routePreviewEl.setAttribute('d', '');
      this.routePreviewEl.style.opacity = '0';
      return;
    }

    // Seed exit heading from the incoming leg (You -> first stop in chain) so preview flows smoothly with 0 U-turns
    const incomingLeg = findRoute(this.cartPos, chain[0].accessPoint, null, this.getEffectiveCartDir());
    let currDir = pathExitDir(incomingLeg, 0);

    const segments = [];
    for (let i = 0; i < chain.length - 1; i++) {
      const leg = findRoute(chain[i].accessPoint, chain[i + 1].accessPoint, null, currDir);
      currDir = pathExitDir(leg, currDir);
      const d = pointsToRoundedSvgPath(leg, 9);
      if (d) segments.push(d);
    }

    this.routePreviewEl.setAttribute('d', segments.join(' '));
    this.routePreviewEl.style.opacity = '1';
  }

  updateRoutePath(renderState) {
    const { items, selectedId } = renderState;
    const selectedItem = items.find((item) => item.id === selectedId);
    if (selectedItem) {
      const pts = findRoute(
        this.cartPos,
        selectedItem.accessPoint,
        selectedItem.pin,
        this.getEffectiveCartDir()
      );
      this.routePathEl.setAttribute('d', pointsToRoundedSvgPath(pts, 10));
      this.routePathEl.style.opacity = '1';
    } else {
      this.routePathEl.setAttribute('d', '');
      this.routePathEl.style.opacity = '0';
    }
  }

  // High-frequency 60fps update while walking the cart in 3D (avoids rebuilding pins)
  updateCartPose(cartPos, cartYaw) {
    this.cartPos = { ...cartPos };
    this.cartYaw = cartYaw;

    if (this.cartGroupEl) {
      this.cartGroupEl.setAttribute(
        'transform',
        `translate(${this.cartPos.x.toFixed(1)}, ${this.cartPos.y.toFixed(1)})`
      );
    }
    if (this.headingConeEl) {
      const deg = (cartYaw * 180) / Math.PI;
      this.headingConeEl.setAttribute('transform', `rotate(${deg.toFixed(1)})`);
    }
    if (this.youLabelEl) {
      const labelOnLeft = this.cartPos.x > 700;
      this.youLabelEl.setAttribute('x', labelOnLeft ? '-16' : '16');
      this.youLabelEl.setAttribute('text-anchor', labelOnLeft ? 'end' : 'start');
    }
    if (this.currentRenderState) {
      this.updateRoutePath(this.currentRenderState);
    }
  }

  render(renderState) {
    this.currentRenderState = renderState;
    const { items, selectedId, packedIds, cartPos, cartYaw = 0 } = renderState;

    this.updatePreviewRoute(renderState);
    this.updateCartPose(cartPos, cartYaw);

    // Render item pins (selected item rendered last so it stays on top)
    this.pinsLayer.innerHTML = '';
    const indexed = items.map((item, idx) => ({ item, index: idx + 1 }));
    indexed.sort((a, b) => {
      if (a.item.id === selectedId) return 1;
      if (b.item.id === selectedId) return -1;
      return a.index - b.index;
    });

    for (const { item, index } of indexed) {
      if (!item?.pin) continue;
      const isSelected = item.id === selectedId;
      const isPacked = packedIds.has(item.id);

      const g = el('g', {
        class: `map-pin-group${isSelected ? ' is-selected' : ''}${isPacked ? ' is-packed' : ''}`,
        transform: `translate(${item.pin.x}, ${item.pin.y})`,
        tabindex: '0',
        role: 'button',
        'aria-label': `${index}. ${item.name}, ${item.shortLocation}${isPacked ? ', in cart' : ''}`,
      });

      if (isSelected) {
        g.appendChild(
          el('circle', {
            cx: 0,
            cy: 0,
            r: 15.5,
            fill: 'rgba(29, 54, 42, 0.11)',
          })
        );
      }

      g.appendChild(
        el('circle', {
          cx: 0,
          cy: 0,
          r: 11,
          fill: isSelected ? '#1D362A' : '#D4EF7A',
          stroke: isSelected ? '#1D362A' : '#C3E164',
          'stroke-width': 1,
          class: 'map-pin-circle',
        })
      );

      g.appendChild(
        el(
          'text',
          {
            x: 0,
            y: 3.8,
            'text-anchor': 'middle',
            fill: isSelected ? '#FFFFFF' : '#1D362A',
            class: 'map-pin-num',
          },
          String(index)
        )
      );

      if (isPacked) {
        const badge = el('g', { transform: 'translate(9, -8.5)' });
        badge.appendChild(
          el('circle', {
            cx: 0,
            cy: 0,
            r: 5.5,
            fill: '#1D362A',
            stroke: '#F9F9F5',
            'stroke-width': 1.4,
          })
        );
        badge.appendChild(
          el('path', {
            d: 'M -2.4 0.1 L -0.7 1.8 L 2.5 -1.6',
            fill: 'none',
            stroke: '#FFFFFF',
            'stroke-width': 1.45,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          })
        );
        g.appendChild(badge);
      }

      g.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.callbacks.onPinSelect) {
          this.callbacks.onPinSelect(item.id);
        }
      });

      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (this.callbacks.onPinSelect) {
            this.callbacks.onPinSelect(item.id);
          }
        }
      });

      this.pinsLayer.appendChild(g);
    }
  }

  attachDragHandlers(cartG) {
    const onPointerDown = (e) => {
      if (!this.allowMapTeleport) return;
      e.stopPropagation();
      this.cancelAnimation();
      this.isDragging = true;
      this.dragMoved = false;
      cartG.setPointerCapture?.(e.pointerId);
      this.svg.classList.add('is-dragging-cart');

      const onPointerMove = (moveEvent) => {
        if (!this.isDragging) return;
        this.dragMoved = true;
        const pt = this.clientToSvgPoint(moveEvent.clientX, moveEvent.clientY);
        const snapped = snapToWalkway(pt);
        if (this.callbacks.onCartDrag) {
          this.callbacks.onCartDrag(snapped, false);
        }
      };

      const onPointerUp = (upEvent) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        this.svg.classList.remove('is-dragging-cart');
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        if (this.dragMoved) {
          const pt = this.clientToSvgPoint(upEvent.clientX, upEvent.clientY);
          const snapped = snapToWalkway(pt);
          if (this.callbacks.onCartDrag) {
            this.callbacks.onCartDrag(snapped, true);
          }
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    };

    cartG.addEventListener('pointerdown', onPointerDown);
  }

  animateCartAlongRoute(fromPos, toPos, onStep, onComplete) {
    this.cancelAnimation();
    const waypoints = findRoute(fromPos, toPos);
    const totalLen = pathLengthPx(waypoints);
    if (totalLen < 2) {
      onStep(toPos);
      if (onComplete) onComplete(toPos);
      return;
    }

    const duration = Math.min(900, Math.max(280, totalLen * 2.2));
    const startTime = performance.now();

    const step = (now) => {
      const rawT = Math.min(1, (now - startTime) / duration);
      const t = 1 - Math.pow(1 - rawT, 3);
      const targetDist = t * totalLen;

      let acc = 0;
      let pos = waypoints[waypoints.length - 1];
      for (let i = 1; i < waypoints.length; i++) {
        const segLen = Math.hypot(
          waypoints[i].x - waypoints[i - 1].x,
          waypoints[i].y - waypoints[i - 1].y
        );
        if (acc + segLen >= targetDist && segLen > 0) {
          const localT = (targetDist - acc) / segLen;
          pos = {
            x: waypoints[i - 1].x + (waypoints[i].x - waypoints[i - 1].x) * localT,
            y: waypoints[i - 1].y + (waypoints[i].y - waypoints[i - 1].y) * localT,
          };
          break;
        }
        acc += segLen;
      }

      onStep(pos);

      if (rawT < 1) {
        this.animFrame = requestAnimationFrame(step);
      } else {
        this.animFrame = null;
        if (onComplete) onComplete(waypoints[waypoints.length - 1]);
      }
    };

    this.animFrame = requestAnimationFrame(step);
  }

  cancelAnimation() {
    if (this.animFrame) {
      cancelAnimationFrame(this.animFrame);
      this.animFrame = null;
    }
  }
}
