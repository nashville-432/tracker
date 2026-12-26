/**
 * js/floorView.js
 * Phase 2: Data-driven floor plan viewer for priority blocks (MECH, CY, NB).
 * Renders floor switcher, blueprint/grid fallback, clickable room pins,
 * toggleable utility/360° layers, room detail card, and Phase 3 360° notice.
 */

import { openPanoViewer } from './panoView.js';
import { open3DModel } from './model3d.js';

const LAYER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'washroom', label: 'Washroom' },
  { id: 'vending', label: 'Vending' },
  { id: 'bin', label: 'Bin' },
  { id: 'water', label: 'Water' },
  { id: '360', label: '360° Spots' },
];

const UTILITY_SHORT_LABELS = {
  washroom: 'WC',
  vending: 'VND',
  bin: 'BIN',
  water: 'H2O',
};

/**
 * Open the floor viewer for the given block code.
 * @param {string} blockCode - 'MECH' | 'CY' | 'NB'
 * @param {object} [options]
 * @param {HTMLElement} [options.container] - Target section element (#view-floor)
 * @param {() => void} [options.onBack] - Callback for "Back to Campus Map"
 */
export async function openBlockFloorView(blockCode, { container, onBack } = {}) {
  const root = container || document.getElementById('view-floor');
  if (!root) return;

  root.innerHTML = `<div class="placeholder-card"><p>Loading ${blockCode} floor plan…</p></div>`;

  let blockData;
  try {
    const response = await fetch(`data/blocks/${blockCode}.json`);
    if (!response.ok) {
      throw new Error(`Failed to load data/blocks/${blockCode}.json (${response.status})`);
    }
    blockData = await response.json();
  } catch (err) {
    root.innerHTML = `
      <div class="floor-header">
        <button type="button" class="btn-back" data-floor-back>← Back to Campus Map</button>
      </div>
      <div class="placeholder-card">
        <h2>Could not load floor plan</h2>
        <p>Unable to load <code>data/blocks/${blockCode}.json</code>.</p>
      </div>`;
    root.querySelector('[data-floor-back]')?.addEventListener('click', () => onBack?.());
    console.error('[floorView]', err);
    return;
  }

  const floors = Array.isArray(blockData.floors) ? blockData.floors : [];
  let activeFloorIndex = Math.max(0, floors.findIndex((f) => f.id === 'G'));
  let activeLayer = 'all';
  let noticeTimer = null;

  root.innerHTML = `
    <div class="floor-header">
      <button type="button" class="btn-back" data-floor-back>← Back to Campus Map</button>
      <div class="floor-heading">
        <span class="drawer-code">${blockData.code}</span>
        <h2 class="floor-title">${blockData.name}</h2>
      </div>
      <button type="button" class="btn-soft" data-open-3d>3D Exterior</button>
    </div>

    <div class="floor-controls">
      <div class="floor-switcher" role="tablist" aria-label="Select floor"></div>
      <div class="layer-bar" role="group" aria-label="Toggle utility and 360 layers"></div>
    </div>

    <div class="floor-workspace">
      <div class="floor-stage" aria-live="polite"></div>
      <aside class="room-card" hidden aria-live="polite">
        <div class="room-card-header">
          <div>
            <span class="room-card-id"></span>
            <h3 class="room-card-title"></h3>
          </div>
          <button type="button" class="drawer-close room-card-close" aria-label="Close room details">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="room-card-meta">
          <span class="meta-pill">
            <span class="meta-label">Department</span>
            <strong class="room-card-dept"></strong>
          </span>
        </div>
        <p class="room-card-desc"></p>
      </aside>
    </div>

    <div class="floor-notice" role="status" aria-live="polite" hidden></div>
  `;

  const backBtn = root.querySelector('[data-floor-back]');
  const switcherEl = root.querySelector('.floor-switcher');
  const layerBarEl = root.querySelector('.layer-bar');
  const stageEl = root.querySelector('.floor-stage');
  const roomCard = root.querySelector('.room-card');
  const roomCardId = root.querySelector('.room-card-id');
  const roomCardTitle = root.querySelector('.room-card-title');
  const roomCardDept = root.querySelector('.room-card-dept');
  const roomCardDesc = root.querySelector('.room-card-desc');
  const roomCardClose = root.querySelector('.room-card-close');
  const noticeEl = root.querySelector('.floor-notice');

  backBtn?.addEventListener('click', () => onBack?.());
  root.querySelector('[data-open-3d]')?.addEventListener('click', () => {
    open3DModel(blockData.code);
  });
  roomCardClose?.addEventListener('click', hideRoomCard);

  function showNotice(message) {
    if (!noticeEl) return;
    noticeEl.textContent = message;
    noticeEl.hidden = false;
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      noticeEl.hidden = true;
    }, 3000);
  }

  function hideRoomCard() {
    if (roomCard) roomCard.hidden = true;
    stageEl.querySelectorAll('.floor-pin.is-selected').forEach((el) => {
      el.classList.remove('is-selected');
    });
  }

  function showRoomCard(room, pinEl) {
    stageEl.querySelectorAll('.floor-pin.is-selected').forEach((el) => {
      el.classList.remove('is-selected');
    });
    pinEl.classList.add('is-selected');
    roomCardId.textContent = room.id;
    roomCardTitle.textContent = room.name;
    roomCardDept.textContent = room.department || '—';
    roomCardDesc.textContent = room.description || '';
    roomCard.hidden = false;
  }

  function applyLayerFilter() {
    stageEl.querySelectorAll('.utility-pin, .pano-pin').forEach((pin) => {
      const layerType = pin.dataset.layer;
      const visible = activeLayer === 'all' || activeLayer === layerType;
      pin.classList.toggle('is-hidden', !visible);
    });
  }

  function renderFloorSwitcher() {
    switcherEl.innerHTML = '';
    floors.forEach((floor, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'floor-btn' + (index === activeFloorIndex ? ' is-active' : '');
      btn.setAttribute('aria-selected', String(index === activeFloorIndex));
      btn.textContent = floor.label;
      btn.addEventListener('click', () => {
        activeFloorIndex = index;
        hideRoomCard();
        renderFloorSwitcher();
        renderActiveFloor();
      });
      switcherEl.appendChild(btn);
    });
  }

  function renderLayerBar() {
    layerBarEl.innerHTML = '';
    LAYER_FILTERS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-chip' + (item.id === activeLayer ? ' is-active' : '');
      btn.textContent = item.label;
      btn.addEventListener('click', () => {
        activeLayer = item.id;
        renderLayerBar();
        applyLayerFilter();
      });
      layerBarEl.appendChild(btn);
    });
  }

  function renderActiveFloor() {
    const floor = floors[activeFloorIndex];
    if (!floor) {
      stageEl.innerHTML = '<div class="map-error">No floors configured for this block.</div>';
      return;
    }

    stageEl.innerHTML = '';

    // Blueprint / grid placeholder (shown until plan image loads cleanly)
    const placeholder = document.createElement('div');
    placeholder.className = 'floor-placeholder-grid';
    placeholder.innerHTML = `<span class="map-placeholder-note">Drop ${floor.planImage} here</span>`;
    stageEl.appendChild(placeholder);

    const img = new Image();
    img.className = 'map-image';
    img.alt = `${blockData.code} ${floor.label} floor plan`;
    img.addEventListener('load', () => {
      placeholder.remove();
      stageEl.insertBefore(img, stageEl.firstChild);
    });
    img.addEventListener('error', () => {
      // Keep blueprint grid placeholder with no broken image icon
    });
    img.src = floor.planImage;

    const pinsLayer = document.createElement('div');
    pinsLayer.className = 'pins-layer';

    // Room pins
    (floor.rooms || []).forEach((room) => {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'floor-pin room-pin';
      pin.style.left = `${room.x}%`;
      pin.style.top = `${room.y}%`;
      pin.textContent = room.id;
      pin.title = `${room.id} — ${room.name}`;
      pin.addEventListener('click', () => showRoomCard(room, pin));
      pinsLayer.appendChild(pin);
    });

    // Utility pins
    (floor.utilities || []).forEach((util) => {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = `floor-pin utility-pin utility-${util.type}`;
      pin.dataset.layer = util.type;
      pin.style.left = `${util.x}%`;
      pin.style.top = `${util.y}%`;
      pin.textContent = UTILITY_SHORT_LABELS[util.type] || util.type.toUpperCase();
      pin.title = util.label;
      pin.addEventListener('click', () => {
        showNotice(`${util.label} (${util.type})`);
      });
      pinsLayer.appendChild(pin);
    });

    // 360° panorama pins (Phase 3 Pannellum viewer)
    (floor.panoramas || []).forEach((pano) => {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'floor-pin pano-pin';
      pin.dataset.layer = '360';
      pin.style.left = `${pano.x}%`;
      pin.style.top = `${pano.y}%`;
      pin.textContent = '360°';
      pin.title = pano.label;
      pin.addEventListener('click', () => {
        openPanoViewer(pano, floor.panoramas);
      });
      pinsLayer.appendChild(pin);
    });

    stageEl.appendChild(pinsLayer);
    applyLayerFilter();
  }

  renderFloorSwitcher();
  renderLayerBar();
  renderActiveFloor();
}
