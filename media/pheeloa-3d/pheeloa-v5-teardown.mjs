import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.mjs';

/**
 * Pheeloa V5 — cth9191/blender-to-web 6-Section Baked GLB + 47-Piece Individual Factory Teardown Viewer
 * Supports:
 * - Section Baked GLB (pheeloa_v5.glb): Metal / By Section / By Piece (_PARTCOLOR) / Blueprint + Axis Teardown
 * - Individual Pieces GLB (pheeloa_v5_pieces.glb): Click & isolate any of the 40+ physical factory pieces (P01..P40b)
 *   with exact mm dimensions, material grade, verified gram weight, and factory role.
 */

const SECTION_META = {
  '10_wall_mount': { short: 'wall_mount', label: '1. Wall Mount & 6061-T6 Cleat', color: '#f59e0b', explode: [0, 0.0, -0.11] },
  '20_spine_and_shell': { short: 'spine_and_shell', label: '2. 6063-T5 Spine & Matte Shell', color: '#38bdf8', explode: [0, 0.095, 0.0] },
  '30_pcb_io_and_blower': { short: 'pcb_io_and_blower', label: '3. Auto-Zero PCB, USB-C & 5V Blower', color: '#10b981', explode: [-0.075, 0.025, 0.0] },
  '40_coaxial_maglev_core': { short: 'coaxial_maglev_core', label: '4. Coaxial Maglev Core (Ring+Coil+Hall)', color: '#ef4444', explode: [0, -0.025, 0.04] },
  '50_rgbic_and_flush_lens': { short: 'rgbic_and_flush_lens', label: '5. RGBIC Rails & 100% Flush Lens', color: '#a855f7', explode: [0, -0.09, 0.0] },
  '60_carriers_magnets_and_kits': { short: 'carriers_magnets_and_kits', label: '6. Floating Sneaker & Box Kit', color: '#eab308', explode: [0, -0.155, 0.02] }
};

const SHORT_TO_FULL = Object.fromEntries(Object.values(SECTION_META).map((v, i) => [v.short, Object.keys(SECTION_META)[i]]));

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function makePartColorMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.56, metalness: 0.05, vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec3 _partcolor;\nvarying vec3 vPartCol;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPartCol = _partcolor;');
    sh.fragmentShader = 'varying vec3 vPartCol;\n' +
      sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse * vPartCol, opacity );');
  };
  return mat;
}

