import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.mjs';

/**
 * Pheeloa Millimeter-Accurate 3D CAD & Interactive "How It Works" Engine (v3)
 * Coordinate System (1 unit = 1 mm):
 * - Architectural wall plane at Z = 0
 * - +Z points STRAIGHT OUT PERPENDICULAR FROM THE WALL into the room (260 mm projection)
 * - +X runs horizontally along the wall (112 mm narrow wall footprint)
 * - +Y points UP (55 mm bar height: Y = -27.5..+27.5)
 * - Electromagnetic coil & power-off safety catch centered at Z = +198 mm out from wall
 */

function makeRoundedCantileverShape(width, depth, rRear, rFront) {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + rRear, 0);
  s.lineTo(hw - rRear, 0);
  s.quadraticCurveTo(hw, 0, hw, rRear);
  s.lineTo(hw, depth - rFront);
  s.quadraticCurveTo(hw, depth, hw - rFront, depth);
  s.lineTo(-hw + rFront, depth);
  s.quadraticCurveTo(-hw, depth, -hw, depth - rFront);
  s.lineTo(-hw, rRear);
  s.quadraticCurveTo(-hw, 0, -hw + rRear, 0);
  return s;
}

function makePlasterWallTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 1024, 1024);
  g.addColorStop(0, '#d2cabd');
  g.addColorStop(0.55, '#c7beb0');
  g.addColorStop(1, '#bcb2a2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle limewash plaster micro-grain (ZERO vertical panel lines so nothing ever looks like a wire under the bar!)
  for (let i = 0; i < 6500; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 1024;
    const y = (Math.sin(i * 78.233) * 19341.1234 % 1 + 1) % 1 * 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(90,80,65,0.045)';
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOakWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c89f72';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = y % 9 === 0 ? 'rgba(120,74,36,0.16)' : 'rgba(255,235,205,0.08)';
    ctx.fillRect(0, y, 512, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDiffuserTexture(mode = 'warm') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 1024);
  if (mode === 'rgbic') {
    grad.addColorStop(0.0, '#d946ef');
    grad.addColorStop(0.45, '#8b5cf6');
    grad.addColorStop(0.75, '#38bdf8');
    grad.addColorStop(1.0, '#2dd4bf');
  } else if (mode === 'sunset') {
    grad.addColorStop(0.0, '#fb7185');
    grad.addColorStop(0.5, '#f97316');
    grad.addColorStop(1.0, '#fde047');
  } else if (mode === 'pure') {
    grad.addColorStop(0.0, '#ffffff');
    grad.addColorStop(1.0, '#e2e8f0');
  } else {
    grad.addColorStop(0.0, '#fff7e0');
    grad.addColorStop(0.55, '#ffe3ae');
    grad.addColorStop(1.0, '#ffd084');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  const rad = ctx.createRadialGradient(256, 720, 40, 256, 512, 520);
  rad.addColorStop(0, 'rgba(255,255,255,0.45)');
  rad.addColorStop(0.85, 'rgba(255,255,255,0.05)');
  rad.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 1024);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function make3mStripTexture(isLiner = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isLiner ? '#dc2626' : '#ffffff';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = isLiner ? '#ffffff' : '#dc2626';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let y = 48; y < 235; y += 64) {
    ctx.fillText(isLiner ? '3M PEEL' : '3M VHB', 64, y);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFamilyPhotoTexture() {
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = 400;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 600, 400);
  bg.addColorStop(0, '#fde68a');
  bg.addColorStop(0.55, '#fdba74');
  bg.addColorStop(1, '#93c5fd');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 600, 400);

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(465, 92, 65, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7ea185';
  ctx.beginPath(); ctx.ellipse(300, 390, 380, 130, 0, 0, Math.PI * 2); ctx.fill();

  const drawPerson = (x, y, scale, shirt, hair, skin) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = shirt;
    ctx.beginPath(); ctx.roundRect(-48, 24, 96, 130, 36); ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, -14, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(0, -24, 35, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -8, 12, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
  };
  drawPerson(215, 215, 1.05, '#334155', '#1e293b', '#f1c27d');
  drawPerson(385, 222, 0.98, '#f8fafc', '#78350f', '#f5cba7');
  drawPerson(300, 255, 0.72, '#ea580c', '#451a03', '#f3c68f');

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 578, 378);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCopperWindingsTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = (y % 8 === 0) ? '#d97736' : '#9a4416';
    ctx.fillRect(0, y, 64, 3);
    ctx.fillStyle = '#f6ad7b';
    ctx.fillRect(0, y + 1, 64, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSleekSneakerGroup() {
  // High-contrast IP-clean sculpted 3D athletic sneaker hanging 90° straight vertically nose-down;
  // automatically upgrades to the 11,473-triangle sculpted Blender sneaker mesh (P31) once loaded!
  const pivot = new THREE.Group();
  const fallbackShoe = new THREE.Group();

  const whiteRubber = new THREE.MeshStandardMaterial({ color: '#f5f4ef', roughness: 0.50, metalness: 0.02 });
  const darkOutsole = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65, metalness: 0.04 });
  const slateUpper = new THREE.MeshStandardMaterial({ color: '#475f7d', roughness: 0.52, metalness: 0.03 });
  const navySaddle = new THREE.MeshStandardMaterial({ color: '#27364a', roughness: 0.48, metalness: 0.04 });
  const collarAshMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.50, metalness: 0.03 });
  const tongueLightMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.56, metalness: 0.02 });
  const darkLining = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.90 });

  const makeFootShape = (inset = 0) => {
    const s = new THREE.Shape();
    const h = 39 - inset;
    const wFore = 44 - inset;
    s.moveTo(-112 + inset, -h * 0.76);
    s.bezierCurveTo(-60, -h * 0.82, -10, -wFore * 0.90, 42, -wFore);
    s.bezierCurveTo(96, -wFore, 134 - inset, -wFore * 0.52, 138 - inset, 0);
    s.bezierCurveTo(134 - inset, wFore * 0.52, 96, wFore, 42, wFore);
    s.bezierCurveTo(-10, wFore * 0.90, -60, h * 0.82, -112 + inset, h * 0.76);
    s.bezierCurveTo(-124 + inset, h * 0.35, -124 + inset, -h * 0.35, -112 + inset, -h * 0.76);
    return s;
  };

  const outGeo = new THREE.ExtrudeGeometry(makeFootShape(0), { depth: 6, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.2, bevelSegments: 3, curveSegments: 24 });
  outGeo.rotateX(Math.PI / 2);
  const outsole = new THREE.Mesh(outGeo, darkOutsole);
  outsole.position.y = -104;
  fallbackShoe.add(outsole);

  const midGeo = new THREE.ExtrudeGeometry(makeFootShape(1), { depth: 18, bevelEnabled: true, bevelThickness: 1.6, bevelSize: 1.2, bevelSegments: 3, curveSegments: 24 });
  midGeo.rotateX(Math.PI / 2);
  const midsole = new THREE.Mesh(midGeo, whiteRubber);
  midsole.position.y = -86;
  fallbackShoe.add(midsole);

  const toeVamp = new THREE.Mesh(new THREE.SphereGeometry(42, 32, 20), slateUpper);
  toeVamp.scale.set(1.52, 0.48, 0.88);
  toeVamp.position.set(66, -78, 0);
  fallbackShoe.add(toeVamp);

  const instep = new THREE.Mesh(new THREE.CapsuleGeometry(34, 52, 16, 28), tongueLightMat);
  instep.rotation.z = -1.02;
  instep.scale.set(0.94, 1.0, 0.84);
  instep.position.set(8, -64, 0);
  fallbackShoe.add(instep);

  const quarterSaddle = new THREE.Mesh(new THREE.CapsuleGeometry(35, 34, 16, 28), navySaddle);
  quarterSaddle.rotation.z = -0.88;
  quarterSaddle.scale.set(0.92, 1.0, 0.89);
  quarterSaddle.position.set(-16, -60, 0);
  fallbackShoe.add(quarterSaddle);

  const heelCup = new THREE.Mesh(new THREE.CylinderGeometry(38, 40, 50, 28), slateUpper);
  heelCup.scale.set(1.10, 1.0, 0.86);
  heelCup.position.set(-74, -64, 0);
  fallbackShoe.add(heelCup);

  const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(36, 39, 34, 28), collarAshMat);
  ankleCollar.scale.set(1.10, 1.0, 0.84);
  ankleCollar.position.set(-66, -30, 0);
  fallbackShoe.add(ankleCollar);

  const hollowOpening = new THREE.Mesh(new THREE.CylinderGeometry(31, 29, 14, 24), darkLining);
  hollowOpening.scale.set(1.08, 1.0, 0.80);
  hollowOpening.position.set(-65, -14, 0);
  fallbackShoe.add(hollowOpening);

  for (let i = 0; i < 6; i++) {
    const lace = new THREE.Mesh(new RoundedBoxGeometry(7.5, 4.4, 52 - i * 1.2, 2, 2), whiteRubber);
    lace.position.set(-30 + i * 15, -28 - i * 8.4, 0);
    lace.rotation.z = -0.62;
    fallbackShoe.add(lace);
  }

  fallbackShoe.rotation.z = -Math.PI / 2;
  fallbackShoe.position.set(58, -114, 0);
  pivot.add(fallbackShoe);

  const xrayMats = [collarAshMat, slateUpper, navySaddle, darkLining];
  pivot.userData.xrayMats = xrayMats;

  // Load the 11,473-triangle sculpted Blender sneaker mesh (P31_reference_sneaker_shell) and orient 90° vertically toe-down!
  try {
    const glbUrl = new URL('../pheeloa-v5/pheeloa_v5_pieces.glb?v=92', import.meta.url).href;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(glbUrl, (gltf) => {
      const p31 = gltf.scene.getObjectByName('P31_reference_sneaker_shell');
      if (!p31) return;
      const clone = p31.clone(true);
      const glbSlateMat = new THREE.MeshStandardMaterial({ color: '#475f7d', roughness: 0.50, metalness: 0.03 });
      const glbWhiteMat = new THREE.MeshStandardMaterial({ color: '#f4f3ee', roughness: 0.48, metalness: 0.02 });
      const glbLiningMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.82, metalness: 0.02 });
      clone.traverse((m) => {
        if (!m.isMesh) return;
        const mName = String(m.material?.name || '').toLowerCase();
        if (mName.includes('red')) m.material = glbSlateMat;
        else if (mName.includes('white')) m.material = glbWhiteMat;
        else m.material = glbLiningMat;
        m.castShadow = true;
        m.receiveShadow = true;
      });
      // Original P31 in meters: Z in [0.068 heel .. 0.3182 toe], Y in [-0.164 sole .. -0.049 collar].
      // Scale 1000x to mm, rotate +90° around X so +Z toe swings straight DOWN (-Y = -318.2mm) and heel sits at Y = 0 (+68mm offset = 22mm below bar),
      // then rotate -90° around Y so laces face outward (-X) and cream sole faces wall (+X)!
      const holder = new THREE.Group();
      clone.scale.setScalar(1000);
      clone.rotation.x = Math.PI / 2;
      clone.position.set(0, 68, 106.5);
      holder.add(clone);
      holder.rotation.y = -Math.PI / 2;
      pivot.remove(fallbackShoe);
      pivot.add(holder);
      xrayMats.push(glbSlateMat, glbLiningMat);
    });
  } catch { /* fallbackShoe stays active */ }

  return pivot;
}

