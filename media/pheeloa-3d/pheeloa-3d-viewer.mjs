import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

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

  // Subtle limewash plaster micro-grain
  for (let i = 0; i < 6500; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 1024;
    const y = (Math.sin(i * 78.233) * 19341.1234 % 1 + 1) % 1 * 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(90,80,65,0.045)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Architectural vertical panel reveal lines so wall plane orientation is 100% unmistakable
  ctx.strokeStyle = 'rgba(110, 100, 86, 0.22)';
  ctx.lineWidth = 2;
  for (const vx of [170, 512, 854]) {
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx, 1024);
    ctx.stroke();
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
  // Smooth anatomical lofted 3D high-top sneaker (265 mm outsole length)
  // Local Y = -18 is the floating magnet carrier cup tucked DEEP INSIDE the hollow ankle collar (100% hidden, ZERO exterior magnet, ZERO glue!),
  // and the highest cuff rim sits at Y = -6 mm so when floatAnchor is at Y = -56 mm,
  // there is an unmistakable ~28 mm pure empty air gap below the smooth flush Y = -27.5 mm light screen!
  const pivot = new THREE.Group();
  const shoe = new THREE.Group();

  const whiteRubber = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55, metalness: 0.02 });
  const redOutsole = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.62, metalness: 0.04 });
  const redLeather = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.36, metalness: 0.05 });
  const blackLeather = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.40, metalness: 0.05 });
  const collarBlackMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.40, metalness: 0.05 });
  const collarRedMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.36, metalness: 0.05 });
  const whiteLeather = new THREE.MeshStandardMaterial({ color: '#f4f4f5', roughness: 0.42, metalness: 0.03 });
  const darkLining = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.9 });

  // Ergonomic sneaker footprint curve in 2D (x: -115 heel .. +138 toe = 253 mm)
  const makeFootShape = (inset = 0) => {
    const s = new THREE.Shape();
    const h = 41 - inset;
    const wFore = 46 - inset;
    s.moveTo(-112 + inset, -h * 0.78);
    s.bezierCurveTo(-60, -h * 0.85, -10, -wFore * 0.92, 42, -wFore);
    s.bezierCurveTo(96, -wFore, 134 - inset, -wFore * 0.55, 138 - inset, 0);
    s.bezierCurveTo(134 - inset, wFore * 0.55, 96, wFore, 42, wFore);
    s.bezierCurveTo(-10, wFore * 0.92, -60, h * 0.85, -112 + inset, h * 0.78);
    s.bezierCurveTo(-124 + inset, h * 0.35, -124 + inset, -h * 0.35, -112 + inset, -h * 0.78);
    return s;
  };

  // Outsole (treaded crimson)
  const outGeo = new THREE.ExtrudeGeometry(makeFootShape(0), { depth: 6, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.2, bevelSegments: 3, curveSegments: 24 });
  outGeo.rotateX(Math.PI / 2);
  const outsole = new THREE.Mesh(outGeo, redOutsole);
  outsole.position.y = -104;
  outsole.castShadow = true;
  shoe.add(outsole);

  // Midsole (crisp white cup sole)
  const midGeo = new THREE.ExtrudeGeometry(makeFootShape(1), { depth: 16, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.2, bevelSegments: 3, curveSegments: 24 });
  midGeo.rotateX(Math.PI / 2);
  const midsole = new THREE.Mesh(midGeo, whiteRubber);
  midsole.position.y = -88;
  midsole.castShadow = true;
  shoe.add(midsole);

  // Smooth contoured forefoot & toe vamp using stretched spheres/capsules (organic shoe curvature, zero boxy blocks!)
  const toeMudguard = new THREE.Mesh(new THREE.SphereGeometry(46, 32, 20), redLeather);
  toeMudguard.scale.set(1.58, 0.50, 0.97);
  toeMudguard.position.set(76, -84, 0);
  toeMudguard.castShadow = true;
  shoe.add(toeMudguard);

  const whiteToeBox = new THREE.Mesh(new THREE.SphereGeometry(42, 32, 20), whiteLeather);
  whiteToeBox.scale.set(1.45, 0.52, 0.89);
  whiteToeBox.position.set(62, -79, 0);
  shoe.add(whiteToeBox);

  // Midfoot sloped instep capsule connecting forefoot smoothly up to high-top ankle collar (zero flat endcaps!)
  const instep = new THREE.Mesh(new THREE.CapsuleGeometry(36, 54, 16, 28), whiteLeather);
  instep.rotation.z = -1.02;
  instep.scale.set(0.96, 1.0, 0.88);
  instep.position.set(8, -66, 0);
  instep.castShadow = true;
  shoe.add(instep);

  // Black midfoot quarter overlay & eyestay saddle
  const quarterBlack = new THREE.Mesh(new THREE.CapsuleGeometry(36.5, 32, 16, 28), blackLeather);
  quarterBlack.rotation.z = -0.88;
  quarterBlack.scale.set(0.94, 1.0, 0.91);
  quarterBlack.position.set(-14, -60, 0);
  shoe.add(quarterBlack);

  // Sculpted Heel Counter (Crimson Red)
  const heelCup = new THREE.Mesh(new THREE.CylinderGeometry(40, 42, 54, 28), redLeather);
  heelCup.scale.set(1.12, 1.0, 0.88);
  heelCup.position.set(-74, -64, 0);
  heelCup.castShadow = true;
  shoe.add(heelCup);

  // High-Top Ankle Collar (Black + Crimson Wing Band, turns semi-translucent in X-Ray/Workshop so you see the hidden magnet inside!)
  const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(38, 41, 46, 28), collarBlackMat);
  ankleCollar.scale.set(1.14, 1.0, 0.86);
  ankleCollar.rotation.z = -0.08;
  ankleCollar.position.set(-66, -28, 0);
  ankleCollar.castShadow = true;
  shoe.add(ankleCollar);

  const crimsonCollarWrap = new THREE.Mesh(new THREE.CylinderGeometry(39.2, 39.8, 19, 28), collarRedMat);
  crimsonCollarWrap.scale.set(1.14, 1.0, 0.86);
  crimsonCollarWrap.rotation.z = -0.08;
  crimsonCollarWrap.position.set(-66, -21, 0);
  shoe.add(crimsonCollarWrap);

  const paddedRim = new THREE.Mesh(new THREE.TorusGeometry(35, 4.2, 14, 32), collarBlackMat);
  paddedRim.rotation.x = Math.PI / 2;
  paddedRim.rotation.y = -0.08;
  paddedRim.scale.set(1.14, 0.86, 1.0);
  paddedRim.position.set(-65, -6, 0);
  shoe.add(paddedRim);

  const hollowOpening = new THREE.Mesh(new THREE.CylinderGeometry(33, 31, 14, 24), darkLining);
  hollowOpening.scale.set(1.1, 1.0, 0.82);
  hollowOpening.position.set(-65, -10, 0);
  shoe.add(hollowOpening);

  // Crisp White Laces across the instep
  for (let i = 0; i < 6; i++) {
    const lace = new THREE.Mesh(new RoundedBoxGeometry(8, 4.2, 54 - i * 1.2, 2, 2), whiteRubber);
    lace.position.set(-34 + i * 15, -24 - i * 8.6, 0);
    lace.rotation.z = -0.62;
    shoe.add(lace);
  }

  // Sleek side athletic stripe accent (original IP-clean wing line)
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new RoundedBoxGeometry(68, 8, 3, 2, 3), blackLeather);
    stripe.position.set(-22, -62, side * 39.5);
    stripe.rotation.z = 0.24;
    shoe.add(stripe);
  }

  // Align the hollow ankle collar (-65) closer to X=0 magnetic axis while letting the shoe balance dynamically (-6 deg tilt)
  shoe.position.set(42, -6, 0);
  shoe.rotation.z = -0.09;
  pivot.add(shoe);
  pivot.userData.xrayMats = [collarBlackMat, collarRedMat, darkLining];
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
    thickness: 18,
    ior: 1.49,
    transparent: true,
    opacity: 0.96
  });
  const block = new THREE.Mesh(new RoundedBoxGeometry(152, 104, 18, 3, 3), acrylicMat);
  block.position.set(0, -56, 0);
  block.castShadow = true;
  g.add(block);

  const photoTex = makeFamilyPhotoTexture();
  const photoMat = new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.35, side: THREE.DoubleSide });
  const photoFront = new THREE.Mesh(new THREE.PlaneGeometry(136, 90), photoMat);
  photoFront.position.set(0, -56, 0.5);
  g.add(photoFront);
  const photoBack = new THREE.Mesh(new THREE.PlaneGeometry(136, 90), photoMat);
  photoBack.rotation.y = Math.PI;
  photoBack.position.set(0, -56, -0.5);
  g.add(photoBack);

  const magnetMat = new THREE.MeshStandardMaterial({ color: '#d4d4d8', metalness: 0.92, roughness: 0.18 });
  // Hidden internal N52 disc sealed INSIDE a pocket inside the clear acrylic block (not sticking out on top!)
  const embeddedMag = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 3.2, 28), magnetMat);
  embeddedMag.position.set(0, -12, 0);
  g.add(embeddedMag);

  for (const sx of [-66, 66]) {
    for (const sy of [-14, -98]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 18.4, 16), magnetMat);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(sx, sy, 0);
      g.add(pin);
    }
  }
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

  // 1. FLUSH WALL MOUNTING BACKPLATE (Z = 0..5.5 mm, 108 x 52 mm)
  const wallPlateGroup = new THREE.Group();
  const plateBody = new THREE.Mesh(new RoundedBoxGeometry(108, 52, 5.5, 4, 8), backplateMat);
  plateBody.position.set(0, 0, 2.75);
  plateBody.castShadow = true;
  wallPlateGroup.add(plateBody);

  for (const sx of [-32, 32]) {
    const lug = new THREE.Mesh(new RoundedBoxGeometry(16, 18, 4.5, 2, 2), steelMat);
    lug.position.set(sx, 4, 6.8);
    wallPlateGroup.add(lug);

    const screwHole = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 6.2, 16),
      new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.9 })
    );
    screwHole.rotation.x = Math.PI / 2;
    screwHole.position.set(sx, -12, 2.8);
    wallPlateGroup.add(screwHole);
  }

  // 4x Pre-Applied Dry 3M VHB Stretch-Release Pull-Tab Foam Strips (ZERO liquid shipping glue!)
  const stripFoamMat = new THREE.MeshStandardMaterial({ map: make3mStripTexture(false), roughness: 0.65 });
  const linerMat = new THREE.MeshStandardMaterial({ map: make3mStripTexture(true), roughness: 0.35 });
  const peelLinersGroup = new THREE.Group();

  for (const sx of [-40, -15, 15, 40]) {
    const foam = new THREE.Mesh(new RoundedBoxGeometry(14, 42, 1.8, 2, 3), stripFoamMat);
    foam.position.set(sx, -2, -0.9);
    wallPlateGroup.add(foam);

    const pullTab = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 1.6, 18), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }));
    pullTab.rotation.x = Math.PI / 2;
    pullTab.position.set(sx, -25, -0.8);
    wallPlateGroup.add(pullTab);

    const liner = new THREE.Mesh(new THREE.BoxGeometry(14.5, 42, 0.6), linerMat);
    liner.position.set(sx, -2, -6.0);
    peelLinersGroup.add(liner);
  }
  peelLinersGroup.visible = false;
  wallPlateGroup.add(peelLinersGroup);

  const anchorsGroup = new THREE.Group();
  const darkScrewMat = new THREE.MeshStandardMaterial({ color: '#18181b', metalness: 0.72, roughness: 0.30 });
  const augerAnchorMat = new THREE.MeshStandardMaterial({ color: '#f4f4f5', roughness: 0.42 });
  for (const sx of [-32, 32]) {
    // #8 Self-Drilling Threaded Nylon/Fiberglass Auger Drywall Anchor (Ø13 x 35 mm)
    const anchor = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 2.2, 34, 16), augerAnchorMat);
    anchor.rotation.x = Math.PI / 2;
    anchor.position.set(sx, -12, -24);
    anchorsGroup.add(anchor);
    for (let t = -34; t <= -12; t += 4.5) {
      const thread = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.9, 8, 18), augerAnchorMat);
      thread.position.set(sx, -12, t);
      anchorsGroup.add(thread);
    }

    // #8 x 1-1/2" (M4.2 x 38 mm) Pan-Head 304SS Screw (flat clamping underside, never countersunk!)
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

  // 2. OUTWARD-POINTING CANTILEVER BAR (112 mm W x 55 mm H x 260 mm OUTWARD PROJECTION ALONG +Z!)
  const armGroup = new THREE.Group();
  const armShape = makeRoundedCantileverShape(112, 260, 4, 16);
  const armGeo = new THREE.ExtrudeGeometry(armShape, {
    depth: 53,
    bevelEnabled: true,
    bevelThickness: 1.4,
    bevelSize: 1.4,
    bevelSegments: 4,
    curveSegments: 28
  });
  armGeo.rotateX(Math.PI / 2);
  armGeo.translate(0, 26.5, 0);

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

  // Full-Underside Frosted RGBIC Light Diffuser Screen (Y = -27.8 mm, 96 mm W x 236 mm along +Z)
  const diffShape = makeRoundedCantileverShape(96, 236, 5, 11);
  const diffGeo = new THREE.ExtrudeGeometry(diffShape, { depth: 2.4, bevelEnabled: false, curveSegments: 20 });
  diffGeo.rotateX(Math.PI / 2);
  diffGeo.translate(0, -26.4, 13);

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

  // Rear Wall-End 12V USB-C Power Port + $0.05 Fine-Trim Dial (Z = 10..22 mm, ZERO FRONT PORTS!)
  const rearPortRim = new THREE.Mesh(new RoundedBoxGeometry(12, 3, 5.5, 2, 2), steelMat);
  rearPortRim.position.set(0, -27.5, 10);
  armGroup.add(rearPortRim);

  const cordMat = new THREE.MeshStandardMaterial({
    color: options.finish === 'white' ? '#e7e4dc' : '#26272c',
    roughness: 0.6
  });
  const wallCord = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 360, 14), cordMat);
  wallCord.position.set(0, -208, 4.5);
  armGroup.add(wallCord);

  const trimDial = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 5.5, 2.8, 24),
    new THREE.MeshStandardMaterial({ color: '#3f3f46', metalness: 0.5, roughness: 0.4 })
  );
  trimDial.rotation.z = Math.PI / 2;
  trimDial.position.set(28, -27.2, 20);
  armGroup.add(trimDial);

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

  const safetyMagnetRing = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 15, 36), magnetNickelMat);
  safetyMagnetRing.position.set(0, 5, 198);
  internalsGroup.add(safetyMagnetRing);

  const ringCoreHole = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 15.6, 24), chipMat);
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
  floatAnchor.position.set(0, -56, 198);

  const carrierStackGroup = new THREE.Group();
  const cupBase = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 16, 5.5, 32),
    new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.65, metalness: 0.08 })
  );
  cupBase.position.set(-22, -24, 0); // Tucked DEEP INSIDE the sneaker's hollow ankle collar (zero protrusion!)
  carrierStackGroup.add(cupBase);

  const stackedDiscs = [];
  for (let d = 0; d < 4; d++) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 3.0, 28), magnetNickelMat);
    disc.position.set(-22, -20.0 + d * 3.2, 0);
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
    tier0: { id: 'tier0', payload: 'plushie', discs: 0, micro: true, grams: 90, lbs: '0.20', defaultGapMm: 23.6, label: '90g Plushie (1 Mini Magnet)', shortRule: '1× Tiny 12mm Micro-Magnet inside seam (~90g gentle pull)' },
    tier1: { id: 'tier1', payload: 'photo', discs: 1, micro: false, grams: 240, lbs: '0.53', defaultGapMm: 22.6, label: '240g 4×6 Photo (1 Coin)', shortRule: '1× 22mm N52 Coin Magnet inside top frame slot (~210g pull)' },
    tier2: { id: 'tier2', payload: 'sneaker', discs: 2, micro: false, grams: 360, lbs: '0.79', defaultGapMm: 21.8, label: '360g Dunk Low (2 Coins)', shortRule: '2× Stacked 22mm N52 Coins inside shoe heel (2× pull)' },
    tier3: { id: 'tier3', payload: 'sneaker', discs: 3, micro: false, grams: 520, lbs: '1.15', defaultGapMm: 20.8, label: '520g Jordan High (3 Coins)', shortRule: '3× Stacked 22mm N52 Coins inside shoe heel (3× pull)' },
    tier4: { id: 'tier4', payload: 'sneaker', discs: 4, micro: false, grams: 700, lbs: '1.54', defaultGapMm: 19.6, label: '700g Size 14 High (4 Coins)', shortRule: '4× Stacked 22mm N52 Coins inside shoe heel (4× max pull)' }
  };

  const initialPayload = initOptions.payload || 'sneaker';
  const initialTier = initialPayload === 'plushie' ? 'tier0' : (initialPayload === 'photo' ? 'tier1' : 'tier3');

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

  // Warm Oak Credenza / Console Shelf far below (Y = -315 mm) to ground room perspective & prove wall-mounted elevation!
  const credenza = new THREE.Mesh(
    new RoundedBoxGeometry(920, 34, 340, 3, 6),
    new THREE.MeshStandardMaterial({ map: makeOakWoodTexture(), roughness: 0.62, metalness: 0.02 })
  );
  credenza.position.set(0, -325, 170);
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

    // Scale sneaker slightly for Dunk Low (tier2) vs Jordan High (tier3) vs Size 14 High-Top (tier4)
    if (payloadType === 'sneaker') {
      const sScale = state.activeDiscs <= 2 ? 0.91 : (state.activeDiscs >= 4 ? 1.06 : 1.0);
      unit.sneakerPayload.scale.setScalar(sScale);
    }

    const activeDiscs = payloadType === 'sneaker' ? Math.max(1, Math.min(4, state.activeDiscs || 3)) : (payloadType === 'photo' ? 1 : 0);
    unit.carrierStackGroup.visible = isExploded || (payloadType === 'sneaker' && revealHiddenMagnet);
    const cupX = (!isExploded && payloadType === 'sneaker') ? -22 : 0;
    unit.cupBase.position.x = cupX;
    unit.cupBase.position.y = isExploded ? -36 : -24;
    unit.stackedDiscs.forEach((d, idx) => {
      d.position.x = cupX;
      d.visible = isExploded ? true : (idx < Math.max(1, activeDiscs));
      d.position.y = isExploded ? (10 - idx * 11) : (-20.0 + idx * 3.2);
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
        exploded: 'Hardware Kit: 4× Dry 3M Pull-Tabs + 2× #8 Pan-Head Auger Screws + 6 Hidden Snap-Stack™ Magnets',
        clearance: 'Side Wall-Clearance: 260 mm Outward Bar (198 mm Coil Center) Gives +46 mm Spin Gap'
      }[state.viewMode];

      const tierObj = WEIGHT_TIERS[state.weightTier] || WEIGHT_TIERS.tier3;
      const gapRatio = Math.pow(22.0 / state.airGapMm, 4);
      const baseGramCap = tierObj.micro ? 95 : (tierObj.discs * 162);
      const tunedGrams = Math.round(Math.min(760, Math.max(45, baseGramCap * Math.pow(gapRatio, 0.38))));
      const tunedLbs = (tunedGrams / 453.592).toFixed(2);
      const stackText = `${tierObj.shortRule} · Rear Trim Dial: ${state.airGapMm.toFixed(1)} mm air gap → Balanced for ~${tunedGrams}g (${tunedLbs} lb) at ~0W coil heat`;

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
          <span style="font-size:11.5px;font-weight:800;color:#b45309;margin-right:2px;">CHANGE MAGNET STRENGTH (SNAP 1–4 COINS + REAR DIAL):</span>
          ${pill('weightTier', 'tier0', 'Plush 90g (Mini)', state.weightTier === 'tier0')}
          ${pill('weightTier', 'tier1', '4×6 Photo 240g (1 Coin)', state.weightTier === 'tier1')}
          ${pill('weightTier', 'tier2', 'Dunk Low 360g (2 Coins)', state.weightTier === 'tier2')}
          ${pill('weightTier', 'tier3', 'Jordan 520g (3 Coins)', state.weightTier === 'tier3')}
          ${pill('weightTier', 'tier4', 'Size 14 700g (4 Coins)', state.weightTier === 'tier4')}
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;color:#1f2937;margin-left:auto;">
            <span>Rear Dial Gap (<span id="phl3dGapLbl">${state.airGapMm.toFixed(1)}</span> mm):</span>
            <input id="phl3dGapDial" type="range" min="19.5" max="24.0" step="0.1" value="${state.airGapMm}" style="width:110px;accent-color:#b45309;cursor:pointer;" title="Turn rear thumbwheel: 19.5mm = closer/stronger pull, 24.0mm = lower/gentler pull">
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
              const autoTier = val === 'plushie' ? WEIGHT_TIERS.tier0 : (val === 'photo' ? WEIGHT_TIERS.tier1 : WEIGHT_TIERS.tier3);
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
      camera.position.set(475, -148, 590);
      controls.target.set(0, -74, 140);
    }
    controls.update();
  }

  function applyPreset(presetName) {
    state.powerOffCatch = false;
    state.spinning = false;
    primaryUnit.floatAnchor.position.y = -56;
    secondaryUnit.floatAnchor.position.y = -56;
    primaryUnit.floatAnchor.rotation.y = 0.42;
    secondaryUnit.floatAnchor.rotation.y = -0.25;

    if (presetName === 'hero-black') {
      state.finish = 'black';
      state.viewMode = 'float';
      state.payload = 'sneaker';
      state.lightMode = 'warm';
      camera.position.set(475, -148, 590);
      controls.target.set(0, -74, 140);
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
      if (state.spinning && !state.powerOffCatch) {
        unit.floatAnchor.rotation.y += dt * 0.55;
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
