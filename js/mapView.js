/**
 * js/mapView.js
 * Phase 1: Loads data/campus.json, renders responsive map stage targeting
 * assets/campus-map.png with graceful coordinate-grid fallback, overlays
 * percentage-based clickable block pins, and supports quick category filtering.
 */

const CAMPUS_DATA_URL = 'data/campus.json';
const MAP_IMAGE_URL = 'assets/campus-map.png';

let peerLayerEl = null;

/**
 * Plot or clear live peer location dots on the campus map stage.
 * @param {Array<{id: string, name: string, x: number, y: number}>} peers
 */
export function updatePeerMarkers(peers = []) {
  if (!peerLayerEl) return;
  peerLayerEl.innerHTML = '';

  peers.forEach((peer) => {
    const marker = document.createElement('div');
    marker.className = 'peer-marker';
    marker.style.left = `${peer.x}%`;
    marker.style.top = `${peer.y}%`;
    marker.innerHTML = `
      <span class="peer-dot" aria-hidden="true"></span>
      <span class="peer-label">${peer.name || 'Peer'}</span>
    `;
    peerLayerEl.appendChild(marker);
  });
}

/**
 * Determine whether a block matches the active filter chip.
 * @param {object} block
 * @param {string} filter - 'all' | 'priority' | 'academic' | 'amenities'
 * @returns {boolean}
 */
function matchesFilter(block, filter) {
  if (filter === 'all') return true;
  if (filter === 'priority') return Boolean(block.priority);
  if (filter === 'academic') return block.category === 'academic';
  if (filter === 'amenities') {
    return (
      block.category === 'amenity' ||
      block.category === 'hostel' ||
      block.category === 'open' ||
      block.category === 'admin'
    );
  }
  return true;
}

/**
 * Render the campus map stage, fallback grid, and block pins.
 * @param {object} options
 * @param {HTMLElement} options.container - The #map-stage element
 * @param {NodeListOf<HTMLButtonElement>} options.filterButtons - Filter chip buttons
 * @param {(block: object) => void} options.onSelectBlock - Callback when a pin is clicked
 */