function buildPlushieGroup() {
  const g = new THREE.Group();
  const plushMat = new THREE.MeshStandardMaterial({ color: '#f3e5d0', roughness: 0.92, metalness: 0.0 });
  const headPlushMat = new THREE.MeshStandardMaterial({ color: '#f3e5d0', roughness: 0.92, metalness: 0.0 });
  const blushMat = new THREE.MeshStandardMaterial({ color: '#f4afab', roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.25 });
  const magnetMat = new THREE.MeshStandardMaterial({ color: '#e4e4e7', metalness: 0.92, roughness: 0.18 });

  // Hidden internal micro-magnet tucked INSIDE the plush head seam (ZERO external block on outside!)
  const hiddenPlushMag = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 3.2, 24), magnetMat);
  hiddenPlushMag.position.set(0, -16, 0);
  g.add(hiddenPlushMag);

  const head = new THREE.Mesh(new THREE.SphereGeometry(35, 28, 24), headPlushMat);
  head.scale.set(1.06, 0.96, 0.98);
  head.position.set(0, -39, 0);
  head.castShadow = true;
  g.add(head);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(10, 44, 8, 16), plushMat);
    ear.position.set(side * 34, -52, -4);
    ear.rotation.z = side * 0.34;
    ear.castShadow = true;
    g.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 14), eyeMat);
    eye.position.set(side * 13, -42, 33.0);
    g.add(eye);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(4.8, 12, 12), blushMat);
    cheek.scale.set(1.2, 0.7, 0.4);
    cheek.position.set(side * 20, -48, 32.0);
    g.add(cheek);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(3.5, 12, 12), blushMat);
  nose.position.set(0, -46, 34.8);
  g.add(nose);

  const body = new THREE.Mesh(new THREE.SphereGeometry(39, 28, 24), plushMat);
  body.scale.set(0.95, 1.08, 0.9);
  body.position.set(0, -104, 0);
  body.castShadow = true;
  g.add(body);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(10, 26, 8, 14), plushMat);
    arm.position.set(side * 37, -96, 8);
    arm.rotation.z = side * 0.45;
    g.add(arm);

    const foot = new THREE.CapsuleGeometry(12, 22, 8, 14);
    const footMesh = new THREE.Mesh(foot, plushMat);
    footMesh.position.set(side * 19, -135, 14);
    footMesh.rotation.x = 1.1;
    g.add(footMesh);
  }
  g.userData.xrayMats = [headPlushMat];
  return g;
}

