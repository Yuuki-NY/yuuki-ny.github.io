/* ── STL 3D VIEWER MODULE ── */

export class STLViewer {
  constructor(canvasEl, containerEl) {
    this.canvas    = canvasEl;
    this.container = containerEl;
    this.mesh      = null;
    this.wireframe = false;
    this.flatShade = false;
    this.orbit     = { theta: 45, phi: 28, radius: 5, panX: 0, panY: 0 };
    this.dragging  = false;
    this.rightBtn  = false;
    this.lastX     = 0;
    this.lastY     = 0;
    this.rafId     = null;
    this._cleanupFns = [];
    this._init();
  }

  _init() {
    const { canvas, container } = this;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x080d12, 1);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);

    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    const key     = new THREE.DirectionalLight(0xffffff, 0.9);
    const fill    = new THREE.DirectionalLight(0x8ab4f8, 0.35);
    const rim     = new THREE.DirectionalLight(0xffeedd, 0.2);
    key.position.set(2, 3, 2);
    fill.position.set(-3, 0.5, -1);
    rim.position.set(0, -2, -3);
    this.scene.add(ambient, key, fill, rim);

    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(container);
    this._resize();
    this._bindInput();

    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      if (!this.dragging && this.mesh) {
        this.orbit.theta += 0.08;
      }
      this._updateCamera();
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  _resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _updateCamera() {
    const { theta, phi, radius, panX, panY } = this.orbit;
    const t = THREE.MathUtils.degToRad(theta);
    const p = THREE.MathUtils.degToRad(phi);
    this.camera.position.set(
      panX + radius * Math.cos(p) * Math.sin(t),
      panY + radius * Math.sin(p),
             radius * Math.cos(p) * Math.cos(t)
    );
    this.camera.lookAt(panX, panY, 0);
  }

  _bindInput() {
    const { canvas } = this;
    const onDown = (e) => {
      this.dragging = true;
      this.rightBtn = e.button === 2;
      const pos = e.touches ? e.touches[0] : e;
      this.lastX = pos.clientX;
      this.lastY = pos.clientY;
    };
    const onMove = (e) => {
      if (!this.dragging) return;
      const pos = e.touches ? e.touches[0] : e;
      const dx = pos.clientX - this.lastX;
      const dy = pos.clientY - this.lastY;
      this.lastX = pos.clientX;
      this.lastY = pos.clientY;
      if (this.rightBtn) {
        this.orbit.panX -= dx * 0.005 * this.orbit.radius;
        this.orbit.panY += dy * 0.005 * this.orbit.radius;
      } else {
        this.orbit.theta -= dx * 0.4;
        this.orbit.phi = Math.max(-89, Math.min(89, this.orbit.phi + dy * 0.4));
      }
    };
    const onUp   = () => { this.dragging = false; };
    const onCtx  = (e) => e.preventDefault();
    const onWheel = (e) => {
      e.preventDefault();
      const zoomFactor = Math.exp(e.deltaY * 0.0015);
      this.orbit.radius = Math.max(0.1, Math.min(5000, this.orbit.radius * zoomFactor));
    };

    canvas.addEventListener('mousedown',   onDown);
    canvas.addEventListener('touchstart',  onDown,  { passive: true });
    canvas.addEventListener('contextmenu', onCtx);
    canvas.addEventListener('wheel',       onWheel, { passive: false });
    window.addEventListener('mousemove',   onMove);
    window.addEventListener('touchmove',   onMove,  { passive: true });
    window.addEventListener('mouseup',     onUp);
    window.addEventListener('touchend',    onUp);

    this._cleanupFns.push(() => {
      canvas.removeEventListener('mousedown',   onDown);
      canvas.removeEventListener('touchstart',  onDown);
      canvas.removeEventListener('contextmenu', onCtx);
      canvas.removeEventListener('wheel',       onWheel);
      window.removeEventListener('mousemove',   onMove);
      window.removeEventListener('touchmove',   onMove);
      window.removeEventListener('mouseup',     onUp);
      window.removeEventListener('touchend',    onUp);
    });
  }

  _parseSTL(buffer) {
    const view    = new DataView(buffer);
    const numTris = view.getUint32(80, true);
    const expectedBytes = 84 + numTris * 50;
    const isBinary = buffer.byteLength === expectedBytes && numTris > 0;
    const geo = new THREE.BufferGeometry();

    if (isBinary) {
      const positions = new Float32Array(numTris * 9);
      const normals   = new Float32Array(numTris * 9);
      let offset = 84;
      for (let i = 0; i < numTris; i++) {
        const nx = view.getFloat32(offset,     true);
        const ny = view.getFloat32(offset + 4, true);
        const nz = view.getFloat32(offset + 8, true);
        offset += 12;
        for (let v = 0; v < 3; v++) {
          const vi = i * 9 + v * 3;
          positions[vi]     = view.getFloat32(offset,     true);
          positions[vi + 1] = view.getFloat32(offset + 4, true);
          positions[vi + 2] = view.getFloat32(offset + 8, true);
          normals[vi]     = nx;
          normals[vi + 1] = ny;
          normals[vi + 2] = nz;
          offset += 12;
        }
        offset += 2;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('normal',   new THREE.BufferAttribute(normals,   3));
      return { geo, triCount: numTris };
    } else {
      const text  = new TextDecoder().decode(buffer);
      const verts = [];
      for (const line of text.split('\n')) {
        const t = line.trim();
        if (t.startsWith('vertex ')) {
          const [, x, y, z] = t.split(/\s+/);
          verts.push(+x, +y, +z);
        }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
      geo.computeVertexNormals();
      return { geo, triCount: Math.round(verts.length / 9) };
    }
  }

  load(url, accentColor = '#2a8fa6') {
    return fetch(url)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); })
      .then(buffer => {
        const { geo, triCount } = this._parseSTL(buffer);
        geo.center();
        geo.computeBoundingSphere();
        const r = geo.boundingSphere.radius;
        this.orbit = { theta: 45, phi: 28, radius: r * 3.2, panX: 0, panY: 0 };

        if (this.mesh) {
          this.scene.remove(this.mesh);
          this.mesh.geometry.dispose();
          this.mesh.material.dispose();
        }

        const mat = new THREE.MeshStandardMaterial({
          color:       new THREE.Color(accentColor),
          roughness:   0.45,
          metalness:   0.25,
          flatShading: false,
        });
        this.mesh = new THREE.Mesh(geo, mat);
        this.mesh.rotation.x = -Math.PI / 2;
        this.scene.add(this.mesh);
        this.wireframe = false;
        this.flatShade = false;
        return triCount;
      });
  }

  resetView() {
    if (!this.mesh) return;
    const r = this.mesh.geometry.boundingSphere.radius;
    this.orbit = { theta: 45, phi: 28, radius: r * 3.2, panX: 0, panY: 0 };
  }

  toggleWireframe() {
    if (!this.mesh) return;
    this.wireframe = !this.wireframe;
    this.mesh.material.wireframe = this.wireframe;
    return this.wireframe;
  }

  toggleFlat() {
    if (!this.mesh) return;
    this.flatShade = !this.flatShade;
    this.mesh.material.flatShading = this.flatShade;
    this.mesh.material.needsUpdate = true;
    return this.flatShade;
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    this._ro.disconnect();
    this._cleanupFns.forEach(fn => fn());
    if (this.mesh) { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
    this.renderer.dispose();
  }
}

