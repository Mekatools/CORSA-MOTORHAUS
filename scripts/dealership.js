import { SUPERCAR_FLEET } from './fleet.js';
import { createStudioAtmosphere, playEngineNote } from './atmosphere.js';

/**
 * CORSA MOTORHAUS — Master Dealership Conductor
 * Coordinates WebGL Chiaroscuro lighting, Lenis + GSAP choreography,
 * Horizontal Icons Podium, Fleet Filtering/Sorting, Inspector Theater, and Comparison Matrix.
 */
function initDealership() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const Lenis = window.Lenis;

  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  // 1. Continuous WebGL Chiaroscuro Studio Atmosphere
  createStudioAtmosphere(document.getElementById('atelier-atmosphere'));

  const state = {
    filter: 'all',
    sort: 'curated',
    compareIds: [],
    activeCar: null,
    scrollVelocity: 0,
  };

  // ------------------------------------------------------------------------
  // 2. Smooth Inertial Scroll (Lenis + GSAP Sync)
  // ------------------------------------------------------------------------
  let lenis = null;
  if (Lenis && !prefersReducedMotion) {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenis.on('scroll', (e) => {
      state.scrollVelocity = e.velocity || 0;
      ScrollTrigger?.update();
    });

    if (gsap) {
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => {
        lenis.raf(t);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  // ------------------------------------------------------------------------
  // 3. Split-Character Hero Reveal, Section Reveals & Magnetic Buttons
  // ------------------------------------------------------------------------
  if (gsap && !prefersReducedMotion) {
    const heroLines = document.querySelectorAll('[data-split-chars] .line-inner');
    const chars = [];

    heroLines.forEach((line) => {
      const text = line.textContent;
      line.textContent = '';
      for (const ch of text) {
        const span = document.createElement('span');
        span.className = 'char-span';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        line.appendChild(span);
        chars.push(span);
      }
    });

    if (chars.length) {
      gsap.from(chars, {
        yPercent: 112,
        rotateZ: 5,
        opacity: 0,
        duration: 1.05,
        stagger: 0.03,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
      });
    }

    if (ScrollTrigger) {
      document.querySelectorAll('[data-reveal-lines]').forEach((el) => {
        gsap.from(el, {
          y: 36,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }

    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'elastic.out(1, 0.45)' });
      const my = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'elastic.out(1, 0.45)' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.22);
        my((e.clientY - (r.top + r.height / 2)) * 0.22);
      });
      el.addEventListener('pointerleave', () => {
        mx(0);
        my(0);
      });
    });
  }

  function bindTiltCards(scope = document) {
    if (!gsap || prefersReducedMotion) return;
    scope.querySelectorAll('[data-tilt-card]').forEach((card) => {
      if (card.dataset.tiltBound === '1') return;
      card.dataset.tiltBound = '1';

      const rx = gsap.quickTo(card, 'rotationX', { duration: 0.45, ease: 'power3.out' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: 0.45, ease: 'power3.out' });
      card.style.transformPerspective = '950px';

      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        rx(-ny * 8);
        ry(nx * 10);
      });

      card.addEventListener('pointerleave', () => {
        rx(0);
        ry(0);
      });
    });
  }
  bindTiltCards();

  // ------------------------------------------------------------------------
  // 4. Velocity-Coupled Opposing Marquee Ribbons
  // ------------------------------------------------------------------------
  const ribbons = Array.from(document.querySelectorAll('.ribbon-track[data-ribbon-dir]')).map((el) => {
    el.innerHTML = el.innerHTML + el.innerHTML;
    return {
      el,
      dir: Number(el.dataset.ribbonDir) || 1,
      x: 0,
      baseSpeed: 0.55,
    };
  });

  if (gsap && !prefersReducedMotion && ribbons.length) {
    gsap.ticker.add(() => {
      const vel = state.scrollVelocity;
      const skew = Math.max(-12, Math.min(12, vel * 0.4));

      ribbons.forEach((r) => {
        const halfWidth = r.el.scrollWidth / 2;
        if (!halfWidth) return;
        const boost = Math.min(7, Math.abs(vel) * 0.14);
        r.x -= r.dir * (r.baseSpeed + boost);

        if (r.x <= -halfWidth) r.x += halfWidth;
        if (r.x >= 0) r.x -= halfWidth;

        r.el.style.transform = `translate3d(${r.x.toFixed(2)}px, 0, 0) skewX(${(skew * r.dir).toFixed(2)}deg)`;
      });
      state.scrollVelocity *= 0.92;
    });
  }

  // ------------------------------------------------------------------------
  // 5. Horizontal Icons Podium (Scroll-Pinned Showcase)
  // ------------------------------------------------------------------------
  const podiumSection = document.getElementById('icons-podium');
  const podiumRail = document.getElementById('podium-rail');

  if (gsap && ScrollTrigger && podiumSection && podiumRail && !prefersReducedMotion) {
    gsap.to(podiumRail, {
      x: () => -(podiumRail.scrollWidth - window.innerWidth + 48),
      ease: 'none',
      scrollTrigger: {
        trigger: podiumSection,
        pin: true,
        scrub: 1,
        end: () => `+=${Math.max(400, podiumRail.scrollWidth - window.innerWidth + 140)}`,
        invalidateOnRefresh: true,
      },
    });
  }

  document.querySelectorAll('.podium-card[data-inspect-id]').forEach((card) => {
    card.addEventListener('click', () => {
      openInspector(card.dataset.inspectId);
    });
  });

  // Hero Cold Start Audio Preview
  document.getElementById('btn-hero-rev')?.addEventListener('click', () => {
    playEngineNote('v12');
  });

  // ------------------------------------------------------------------------
  // 6. Dealership Vault: Filter, Sort & Render Supercar Fleet
  // ------------------------------------------------------------------------
  const fleetGrid = document.getElementById('fleet-grid');

  function getFilteredFleet() {
    let list = SUPERCAR_FLEET.filter((car) =>
      state.filter === 'all' ? true : car.categories.includes(state.filter)
    );

    if (state.sort === 'hp-desc') {
      list = [...list].sort((a, b) => b.hp - a.hp);
    } else if (state.sort === 'accel-asc') {
      list = [...list].sort((a, b) => a.accel - b.accel);
    } else if (state.sort === 'price-desc') {
      list = [...list].sort((a, b) => b.priceNum - a.priceNum);
    }
    return list;
  }

  function renderFleet(animate = false) {
    if (!fleetGrid) return;
    const cars = getFilteredFleet();

    fleetGrid.innerHTML = cars
      .map((car) => {
        const hasAlt = car.photos.length > 1;
        const isCompared = state.compareIds.includes(car.id);
        return `
          <article class="car-card" data-tilt-card>
            <div class="car-photo-stage ${hasAlt ? 'has-alt' : ''}" data-open-id="${car.id}">
              <span class="car-tag">${car.badge}</span>
              <img src="${car.photos[0]}" alt="${car.brand} ${car.model}" class="img-primary" loading="lazy" />
              ${hasAlt ? `<img src="${car.photos[1]}" alt="${car.brand} ${car.model} alternate view" class="img-alt" loading="lazy" />` : ''}
            </div>

            <div class="car-body">
              <div class="car-top-row">
                <div>
                  <span class="car-brand">${car.brand} &middot; ${car.year}</span>
                  <h3 class="car-title">${car.model}</h3>
                </div>
                <span class="car-price">${car.price}</span>
              </div>

              <div class="car-metrics">
                <div><span>Power</span><strong>${car.hp} HP</strong></div>
                <div><span>0–100</span><strong>${car.accel.toFixed(1)} s</strong></div>
                <div><span>V-Max</span><strong>${car.topSpeed} km/h</strong></div>
              </div>

              <div class="car-actions">
                <button type="button" class="btn-inspect" data-open-id="${car.id}">Inspect Machine</button>
                <button type="button" class="btn-compare ${isCompared ? 'is-selected' : ''}" data-compare-id="${car.id}">
                  ${isCompared ? 'Added ✓' : '+ Compare'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    bindTiltCards(fleetGrid);

    fleetGrid.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', () => openInspector(el.dataset.openId));
    });

    fleetGrid.querySelectorAll('[data-compare-id]').forEach((btn) => {
      btn.addEventListener('click', () => toggleCompare(btn.dataset.compareId));
    });

    if (animate && gsap && !prefersReducedMotion) {
      gsap.from(fleetGrid.children, {
        y: 26,
        opacity: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }
  }

  document.querySelectorAll('.filter-btn[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.filter = btn.dataset.filter;
      renderFleet(true);
      ScrollTrigger?.refresh();
    });
  });

  document.getElementById('vault-sort')?.addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderFleet(true);
  });

  renderFleet(false);

  // ------------------------------------------------------------------------
  // 7. Full-Screen Supercar Inspector Theater Modal
  // ------------------------------------------------------------------------
  const inspectorModal = document.getElementById('inspector-modal');
  const modalMainImg = document.getElementById('modal-main-img');
  const modalThumbs = document.getElementById('modal-thumbs');
  const modalFinishBadge = document.getElementById('modal-finish-badge');
  const modalBrand = document.getElementById('modal-car-brand');
  const modalName = document.getElementById('modal-car-name');
  const modalPrice = document.getElementById('modal-car-price');
  const modalStory = document.getElementById('modal-car-story');
  const modalSpecsGrid = document.getElementById('modal-specs-grid');

  function setPhotoGrade(grade) {
    if (!modalMainImg) return;
    modalMainImg.classList.remove('grade-stealth', 'grade-cinema');
    if (grade === 'stealth') {
      modalMainImg.classList.add('grade-stealth');
      if (modalFinishBadge) modalFinishBadge.textContent = 'Stealth Monochrome Preview';
    } else if (grade === 'cinema') {
      modalMainImg.classList.add('grade-cinema');
      if (modalFinishBadge) modalFinishBadge.textContent = 'Corsa Cinema Grade';
    } else {
      if (modalFinishBadge) modalFinishBadge.textContent = 'Factory Finish';
    }
    document.querySelectorAll('.grade-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.grade === grade);
    });
  }

  function openInspector(carId) {
    const car = SUPERCAR_FLEET.find((c) => c.id === carId);
    if (!car || !inspectorModal) return;

    state.activeCar = car;
    if (modalBrand) modalBrand.textContent = `${car.brand} · ${car.year} · ${car.badge}`;
    if (modalName) modalName.textContent = car.model;
    if (modalPrice) modalPrice.textContent = car.price;
    if (modalStory) modalStory.textContent = car.story;

    if (modalMainImg) {
      modalMainImg.src = car.photos[0];
      modalMainImg.alt = `${car.brand} ${car.model}`;
    }
    setPhotoGrade('factory');

    if (modalThumbs) {
      modalThumbs.innerHTML = car.photos
        .map(
          (src, idx) => `
          <button type="button" class="thumb-btn ${idx === 0 ? 'is-active' : ''}" data-photo-idx="${idx}">
            <img src="${src}" alt="Angle ${idx + 1}" />
          </button>`
        )
        .join('');

      modalThumbs.querySelectorAll('.thumb-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.photoIdx);
          if (modalMainImg) modalMainImg.src = car.photos[i];
          modalThumbs.querySelectorAll('.thumb-btn').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
        });
      });
    }

    if (modalSpecsGrid) {
      modalSpecsGrid.innerHTML = `
        <div><span>Powertrain</span><strong>${car.engine}</strong></div>
        <div><span>Output</span><strong>${car.hp} HP</strong></div>
        <div><span>0–100 km/h</span><strong>${car.accel.toFixed(1)} Seconds</strong></div>
        <div><span>Top Speed</span><strong>${car.topSpeed} km/h</strong></div>
        <div><span>Dry / Curb Weight</span><strong>${car.weight}</strong></div>
        <div><span>Drivetrain</span><strong>${car.drivetrain}</strong></div>
      `;
    }

    inspectorModal.hidden = false;
    lenis?.stop();
  }

  function closeInspector() {
    if (!inspectorModal) return;
    inspectorModal.hidden = true;
    lenis?.start();
  }

  document.querySelectorAll('.grade-btn[data-grade]').forEach((btn) => {
    btn.addEventListener('click', () => setPhotoGrade(btn.dataset.grade));
  });

  document.getElementById('btn-modal-rev')?.addEventListener('click', () => {
    if (state.activeCar) playEngineNote(state.activeCar.soundProfile);
  });

  document.getElementById('btn-modal-reserve')?.addEventListener('click', () => {
    const car = state.activeCar;
    closeInspector();
    const reqCar = document.getElementById('req-car');
    if (reqCar && car) reqCar.value = car.id;
    scrollToTarget('#concierge');
  });

  document.getElementById('btn-close-inspector')?.addEventListener('click', closeInspector);
  inspectorModal?.addEventListener('click', (e) => {
    if (e.target === inspectorModal) closeInspector();
  });

  // ------------------------------------------------------------------------
  // 8. Side-by-Side Comparison Dock & Telemetry Matrix
  // ------------------------------------------------------------------------
  const compareDock = document.getElementById('compare-dock');
  const compareCount = document.getElementById('compare-count');
  const compareNames = document.getElementById('compare-names');
  const compareModal = document.getElementById('compare-modal');
  const compareTableWrap = document.getElementById('compare-table-wrap');

  function updateCompareDock() {
    const selected = state.compareIds
      .map((id) => SUPERCAR_FLEET.find((c) => c.id === id))
      .filter(Boolean);

    if (!compareDock) return;
    compareDock.hidden = selected.length === 0;
    if (compareCount) compareCount.textContent = `${selected.length} / 3 Selected`;
    if (compareNames) compareNames.textContent = selected.map((c) => c.model).join('  ·  ');
  }

  function toggleCompare(carId) {
    const idx = state.compareIds.indexOf(carId);
    if (idx > -1) {
      state.compareIds.splice(idx, 1);
    } else {
      if (state.compareIds.length >= 3) state.compareIds.shift();
      state.compareIds.push(carId);
    }
    updateCompareDock();
    renderFleet(false);
  }

  document.getElementById('btn-clear-compare')?.addEventListener('click', () => {
    state.compareIds = [];
    updateCompareDock();
    renderFleet(false);
  });

  document.getElementById('btn-open-compare')?.addEventListener('click', () => {
    const cars = state.compareIds
      .map((id) => SUPERCAR_FLEET.find((c) => c.id === id))
      .filter(Boolean);
    if (cars.length < 2) {
      if (compareNames) compareNames.textContent = 'Select at least 2 supercars to compare';
      return;
    }

    const maxHp = Math.max(...cars.map((c) => c.hp));
    const minAccel = Math.min(...cars.map((c) => c.accel));
    const maxSpeed = Math.max(...cars.map((c) => c.topSpeed));

    if (compareTableWrap) {
      compareTableWrap.innerHTML = `
        <table class="compare-table">
          <thead>
            <tr>
              <th>Machine</th>
              ${cars
                .map(
                  (c) => `
                  <td class="compare-car-head">
                    <img src="${c.photos[0]}" alt="${c.brand} ${c.model}" />
                    <strong>${c.brand} ${c.model}</strong>
                  </td>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            <tr><th>Powertrain</th>${cars.map((c) => `<td>${c.engine}</td>`).join('')}</tr>
            <tr><th>Horsepower</th>${cars.map((c) => `<td class="${c.hp === maxHp ? 'compare-winner' : ''}">${c.hp} HP</td>`).join('')}</tr>
            <tr><th>0–100 km/h</th>${cars.map((c) => `<td class="${c.accel === minAccel ? 'compare-winner' : ''}">${c.accel.toFixed(1)} s</td>`).join('')}</tr>
            <tr><th>Top Speed</th>${cars.map((c) => `<td class="${c.topSpeed === maxSpeed ? 'compare-winner' : ''}">${c.topSpeed} km/h</td>`).join('')}</tr>
            <tr><th>Weight</th>${cars.map((c) => `<td>${c.weight}</td>`).join('')}</tr>
            <tr><th>Valuation</th>${cars.map((c) => `<td>${c.price}</td>`).join('')}</tr>
          </tbody>
        </table>
      `;
    }
    if (compareModal) {
      compareModal.hidden = false;
      lenis?.stop();
    }
  });

  function closeCompare() {
    if (!compareModal) return;
    compareModal.hidden = true;
    lenis?.start();
  }

  document.getElementById('btn-close-compare')?.addEventListener('click', closeCompare);
  compareModal?.addEventListener('click', (e) => {
    if (e.target === compareModal) closeCompare();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeInspector();
      closeCompare();
    }
  });

  // ------------------------------------------------------------------------
  // 9. Private Viewing Concierge Form & Smooth Anchor Navigation
  // ------------------------------------------------------------------------
  const reqCarSelect = document.getElementById('req-car');
  if (reqCarSelect) {
    reqCarSelect.innerHTML = SUPERCAR_FLEET.map(
      (c) => `<option value="${c.id}">${c.brand} ${c.model} (${c.price})</option>`
    ).join('');
  }

  const reqDate = document.getElementById('req-date');
  if (reqDate) {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    reqDate.value = tomorrow;
  }

  const conciergeForm = document.getElementById('concierge-form');
  const conciergeConfirm = document.getElementById('concierge-confirmation');
  conciergeForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const car = SUPERCAR_FLEET.find((c) => c.id === reqCarSelect?.value);
    const city = document.getElementById('req-city')?.value || 'Geneva Vault';
    const date = reqDate?.value || 'your selected date';
    const client = document.getElementById('req-name')?.value || 'Guest';
    const passCode = `CM-${Math.floor(1000 + Math.random() * 9000)}`;

    if (conciergeConfirm) {
      conciergeConfirm.textContent = `Vault Pass ${passCode} issued for ${client}: ${car ? `${car.brand} ${car.model}` : 'Allocation'} at ${city} on ${date}.`;
    }
  });

  function scrollToTarget(target) {
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.25 });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'smooth' });
    } else {
      document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      e.preventDefault();
      scrollToTarget(href);
    });
  });

  document.getElementById('btn-back-top')?.addEventListener('click', () => scrollToTarget(0));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDealership);
} else {
  initDealership();
}
