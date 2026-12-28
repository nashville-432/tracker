/**
 * js/landing.js
 * Centered circular compass ring landing page controller.
 * - Keeps the compass ring centered throughout the entire scroll
 * - Cycles strictly ONE feature card inside the ring per scroll segment
 * - Animates the compass ring progress stroke-dashoffset
 * - Wires the "Enter Navigator" CTA into window.rnsitNavigate('map')
 */

(function initLandingPage() {
  const landingView = document.getElementById('view-landing');
  if (!landingView) return;

  const scrollTrack = landingView.querySelector('.lp-scroll-track');
  const compassProgress = landingView.querySelector('.lp-compass-progress');
  const heroLeft = landingView.querySelector('#lp-hero-left');
  const storyBlocks = Array.from(landingView.querySelectorAll('.lp-story-block'));
  const ctaBar = landingView.querySelector('#lp-cta-bar');
  const enterCta = landingView.querySelector('#lp-enter-cta');

  if (enterCta) {
    enterCta.addEventListener('click', () => {
      if (typeof window.rnsitNavigate === 'function') {
        window.rnsitNavigate('map');
      }
    });
  }

  let ringLength = 1000;
  if (compassProgress && typeof compassProgress.getTotalLength === 'function') {
    ringLength = compassProgress.getTotalLength();
    compassProgress.style.strokeDasharray = `${ringLength}`;
    compassProgress.style.strokeDashoffset = `${ringLength}`;
  }

  let ticking = false;

  function updateOnScroll() {
    ticking = false;
    if (!scrollTrack || landingView.hidden) return;

    const rect = scrollTrack.getBoundingClientRect();
    const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
    const raw = -rect.top / maxScroll;
    const q = Math.min(1, Math.max(0, raw));

    // Compass ring stroke sweep
    if (compassProgress) {
      compassProgress.style.strokeDashoffset = `${ringLength * (1 - q)}`;
    }

    // Strictly ONE visible card inside the center ring at any scroll step
    let activeStoryIdx = -1;
    if (q >= 0.16 && q < 0.44) activeStoryIdx = 0;
    else if (q >= 0.44 && q < 0.72) activeStoryIdx = 1;
    else if (q >= 0.72) activeStoryIdx = 2;

    if (heroLeft) {
      heroLeft.classList.toggle('is-visible', activeStoryIdx === -1);
      heroLeft.classList.toggle('is-highlighted', activeStoryIdx === -1);
    }
    storyBlocks.forEach((block, idx) => {
      block.classList.toggle('is-active', idx === activeStoryIdx);
    });

    if (ctaBar) {
      ctaBar.classList.toggle('is-ready', q >= 0.78);
    }
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);

  requestAnimationFrame(updateOnScroll);
})();
