/**
 * js/app.js
 * Phase 7C: Unified persistent sliding pill nav + main view switcher
 * (Overview / Map / Floor / Timetable / Live Share).
 */

import { initMapView } from './mapView.js';
import { openBlockFloorView } from './floorView.js';
import { initLiveLocation } from './liveLocation.js';
import { initTimetable } from './timetable.js';

const landingView = document.getElementById('view-landing');
const viewSections = {
  map: document.getElementById('view-map'),
  floor: document.getElementById('view-floor'),
  timetable: document.getElementById('view-timetable'),
  live: document.getElementById('view-live'),
};

const navContainer = document.getElementById('unified-nav');
const navSlider = document.getElementById('nav-slider');
const navButtons = Array.from(document.querySelectorAll('.unified-nav-btn[data-nav]'));
const filterButtons = document.querySelectorAll('.filter-chip[data-filter]');
const mapStage = document.getElementById('map-stage');

let mapController = null;
let currentNavKey = 'landing';

function positionSlider(targetBtn) {
  if (!navSlider || !targetBtn) return;
  navSlider.style.width = `${targetBtn.offsetWidth}px`;
  navSlider.style.transform = `translateX(${targetBtn.offsetLeft - 6}px)`;
}

function updateNavUI(activeKey) {
  currentNavKey = activeKey;
  let activeBtn = navButtons[0];
  navButtons.forEach((btn) => {
    const isActive = btn.dataset.nav === activeKey;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
    if (isActive) activeBtn = btn;
  });
  positionSlider(activeBtn);
}

function switchView(targetView) {
  if (targetView === 'landing') {
    document.body.classList.add('is-landing-active');
    if (landingView) landingView.hidden = false;
    updateNavUI('landing');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  document.body.classList.remove('is-landing-active');
  if (landingView) landingView.hidden = true;

  Object.entries(viewSections).forEach(([key, section]) => {
    if (!section) return;
    const isActive = key === targetView;
    section.hidden = !isActive;
    section.classList.toggle('is-active', isActive);
  });

  const navKey = targetView === 'floor' ? 'map' : targetView;
  updateNavUI(navKey);

  if (targetView === 'map') {
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 50);
  } else if (mapController) {
    mapController.clearSelection();
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openEmbeddedPrototype(code, title, src) {
  const container = viewSections.floor;
  if (!container) return;

  container.innerHTML = `
    <div class="floor-header">
      <button type="button" class="btn-back" data-proto-back>← Back to Campus Map</button>
      <div class="floor-heading">
        <span class="drawer-code">${code}</span>
        <h2 class="floor-title">${title}</h2>
      </div>
    </div>
    <div class="mech-iframe-wrap">
      <iframe
        class="mech-iframe"
        src="${src}"
        title="${title} Interactive Floor Plan"
      ></iframe>
    </div>
  `;

  container.querySelector('[data-proto-back]')?.addEventListener('click', () => {
    switchView('map');
  });
}

function handleOpenFloorPlan(block) {
  switchView('floor');
  if (block.code === 'MECH') {
    openEmbeddedPrototype('MECH', 'Mechanical Block', './mech-prototype.html');
    return;
  }
  if (block.code === 'CY') {
    openEmbeddedPrototype('CY', 'Cybersecurity Block', './cy-prototype.html');
    return;
  }
  if (block.code === 'ADM') {
    openEmbeddedPrototype('ADM', 'Admin Block', './admin-prototype.html');
    return;
  }
  if (block.code === 'AUDI' || block.code === 'LIB' || block.code === 'FC') {
    openEmbeddedPrototype(block.code, block.name || block.code, './audi-prototype.html');
    return;
  }
  openBlockFloorView(block.code, {
    container: viewSections.floor,
    onBack: () => switchView('map'),
  });
}

// Expose global hook for landing.js CTA ("Enter Navigator")
window.rnsitNavigate = switchView;

// Bind unified pill nav clicks
navButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.nav;
    if (target) switchView(target);
  });
});

// Recalculate slider on resize so it stays aligned across viewports
window.addEventListener('resize', () => {
  const activeBtn = navButtons.find((b) => b.dataset.nav === currentNavKey) || navButtons[0];
  positionSlider(activeBtn);
});

// Initialize starting view on Overview (landing)
document.body.classList.add('is-landing-active');
if (landingView) landingView.hidden = false;
requestAnimationFrame(() => updateNavUI('landing'));

// Initialize Map View
mapController = await initMapView({
  container: mapStage,
  filterButtons,
  onOpenFloorPlan: handleOpenFloorPlan,
});

// Initialize Live Peer Location Sharing (Phase 4)
initLiveLocation();

// Initialize Timetable Sync (Phase 5)
initTimetable({
  onLocate: ({ blockCode }) => {
    if (
      blockCode === 'MECH' ||
      blockCode === 'CY' ||
      blockCode === 'ADM' ||
      blockCode === 'AUDI' ||
      blockCode === 'LIB' ||
      blockCode === 'FC'
    ) {
      handleOpenFloorPlan({ code: blockCode });
    } else {
      switchView('map');
    }
  },
});