export async function initMapView({
  container,
  filterButtons,
  onOpenFloorPlan,
}) {
  if (!container) return;

  let blocks = [];
  try {
    const response = await fetch(CAMPUS_DATA_URL);
    if (!response.ok) {
      throw new Error(`Failed to load ${CAMPUS_DATA_URL} (${response.status})`);
    }
    blocks = await response.json();
  } catch (err) {
    container.innerHTML = `<div class="map-error">Could not load campus block registry (<code>${CAMPUS_DATA_URL}</code>).</div>`;
    console.error('[mapView]', err);
    return;
  }

  container.innerHTML = '';

  // Placeholder grid (shown immediately, removed only if campus-map.png loads cleanly)
  const placeholder = document.createElement('div');
  placeholder.className = 'map-placeholder-grid';
  placeholder.innerHTML = '<span class="map-placeholder-note">Drop accurate campus-map.png in assets/</span>';
  container.appendChild(placeholder);

  // Attempt to load accurate campus map image
  const img = new Image();
  img.className = 'map-image';
  img.alt = 'RNSIT Campus Map';
  img.addEventListener('load', () => {
    placeholder.remove();
    container.insertBefore(img, container.firstChild);
  });
  img.addEventListener('error', () => {
    // Keep the subtle coordinate grid placeholder with no broken image icon
  });
  img.src = MAP_IMAGE_URL;

  // Pins overlay layer
  const pinsLayer = document.createElement('div');
  pinsLayer.className = 'pins-layer';

  const pinElements = new Map();
  let pinnedCode = null;

  // Compact floating bubble card anchored directly above the active pin
  const bubble = document.createElement('div');
  bubble.className = 'pin-bubble';
  bubble.setAttribute('role', 'dialog');
  bubble.setAttribute('aria-live', 'polite');
  bubble.hidden = true;
  bubble.addEventListener('click', (event) => event.stopPropagation());

  function closeBubble() {
    pinnedCode = null;
    bubble.hidden = true;
    bubble.classList.remove('is-pinned', 'is-preview', 'is-below');
    for (const el of pinElements.values()) {
      el.classList.remove('is-selected');
    }
  }

  function showBubble(block, { pinned }) {
    bubble.innerHTML = `
      <div class="pin-bubble-header">
        <span class="pin-bubble-code">${block.code}</span>
        <span class="pin-bubble-floors">${block.floorsLabel}</span>
        ${pinned ? '<button type="button" class="pin-bubble-close" aria-label="Close">×</button>' : ''}
      </div>
      <div class="pin-bubble-title">${block.name}</div>
      ${block.notes ? `<p class="pin-bubble-notes">${block.notes}</p>` : ''}
      <div class="pin-bubble-action">
        ${
          block.hasFloorMapping
            ? '<button type="button" class="btn-floor-plan btn-bubble-open">Open Floor Plan</button>'
            : '<span class="pin-bubble-maponly">Map-only block</span>'
        }
      </div>
    `;

    bubble.style.left = `${block.x}%`;
    bubble.style.top = `${block.y}%`;
    bubble.classList.toggle('is-pinned', pinned);
    bubble.classList.toggle('is-preview', !pinned);
    bubble.classList.toggle('is-below', block.y < 28);
    bubble.hidden = false;

    bubble.querySelector('.pin-bubble-close')?.addEventListener('click', closeBubble);
    bubble.querySelector('.btn-bubble-open')?.addEventListener('click', () => {
      closeBubble();
      if (typeof onOpenFloorPlan === 'function') {
        onOpenFloorPlan(block);
      }
    });
  }

  for (const block of blocks) {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'map-pin';
    if (block.priority) {
      pin.classList.add('is-priority');
    }
    pin.style.left = `${block.x}%`;
    pin.style.top = `${block.y}%`;
    pin.textContent = block.code;
    pin.title = `${block.code} — ${block.name}`;
    pin.setAttribute('aria-label', `${block.code}, ${block.name}, ${block.floorsLabel}`);
    pin.dataset.code = block.code;

    // Hover to preview bubble above pin (ignored if another pin is locked open)
    pin.addEventListener('mouseenter', () => {
      if (pinnedCode) return;
      showBubble(block, { pinned: false });
    });

    pin.addEventListener('mouseleave', () => {
      if (pinnedCode) return;
      bubble.hidden = true;
    });

    // Click circle to lock/pin bubble open
    pin.addEventListener('click', (event) => {
      event.stopPropagation();
      pinnedCode = block.code;
      for (const el of pinElements.values()) {
        el.classList.remove('is-selected');
      }
      pin.classList.add('is-selected');
      showBubble(block, { pinned: true });
    });

    pinElements.set(block.code, pin);
    pinsLayer.appendChild(pin);
  }

  // Clicking empty map background unpins and hides the bubble
  pinsLayer.addEventListener('click', (event) => {
    if (event.target === pinsLayer) {
      closeBubble();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !bubble.hidden) {
      closeBubble();
    }
  });

  pinsLayer.appendChild(bubble);

  // Toggleable Night-Safety well-lit corridor overlay (hidden by default)
  const nightCodes = ['ADM', 'LIB', 'MECH', 'CY', 'NB', 'FC', 'BH', 'GH'];
  const blockByCode = new Map(blocks.map((b) => [b.code, b]));
  const routePoints = nightCodes
    .map((code) => blockByCode.get(code))
    .filter(Boolean)
    .map((b) => `${b.x},${b.y}`)
    .join(' ');

  const svgNS = 'http://www.w3.org/2000/svg';
  const nightSvg = document.createElementNS(svgNS, 'svg');
  nightSvg.setAttribute('viewBox', '0 0 100 100');
  nightSvg.setAttribute('preserveAspectRatio', 'none');
  nightSvg.classList.add('night-safety-layer');
  nightSvg.setAttribute('aria-hidden', 'true');
  nightSvg.hidden = true;

  const glow = document.createElementNS(svgNS, 'polyline');
  glow.setAttribute('points', routePoints);
  glow.setAttribute('class', 'night-safety-glow');

  const path = document.createElementNS(svgNS, 'polyline');
  path.setAttribute('points', routePoints);
  path.setAttribute('class', 'night-safety-path');

  nightSvg.appendChild(glow);
  nightSvg.appendChild(path);
  container.appendChild(nightSvg);

  const nightToggleBtn = document.getElementById('night-safety-toggle');
  if (nightToggleBtn) {
    nightToggleBtn.addEventListener('click', () => {
      const nextState = nightSvg.hidden;
      nightSvg.hidden = !nextState;
      nightToggleBtn.classList.toggle('is-active', nextState);
      nightToggleBtn.setAttribute('aria-pressed', String(nextState));
    });
  }

  container.appendChild(pinsLayer);

  // Live peer markers layer (Phase 4)
  peerLayerEl = document.createElement('div');
  peerLayerEl.className = 'peer-layer';
  container.appendChild(peerLayerEl);

  // Wire up filter bar
  function applyFilter(filter) {
    for (const block of blocks) {
      const el = pinElements.get(block.code);
      if (!el) continue;
      el.classList.toggle('is-hidden', !matchesFilter(block, filter));
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter || 'all';
      filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      applyFilter(filter);
    });
  });

  return {
    clearSelection: closeBubble,
  };
}
