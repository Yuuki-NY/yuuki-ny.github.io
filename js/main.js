/* ── MAIN ENTRY POINT ── */

import { PROJECTS, EXPERIENCES, MAP_LOCATIONS } from '../data/portfolio-data.js';
import { renderProjectCards, renderExperience, initInteractables } from './interactables.js';
import { initMap } from './map.js';

function initNavigationAndReveal() {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  const sections = ['about', 'projects', 'experience', 'map-section', 'resume-cta'];
  const navLinks = document.querySelectorAll('.nav-links a[data-section]');
  const navEl    = document.getElementById('main-nav');

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        navLinks.forEach(a => {
          a.classList.toggle('active', a.dataset.section === e.target.id);
        });
      }
    });
  }, { threshold: 0.35 });

  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el) sectionObserver.observe(el);
  });

  window.addEventListener('scroll', () => {
    navEl.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });
}

document.addEventListener('DOMContentLoaded', () => {
  /* 1. Render dynamic content blocks from portfolio-data.js */
  renderProjectCards(PROJECTS);
  renderExperience(EXPERIENCES);

  /* 2. Initialize scroll animations & active nav tracking */
  initNavigationAndReveal();

  /* 3. Initialize interactive components (modals, lightbox, tabs, slideshows, shortcuts) */
  initInteractables(PROJECTS);

  /* 4. Initialize interactive world map & location ticker */
  initMap(MAP_LOCATIONS);
});