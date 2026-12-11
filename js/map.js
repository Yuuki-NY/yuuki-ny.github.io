/* ── INTERACTIVE D3 WORLD MAP & LOCATION TICKER MODULE ── */

export function initMap(locations) {
  const LIVED_DOT_R = 8, VISITED_DOT_R = 5.5, STEM_H_LIVED = 22, STEM_H_VISITED = 16;
  const TEAL = '#2a8fa6', GOLD = '#c48c2a', GOLD_LIGHT = '#d4a043', WHITE = '#eef0f4';
  const BG = 'rgba(14,17,24,0.94)', BORDER = '#243048', MUTED = '#9aa3b8';

  const livedN   = locations.filter(l => l.type === 'lived').length;
  const visitedN = locations.filter(l => l.type === 'visited').length;
  const countEl  = document.getElementById('map-loc-count');
  if (countEl) countEl.textContent = `${livedN} LIVED · ${visitedN} VISITED`;

  function buildTickerItems(locs) {
    return locs.map(loc =>
      `<div class="ticker-item"><span class="ticker-dot ${loc.type}"></span><span class="ticker-name ${loc.type}">${loc.name}</span></div>`
    ).join('');
  }

  const livedLocs   = locations.filter(l => l.type === 'lived');
  const visitedLocs = locations.filter(l => l.type === 'visited');
  const livedTrack   = document.getElementById('locTickerLived');
  const visitedTrack = document.getElementById('locTickerVisited');
  if (livedTrack)   livedTrack.innerHTML   = buildTickerItems([...livedLocs, ...livedLocs, ...livedLocs, ...livedLocs]);
  if (visitedTrack) visitedTrack.innerHTML = buildTickerItems([...visitedLocs, ...visitedLocs]);

  const outer   = document.getElementById('mapOuter');
  const svgEl   = document.getElementById('map-d3-svg');
  const tooltip = document.getElementById('map-tooltip');
  if (!outer || !svgEl || typeof d3 === 'undefined' || typeof topojson === 'undefined') return;

  const W = outer.clientWidth || 860, H = outer.clientHeight || 480;
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H);
  svg.append('rect').attr('width', W).attr('height', H).attr('fill', '#080d12');

  const defs = svg.append('defs');
  const pat  = defs.append('pattern').attr('id', 'pg').attr('width', 22).attr('height', 22).attr('patternUnits', 'userSpaceOnUse');
  pat.append('circle').attr('cx', 1).attr('cy', 1).attr('r', 0.85).attr('fill', 'rgba(42,143,166,0.2)');
  svg.append('rect').attr('width', W).attr('height', H).attr('fill', 'url(#pg)').attr('opacity', 0.9);

  const mapG       = svg.append('g').attr('class', 'map-g');
  const projection = d3.geoMercator().scale(W / (2.2 * Math.PI)).center([0, 30]).translate([W / 2, H / 2]);
  const pathGen    = d3.geoPath().projection(projection);

  let windowScale = 1;
  window.addEventListener('resize', () => {
    const currentW = outer.clientWidth || 860;
    windowScale = W / currentW;
    const currentTransform = d3.zoomTransform(svgEl);
    mapG.selectAll('.pin-group').each(function () {
      const px = +this.getAttribute('data-px'), py = +this.getAttribute('data-py');
      d3.select(this).attr('transform', `translate(${px},${py}) scale(${(1 / currentTransform.k) * windowScale})`);
    });
  });

  const zoomBehaviour = d3.zoom().scaleExtent([0.7, 14]).on('zoom', (event) => {
    const t = event.transform;
    mapG.attr('transform', t);
    mapG.selectAll('.pin-group').each(function () {
      const px = +this.getAttribute('data-px'), py = +this.getAttribute('data-py');
      d3.select(this).attr('transform', `translate(${px},${py}) scale(${(1 / t.k) * windowScale})`);
    });
    const zl = document.getElementById('mapZoomLabel');
    if (zl) zl.textContent = `ZOOM ${t.k.toFixed(1)}×`;
  });

  d3.select(svgEl).call(zoomBehaviour).on('dblclick.zoom', null);
  d3.select(outer).on('mousedown', () => outer.classList.add('grabbing')).on('mouseup', () => outer.classList.remove('grabbing'));

  let mapHovered = false;
  outer.addEventListener('mouseenter', () => { mapHovered = true; });
  outer.addEventListener('mouseleave', () => { mapHovered = false; });
  zoomBehaviour.filter(event => {
    if (event.type === 'wheel') return mapHovered;
    return !event.ctrlKey && !event.button;
  });

  document.getElementById('mapZoomIn')?.addEventListener('click',  () => d3.select(svgEl).transition().duration(300).call(zoomBehaviour.scaleBy, 1.6));
  document.getElementById('mapZoomOut')?.addEventListener('click', () => d3.select(svgEl).transition().duration(300).call(zoomBehaviour.scaleBy, 0.625));
  document.getElementById('mapReset')?.addEventListener('click',   () => d3.select(svgEl).transition().duration(420).call(zoomBehaviour.transform, d3.zoomIdentity));

  function drawPins() {
    const LABEL_ZOOM_THRESHOLD = 6;
    const visitedG = mapG.append('g').attr('class', 'pins-layer-visited');
    const livedG   = mapG.append('g').attr('class', 'pins-layer-lived');

    function buildPin(loc, parentG) {
      const [px, py] = projection([loc.lon, loc.lat]);
      if (px == null || py == null) return;

      const isLived  = loc.type === 'lived';
      const dotR     = isLived ? LIVED_DOT_R : VISITED_DOT_R;
      const stemH    = isLived ? STEM_H_LIVED : STEM_H_VISITED;
      const dotCol   = isLived ? TEAL : GOLD;
      const labelCol = isLived ? TEAL : GOLD_LIGHT;

      const g = parentG.append('g')
        .attr('class', 'pin-group')
        .attr('data-px', px)
        .attr('data-py', py)
        .attr('transform', `translate(${px},${py})`)
        .style('cursor', 'pointer');

      const ring = g.append('circle')
        .attr('class', 'pulse-ring')
        .attr('r', dotR * 1.8)
        .attr('fill', 'none')
        .attr('stroke', dotCol)
        .attr('stroke-width', 1.4)
        .attr('opacity', 0);

      g.append('line')
        .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', stemH)
        .attr('stroke', dotCol).attr('stroke-width', isLived ? 1.5 : 1.2).attr('opacity', 0.65);

      g.append('circle')
        .attr('class', 'pin-dot-circle')
        .attr('r', dotR).attr('fill', dotCol).attr('stroke', WHITE).attr('stroke-width', isLived ? 2 : 1.5);

      const labelText = loc.name;
      const approxW   = labelText.length * 7.5 + 18;
      const pillH     = 22;
      const labelG    = g.append('g')
        .attr('class', isLived ? 'pin-label' : 'pin-label pin-label-visited')
        .attr('transform', `translate(0,${stemH + 4})`)
        .attr('opacity', isLived ? 1 : 0);

      labelG.append('rect')
        .attr('x', -approxW / 2).attr('y', 0).attr('width', approxW).attr('height', pillH)
        .attr('rx', 4).attr('fill', BG).attr('stroke', BORDER).attr('stroke-width', 0.8);

      labelG.append('text')
        .attr('x', 0).attr('y', pillH / 2 + 1.5)
        .attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
        .attr('fill', labelCol).attr('font-size', isLived ? '11px' : '9.5px')
        .attr('font-family', 'Space Mono, monospace').attr('letter-spacing', '0.06em')
        .text(labelText.toUpperCase());

      let rafId = null;
      function startPulse() {
        let t0 = null;
        function frame(ts) {
          if (!t0) t0 = ts;
          const p = ((ts - t0) % 1100) / 1100;
          ring.attr('r', dotR * 1.8 + p * dotR * 2.2).attr('opacity', (1 - p) * 0.75);
          rafId = requestAnimationFrame(frame);
        }
        rafId = requestAnimationFrame(frame);
      }
      function stopPulse() {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        ring.attr('opacity', 0);
      }
      function showTooltip() {
        const t       = d3.zoomTransform(svgEl);
        const sx      = t.applyX(px), sy = t.applyY(py);
        const svgW    = svgEl.getBoundingClientRect().width, svgH = svgEl.getBoundingClientRect().height;
        const screenX = sx * (svgW / W);
        const screenY = sy * (svgH / H) - (dotR + stemH) * (1 / t.k) * (svgH / H) - 12;
        tooltip.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:7px;">
            <div style="width:8px;height:8px;border-radius:50%;background:${dotCol};flex-shrink:0;"></div>
            <span style="font-size:0.82rem;font-weight:600;color:${WHITE};">${loc.name}</span>
          </div>
          <div style="font-size:0.62rem;color:${labelCol};font-family:var(--font-mono);letter-spacing:0.08em;text-transform:uppercase;margin-bottom:5px;">${loc.type}</div>
          <div style="font-size:0.78rem;color:${MUTED};line-height:1.5;">${loc.note}</div>`;
        tooltip.style.left    = `${screenX}px`;
        tooltip.style.top     = `${screenY}px`;
        tooltip.style.opacity = '1';
      }

      g.on('mouseenter', () => {
        startPulse();
        showTooltip();
        if (!isLived) labelG.interrupt().attr('opacity', 1);
        g.select('.pin-dot-circle').transition().duration(120).attr('r', dotR * 1.25);
      });
      g.on('mouseleave', () => {
        stopPulse();
        tooltip.style.opacity = '0';
        if (!isLived && d3.zoomTransform(svgEl).k < LABEL_ZOOM_THRESHOLD) {
          labelG.transition().duration(200).attr('opacity', 0);
        }
        g.select('.pin-dot-circle').transition().duration(150).attr('r', dotR);
      });
      g.on('click', (e) => {
        e.stopPropagation();
        startPulse();
        showTooltip();
      });
    }

    locations.filter(l => l.type === 'visited').forEach(l => buildPin(l, visitedG));
    locations.filter(l => l.type === 'lived').forEach(l => buildPin(l, livedG));

    zoomBehaviour.on('zoom.labels', (event) => {
      const show = event.transform.k >= LABEL_ZOOM_THRESHOLD;
      mapG.selectAll('.pin-label-visited').transition().duration(180).attr('opacity', show ? 1 : 0);
    });
    svg.on('click', () => { tooltip.style.opacity = '0'; });
  }

  fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
    .then(r => r.json())
    .then(world => {
      const countries = topojson.feature(world, world.objects.countries);
      const borders   = topojson.mesh(world, world.objects.countries, (a, b) => a !== b);
      mapG.append('g').attr('class', 'countries').selectAll('path')
        .data(countries.features).enter().append('path')
        .attr('d', pathGen).attr('fill', '#1b2133').attr('stroke', '#243048').attr('stroke-width', 0.4);
      mapG.append('path').datum(borders).attr('d', pathGen)
        .attr('fill', 'none').attr('stroke', '#2a3858').attr('stroke-width', 0.25);
      drawPins();
    })
    .catch(() => drawPins());
}