let _stlViewerInstance = null;

export function destroySTLViewer() {
  if (_stlViewerInstance) {
    _stlViewerInstance.destroy();
    _stlViewerInstance = null;
  }
}

export function initSTLViewer(project) {
  const wrap      = document.getElementById('modal-stl-wrap');
  const overlay   = document.getElementById('stl-overlay');
  const controls  = document.getElementById('stl-controls');
  const infoEl    = document.getElementById('stl-info');
  const hintEl    = document.getElementById('stl-hint');
  const btnReset  = document.getElementById('stl-btn-reset');
  const btnWire   = document.getElementById('stl-btn-wire');
  const btnFlat   = document.getElementById('stl-btn-flat');
  const canvas    = document.getElementById('stl-canvas');
  const container = document.getElementById('stl-viewer-container');

  if (!project.stlPath) {
    wrap.style.display = 'none';
    destroySTLViewer();
    return;
  }

  wrap.style.display = 'block';
  overlay.style.display  = 'flex';
  overlay.innerHTML      = '<div class="stl-viewer__spinner"></div><div class="stl-viewer__overlay-text">Loading model…</div>';
  controls.style.display = 'none';
  infoEl.style.display   = 'none';
  hintEl.style.display   = 'none';
  btnWire.classList.remove('active');
  btnFlat.classList.remove('active');

  destroySTLViewer();

  const viewer = new STLViewer(canvas, container);
  _stlViewerInstance = viewer;

  viewer.load(project.stlPath, project.stlColor || '#2a8fa6')
    .then(triCount => {
      overlay.style.display  = 'none';
      controls.style.display = 'flex';
      infoEl.style.display   = 'block';
      hintEl.style.display   = 'block';
      infoEl.textContent     = triCount.toLocaleString() + ' triangles';

      setTimeout(() => {
        hintEl.style.transition = 'opacity 0.5s';
        hintEl.style.opacity    = '0';
        setTimeout(() => { hintEl.style.display = 'none'; }, 500);
      }, 3500);
    })
    .catch(() => {
      overlay.innerHTML = `
        <span class="stl-viewer__error-icon">⚠</span>
        <div class="stl-viewer__overlay-text">Could not load model</div>
        <div class="stl-viewer__overlay-sub">${project.stlPath}</div>`;
    });

  btnReset.onclick = () => viewer.resetView();
  btnWire.onclick  = () => { const on = viewer.toggleWireframe(); btnWire.classList.toggle('active', on); };
  btnFlat.onclick  = () => { const on = viewer.toggleFlat();      btnFlat.classList.toggle('active', on); };
}