function buildPhotoFrameGroup() {
  const g = new THREE.Group();
  const acrylicMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.06,
    metalness: 0.0,
    transmission: 0.86,
    thickness: 24,
    ior: 1.49,
    transparent: true,
    opacity: 0.96
  });
  // Exact spec: 152 x 102 x 24 mm hollow-chamber bevel-edged crystal PMMA block (204.8g PMMA + 2x8.6g N52 = 222.0g; Z in [-12,+12] fully encloses Ø22mm discs!)
  const block = new THREE.Mesh(new RoundedBoxGeometry(152, 102, 24, 3, 2), acrylicMat);
  block.position.set(0, -56, 0);
  block.castShadow = true;
  g.add(block);

  const photoTex = makeFamilyPhotoTexture();
  const photoMat = new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.35, side: THREE.DoubleSide });
  const photoFront = new THREE.Mesh(new THREE.PlaneGeometry(136, 88), photoMat);
  photoFront.position.set(0, -56, 0.5);
  g.add(photoFront);
  const photoBack = new THREE.Mesh(new THREE.PlaneGeometry(136, 88), photoMat);
  photoBack.rotation.y = Math.PI;
  photoBack.position.set(0, -56, -0.5);
  g.add(photoBack);

  const magnetMat = new THREE.MeshStandardMaterial({ color: '#d4d4d8', metalness: 0.92, roughness: 0.18 });
  // Exact spec: 1 single centered coaxial Ø22x6 mm N52 magnet stack (2 stacked Ø22x3 mm discs in 1 centered top bore) seated 100% flush with the top acrylic edge (y_top = -5.0), ZERO corner pins!
  const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 6.0, 32), magnetMat);
  topDisc.position.set(0, -8.0, 0);
  g.add(topDisc);
  return g;
}