export async function mountPheeloaV5Teardown(container, opts = {}) {
  if (!container) return null;
  const assetBase = (opts.assetBase || '/media/pheeloa-v5').replace(/\/+$/, '');
  const heightPx = Number(opts.heightPx) || 640;

  container.innerHTML = `
    <div class="phlv5-shell" style="display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:12px;font-family:system-ui,-apple-system,sans-serif;color:#e5e7eb;background:#0d1117;border:1px solid #243044;border-radius:14px;padding:12px;">
      <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
        <div id="phlv5Stage" style="position:relative;width:100%;height:${heightPx}px;border-radius:12px;overflow:hidden;background:#11161f;border:1px solid #1e293b;">
          <div id="phlv5Hud" style="position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none;z-index:4;flex-wrap:wrap;">
            <div style="background:rgba(10,14,22,0.86);border:1px solid rgba(148,163,184,0.22);padding:7px 12px;border-radius:10px;backdrop-filter:blur(8px);max-width:560px;">
              <div id="phlv5HudTitle" style="font-size:12.5px;font-weight:700;color:#fbbf24;">Loading Blender 5.3.1 -> Web GLB...</div>
              <div id="phlv5HudSub" style="font-size:11.3px;color:#cbd5e1;margin-top:2px;">cth9191/blender-to-web baked sections + 47 physical factory pieces (41 BOM IDs P01–P40b incl. paired fasteners & 4× VHB)</div>
            </div>
            <div id="phlv5StatsPill" style="background:rgba(10,14,22,0.86);border:1px solid rgba(56,189,248,0.3);padding:6px 10px;border-radius:999px;font-size:11px;color:#38bdf8;font-weight:600;">Loading...</div>
          </div>
          <div style="position:absolute;bottom:10px;left:10px;background:rgba(10,14,22,0.78);color:#cbd5e1;font-size:11px;padding:4px 10px;border-radius:999px;pointer-events:none;z-index:4;">
            Drag to rotate 360&deg; &middot; Scroll to zoom &middot; Click any piece in 3D to inspect
          </div>
        </div>

        <div id="phlv5Controls" style="display:flex;flex-direction:column;gap:8px;background:#111827;border:1px solid #1f2937;border-radius:10px;padding:10px;">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <span style="font-size:11px;font-weight:800;color:#94a3b8;letter-spacing:0.04em;">MODEL MODE:</span>
            <button type="button" data-model="pieces" class="phlv5-btn active">47 Individual Clickable Pieces</button>
            <button type="button" data-model="baked" class="phlv5-btn">Blender-to-Web Baked Sections (GLB)</button>
            <span style="color:#334155;">|</span>
            <span style="font-size:11px;font-weight:800;color:#94a3b8;">VIEW:</span>
            <button type="button" data-view="metal" class="phlv5-btn active">1. Studio Materials</button>
            <button type="button" data-view="section" class="phlv5-btn">2. By Subsystem</button>
            <button type="button" data-view="part" class="phlv5-btn">3. By Every Piece (_PARTCOLOR)</button>
            <button type="button" data-view="blueprint" class="phlv5-btn">4. Blueprint</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:#fbbf24;flex:1;min-width:220px;">
              <span>EXPLODE TEARDOWN (<span id="phlv5ExpVal">0</span>%):</span>
              <input id="phlv5ExpSlider" type="range" min="0" max="100" value="0" style="flex:1;accent-color:#f59e0b;cursor:pointer;">
            </label>
            <button type="button" id="phlv5BtnAssemble" class="phlv5-btn">Assembled (0%)</button>
            <button type="button" id="phlv5BtnExplode" class="phlv5-btn">Full Teardown (100%)</button>
            <button type="button" id="phlv5BtnHideShell" class="phlv5-btn">Hide Outer Shell (X-Ray)</button>
            <button type="button" id="phlv5BtnReset" class="phlv5-btn">Reset Camera</button>
          </div>
        </div>
      </div>

      <aside style="display:flex;flex-direction:column;gap:8px;background:#111827;border:1px solid #1f2937;border-radius:12px;padding:10px;max-height:${heightPx + 112}px;overflow:hidden;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="font-size:13.5px;color:#fff;">Every Physical Piece (BOM)</strong>
          <span id="phlv5MassTotal" style="font-size:11px;font-weight:700;color:#34d399;background:rgba(16,185,129,0.14);padding:2px 8px;border-radius:999px;">1,042g Bar</span>
        </div>
        <div id="phlv5SelectedCard" style="background:#0b1220;border:1px solid #263449;border-radius:9px;padding:9px;font-size:11.8px;line-height:1.5;min-height:94px;">
          <div style="color:#38bdf8;font-weight:700;">Click any piece below or directly in 3D</div>
          <div style="color:#94a3b8;margin-top:3px;">Inspect exact millimeter dimensions, material grade, real gram weight, and factory role for every part P01&ndash;P40b.</div>
        </div>
        <input id="phlv5Search" type="search" placeholder="Filter pieces (e.g. N52, spine, lens, Hall, screw)..." style="width:100%;box-sizing:border-box;padding:6px 9px;border-radius:7px;border:1px solid #334155;background:#0b1220;color:#fff;font-size:12px;">
        <div id="phlv5PieceList" style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding-right:2px;"></div>
      </aside>
    </div>
    <style>
      .phlv5-btn { padding: 5px 9px; border-radius: 7px; border: 1px solid #334155; background: #1e293b; color: #e2e8f0; font-size: 11.5px; font-weight: 600; cursor: pointer; white-space: nowrap; }
      .phlv5-btn:hover { border-color: #64748b; background: #273449; }
      .phlv5-btn.active { background: #f59e0b; color: #090d16; border-color: #f59e0b; }
      .phlv5-row { text-align:left; width:100%; padding:6px 8px; border-radius:7px; border:1px solid #1e293b; background:#0f172a; color:#e2e8f0; cursor:pointer; display:flex; flex-direction:column; gap:2px; }
      .phlv5-row:hover { border-color:#475569; background:#162238; }
      .phlv5-row.selected { border-color:#f59e0b; background:rgba(245,158,11,0.14); }
      @media (max-width: 980px) { .phlv5-shell { grid-template-columns: 1fr !important; } }
    </style>
  `;

  const stage = container.querySelector('#phlv5Stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stage.clientWidth || 780, stage.clientHeight || heightPx);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#131924');

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(36, (stage.clientWidth || 780) / (stage.clientHeight || heightPx), 0.005, 20);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.08;
  controls.maxDistance = 1.6;

  const keyLight = new THREE.DirectionalLight('#fff5e4', 2.2);
  keyLight.position.set(0.6, 0.8, 0.9);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight('#93c5fd', 1.1);
  rimLight.position.set(-0.7, 0.3, -0.6);
  scene.add(rimLight);
  const fillLight = new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.85);
  scene.add(fillLight);

  // Architectural wall reference grid plane at glTF Z = 0 (Blender Y = 0)
  const wallRef = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.36),
    new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.9, metalness: 0.0, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  wallRef.position.set(0, -0.05, -0.0008);
  scene.add(wallRef);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const state = {
    modelMode: 'pieces', // 'pieces' | 'baked'
    viewMode: 'metal',   // 'metal' | 'section' | 'part' | 'blueprint'
    explode: 0.0,
    hideShell: false,
    selectedNode: null,
    piecesManifest: null,
    bakedManifest: null,
    piecesRoot: null,
    bakedRoot: null,
    pieceNodes: new Map(),
    pieceMeta: new Map()
  };

  const sectionMats = Object.fromEntries(
    Object.entries(SECTION_META).map(([k, v]) => [k, new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.55, metalness: 0.08, vertexColors: true })])
  );
  const sectionMatsNoVC = Object.fromEntries(
    Object.entries(SECTION_META).map(([k, v]) => [k, new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.55, metalness: 0.08 })])
  );
  const clayVC = new THREE.MeshStandardMaterial({ color: '#c9d4e0', roughness: 0.82, metalness: 0.0, vertexColors: true });
  const clayNoVC = new THREE.MeshStandardMaterial({ color: '#c9d4e0', roughness: 0.82, metalness: 0.0 });
  const partColorMat = makePartColorMaterial();
  const dimMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75, metalness: 0.0, transparent: true, opacity: 0.16, depthWrite: false });
  const highlightEmissive = new THREE.Color('#f59e0b');

  function resetCamera() {
    camera.position.set(0.49, 0.04, 0.61);
    controls.target.set(0.0, -0.165, 0.175);
    controls.update();
  }
  resetCamera();

  function hashColor(name) {
    let h = 2166136261;
    for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
    const hue = ((h >>> 0) % 360) / 360;
    const c = new THREE.Color();
    c.setHSL(hue, 0.68, 0.56);
    return c;
  }

  function applyExplodeAndVisibility() {
    const t = state.explode;
    if (state.piecesRoot) {
      state.piecesRoot.visible = state.modelMode === 'pieces';
      state.pieceNodes.forEach((obj, nodeName) => {
        const meta = state.pieceMeta.get(nodeName);
        if (!meta) return;
        const basePos = obj.userData.basePos;
        const sec = SECTION_META[meta.section] || { explode: [0, 0, 0] };
        // Compute clean piece-by-piece exploded displacement: section offset + individual radial spread!
        const cx = meta.center[0];
        const cy = meta.center[1];
        const cz = meta.center[2] - 0.17;
        let dx = sec.explode[0] + cx * 0.65;
        let dy = sec.explode[1] + (cy + 0.04) * 0.55;
        let dz = sec.explode[2] + cz * 0.45;
        if (nodeName.includes('P08_outer_top_shell')) { dy += 0.085; }
        if (nodeName.includes('P26_flush_frosted_pmma_lens')) { dy -= 0.035; }
        if (nodeName.includes('P17_steel_flux_yoke')) { dy += 0.045; }
        if (nodeName.includes('P18_upper_n52_ring')) { dy += 0.015; }
        if (nodeName.includes('P20_coaxial_copper')) { dy -= 0.015; }
        if (nodeName.includes('P21_dual_hall')) { dy -= 0.042; }
        if (nodeName.includes('P28_')) { dy -= 0.012; }
        if (nodeName.includes('P29_')) { dy += 0.0; }
        if (nodeName.includes('P30_')) { dy += 0.012; }
        obj.position.set(basePos.x + dx * t, basePos.y + dy * t, basePos.z + dz * t);
        obj.visible = !(state.hideShell && nodeName.startsWith('P08_outer_top_shell'));
      });
    }
    if (state.bakedRoot) {
      state.bakedRoot.visible = state.modelMode === 'baked';
      const order = state.bakedManifest?.sections_in_order || Object.values(SECTION_META).map((s) => s.short);
      order.forEach((secShort) => {
        const node = state.bakedRoot.getObjectByName(secShort);
        if (!node) return;
        const base = node.userData.basePos || node.position.clone();
        node.userData.basePos = base;
        const fullKey = SHORT_TO_FULL[secShort];
        const off = (SECTION_META[fullKey]?.explode) || [0, 0, 0];
        node.position.set(base.x + off[0] * t * 1.25, base.y + off[1] * t * 1.25, base.z + off[2] * t * 1.25);
      });
    }
  }

  function applyMaterials() {
    const isBlue = state.viewMode === 'blueprint';
    scene.background.set(isBlue ? '#090d16' : '#131924');
    wallRef.visible = !isBlue;

    if (state.bakedRoot) {
      state.bakedRoot.traverse((o) => {
        if (!o.isMesh) return;
        if (!o.userData.origMat) o.userData.origMat = o.material;
        let cur = o;
        let secShort = null;
        while (cur) {
          if (SHORT_TO_FULL[cur.name]) { secShort = cur.name; break; }
          cur = cur.parent;
        }
        const fullSec = SHORT_TO_FULL[secShort] || '20_spine_and_shell';
        if (state.viewMode === 'metal') o.material = o.userData.origMat;
        else if (state.viewMode === 'section') o.material = sectionMats[fullSec] || clayVC;
        else if (state.viewMode === 'part') o.material = o.geometry.attributes._partcolor ? partColorMat : clayVC;
        else o.material = clayVC;
      });
    }

    if (state.piecesRoot) {
      state.pieceNodes.forEach((obj, nodeName) => {
        const meta = state.pieceMeta.get(nodeName);
        const isSelected = state.selectedNode && state.selectedNode === nodeName;
        const hasSelection = Boolean(state.selectedNode);
        obj.traverse((m) => {
          if (!m.isMesh) return;
          if (!m.userData.origMat) m.userData.origMat = m.material;
          if (!m.userData.partMat) {
            m.userData.partMat = new THREE.MeshStandardMaterial({ color: hashColor(nodeName), roughness: 0.52, metalness: 0.08 });
          }
          if (hasSelection && !isSelected) {
            m.material = dimMat;
            return;
          }
          if (state.viewMode === 'metal') m.material = m.userData.origMat;
          else if (state.viewMode === 'section') m.material = sectionMatsNoVC[meta?.section] || clayNoVC;
          else if (state.viewMode === 'part') m.material = m.userData.partMat;
          else m.material = clayNoVC;
        });
      });
    }
  }

  function renderSelectedCard() {
    const card = container.querySelector('#phlv5SelectedCard');
    if (!card) return;
    if (!state.selectedNode) {
      card.innerHTML = `
        <div style="color:#38bdf8;font-weight:700;">All ${state.pieceMeta.size} Physical Pieces Active</div>
        <div style="color:#94a3b8;margin-top:3px;">Click any piece in the list or directly on the 3D model to isolate it, focus the camera, and read exact factory specs.</div>
      `;
      return;
    }
    const m = state.pieceMeta.get(state.selectedNode);
    if (!m) return;
    const secLabel = SECTION_META[m.section]?.label || m.section;
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <strong style="color:#fbbf24;font-size:12.5px;">${esc(m.node)}</strong>
        <button type="button" id="phlv5ClearSel" class="phlv5-btn" style="padding:2px 7px;font-size:10.5px;">Show All</button>
      </div>
      <div style="color:#38bdf8;font-size:11px;margin-top:2px;">${esc(secLabel)}</div>
      <div style="margin-top:5px;color:#e2e8f0;">
        <strong>Size (mm):</strong> ${m.size_mm_gltf.join(' &times; ')} mm &middot;
        <strong>Mass:</strong> ${m.mass_g ? m.mass_g + ' g' : 'Included in kit'} &middot;
        <strong>Tris:</strong> ${m.tris.toLocaleString()}
      </div>
      <div style="margin-top:4px;color:#cbd5e1;font-size:11.2px;">${esc(m.note)}</div>
    `;
    card.querySelector('#phlv5ClearSel')?.addEventListener('click', () => selectPiece(null));
  }

  function selectPiece(nodeName, focusCamera = false) {
    state.selectedNode = state.selectedNode === nodeName ? null : nodeName;
    if (state.selectedNode && state.modelMode !== 'pieces') {
      state.modelMode = 'pieces';
      container.querySelectorAll('[data-model]').forEach((b) => b.classList.toggle('active', b.dataset.model === 'pieces'));
    }
    applyExplodeAndVisibility();
    applyMaterials();
    renderSelectedCard();
    container.querySelectorAll('.phlv5-row').forEach((r) => r.classList.toggle('selected', r.dataset.node === state.selectedNode));

    if (focusCamera && state.selectedNode) {
      const obj = state.pieceNodes.get(state.selectedNode);
      if (obj) {
        const box = new THREE.Box3().setFromObject(obj);
        const ctr = new THREE.Vector3();
        const sz = new THREE.Vector3();
        box.getCenter(ctr);
        box.getSize(sz);
        const rad = Math.max(0.06, sz.length() * 1.45);
        controls.target.copy(ctr);
        camera.position.copy(ctr).add(new THREE.Vector3(rad * 0.9, rad * 0.45, rad * 0.95));
        controls.update();
      }
    }
  }

  function renderPieceList(filter = '') {
    const listEl = container.querySelector('#phlv5PieceList');
    if (!listEl || !state.piecesManifest) return;
    const q = filter.trim().toLowerCase();
    const grouped = {};
    for (const p of state.piecesManifest.pieces) {
      const hay = `${p.node} ${p.section} ${p.material} ${p.note}`.toLowerCase();
      if (q && !hay.includes(q)) continue;
      (grouped[p.section] ||= []).push(p);
    }
    listEl.innerHTML = Object.keys(SECTION_META).map((secKey) => {
      const items = grouped[secKey];
      if (!items || !items.length) return '';
      const sm = SECTION_META[secKey];
      return `
        <div style="font-size:10.8px;font-weight:800;color:${sm.color};text-transform:uppercase;letter-spacing:0.04em;margin:6px 0 2px;">${esc(sm.label)} (${items.length})</div>
        ${items.map((p) => `
          <button type="button" class="phlv5-row ${state.selectedNode === p.node ? 'selected' : ''}" data-node="${esc(p.node)}">
            <div style="display:flex;justify-content:space-between;gap:6px;width:100%;">
              <strong style="font-size:11.6px;color:#fff;">${esc(p.node)}</strong>
              <span style="font-size:10.5px;color:#94a3b8;">${p.mass_g ? p.mass_g + 'g' : ''}</span>
            </div>
            <div style="font-size:10.6px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.size_mm_gltf.join('×'))} mm &middot; ${esc(p.note)}</div>
          </button>
        `).join('')}
      `;
    }).join('');
    listEl.querySelectorAll('.phlv5-row').forEach((btn) => {
      btn.addEventListener('click', () => selectPiece(btn.dataset.node, true));
    });
  }

  // Bind UI controls
  container.querySelectorAll('[data-model]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.modelMode = btn.dataset.model;
      if (state.modelMode === 'baked') state.selectedNode = null;
      container.querySelectorAll('[data-model]').forEach((b) => b.classList.toggle('active', b === btn));
      applyExplodeAndVisibility();
      applyMaterials();
      renderSelectedCard();
    });
  });

  container.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.viewMode = btn.dataset.view;
      container.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b === btn));
      applyMaterials();
    });
  });

  const expSlider = container.querySelector('#phlv5ExpSlider');
  const expVal = container.querySelector('#phlv5ExpVal');
  const setExplode = (pct) => {
    state.explode = Math.max(0, Math.min(1, pct / 100));
    expSlider.value = String(Math.round(state.explode * 100));
    expVal.textContent = String(Math.round(state.explode * 100));
    applyExplodeAndVisibility();
  };
  expSlider.addEventListener('input', (e) => setExplode(Number(e.target.value)));
  container.querySelector('#phlv5BtnAssemble').addEventListener('click', () => setExplode(0));
  container.querySelector('#phlv5BtnExplode').addEventListener('click', () => {
    setExplode(100);
    camera.position.set(0.56, 0.16, 0.66);
    controls.target.set(0.0, -0.04, 0.16);
    controls.update();
  });
  container.querySelector('#phlv5BtnHideShell').addEventListener('click', (e) => {
    state.hideShell = !state.hideShell;
    e.currentTarget.classList.toggle('active', state.hideShell);
    if (state.hideShell && state.modelMode !== 'pieces') {
      state.modelMode = 'pieces';
      container.querySelectorAll('[data-model]').forEach((b) => b.classList.toggle('active', b.dataset.model === 'pieces'));
    }
    applyExplodeAndVisibility();
  });
  container.querySelector('#phlv5BtnReset').addEventListener('click', () => {
    selectPiece(null);
    resetCamera();
  });
  container.querySelector('#phlv5Search').addEventListener('input', (e) => renderPieceList(e.target.value));

  // Click raycasting on 3D canvas (only when drag distance < 6px)
  const raycaster = new THREE.Raycaster();
  let downPt = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { downPt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!downPt || state.modelMode !== 'pieces' || !state.piecesRoot) return;
    const dist = Math.hypot(e.clientX - downPt[0], e.clientY - downPt[1]);
    downPt = null;
    if (dist > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(Array.from(state.pieceNodes.values()), true).filter((h) => h.object.visible);
    if (hits.length > 0) {
      let cur = hits[0].object;
      while (cur && !state.pieceNodes.has(cur.name)) cur = cur.parent;
      if (cur && state.pieceNodes.has(cur.name)) selectPiece(cur.name, false);
    }
  });

  // Load manifests + GLBs in parallel
  try {
    const [pMan, bMan, pGltf, bGltf] = await Promise.all([
      fetch(`${assetBase}/pieces_manifest.json?v=1`).then((r) => r.json()),
      fetch(`${assetBase}/manifest.json?v=1`).then((r) => r.json()),
      loader.loadAsync(`${assetBase}/pheeloa_v5_pieces.glb?v=1`),
      loader.loadAsync(`${assetBase}/pheeloa_v5.glb?v=1`)
    ]);
    state.piecesManifest = pMan;
    state.bakedManifest = bMan;
    state.piecesRoot = pGltf.scene;
    state.bakedRoot = bGltf.scene;

    // V9.7 Sharp-90 + 90° Vertical Sneaker Alignment:
    // 1) Replace P08_outer_top_shell's rounded geometry with exact sharp-90° 112x55x258.9 mm open-bottom rectangular shell
    const p08 = state.piecesRoot.getObjectByName('P08_outer_top_shell');
    if (p08) {
      const sharpMat = new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 0.48, metalness: 0.12 });
      const sharpGroup = new THREE.Group();
      sharpGroup.name = 'P08_outer_top_shell';
      // Top plate (112 x 4.5 x 258.9 mm) + left/right 3.5 mm walls + front 3.5 mm nose + rear 20 mm soffit
      const addBox = (sx, sy, sz, px, py, pz) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), sharpMat);
        m.position.set(px, py, pz);
        sharpGroup.add(m);
      };
      addBox(0.112, 0.0045, 0.2589, 0, 0.02525, 0.13055);
      addBox(0.0035, 0.0505, 0.2589, -0.05425, -0.00225, 0.13055);
      addBox(0.0035, 0.0505, 0.2589, 0.05425, -0.00225, 0.13055);
      addBox(0.105, 0.0505, 0.0035, 0, -0.00225, 0.25825);
      addBox(0.105, 0.0035, 0.0199, 0, -0.02575, 0.01105);
      p08.clear();
      sharpGroup.children.slice().forEach((c) => p08.add(c));
    }

    // 2) Orient P31_reference_sneaker_shell 90° straight vertically HEEL-UP / TOE-DOWN at 22 mm pure-air gap (unbranded slate-blue + cream-white)
    // Raw GLB P31: Z in [+0.068m heel .. +0.3182m toe], Y in [-0.164m sole .. -0.049m collar].
    // +PI/2 around X maps y' = -Z -> heel UP at -0.068m (+0.0185 = -0.0495m, 22mm below P26 lens) and toe DOWN at -0.3182m (+0.0185 = -0.2997m)!
    const p31 = state.piecesRoot.getObjectByName('P31_reference_sneaker_shell');
    if (p31) {
      const slateMat = new THREE.MeshStandardMaterial({ color: '#475f7d', roughness: 0.50, metalness: 0.03 });
      const creamMat = new THREE.MeshStandardMaterial({ color: '#f4f3ee', roughness: 0.48, metalness: 0.02 });
      const liningMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.82, metalness: 0.02 });
      const rotX = new THREE.Matrix4().makeRotationX(Math.PI / 2);
      const trans1 = new THREE.Matrix4().makeTranslation(0, 0.0185, 0.3045);
      const pivBack = new THREE.Matrix4().makeTranslation(0, 0, -0.198);
      const rotY = new THREE.Matrix4().makeRotationY(-0.55);
      const pivFwd = new THREE.Matrix4().makeTranslation(0, 0, 0.198);
      const xform = new THREE.Matrix4().multiply(pivFwd).multiply(rotY).multiply(pivBack).multiply(trans1).multiply(rotX);
      p31.traverse((m) => {
        if (!m.isMesh) return;
        m.geometry = m.geometry.clone();
        m.geometry.applyMatrix4(xform);
        m.geometry.computeVertexNormals();
        m.geometry.computeBoundingBox();
        m.geometry.computeBoundingSphere();
        const mn = String(m.material?.name || '').toLowerCase();
        if (mn.includes('red')) m.material = slateMat;
        else if (mn.includes('white')) m.material = creamMat;
        else m.material = liningMat;
      });
    }

    // 3) Shift EVA accessory tray & tray items (P32..P40b) cleanly below the vertical hanging sneaker (dy = -0.175 m)
    for (const p of pMan.pieces) {
      if (/^P(3[2-9]|40)/.test(p.node)) {
        const trayNode = state.piecesRoot.getObjectByName(p.node);
        if (trayNode) trayNode.position.y -= 0.175;
      }
    }

    // 4) Sync bakedRoot sections with the sharp-90 shell & vertical slate sneaker so both tabs match 100%
    if (state.bakedRoot) {
      for (const [secShort, fullKey] of [['spine_and_shell', '20_spine_and_shell'], ['carriers_magnets_and_kits', '60_carriers_magnets_and_kits']]) {
        const bSec = state.bakedRoot.getObjectByName(secShort);
        if (bSec) {
          bSec.clear();
          for (const p of pMan.pieces) {
            if (p.section === fullKey) {
              const srcObj = state.piecesRoot.getObjectByName(p.node);
              if (srcObj) bSec.add(srcObj.clone(true));
            }
          }
        }
      }
    }

    for (const p of pMan.pieces) {
      state.pieceMeta.set(p.node, p);
      const found = state.piecesRoot.getObjectByName(p.node);
      if (found) {
        found.userData.basePos = found.position.clone();
        state.pieceNodes.set(p.node, found);
      }
    }

    scene.add(state.piecesRoot);
    scene.add(state.bakedRoot);
    applyExplodeAndVisibility();
    applyMaterials();
    renderPieceList('');
    renderSelectedCard();

    const fileStats = bMan.files?.['pheeloa_v5.glb'];
    container.querySelector('#phlv5HudTitle').textContent = `Pheeloa V5 Factory CAD · ${pMan.piece_count} Verified Physical Pieces (Blender 5.3.1 -> Web GLB)`;
    container.querySelector('#phlv5HudSub').textContent = `True Coaxial N52 Ring + Iron-Core Solenoid + 6063-T5 Aluminum Spine · 45g–779g Verified · Zero Exterior Bottom Magnet`;
    container.querySelector('#phlv5StatsPill').textContent = `${pMan.piece_count} Pieces · ${(fileStats?.triangles || pMan.total_triangles).toLocaleString()} Tris · ${((fileStats?.bytes || pMan.glb_bytes) / 1024).toFixed(0)} KB`;
  } catch (err) {
    container.querySelector('#phlv5HudTitle').textContent = `Error loading 3D GLB assets: ${err.message}`;
  }

  let raf = 0;
  function tick() {
    raf = requestAnimationFrame(tick);
    controls.update();
    renderer.render(scene, camera);
  }
  tick();

  const onResize = () => {
    const w = stage.clientWidth || 780;
    const h = stage.clientHeight || heightPx;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  return {
    state,
    selectPiece,
    setExplode,
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    }
  };
}
