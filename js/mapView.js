/**
 * js/mapView.js
 * Interactive Leaflet.js + OpenStreetMap (CartoDB Positron with vintage parchment tint)
 * centered on RNSIT Campus, Bengaluru (12.9022° N, 77.5186° E).
 */

const CAMPUS_DATA_URL = 'data/campus.json';
const RNSIT_CENTER = [12.9022, 77.5186];
const INTERACTIVE_CODES = new Set(['CY', 'MECH', 'ADM']);

let leafletMap = null;
let peerLayerGroup = null;

/**
 * Plot or clear live peer GPS markers directly at real [lat, lng].
 * @param {Array<{id: string, name: string, lat: number, lng: number}>} peers
 */
export function updatePeerMarkers(peers = []) {
  if (!peerLayerGroup || typeof L === 'undefined') return;
  peerLayerGroup.clearLayers();

  peers.forEach((peer) => {
    if (typeof peer.lat !== 'number' || typeof peer.lng !== 'number') return;
    const icon = L.divIcon({
      className: 'leaflet-peer-icon',
      html: `
        <div class="peer-marker-leaflet">
          <span class="peer-dot" aria-hidden="true"></span>
          <span class="peer-label">${peer.name || 'Peer'}</span>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
    L.marker([peer.lat, peer.lng], { icon, interactive: false }).addTo(peerLayerGroup);
  });
}

function matchesFilter(block, filter) {
  if (filter === 'all') return true;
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
 * Initialize Leaflet campus map, block markers, hover/click bubbles, and Night-Safety overlay.
 */
export async function initMapView({ container, filterButtons, onOpenFloorPlan }) {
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

  if (typeof L === 'undefined') {
    container.innerHTML = '<div class="map-error">Leaflet map library failed to load. Check internet connection.</div>';
    return;
  }

  container.innerHTML = '<div id="map-canvas" class="map-canvas" aria-label="RNSIT Campus Map"></div>';

  // Initialize Leaflet map centered on RNSIT Bengaluru
  leafletMap = L.map('map-canvas', {
    center: RNSIT_CENTER,
    zoom: 17,
    minZoom: 16,
    maxZoom: 20,
    zoomControl: true,
    attributionControl: true,
  });

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 20,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(leafletMap);

  const markerLayer = L.layerGroup().addTo(leafletMap);
  peerLayerGroup = L.layerGroup().addTo(leafletMap);

  const markerByCode = new Map();
  let pinnedCode = null;

  // Compact floating bubble rendered via Leaflet popup
  function buildBubbleHtml(block, pinned) {
    const isInteractive = INTERACTIVE_CODES.has(block.code);
    return `
      <div class="pin-bubble-content">
        <div class="pin-bubble-header">
          <span class="pin-bubble-code">${block.code}</span>
          <span class="pin-bubble-floors">${block.floorsLabel}</span>
          ${pinned ? '<button type="button" class="pin-bubble-close" aria-label="Close">×</button>' : ''}
        </div>
        <div class="pin-bubble-title">${block.name}</div>
        ${block.notes ? `<p class="pin-bubble-notes">${block.notes}</p>` : ''}
        ${
          isInteractive
            ? `<div class="pin-bubble-action">
                 <button type="button" class="btn-floor-plan btn-bubble-open">Open Floor Plan</button>
               </div>`
            : ''
        }
      </div>
    `;
  }

  function clearSelection() {
    pinnedCode = null;
    leafletMap.closePopup();
    markerByCode.forEach((m) => {
      m.getElement()?.querySelector('.map-pin-leaflet')?.classList.remove('is-selected');
    });
  }

  function openBlockPopup(block, marker, pinned) {
    const popup = L.popup({
      closeButton: false,
      offset: [0, -14],
      className: 'rnsit-leaflet-popup',
      autoPan: pinned,
    })
      .setLatLng([block.lat, block.lng])
      .setContent(buildBubbleHtml(block, pinned))
      .openOn(leafletMap);

    const popupEl = popup.getElement();
    if (!popupEl) return;

    popupEl.querySelector('.pin-bubble-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      clearSelection();
    });

    popupEl.querySelector('.btn-bubble-open')?.addEventListener('click', (e) => {
      e.stopPropagation();
      clearSelection();
      if (typeof onOpenFloorPlan === 'function') {
        onOpenFloorPlan(block);
      }
    });
  }

  blocks.forEach((block) => {
    if (typeof block.lat !== 'number' || typeof block.lng !== 'number') return;
    const isInteractive = INTERACTIVE_CODES.has(block.code);

    const icon = L.divIcon({
      className: 'leaflet-block-icon',
      html: `<button type="button" class="map-pin-leaflet${isInteractive ? ' is-priority' : ''}" data-code="${block.code}">${block.code}</button>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const marker = L.marker([block.lat, block.lng], { icon }).addTo(markerLayer);

    marker.on('mouseover', () => {
      if (pinnedCode) return;
      openBlockPopup(block, marker, false);
    });

    marker.on('mouseout', () => {
      if (pinnedCode) return;
      leafletMap.closePopup();
    });

    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      clearSelection();
      pinnedCode = block.code;
      marker.getElement()?.querySelector('.map-pin-leaflet')?.classList.add('is-selected');
      openBlockPopup(block, marker, true);
    });

    markerByCode.set(block.code, marker);
  });

  // Clicking empty map background unpins and closes popup
  leafletMap.on('click', () => {
    if (pinnedCode) clearSelection();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && pinnedCode) {
      clearSelection();
    }
  });

  // Night-Safety well-lit walkways overlay (hidden by default)
  const nightCodes = ['ADM', 'LIB', 'MECH', 'CY', 'NB', 'FC', 'BH', 'GH'];
  const blockByCode = new Map(blocks.map((b) => [b.code, b]));
  const nightLatLngs = nightCodes
    .map((code) => blockByCode.get(code))
    .filter((b) => b && typeof b.lat === 'number' && typeof b.lng === 'number')
    .map((b) => [b.lat, b.lng]);

  const nightLayer = L.layerGroup();
  L.polyline(nightLatLngs, {
    color: '#f59e0b',
    weight: 10,
    opacity: 0.25,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(nightLayer);
  L.polyline(nightLatLngs, {
    color: '#d97706',
    weight: 3,
    dashArray: '8 6',
    opacity: 0.95,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(nightLayer);

  const nightToggleBtn = document.getElementById('night-safety-toggle');
  if (nightToggleBtn) {
    nightToggleBtn.addEventListener('click', () => {
      const isOn = leafletMap.hasLayer(nightLayer);
      if (isOn) {
        leafletMap.removeLayer(nightLayer);
      } else {
        nightLayer.addTo(leafletMap);
      }
      nightToggleBtn.classList.toggle('is-active', !isOn);
      nightToggleBtn.setAttribute('aria-pressed', String(!isOn));
    });
  }

  // Filter chips
  function applyFilter(filter) {
    blocks.forEach((block) => {
      const marker = markerByCode.get(block.code);
      if (!marker) return;
      const shouldShow = matchesFilter(block, filter);
      if (shouldShow && !markerLayer.hasLayer(marker)) {
        marker.addTo(markerLayer);
      } else if (!shouldShow && markerLayer.hasLayer(marker)) {
        markerLayer.removeLayer(marker);
      }
    });
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter || 'all';
      filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      applyFilter(filter);
    });
  });

  // Ensure tiles size cleanly when switching from hidden landing view to Map view
  const observer = new MutationObserver(() => {
    const viewMap = document.getElementById('view-map');
    if (viewMap && !viewMap.hidden) {
      setTimeout(() => leafletMap.invalidateSize(), 60);
    }
  });
  const viewMapEl = document.getElementById('view-map');
  if (viewMapEl) {
    observer.observe(viewMapEl, { attributes: true, attributeFilter: ['hidden', 'class'] });
  }

  return { clearSelection };
}