function buildSinglePheeloaAssembly(options = {}) {
  const root = new THREE.Group();

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: options.finish === 'white' ? '#f4f3ef' : '#18191d',
    roughness: 0.36,
    metalness: options.finish === 'white' ? 0.04 : 0.12,
    clearcoat: 0.06,
    clearcoatRoughness: 0.45,
    transparent: true,
    opacity: 1.0
  });

  const backplateMat = new THREE.MeshStandardMaterial({
    color: options.finish === 'white' ? '#e2dfd7' : '#24262d',
    roughness: 0.48,
    metalness: 0.25
  });

  const steelMat = new THREE.MeshStandardMaterial({ color: '#a1a1aa', metalness: 0.85, roughness: 0.24 });

  const cleatAnodizedMat = new THREE.MeshStandardMaterial({
    color: '#1b1d23',
    roughness: 0.44,
    metalness: 0.35
  });

  // 1. FLUSH 6061-T6 CNC DOVETAIL SLIDE-LOCK WALL CLEAT (104.0 x 49.5 x 10.5 mm, two #10 holes at X = +/-44 mm)
  const wallPlateGroup = new THREE.Group();
  const plateBody = new THREE.Mesh(new RoundedBoxGeometry(104.0, 49.5, 3.5, 2, 3), cleatAnodizedMat);
  plateBody.position.set(0, 0, 1.75);
  plateBody.castShadow = true;
  wallPlateGroup.add(plateBody);

  for (const ry of [-16, 16]) {
    const dovetailRail = new THREE.Mesh(new THREE.BoxGeometry(88, 6.5, 7.0), cleatAnodizedMat);
    dovetailRail.position.set(0, ry, 7.0);
    wallPlateGroup.add(dovetailRail);
  }
  const lockTab = new THREE.Mesh(new RoundedBoxGeometry(14, 14, 6.5, 2, 2), cleatAnodizedMat);
  lockTab.position.set(0, 0, 6.75);
  wallPlateGroup.add(lockTab);

  for (const sx of [-44, 44]) {
    const screwHole = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 4.2, 16),
      new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.9 })
    );
    screwHole.rotation.x = Math.PI / 2;
    screwHole.position.set(sx, 0, 2.0);
    wallPlateGroup.add(screwHole);
  }

  // 4x Pre-Applied Dry 3M VHB Foam Strips (10.0 x 47.8 x 1.1 mm, plain white, ZERO liquid shipping glue!)
  const stripFoamMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
  const linerMat = new THREE.MeshStandardMaterial({ map: make3mStripTexture(true), roughness: 0.35 });
  const peelLinersGroup = new THREE.Group();

  for (const sx of [-33, -11, 11, 33]) {
    const foam = new THREE.Mesh(new THREE.BoxGeometry(10.0, 47.8, 1.1), stripFoamMat);
    foam.position.set(sx, 0, -0.55);
    wallPlateGroup.add(foam);

    const liner = new THREE.Mesh(new THREE.BoxGeometry(10.2, 47.8, 0.5), linerMat);
    liner.position.set(sx, 0, -5.5);
    peelLinersGroup.add(liner);
  }
  peelLinersGroup.visible = false;
  wallPlateGroup.add(peelLinersGroup);

  const anchorsGroup = new THREE.Group();
  const darkScrewMat = new THREE.MeshStandardMaterial({ color: '#18181b', metalness: 0.72, roughness: 0.30 });
  const augerAnchorMat = new THREE.MeshStandardMaterial({ color: '#d4d8df', metalness: 0.62, roughness: 0.34 });
  for (const sx of [-44, 44]) {
    // #10 Self-Drilling Zinc Die-Cast Auger Drywall Anchor (Ø14 x 36 mm, 400 N pair)
    const anchor = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 2.2, 34, 16), augerAnchorMat);
    anchor.rotation.x = Math.PI / 2;
    anchor.position.set(sx, -12, -24);
    anchorsGroup.add(anchor);
    for (let t = -34; t <= -12; t += 4.5) {
      const thread = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.9, 8, 18), augerAnchorMat);
      thread.position.set(sx, -12, t);
      anchorsGroup.add(thread);
    }

    // #10 x 1-1/2" (M4.8 x 38 mm) Pan-Head 304SS Screw (flat clamping underside, never countersunk!)
    const screwShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.7, 36, 14), darkScrewMat);
    screwShaft.rotation.x = Math.PI / 2;
    screwShaft.position.set(sx, -12, 18);
    anchorsGroup.add(screwShaft);
    const panHead = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 2.6, 18), darkScrewMat);
    panHead.rotation.x = Math.PI / 2;
    panHead.position.set(sx, -12, 36.5);
    anchorsGroup.add(panHead);
  }
  anchorsGroup.visible = false;
  wallPlateGroup.add(anchorsGroup);
  root.add(wallPlateGroup);

  // 2. SHARP-90 OUTWARD-POINTING CANTILEVER BAR (112 mm W x 55 mm H x 260 mm OUTWARD PROJECTION ALONG +Z!)
  const armGroup = new THREE.Group();
  const armGeo = new THREE.BoxGeometry(112, 55, 260);
  armGeo.translate(0, 0, 130);

  const outerShell = new THREE.Mesh(armGeo, shellMat);
  outerShell.castShadow = true;
  outerShell.receiveShadow = true;
  armGroup.add(outerShell);

  const shellEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(armGeo, 22),
    new THREE.LineBasicMaterial({ color: '#0284c7', transparent: true, opacity: 0.55 })
  );
  shellEdges.visible = false;
  armGroup.add(shellEdges);

  // 100% Flat Flush Frosted RGBIC Light Diffuser Screen (Y = -26.8 mm, 96 mm W x 236 mm along +Z — zero protrusion!)
  const diffGeo = new THREE.BoxGeometry(96, 1.8, 236);
  diffGeo.translate(0, -26.8, 131);

  const uvAttr = diffGeo.attributes.uv;
  const posAttr = diffGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    uvAttr.setXY(i, (posAttr.getX(i) + 48) / 96, (posAttr.getZ(i) - 13) / 236);
  }
  uvAttr.needsUpdate = true;

  const diffTex = makeDiffuserTexture(options.lightMode || 'warm');
  const diffuserMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: diffTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: diffTex,
    emissiveIntensity: 1.45,
    roughness: 0.30,
    metalness: 0.0
  });
  const diffuserMesh = new THREE.Mesh(diffGeo, diffuserMat);
  armGroup.add(diffuserMesh);

  const downLight = new THREE.SpotLight('#ffe4b5', 45000, 560, Math.PI * 0.48, 0.75, 1.35);
  downLight.position.set(0, -30, 175);
  downLight.target.position.set(0, -210, 185);
  armGroup.add(downLight);
  armGroup.add(downLight.target);

  const wallWashLight = new THREE.PointLight('#ffe4b5', 11000, 380, 1.45);
  wallWashLight.position.set(0, -38, 62);
  armGroup.add(wallWashLight);

  // ZERO EXTERIOR BOTTOM MAGNET OR BLACK PUCK!
  // The 4 copper Hall-PID coils and permanent N52 upward safety ring magnet are 100% SEALED INSIDE the housing
  // above the continuous, smooth, flush frosted PMMA diffuser screen (acrylic mu_r = 1.00000 -> zero magnetic loss!).

  // Rear Wall-End 12V USB-C Power Port (cord offset to X=+46 flush on far-right rear wall Z=1.2 so from default 3/4 view it sits cleanly on the rear wall far right of the floating sneaker!)
  const rearPortRim = new THREE.Mesh(new RoundedBoxGeometry(12, 3, 5.5, 2, 2), steelMat);
  rearPortRim.position.set(46, -27.5, 8);
  armGroup.add(rearPortRim);

  const cordMat = new THREE.MeshStandardMaterial({
    color: options.finish === 'white' ? '#e7e4dc' : '#26272c',
    roughness: 0.6
  });
  const wallCord = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 390, 14), cordMat);
  wallCord.position.set(46, -222, 1.2);
  armGroup.add(wallCord);

  const trimDial = null;

  // 3. INTERNAL HARDWARE (4 Copper Hall-PID Coils, Central N52 Safety Ring, Rear PCBA, RGBIC Strip)
  const internalsGroup = new THREE.Group();
  const pcbMat = new THREE.MeshStandardMaterial({ color: '#0f5132', roughness: 0.42, metalness: 0.18 });
  const pcb = new THREE.Mesh(new RoundedBoxGeometry(86, 2.6, 104, 2, 4), pcbMat);
  pcb.position.set(0, -10, 76);
  internalsGroup.add(pcb);

  const chipMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.35, metalness: 0.3 });
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 16), chipMat);
  mcu.position.set(-14, -7.6, 84);
  internalsGroup.add(mcu);

  const bleShield = new THREE.Mesh(new THREE.BoxGeometry(18, 3.4, 24), steelMat);
  bleShield.position.set(22, -7.4, 62);
  internalsGroup.add(bleShield);

  const copperMat = new THREE.MeshStandardMaterial({
    map: makeCopperWindingsTexture(),
    color: '#e07a3c',
    metalness: 0.78,
    roughness: 0.25
  });
  const magnetNickelMat = new THREE.MeshStandardMaterial({ color: '#e4e4e7', metalness: 0.94, roughness: 0.16 });

  const coilBasePlate = new THREE.Mesh(new THREE.CylinderGeometry(45, 45, 3, 36), steelMat);
  coilBasePlate.position.set(0, 15, 198);
  internalsGroup.add(coilBasePlate);

  const safetyMagnetRing = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 15, 36), magnetNickelMat);
  safetyMagnetRing.position.set(0, 5, 198);
  internalsGroup.add(safetyMagnetRing);

  const ringCoreHole = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 15.6, 24), chipMat);
  ringCoreHole.position.set(0, 5, 198);
  internalsGroup.add(ringCoreHole);

  for (const [cx, cz] of [[0, -29], [0, 29], [-29, 0], [29, 0]]) {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 14.5, 29, 28), copperMat);
    coil.position.set(cx, 0, 198 + cz);
    internalsGroup.add(coil);

    const bobbinTop = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 15.5, 1.8, 28), chipMat);
    bobbinTop.position.set(cx, 14, 198 + cz);
    internalsGroup.add(bobbinTop);

    const bobbinBot = bobbinTop.clone();
    bobbinBot.position.y = -14;
    internalsGroup.add(bobbinBot);
  }

  for (const [hx, hz] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 4.2), chipMat);
    hall.position.set(hx, -18, 198 + hz);
    internalsGroup.add(hall);
  }

  // Silent 5V Brushless Micro Spin-Assist Blower (from real FS100/HCNT factory build — keeps shoe rotating 360°!)
  const fanHousing = new THREE.Mesh(new RoundedBoxGeometry(22, 7, 22, 2, 3), chipMat);
  fanHousing.position.set(32, -15, 232);
  internalsGroup.add(fanHousing);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 7.4, 20), steelMat);
  fanHub.position.set(32, -15, 232);
  internalsGroup.add(fanHub);

  const ledDotMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
  for (let z = 24; z <= 240; z += 24) {
    for (const lx of [-43, 43]) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 3.2), ledDotMat);
      led.position.set(lx, -22, z);
      internalsGroup.add(led);
    }
  }

  armGroup.add(internalsGroup);
  root.add(armGroup);

  // 4. MAGNETIC FLUX RINGS ACROSS THE MID-AIR LEVITATION GAP (Z = 198 mm)
  const fluxGroup = new THREE.Group();
  fluxGroup.position.set(0, -44, 198);
  const fluxRings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(17 + i * 5.5, 0.7, 10, 36),
      new THREE.MeshBasicMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.55 - i * 0.12 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 8 - i * 8;
    fluxGroup.add(ring);
    fluxRings.push(ring);
  }
  fluxGroup.visible = false;
  root.add(fluxGroup);

  // 5. FLOATING V4 SNAP-STACK™ CARRIER + SWITCHABLE PAYLOADS (100% HIDDEN INSIDE THE ITEM!)
  const floatAnchor = new THREE.Group();
  floatAnchor.position.set(0, -50, 198);

  const carrierStackGroup = new THREE.Group();
  const cupBase = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 16, 5.5, 32),
    new THREE.MeshStandardMaterial({ color: '#d4d4d8', roughness: 0.25, metalness: 0.88 })
  );
  cupBase.position.set(0, -18, 0); // Pinned against the inner back heel roof of the 90-degree vertical sneaker!
  carrierStackGroup.add(cupBase);

  const stackedDiscs = [];
  for (let d = 0; d < 4; d++) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 3.0, 28), magnetNickelMat);
    disc.position.set(0, -14.0 + d * 3.2, 0);
    carrierStackGroup.add(disc);
    stackedDiscs.push(disc);
  }
  floatAnchor.add(carrierStackGroup);

  const sneakerPayload = buildSleekSneakerGroup();
  const plushiePayload = buildPlushieGroup();
  const photoPayload = buildPhotoFrameGroup();
  floatAnchor.add(sneakerPayload);
  floatAnchor.add(plushiePayload);
  floatAnchor.add(photoPayload);
  root.add(floatAnchor);

  // 6. EXPLODED V4 6-MAGNET KIT + REMOTE DISPLAY
  const explodedKitDisplay = new THREE.Group();
  explodedKitDisplay.position.set(0, -195, 190);
  explodedKitDisplay.visible = false;

  const spareDisc = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 3.5, 28), magnetNickelMat);
  spareDisc.position.set(-64, 0, 0);
  explodedKitDisplay.add(spareDisc);

  const microClip = new THREE.Mesh(new RoundedBoxGeometry(16, 12, 16, 2, 3), new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.6 }));
  microClip.position.set(-34, 0, 0);
  explodedKitDisplay.add(microClip);

  for (let w = 0; w < 2; w++) {
    const washer = new THREE.Mesh(new THREE.TorusGeometry(13, 3.2, 12, 28), steelMat);
    washer.rotation.x = Math.PI / 2;
    washer.position.set(0 + w * 32, 0, 0);
    explodedKitDisplay.add(washer);
  }

  const remoteBody = new THREE.Mesh(
    new RoundedBoxGeometry(30, 6, 102, 2, 5),
    new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.4, metalness: 0.15 })
  );
  remoteBody.position.set(74, 0, 0);
  explodedKitDisplay.add(remoteBody);
  const remoteRing = new THREE.Mesh(new THREE.TorusGeometry(8, 1.3, 10, 24), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
  remoteRing.rotation.x = Math.PI / 2;
  remoteRing.position.set(74, 3.4, -18);
  explodedKitDisplay.add(remoteRing);

  root.add(explodedKitDisplay);

  return {
    root,
    wallPlateGroup,
    peelLinersGroup,
    anchorsGroup,
    armGroup,
    outerShell,
    shellMat,
    backplateMat,
    cordMat,
    wallCord,
    shellEdges,
    diffuserMesh,
    diffuserMat,
    downLight,
    wallWashLight,
    trimDial,
    internalsGroup,
    fluxGroup,
    fluxRings,
    floatAnchor,
    carrierStackGroup,
    cupBase,
    stackedDiscs,
    sneakerPayload,
    plushiePayload,
    photoPayload,
    explodedKitDisplay
  };
}

