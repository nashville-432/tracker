/**
 * js/liveLocation.js
 * Phase 4: Supabase Realtime Broadcast/Presence peer GPS sharing.
 * Gracefully falls back to Local Demo Mode when Supabase keys are empty.
 */

import { SUPABASE_URL, SUPABASE_ANON_KEY, CAMPUS_BOUNDS } from './config.js';
import { updatePeerMarkers } from './mapView.js';

const SIMULATED_PEERS = [
  { id: 'demo-peer-1', name: 'Aarav (Demo)', lat: 12.9024, lng: 77.5186 },
  { id: 'demo-peer-2', name: 'Diya (Demo)', lat: 12.9019, lng: 77.5198 },
];

function hasSupabaseKeys() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Project GPS lat/lng to map stage percentages (clamped to 5–95%).
 */
function latLngToPercent(lat, lng) {
  const latSpan = CAMPUS_BOUNDS.maxLat - CAMPUS_BOUNDS.minLat || 1;
  const lngSpan = CAMPUS_BOUNDS.maxLng - CAMPUS_BOUNDS.minLng || 1;
  const rawX = ((lng - CAMPUS_BOUNDS.minLng) / lngSpan) * 100;
  const rawY = ((CAMPUS_BOUNDS.maxLat - lat) / latSpan) * 100;
  return {
    x: clamp(rawX, 5, 95),
    y: clamp(rawY, 5, 95),
  };
}

function formatTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function createClientId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID().slice(0, 8);
  }
  return `peer-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Initialize the Live Share panel and peer tracking.
 */
export function initLiveLocation() {
  const statusEl = document.getElementById('live-status');
  const bannerEl = document.getElementById('live-banner');
  const nameInput = document.getElementById('live-name');
  const sessionInput = document.getElementById('live-session');
  const startBtn = document.getElementById('live-start');
  const stopBtn = document.getElementById('live-stop');
  const simBtn = document.getElementById('live-simulate');
  const peerListEl = document.getElementById('live-peer-list');
  const liveMapEl = document.getElementById('live-map-canvas');
  const viewLiveEl = document.getElementById('view-live');

  if (!statusEl || !startBtn || !stopBtn || !peerListEl) return;

  // Compact embedded Leaflet OpenStreetMap view inside Live Share tab
  let liveMap = null;
  let livePeerLayer = null;

  function ensureLiveMap() {
    if (!liveMapEl || liveMap || typeof L === 'undefined') return;
    liveMap = L.map(liveMapEl, {
      center: [12.9022, 77.5186],
      zoom: 17,
      minZoom: 15,
      maxZoom: 20,
      zoomControl: true,
      attributionControl: true,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 20,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(liveMap);
    livePeerLayer = L.layerGroup().addTo(liveMap);
  }

  function updateLiveMapMarkers(peerArray) {
    if (!liveMap || !livePeerLayer || typeof L === 'undefined') return;
    livePeerLayer.clearLayers();
    peerArray.forEach((peer) => {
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
      L.marker([peer.lat, peer.lng], { icon, interactive: false }).addTo(livePeerLayer);
    });
  }

  ensureLiveMap();

  if (viewLiveEl) {
    const observer = new MutationObserver(() => {
      if (!viewLiveEl.hidden) {
        ensureLiveMap();
        setTimeout(() => liveMap?.invalidateSize(), 60);
      }
    });
    observer.observe(viewLiveEl, { attributes: true, attributeFilter: ['hidden', 'class'] });
  }

  const clientId = createClientId();
  const peers = new Map();
  let supabaseClient = null;
  let channel = null;
  let watchId = null;
  let isSharing = false;
  let demoInterval = null;
  let demoStep = 0;

  function setStatus(label, stateClass) {
    statusEl.textContent = label;
    statusEl.className = `live-status-pill is-${stateClass}`;
  }

  function renderPeers() {
    const peerArray = Array.from(peers.values()).map((peer) => {
      const coords = latLngToPercent(peer.lat, peer.lng);
      return { ...peer, x: coords.x, y: coords.y };
    });

    updatePeerMarkers(peerArray);
    updateLiveMapMarkers(peerArray);

    peerListEl.innerHTML = '';
    if (peerArray.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'peer-empty';
      empty.textContent = 'No active peers yet. Start sharing or simulate a peer dot.';
      peerListEl.appendChild(empty);
      return;
    }

    peerArray.forEach((peer) => {
      const li = document.createElement('li');
      li.className = 'peer-item';
      li.innerHTML = `
        <span class="peer-item-dot" aria-hidden="true"></span>
        <span class="peer-item-name">${peer.name}</span>
        <span class="peer-item-time">${formatTime(peer.updatedAt)}</span>
      `;
      peerListEl.appendChild(li);
    });
  }

  function updateButtons() {
    startBtn.disabled = isSharing;
    stopBtn.disabled = !isSharing;
  }

  function stopSharing() {
    if (watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
    if (demoInterval) {
      clearInterval(demoInterval);
      demoInterval = null;
    }
    if (channel) {
      try {
        channel.unsubscribe();
      } catch (err) {
        console.warn('[liveLocation] Unsubscribe warning:', err);
      }
      channel = null;
    }
    peers.delete(clientId);
    isSharing = false;
    updateButtons();
    renderPeers();

    if (hasSupabaseKeys()) {
      setStatus('Disconnected', 'offline');
    } else {
      setStatus('Demo Mode', 'demo');
    }
  }

  function broadcastSelf(name, lat, lng) {
    const payload = {
      id: clientId,
      name,
      lat,
      lng,
      updatedAt: new Date().toISOString(),
    };
    peers.set(clientId, payload);
    renderPeers();

    if (channel) {
      channel.send({
        type: 'broadcast',
        event: 'location',
        payload,
      });
    }
  }

  function startSharing() {
    const displayName = (nameInput?.value || '').trim() || 'Me';
    const sessionCode = (sessionInput?.value || '').trim().toUpperCase() || 'RNSIT-DEMO';
    if (sessionInput) sessionInput.value = sessionCode;

    if (!hasSupabaseKeys()) {
      setStatus('Demo Mode', 'demo');
      if (bannerEl) {
        bannerEl.textContent = 'Supabase keys not set — running in Local Demo Mode';
        bannerEl.hidden = false;
      }
      isSharing = true;
      updateButtons();

      // Plot self in demo mode using geolocation if available, otherwise center placeholder
      if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            broadcastSelf(displayName, pos.coords.latitude, pos.coords.longitude);
          },
          () => {
            broadcastSelf(displayName, 12.9025, 77.5190);
          },
          { enableHighAccuracy: true, maximumAge: 5000 }
        );
      } else {
        broadcastSelf(displayName, 12.9025, 77.5190);
      }
      return;
    }

    if (!supabaseClient) {
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }

    setStatus('Connecting…', 'demo');
    channel = supabaseClient.channel(`rnsit-live:${sessionCode}`, {
      config: { broadcast: { self: false } },
    });

    channel
      .on('broadcast', { event: 'location' }, ({ payload }) => {
        if (!payload || !payload.id) return;
        peers.set(payload.id, payload);
        renderPeers();
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setStatus('Live', 'live');
          isSharing = true;
          updateButtons();

          if (navigator.geolocation) {
            watchId = navigator.geolocation.watchPosition(
              (pos) => {
                broadcastSelf(displayName, pos.coords.latitude, pos.coords.longitude);
              },
              (err) => {
                console.warn('[liveLocation] Geolocation error:', err.message);
                if (bannerEl) {
                  bannerEl.textContent = `GPS error: ${err.message}. Check HTTPS & location permission.`;
                  bannerEl.hidden = false;
                }
              },
              { enableHighAccuracy: true, maximumAge: 4000 }
            );
          }
        }
      });
  }

  function simulatePeer() {
    demoStep += 1;
    const base = SIMULATED_PEERS[demoStep % SIMULATED_PEERS.length];
    const jitterLat = ((demoStep % 5) - 2) * 0.0002;
    const jitterLng = ((demoStep % 3) - 1) * 0.00025;
    peers.set(base.id, {
      id: base.id,
      name: base.name,
      lat: base.lat + jitterLat,
      lng: base.lng + jitterLng,
      updatedAt: new Date().toISOString(),
    });
    renderPeers();
  }

  // Initial state
  if (hasSupabaseKeys()) {
    setStatus('Disconnected', 'offline');
    if (bannerEl) bannerEl.hidden = true;
  } else {
    setStatus('Demo Mode', 'demo');
    if (bannerEl) {
      bannerEl.textContent = 'Supabase keys not set — running in Local Demo Mode';
      bannerEl.hidden = false;
    }
  }

  startBtn.addEventListener('click', startSharing);
  stopBtn.addEventListener('click', stopSharing);
  simBtn?.addEventListener('click', simulatePeer);

  updateButtons();
  renderPeers();
}
