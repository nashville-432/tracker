/**
 * js/landing.js
 * Phase 7B: Vintage cartographic scroll-driven landing page controller.
 * - Rotates ONLY the inner .map-inner layer (outer frame & label stay upright)
 * - Expands map container rightward while hiding "Scroll to Orient" on scroll
 * - Shows strictly ONE feature block at a time in the left slot
 * - Wires #back-to-landing click handler to return from the main app
 */

(function initLandingPage() {
  const landingView = document.getElementById('view-landing');
  if (!landingView) return;

  const nav = landingView.querySelector('.lp-nav');
  const indicator = landingView.querySelector('.lp-nav-indicator');
  const navButtons = Array.from(landingView.querySelectorAll('.lp-nav-btn'));
  const scrollTrack = landingView.querySelector('.lp-scroll-track');
  const stageGrid = landingView.querySelector('.lp-stage-grid');
  const mapInner = landingView.querySelector('#lp-map-inner');
  const mapImg = landingView.querySelector('#lp-map-image');
  const mapFallback = landingView.querySelector('#lp-map-fallback');
  const entrancePin = landingView.querySelector('#lp-entrance-pin');
  const compassProgress = landingView.querySelector('.lp-compass-progress');
  const heroLeft = landingView.querySelector('#lp-hero-left');
  const heroRight = landingView.querySelector('#lp-hero-right');
  const storyBlocks = Array.from(landingView.querySelectorAll('.lp-story-block'));
  const ctaBar = landingView.querySelector('#lp-cta-bar');
  const enterCta = landingView.querySelector('#lp-enter-cta');
  const backToLandingBtn = document.getElementById('back-to-landing');

  // Activate landing mode on load
  document.body.classList.add('is-landing-active');
  landingView.hidden = false;

  // Gracefully hide broken map image and keep parchment grid fallback
  if (mapImg && mapFallback) {
    mapImg.addEventListener('load', () => {
      mapFallback.hidden = true;
      mapImg.hidden = false;
    });
    mapImg.addEventListener('error', () => {
      mapImg.hidden = true;
      mapFallback.hidden = false;
    });
    if (mapImg.complete && mapImg.naturalWidth > 0) {
      mapFallback.hidden = true;
      mapImg.hidden = false;
    }
  }

  // Fluid sliding indicator for desktop pill nav
  function moveIndicator(activeBtn) {
    if (!nav || !indicator || !activeBtn) return;
    navButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn === activeBtn);
      btn.setAttribute('aria-pressed', String(btn === activeBtn));
    });
    const navRect = nav.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    indicator.style.width = `${btnRect.width}px`;
    indicator.style.transform = `translateX(${btnRect.left - navRect.left - 6}px)`;
  }

  function enterApp(targetView = 'map') {
    document.body.classList.remove('is-landing-active');
    landingView.hidden = true;
    const appTab = document.querySelector(`.app-header .nav-tab[data-view="${targetView}"]`);
    if (appTab) {
      appTab.click();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function returnToLanding() {
    document.body.classList.add('is-landing-active');
    landingView.hidden = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    requestAnimationFrame(() => {
      moveIndicator(navButtons[0]);
      updateOnScroll();
    });
  }

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      moveIndicator(btn);
      const action = btn.dataset.lpTarget;
      if (action === 'map' || action === 'timetable' || action === 'live') {
        enterApp(action);
      }
    });
  });

  if (enterCta) {
    enterCta.addEventListener('click', () => enterApp('map'));
  }

  if (backToLandingBtn) {
    backToLandingBtn.addEventListener('click', returnToLanding);
  }

  // Compass ring dash length setup (zero text elements)
  let ringLength = 1000;
  if (compassProgress && typeof compassProgress.getTotalLength === 'function') {
    ringLength = compassProgress.getTotalLength();
    compassProgress.style.strokeDasharray = `${ringLength}`;
    compassProgress.style.strokeDashoffset = `${ringLength}`;
  }

  // Scroll-driven animation loop
  let ticking = false;

  function updateOnScroll() {
    ticking = false;
    if (!scrollTrack || landingView.hidden) return;

    const rect = scrollTrack.getBoundingClientRect();
    const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
    const raw = -rect.top / maxScroll;
    const progress = Math.min(1, Math.max(0, raw));

    // Compass progress stroke sweep
    if (compassProgress) {
      compassProgress.style.strokeDashoffset = `${ringLength * (1 - progress)}`;
    }

    // Rotate ONLY the inner map layer 180 degrees over the first 45% of scroll
    const rotateProgress = Math.min(1, progress / 0.45);
    const rotation = rotateProgress * 180;
    if (mapInner) {
      mapInner.style.transform = `rotate(${rotation.toFixed(2)}deg)`;
    }

    // Drop entrance pin once inner map has turned past halfway
    if (entrancePin) {
      entrancePin.classList.toggle('is-visible', rotateProgress >= 0.65);
    }

    // Rightward expansion + hide "Scroll to Orient" once scrolling begins
    const isExpanded = progress > 0.06;
    if (stageGrid) {
      stageGrid.classList.toggle('is-expanded', isExpanded);
    }
    if (heroRight) {
      heroRight.classList.toggle('is-hidden', isExpanded);
      heroRight.classList.toggle('is-highlighted', !isExpanded);
    }

    // Strictly ONE visible card in the left slot at any scroll step
    let activeStoryIdx = -1;
    if (progress >= 0.16 && progress < 0.42) activeStoryIdx = 0;
    else if (progress >= 0.42 && progress < 0.68) activeStoryIdx = 1;
    else if (progress >= 0.68) activeStoryIdx = 2;

    if (heroLeft) {
      heroLeft.classList.toggle('is-visible', activeStoryIdx === -1);
      heroLeft.classList.toggle('is-highlighted', activeStoryIdx === -1);
    }
    storyBlocks.forEach((block, idx) => {
      block.classList.toggle('is-active', idx === activeStoryIdx);
    });

    // Final CTA reveal
    if (ctaBar) {
      ctaBar.classList.toggle('is-ready', progress >= 0.78);
    }
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', () => {
    const active = navButtons.find((b) => b.classList.contains('is-active')) || navButtons[0];
    moveIndicator(active);
    requestTick();
  });

  // Initial paint
  requestAnimationFrame(() => {
    moveIndicator(navButtons[0]);
    updateOnScroll();
  });
})();