export function mountPheeloa3DViewer(container, initOptions = {}) {
  if (!container) return null;

  const WEIGHT_TIERS = {
    tier1: { id: 'tier1', payload: 'plushie', discs: 1, micro: false, grams: 110, lbs: '0.24', defaultGapMm: 23.2, label: '110g Plushie (1 Disc · 45–160g)', shortRule: '1× Ø22×3mm N52 Disc in Recessed Inner Cup (45–160g tier)' },
    tier2: { id: 'tier2', payload: 'photo', discs: 2, micro: false, grams: 222, lbs: '0.49', defaultGapMm: 22.2, label: '222g 4×6 Photo / Watch (2 Discs · 160–300g)', shortRule: '2× Stacked Ø22×3mm N52 Discs inside top slot / watch loop (160–300g tier)' },
    tier3: { id: 'tier3', payload: 'sneaker', discs: 3, micro: false, grams: 460, lbs: '1.01', defaultGapMm: 21.0, label: '460g Sneaker (3 Discs · 300–540g)', shortRule: '3× Stacked Ø22×3mm N52 Discs in Recessed Cup inside heel roof (300–540g tier)' },
    tier4: { id: 'tier4', payload: 'sneaker', discs: 4, micro: false, grams: 680, lbs: '1.50', defaultGapMm: 19.8, label: '680g Size 14 High-Top (4 Discs · 540–779g)', shortRule: '4× Stacked Ø22×3mm N52 Discs in Recessed Cup inside heel roof (540–779g tier)' }
  };

  const initialPayload = initOptions.payload || 'sneaker';
  const initialTier = initialPayload === 'plushie' ? 'tier1' : (initialPayload === 'photo' ? 'tier2' : 'tier3');

  const state = {
    finish: initOptions.finish || 'black',
    viewMode: initOptions.viewMode || 'float',
    payload: initialPayload,
    weightTier: initOptions.weightTier || initialTier,
    activeDiscs: WEIGHT_TIERS[initOptions.weightTier || initialTier]?.discs ?? 3,
    airGapMm: WEIGHT_TIERS[initOptions.weightTier || initialTier]?.defaultGapMm ?? 20.8,
    peekUntilMs: 0,
    lightMode: initOptions.lightMode || 'warm',
    powerOffCatch: Boolean(initOptions.powerOffCatch),
    spinning: initOptions.spinning !== undefined ? Boolean(initOptions.spinning) : true,
    studioClean: Boolean(initOptions.studioClean)
  };

  container.innerHTML = '';
  container.style.position = 'relative';

  const isMobileScreen = typeof window !== 'undefined' && window.innerWidth < 768;
  const defaultHeight = initOptions.heightPx || (isMobileScreen ? 360 : 500);
  const stageWrap = document.createElement('div');
  stageWrap.className = 'phl3d-stage';
  stageWrap.style.cssText = 'position:relative;width:100%;height:' + defaultHeight + 'px;border-radius:' + (state.studioClean ? '0' : '16px') + ';overflow:hidden;background:#e4dfd5;touch-action:pan-y;';
  container.appendChild(stageWrap);

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stageWrap.clientWidth || 800, stageWrap.clientHeight || 500);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  stageWrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cbc3b5');

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(35, (stageWrap.clientWidth || 800) / (stageWrap.clientHeight || 500), 5, 5000);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enableZoom = !isMobileScreen;
  controls.minDistance = 320;
  controls.maxDistance = 1550;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.minAzimuthAngle = -Math.PI * 0.48;
  controls.maxAzimuthAngle = Math.PI * 0.48;

  const hemi = new THREE.HemisphereLight('#fffdf9', '#aba293', 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff8eb', 1.45);
  keyLight.position.set(380, 340, 480);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 60;
  keyLight.shadow.camera.far = 1600;
  keyLight.shadow.camera.left = -500;
  keyLight.shadow.camera.right = 500;
  keyLight.shadow.camera.top = 420;
  keyLight.shadow.camera.bottom = -460;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#e0f2fe', 0.55);
  rimLight.position.set(-380, 120, 360);
  scene.add(rimLight);

  // Architectural Textured Wall Plane at Z = 0 (with vertical panel reveal lines!)
  const wallPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1600),
    new THREE.MeshStandardMaterial({ map: makePlasterWallTexture(), roughness: 0.90, metalness: 0.0 })
  );
  wallPlane.position.set(0, -60, -0.5);
  wallPlane.receiveShadow = true;
  scene.add(wallPlane);

  // Warm Oak Credenza / Console Shelf far below (Y = -365 mm) so the full 250 mm vertical sneaker hangs with generous space above the oak shelf!
  const credenza = new THREE.Mesh(
    new RoundedBoxGeometry(920, 34, 340, 3, 6),
    new THREE.MeshStandardMaterial({ map: makeOakWoodTexture(), roughness: 0.62, metalness: 0.02 })
  );
  credenza.position.set(0, -375, 170);
  credenza.receiveShadow = true;
  scene.add(credenza);

  // Side Wall-Clearance Sweep Indicator (Z = 198, radius = 152 mm spinning sneaker envelope, leaving 46 mm wall gap!)
  const clearanceRulerGroup = new THREE.Group();
  const spinCircle = new THREE.Mesh(
    new THREE.RingGeometry(148, 153, 64),
    new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  spinCircle.rotation.x = Math.PI / 2;
  spinCircle.position.set(0, -172, 198);
  clearanceRulerGroup.add(spinCircle);

  const wallSafeBand = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 45),
    new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide, transparent: true, opacity: 0.25 })
  );
  wallSafeBand.rotation.x = Math.PI / 2;
  wallSafeBand.position.set(0, -172, 22.5);
  clearanceRulerGroup.add(wallSafeBand);
  clearanceRulerGroup.visible = false;
  scene.add(clearanceRulerGroup);

  const primaryUnit = buildSinglePheeloaAssembly({ finish: 'black', lightMode: state.lightMode });
  scene.add(primaryUnit.root);

  const secondaryUnit = buildSinglePheeloaAssembly({ finish: 'white', lightMode: 'warm' });
  secondaryUnit.root.position.set(175, 0, 0);
  secondaryUnit.root.visible = false;
  scene.add(secondaryUnit.root);

  let hudBadge = null;
  let controlsBar = null;
  if (!state.studioClean) {
    hudBadge = document.createElement('div');
    hudBadge.style.cssText = 'position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none;flex-wrap:wrap;z-index:3;';
    stageWrap.appendChild(hudBadge);

    const dragHint = document.createElement('div');
    dragHint.style.cssText = 'position:absolute;bottom:10px;right:12px;background:rgba(20,20,24,0.74);color:#fff;font-size:11.5px;padding:4px 10px;border-radius:999px;pointer-events:none;backdrop-filter:blur(6px);';
    dragHint.textContent = 'Drag to rotate 360° · Scroll to zoom';
    stageWrap.appendChild(dragHint);

    controlsBar = document.createElement('div');
    controlsBar.className = 'phl3d-controls';
    controlsBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center;justify-content:space-between;';
    container.appendChild(controlsBar);
  }

  function applyUnitAppearance(unit, finish, lightMode, payloadType, viewMode, powerOffCatch) {
    const isWhite = finish === 'white';
    unit.shellMat.color.set(isWhite ? '#f4f3ef' : '#18191d');
    unit.shellMat.metalness = isWhite ? 0.04 : 0.14;
    unit.backplateMat.color.set(isWhite ? '#e2dfd7' : '#24262d');
    unit.cordMat.color.set(isWhite ? '#e7e4dc' : '#25262b');

    const isXray = viewMode === 'xray';
    const isExploded = viewMode === 'exploded';
    const isWorkshop = viewMode === 'workshop';
    const showInternals = isXray || isExploded || isWorkshop;

    unit.shellMat.transparent = true;
    unit.shellMat.opacity = isXray ? 0.16 : (isWorkshop ? 0.22 : (isExploded ? 0.28 : 1.0));
    unit.shellMat.depthWrite = !showInternals;
    unit.shellMat.needsUpdate = true;
    unit.shellEdges.visible = showInternals;
    unit.internalsGroup.visible = showInternals;
    unit.fluxGroup.visible = (isXray || isWorkshop || viewMode === 'clearance') && !powerOffCatch;

    // Workshop mode separates every internal build layer vertically so anyone can see how it is built & sealed inside!
    unit.wallPlateGroup.position.z = isExploded ? 34 : (isWorkshop ? -24 : 0);
    unit.peelLinersGroup.visible = isExploded || isWorkshop;
    unit.anchorsGroup.visible = isExploded || isWorkshop;
    unit.armGroup.position.z = isExploded ? 115 : 0;
    unit.outerShell.position.y = isWorkshop ? 72 : (isExploded ? 48 : 0);
    unit.internalsGroup.position.y = isWorkshop ? 14 : 0;
    unit.diffuserMesh.position.y = isWorkshop ? -26 : 0;
    unit.wallCord.visible = !(isExploded || isWorkshop);
    unit.explodedKitDisplay.visible = isExploded;

    const newTex = makeDiffuserTexture(lightMode);
    if (unit.diffuserMat.map) unit.diffuserMat.map.dispose();
    unit.diffuserMat.map = newTex;
    unit.diffuserMat.emissiveMap = newTex;
    unit.diffuserMat.emissiveIntensity = powerOffCatch ? 0.06 : 1.45;
    unit.diffuserMat.needsUpdate = true;

    const lightHex = lightMode === 'rgbic' ? '#a855f7' : (lightMode === 'sunset' ? '#fb923c' : (lightMode === 'pure' ? '#f8fafc' : '#ffd89b'));
    unit.downLight.color.set(lightHex);
    unit.wallWashLight.color.set(lightHex);
    unit.downLight.intensity = powerOffCatch ? 0 : 45000;
    unit.wallWashLight.intensity = powerOffCatch ? 0 : 11000;

    unit.sneakerPayload.visible = !isExploded && payloadType === 'sneaker';
    unit.plushiePayload.visible = !isExploded && payloadType === 'plushie';
    unit.photoPayload.visible = !isExploded && payloadType === 'photo';

    // Show hidden magnet inside the item during X-Ray, Workshop, OR for 3s right after switching magnet strength tiers!
    const isPeeking = performance.now() < state.peekUntilMs;
    const revealHiddenMagnet = isXray || isWorkshop || isPeeking;
    unit.fluxGroup.visible = (isXray || isWorkshop || viewMode === 'clearance' || isPeeking) && !powerOffCatch;

    for (const grp of [unit.sneakerPayload, unit.plushiePayload]) {
      const mats = grp.userData?.xrayMats || [];
      for (const m of mats) {
        m.transparent = revealHiddenMagnet;
        m.opacity = revealHiddenMagnet ? 0.30 : 1.0;
        m.depthWrite = !revealHiddenMagnet;
        m.needsUpdate = true;
      }
    }

    // Scale sneaker slightly for low-top (tier2) vs mid-top (tier3) vs Size 14 High-Top (tier4)
    if (payloadType === 'sneaker') {
      const sScale = state.activeDiscs <= 2 ? 0.91 : (state.activeDiscs >= 4 ? 1.06 : 1.0);
      unit.sneakerPayload.scale.setScalar(sScale);
    }

    const activeDiscs = Math.max(1, Math.min(4, state.activeDiscs || 3));
    unit.carrierStackGroup.visible = isExploded || (payloadType === 'sneaker' && revealHiddenMagnet);
    unit.cupBase.position.x = 0;
    unit.cupBase.position.y = isExploded ? -36 : -18;
    unit.stackedDiscs.forEach((d, idx) => {
      d.position.x = 0;
      d.visible = isExploded ? true : (idx < Math.max(1, activeDiscs));
      d.position.y = isExploded ? (10 - idx * 11) : (-14.0 + idx * 3.2);
    });

    if (unit.trimDial) {
      unit.trimDial.rotation.x = ((24.0 - state.airGapMm) / 4.5) * Math.PI * 1.4;
    }

    // Scale magnetic flux ring glow with magnet stack count + tighter air gap
    const pullFactor = (0.65 + activeDiscs * 0.22) * Math.pow(22.0 / Math.max(19.5, state.airGapMm), 2);
    unit.fluxRings.forEach((r, idx) => {
      r.material.opacity = Math.min(0.92, (0.38 - idx * 0.08) * pullFactor);
    });

    unit.floatAnchor.position.z = 198 + (isExploded ? 115 : 0);
  }

  function syncState(skipControlsRebuild = false) {
    const isDuo = state.finish === 'duo';
    primaryUnit.root.position.x = isDuo ? -155 : 0;
    secondaryUnit.root.visible = isDuo;

    applyUnitAppearance(
      primaryUnit,
      isDuo ? 'black' : state.finish,
      state.lightMode,
      state.payload,
      state.viewMode,
      state.powerOffCatch
    );

    if (isDuo) {
      applyUnitAppearance(
        secondaryUnit,
        'white',
        'warm',
        state.payload === 'sneaker' ? 'plushie' : 'photo',
        state.viewMode,
        state.powerOffCatch
      );
      secondaryUnit.root.position.x = 155;
    }

    clearanceRulerGroup.visible = state.viewMode === 'clearance';

    if (hudBadge) {
      const modeText = {
        float: 'Smooth Flush Bottom Light Screen (Zero Exterior Magnet) · Coils & N52 Magnet Sealed Inside',
        xray: 'X-Ray Inside: Coils + Safety Ring Magnet Sealed Above Flush Lens · Item Magnet Hidden Inside',
        workshop: 'Workshop Build Layers: Top Shell → PCB + 4 Coils + N52 Ring → Solid Frosted Bottom Lens',
        exploded: 'Hardware Kit: 4× Dry 3M VHB Strips + 2× #10 M4.8×38 Screws & Zinc Auger Anchors (400 N Pair) + Recessed Cup + 6× N52 Discs',
        clearance: 'Side Wall-Clearance: 260 mm Outward Bar (198 mm Coil Center) Gives +46 mm Spin Gap'
      }[state.viewMode];

      const tierObj = WEIGHT_TIERS[state.weightTier] || WEIGHT_TIERS.tier3;
      const gapRatio = Math.pow(tierObj.defaultGapMm / state.airGapMm, 4);
      const tunedGrams = Math.round(Math.min(779, Math.max(45, tierObj.grams * Math.pow(gapRatio, 0.35))));
      const tunedLbs = (tunedGrams / 453.592).toFixed(2);
      const stackText = `${tierObj.shortRule} · Auto-Zero Equilibrium: ${state.airGapMm.toFixed(1)} mm air gap → Balanced for ~${tunedGrams}g (${tunedLbs} lb) at ~0W coil heat`;

      hudBadge.innerHTML = `
        <div style="background:rgba(20,20,24,0.86);color:#fff;padding:7px 12px;border-radius:10px;font-size:${isMobileScreen ? '11px' : '12px'};line-height:1.42;backdrop-filter:blur(8px);max-width:670px;">
          <div style="font-weight:700;color:#fbbf24;">3D Interactive CAD &middot; ${modeText}</div>
          <div style="color:#e5e7eb;font-size:${isMobileScreen ? '10.5px' : '11.5px'};">${state.powerOffCatch ? '⚡ POWER-OFF TEST: Internal N52 magnet pulls item gently UP against the smooth flush bottom lens (never falls)!' : stackText}</div>
        </div>
      `;
    }

    if (controlsBar && !skipControlsRebuild) {
      const pill = (group, val, label, active, accent = false) =>
        `<button type="button" data-3d-grp="${group}" data-3d-val="${val}" style="padding:7px 11px;min-height:36px;border-radius:8px;border:1px solid ${active ? (accent ? '#dc2626' : '#141414') : '#d6d3cd'};background:${active ? (accent ? '#dc2626' : '#141414') : '#ffffff'};color:${active ? '#ffffff' : '#1f2937'};font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">${label}</button>`;

      controlsBar.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;width:100%;">
          <span style="font-size:11.5px;font-weight:700;color:#57534e;margin-right:2px;">HOW IT WORKS:</span>
          ${pill('viewMode', 'float', '1. Live Wall Float', state.viewMode === 'float')}
          ${pill('viewMode', 'xray', '2. Inside X-Ray', state.viewMode === 'xray')}
          ${pill('viewMode', 'workshop', '3. Build Workshop (Layers)', state.viewMode === 'workshop')}
          ${pill('viewMode', 'exploded', '4. Mount & 6 Magnets', state.viewMode === 'exploded')}
          ${pill('viewMode', 'clearance', '5. Spin Clearance', state.viewMode === 'clearance')}
          ${pill('powerOffCatch', 'toggle', state.powerOffCatch ? '⚡ Restore Power (Float)' : '⚡ Test Power-Off Catch', state.powerOffCatch, true)}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;width:100%;background:rgba(255,255,255,0.72);border:1px solid #d6d3cd;border-radius:10px;padding:7px 10px;">
          <span style="font-size:11.5px;font-weight:800;color:#b45309;margin-right:2px;">UNIFIED 1–4 DISC LADDER (45g–779g):</span>
          ${pill('weightTier', 'tier1', '1 Disc: Plush 110g (45–160g)', state.weightTier === 'tier1')}
          ${pill('weightTier', 'tier2', '2 Discs: Photo/Watch 222g (160–300g)', state.weightTier === 'tier2')}
          ${pill('weightTier', 'tier3', '3 Discs: Sneaker 460g (300–540g)', state.weightTier === 'tier3')}
          ${pill('weightTier', 'tier4', '4 Discs: High-Top 680g (540–779g)', state.weightTier === 'tier4')}
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;color:#1f2937;margin-left:auto;">
            <span>Auto-Zero Air Gap (<span id="phl3dGapLbl">${state.airGapMm.toFixed(1)}</span> mm):</span>
            <input id="phl3dGapDial" type="range" min="19.5" max="24.0" step="0.1" value="${state.airGapMm}" style="width:110px;accent-color:#b45309;cursor:pointer;" title="STM32 Auto-Zero equilibrium air gap: 19.5mm = closer/stronger pull, 24.0mm = lower/gentler pull">
          </label>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          ${pill('finish', 'black', 'Matte Black', state.finish === 'black')}
          ${pill('finish', 'white', 'Matte White', state.finish === 'white')}
          ${pill('finish', 'duo', 'Black + White Pair', state.finish === 'duo')}
          <span style="color:#d6d3cd;">|</span>
          ${pill('lightMode', 'warm', 'Warm 3000K', state.lightMode === 'warm')}
          ${pill('lightMode', 'rgbic', 'RGBIC Glow', state.lightMode === 'rgbic')}
        </div>
      `;

      controlsBar.querySelectorAll('[data-3d-grp]').forEach(btn => {
        btn.addEventListener('click', () => {
          const grp = btn.getAttribute('data-3d-grp');
          const val = btn.getAttribute('data-3d-val');
          if (grp === 'powerOffCatch') {
            state.powerOffCatch = !state.powerOffCatch;
          } else if (grp === 'weightTier') {
            const tier = WEIGHT_TIERS[val] || WEIGHT_TIERS.tier3;
            state.weightTier = tier.id;
            state.payload = tier.payload;
            state.activeDiscs = tier.discs;
            state.airGapMm = tier.defaultGapMm;
            state.powerOffCatch = false;
            // Briefly X-ray peek inside the item for 3.2 seconds so the user sees the hidden coin stack change live!
            state.peekUntilMs = performance.now() + 3200;
            setTimeout(() => syncState(), 3250);
          } else {
            state[grp] = val;
            if (grp === 'payload') {
              const autoTier = val === 'plushie' ? WEIGHT_TIERS.tier1 : (val === 'photo' ? WEIGHT_TIERS.tier2 : WEIGHT_TIERS.tier3);
              state.weightTier = autoTier.id;
              state.activeDiscs = autoTier.discs;
              state.airGapMm = autoTier.defaultGapMm;
            }
            if (grp === 'viewMode') setCameraForMode(val, state.finish === 'duo');
            else if (grp === 'finish') setCameraForMode(state.viewMode, val === 'duo');
          }
          syncState();
        });
      });

      const gapInp = controlsBar.querySelector('#phl3dGapDial');
      if (gapInp) {
        gapInp.addEventListener('input', (e) => {
          state.airGapMm = Number(e.target.value) || 21.0;
          state.powerOffCatch = false;
          const lbl = controlsBar.querySelector('#phl3dGapLbl');
          if (lbl) lbl.textContent = state.airGapMm.toFixed(1);
          syncState(true);
        });
      }
    }
  }

  function setCameraForMode(mode, isDuo = false) {
    if (isDuo) {
      camera.position.set(190, -145, 1080);
      controls.target.set(0, -78, 130);
    } else if (mode === 'clearance') {
      camera.position.set(690, -82, 140);
      controls.target.set(0, -84, 140);
    } else if (mode === 'workshop') {
      camera.position.set(540, 125, 595);
      controls.target.set(0, -32, 155);
    } else if (mode === 'exploded') {
      camera.position.set(520, 95, 620);
      controls.target.set(0, -68, 185);
    } else if (mode === 'xray') {
      camera.position.set(440, 155, 535);
      controls.target.set(0, -58, 150);
    } else {
      // Camera below bar (-148) looking slightly UP at (-72) so full smooth glowing underside screen (ZERO bottom magnet!) + wall mount + float gap all show!
      camera.position.set(530, -165, 670);
      controls.target.set(0, -135, 145);
    }
    controls.update();
  }

  function applyPreset(presetName) {
    state.powerOffCatch = false;
    state.spinning = false;
    primaryUnit.floatAnchor.position.y = -50;
    secondaryUnit.floatAnchor.position.y = -50;
    primaryUnit.floatAnchor.rotation.y = 0.42;
    secondaryUnit.floatAnchor.rotation.y = -0.25;

    if (presetName === 'hero-black') {
      state.finish = 'black';
      state.viewMode = 'float';
      state.payload = 'sneaker';
      state.lightMode = 'warm';
      camera.position.set(530, -165, 670);
      controls.target.set(0, -135, 145);
      primaryUnit.floatAnchor.rotation.y = 0.45;
    } else if (presetName === 'workshop-layers') {
      state.finish = 'black';
      state.viewMode = 'workshop';
      state.payload = 'sneaker';
      state.lightMode = 'warm';
      camera.position.set(540, 125, 595);
      controls.target.set(0, -32, 155);
      primaryUnit.floatAnchor.rotation.y = 0.35;
    } else if (presetName === 'hero-rgbic') {
      state.finish = 'black';
      state.viewMode = 'float';
      state.payload = 'sneaker';
      state.lightMode = 'rgbic';
      camera.position.set(455, -155, 575);
      controls.target.set(0, -74, 140);
      primaryUnit.floatAnchor.rotation.y = 0.48;
    } else if (presetName === 'xray-cutaway') {
      state.finish = 'black';
      state.viewMode = 'xray';
      state.payload = 'sneaker';
      state.lightMode = 'warm';
      camera.position.set(440, 155, 535);
      controls.target.set(0, -58, 150);
      primaryUnit.floatAnchor.rotation.y = 0.35;
    } else if (presetName === 'exploded-kit') {
      state.finish = 'black';
      state.viewMode = 'exploded';
      state.payload = 'sneaker';
      state.lightMode = 'warm';
      camera.position.set(520, 95, 620);
      controls.target.set(0, -68, 185);
    } else if (presetName === 'duo-black-white') {
      state.finish = 'duo';
      state.viewMode = 'float';
      state.payload = 'sneaker';
      state.lightMode = 'sunset';
      camera.position.set(190, -145, 1080);
      controls.target.set(0, -78, 130);
      primaryUnit.floatAnchor.rotation.y = 0.32;
      secondaryUnit.floatAnchor.rotation.y = -0.18;
    } else if (presetName === 'white-family-photo') {
      state.finish = 'white';
      state.viewMode = 'float';
      state.payload = 'photo';
      state.lightMode = 'warm';
      camera.position.set(430, -135, 545);
      controls.target.set(0, -68, 145);
      primaryUnit.floatAnchor.rotation.y = -0.32;
    } else if (presetName === 'side-clearance') {
      state.finish = 'black';
      state.viewMode = 'clearance';
      state.payload = 'sneaker';
      state.lightMode = 'warm';
      camera.position.set(690, -82, 140);
      controls.target.set(0, -84, 138);
      primaryUnit.floatAnchor.rotation.y = -Math.PI / 2;
    }
    syncState();
    controls.update();
    renderer.render(scene, camera);
  }

  setCameraForMode(state.viewMode, state.finish === 'duo');
  syncState();
  if (initOptions.preset) {
    applyPreset(initOptions.preset);
  }

  let rafId = 0;
  let t0 = performance.now();
  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - t0) / 1000);
    t0 = now;

    const gapOffsetMm = (state.airGapMm - 21.0) * 2.2;
    const baseFloatY = state.viewMode === 'workshop' ? -88 : (-55 - gapOffsetMm);
    const targetY = state.powerOffCatch
      ? -25.0
      : (baseFloatY + (state.spinning ? Math.sin(now * 0.0022) * 2.5 : 0));

    for (const unit of [primaryUnit, secondaryUnit]) {
      if (state.spinning || state.powerOffCatch) {
        unit.floatAnchor.position.y += (targetY - unit.floatAnchor.position.y) * Math.min(1, dt * 10);
      }
      // Gentle 3/4 side-profile sway (instead of full 360° spin to rear-back angle) so laces, sculpted sole, and vertical silhouette stay unmistakably clear!
      if (state.spinning && !state.powerOffCatch) {
        unit.floatAnchor.rotation.y = 0.35 + Math.sin(now * 0.0014) * 0.42;
      }
      unit.fluxRings.forEach((r, idx) => {
        const pulse = 1 + Math.sin(now * 0.004 - idx * 0.9) * 0.08;
        r.scale.set(pulse, pulse, 1);
      });
    }

    controls.update();
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(tick);

  const onResize = () => {
    const w = stageWrap.clientWidth || 800;
    const h = stageWrap.clientHeight || 500;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  return {
    state,
    applyPreset,
    setFinish(f) {
      state.finish = f;
      syncState();
    },
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    }
  };
}
