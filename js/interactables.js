/* ── INTERACTABLES: CARDS, MODAL, LIGHTBOX, EXPERIENCE TABS & SLIDESHOWS ── */

import { initSTLViewer, destroySTLViewer } from './stl-viewer.js';

/* ── RENDER PROJECT CARDS FROM DATA ── */
export function renderProjectCards(projects) {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;

  grid.innerHTML = projects.map(p => {
    const delayClass = p.cardRevealDelay ? ` ${p.cardRevealDelay}` : '';
    const bgClass    = p.cardBgClass ? ` ${p.cardBgClass}` : '';
    const imgStyle   = p.cardImg
      ? `style="background-image:url('${p.cardImg}');background-size:cover;background-position:${p.cardImgPosition || 'center'};"`
      : '';
    const specsHtml  = (p.cardSpecs || []).map(s => `<span class="spec-pill">${s}</span>`).join('');

    return `
      <div class="project-card reveal${delayClass}" tabindex="0" data-project="${p.id}">
        <div class="project-card-img${bgClass}" ${imgStyle}>
          <div class="card-tag"><span class="card-tag-dot"></span> ${p.tag}</div>
        </div>
        <div class="hover-reveal">
          <div class="hover-reveal-content">
            <div class="hover-reveal-desc">${p.cardPreview || ''}</div>
            <span class="hover-reveal-cta">View Full Blueprint →</span>
          </div>
        </div>
        <div class="project-card-body">
          <div class="project-card-title">${p.cardTitle || p.title}</div>
          <div class="project-card-sub">${p.cardSubtitle || ''}</div>
          <div class="project-card-footer">
            <div class="spec-row">${specsHtml}</div>
            <span class="view-link">Blueprint →</span>
          </div>
        </div>
      </div>`;
  }).join('');
}

