/**
 * js/app.js
 * Main view switcher (Map / Floor / Timetable / Live Share).
 * Uses floating pin bubble in mapView.js; opens mech-prototype.html in same tab for MECH.
 */

import { initMapView } from './mapView.js';
import { openBlockFloorView } from './floorView.js';
import { initLiveLocation } from './liveLocation.js';
import { initTimetable } from './timetable.js';

const viewSections = {
  map: document.getElementById('view-map'),
  floor: document.getElementById('view-floor'),
  timetable: document.getElementById('view-timetable'),
  live: document.getElementById('view-live'),
};

const navButtons = document.querySelectorAll('.nav-tab[data-view]');
const filterButtons = document.querySelectorAll('.filter-chip[data-filter]');
const mapStage = document.getElementById('map-stage');

let mapController = null;

function switchView(targetView) {
  Object.entries(viewSections).forEach(([key, section]) => {
    if (!section) return;
    const isActive = key === targetView;
    section.hidden = !isActive;
    section.classList.toggle('is-active', isActive);
  });

  navButtons.forEach((btn) => {
    const isActive =
      btn.dataset.view === targetView || (targetView === 'floor' && btn.dataset.view === 'map');
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  if (targetView !== 'map' && mapController) {
    mapController.clearSelection();
  }
}

function openMechPrototype() {
  const container = viewSections.floor;
  if (!container) return;

  container.innerHTML = `
    <div class="floor-header">
      <button type="button" class="btn-back" data-mech-back>← Back to Campus Map</button>
      <div class="floor-heading">
        <span class="drawer-code">MECH</span>
        <h2 class="floor-title">Mechanical Block</h2>
      </div>
    </div>
    <div class="mech-iframe-wrap">
      <iframe
        class="mech-iframe"
        src="./mech-prototype.html"
        title="Mechanical Block Interactive Floor Plan"
      ></iframe>
    </div>
  `;

  container.querySelector('[data-mech-back]')?.addEventListener('click', () => {
    switchView('map');
  });
}

function handleOpenFloorPlan(block) {
  switchView('floor');
  if (block.code === 'MECH') {
    openMechPrototype();
    return;
  }
  openBlockFloorView(block.code, {
    container: viewSections.floor,
    onBack: () => switchView('map'),
  });
}

// Bind tab navigation
navButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.view;
    if (target && viewSections[target]) {
      switchView(target);
    }
  });
});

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
    if (blockCode === 'MECH' || blockCode === 'CY' || blockCode === 'NB') {
      handleOpenFloorPlan({ code: blockCode });
    } else {
      switchView('map');
    }
  },
});
