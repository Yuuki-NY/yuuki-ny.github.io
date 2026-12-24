(function () {
  const { PROJECTS, EXPERIENCES, LOCATIONS } = window.PORTFOLIO_DATA;

  /* ── THEME TOGGLE (LIGHT / DARK) ── */
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeLabel) themeLabel.textContent = theme === 'dark' ? 'Dark' : 'Light';
    localStorage.setItem('ny-portfolio-theme', theme);
    if (window._refreshMapTheme) window._refreshMapTheme();
  }

  applyTheme(localStorage.getItem('ny-portfolio-theme') || 'light');
  themeBtn?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  /* ── JS-RENDERED PROJECT CARDS & FILTERS ── */
  const projectsGrid = document.getElementById('projects-grid');
  const filterBtns = document.querySelectorAll('.filter-btn');

  function renderProjects(filter = 'ALL') {
    if (!projectsGrid) return;
    const list = filter === 'ALL'
      ? PROJECTS
      : PROJECTS.filter(p => (p.disciplines || []).includes(filter));

    projectsGrid.innerHTML = list.map(p => `
      <article class="project-card" tabindex="0" data-project="${p.id}">
        <div class="project-card-media">
          <img src="${p.cardImg}" alt="${p.title}" loading="lazy" decoding="async" />
          <span class="card-year-badge">${p.year}</span>
        </div>
        <div class="project-card-body">
          <div class="project-card-tag">${p.tag}</div>
          <h3 class="project-card-title">${p.title}</h3>
          <p class="project-card-desc">${p.overview.replace(/<[^>]+>/g, '')}</p>
          <div class="project-card-footer">
            <span class="project-card-tech">${p.cardTech || ''}</span>
            <span class="blueprint-link">Blueprint →</span>
          </div>
        </div>
      </article>
    `).join('');

    projectsGrid.querySelectorAll('.project-card').forEach(card => {
      const p = PROJECTS.find(x => x.id === card.dataset.project);
      if (!p) return;
      card.addEventListener('click', () => openModal(p));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(p); }
      });
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderProjects(btn.dataset.filter);
    });
  });

  renderProjects('ALL');

  /* ── EXPERIENCE TABS & SLIDESHOWS ── */
  const expTabsEl = document.getElementById('exp-tabs');
  const expPanelsEl = document.getElementById('exp-panels');

  if (expTabsEl && expPanelsEl) {
    expTabsEl.innerHTML = EXPERIENCES.map((e, i) => `
      <button class="exp-tab${i === 0 ? ' active' : ''}" type="button" data-idx="${i}">
        <span class="exp-tab-year">${e.year}</span>
        <span class="exp-tab-company">${e.company}</span>
      </button>
    `).join('');

    expPanelsEl.innerHTML = EXPERIENCES.map((e, i) => {
      const slidesHtml = e.slides && e.slides.length ? `
        <div class="exp-slideshow" data-slideshow>
          <div class="exp-slides-track-wrap">
            <div class="exp-slides-track">
              ${e.slides.map(s => `<div class="exp-slide"><img src="${s.src}" alt="${s.alt}" loading="lazy" decoding="async" /></div>`).join('')}
            </div>
          </div>
          <div class="exp-slide-controls">
            <button class="exp-slide-btn prev" type="button" aria-label="Previous slide">‹</button>
            <button class="exp-slide-btn next" type="button" aria-label="Next slide">›</button>
            <div class="exp-slide-dots"></div>
            <span class="exp-slide-counter">1 / ${e.slides.length}</span>
          </div>
        </div>` : '';

      return `
        <div class="exp-panel${i === 0 ? ' active' : ''}" data-idx="${i}">
          <div>
            <div class="exp-panel-role">${e.role}</div>
            <div class="exp-panel-sub"><span>${e.company}</span><span>${e.year}</span></div>
          </div>
          <div class="exp-panel-desc"><ul>${e.bullets.map(b => `<li>${b}</li>`).join('')}</ul></div>
          ${slidesHtml}
        </div>`;
    }).join('');

    expTabsEl.querySelectorAll('.exp-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const idx = tab.dataset.idx;
        expTabsEl.querySelectorAll('.exp-tab').forEach(t => t.classList.toggle('active', t.dataset.idx === idx));
        expPanelsEl.querySelectorAll('.exp-panel').forEach(p => p.classList.toggle('active', p.dataset.idx === idx));
      });
    });

    expPanelsEl.querySelectorAll('[data-slideshow]').forEach(ss => {
      const track = ss.querySelector('.exp-slides-track');
      const slides = ss.querySelectorAll('.exp-slide');
      const dotsEl = ss.querySelector('.exp-slide-dots');
      const counter = ss.querySelector('.exp-slide-counter');
      let cur = 0;

      slides.forEach((_, i) => {
        const d = document.createElement('button');
        d.type = 'button';
        d.className = 'exp-slide-dot' + (i === 0 ? ' active' : '');
        d.addEventListener('click', () => go(i));
        dotsEl.appendChild(d);
      });

      function go(i) {
        cur = (i + slides.length) % slides.length;
        track.style.transform = `translateX(-${cur * 100}%)`;
        dotsEl.querySelectorAll('.exp-slide-dot').forEach((d, idx) => d.classList.toggle('active', idx === cur));
        counter.textContent = `${cur + 1} / ${slides.length}`;
      }

      ss.querySelector('.prev').addEventListener('click', () => go(cur - 1));
      ss.querySelector('.next').addEventListener('click', () => go(cur + 1));
    });
  }

  /* ── STL VIEWER ── */
  let _stlViewer = null;
  class STLViewer {
    constructor(canvas, container) {
      this.canvas = canvas;
      this.container = container;
      this.mesh = null;
      this.wireframe = false;
      this.flatShade = false;
      this.orbit = { theta: 45, phi: 28, radius: 5, panX: 0, panY: 0 };
      this.dragging = false;
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setClearColor(0x0e0c0c, 1);
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
      this.scene.add(new THREE.AmbientLight(0xffffff, 0.5));
      const key = new THREE.DirectionalLight(0xffffff, 0.9);
      key.position.set(2, 3, 2);
      this.scene.add(key);
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(container);
      this._resize();
      this._bind();
      const loop = () => {
        this.rafId = requestAnimationFrame(loop);
        if (!this.dragging && this.mesh) this.orbit.theta += 0.12;
        const { theta, phi, radius, panX, panY } = this.orbit;
        const t = THREE.MathUtils.degToRad(theta), p = THREE.MathUtils.degToRad(phi);
        this.camera.position.set(panX + radius * Math.cos(p) * Math.sin(t), panY + radius * Math.sin(p), radius * Math.cos(p) * Math.cos(t));
        this.camera.lookAt(panX, panY, 0);
        this.renderer.render(this.scene, this.camera);
      };
      loop();
    }
    _resize() {
      const w = this.container.clientWidth, h = this.container.clientHeight;
      if (!w || !h) return;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    _bind() {
      const onDown = e => { this.dragging = true; this.lastX = e.clientX; this.lastY = e.clientY; };
      const onMove = e => {
        if (!this.dragging) return;
        this.orbit.theta -= (e.clientX - this.lastX) * 0.4;
        this.orbit.phi = Math.max(-89, Math.min(89, this.orbit.phi + (e.clientY - this.lastY) * 0.4));
        this.lastX = e.clientX; this.lastY = e.clientY;
      };
      const onUp = () => { this.dragging = false; };
      const onWheel = e => { e.preventDefault(); this.orbit.radius *= Math.exp(e.deltaY * 0.0015); };
      this.canvas.addEventListener('mousedown', onDown);
      this.canvas.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      this._cleanup = () => {
        this.canvas.removeEventListener('mousedown', onDown);
        this.canvas.removeEventListener('wheel', onWheel);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
    }
    load(url, color) {
      return fetch(url).then(r => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }).then(buf => {
        const view = new DataView(buf);
        const n = view.getUint32(80, true);
        const pos = new Float32Array(n * 9), norm = new Float32Array(n * 9);
        let o = 84;
        for (let i = 0; i < n; i++) {
          const nx = view.getFloat32(o, true), ny = view.getFloat32(o + 4, true), nz = view.getFloat32(o + 8, true);
          o += 12;
          for (let v = 0; v < 3; v++) {
            const vi = i * 9 + v * 3;
            pos[vi] = view.getFloat32(o, true); pos[vi + 1] = view.getFloat32(o + 4, true); pos[vi + 2] = view.getFloat32(o + 8, true);
            norm[vi] = nx; norm[vi + 1] = ny; norm[vi + 2] = nz; o += 12;
          }
          o += 2;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
        geo.center(); geo.computeBoundingSphere();
        this.orbit.radius = geo.boundingSphere.radius * 3;
        this.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25 }));
        this.mesh.rotation.x = -Math.PI / 2;
        this.scene.add(this.mesh);
        return n;
      });
    }
    destroy() { cancelAnimationFrame(this.rafId); this._ro.disconnect(); this._cleanup(); this.renderer.dispose(); }
    resetView() {
      if (!this.mesh) return;
      const r = this.mesh.geometry.boundingSphere.radius;
      this.orbit = { theta: 45, phi: 28, radius: r * 3, panX: 0, panY: 0 };
    }
    toggleWireframe() {
      if (!this.mesh) return false;
      this.wireframe = !this.wireframe;
      this.mesh.material.wireframe = this.wireframe;
      return this.wireframe;
    }
    toggleFlat() {
      if (!this.mesh) return false;
      this.flatShade = !this.flatShade;
      this.mesh.material.flatShading = this.flatShade;
      this.mesh.material.needsUpdate = true;
      return this.flatShade;
    }
  }

  /* ── PROJECT MODAL & LIGHTBOX ── */
  const backdrop = document.getElementById('project-modal-backdrop');
  const modal = document.getElementById('project-modal');
  const lbEl = document.getElementById('modal-lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbPh = document.getElementById('lb-placeholder');
  const lbCap = document.getElementById('lb-caption');
  const lbCounter = document.getElementById('lb-counter');
  let _lbItems = [], _lbIndex = 0;

  function lbRender() {
    const item = _lbItems[_lbIndex];
    lbCounter.textContent = `${_lbIndex + 1} / ${_lbItems.length}`;
    document.getElementById('lb-prev').disabled = _lbIndex === 0;
    document.getElementById('lb-next').disabled = _lbIndex === _lbItems.length - 1;
    lbCap.textContent = item.label || '';
    if (item.src) {
      lbImg.decoding = 'async';
      lbImg.src = item.src;
      lbImg.alt = item.label || '';
      lbImg.style.display = 'block';
      lbPh.style.display = 'none';
    } else {
      lbImg.style.display = 'none';
      lbPh.style.display = 'flex';
      document.getElementById('lb-ph-label').textContent = (item.label || '').toUpperCase();
    }
  }

  function lbOpen(idx, items) { _lbItems = items; _lbIndex = idx; lbRender(); lbEl.classList.add('open'); }
  function lbNav(dir) { _lbIndex = Math.max(0, Math.min(_lbItems.length - 1, _lbIndex + dir)); lbRender(); }

  document.getElementById('lb-prev').addEventListener('click', () => lbNav(-1));
  document.getElementById('lb-next').addEventListener('click', () => lbNav(1));
  document.getElementById('lb-close').addEventListener('click', () => lbEl.classList.remove('open'));
  lbEl.addEventListener('click', e => { if (e.target === lbEl) lbEl.classList.remove('open'); });

  function openModal(p) {
    const prevHero = document.getElementById('modal-hero-img');
    if (prevHero) prevHero.remove();
    if (p.heroImg) {
      const img = document.createElement('img');
      img.id = 'modal-hero-img';
      img.className = 'modal-hero-img';
      img.src = p.heroImg;
      img.alt = p.title;
      img.style.objectPosition = p.heroImgPosition || 'center center';
      document.getElementById('modal-hero').prepend(img);
    }

    document.getElementById('modal-tag-text').textContent = p.tag;
    document.getElementById('modal-title-text').textContent = p.title;

    // Vertically left-aligned Date / Members / Role
    const meta = p.meta || {};
    document.getElementById('modal-meta').innerHTML = `
      <div class="modal-meta-line"><span class="modal-meta-key">Date:</span><span>${meta.date || p.year || '—'}</span></div>
      <div class="modal-meta-line"><span class="modal-meta-key">Members:</span><span>${meta.members || '—'}</span></div>
      <div class="modal-meta-line"><span class="modal-meta-key">Role:</span><span>${meta.role || '—'}</span></div>
    `;

    document.getElementById('modal-overview').innerHTML = p.overview;
    document.getElementById('modal-motivation').innerHTML = p.motivation;

    // STL
    const stlWrap = document.getElementById('modal-stl-wrap');
    if (_stlViewer) { _stlViewer.destroy(); _stlViewer = null; }
    if (p.stlPath && typeof THREE !== 'undefined') {
      stlWrap.style.display = 'block';
      document.getElementById('stl-overlay').style.display = 'flex';
      _stlViewer = new STLViewer(document.getElementById('stl-canvas'), document.getElementById('stl-viewer-container'));
      const btnReset = document.getElementById('stl-btn-reset');
      const btnWire  = document.getElementById('stl-btn-wire');
      const btnFlat  = document.getElementById('stl-btn-flat');

      btnWire.classList.remove('active');
      btnFlat.classList.remove('active');

      btnReset.onclick = () => _stlViewer?.resetView();
      btnWire.onclick  = () => btnWire.classList.toggle('active', _stlViewer?.toggleWireframe());
      btnFlat.onclick  = () => btnFlat.classList.toggle('active', _stlViewer?.toggleFlat());
      _stlViewer.load(p.stlPath, p.stlColor || '#a51232')
        .then(count => {
          document.getElementById('stl-overlay').style.display = 'none';
          document.getElementById('stl-controls').style.display = 'flex';
          document.getElementById('stl-info').style.display = 'block';
          document.getElementById('stl-info').textContent = `${count.toLocaleString()} tris`;
        })
        .catch(() => { document.getElementById('stl-overlay').innerHTML = `<span>Could not load ${p.stlPath}</span>`; });
    } else {
      stlWrap.style.display = 'none';
    }

    // Gallery (no caption bar inside border)
    const imgWrap = document.getElementById('modal-images-wrap');
    const imgEl = document.getElementById('modal-images');
    if (p.images && p.images.length) {
      imgEl.innerHTML = p.images.map((im, i) => `
        <div class="modal-gallery-tile" data-i="${i}">
          <img src="${im.src}" alt="${im.label || p.title}" loading="lazy" decoding="async" />
        </div>
      `).join('');
      imgEl.querySelectorAll('.modal-gallery-tile').forEach(tile => {
        tile.addEventListener('click', () => lbOpen(+tile.dataset.i, p.images));
      });
      imgWrap.style.display = 'block';
    } else {
      imgWrap.style.display = 'none';
    }

    // Video
    const vidWrap = document.getElementById('modal-video-wrap');
    const vidEl = document.getElementById('modal-video');
    if (p.video && p.video.id) {
      vidEl.innerHTML = `<iframe src="${p.video.id}" allowfullscreen loading="lazy" title="${p.title} video"></iframe>`;
      vidWrap.style.display = 'block';
    } else {
      vidEl.innerHTML = '';
      vidWrap.style.display = 'none';
    }

    // Extra sections
    const extraEl = document.getElementById('modal-extra-sections');
    if (p.sections && p.sections.length) {
      extraEl.innerHTML = p.sections.map((s, si) => `
        <div class="modal-divider"></div>
        <div class="modal-section-label">${s.label}</div>
        ${s.img ? `<img class="modal-section-img" src="${s.img}" alt="${s.imgCaption || s.label}" loading="lazy" decoding="async" data-si="${si}" />` : ''}
        <p class="modal-text">${s.body}</p>
      `).join('');
      extraEl.querySelectorAll('.modal-section-img').forEach(im => {
        const s = p.sections[+im.dataset.si];
        im.addEventListener('click', () => lbOpen(0, [{ src: s.img, label: s.imgCaption || s.label }]));
      });
    } else {
      extraEl.innerHTML = '';
    }

    // Tags
    const tagsWrap = document.getElementById('modal-tags-wrap');
    if (p.tags && p.tags.length) {
      document.getElementById('modal-tags').innerHTML = p.tags.map(t => `<span class="modal-tag">${t}</span>`).join('');
      tagsWrap.style.display = 'block';
    } else {
      tagsWrap.style.display = 'none';
    }

    // Links
    const linksWrap = document.getElementById('modal-links-wrap');
    if (p.links && p.links.length) {
      document.getElementById('modal-links').innerHTML = p.links.map(l =>
        `<a class="modal-link-btn${l.primary ? ' primary' : ''}" href="${l.href}" target="_blank" rel="noopener noreferrer">${l.label} ↗</a>`
      ).join('');
      linksWrap.style.display = 'block';
    } else {
      linksWrap.style.display = 'none';
    }

    modal.scrollTop = 0;
    backdrop.classList.add('open');
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    backdrop.classList.remove('open');
    modal.classList.remove('open');
    document.body.style.overflow = '';
    if (_stlViewer) { _stlViewer.destroy(); _stlViewer = null; }
  }

  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  backdrop.addEventListener('click', closeModal);
  modal.addEventListener('click', e => {
    const link = e.target.closest('.modal-cross-link');
    if (!link) return;
    e.preventDefault();
    const target = PROJECTS.find(x => x.id === link.dataset.target);
    if (target) openModal(target);
  });

  document.addEventListener('keydown', e => {
    if (lbEl.classList.contains('open')) {
      if (e.key === 'ArrowRight') lbNav(1);
      if (e.key === 'ArrowLeft') lbNav(-1);
      if (e.key === 'Escape') lbEl.classList.remove('open');
      return;
    }
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

/* ── D3 + TOPOJSON NATURAL EARTH MAP (MOBILE-LEGIBLE ZOOM LABELS) ── */
  const outer = document.getElementById('mapOuter');
  const svgEl = document.getElementById('map-d3-svg');
  const tooltip = document.getElementById('map-tooltip');
  const countEl = document.getElementById('map-loc-count');
  const zoomLabel = document.getElementById('mapZoomLabel');
  const livedTrack = document.getElementById('locTickerLived');
  const visitedTrack = document.getElementById('locTickerVisited');

  if (outer && svgEl && window.d3 && window.topojson) {
    const VISITED_LABEL_ZOOM = 2.2;
    const PIN_PATH = 'M 0 0 C -2.2 -4.2 -7.2 -8.4 -7.2 -13.2 A 7.2 7.2 0 1 1 7.2 -13.2 C 7.2 -8.4 2.2 -4.2 0 0 Z';

    const livedLocs = LOCATIONS.filter((l) => l.type === 'lived');
    const visitedLocs = LOCATIONS.filter((l) => l.type === 'visited');
    if (countEl) countEl.textContent = `${livedLocs.length} LIVED · ${visitedLocs.length} VISITED`;

    const svg = window.d3.select(svgEl);
    const width = outer.clientWidth || 960;
    const height = outer.clientHeight || 460;
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    svg.selectAll('*').remove();
    const mapGroup = svg.append('g').attr('class', 'map-zoom-layer');

    const projection = window.d3.geoNaturalEarth1()
      .scale(width / 5.4)
      .translate([width / 2, height / 1.85]);

    const path = window.d3.geoPath().projection(projection);

    let currentK = 1;
    const updatePinScalesAndLabels = (k) => {
      currentK = k;
      const isMobile = window.innerWidth < 600;
      const mobileBoost = isMobile ? 1.35 : 1;
      const markerScale = (1 / Math.sqrt(k)) * mobileBoost;

      mapGroup.selectAll('.map-pin-marker').each(function () {
        const el = window.d3.select(this);
        const baseX = Number(el.attr('data-x'));
        const baseY = Number(el.attr('data-y'));
        el.attr('transform', `translate(${baseX}, ${baseY}) scale(${markerScale})`);
      });

      mapGroup.selectAll('.map-pin-label-visited')
        .classed('zoom-visible', k >= VISITED_LABEL_ZOOM);
    };

    let isZHeld = false;

    const onKeyDown = (event) => {
      if (event.key && event.key.toLowerCase() === 'z' && !event.repeat) {
        isZHeld = true;
      }
    };

    const onKeyUp = (event) => {
      if (event.key && event.key.toLowerCase() === 'z') {
        isZHeld = false;
      }
    };

    const onWindowBlur = () => {
      isZHeld = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    const ZOOM_STEP_FACTOR = 0.0025;
    const scrollHint = document.getElementById('mapScrollHint');
    let hintTimer = null;
    const showScrollHint = () => {
      if (!scrollHint) return;
      scrollHint.classList.add('visible');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => scrollHint.classList.remove('visible'), 1400);
    };
    const zoomBehavior = window.d3.zoom()
      .scaleExtent([1, 60])
      .translateExtent([[0, 0], [width, height]])
      .filter((event) => {
        if (event.type === 'wheel') {
          if (!isZHeld) {
                      showScrollHint?.();
                      return false;
                    }
          return true;
        }
        return !event.ctrlKey && event.button === 0;
      })
      .wheelDelta((event) => {
        const scale =
          event.deltaMode === 1
            ? 0.06
            : event.deltaMode
              ? 0.8
              : ZOOM_STEP_FACTOR;
        return -event.deltaY * scale;
      })
      .on('zoom', (event) => {
        hideTooltip();
        mapGroup.attr('transform', event.transform);
        const k = event.transform.k;
        if (zoomLabel) zoomLabel.textContent = `ZOOM ${k.toFixed(1)}×`;
        updatePinScalesAndLabels(k);
      });

    svg.call(zoomBehavior);

    document.getElementById('mapZoomIn')?.addEventListener('click', () => {
      svg.transition().duration(220).call(zoomBehavior.scaleBy, 1.5);
    });
    document.getElementById('mapZoomOut')?.addEventListener('click', () => {
      svg.transition().duration(220).call(zoomBehavior.scaleBy, 0.67);
    });
    document.getElementById('mapReset')?.addEventListener('click', () => {
      svg.transition().duration(300).call(zoomBehavior.transform, window.d3.zoomIdentity);
    });

    const graticulePath = mapGroup.append('path')
      .datum(window.d3.geoGraticule10())
      .attr('class', 'map-graticule')
      .attr('d', path);

    let countryPaths = null;
    window._refreshMapTheme = () => {
      const cs = getComputedStyle(document.documentElement);
      graticulePath.attr('stroke', cs.getPropertyValue('--grid-line').trim());
      if (countryPaths) {
        countryPaths
          .attr('fill', cs.getPropertyValue('--map-land').trim())
          .attr('stroke', cs.getPropertyValue('--map-border').trim());
      }
      mapGroup.selectAll('.map-pin-lived').attr('fill', cs.getPropertyValue('--accent-2').trim());
      mapGroup.selectAll('.map-pin-visited').attr('fill', cs.getPropertyValue('--amber').trim());
    };

    window.d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then((world) => {
        const countries = window.topojson.feature(world, world.objects.countries);
        countryPaths = mapGroup.insert('g', ':first-child')
          .attr('class', 'countries-group')
          .selectAll('path')
          .data(countries.features)
          .join('path')
          .attr('class', 'map-country')
          .attr('d', path);
        window._refreshMapTheme();
      })
      .catch(() => {});

    const pinsLayer = mapGroup.append('g').attr('class', 'pins-layer');

    const showTooltip = (event, loc) => {
      if (!tooltip || !outer || !svgEl) return;
      const outerRect = outer.getBoundingClientRect();
      const innerW = outer.clientWidth;
      const innerH = outer.clientHeight;
      const note = loc.note || loc.comment || loc.detail || '';

      tooltip.innerHTML = `
        <div style="font-weight:600;color:var(--text);margin-bottom:2px;">${loc.name}</div>
        <div style="color:var(--accent);font-size:0.66rem;text-transform:uppercase;margin-bottom:4px;">${loc.type}</div>
        ${note ? `<div style="color:var(--text-sub);font-size:0.7rem;line-height:1.4;">${note}</div>` : ''}
      `;

      const target = event.currentTarget || event.target;
      const attrX = Number(target?.getAttribute?.('data-x'));
      const attrY = Number(target?.getAttribute?.('data-y'));
      const proj = (typeof loc.lon === 'number' && typeof loc.lat === 'number')
        ? projection([loc.lon, loc.lat])
        : null;
      const baseX = Number.isFinite(attrX) ? attrX : proj?.[0];
      const baseY = Number.isFinite(attrY) ? attrY : proj?.[1];

      const svgRect = svgEl.getBoundingClientRect();
      const t = window.d3?.zoomTransform ? window.d3.zoomTransform(svgEl) : { k: 1, x: 0, y: 0 };

      let px;
      let py;
      if (Number.isFinite(baseX) && Number.isFinite(baseY) && svgRect.width && svgRect.height) {
        const scale = Math.min(svgRect.width / width, svgRect.height / height);
        const offsetX = (svgRect.width - width * scale) / 2;
        const offsetY = (svgRect.height - height * scale) / 2;
        const zx = t.k * baseX + t.x;
        const zy = t.k * baseY + t.y;
        px = (svgRect.left - outerRect.left) - outer.clientLeft + offsetX + zx * scale;
        py = (svgRect.top - outerRect.top) - outer.clientTop + offsetY + zy * scale;
      } else {
        const r = target.getBoundingClientRect();
        px = r.left - outerRect.left - outer.clientLeft + r.width / 2;
        py = r.top - outerRect.top - outer.clientTop;
      }

      const pad = 10;
      const gap = 14;

      tooltip.style.transform = 'none';
      tooltip.style.maxWidth = '';
      tooltip.style.left = '0px';
      tooltip.style.top = '0px';
      tooltip.classList.add('visible');

      const tipW = Math.min(tooltip.offsetWidth || 180, Math.max(120, innerW - pad * 2));
      const tipH = Math.min(tooltip.offsetHeight || 76, Math.max(52, innerH - pad * 2));

      const candidates = [
        { left: px - tipW / 2, top: py - gap - tipH }, // above (default)
        { left: px - tipW / 2, top: py + gap },        // below
        { left: px + gap,      top: py - tipH / 2 },   // right
        { left: px - gap - tipW, top: py - tipH / 2 }, // left
      ];

      const fits = (c) =>
        c.left >= pad &&
        c.top >= pad &&
        c.left + tipW <= innerW - pad &&
        c.top + tipH <= innerH - pad;

      const chosen = candidates.find(fits) || candidates[0];
      const maxLeft = Math.max(pad, innerW - pad - tipW);
      const maxTop = Math.max(pad, innerH - pad - tipH);

      tooltip.style.left = `${Math.round(Math.max(pad, Math.min(maxLeft, chosen.left)))}px`;
      tooltip.style.top = `${Math.round(Math.max(pad, Math.min(maxTop, chosen.top)))}px`;
    };

    const hideTooltip = () => tooltip?.classList.remove('visible');

    const orderedLocations = [...visitedLocs, ...livedLocs];
    orderedLocations.forEach((loc) => {
      if (typeof loc.lon !== 'number' || typeof loc.lat !== 'number') return;
      const projected = projection([loc.lon, loc.lat]);
      if (!projected) return;
      const [cx, cy] = projected;
      const isLived = loc.type === 'lived';

      const g = pinsLayer.append('g').attr('class', 'map-pin-group');

      const pulse = g.append('circle')
        .attr('class', 'map-pulse-ring')
        .attr('cx', cx)
        .attr('cy', cy - 11)
        .attr('r', 5)
        .style('opacity', 0);

      const triggerPulse = () => {
        pulse.interrupt()
          .attr('r', 5)
          .style('opacity', 0.85)
          .transition().duration(850)
          .attr('r', 17)
          .style('opacity', 0);
      };

      const marker = g.append('g')
        .attr('class', 'map-pin-marker')
        .attr('data-x', cx)
        .attr('data-y', cy)
        .attr('transform', `translate(${cx}, ${cy}) scale(1)`);

      marker.append('path')
        .attr('d', PIN_PATH)
        .attr('class', isLived ? 'map-pin-lived' : 'map-pin-visited');

      marker.append('circle')
        .attr('cx', 0)
        .attr('cy', -13.2)
        .attr('r', 2.3)
        .attr('class', 'map-pin-core');

      const label = marker.append('text')
        .attr('class', isLived ? 'map-pin-label map-pin-label-lived' : 'map-pin-label map-pin-label-visited')
        .attr('x', 10)
        .attr('y', -10)
        .text(loc.name.split(',')[0]);

      const onEnter = (event) => {
        triggerPulse();
        showTooltip(event, loc);
        if (!isLived) label.classed('hover-visible', true);
      };
      const onLeave = () => {
        hideTooltip();
        if (!isLived) label.classed('hover-visible', false);
      };

      marker
        .on('mouseenter', onEnter)
        .on('mouseleave', onLeave)
        .on('click', (event) => {
          event.stopPropagation();
          triggerPulse();
          showTooltip(event, loc);
          if (!isLived) label.classed('hover-visible', true);
        });
    });

    svg.on('click', hideTooltip);
    window.addEventListener('resize', () => updatePinScalesAndLabels(currentK));
    updatePinScalesAndLabels(1);

    const buildTickerRow = (container, items) => {
      if (!container || !items.length) return;
      const doubled = [...items, ...items];
      container.innerHTML = doubled.map((loc) => `
        <span class="loc-pill ticker-pill ${loc.type}" data-status="${loc.type}" data-lon="${loc.lon}" data-lat="${loc.lat}">
          <span class="ticker-dot ${loc.type}"></span>
          <span>${loc.name}</span>
        </span>
      `).join('');

      container.querySelectorAll('.loc-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          const pt = projection([Number(pill.dataset.lon), Number(pill.dataset.lat)]);
          if (!pt) return;
          const scale = 3.0;
          svg.transition().duration(550).call(
            zoomBehavior.transform,
            window.d3.zoomIdentity.translate(width / 2 - pt[0] * scale, height / 2 - pt[1] * scale).scale(scale)
          );
        });
      });
    };

    buildTickerRow(livedTrack, livedLocs);
    buildTickerRow(visitedTrack, visitedLocs);
  }
})();