/* ── RENDER EXPERIENCE TABS & PANELS FROM DATA ── */
export function renderExperience(experiences) {
  const tabsEl   = document.getElementById('exp-tabs');
  const panelsEl = document.getElementById('exp-panels');
  if (!tabsEl || !panelsEl) return;

  tabsEl.innerHTML = experiences.map((exp, idx) => `
    <button class="exp-tab${idx === 0 ? ' active' : ''}" role="tab" aria-selected="${idx === 0 ? 'true' : 'false'}" data-panel="${exp.id}">
      <span class="exp-tab-year">${exp.date}</span>
      <span class="exp-tab-company">${exp.tabCompany}</span>
    </button>
  `).join('');

  panelsEl.innerHTML = experiences.map((exp, idx) => {
    const bulletsHtml = exp.bullets.map(b => `<li>${b}</li>`).join('');
    const slideshowHtml = (exp.slides && exp.slides.length)
      ? `
        <div class="exp-slideshow" data-slideshow>
          <div class="exp-slides-track-wrap">
            <div class="exp-slides-track">
              ${exp.slides.map(s => `
                <div class="exp-slide">
                  <img src="${s.src}" class="exp-slide-img" alt="${s.alt}" loading="lazy" />
                  <div class="exp-slide-caption"><strong>${s.title}</strong> ${s.caption}</div>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="exp-slide-controls">
            <button class="exp-slide-btn prev" aria-label="Previous">‹</button>
            <button class="exp-slide-btn next" aria-label="Next">›</button>
            <div class="exp-slide-dots"></div>
            <span class="exp-slide-counter">1 / ${exp.slides.length}</span>
          </div>
        </div>`
      : '';

    return `
      <div class="exp-panel${idx === 0 ? ' active' : ''}" id="${exp.id}" role="tabpanel">
        <div class="exp-panel-header">
          <div class="exp-panel-role">${exp.role}</div>
          <div class="exp-panel-sub">
            <span>${exp.organization}</span>
            <span class="exp-panel-date">${exp.date}</span>
          </div>
        </div>
        <div class="exp-panel-desc">
          <ul>${bulletsHtml}</ul>
        </div>
        ${slideshowHtml}
      </div>`;
  }).join('');
}

/* ── INITIALIZE INTERACTABLES (MODALS, LIGHTBOX, TABS, SLIDESHOWS, SHORTCUTS) ── */
export function initInteractables(projects) {
  const backdrop = document.getElementById('project-modal-backdrop');
  const modal    = document.getElementById('project-modal');
  const closeBtn = document.getElementById('modal-close-btn');

  /* Lightbox state & elements */
  let _lbItems = [];
  let _lbIndex = 0;
  const lbEl      = document.getElementById('modal-lightbox');
  const lbImgEl   = document.getElementById('lb-img');
  const lbPhEl    = document.getElementById('lb-placeholder');
  const lbPhLabel = document.getElementById('lb-ph-label');
  const lbCapEl   = document.getElementById('lb-caption');
  const lbCounter = document.getElementById('lb-counter');
  const lbPrev    = document.getElementById('lb-prev');
  const lbNext    = document.getElementById('lb-next');
  const lbClose   = document.getElementById('lb-close');

  function lbRender() {
    const item = _lbItems[_lbIndex];
    lbCounter.textContent = `${_lbIndex + 1} / ${_lbItems.length}`;
    lbPrev.disabled = _lbIndex === 0;
    lbNext.disabled = _lbIndex === _lbItems.length - 1;
    lbCapEl.textContent = item.label || '';
    if (item.src) {
      lbImgEl.src = item.src;
      lbImgEl.alt = item.label || '';
      lbImgEl.style.display = 'block';
      lbPhEl.style.display  = 'none';
    } else {
      lbImgEl.style.display = 'none';
      lbPhEl.style.display  = 'flex';
      lbPhLabel.textContent = (item.label || '').toUpperCase();
    }
  }

  function lbOpen(index, items) {
    _lbItems = items;
    _lbIndex = index;
    lbRender();
    lbEl.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function lbNavigate(dir) {
    _lbIndex = Math.max(0, Math.min(_lbItems.length - 1, _lbIndex + dir));
    lbRender();
  }

  lbPrev.addEventListener('click', (e) => { e.stopPropagation(); lbNavigate(-1); });
  lbNext.addEventListener('click', (e) => { e.stopPropagation(); lbNavigate(1); });
  lbClose.addEventListener('click', () => { lbEl.classList.remove('open'); });
  lbEl.addEventListener('click', (e) => { if (e.target === lbEl) lbEl.classList.remove('open'); });

  document.addEventListener('keydown', (e) => {
    if (!lbEl.classList.contains('open')) return;
    if (e.key === 'ArrowRight') lbNavigate(1);
    if (e.key === 'ArrowLeft')  lbNavigate(-1);
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      lbEl.classList.remove('open');
    }
  });

  /* Project Modal Open / Close */
  function openModal(project) {
    const heroBgEl = document.getElementById('modal-hero-bg');
    const prevImg  = document.getElementById('modal-hero-img');
    if (prevImg) prevImg.remove();
    heroBgEl.style.background = project.heroBg || 'var(--bg3)';
    heroBgEl.textContent = project.heroImg ? '' : (project.heroEmoji || '');
    if (project.heroImg) {
      const img = document.createElement('img');
      img.id = 'modal-hero-img';
      img.className = 'modal-hero-img';
      img.src = project.heroImg;
      img.alt = project.title;
      img.style.objectPosition = project.heroImgPosition || 'center center';
      const heroEl = document.getElementById('modal-hero');
      heroEl.insertBefore(img, heroEl.querySelector('.modal-hero-gradient'));
    }
    document.getElementById('modal-tag-text').textContent   = project.tag;
    document.getElementById('modal-title-text').textContent = project.title;
    document.getElementById('modal-year').textContent       = project.year;

    /* Action buttons */
    const actionRow = document.getElementById('modal-action-row');
    actionRow.innerHTML = '';
    if (project.links && project.links.length) {
      const ghBtn = document.createElement('a');
      ghBtn.className = 'modal-action-btn';
      ghBtn.href = project.links[0].href;
      ghBtn.target = '_blank';
      ghBtn.rel = 'noopener noreferrer';
      ghBtn.title = project.links[0].label;
      ghBtn.innerHTML = '↗';
      actionRow.appendChild(ghBtn);
    }
    const shareBtn = document.createElement('button');
    shareBtn.className = 'modal-action-btn';
    shareBtn.title = 'Copy link';
    shareBtn.innerHTML = '⎘';
    shareBtn.addEventListener('click', () => { navigator.clipboard?.writeText(window.location.href).catch(() => {}); });
    actionRow.appendChild(shareBtn);

    /* Meta strip */
    const metaEl = document.getElementById('modal-meta');
    if (project.meta) {
      const m = project.meta;
      const members = (m.team || '—').split(/\s*[,&]\s*/).map(s => s.trim()).filter(Boolean);
      const teamHtml = members.length > 1
        ? members.map(name => `<span class="modal-meta-team-member">${name}</span>`).join('')
        : `<span class="modal-meta-team-member">${members[0] || '—'}</span>`;
      metaEl.innerHTML = `
        <div class="modal-meta-row modal-meta-row-top">
          <div class="modal-meta-cell"><div class="modal-meta-label">Year</div><div class="modal-meta-value">${m.year || project.year || '—'}</div></div>
          <div class="modal-meta-cell"><div class="modal-meta-label">Duration</div><div class="modal-meta-value">${m.duration || '—'}</div></div>
          <div class="modal-meta-cell"><div class="modal-meta-label">My Role</div><div class="modal-meta-value accent">${m.role || '—'}</div></div>
        </div>
        <div class="modal-meta-row modal-meta-row-bottom">
          <div class="modal-meta-cell"><div class="modal-meta-label">Team</div><div class="modal-meta-team">${teamHtml}</div></div>
        </div>`;
      metaEl.style.display = 'flex';
    } else {
      metaEl.style.display = 'none';
    }

    /* Overview & Motivation */
    document.getElementById('modal-overview').innerHTML   = project.overview;
    document.getElementById('modal-motivation').innerHTML = project.motivation;

    /* 3D STL Viewer */
    initSTLViewer(project);

    /* Gallery */
    const imagesWrap = document.getElementById('modal-images-wrap');
    const imagesEl   = document.getElementById('modal-images');
    if (project.images && project.images.length) {
      _lbItems = project.images;
      _lbIndex = 0;
      imagesEl.innerHTML = project.images.map((img, i) => `
        <div class="modal-bento-tile" id="bento-tile-${i}" data-index="${i}">
          ${img.src
            ? `<img src="${img.src}" alt="${img.label || ''}" loading="lazy" />`
            : `<div class="modal-bento-placeholder"><div style="font-size:1.6rem;opacity:.45;">🖼</div><div class="modal-bento-placeholder-label">${(img.label || '').toUpperCase()}</div></div>`
          }
          <div class="modal-bento-zoom-badge">click to enlarge</div>
        </div>`).join('');

      project.images.forEach((imgData, i) => {
        if (!imgData.src) return;
        const tileEl = document.getElementById(`bento-tile-${i}`);
        const imgEl  = tileEl?.querySelector('img');
        if (!imgEl) return;
        const applyRatio = () => {
          const ratio = imgEl.naturalWidth / imgEl.naturalHeight;
          if (ratio > 1.55)      tileEl.classList.add('wide');
          else if (ratio < 0.72) tileEl.classList.add('tall');
          else                   tileEl.classList.add('square');
        };
        if (imgEl.complete && imgEl.naturalWidth) applyRatio();
        else imgEl.addEventListener('load', applyRatio);
      });

      imagesEl.querySelectorAll('.modal-bento-tile').forEach(tile => {
        tile.addEventListener('click', () => lbOpen(parseInt(tile.dataset.index, 10), project.images));
      });
      imagesWrap.style.display = 'block';
    } else {
      imagesWrap.style.display = 'none';
    }

    /* Extra Sections */
    let extraWrap = document.getElementById('modal-extra-sections');
    if (!extraWrap) {
      extraWrap = document.createElement('div');
      extraWrap.id = 'modal-extra-sections';
      document.getElementById('modal-links-wrap').after(extraWrap);
    }
    if (project.sections && project.sections.length) {
      extraWrap.innerHTML = project.sections.map((s, si) => {
        const imgBlock = s.img
          ? `<div class="modal-section-img-wrap" data-section-img="${si}"><img src="${s.img}" alt="${s.imgCaption || s.label}" style="object-position:${s.imgPosition || 'center center'};" />${s.imgCaption ? `<div class="modal-section-img-caption">${s.imgCaption}</div>` : ''}</div>`
          : '';
        return `<div style="margin-top:28px;"><div class="modal-divider"></div><div class="modal-section-label">${s.label}</div>${imgBlock}<p class="modal-text">${s.body}</p></div>`;
      }).join('');
      extraWrap.querySelectorAll('.modal-section-img-wrap').forEach(wrap => {
        const si  = parseInt(wrap.dataset.sectionImg, 10);
        const sec = project.sections[si];
        if (!sec?.img) return;
        wrap.addEventListener('click', () => lbOpen(0, [{ src: sec.img, label: sec.imgCaption || sec.label }]));
      });
    } else {
      extraWrap.innerHTML = '';
    }

    /* Video */
    const videoWrap = document.getElementById('modal-video-wrap');
    const videoEl   = document.getElementById('modal-video');
    if (project.video) {
      if (project.video.type === 'youtube') {
        videoEl.innerHTML = `<iframe src="${project.video.id}" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
      } else if (project.video.type === 'file') {
        videoEl.innerHTML = `<video controls width="100%" height="auto"><source src="${project.video.label}" type="video/mp4">Your browser does not support the video tag.</video>`;
      } else {
        videoEl.innerHTML = `<div class="modal-video-placeholder"><div class="modal-video-placeholder-icon">▶</div><div>${project.video.label}</div></div>`;
      }
      videoWrap.style.display = 'block';
    } else {
      videoWrap.style.display = 'none';
    }

    /* Tags */
    const tagsWrap = document.getElementById('modal-tags-wrap');
    const tagsEl   = document.getElementById('modal-tags');
    if (project.tags && project.tags.length) {
      tagsEl.innerHTML = project.tags.map(t => `<span class="modal-tag">${t}</span>`).join('');
      tagsWrap.style.display = 'block';
    } else {
      tagsWrap.style.display = 'none';
    }

    /* Links */
    const linksWrap = document.getElementById('modal-links-wrap');
    const linksEl   = document.getElementById('modal-links');
    if (project.links && project.links.length) {
      linksEl.innerHTML = project.links.map(l => {
        const isExternal = l.href.startsWith('http') || l.href.startsWith('files/');
        const targetAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a class="modal-link-btn${l.primary ? ' primary' : ''}" href="${l.href}"${targetAttr}>${l.label} ↗</a>`;
      }).join('');
      linksWrap.style.display = 'block';
    } else {
      linksWrap.style.display = 'none';
    }

    modal.scrollTop = 0;
    backdrop.classList.add('open');
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    modal.focus();
  }

  function closeModal() {
    backdrop.classList.remove('open');
    modal.classList.remove('open');
    document.body.style.overflow = '';
    destroySTLViewer();
  }

  /* Wire Project Cards */
  document.querySelectorAll('.project-card').forEach((card) => {
    const pid     = card.dataset.project;
    const project = projects.find(p => p.id === pid);
    if (!project) return;
    card.addEventListener('click', (e) => { if (e.target.closest('a')) return; openModal(project); });
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(project); } });
  });

  /* Modal Close Handlers */
  closeBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      e.stopPropagation();
      closeModal();
    }
  });

  let touchStartY = 0;
  modal.addEventListener('touchstart', (e) => { touchStartY = e.touches[0].clientY; }, { passive: true });
  modal.addEventListener('touchend', (e) => {
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (dy > 80 && modal.scrollTop === 0) closeModal();
  }, { passive: true });

  /* Cross-Link Routing Inside Modal */
  modal.addEventListener('click', (e) => {
    const crossLink = e.target.closest('.modal-cross-link');
    if (crossLink) {
      e.preventDefault();
      const targetId      = crossLink.getAttribute('data-target');
      const targetProject = projects.find(p => p.id === targetId);
      if (targetProject) openModal(targetProject);
    }
  });

  /* Experience Tabs */
  document.querySelectorAll('.exp-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const targetPanelId = tab.dataset.panel;
      document.querySelectorAll('.exp-tab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      document.querySelectorAll('.exp-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      const panel = document.getElementById(targetPanelId);
      if (panel) panel.classList.add('active');
    });
  });

  /* Experience Slideshows */
  document.querySelectorAll('[data-slideshow]').forEach(slideshow => {
    const track   = slideshow.querySelector('.exp-slides-track');
    const slides  = slideshow.querySelectorAll('.exp-slide');
    const prevBtn = slideshow.querySelector('.exp-slide-btn.prev');
    const nextBtn = slideshow.querySelector('.exp-slide-btn.next');
    const dotsEl  = slideshow.querySelector('.exp-slide-dots');
    const counter = slideshow.querySelector('.exp-slide-counter');
    const total   = slides.length;
    let current   = 0;

    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = 'exp-slide-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `Slide ${i + 1}`);
      dot.addEventListener('click', () => goTo(i));
      dotsEl.appendChild(dot);
    });

    function goTo(idx) {
      current = (idx + total) % total;
      track.style.transform = `translateX(-${current * 100}%)`;
      dotsEl.querySelectorAll('.exp-slide-dot').forEach((d, i) => d.classList.toggle('active', i === current));
      counter.textContent = `${current + 1} / ${total}`;
    }

    prevBtn.addEventListener('click', () => goTo(current - 1));
    nextBtn.addEventListener('click', () => goTo(current + 1));

    const trackWrap = slideshow.querySelector('.exp-slides-track-wrap');
    let tx0 = 0;
    trackWrap.addEventListener('touchstart', e => { tx0 = e.touches[0].clientX; }, { passive: true });
    trackWrap.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - tx0;
      if (Math.abs(dx) > 40) goTo(dx < 0 ? current + 1 : current - 1);
    }, { passive: true });

    goTo(0);
  });

  /* Keyboard Shortcuts & Scroll-To-Top */
  const shortcutMap = {
    '1': '#about',
    '2': '#projects',
    '3': '#experience',
    '4': '#map-section',
    '5': '#resume-cta',
    'r': '#resume-cta',
    'R': '#resume-cta',
  };
  const toast = document.getElementById('shortcut-toast');
  let toastTimer = null;

  function showToast() {
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }
  setTimeout(showToast, 2000);

  document.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    if (e.key === 'Escape') {
      if (!lbEl.classList.contains('open') && !modal.classList.contains('open')) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    if (e.key === '?') { showToast(); return; }
    const target = shortcutMap[e.key];
    if (target) {
      const el = document.querySelector(target);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
}