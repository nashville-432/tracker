/**
 * js/panoView.js
 * Phase 3: Real equirectangular 360° photo viewer via Pannellum (CDN)
 * with graceful fallback for pending photos and sibling spot quick-jump strip.
 */

let activeViewer = null;
let keydownBound = false;

function getElements() {
  return {
    modal: document.getElementById('pano-modal'),
    title: document.getElementById('pano-title'),
    closeBtn: document.getElementById('pano-close'),
    backdrop: document.getElementById('pano-backdrop'),
    viewerEl: document.getElementById('pano-viewer'),
    fallbackEl: document.getElementById('pano-fallback'),
    fallbackPath: document.getElementById('pano-fallback-path'),
    stripEl: document.getElementById('pano-spot-strip'),
  };
}

function destroyActiveViewer() {
  if (activeViewer && typeof activeViewer.destroy === 'function') {
    try {
      activeViewer.destroy();
    } catch (err) {
      console.warn('[panoView] Error destroying previous viewer:', err);
    }
  }
  activeViewer = null;

  const { viewerEl } = getElements();
  if (viewerEl) {
    viewerEl.innerHTML = '';
  }
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    const { modal } = getElements();
    if (modal && !modal.hidden) {
      closePanoViewer();
    }
  }
}

function bindGlobalListeners() {
  if (keydownBound) return;
  const { closeBtn, backdrop } = getElements();
  closeBtn?.addEventListener('click', closePanoViewer);
  backdrop?.addEventListener('click', closePanoViewer);
  document.addEventListener('keydown', handleKeydown);
  keydownBound = true;
}

function renderSpotStrip(stripEl, activeNode, floorPanoramas) {
  if (!stripEl) return;
  stripEl.innerHTML = '';

  const list = Array.isArray(floorPanoramas) ? floorPanoramas : [];
  if (list.length <= 1) {
    stripEl.hidden = true;
    return;
  }

  stripEl.hidden = false;
  list.forEach((spot) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pano-spot-chip' + (spot.id === activeNode.id ? ' is-active' : '');
    btn.textContent = spot.label || spot.id;
    btn.addEventListener('click', () => {
      if (spot.id !== activeNode.id) {
        openPanoViewer(spot, floorPanoramas);
      }
    });
    stripEl.appendChild(btn);
  });
}

function showFallback(fallbackEl, fallbackPath, viewerEl, imagePath) {
  if (viewerEl) viewerEl.hidden = true;
  if (fallbackPath) {
    fallbackPath.textContent = imagePath || 'assets/360/<photo>.jpg';
  }
  if (fallbackEl) fallbackEl.hidden = false;
}

function checkImageExists(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(false);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

/**
 * Open the 360° viewer modal for a given panorama node.
 * @param {object} panoNode - { id, label, image, x, y, hotSpots? }
 * @param {Array<object>} [floorPanoramas=[]] - Sibling panorama nodes on the same floor
 */
export async function openPanoViewer(panoNode, floorPanoramas = []) {
  if (!panoNode) return;
  bindGlobalListeners();

  const { modal, title, viewerEl, fallbackEl, fallbackPath, stripEl, closeBtn } = getElements();
  if (!modal) return;

  destroyActiveViewer();

  if (title) title.textContent = panoNode.label || panoNode.id || '360° View';
  if (fallbackEl) fallbackEl.hidden = true;
  if (viewerEl) viewerEl.hidden = false;

  renderSpotStrip(stripEl, panoNode, floorPanoramas);

  modal.hidden = false;
  closeBtn?.focus();

  const exists = await checkImageExists(panoNode.image);
  // If user closed modal while checking image, abort cleanly
  if (modal.hidden) return;

  if (!exists || typeof window.pannellum === 'undefined') {
    showFallback(fallbackEl, fallbackPath, viewerEl, panoNode.image);
    return;
  }

  const hotSpots = Array.isArray(panoNode.hotSpots) ? panoNode.hotSpots : [];

  try {
    activeViewer = window.pannellum.viewer('pano-viewer', {
      type: 'equirectangular',
      panorama: panoNode.image,
      autoLoad: true,
      showControls: true,
      compass: false,
      hotSpots,
    });

    if (typeof activeViewer.on === 'function') {
      activeViewer.on('error', () => {
        destroyActiveViewer();
        showFallback(fallbackEl, fallbackPath, viewerEl, panoNode.image);
      });
    }
  } catch (err) {
    console.warn('[panoView] Pannellum initialization failed:', err);
    destroyActiveViewer();
    showFallback(fallbackEl, fallbackPath, viewerEl, panoNode.image);
  }
}

/**
 * Close the 360° viewer modal and destroy the Pannellum instance.
 */
export function closePanoViewer() {
  destroyActiveViewer();
  const { modal, fallbackEl, viewerEl } = getElements();
  if (fallbackEl) fallbackEl.hidden = true;
  if (viewerEl) viewerEl.hidden = false;
  if (modal) modal.hidden = true;
}
