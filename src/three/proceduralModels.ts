import * as THREE from 'three';
import {
  AnimalSpecies,
  BuildingLevel,
  CropId,
  CustomBuildingKind,
  FacilityId,
  FarmerOutfitTier,
  FarmhouseConfig,
  FishSpecies,
  OuterParcelId,
  OuterParcelUsage,
  PenTier,
} from '../game/types';
import {
  getBambooWallTexture,
  getRoofTileTexture,
  getSolarPanelTexture,
  getTropicalGrassTexture,
  getWaterTexture,
} from './textures';

function mat(color: string | number, roughness = 0.78, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

/**
 * Builds a true axis-aligned rectangular 4-sided hip/Limasan pyramid roof
 * (rotates the 4-sided base to X/Z axes BEFORE non-uniform scaling so it NEVER skews!).
 */
function createHipRoofGeo(w: number, d: number, h: number): THREE.ConeGeometry {
  const geo = new THREE.ConeGeometry(Math.SQRT1_2, h, 4);
  geo.rotateY(Math.PI / 4);
  geo.scale(w, 1, d);
  return geo;
}

export function enableShadow<T extends THREE.Object3D>(
  obj: T,
  cast = true,
  receive = true
): T {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return obj;
}

/** Authentic Nusantara Coconut Palm Tree (Pohon Kelapa) */
export function createCoconutPalm(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = mat('#7c5a3c', 0.9);
  // Gently curved segmented palm trunk
  const segs = 5;
  let curX = 0;
  let curY = 0;
  for (let i = 0; i < segs; i++) {
    const rBot = 0.19 - i * 0.022;
    const rTop = 0.16 - i * 0.02;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 0.56, 6),
      trunkMat
    );
    seg.position.set(curX, curY + 0.28, 0);
    seg.rotation.z = -0.08 * (i + 1);
    g.add(seg);
    curX += 0.06 * (i + 1);
    curY += 0.52;
  }

  // Coconuts cluster under fronds
  const cocoMat = mat('#5c3d1e', 0.8);
  for (let c = 0; c < 3; c++) {
    const ang = (c * Math.PI * 2) / 3;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), cocoMat);
    coco.position.set(curX + Math.cos(ang) * 0.16, curY - 0.06, Math.sin(ang) * 0.16);
    g.add(coco);
  }

  // Drooping palm fronds
  const frondMat1 = mat('#3f8f37', 0.82);
  const frondMat2 = mat('#52a845', 0.82);
  for (let f = 0; f < 7; f++) {
    const ang = (f * Math.PI * 2) / 7;
    const frondGroup = new THREE.Group();
    frondGroup.position.set(curX, curY + 0.06, 0);
    frondGroup.rotation.y = ang;

    const leaf1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.05, 0.95),
      f % 2 === 0 ? frondMat1 : frondMat2
    );
    leaf1.position.set(0, 0.08, 0.48);
    leaf1.rotation.x = 0.22;

    const leaf2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.78),
      f % 2 === 0 ? frondMat2 : frondMat1
    );
    leaf2.position.set(0, -0.14, 1.18);
    leaf2.rotation.x = 0.65;

    frondGroup.add(leaf1, leaf2);
    g.add(frondGroup);
  }

  g.scale.setScalar(scale);
  return enableShadow(g);
}

/** Nusantara Banana Tree Cluster (Pohon Pisang) */
export function createBananaTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.15, 1.05, 6),
    mat('#658c38', 0.88)
  );
  stem.position.y = 0.52;
  g.add(stem);

  const leafMat = mat('#4da33b', 0.8);
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI * 2) / 6;
    const holder = new THREE.Group();
    holder.position.set(0, 1.02, 0);
    holder.rotation.y = ang;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 1.05), leafMat);
    blade.position.set(0, 0.05, 0.5);
    blade.rotation.x = 0.35 + (i % 2) * 0.18;
    holder.add(blade);
    g.add(holder);
  }

  // Hanging banana bunch (tandan pisang kuning)
  const bunch = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.36, 5),
    mat('#facc15', 0.7)
  );
  bunch.rotation.x = Math.PI;
  bunch.position.set(0.22, 0.85, 0.14);
  g.add(bunch);

  g.scale.setScalar(scale);
  return enableShadow(g);
}

/** Lush Bamboo Clump (Rumpun Bambu Desa) */
export function createBambooClump(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stalkMat = mat('#6aa84f', 0.75);
  const leafMat = mat('#4f9339', 0.85);
  const offsets: [number, number, number][] = [
    [0, 0, 2.3],
    [0.24, 0.14, 1.9],
    [-0.2, 0.18, 2.1],
    [0.1, -0.22, 1.75],
  ];
  for (const [ox, oz, h] of offsets) {
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.068, h, 5),
      stalkMat
    );
    stalk.position.set(ox, h / 2, oz);
    stalk.rotation.z = ox * 0.12;
    g.add(stalk);

    const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), leafMat);
    tuft.position.set(ox, h - 0.1, oz);
    tuft.scale.set(1.2, 0.65, 1.2);
    g.add(tuft);
  }
  g.scale.setScalar(scale);
  return enableShadow(g);
}

/** Shade Banyan / Mango Tree (Pohon Beringin/Mangga Rimbun) */
export function createLowPolyTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 1.05, 7),
    mat('#61442c', 0.9)
  );
  trunk.position.y = 0.52;
  g.add(trunk);

  const canopy1 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.75, 1),
    mat('#3d7d38', 0.85)
  );
  canopy1.position.set(0, 1.32, 0);
  canopy1.scale.set(1.15, 0.82, 1.15);
  g.add(canopy1);

  const canopy2 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.55, 1),
    mat('#529944', 0.85)
  );
  canopy2.position.set(0.4, 1.55, 0.2);
  g.add(canopy2);

  const canopy3 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.46, 1),
    mat('#336c2f', 0.85)
  );
  canopy3.position.set(-0.36, 1.18, -0.24);
  g.add(canopy3);

  g.scale.setScalar(scale);
  return enableShadow(g);
}

/** Scarecrow with conical bamboo caping for the rice/crop fields */
export function createScarecrow(): THREE.Group {
  const g = new THREE.Group();
  const wood = mat('#6e4b2a', 0.9);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.25, 5), wood);
  pole.position.y = 0.62;
  const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 5), wood);
  arms.rotation.z = Math.PI / 2;
  arms.position.y = 0.86;
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.18), mat('#92400e'));
  shirt.position.y = 0.78;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), mat('#fde68a'));
  head.position.y = 1.06;
  const caping = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 7), mat('#d4a853'));
  caping.position.y = 1.22;
  g.add(pole, arms, shirt, head, caping);
  return enableShadow(g);
}

/**
 * Nusantara Farmer with articulated legs/arms + automatic Outfit Evolution:
 * - 'petani': Village shirt + sarong + conical bamboo caping + back basket
 * - 'juragan': Nusantara Batik shirt with gold trim + black peci + leather satchel
 * - 'bos_sawit': Tailored Bos Sawit blazer + white shirt + gold tie + sunglasses + safari/boss hat + gold watch!
 */
export function createFarmerMesh(
  shirtColor = '#d97706',
  outfitTier: FarmerOutfitTier = 'petani'
): THREE.Group {
  const g = new THREE.Group();

  const pantsColor =
    outfitTier === 'bos_sawit'
      ? '#0f172a'
      : outfitTier === 'juragan'
        ? '#1e293b'
        : '#1f2937';
  const torsoColor =
    outfitTier === 'bos_sawit'
      ? '#1e293b'
      : outfitTier === 'juragan'
        ? '#7c2d12'
        : shirtColor;

  // Articulated legs (pivoted at hip y = 0.34)
  const legMat = mat(pantsColor);
  const legL = new THREE.Group();
  legL.name = 'legL';
  legL.position.set(-0.08, 0.34, 0);
  const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.14), legMat);
  legLMesh.position.y = -0.17;
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.name = 'legR';
  legR.position.set(0.08, 0.34, 0);
  const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.14), legMat);
  legRMesh.position.y = -0.17;
  legR.add(legRMesh);
  g.add(legL, legR);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.37, 0.23),
    mat(torsoColor)
  );
  body.name = 'farmerShirt';
  body.position.y = 0.52;
  g.add(body);

  // Articulated arms (pivoted at shoulder y = 0.66)
  const armMat = mat(torsoColor);
  const armL = new THREE.Group();
  armL.name = 'armL';
  armL.position.set(-0.22, 0.66, 0);
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.1), armMat);
  armLMesh.name = 'farmerArmL';
  armLMesh.position.y = -0.12;
  armL.add(armLMesh);

  const armR = new THREE.Group();
  armR.name = 'armR';
  armR.position.set(0.22, 0.66, 0);
  const armRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.1), armMat);
  armRMesh.name = 'farmerArmR';
  armRMesh.position.y = -0.12;
  armR.add(armRMesh);

  // Gold watch on Bos Sawit wrist!
  if (outfitTier === 'bos_sawit') {
    const watch = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.04, 0.12),
      mat('#facc15', 0.25, 0.8)
    );
    watch.position.y = -0.22;
    armL.add(watch);
  }
  g.add(armL, armR);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.26, 0.26),
    mat('#e6b88a')
  );
  head.position.y = 0.82;
  g.add(head);

  if (outfitTier === 'petani') {
    const sash = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.1, 0.24),
      mat('#78350f', 0.85)
    );
    sash.position.y = 0.36;
    g.add(sash);

    const caping = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.26, 8),
      mat('#ddb462', 0.82)
    );
    caping.position.y = 1.05;
    const capingTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.08, 6),
      mat('#8c6239', 0.85)
    );
    capingTip.position.y = 1.2;
    const basket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 0.26, 6),
      mat('#b5894c', 0.9)
    );
    basket.position.set(0, 0.56, -0.18);
    g.add(caping, capingTip, basket);
  } else if (outfitTier === 'juragan') {
    // Batik gold chest motifs + belt
    const batikStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.32, 0.25),
      mat('#f59e0b', 0.5, 0.25)
    );
    batikStripe.position.y = 0.52;
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(0.37, 0.06, 0.25),
      mat('#292524', 0.6)
    );
    belt.position.y = 0.35;
    // Black Nusantara Peci with subtle gold rim
    const peci = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.16, 0.28),
      mat('#18181b', 0.7)
    );
    peci.position.y = 1.01;
    const peciRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.03, 0.29),
      mat('#eab308', 0.4, 0.5)
    );
    peciRim.position.y = 0.94;
    // Leather satchel on hip
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.2, 0.18),
      mat('#92400e', 0.7)
    );
    bag.position.set(0.22, 0.38, -0.05);
    g.add(batikStripe, belt, peci, peciRim, bag);
  } else {
    // BOS SAWIT TRILIYUNER: White inner shirt, Gold Tie, Sunglasses, Boss White Safari Hat!
    const innerShirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.32, 0.24),
      mat('#f8fafc', 0.6)
    );
    innerShirt.position.y = 0.53;
    const goldTie = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.26, 0.26),
      mat('#facc15', 0.3, 0.6)
    );
    goldTie.position.y = 0.51;
    // Cool dark sunglasses
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.07, 0.08),
      mat('#09090b', 0.15, 0.6)
    );
    shades.position.set(0, 0.84, 0.13);
    // White Boss Safari Hat with gold band
    const hatBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.34, 0.05, 10),
      mat('#f8fafc', 0.5)
    );
    hatBrim.position.y = 0.97;
    const hatCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.22, 0.16, 10),
      mat('#f8fafc', 0.5)
    );
    hatCrown.position.y = 1.06;
    const hatBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.225, 0.225, 0.04, 10),
      mat('#facc15', 0.3, 0.6)
    );
    hatBand.position.y = 1.0;
    g.add(innerShirt, goldTie, shades, hatBrim, hatCrown, hatBand);
  }

  return enableShadow(g);
}

/** Fluffy low-poly cloud for weather effects */
export function createCloudMesh(): THREE.Group {
  const g = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.95,
    transparent: true,
    opacity: 0.85,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 0.9],
    [-0.75, -0.1, 0.15, 0.65],
    [0.75, -0.08, -0.1, 0.7],
    [0.25, 0.22, 0.3, 0.6],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
    m.position.set(x, y, z);
    g.add(m);
  }
  return g;
}

/**
 * Authentic Nusantara Farmhouse (3 Architectural Tiers!):
 * - Tier 1: Saung Panggung Sunda (raised timber stilt house, woven bamboo walls, clay tile gable roof, bale-bale porch, stairs)
 * - Tier 2: Rumah Joglo Jawa (tiered Joglo roof with towering brunjung center, soko guru teak pillars, pendopo veranda, kentongan)
 * - Tier 3: Pendopo Agung Nusantara (grand Joglo + side pavilion, carved gold ridge finials, red-brick gapura gate, koi lotus pool)
 */
export function createFarmhouseMesh(
  cfg: FarmhouseConfig,
  warmLightsOn: boolean
): THREE.Group {
  const g = new THREE.Group();

  // Natural stone terrace courtyard (pelataran batu alam)
  const yard = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 0.16, 4.2),
    mat('#9e9280', 0.92)
  );
  yard.position.y = 0.08;
  g.add(yard);

  const yardBorder = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.1, 4.4),
    mat('#6b5a46', 0.92)
  );
  yardBorder.position.y = 0.05;
  g.add(yardBorder);

  const wallTex = getBambooWallTexture(cfg.wallColor);
  const roofTex = getRoofTileTexture(cfg.roofColor);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.86,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: roofTex,
    roughness: 0.74,
  });
  const teakMat = mat('#5c381c', 0.86);
  const darkTeak = mat('#3e2410', 0.88);
  const stoneMat = mat('#78716c', 0.92);
  const goldTrim = mat('#eab308', 0.45, 0.35);
  const winMat = new THREE.MeshStandardMaterial({
    color: warmLightsOn ? '#fef08a' : '#7dd3fc',
    emissive: warmLightsOn ? '#f59e0b' : '#000000',
    emissiveIntensity: warmLightsOn ? 0.9 : 0,
    roughness: 0.35,
  });

  // Helper to build authentic straight-edged Indonesian pitched / tiered Limasan/Joglo roof (ZERO skew!)
  const addPitchedRoof = (
    w: number,
    d: number,
    h: number,
    y: number,
    z: number,
    x = 0
  ) => {
    const r = new THREE.Mesh(createHipRoofGeo(w, d, h), roofMat);
    r.position.set(x, y + h / 2, z);
    g.add(r);

    // Ridge beam (wuwungan / bubungan genteng)
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.35, w * 0.34), 0.1, 0.14),
      darkTeak
    );
    ridge.position.set(x, y + h - 0.02, z);
    g.add(ridge);
  };

  if (cfg.tier === 1) {
    // TIER 1: SAUNG PANGGUNG SUNDA (Stilt Farmhouse)
    // Stone foundation blocks (umpak) & wooden stilts
    for (const [sx, sz] of [
      [-1.35, -1.05],
      [1.35, -1.05],
      [-1.35, 0.85],
      [1.35, 0.85],
      [0, 0.85],
    ]) {
      const umpak = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), stoneMat);
      umpak.position.set(sx, 0.25, sz);
      const stilt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.14), teakMat);
      stilt.position.set(sx, 0.44, sz);
      g.add(umpak, stilt);
    }

    // Raised wooden deck floor (panggung)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.14, 2.35), teakMat);
    deck.position.set(0, 0.62, -0.05);
    g.add(deck);

    // Front wooden stairs (tangga saung)
    for (let st = 0; st < 3; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.24), teakMat);
      step.position.set(0, 0.22 + st * 0.15, 1.48 - st * 0.18);
      g.add(step);
    }

    // Main woven-bamboo cabin room (back 2/3 of deck)
    const room = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.15, 1.45), wallMat);
    room.position.set(0, 1.26, -0.42);
    g.add(room);

    // Timber corner posts & open front porch pillars (bale-bale teras)
    for (const px of [-1.35, -0.45, 0.45, 1.35]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.22, 0.11), teakMat);
      post.position.set(px, 1.28, 1.0);
      g.add(post);
    }
    // Porch railing
    for (const rx of [-0.9, 0.9]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.08), teakMat);
      rail.position.set(rx, 0.96, 1.0);
      g.add(rail);
    }

    // Traditional wooden door & krepyak louvered windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.82, 0.08), darkTeak);
    door.position.set(0, 1.08, 0.32);
    g.add(door);
    for (const wx of [-0.82, 0.82]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.08), teakMat);
      frame.position.set(wx, 1.28, 0.31);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.1), winMat);
      pane.position.set(wx, 1.28, 0.32);
      g.add(frame, pane);
    }

    // Wide overhanging Nusantara Limasan clay-tile roof + lower porch eaves (tritisan)
    addPitchedRoof(3.75, 2.95, 1.05, 1.82, -0.05);
    const eaves = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.08, 0.95), roofMat);
    eaves.position.set(0, 1.82, 0.98);
    eaves.rotation.x = 0.22;
    g.add(eaves);

    // Clay water jar (gentong tanah liat) beside steps
    const jar = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), mat('#9a4722', 0.8));
    jar.position.set(-0.95, 0.32, 1.38);
    g.add(jar);
  } else if (cfg.tier === 2) {
    // TIER 2: RUMAH JOGLO JAWA KLASIK
    // Raised stone plinth (batur pendopo)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 3.1), stoneMat);
    plinth.position.set(0, 0.28, -0.05);
    g.add(plinth);

    // Pendopo teak wood floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 2.9), teakMat);
    floor.position.set(0, 0.44, -0.05);
    g.add(floor);

    // Inner dalem (main enclosed rooms in back)
    const dalem = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.35, 1.65), wallMat);
    dalem.position.set(0, 1.15, -0.58);
    g.add(dalem);

    // Iconic Soko Guru (4 carved teak pillars) + outer pendopo pillars
    for (const [px, pz] of [
      [-1.85, 1.15],
      [-0.65, 1.15],
      [0.65, 1.15],
      [1.85, 1.15],
      [-1.85, 0.25],
      [1.85, 0.25],
    ]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 0.14), teakMat);
      p.position.set(px, 1.16, pz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), stoneMat);
      base.position.set(px, 0.54, pz);
      g.add(p, base);
    }

    // Carved Javanese double door (gebyok) & windows
    const gebyok = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.98, 0.1), darkTeak);
    gebyok.position.set(0, 0.98, 0.26);
    const goldOrn = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.12), goldTrim);
    goldOrn.position.set(0, 1.48, 0.26);
    g.add(gebyok, goldOrn);

    for (const wx of [-1.15, 1.15]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.09), teakMat);
      frame.position.set(wx, 1.16, 0.25);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.11), winMat);
      pane.position.set(wx, 1.16, 0.26);
      g.add(frame, pane);
    }

    // ICONIC 2-TIERED JOGLO ROOF (fits strictly inside 5x4 footprint!):
    // Lower wide gentle skirt (penanggap / emperan)
    addPitchedRoof(4.65, 3.45, 0.72, 1.78, -0.05);
    // Upper steep towering Joglo crown (brunjung)
    addPitchedRoof(2.35, 1.85, 1.2, 2.24, -0.2);

    // Traditional hanging bamboo kentongan on front-right pillar
    const kentongan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.38, 6),
      mat('#b5894c')
    );
    kentongan.position.set(1.85, 1.25, 1.28);
    g.add(kentongan);

    // Wide stone entrance steps
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.45), stoneMat);
    step1.position.set(0, 0.22, 1.62);
    g.add(step1);
  } else {
    // TIER 3: PENDOPO AGUNG MODERN NUSANTARA (100% Symmetrical Grand Joglo + Twin Pavilions + Twin Lotus Pools + Gapura!)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.3, 3.3), stoneMat);
    plinth.position.set(0, 0.28, -0.05);
    g.add(plinth);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.08, 3.1), teakMat);
    floor.position.set(0, 0.46, -0.05);
    g.add(floor);

    // Symmetrical Center Grand Dalem + Twin Left & Right Modern Pavilions
    const dalem = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.48, 1.75), wallMat);
    dalem.position.set(0, 1.24, -0.52);
    g.add(dalem);

    for (const sx of [-1.52, 1.52]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.18, 1.55), wallMat);
      wing.position.set(sx, 1.1, -0.45);
      const wingWin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.08), winMat);
      wingWin.position.set(sx, 1.15, 0.34);
      g.add(wing, wingWin);
      // Symmetrical side pavilion hip roof
      addPitchedRoof(1.38, 1.85, 0.65, 1.68, -0.42, sx);
    }

    // Symmetrical Grand Teak & Gold Pillars along the front verandah
    for (const px of [-1.95, -0.98, 0.98, 1.95]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.44, 0.14), teakMat);
      p.position.set(px, 1.22, 1.18);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.22), goldTrim);
      cap.position.set(px, 1.9, 1.18);
      g.add(p, cap);
    }

    // Symmetrical Grand Gebyok Center Door + Twin Glass Windows
    const gebyok = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.06, 0.1), darkTeak);
    gebyok.position.set(0, 1.02, 0.37);
    const crownArch = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 0.12), goldTrim);
    crownArch.position.set(0, 1.58, 0.37);
    g.add(gebyok, crownArch);

    for (const wx of [-0.76, 0.76]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.09), teakMat);
      frame.position.set(wx, 1.18, 0.36);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.11), winMat);
      pane.position.set(wx, 1.18, 0.37);
      g.add(frame, pane);
    }

    // 100% Symmetrical 2-Tiered Grand Joglo Roof + Center Gold Mustaka Finial
    addPitchedRoof(3.15, 3.25, 0.72, 1.88, -0.05, 0);
    addPitchedRoof(1.9, 1.75, 1.22, 2.38, -0.2, 0);

    const mustaka = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldTrim);
    mustaka.position.set(0, 3.74, -0.2);
    g.add(mustaka);

    // Symmetrical Twin Lotus Koi Pools in front-left & front-right courtyard
    for (const lx of [-1.55, 1.55]) {
      const poolRim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.15, 0.5), stoneMat);
      poolRim.position.set(lx, 0.22, 1.58);
      const poolWater = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 0.13, 0.34),
        mat('#0ea5e9', 0.25)
      );
      poolWater.position.set(lx, 0.25, 1.58);
      const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.065, 5, 5), mat('#f472b6'));
      lotus.position.set(lx, 0.34, 1.58);
      g.add(poolRim, poolWater, lotus);
    }

    // Symmetrical Red-Brick Split Gate (Candi Bentar / Gapura) centered at entrance!
    const brickMat = mat('#b45309', 0.85);
    for (const gx of [-0.62, 0.62]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.88, 0.26), brickMat);
      col.position.set(gx, 0.58, 1.72);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), brickMat);
      cap.position.set(gx, 1.06, 1.72);
      const top = new THREE.Mesh(createHipRoofGeo(0.24, 0.24, 0.28), brickMat);
      top.position.set(gx, 1.26, 1.72);
      g.add(col, cap, top);
    }
  }

  // Symmetrical twin tropical shrubs neatly inside courtyard corners
  for (const bx of [-2.12, 2.12]) {
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), mat('#15803d', 0.85));
    shrub.position.set(bx, 0.3, -1.35);
    g.add(shrub);
  }

  // Optional Decors (all compatible with all 3 Nusantara house tiers)
  if (cfg.enabledDecor.flowers) {
    const flowerColors = ['#f43f5e', '#facc15', '#fb923c', '#f472b6'];
    for (const [fx, fz] of [
      [-2.25, 1.45],
      [-1.75, 1.65],
      [1.75, 1.65],
      [2.25, 1.45],
    ]) {
      const bush = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.22, 0),
        mat('#22c55e', 0.88)
      );
      bush.position.set(fx, 0.28, fz);
      g.add(bush);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 6, 6),
        mat(flowerColors[Math.abs(Math.round(fx * 10)) % flowerColors.length], 0.55)
      );
      bloom.position.set(fx, 0.44, fz);
      g.add(bloom);
    }
  }

  if (cfg.enabledDecor.fence) {
    // Traditional neat white-bamboo garden fence + red mailbox
    const picketMat = mat('#f5f5f4', 0.82);
    for (const sx of [-2.75, -2.2, -1.65, 1.65, 2.2, 2.75]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.5, 6), picketMat);
      p.position.set(sx, 0.38, 1.95);
      g.add(p);
    }
    const rL = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 0.05), picketMat);
    rL.position.set(-2.2, 0.44, 1.95);
    const rR = rL.clone();
    rR.position.x = 2.2;
    g.add(rL, rR);

    const mbPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.08), teakMat);
    mbPost.position.set(1.25, 0.42, 1.88);
    const mbBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.34), mat('#dc2626', 0.6));
    mbBox.position.set(1.25, 0.72, 1.88);
    g.add(mbPost, mbBox);
  }

  if (cfg.enabledDecor.lanterns) {
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: warmLightsOn ? 1.6 : 0.4,
    });
    for (const lx of [-1.25, 1.25]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.06, 1.05, 6),
        darkTeak
      );
      pole.position.set(lx, 0.68, 1.52);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.12, 4), darkTeak);
      hat.rotation.y = Math.PI / 4;
      hat.position.set(lx, 1.32, 1.52);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.18, 0.15), bulbMat);
      bulb.position.set(lx, 1.18, 1.52);
      g.add(pole, hat, bulb);
    }
    if (warmLightsOn) {
      const glow = new THREE.PointLight('#fbbf24', 2.0, 8.5);
      glow.position.set(0, 1.5, 1.6);
      g.add(glow);
    }
  }

  if (cfg.enabledDecor.sakura_bench) {
    // Nusantara Frangipani / Bunga Kamboja or Sakura + Bale-Bale Teak Bench
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.15, 0.8, 6),
      teakMat
    );
    trunk.position.set(-2.55, 0.54, -0.7);
    const crown1 = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.58, 1),
      mat('#f9a8d4', 0.85)
    );
    crown1.position.set(-2.55, 1.22, -0.7);
    const crown2 = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.4, 1),
      mat('#f472b6', 0.85)
    );
    crown2.position.set(-2.22, 1.42, -0.5);
    g.add(trunk, crown1, crown2);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.09, 0.36), teakMat);
    seat.position.set(-2.45, 0.38, 0.35);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.28, 0.07), teakMat);
    back.position.set(-2.45, 0.54, 0.2);
    g.add(seat, back);
  }

  if (cfg.enabledDecor.solar) {
    // Sleek realistic framed Photovoltaic Solar Array mounted flush on roof slope + side inverter box
    const solarGroup = new THREE.Group();
    const frameMat = mat('#cbd5e1', 0.35, 0.7);
    const cellMat = new THREE.MeshStandardMaterial({
      map: getSolarPanelTexture(),
      roughness: 0.18,
      metalness: 0.45,
    });

    for (const px of [-0.46, 0.46]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.62), frameMat);
      frame.position.set(px, 0, 0);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.54), cellMat);
      glass.position.set(px, 0.01, 0);
      solarGroup.add(frame, glass);
    }

    if (cfg.tier === 1) {
      solarGroup.position.set(0, 2.28, 0.55);
      solarGroup.rotation.x = 0.52;
    } else if (cfg.tier === 2) {
      solarGroup.position.set(0, 2.15, 0.88);
      solarGroup.rotation.x = 0.42;
    } else {
      solarGroup.position.set(1.72, 2.28, 0.28);
      solarGroup.rotation.x = 0.46;
    }
    g.add(solarGroup);

    // Wall-mounted solar inverter box
    const invBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.14), mat('#e2e8f0', 0.4));
    invBox.position.set(cfg.tier === 1 ? 1.4 : 1.82, 0.95, 0.25);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.04),
      new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.5 })
    );
    led.position.set(cfg.tier === 1 ? 1.4 : 1.82, 1.02, 0.33);
    g.add(invBox, led);
  }

  return enableShadow(g);
}

/** Fence enclosure around a livestock pen — visually upgrades with Pen Tier (1..3)! */
export function createFenceBox(
  width: number,
  depth: number,
  tier: PenTier = 1
): THREE.Group {
  const g = new THREE.Group();
  const postColor = tier === 1 ? '#8d6e3f' : tier === 2 ? '#5c381c' : '#44403c';
  const railColor = tier === 1 ? '#b59258' : tier === 2 ? '#784824' : '#d6d3d1';
  const postMat = mat(postColor, 0.85);
  const railMat = mat(railColor, 0.82);

  const hw = width / 2;
  const hd = depth / 2;
  const postH = tier === 3 ? 0.72 : tier === 2 ? 0.64 : 0.56;
  const postGeo =
    tier === 1
      ? new THREE.CylinderGeometry(0.055, 0.065, postH, 6)
      : new THREE.BoxGeometry(0.12, postH, 0.12);

  const postPositions: [number, number][] = [];
  const stepX = Math.max(1, Math.round(width / 1.05));
  const stepZ = Math.max(1, Math.round(depth / 1.05));

  for (let i = 0; i <= stepX; i++) {
    const x = -hw + (width * i) / stepX;
    postPositions.push([x, -hd], [x, hd]);
  }
  for (let i = 1; i < stepZ; i++) {
    const z = -hd + (depth * i) / stepZ;
    postPositions.push([-hw, z], [hw, z]);
  }

  for (const [x, z] of postPositions) {
    const p = new THREE.Mesh(postGeo, postMat);
    p.position.set(x, postH / 2, z);
    g.add(p);
  }

  const railHeights = tier === 3 ? [0.22, 0.44, 0.64] : [0.22, 0.44];
  for (const ry of railHeights) {
    const north = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.06, 0.06),
      railMat
    );
    north.position.set(0, ry, -hd);
    const south = north.clone();
    south.position.z = hd;

    const west = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, depth),
      railMat
    );
    west.position.set(-hw, ry, 0);
    const east = west.clone();
    east.position.x = hw;
    g.add(north, south, west, east);
  }

  return enableShadow(g);
}

/** Nusantara Pen Shelter — visibly transforms across Tier 1 -> Tier 2 -> Tier 3! */
export function createPenShelter(
  species: AnimalSpecies,
  tier: PenTier = 1
): THREE.Group {
  const g = new THREE.Group();
  const roofHex =
    species === 'chicken' ? '#b45309' : species === 'goat' ? '#7c2d12' : '#9a3412';
  const roofMat = new THREE.MeshStandardMaterial({
    map: getRoofTileTexture(roofHex),
    roughness: 0.78,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: getBambooWallTexture(tier === 3 ? '#f5ebe0' : '#d9c29c'),
    roughness: 0.86,
  });
  const wood = mat(tier === 1 ? '#634124' : '#4a2c14', 0.88);
  const stone = mat('#78716c', 0.9);

  if (tier === 1) {
    // Tier 1: Simple rustic bamboo saung + hay trough
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.7, 0.12), wallMat);
    backWall.position.set(0, 0.35, -0.38);
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.85), wallMat);
    sideWall.position.set(-0.56, 0.35, 0);
    g.add(backWall, sideWall);
    for (const [px, pz] of [
      [-0.56, 0.4],
      [0.56, 0.4],
      [0.56, -0.38],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.76, 5), wood);
      post.position.set(px, 0.38, pz);
      g.add(post);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 1.12), roofMat);
    roof.position.set(0, 0.82, 0);
    roof.rotation.x = 0.18;
    g.add(roof);
  } else if (tier === 2) {
    // Tier 2: Larger Teak Limasan Barn with stone base & watering trough
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1.25), stone);
    base.position.y = 0.08;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.85, 1.1), wallMat);
    cabin.position.set(0, 0.56, -0.04);
    const roof = new THREE.Mesh(createHipRoofGeo(2.05, 1.45, 0.62), roofMat);
    roof.position.set(0, 1.3, -0.04);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.08), wood);
    door.position.set(0, 0.42, 0.52);
    g.add(base, cabin, roof, door);
  } else {
    // Tier 3: Grand Integrated Juragan Barn + Mini Feed Silo + Warm Barn Lamp!
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.2, 1.4), stone);
    base.position.y = 0.1;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.08, 1.2), wallMat);
    cabin.position.set(-0.1, 0.72, -0.05);
    const roof1 = new THREE.Mesh(createHipRoofGeo(2.35, 1.55, 0.62), roofMat);
    roof1.position.set(-0.1, 1.56, -0.05);
    const roofVent = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.45), wood);
    roofVent.position.set(-0.1, 1.88, -0.05);

    // Feed Silo tower next to barn
    const silo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.34, 1.45, 8),
      mat('#cbd5e1', 0.45, 0.35)
    );
    silo.position.set(1.18, 0.82, -0.2);
    const siloCap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.32, 8), roofMat);
    siloCap.position.set(1.18, 1.7, -0.2);

    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 6, 6),
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 1.1,
      })
    );
    lamp.position.set(-0.1, 1.05, 0.62);
    g.add(base, cabin, roof1, roofVent, silo, siloCap, lamp);
  }

  // Feeding trough with golden hay
  const troughX = tier === 1 ? 0.92 : tier === 2 ? 1.25 : 1.55;
  const trough = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.26), wood);
  trough.position.set(troughX, 0.1, -0.15);
  const hay = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.2), mat('#eab308', 0.9));
  hay.position.set(troughX, 0.2, -0.15);
  g.add(trough, hay);

  return enableShadow(g);
}

/** LONGYAM: Authentic Nusantara Stilt Bamboo Chicken Coop built over a Fish Pond with Full Footbridge, Slatted Cage, Gable Roof & Harvestable Egg Nest! */
export function createLongyamCoop(): THREE.Group {
  const g = new THREE.Group();
  const darkWood = mat('#6b4423', 0.88);
  const bamboo = mat('#a67c52', 0.84);
  const bambooLight = mat('#d6b588', 0.85);
  const wallMat = new THREE.MeshStandardMaterial({
    map: getBambooWallTexture('#e5cfa3'),
    roughness: 0.86,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: getRoofTileTexture('#c2410c'),
    roughness: 0.76,
  });

  // Position coop neatly over the back half of the pond (z = -0.32) leaving front pond water clearly visible for fish!
  const coopZ = -0.32;
  const deckY = 0.84;

  // 6 sturdy bamboo stilts standing in the pond water + horizontal cross-beams
  for (const sx of [-0.92, 0, 0.92]) {
    for (const sz of [coopZ - 0.52, coopZ + 0.52]) {
      const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.76, 6), darkWood);
      stilt.position.set(sx, 0.48, sz);
      g.add(stilt);
    }
  }
  for (const sz of [coopZ - 0.52, coopZ + 0.52]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.07, 0.08), darkWood);
    beam.position.set(0, deckY - 0.05, sz);
    g.add(beam);
  }

  // Slatted bamboo platform floor (individual visible bamboo slats so chicken droppings nourish fish!)
  for (let i = 0; i < 8; i++) {
    const slatZ = coopZ - 0.56 + (i / 7) * 1.12;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.045, 0.11), i % 2 === 0 ? bamboo : bambooLight);
    slat.position.set(0, deckY, slatZ);
    g.add(slat);
  }

  // FULL-LENGTH Bamboo Footbridge connecting pond concrete rim (z = +1.34, y = 0.28) cleanly to the coop deck (z = +0.28, y = 0.84)!
  const bridgeLen = Math.hypot(1.08, 0.56);
  const bridgeAngle = Math.atan2(0.56, 1.08);
  const bridgeMidZ = 0.81;
  const bridgeMidY = 0.55;
  for (const bx of [-0.22, 0.22]) {
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, bridgeLen), darkWood);
    stringer.position.set(bx, bridgeMidY - 0.03, bridgeMidZ);
    stringer.rotation.x = bridgeAngle;
    // Bridge handrail parallel to walkway!
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, bridgeLen), bambooLight);
    rail.position.set(bx * 1.18, bridgeMidY + 0.3, bridgeMidZ);
    rail.rotation.x = bridgeAngle;
    g.add(stringer, rail);
  }
  // Stepped wooden planks along the bridge
  for (let s = 0; s < 7; s++) {
    const t = s / 6;
    const pz = 0.34 + t * 0.96;
    const py = 0.82 - t * 0.52;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.11), bamboo);
    plank.position.set(0, py, pz);
    g.add(plank);
  }
  // Vertical handrail posts at top & bottom of bridge
  for (const bx of [-0.26, 0.26]) {
    const topPost = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.38, 6), darkWood);
    topPost.position.set(bx, deckY + 0.19, 0.28);
    const botPost = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.38, 6), darkWood);
    botPost.position.set(bx, 0.45, 1.32);
    g.add(topPost, botPost);
  }

  // Open-Air Slatted Bamboo Poultry Coop (half woven wall + vertical bamboo cage slats so chickens are visible inside!)
  const coopW = 1.88;
  const coopD = 0.96;
  const coopH = 0.68;
  const cageZ = coopZ - 0.08;

  // Back full woven bamboo shelter wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(coopW, coopH, 0.08), wallMat);
  backWall.position.set(0, deckY + coopH / 2, cageZ - coopD / 2 + 0.04);
  g.add(backWall);

  // Lower half woven walls on left & right + front low kickboard
  for (const sx of [-1, 1]) {
    const sideLow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, coopD), wallMat);
    sideLow.position.set(sx * (coopW / 2 - 0.04), deckY + 0.14, cageZ);
    g.add(sideLow);
    // Vertical bamboo cage bars on left & right sides
    for (let k = -2; k <= 2; k++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, coopH, 5), bambooLight);
      bar.position.set(sx * (coopW / 2 - 0.04), deckY + coopH / 2, cageZ + k * 0.2);
      g.add(bar);
    }
  }

  // 4 sturdy corner roof posts + front open-air bamboo railing slats (leaving center doorway above bridge open!)
  for (const [cx, cz] of [
    [-coopW / 2 + 0.05, cageZ - coopD / 2 + 0.05],
    [coopW / 2 - 0.05, cageZ - coopD / 2 + 0.05],
    [-coopW / 2 + 0.05, cageZ + coopD / 2 - 0.05],
    [coopW / 2 - 0.05, cageZ + coopD / 2 - 0.05],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, coopH + 0.04, 0.075), darkWood);
    post.position.set(cx, deckY + coopH / 2, cz);
    g.add(post);
  }
  for (const sx of [-1, 1]) {
    const frontLow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.06), wallMat);
    frontLow.position.set(sx * 0.62, deckY + 0.12, cageZ + coopD / 2 - 0.04);
    const frontTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.06), darkWood);
    frontTopRail.position.set(sx * 0.62, deckY + coopH - 0.04, cageZ + coopD / 2 - 0.04);
    g.add(frontLow, frontTopRail);
    for (const bx of [0.36, 0.56, 0.76]) {
      const fBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, coopH - 0.04, 5), bambooLight);
      fBar.position.set(sx * bx, deckY + coopH / 2, cageZ + coopD / 2 - 0.04);
      g.add(fBar);
    }
  }

  // Clean 100% Symmetrical 2-Slope Terracotta Gabled Roof (straight ridge along X-axis, overhanging eaves!)
  const roofBaseY = deckY + coopH;
  const roofW = 2.18;
  const roofD = 1.24;
  const roofH = 0.44;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-coopD / 2, 0);
  gableShape.lineTo(0, roofH);
  gableShape.lineTo(coopD / 2, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: coopW - 0.06, bevelEnabled: false });
  gableGeo.translate(0, 0, -(coopW - 0.06) / 2);
  gableGeo.rotateY(Math.PI / 2);
  const gableMesh = new THREE.Mesh(gableGeo, wallMat);
  gableMesh.position.set(0, roofBaseY, cageZ);
  g.add(gableMesh);

  const slopeLen = Math.hypot(roofD / 2 + 0.1, roofH);
  const slopeAngle = Math.atan2(roofH, roofD / 2);
  for (const sz of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.07, slopeLen), roofMat);
    slope.position.set(0, roofBaseY + roofH / 2 + 0.02, cageZ + sz * (roofD / 4 + 0.02));
    slope.rotation.x = sz * slopeAngle;
    g.add(slope);
  }
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.06, 0.09, 0.14), mat('#7c2d12', 0.82));
  ridgeCap.position.set(0, roofBaseY + roofH + 0.04, cageZ);
  g.add(ridgeCap);

  // Yellow bamboo feed trough on front-left deck
  const trough = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.16), mat('#eab308', 0.6));
  trough.position.set(-0.62, deckY + 0.08, coopZ + 0.44);
  g.add(trough);

  // 3 lively chickens inside & on the Longyam stilt deck!
  const chickenPlacements: [number, number, number][] = [
    [-0.52, cageZ + 0.06, 0.45],
    [0.48, cageZ - 0.04, -0.55],
    [0.08, coopZ + 0.36, 0.2],
  ];
  chickenPlacements.forEach(([cx, cz, ry], idx) => {
    const ch = createAnimalMesh('chicken');
    ch.name = `longyamChicken_${idx}`;
    ch.scale.setScalar(0.68);
    ch.position.set(cx, deckY + 0.03, cz);
    ch.rotation.y = ry;
    g.add(ch);
  });

  // Visible Harvest-Ready Golden Egg Basket on front-right deck (toggled visible when longyamChickenProgress >= 100!)
  const readyEggs = new THREE.Group();
  readyEggs.name = 'longyamReadyEggs';
  readyEggs.visible = false;
  readyEggs.position.set(0.62, deckY + 0.04, coopZ + 0.44);

  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.12, 8), mat('#b45309', 0.85));
  basket.position.y = 0.06;
  readyEggs.add(basket);
  const eggMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fbbf24',
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  for (const [ex, ez] of [
    [-0.06, -0.04],
    [0.06, -0.04],
    [0, 0.06],
    [0, 0],
  ]) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eggMat);
    egg.scale.set(0.85, 1.15, 0.85);
    egg.position.set(ex, 0.13 + (ex === 0 && ez === 0 ? 0.05 : 0), ez);
    readyEggs.add(egg);
  }
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.29, 16),
    new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.02;
  readyEggs.add(glowRing);
  g.add(readyEggs);

  return enableShadow(g);
}

/** Realistic Indonesian Oil Palm Tree (Kelapa Sawit) with thick scarred trunk, 2-tier arching fronds, TBS & fallen brondolan! */
export function createOilPalmTree(scale = 1, showBrondolan = true): THREE.Group {
  const g = new THREE.Group();

  // Thick diamond-patterned scaly oil palm trunk (stacked textured rings widening at base)
  const trunkDark = mat('#523a28', 0.94);
  const trunkRing = mat('#6b4f36', 0.92);
  for (let s = 0; s < 5; s++) {
    const rBot = 0.32 - s * 0.028;
    const rTop = 0.29 - s * 0.025;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 0.32, 7),
      s % 2 === 0 ? trunkDark : trunkRing
    );
    seg.position.y = 0.16 + s * 0.29;
    seg.rotation.y = s * 0.45;
    g.add(seg);
  }

  // Heavy glossy black-orange TBS (Tandan Buah Segar) tucked tightly under frond crown
  const coreMat = mat('#2b150c', 0.75);
  const fruitMat = mat('#ea580c', 0.45);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI * 2) / 4 + 0.3;
    const bx = Math.cos(a) * 0.26;
    const bz = Math.sin(a) * 0.26;
    const bunch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), coreMat);
    bunch.position.set(bx, 1.38, bz);
    const fruitlet = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), fruitMat);
    fruitlet.position.set(bx * 1.15, 1.34, bz * 1.15);
    g.add(bunch, fruitlet);
  }

  // Fallen bright-orange brondolan berries around trunk base when mature
  if (showBrondolan) {
    for (let b = 0; b < 4; b++) {
      const a = b * 1.6 + 0.4;
      const br = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 5), fruitMat);
      br.position.set(Math.cos(a) * 0.48, 0.05, Math.sin(a) * 0.48);
      g.add(br);
    }
  }

  // Lower tier: 8 wide arching oil palm fronds with segmented leaflet silhouette
  const frondLower = mat('#2a6f28', 0.84);
  const frondUpper = mat('#3d8b35', 0.82);
  for (let f = 0; f < 8; f++) {
    const ang = (f * Math.PI * 2) / 8;
    const holder = new THREE.Group();
    holder.position.set(0, 1.54, 0);
    holder.rotation.y = ang;

    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.75), frondLower);
    mid.position.set(0, 0.08, 0.42);
    mid.rotation.x = 0.14;

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.72), frondLower);
    tip.position.set(0, -0.14, 1.05);
    tip.rotation.x = 0.58;

    holder.add(mid, tip);
    g.add(holder);
  }

  // Upper crown tier: 6 upright-spreading younger green fronds
  for (let f = 0; f < 6; f++) {
    const ang = (f * Math.PI * 2) / 6 + 0.35;
    const holder = new THREE.Group();
    holder.position.set(0, 1.62, 0);
    holder.rotation.y = ang;

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.92), frondUpper);
    blade.position.set(0, 0.28, 0.42);
    blade.rotation.x = -0.38;
    holder.add(blade);
    g.add(holder);
  }

  g.scale.setScalar(scale);
  return enableShadow(g);
}

/** Realistic Palm Oil Estate + Pabrik Kelapa Sawit (PKS: Loading Ramp, Sterilizer, Mill Hall, Boiler Chimney, CPO Tanks & Truck!) */
export function createPalmEstateMesh(
  unlocked: boolean,
  hectares: number,
  pksLevel: number,
  mature = true
): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.14, 3.8),
    mat(unlocked ? '#4d7a36' : '#657a55', 0.92)
  );
  pad.position.y = 0.07;
  g.add(pad);

  if (!unlocked) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), mat('#6b472a'));
    post.position.y = 0.42;
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.1), mat('#f59e0b'));
    board.position.y = 0.82;
    g.add(post, board);
    return enableShadow(g);
  }

  // Left half: Realistic Oil Palm plantation block
  const treePositions: [number, number][] = [
    [-2.5, -1.0],
    [-1.25, -1.0],
    [-2.5, 0.85],
    [-1.25, 0.85],
    [-0.15, -1.0],
  ];
  const visibleTrees =
    hectares >= 100 ? 5 : hectares >= 10 ? 4 : 3;
  const ageScale = mature ? 0.84 : 0.6;
  for (let i = 0; i < visibleTrees; i++) {
    const [tx, tz] = treePositions[i];
    const palm = createOilPalmTree(ageScale + (i % 2) * 0.08, mature);
    palm.position.set(tx, 0.12, tz);
    g.add(palm);
  }

  // Right half: Realistic PKS Factory complex strictly within 7x4 pad
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(3.65, 0.08, 3.45),
    mat('#9ca3af', 0.9)
  );
  apron.position.set(1.45, 0.16, 0);
  g.add(apron);

  // 1. Industrial Mill Hall (Gabled Steel Roof + Clerestory Vent)
  const steelWall = mat('#cbd5e1', 0.55, 0.25);
  const roofSheet = mat('#334155', 0.5, 0.35);
  const hallH = 1.05 + Math.min(2, pksLevel - 1) * 0.2;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(2.15, hallH, 1.55), steelWall);
  hall.position.set(1.75, 0.2 + hallH / 2, -0.35);
  // Gabled roof (2 sloped panels)
  const rSlope1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.95), roofSheet);
  rSlope1.position.set(1.75, 0.32 + hallH, -0.72);
  rSlope1.rotation.x = -0.35;
  const rSlope2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.95), roofSheet);
  rSlope2.position.set(1.75, 0.32 + hallH, 0.02);
  rSlope2.rotation.x = 0.35;
  const vent = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.3), mat('#f59e0b', 0.5));
  vent.position.set(1.75, 0.46 + hallH, -0.35);
  g.add(hall, rSlope1, rSlope2, vent);

  // 2. Loading Ramp (Sloped steel intake with TBS fruit pile)
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.85), mat('#64748b', 0.7));
  ramp.position.set(0.35, 0.42, -0.45);
  const tbsPile = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mat('#ea580c', 0.65));
  tbsPile.scale.set(1.3, 0.75, 1.1);
  tbsPile.position.set(0.35, 0.74, -0.45);
  g.add(ramp, tbsPile);

  // 3. Horizontal Sterilizer Boiler Cylinder + Tall Boiler Chimney
  const sterilizer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 1.25, 10),
    mat('#475569', 0.4, 0.5)
  );
  sterilizer.rotation.z = Math.PI / 2;
  sterilizer.position.set(1.4, 0.46, 0.72);
  const stack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.19, 1.9 + pksLevel * 0.2, 8),
    mat('#475569', 0.5, 0.4)
  );
  stack.position.set(2.55, 1.1 + pksLevel * 0.1, -0.95);
  const stackRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.22, 8),
    mat('#dc2626', 0.5)
  );
  stackRing.position.set(2.55, 1.85 + pksLevel * 0.2, -0.95);
  g.add(sterilizer, stack, stackRing);

  // 4. White/Silver Cylindrical CPO Storage Tanks (scale with PKS Level!)
  const tankCount = Math.min(3, Math.max(1, pksLevel));
  for (let t = 0; t < tankCount; t++) {
    const tx = 2.25 + (t % 2) * 0.85;
    const tz = 1.15 - Math.floor(t / 2) * 0.85;
    const tankBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 0.92 + pksLevel * 0.08, 12),
      mat('#f1f5f9', 0.35, 0.45)
    );
    tankBody.position.set(tx, 0.66, tz);
    const tankCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.37, 0.18, 12),
      mat('#d97706', 0.45, 0.4)
    );
    tankCap.position.set(tx, 1.2 + pksLevel * 0.04, tz);
    g.add(tankBody, tankCap);
  }

  // 5. Mini Yellow Sawit Transport Truck parked near Loading Ramp!
  const truckCab = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), mat('#eab308', 0.4));
  truckCab.position.set(0.28, 0.38, 1.15);
  const truckBed = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.26, 0.4), mat('#78350f', 0.8));
  truckBed.position.set(0.75, 0.35, 1.15);
  const load = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.32), mat('#ea580c', 0.7));
  load.position.set(0.75, 0.52, 1.15);
  g.add(truckCab, truckBed, load);

  return enableShadow(g);
}

/** 3D Realistic Nusantara Storage & Logistics Warehouse (Lv.1 Barn -> Lv.2-3 Loading Dock -> Lv.4-5 Mega Distribution Hub + Mini Forklift!) */
export function createStorageBuildingMesh(level: number): THREE.Group {
  const g = new THREE.Group();
  const clampedLvl = Math.max(1, Math.min(5, Math.floor(level)));

  const whiteWall = mat('#f8fafc', 0.5);
  const lightWall = mat('#e2e8f0', 0.6);
  const slateMat = mat('#64748b', 0.72);
  const silverSteel = mat('#cbd5e1', 0.38, 0.2);
  const yellowSafety = mat('#facc15', 0.42, 0.12);
  const crateWood = mat('#b45309', 0.8);
  const cardboard = mat('#d97706', 0.82);
  const woodDark = mat('#6b4423', 0.86);
  const skyGlass = mat('#60a5fa', 0.16, 0.16);
  const warmInside = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#f59e0b',
    emissiveIntensity: 0.4,
  });

  // Helper: watertight 100% symmetrical 2-slope gabled warehouse roof (ridge along X)
  const addWarehouseGableRoof = (
    yBase: number,
    cz: number,
    rw: number,
    rd: number,
    rh: number,
    roofHex: string,
    gableWallMat: THREE.Material
  ) => {
    const sh = new THREE.Shape();
    sh.moveTo(-rd / 2, 0);
    sh.lineTo(0, rh);
    sh.lineTo(rd / 2, 0);
    sh.closePath();
    const gGeo = new THREE.ExtrudeGeometry(sh, { depth: rw - 0.08, bevelEnabled: false });
    gGeo.translate(0, 0, -(rw - 0.08) / 2);
    gGeo.rotateY(Math.PI / 2);
    const gMesh = new THREE.Mesh(gGeo, gableWallMat);
    gMesh.position.set(0, yBase, cz);
    g.add(gMesh);

    const sLen = Math.hypot(rd / 2 + 0.14, rh);
    const sAng = Math.atan2(rh, rd / 2);
    const rMat = mat(roofHex, 0.46, 0.16);
    for (const sz of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.18, 0.08, sLen), rMat);
      panel.position.set(0, yBase + rh / 2 + 0.02, cz + sz * (rd / 4 + 0.03));
      panel.rotation.x = sz * sAng;
      g.add(panel);
    }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.22, 0.09, 0.14), whiteWall);
    ridge.position.set(0, yBase + rh + 0.04, cz);
    g.add(ridge);
  };

  if (clampedLvl === 1) {
    // Lv.1: Gudang Pangan Desa (Rectangular Timber Barn + Gable Roof + Double Barn Doors + Stacked Crates!)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 2.45), mat('#94a3b8', 0.88));
    pad.position.y = 0.08;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 1.15, 1.72),
      new THREE.MeshStandardMaterial({ map: getBambooWallTexture('#d8b88c'), roughness: 0.86 })
    );
    body.position.set(0, 0.74, -0.18);
    // Wide double wooden barn doors + lintel awning
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.88, 0.08), woodDark);
    doorFrame.position.set(0, 0.6, 0.69);
    const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.8, 0.1), crateWood);
    doorLeft.position.set(-0.25, 0.6, 0.7);
    const doorRight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.8, 0.1), crateWood);
    doorRight.position.set(0.25, 0.6, 0.7);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.42), mat('#c2410c', 0.7));
    awning.position.set(0, 1.08, 0.86);
    awning.rotation.x = 0.25;
    g.add(pad, body, doorFrame, doorLeft, doorRight, awning);

    addWarehouseGableRoof(
      1.31,
      -0.18,
      2.68,
      1.76,
      0.56,
      '#b45309',
      new THREE.MeshStandardMaterial({ map: getBambooWallTexture('#d8b88c'), roughness: 0.86 })
    );

    // Wooden pallet with crates & white harvest sacks out front
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.46), woodDark);
    pallet.position.set(-0.88, 0.19, 0.92);
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.32), cardboard);
    crate1.position.set(-1.02, 0.36, 0.92);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.3), crateWood);
    crate2.position.set(-0.68, 0.34, 0.92);
    const sack1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.24), whiteWall);
    sack1.position.set(0.84, 0.32, 0.92);
    const sack2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.24), mat('#fef3c7', 0.9));
    sack2.position.set(1.12, 0.3, 0.92);
    g.add(pallet, crate1, crate2, sack1, sack2);

    return enableShadow(g);
  }

  // Lv.2–5: Modern Industrial Logistics Warehouse with Loading Dock, Rolling Shutters, Roof Vents & Mini Forklift!
  const isMega = clampedLvl >= 4;
  const padW = isMega ? 3.74 : 3.52;
  const padD = isMega ? 2.74 : 2.58;
  const hallW = isMega ? 3.42 : 3.16;
  const hallD = isMega ? 1.88 : 1.76;
  const hallH = isMega ? 1.54 : 1.32;
  const hallZ = -0.26;
  const frontZ = hallZ + hallD / 2;

  // Concrete loading yard + raised concrete loading dock platform
  const apron = new THREE.Mesh(new THREE.BoxGeometry(padW, 0.14, padD), mat('#94a3b8', 0.84));
  apron.position.y = 0.07;
  const dockPlatform = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.12, 0.2, hallD + 0.38), mat('#cbd5e1', 0.78));
  dockPlatform.position.set(0, 0.2, hallZ + 0.14);
  const dockEdge = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.14, 0.06, 0.08), yellowSafety);
  dockEdge.position.set(0, 0.28, frontZ + 0.33);
  g.add(apron, dockPlatform, dockEdge);

  // Main bright insulated steel warehouse hall + lower grey concrete wainscoting + corporate fascia stripe
  const hall = new THREE.Mesh(new THREE.BoxGeometry(hallW, hallH, hallD), isMega ? whiteWall : lightWall);
  hall.position.set(0, 0.3 + hallH / 2, hallZ);
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.04, 0.38, hallD + 0.04), slateMat);
  wainscot.position.set(0, 0.3 + 0.19, hallZ);
  const fasciaCol = isMega ? '#0284c7' : '#d97706';
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.06, 0.16, hallD + 0.06), mat(fasciaCol, 0.4, 0.15));
  fascia.position.set(0, 0.3 + hallH - 0.1, hallZ);
  g.add(hall, wainscot, fascia);

  // Symmetrical 2-slope industrial corrugated steel roof + rooftop vents & skylights!
  addWarehouseGableRoof(
    0.3 + hallH,
    hallZ,
    hallW + 0.04,
    hallD + 0.04,
    isMega ? 0.62 : 0.54,
    isMega ? '#0369a1' : '#0f766e',
    isMega ? whiteWall : lightWall
  );

  // Rooftop stainless rotary turbine ventilators along the ridge
  const ventXs = isMega ? [-1.05, 0, 1.05] : [-0.75, 0.75];
  const roofPeakY = 0.3 + hallH + (isMega ? 0.62 : 0.54);
  for (const vx of ventXs) {
    const vNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), silverSteel);
    vNeck.position.set(vx, roofPeakY + 0.1, hallZ);
    const vCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), whiteWall);
    vCap.scale.set(1, 0.72, 1);
    vCap.position.set(vx, roofPeakY + 0.22, hallZ);
    g.add(vNeck, vCap);
  }

  // Front Loading Dock Rolling Shutter Bays (left bay closed/semi-open, right bay open showing lit interior cargo!)
  const bayXs = isMega ? [-0.28, 0.94] : [-0.72, 0.72];
  bayXs.forEach((bx, bIdx) => {
    const bayW = 0.96;
    const bayH = 0.94;
    // Recessed dark frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.08, bayH + 0.06, 0.08), slateMat);
    frame.position.set(bx, 0.3 + bayH / 2, frontZ + 0.01);
    g.add(frame);

    if (bIdx === 1) {
      // Open loading bay showing warm lit interior & stacked warehouse cargo boxes!
      const inside = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.04, bayH - 0.04, 0.09), warmInside);
      inside.position.set(bx, 0.3 + bayH / 2, frontZ + 0.015);
      const shutterRolled = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.02, 0.24, 0.11), silverSteel);
      shutterRolled.position.set(bx, 0.3 + bayH - 0.12, frontZ + 0.02);
      const innerBox1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.14), cardboard);
      innerBox1.position.set(bx - 0.2, 0.46, frontZ + 0.04);
      const innerBox2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.14), crateWood);
      innerBox2.position.set(bx + 0.18, 0.45, frontZ + 0.04);
      const innerBox3 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.14), mat('#f59e0b', 0.75));
      innerBox3.position.set(bx - 0.16, 0.7, frontZ + 0.04);
      g.add(inside, shutterRolled, innerBox1, innerBox2, innerBox3);
    } else {
      // Corrugated steel rolling shutter with horizontal ribs
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.04, bayH - 0.04, 0.1), silverSteel);
      shutter.position.set(bx, 0.3 + bayH / 2, frontZ + 0.015);
      g.add(shutter);
      for (let r = 0; r < 4; r++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.06, 0.025, 0.115), slateMat);
        rib.position.set(bx, 0.44 + r * 0.2, frontZ + 0.02);
        g.add(rib);
      }
    }

    // Yellow protective dock bollards flanking each loading bay
    for (const dir of [-1, 1]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.34, 8), yellowSafety);
      bollard.position.set(bx + dir * (bayW / 2 + 0.08), 0.46, frontZ + 0.14);
      g.add(bollard);
    }
  });

  // Loading Dock Protective Canopy Awning over bays
  const dockCanopy = new THREE.Mesh(new THREE.BoxGeometry(hallW - 0.14, 0.07, 0.46), mat(fasciaCol, 0.4));
  dockCanopy.position.set(0, 0.3 + 1.04, frontZ + 0.22);
  dockCanopy.rotation.x = 0.14;
  g.add(dockCanopy);

  // Stacked cargo pallets outside the loading bay
  const palletOut = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.44), woodDark);
  palletOut.position.set(1.12, 0.17, frontZ + 0.56);
  const cBoxA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), cardboard);
  cBoxA.position.set(0.96, 0.34, frontZ + 0.56);
  const cBoxB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.32), crateWood);
  cBoxB.position.set(1.3, 0.33, frontZ + 0.56);
  const cBoxTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), mat('#f59e0b', 0.75));
  cBoxTop.position.set(1.12, 0.58, frontZ + 0.56);
  g.add(palletOut, cBoxA, cBoxB, cBoxTop);

  if (isMega) {
    // Lv.4-5 Extras: Glass Warehouse Dispatch Office Window on left + Cold-Storage HVAC Unit + Cute Mini Yellow Forklift!
    const officeWin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.08), skyGlass);
    officeWin.position.set(-1.26, 0.88, frontZ + 0.015);
    const officeSign = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.09), yellowSafety);
    officeSign.position.set(-1.26, 1.24, frontZ + 0.02);
    g.add(officeWin, officeSign);

    // Side cold-storage chiller unit
    const chiller = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.72), silverSteel);
    chiller.position.set(hallW / 2 + 0.15, 0.64, hallZ);
    const fanGrill = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), slateMat);
    fanGrill.rotation.z = Math.PI / 2;
    fanGrill.position.set(hallW / 2 + 0.31, 0.68, hallZ);
    g.add(chiller, fanGrill);

    // Cute Detailed Mini Yellow Forklift parked cleanly on front-left loading apron!
    const fl = new THREE.Group();
    fl.position.set(-1.02, 0.14, frontZ + 0.56);
    fl.rotation.y = Math.PI / 2; // Facing right toward the cargo pallets!
    const flBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.56), yellowSafety);
    flBody.position.set(0, 0.2, -0.05);
    const flCounter = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.18), mat('#1e293b', 0.6));
    flCounter.position.set(0, 0.2, -0.32);
    const flCageTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.36), mat('#1e293b', 0.5));
    flCageTop.position.set(0, 0.64, -0.06);
    for (const [cx, cz] of [
      [-0.17, -0.22],
      [0.17, -0.22],
      [-0.17, 0.1],
      [0.17, 0.1],
    ]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.035), mat('#1e293b', 0.5));
      post.position.set(cx, 0.46, cz);
      fl.add(post);
    }
    const flMast = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.05), mat('#334155', 0.5));
    flMast.position.set(0, 0.38, 0.25);
    for (const fx of [-0.1, 0.1]) {
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.36), silverSteel);
      fork.position.set(fx, 0.12, 0.42);
      fl.add(fork);
    }
    const forkCrate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.26), cardboard);
    forkCrate.position.set(0, 0.26, 0.44);
    for (const [wx, wz] of [
      [-0.22, -0.22],
      [0.22, -0.22],
      [-0.22, 0.14],
      [0.22, 0.14],
    ]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), mat('#18181b', 0.85));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.09, wz);
      fl.add(wheel);
    }
    fl.add(flBody, flCounter, flCageTop, flMast, forkCrate);
    g.add(fl);
  }

  return enableShadow(g);
}

/** Procedural Voxel Chicken, Goat, or Cow */
export function createAnimalMesh(species: AnimalSpecies): THREE.Group {
  const g = new THREE.Group();

  if (species === 'chicken') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.24, 0.36),
      mat('#fffbeb', 0.8)
    );
    body.position.y = 0.22;
    g.add(body);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      mat('#ffffff', 0.8)
    );
    head.position.set(0, 0.38, 0.18);
    g.add(head);

    const comb = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.08, 0.12),
      mat('#ef4444', 0.7)
    );
    comb.position.set(0, 0.5, 0.18);
    g.add(comb);

    const beak = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.06, 0.1),
      mat('#f59e0b', 0.7)
    );
    beak.position.set(0, 0.36, 0.3);
    g.add(beak);
  } else if (species === 'goat') {
    const legGeo = new THREE.BoxGeometry(0.08, 0.24, 0.08);
    const legMat = mat('#78716c');
    for (const [lx, lz] of [
      [-0.12, -0.18],
      [0.12, -0.18],
      [-0.12, 0.18],
      [0.12, 0.18],
    ]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, 0.12, lz);
      g.add(leg);
    }

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.28, 0.52),
      mat('#e7e5e4', 0.85)
    );
    body.position.y = 0.36;
    g.add(body);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 0.26),
      mat('#d6d3d1', 0.85)
    );
    head.position.set(0, 0.52, 0.32);
    g.add(head);

    const hornGeo = new THREE.BoxGeometry(0.04, 0.12, 0.04);
    const hornMat = mat('#57534e');
    const h1 = new THREE.Mesh(hornGeo, hornMat);
    h1.position.set(-0.07, 0.67, 0.28);
    const h2 = h1.clone();
    h2.position.x = 0.07;
    g.add(h1, h2);
  } else {
    // Sapi Bali / Sapi Perah
    const legGeo = new THREE.BoxGeometry(0.11, 0.3, 0.11);
    const legMat = mat('#334155');
    for (const [lx, lz] of [
      [-0.18, -0.26],
      [0.18, -0.26],
      [-0.18, 0.26],
      [0.18, 0.26],
    ]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, 0.15, lz);
      g.add(leg);
    }

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.38, 0.72),
      mat('#f8fafc', 0.82)
    );
    body.position.y = 0.48;
    g.add(body);

    const spot1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.18, 0.24),
      mat('#1e293b', 0.85)
    );
    spot1.position.set(0, 0.52, -0.05);
    g.add(spot1);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.28, 0.3),
      mat('#f8fafc', 0.82)
    );
    head.position.set(0, 0.62, 0.44);
    g.add(head);

    const snout = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.12, 0.1),
      mat('#fda4af', 0.8)
    );
    snout.position.set(0, 0.54, 0.6);
    g.add(snout);

    const hornGeo = new THREE.BoxGeometry(0.05, 0.1, 0.05);
    const hornMat = mat('#d4a373');
    const h1 = new THREE.Mesh(hornGeo, hornMat);
    h1.position.set(-0.12, 0.8, 0.42);
    const h2 = h1.clone();
    h2.position.x = 0.12;
    g.add(h1, h2);
  }

  return enableShadow(g);
}

/** Lush Procedural Crop cluster for a Nusantara farm plot */
export function createCropMesh(cropId: CropId): THREE.Group {
  const g = new THREE.Group();

  if (cropId === 'grass') {
    // RUMPUT GAJAH (Pennisetum purpureum): 6 lush arching fountain-like tufts of broad elephant grass blades!
    const clumps: [number, number][] = [
      [-0.44, -0.34],
      [0.02, -0.36],
      [0.46, -0.32],
      [-0.42, 0.34],
      [0.04, 0.36],
      [0.46, 0.34],
    ];
    const bladeCols = ['#22c55e', '#16a34a', '#65a30d', '#15803d'];
    clumps.forEach(([cx, cz], cIdx) => {
      const tuft = new THREE.Group();
      tuft.position.set(cx, 0, cz);
      for (let b = 0; b < 6; b++) {
        const ang = (b / 6) * Math.PI * 2 + cIdx * 0.4;
        const h = 0.56 + (b % 3) * 0.14;
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.065, h, 0.022),
          mat(bladeCols[(b + cIdx) % bladeCols.length], 0.84)
        );
        blade.position.set(Math.cos(ang) * 0.1, h * 0.46, Math.sin(ang) * 0.1);
        blade.rotation.y = -ang + Math.PI / 2;
        blade.rotation.x = 0.34 + (b % 2) * 0.18;
        tuft.add(blade);
      }
      g.add(tuft);
    });
  } else if (cropId === 'corn') {
    // JAGUNG MANIS: 6 realistic maize stalks with arching leaves, husked golden corn cobs & top corn tassel!
    const stalks: [number, number][] = [
      [-0.44, -0.36],
      [0.0, -0.36],
      [0.44, -0.36],
      [-0.44, 0.34],
      [0.0, 0.34],
      [0.44, 0.34],
    ];
    const stalkMat = mat('#4d7c0f', 0.85);
    const leafMat = mat('#22c55e', 0.82);
    const huskMat = mat('#84cc16', 0.8);
    const cobMat = mat('#facc15', 0.55);
    const tasselMat = mat('#d97706', 0.88);

    stalks.forEach(([sx, sz], idx) => {
      const plant = new THREE.Group();
      plant.position.set(sx, 0, sz);
      plant.rotation.y = idx * 0.7;

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.96, 6), stalkMat);
      stem.position.y = 0.48;
      plant.add(stem);

      // 4 arching long maize leaves
      for (let l = 0; l < 4; l++) {
        const ang = (l / 4) * Math.PI * 2 + 0.4;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.36), leafMat);
        leaf.position.set(Math.sin(ang) * 0.14, 0.32 + l * 0.13, Math.cos(ang) * 0.14);
        leaf.rotation.y = ang;
        leaf.rotation.x = 0.48;
        plant.add(leaf);
      }

      // 2 golden corn cobs wrapped in green husk sticking out at realistic angle
      for (const side of [-1, 1]) {
        const cobGroup = new THREE.Group();
        cobGroup.position.set(side * 0.05, 0.52 + (side > 0 ? 0.08 : 0), 0);
        cobGroup.rotation.z = -side * 0.46;
        const husk = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.13, 6), huskMat);
        husk.position.y = 0.04;
        const cob = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.2, 7), cobMat);
        cob.position.y = 0.14;
        cobGroup.add(husk, cob);
        plant.add(cobGroup);
      }

      // Feathery corn tassel crowning the top
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 5), tasselMat);
      tassel.position.y = 1.04;
      plant.add(tassel);

      g.add(plant);
    });
  } else if (cropId === 'rice') {
    // PADI NUSANTARA: 9 classic Indonesian sawah rice clumps (rumpun padi) with drooping golden grain panicles!
    const clumps: [number, number][] = [
      [-0.46, -0.44],
      [0.0, -0.44],
      [0.46, -0.44],
      [-0.46, 0.02],
      [0.0, 0.02],
      [0.46, 0.02],
      [-0.46, 0.46],
      [0.0, 0.46],
      [0.46, 0.46],
    ];
    const leafMat = mat('#4d7c0f', 0.86);
    const stemMat = mat('#84cc16', 0.84);
    const grainMat = mat('#eab308', 0.72);
    const grainBright = mat('#facc15', 0.7);

    clumps.forEach(([rx, rz], idx) => {
      const rumpun = new THREE.Group();
      rumpun.position.set(rx, 0, rz);

      // Base green leaf shoots
      for (let b = 0; b < 4; b++) {
        const ang = (b / 4) * Math.PI * 2 + idx * 0.5;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.015), leafMat);
        leaf.position.set(Math.cos(ang) * 0.06, 0.22, Math.sin(ang) * 0.06);
        leaf.rotation.y = -ang;
        leaf.rotation.z = 0.28;
        rumpun.add(leaf);
      }

      // 3 gracefully drooping golden rice panicles (bulir padi merunduk)
      for (let p = 0; p < 3; p++) {
        const ang = (p / 3) * Math.PI * 2 + idx * 0.8;
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.56, 5), stemMat);
        stalk.position.set(Math.cos(ang) * 0.04, 0.28, Math.sin(ang) * 0.04);
        stalk.rotation.z = -Math.cos(ang) * 0.26;
        stalk.rotation.x = Math.sin(ang) * 0.26;

        const ear = new THREE.Mesh(
          new THREE.ConeGeometry(0.052, 0.24, 6),
          p % 2 === 0 ? grainMat : grainBright
        );
        ear.position.set(Math.cos(ang) * 0.14, 0.54, Math.sin(ang) * 0.14);
        // Drooping outward & downward like heavy ripe rice grains!
        ear.rotation.z = -Math.cos(ang) * 1.15;
        ear.rotation.x = Math.sin(ang) * 1.15;
        rumpun.add(stalk, ear);
      }
      g.add(rumpun);
    });
  } else if (cropId === 'tomato') {
    // TOMAT AJIR BAMBU: 4 lush staked Nusantara tomato vines with bamboo trellises, compound leaves & glossy red tomatoes!
    const vines: [number, number][] = [
      [-0.38, -0.32],
      [0.38, -0.32],
      [-0.38, 0.34],
      [0.38, 0.34],
    ];
    const stakeMat = mat('#a67c52', 0.88);
    const leafDark = mat('#15803d', 0.84);
    const leafMid = mat('#16a34a', 0.82);
    const redMat = mat('#dc2626', 0.32, 0.12);
    const blossomMat = mat('#fde047', 0.6);

    // Horizontal bamboo crossbar connecting stakes in each row
    for (const rz of [-0.32, 0.34]) {
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 5), stakeMat);
      cross.rotation.z = Math.PI / 2;
      cross.position.set(0, 0.58, rz);
      g.add(cross);
    }

    vines.forEach(([vx, vz], idx) => {
      const vine = new THREE.Group();
      vine.position.set(vx, 0, vz);

      // Vertical bamboo stake (ajir)
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.84, 5), stakeMat);
      stake.position.y = 0.42;
      vine.add(stake);

      // Layered bushy dark-green foliage clusters
      const f1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), leafDark);
      f1.scale.set(1.1, 0.85, 1.1);
      f1.position.set(0, 0.26, 0);
      const f2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), leafMid);
      f2.position.set(0.04, 0.5, -0.02);
      const f3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), leafDark);
      f3.position.set(-0.04, 0.68, 0.03);
      vine.add(f1, f2, f3);

      // 4 glossy ruby-red tomatoes hanging around the vine + yellow blossom
      const fruitOffsets: [number, number, number][] = [
        [0.16, 0.28, 0.12],
        [-0.15, 0.34, 0.13],
        [0.12, 0.52, -0.11],
        [-0.12, 0.56, 0.09],
      ];
      fruitOffsets.forEach(([fx, fy, fz]) => {
        const tom = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), redMat);
        tom.scale.set(1.05, 0.92, 1.05);
        tom.position.set(fx, fy, fz);
        vine.add(tom);
      });
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 5), blossomMat);
      flower.position.set(idx % 2 === 0 ? 0.08 : -0.08, 0.74, 0.08);
      vine.add(flower);

      g.add(vine);
    });
  } else {
    // STROBERI BEDENGAN: 6 low leafy emerald rosettes with white flowers & vivid red heart-shaped strawberries with green caps!
    const plants: [number, number][] = [
      [-0.44, -0.32],
      [0.0, -0.32],
      [0.44, -0.32],
      [-0.44, 0.32],
      [0.0, 0.32],
      [0.44, 0.32],
    ];
    const leafDark = mat('#15803d', 0.84);
    const leafBright = mat('#22c55e', 0.82);
    const berryMat = mat('#e11d48', 0.34, 0.1);
    const petalMat = mat('#ffffff', 0.6);
    const centerMat = mat('#facc15', 0.5);

    plants.forEach(([px, pz], idx) => {
      const bush = new THREE.Group();
      bush.position.set(px, 0, pz);

      // Low radial star of 5 trifoliate strawberry leaves hugging the mound
      for (let l = 0; l < 5; l++) {
        const ang = (l / 5) * Math.PI * 2 + idx * 0.4;
        const leaf = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.11, 0),
          l % 2 === 0 ? leafDark : leafBright
        );
        leaf.scale.set(1.25, 0.45, 0.95);
        leaf.position.set(Math.cos(ang) * 0.12, 0.1, Math.sin(ang) * 0.12);
        leaf.rotation.y = ang;
        bush.add(leaf);
      }

      // 3 plump vivid red cone/heart strawberries with tiny green calyx caps
      for (let s = 0; s < 3; s++) {
        const ang = (s / 3) * Math.PI * 2 + idx * 0.9;
        const bx = Math.cos(ang) * 0.16;
        const bz = Math.sin(ang) * 0.16;
        const berry = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.12, 7), berryMat);
        berry.rotation.x = Math.PI;
        berry.position.set(bx, 0.12, bz);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.025, 6), leafBright);
        cap.position.set(bx, 0.18, bz);
        bush.add(berry, cap);
      }

      // Tiny white strawberry blossom on top
      const petal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 6), petalMat);
      petal.position.set(0, 0.18, 0);
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), centerMat);
      center.position.set(0, 0.195, 0);
      bush.add(petal, center);

      g.add(bush);
    });
  }

  return enableShadow(g);
}

/** Procedural low-poly fish for pond animation */
export function createFishMesh(species: FishSpecies): THREE.Group {
  const g = new THREE.Group();
  const colorMap: Record<FishSpecies, string> = {
    catfish: '#334155',
    tilapia: '#fb923c',
    gourami: '#c084fc',
    patin: '#94a3b8',
    carp: '#f59e0b',
    milkfish: '#38bdf8',
    shrimp: '#fb7185',
    arowana: '#ef4444',
  };
  const color = colorMap[species] ?? '#64748b';
  const len = species === 'arowana' ? 0.5 : species === 'shrimp' ? 0.28 : 0.34;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.1, len),
    mat(color, 0.35, 0.15)
  );
  g.add(body);
  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.14, 0.15),
    mat(species === 'arowana' ? '#facc15' : color, 0.4)
  );
  tail.position.z = -len / 2 - 0.06;
  g.add(tail);
  if (species === 'arowana' || species === 'carp') {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, len * 0.55), mat('#fde047', 0.35));
    fin.position.set(0, 0.08, -0.02);
    g.add(fin);
  }
  return enableShadow(g, false, false);
}

/** Bamboo water spout (Pancoran Bambu) + floating lotus leaves for Nusantara Empang */
export function createEmpangDecor(): THREE.Group {
  const g = new THREE.Group();
  const bambooMat = mat('#7aa647', 0.8);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.65, 6), bambooMat);
  post.position.set(-1.35, 0.42, -0.95);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.65, 6), bambooMat);
  spout.position.set(-1.12, 0.62, -0.95);
  spout.rotation.z = -1.25;
  const splash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.08, 0.45, 6),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.72 })
  );
  splash.position.set(-0.82, 0.36, -0.95);
  g.add(post, spout, splash);

  // Lotus pads & pink blossom
  for (const [lx, lz, hasFlower] of [
    [0.95, 0.68, true],
    [1.18, 0.45, false],
    [-0.95, 0.72, false],
  ] as [number, number, boolean][]) {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.03, 7),
      mat('#16a34a', 0.85)
    );
    pad.position.set(lx, 0.29, lz);
    g.add(pad);
    if (hasFlower) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 5), mat('#f472b6', 0.6));
      fl.position.set(lx, 0.35, lz);
      g.add(fl);
    }
  }
  return enableShadow(g, false, true);
}

/** Authentic Nusantara Processing Facilities — visually evolve from Lv.1 Desa -> Lv.2 Modern -> Lv.3 Pabrik Otomatis! */
export function createFacilityMesh(
  id: FacilityId,
  unlocked: boolean,
  level: BuildingLevel = 1
): { group: THREE.Group; spinner?: THREE.Object3D; smokeAnchor?: THREE.Vector3 } {
  const g = new THREE.Group();
  const stonePad = mat(level >= 3 ? '#475569' : level === 2 ? '#64748b' : '#8d8478', 0.85);
  const teak = mat('#5c381c', 0.88);

  if (!unlocked) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.9), stonePad);
    pad.position.y = 0.07;
    g.add(pad);
    // Bamboo corner stakes marking construction site
    for (const [sx, sz] of [
      [-0.85, -0.7],
      [0.85, -0.7],
      [-0.85, 0.7],
      [0.85, 0.7],
    ]) {
      const stake = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.42, 5),
        mat('#b59258')
      );
      stake.position.set(sx, 0.26, sz);
      g.add(stake);
    }
    return { group: enableShadow(g, false, true) };
  }

  let spinner: THREE.Object3D | undefined;
  let smokeAnchor: THREE.Vector3 | undefined;

  const basePad = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.14, 1.95),
    level >= 3 ? mat('#cbd5e1', 0.78) : stonePad
  );
  basePad.position.y = 0.07;
  g.add(basePad);

  const whiteWall = mat('#f8fafc', 0.45);
  const silverSteel = mat('#e2e8f0', 0.35, 0.2);
  const skyGlass = mat('#60a5fa', 0.16, 0.16);
  const goldAccent = mat('#fbbf24', 0.32, 0.22);

  // Clean watertight 2-slope symmetrical gabled roof helper for processing halls
  const addMiniGableRoof = (
    cx: number,
    yBase: number,
    cz: number,
    rw: number,
    rd: number,
    rh: number,
    roofHex: string,
    gableMat: THREE.Material
  ) => {
    const sh = new THREE.Shape();
    sh.moveTo(-rd / 2, 0);
    sh.lineTo(0, rh);
    sh.lineTo(rd / 2, 0);
    sh.closePath();
    const gGeo = new THREE.ExtrudeGeometry(sh, { depth: rw - 0.06, bevelEnabled: false });
    gGeo.translate(0, 0, -(rw - 0.06) / 2);
    gGeo.rotateY(Math.PI / 2);
    const gMesh = new THREE.Mesh(gGeo, gableMat);
    gMesh.position.set(cx, yBase, cz);
    g.add(gMesh);

    const sLen = Math.hypot(rd / 2 + 0.1, rh);
    const sAng = Math.atan2(rh, rd / 2);
    const rMat = mat(roofHex, 0.48, 0.15);
    for (const sz of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.14, 0.07, sLen), rMat);
      panel.position.set(cx, yBase + rh / 2 + 0.02, cz + sz * (rd / 4 + 0.02));
      panel.rotation.x = sz * sAng;
      g.add(panel);
    }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.18, 0.08, 0.11), whiteWall);
    ridge.position.set(cx, yBase + rh + 0.04, cz);
    g.add(ridge);
  };

  if (id === 'mill') {
    // LUMBUNG & PENGOLAHAN PADI: Lv.1 Lumbung Desa -> Lv.2 Penggilingan + 1 Silo -> Lv.3 Pabrik Beras Modern + 2 Silo Baja Kembar!
    if (level === 1) {
      const walls = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.92, 1.22),
        new THREE.MeshStandardMaterial({ map: getBambooWallTexture('#d9b98b'), roughness: 0.88 })
      );
      walls.position.set(-0.12, 0.8, -0.05);
      g.add(walls);

      for (const [px, pz] of [
        [-0.72, -0.54],
        [0.48, -0.54],
        [-0.72, 0.44],
        [0.48, 0.44],
      ]) {
        const stilt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), teak);
        stilt.position.set(px, 0.28, pz);
        g.add(stilt);
      }

      const roof = new THREE.Mesh(
        createHipRoofGeo(1.78, 1.54, 0.86),
        new THREE.MeshStandardMaterial({ map: getRoofTileTexture('#9a3412'), roughness: 0.78 })
      );
      roof.position.set(-0.12, 1.66, -0.05);
      g.add(roof);

      const wheel = new THREE.Group();
      wheel.position.set(0.72, 0.78, 0);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 12), teak);
      rim.rotation.y = Math.PI / 2;
      const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), teak);
      const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.7), teak);
      wheel.add(rim, sp1, sp2);
      g.add(wheel);
      spinner = wheel;

      for (const sx of [-0.45, -0.15]) {
        const sack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.22), mat('#f5f5f4', 0.92));
        sack.position.set(sx, 0.28, 0.68);
        g.add(sack);
      }
    } else if (level === 2) {
      // Lv.2 Modern Cream Rice Mill + 1 Silver Grain Silo + Conveyor Chute
      const hall = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.98, 1.24), mat('#fef3c7', 0.65));
      hall.position.set(-0.36, 0.63, -0.08);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 0.06), skyGlass);
      win.position.set(-0.36, 0.8, 0.55);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.06), teak);
      door.position.set(-0.36, 0.38, 0.55);
      g.add(hall, win, door);
      addMiniGableRoof(-0.36, 1.12, -0.08, 1.22, 1.28, 0.44, '#c2410c', mat('#fef3c7', 0.65));

      // 1 Silver Steel Grain Silo on right
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 1.22, 14), silverSteel);
      silo.position.set(0.64, 0.75, -0.12);
      const siloBand = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 14), goldAccent);
      siloBand.position.set(0.64, 0.95, -0.12);
      const siloCap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.36, 14), mat('#d97706', 0.45));
      siloCap.position.set(0.64, 1.54, -0.12);
      const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.76, 8), silverSteel);
      chute.rotation.z = 1.05;
      chute.position.set(0.24, 1.24, -0.12);
      g.add(silo, siloBand, siloCap, chute);

      // Spinning golden mill gear on left side
      const gear = new THREE.Group();
      gear.position.set(-1.0, 0.68, -0.08);
      const gRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 12), goldAccent);
      gRim.rotation.y = Math.PI / 2;
      const gSp1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.06), goldAccent);
      const gSp2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.54), goldAccent);
      gear.add(gRim, gSp1, gSp2);
      g.add(gear);
      spinner = gear;

      // Stacked rice sacks on wooden pallet
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.38), teak);
      pallet.position.set(0.55, 0.17, 0.64);
      g.add(pallet);
      for (const sx of [0.38, 0.68]) {
        const sack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.26), whiteWall);
        sack.position.set(sx, 0.31, 0.64);
        g.add(sack);
      }
    } else {
      // Lv.3 (MAX): Pabrik Beras & Twin Automated Grain Silos (Bright White-Gold Industrial Rice Mill!)
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.29, 0.03, 1.99), goldAccent);
      goldTrim.position.y = 0.145;
      g.add(goldTrim);

      // Left: Sleek White Automated Milling Hall with Warm Amber Gable Roof
      const hall = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 1.48), whiteWall);
      hall.position.set(-0.46, 0.7, -0.06);
      const hallWindow = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.36, 0.06), skyGlass);
      hallWindow.position.set(-0.46, 0.94, 0.69);
      const rollDoor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.06), silverSteel);
      rollDoor.position.set(-0.46, 0.4, 0.69);
      const hallBanner = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.1, 1.52), goldAccent);
      hallBanner.position.set(-0.46, 1.24, -0.06);
      g.add(hall, hallWindow, rollDoor, hallBanner);
      addMiniGableRoof(-0.46, 1.28, -0.06, 1.16, 1.52, 0.44, '#d97706', whiteWall);

      // Right: Twin Tall Stainless-Steel Automated Grain Silos + Overhead Grain Conveyor Bridge!
      for (const sz of [-0.46, 0.32]) {
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 1.38, 16), silverSteel);
        silo.position.set(0.6, 0.83, sz);
        const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 16), goldAccent);
        band1.position.set(0.6, 1.12, sz);
        const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 16), mat('#d97706', 0.4));
        band2.position.set(0.6, 0.48, sz);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.36, 16), mat('#f59e0b', 0.38, 0.2));
        cone.position.set(0.6, 1.7, sz);
        g.add(silo, band1, band2, cone);
      }
      // Elevated steel auger bridge linking twin silos to milling hall
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.18), mat('#f59e0b', 0.4));
      bridge.position.set(0.14, 1.56, -0.08);
      const siloLink = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.82), silverSteel);
      siloLink.position.set(0.6, 1.56, -0.07);
      g.add(bridge, siloLink);

      // Spinning golden turbine wheel on front-left wall
      const turbine = new THREE.Group();
      turbine.position.set(-1.06, 0.78, -0.06);
      const tRim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 8, 14), goldAccent);
      tRim.rotation.y = Math.PI / 2;
      const tSp1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.06), goldAccent);
      const tSp2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.58), goldAccent);
      turbine.add(tRim, tSp1, tSp2);
      g.add(turbine);
      spinner = turbine;

      // Clean white stacked rice bags on front loading apron
      for (const sx of [0.18, 0.46, 0.74]) {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.22), whiteWall);
        bag.position.set(sx, 0.24, 0.78);
        g.add(bag);
      }
    }
  } else if (id === 'composter') {
    // RUMAH KOMPOS ORGANIK: Lv.1 Saung Kompos -> Lv.2 3-Bak Fermentasi Modern -> Lv.3 Pabrik Pupuk Rotary Drum Otomatis!
    if (level === 1) {
      for (const bx of [-0.46, 0.46]) {
        const bin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.74), teak);
        bin.position.set(bx, 0.4, -0.04);
        const pile = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.26, 7), mat('#65a30d', 0.9));
        pile.position.set(bx, 0.74, -0.04);
        g.add(bin, pile);
      }
      for (const [px, pz] of [
        [-0.86, -0.48],
        [0.86, -0.48],
        [-0.86, 0.44],
        [0.86, 0.44],
      ]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 1.08, 6), teak);
        post.position.set(px, 0.68, pz);
        g.add(post);
      }
      addMiniGableRoof(0, 1.2, -0.02, 1.94, 1.18, 0.38, '#3f6212', teak);
    } else if (level === 2) {
      // Lv.2: 3 Concrete Composting Fermentation Bays (Fresh -> Active -> Rich Humus) under White-Steel Eco Canopy!
      const bayColors = ['#22c55e', '#84cc16', '#713f12'];
      for (let i = 0; i < 3; i++) {
        const bx = -0.62 + i * 0.62;
        const bayWall = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.88), mat('#e2e8f0', 0.72));
        bayWall.position.set(bx, 0.41, -0.14);
        const mound = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 7), mat(bayColors[i], 0.88));
        mound.position.set(bx, 0.74, -0.14);
        g.add(bayWall, mound);
      }
      for (const [px, pz] of [
        [-0.94, -0.62],
        [0.94, -0.62],
        [-0.94, 0.36],
        [0.94, 0.36],
      ]) {
        const steelPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.15, 0.07), silverSteel);
        steelPost.position.set(px, 0.72, pz);
        g.add(steelPost);
      }
      addMiniGableRoof(0, 1.28, -0.14, 2.02, 1.18, 0.36, '#16a34a', whiteWall);
      // Green compost fertilizer sacks in front
      for (const sx of [-0.45, -0.15, 0.15]) {
        const sack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.2), mat('#16a34a', 0.75));
        sack.position.set(sx, 0.28, 0.68);
        g.add(sack);
      }
    } else {
      // Lv.3 (MAX): Pabrik Pupuk Organik Modern — Spinning Horizontal Rotary Composter Drum + Eco Bagging Tower!
      const ecoTrim = new THREE.Mesh(new THREE.BoxGeometry(2.29, 0.03, 1.99), mat('#22c55e', 0.5));
      ecoTrim.position.y = 0.145;
      g.add(ecoTrim);

      // Sturdy white-steel A-frame cradles supporting the rotary composting drum
      for (const cx of [-0.74, 0.18]) {
        const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.76), silverSteel);
        cradle.position.set(cx, 0.45, -0.18);
        g.add(cradle);
      }

      // Rotating Industrial Horizontal Rotary Drum (spins continuously!)
      const drumGroup = new THREE.Group();
      drumGroup.position.set(-0.28, 0.86, -0.18);
      const drumCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.22, 16), mat('#16a34a', 0.42, 0.15));
      drumCyl.rotation.z = Math.PI / 2;
      drumGroup.add(drumCyl);
      for (const rx of [-0.44, 0, 0.44]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.08, 16), whiteWall);
        ring.rotation.z = Math.PI / 2;
        ring.position.x = rx;
        drumGroup.add(ring);
      }
      // Visible paddles/ribs on exterior so rotation is unmistakable!
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.06), mat('#86efac', 0.45));
        rib.position.set(0, Math.cos(ang) * 0.4, Math.sin(ang) * 0.4);
        drumGroup.add(rib);
      }
      g.add(drumGroup);
      spinner = drumGroup;

      // Top bio-waste feed hopper above left end of drum
      const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.34, 8), silverSteel);
      hopper.position.set(-0.74, 1.42, -0.18);
      const bioFill = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 8), mat('#84cc16', 0.85));
      bioFill.position.set(-0.74, 1.57, -0.18);
      g.add(hopper, bioFill);

      // Right side: White Automated Eco-Bagging & Control Silo
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.24, 0.88), whiteWall);
      tower.position.set(0.68, 0.76, -0.12);
      const towerTop = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.94), mat('#16a34a', 0.4));
      towerTop.position.set(0.68, 1.4, -0.12);
      const ledPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.22, 0.05),
        new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 1.0 })
      );
      ledPanel.position.set(0.68, 0.96, 0.33);
      g.add(tower, towerTop, ledPanel);

      // Front wooden pallet stacked neatly with green organic fertilizer bags!
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.44), teak);
      pallet.position.set(-0.14, 0.17, 0.62);
      g.add(pallet);
      for (const sx of [-0.52, -0.22, 0.08, 0.36]) {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.28), mat('#15803d', 0.72));
        bag.position.set(sx, 0.3, 0.62);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.29), mat('#bef264', 0.6));
        stripe.position.set(sx, 0.32, 0.62);
        g.add(bag, stripe);
      }
    }
  } else if (id === 'biogas') {
    const darkMetal = mat('#334155', 0.45, 0.25);
    const yellowPipe = mat('#facc15', 0.38, 0.2);

    if (level === 1) {
      // Lv.1: REALISTIC NUSANTARA VILLAGE FIXED-DOME BIO-GAS DIGESTER (Model BIRU Desa)
      const brickMat = mat('#a34a28', 0.88);
      const concreteMat = mat('#9ca3af', 0.85);

      // 1. Brick Cattle Manure Mixing Inlet Tank
      const inletTank = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.62), brickMat);
      inletTank.position.set(-0.74, 0.38, 0.32);
      const inletSlurry = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), mat('#5c3d1e', 0.95));
      inletSlurry.position.set(-0.74, 0.6, 0.32);
      const mixerStick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.65, 5), teak);
      mixerStick.position.set(-0.74, 0.82, 0.32);
      mixerStick.rotation.z = 0.25;
      g.add(inletTank, inletSlurry, mixerStick);

      // 2. Half-Buried Earth/Concrete Fixed-Dome Digester
      const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 0.36, 10), mat('#6b5a46', 0.94));
      mound.position.set(-0.08, 0.3, -0.18);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        concreteMat
      );
      dome.position.set(-0.08, 0.46, -0.18);
      const manhole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.14, 8), darkMetal);
      manhole.position.set(-0.08, 1.03, -0.18);
      g.add(mound, dome, manhole);

      // 3. Outlet Bio-Slurry Tank
      const outletTank = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.54), brickMat);
      outletTank.position.set(-0.72, 0.3, -0.48);
      const bioSlurry = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), mat('#4d7c0f', 0.7));
      bioSlurry.position.set(-0.72, 0.46, -0.48);
      g.add(outletTank, bioSlurry);

      // 4. Yellow Gas Pipe + Shed + Gas Cylinders + Blue Pilot Flame
      const pipeVert = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 6), yellowPipe);
      pipeVert.position.set(-0.08, 1.18, -0.18);
      const pipeHoriz = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.88, 6), yellowPipe);
      pipeHoriz.rotation.z = Math.PI / 2;
      pipeHoriz.position.set(0.36, 1.3, -0.18);
      const pipeDrop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 6), yellowPipe);
      pipeDrop.position.set(0.78, 0.98, -0.18);
      g.add(pipeVert, pipeHoriz, pipeDrop);

      for (const [px, pz] of [
        [0.45, -0.58],
        [1.02, -0.58],
        [0.45, 0.56],
        [1.02, 0.56],
      ]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), teak);
        post.position.set(px, 0.6, pz);
        g.add(post);
      }
      const shedRoof = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.08, 1.36),
        new THREE.MeshStandardMaterial({ map: getRoofTileTexture('#334155'), roughness: 0.7 })
      );
      shedRoof.position.set(0.74, 1.1, 0);
      shedRoof.rotation.z = -0.14;
      g.add(shedRoof);

      for (const [cx, cz, col] of [
        [0.72, -0.22, '#10b981'],
        [0.72, 0.12, '#10b981'],
        [0.72, 0.42, '#0284c7'],
      ] as [number, number, string][]) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.44, 10), mat(col, 0.38, 0.2));
        cyl.position.set(cx, 0.38, cz);
        g.add(cyl);
      }
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.18, 6),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 1.8 })
      );
      flame.position.set(0.28, 0.42, 0.52);
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.24, 8), darkMetal);
      burner.position.set(0.28, 0.24, 0.52);
      g.add(burner, flame);
    } else if (level === 2) {
      // Lv.2: Semi-Modern Concrete Bio-Gas Reactor + Green Membrane Dome + Compressor Kiosk
      const concretePad = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.06, 1.85), mat('#cbd5e1', 0.75));
      concretePad.position.y = 0.16;
      g.add(concretePad);

      const tankBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.58, 16), mat('#e2e8f0', 0.6));
      tankBase.position.set(-0.36, 0.48, -0.2);
      const tankBand = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 16), mat('#0f766e', 0.45));
      tankBand.position.set(-0.36, 0.74, -0.2);
      const greenDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        mat('#10b981', 0.38, 0.15)
      );
      greenDome.position.set(-0.36, 0.76, -0.2);
      g.add(tankBase, tankBand, greenDome);

      // Yellow overhead gas pipe into modern white compressor/scrubber kiosk
      const pUp = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 8), yellowPipe);
      pUp.position.set(-0.36, 1.44, -0.2);
      const pAcross = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.02, 8), yellowPipe);
      pAcross.rotation.z = Math.PI / 2;
      pAcross.position.set(0.15, 1.54, -0.2);
      const pDown = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), yellowPipe);
      pDown.position.set(0.65, 1.18, -0.2);
      g.add(pUp, pAcross, pDown);

      const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 1.24), mat('#f8fafc', 0.5));
      kiosk.position.set(0.64, 0.58, 0.04);
      const kioskRoof = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 1.32), mat('#0ea5e9', 0.4));
      kioskRoof.position.set(0.64, 1.02, 0.04);
      const kioskWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.72), mat('#38bdf8', 0.2, 0.15));
      kioskWin.position.set(0.25, 0.68, 0.04);
      g.add(kiosk, kioskRoof, kioskWin);

      // Twin tall emerald storage cylinders in front
      for (const cx of [-0.66, -0.32]) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.66, 12), mat('#059669', 0.35, 0.2));
        cyl.position.set(cx, 0.52, 0.62);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e2e8f0', 0.35));
        cap.position.set(cx, 0.85, 0.62);
        g.add(cyl, cap);
      }
    } else {
      // Lv.3 (MAX): SLEEK MODERN INDUSTRIAL BIO-GAS POWER PLANT (Twin White Membrane Domes + CHP Generator + Flare Stack!)
      const cleanPad = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.06, 1.92), mat('#cbd5e1', 0.72));
      cleanPad.position.y = 0.16;
      const safetyTrim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.03, 1.96), yellowPipe);
      safetyTrim.position.y = 0.145;
      g.add(safetyTrim, cleanPad);

      const steelShell = mat('#0f766e', 0.42, 0.2);
      const silverBand = mat('#e2e8f0', 0.35, 0.22);
      const whiteMembrane = mat('#f8fafc', 0.35, 0.08);

      // Twin Symmetrical Pressurized Double-Membrane Anaerobic Digester Domes (back row)
      for (const dx of [-0.54, 0.54]) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.56, 18), steelShell);
        cyl.position.set(dx, 0.47, -0.36);
        const rimTop = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 18), silverBand);
        rimTop.position.set(dx, 0.75, -0.36);
        const rimBot = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.08, 18), silverBand);
        rimBot.position.set(dx, 0.22, -0.36);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.46, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          whiteMembrane
        );
        dome.position.set(dx, 0.76, -0.36);
        const topValve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.1, 10), mat('#0284c7', 0.35));
        topValve.position.set(dx, 1.24, -0.36);
        g.add(cyl, rimTop, rimBot, dome, topValve);
      }

      // Crisp yellow gas manifold bridge linking both digester domes to front CHP generator
      const bridgePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.12, 8), yellowPipe);
      bridgePipe.rotation.z = Math.PI / 2;
      bridgePipe.position.set(0, 1.28, -0.36);
      const feedPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 8), yellowPipe);
      feedPipe.rotation.x = Math.PI / 2;
      feedPipe.position.set(-0.22, 0.92, 0.08);
      const dropPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 8), yellowPipe);
      dropPipe.position.set(-0.22, 1.1, -0.36);
      g.add(bridgePipe, feedPipe, dropPipe);

      // Front-Left: Sleek White CHP Power Generator & Biogas Scrubber Container with glowing green LED meter!
      const genBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.66, 0.62), mat('#f8fafc', 0.4));
      genBody.position.set(-0.36, 0.52, 0.5);
      const genAccent = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.11, 0.66), mat('#0ea5e9', 0.35, 0.15));
      genAccent.position.set(-0.36, 0.86, 0.5);
      const genScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.22, 0.05),
        new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 1.0 })
      );
      genScreen.position.set(-0.52, 0.56, 0.82);
      const genLouvers = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.05), mat('#334155', 0.6));
      genLouvers.position.set(-0.02, 0.52, 0.82);
      g.add(genBody, genAccent, genScreen, genLouvers);

      // Front-Right: Pressurized Bio-CNG Storage Tank + Modern Biogas Safety Flare Stack with electric-blue flame!
      const cngTank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.74, 14), mat('#10b981', 0.3, 0.2));
      cngTank.position.set(0.46, 0.56, 0.52);
      const cngTop = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), silverBand);
      cngTop.position.set(0.46, 0.93, 0.52);
      const flarePole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 1.38, 10), silverBand);
      flarePole.position.set(0.84, 0.88, 0.52);
      const flareCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.14, 10), darkMetal);
      flareCollar.position.set(0.84, 1.58, 0.52);
      const flareFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.26, 8),
        new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 2.0 })
      );
      flareFlame.position.set(0.84, 1.76, 0.52);
      g.add(cngTank, cngTop, flarePole, flareCollar, flareFlame);
    }
  } else if (id === 'dairy') {
    // RUMAH SUSU & KEJU: Lv.1 Kedai Susu -> Lv.2 Pasteurisasi + 1 Tangki -> Lv.3 Pabrik Susu Modern + 2 Tangki Stainless & Logo Keju!
    const blueAccent = mat('#0284c7', 0.4, 0.15);
    if (level === 1) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.92, 1.28), whiteWall);
      body.position.set(0, 0.6, -0.1);
      const roof = new THREE.Mesh(createHipRoofGeo(1.96, 1.62, 0.66), mat('#0284c7', 0.55));
      roof.position.set(0, 1.38, -0.1);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.54, 0.06), teak);
      door.position.set(-0.32, 0.41, 0.55);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.24), mat('#38bdf8', 0.5));
      counter.position.set(0.32, 0.32, 0.62);
      // Shiny milk cans out front
      for (const mx of [0.18, 0.44]) {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.26, 8), silverSteel);
        can.position.set(mx, 0.62, 0.62);
        g.add(can);
      }
      g.add(body, roof, door, counter);
    } else if (level === 2) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.02, 1.34), whiteWall);
      body.position.set(0.3, 0.65, -0.06);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.36, 0.06), skyGlass);
      win.position.set(0.3, 0.82, 0.62);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.06), blueAccent);
      door.position.set(0.3, 0.4, 0.62);
      g.add(body, win, door);
      addMiniGableRoof(0.3, 1.16, -0.06, 1.3, 1.38, 0.42, '#0284c7', whiteWall);

      // 1 Vertical Milk Pasteurization Tank on left
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.08, 14), whiteWall);
      tank.position.set(-0.66, 0.68, -0.06);
      const tBand = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 14), mat('#38bdf8', 0.35));
      tBand.position.set(-0.66, 0.88, -0.06);
      const tDome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), silverSteel);
      tDome.position.set(-0.66, 1.22, -0.06);
      g.add(tank, tBand, tDome);
    } else {
      // Lv.3 (MAX): Modern Hygienic Dairy & Cheese Plant — Twin Stainless Milk Silos + Blue Pitched Roof + Iconic Golden Cheese Sign!
      const skyTrim = new THREE.Mesh(new THREE.BoxGeometry(2.29, 0.03, 1.99), mat('#38bdf8', 0.45));
      skyTrim.position.y = 0.145;
      g.add(skyTrim);

      // Main Bright White Dairy Hall on right
      const hall = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.12, 1.48), whiteWall);
      hall.position.set(0.4, 0.7, -0.04);
      const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.12, 1.52), blueAccent);
      blueStripe.position.set(0.4, 1.22, -0.04);
      const panoramicWin = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.42, 0.06), skyGlass);
      panoramicWin.position.set(0.4, 0.88, 0.71);
      const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.54, 0.06), mat('#0369a1', 0.3));
      glassDoor.position.set(0.4, 0.41, 0.71);
      g.add(hall, blueStripe, panoramicWin, glassDoor);
      addMiniGableRoof(0.4, 1.26, -0.04, 1.28, 1.52, 0.44, '#0284c7', whiteWall);

      // Iconic Golden Cheese Wheel Emblem mounted on the front gable fascia!
      const cheeseSign = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 14), goldAccent);
      cheeseSign.rotation.x = Math.PI / 2;
      cheeseSign.position.set(0.4, 1.48, 0.74);
      g.add(cheeseSign);

      // Left: Twin Tall Stainless-Steel Pasteurized Milk Silos + Hygienic Overhead Milk Pipe!
      for (const sz of [-0.42, 0.3]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.28, 16), whiteWall);
        tank.position.set(-0.62, 0.78, sz);
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 16), mat('#0ea5e9', 0.35));
        collar.position.set(-0.62, 1.06, sz);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), silverSteel);
        dome.position.set(-0.62, 1.42, sz);
        g.add(tank, collar, dome);
      }
      const milkPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 8), silverSteel);
      milkPipe.rotation.z = Math.PI / 2;
      milkPipe.position.set(-0.28, 1.22, -0.06);
      g.add(milkPipe);

      // Front milk bottle crates on loading step
      for (const cx of [-0.52, -0.2]) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.24), mat('#38bdf8', 0.5));
        crate.position.set(cx, 0.24, 0.76);
        const bottles = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.18), whiteWall);
        bottles.position.set(cx, 0.36, 0.76);
        g.add(crate, bottles);
      }
    }
  } else if (id === 'smokehouse') {
    // SAUNG ASAP & PENGOLAHAN IKAN: Lv.1 Saung Asap Kayu -> Lv.2 Rumah Asap 2 Cerobong -> Lv.3 Pabrik Ikan Asap & Cold-Smoke Modern!
    const emberMat = new THREE.MeshStandardMaterial({
      color: '#fdba74',
      emissive: '#f97316',
      emissiveIntensity: 1.15,
    });
    if (level === 1) {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.9, 1.24),
        new THREE.MeshStandardMaterial({ map: getBambooWallTexture('#d6c3a5'), roughness: 0.86 })
      );
      body.position.set(0, 0.59, -0.14);
      const roof = new THREE.Mesh(
        createHipRoofGeo(1.88, 1.58, 0.68),
        new THREE.MeshStandardMaterial({ map: getRoofTileTexture('#7c2d12'), roughness: 0.78 })
      );
      roof.position.set(0, 1.38, -0.14);
      const brickChim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 0.28), mat('#9a3412', 0.88));
      brickChim.position.set(0.46, 1.52, -0.35);
      // Front wooden fish-drying rack with silver smoked fish
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.32, 0.36), teak);
      rack.position.set(0, 0.3, 0.68);
      for (const fx of [-0.36, 0, 0.36]) {
        const fish = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.12), mat('#94a3b8', 0.45));
        fish.position.set(fx, 0.5, 0.68);
        g.add(fish);
      }
      g.add(body, roof, brickChim, rack);
      smokeAnchor = new THREE.Vector3(0.46, 2.02, -0.35);
    } else if (level === 2) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.02, 1.28), mat('#f1f5f9', 0.65));
      body.position.set(0, 0.65, -0.1);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.06), skyGlass);
      win.position.set(0, 0.84, 0.55);
      const hearth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.14), mat('#57534e', 0.8));
      hearth.position.set(0, 0.34, 0.58);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.04), emberMat);
      glow.position.set(0, 0.32, 0.66);
      g.add(body, win, hearth, glow);
      addMiniGableRoof(0, 1.16, -0.1, 1.72, 1.34, 0.46, '#6d28d9', mat('#f1f5f9', 0.65));
      for (const cx of [-0.46, 0.46]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.72, 10), silverSteel);
        stack.position.set(cx, 1.74, -0.36);
        g.add(stack);
      }
      smokeAnchor = new THREE.Vector3(0.46, 2.15, -0.36);
    } else {
      // Lv.3 (MAX): Pabrik Pengasapan Ikan Modern — Bright Indigo Gable Hall + Twin Commercial Stainless Smoker Towers + Ice Fish Counter!
      const vioTrim = new THREE.Mesh(new THREE.BoxGeometry(2.29, 0.03, 1.99), mat('#8b5cf6', 0.45));
      vioTrim.position.y = 0.145;
      g.add(vioTrim);

      // Left/Center: Bright White Seafood Processing Hall with Vibrant Indigo-Violet Pitched Roof!
      const hall = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.12, 1.44), whiteWall);
      hall.position.set(-0.32, 0.7, -0.06);
      const vioStripe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 1.48), mat('#7c3aed', 0.4));
      vioStripe.position.set(-0.32, 1.22, -0.06);
      const shopWin = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.42, 0.06), skyGlass);
      shopWin.position.set(-0.32, 0.88, 0.67);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.06), mat('#4c1d95', 0.4));
      door.position.set(-0.32, 0.4, 0.67);
      g.add(hall, vioStripe, shopWin, door);
      addMiniGableRoof(-0.32, 1.26, -0.06, 1.4, 1.48, 0.46, '#6d28d9', whiteWall);

      // Right: Twin Tall Stainless Commercial Smoker Chambers with Warm Glowing Ember Slits & Filtered Chimneys!
      for (const sz of [-0.42, 0.28]) {
        const chamber = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.18, 0.54), silverSteel);
        chamber.position.set(0.66, 0.73, sz);
        const emberSlit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.3), emberMat);
        emberSlit.position.set(0.94, 0.58, sz);
        const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.62, 10), mat('#64748b', 0.4, 0.2));
        flue.position.set(0.66, 1.62, sz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.12, 10), silverSteel);
        cap.position.set(0.66, 1.98, sz);
        g.add(chamber, emberSlit, flue, cap);
      }
      smokeAnchor = new THREE.Vector3(0.66, 2.08, -0.42);

      // Front Aqua-Blue Ice-Cooled Fish Display Crates
      for (const fx of [-0.66, -0.32, 0.02]) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.24), mat('#0ea5e9', 0.45));
        box.position.set(fx, 0.24, 0.78);
        const ice = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.2), mat('#e0f2fe', 0.3));
        ice.position.set(fx, 0.35, 0.78);
        g.add(box, ice);
      }
    }
  } else {
    // PAWON DAPUR DAGING & TELUR (`kitchen`, or fallback `pks`):
    // Lv.1 Pawon Nusantara -> Lv.2 Dapur Higienis Kanopi Garis -> Lv.3 Dapur Kuliner & MBG Modern + Exhaust Hood!
    const warmGlow = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.75,
    });
    if (level === 1) {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.62, 0.92, 1.28),
        new THREE.MeshStandardMaterial({ map: getBambooWallTexture('#f5d0a9'), roughness: 0.84 })
      );
      body.position.set(0, 0.6, -0.1);
      const roof = new THREE.Mesh(
        createHipRoofGeo(1.98, 1.64, 0.7),
        new THREE.MeshStandardMaterial({ map: getRoofTileTexture('#c2410c'), roughness: 0.76 })
      );
      roof.position.set(0, 1.4, -0.1);
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.26), mat('#9a3412', 0.85));
      chim.position.set(-0.48, 1.54, -0.34);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.06), teak);
      door.position.set(-0.28, 0.42, 0.55);
      const stoveWin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.08), warmGlow);
      stoveWin.position.set(0.32, 0.58, 0.55);
      g.add(body, roof, chim, door, stoveWin);
      smokeAnchor = new THREE.Vector3(-0.48, 1.98, -0.34);
    } else if (level === 2) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.04, 1.32), mat('#fffbeb', 0.62));
      body.position.set(0, 0.66, -0.08);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.38, 0.06), warmGlow);
      win.position.set(0, 0.78, 0.59);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 0.46), mat('#ea580c', 0.5));
      awning.position.set(0, 1.08, 0.74);
      awning.rotation.x = 0.28;
      g.add(body, win, awning);
      addMiniGableRoof(0, 1.18, -0.08, 1.78, 1.36, 0.46, '#ea580c', mat('#fffbeb', 0.62));
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.46), silverSteel);
      hood.position.set(0.38, 1.58, -0.28);
      g.add(hood);
      smokeAnchor = new THREE.Vector3(0.38, 1.88, -0.28);
    } else {
      // Lv.3 (MAX): Modern Hygienic Culinary & MBG Central Kitchen — Bright Orange-White Hall + Striped Culinary Canopy + Twin Exhaust Turbines!
      const orgTrim = new THREE.Mesh(new THREE.BoxGeometry(2.29, 0.03, 1.99), mat('#f97316', 0.45));
      orgTrim.position.y = 0.145;
      g.add(orgTrim);

      const hall = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.14, 1.38), whiteWall);
      hall.position.set(0, 0.71, -0.14);
      const orgBand = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.13, 1.42), mat('#ea580c', 0.4));
      orgBand.position.set(0, 1.24, -0.14);
      // Wide warm-lit panoramic kitchen glass front
      const kitchenWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.46, 0.06), warmGlow);
      kitchenWin.position.set(0, 0.76, 0.56);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 0.26), silverSteel);
      counter.position.set(0, 0.31, 0.66);
      g.add(hall, orgBand, kitchenWin, counter);

      // Cheerful striped orange & cream culinary canopy awning over front serving counter!
      for (let s = 0; s < 5; s++) {
        const sx = -0.68 + s * 0.34;
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.07, 0.52),
          mat(s % 2 === 0 ? '#ea580c' : '#fef3c7', 0.48)
        );
        stripe.position.set(sx, 1.08, 0.72);
        stripe.rotation.x = 0.28;
        g.add(stripe);
      }

      // Bright Warm Orange-Red Pitched Gable Roof + Rooftop Stainless Commercial Exhaust Hood & Twin Vents
      addMiniGableRoof(0, 1.28, -0.14, 1.9, 1.42, 0.48, '#ea580c', whiteWall);
      for (const vx of [-0.46, 0.46]) {
        const ventBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.28, 12), silverSteel);
        ventBase.position.set(vx, 1.72, -0.28);
        const ventCap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#cbd5e1', 0.35, 0.2));
        ventCap.position.set(vx, 1.86, -0.28);
        g.add(ventBase, ventCap);
      }
      smokeAnchor = new THREE.Vector3(0.46, 2.08, -0.28);

      // Warm food delivery crates neatly lined on front counter
      for (const [fx, fcol] of [
        [-0.48, '#facc15'],
        [0, '#ef4444'],
        [0.48, '#22c55e'],
      ] as [number, string][]) {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.18), mat(fcol, 0.5));
        tray.position.set(fx, 0.54, 0.66);
        g.add(tray);
      }
    }
  }

  return { group: enableShadow(g), spinner, smokeAnchor };
}

/** Locked outer parcel signboard + clickable hitbox (unlocked parcels are seamlessly absorbed into the unified rectangular land slab!) */
export function createOuterParcelMesh(
  id: OuterParcelId,
  unlocked: boolean,
  _usage: OuterParcelUsage = 'empty'
): THREE.Group {
  const g = new THREE.Group();
  if (unlocked) return g;

  const isHorizontal = id === 'south' || id === 'north' || id === 'south_2' || id === 'north_2';
  const isRing2 = id.endsWith('_2');
  const span = isRing2 ? 36.0 : 24.0;
  const w = isHorizontal ? span : 6.0;
  const d = isHorizontal ? 6.0 : span;

  // Transparent clickable hitbox resting on top of the solid 48x48 outer expansion apron
  const hitPlane = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.08, d),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
  );
  hitPlane.position.y = -0.06;
  g.add(hitPlane);

  const stakeMat = mat('#8c6239');
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), stakeMat);
  post.position.y = 0.34;
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.72, 0.12),
    mat(isRing2 ? '#0ea5e9' : '#eab308')
  );
  sign.position.y = 0.88;
  g.add(post, sign);

  return enableShadow(g);
}

/** 6x6 Corner Expansion Slab — automatically fills flush when two adjacent outer parcels are unlocked! */
export function createCornerParcelMesh(): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.44, 6.4), mat('#3b2c1e', 0.88));
  rim.position.y = -0.15;
  rim.receiveShadow = true;
  const grass = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 0.16, 6.0),
    new THREE.MeshStandardMaterial({
      map: getTropicalGrassTexture(2, 2),
      roughness: 0.92,
    })
  );
  grass.position.y = 0;
  grass.receiveShadow = true;
  g.add(rim, grass);
  return g;
}

/**
 * 100% Symmetrical, Authentic 3D Models for all 10 Purchasable Nusantara Buildings —
 * visually evolving from Lv.1 (Desa) -> Lv.2 (Modern) -> Lv.3 (Mewah/Canggih Modern)!
 */
export function createCustomBuildingMesh(
  kind: CustomBuildingKind,
  level: BuildingLevel = 1
): THREE.Group {
  const g = new THREE.Group();
  const glassCyan = mat('#60a5fa', 0.16, 0.18);
  const goldMat = mat('#fbbf24', 0.3, 0.24);
  const steelMat = mat('#cbd5e1', 0.38, 0.22);

  if (kind === 'warung') {
    // 3x3: Lv.1 Warung Kayu -> Lv.2 Minimarket Modern -> Lv.3 Supermarket 2 Lantai Kaca-Emas!
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 0.16, 2.75),
      mat(level >= 2 ? '#64748b' : '#9ca3af', 0.88)
    );
    base.position.y = 0.08;
    g.add(base);

    if (level === 1) {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.15, 1.65),
        new THREE.MeshStandardMaterial({ map: getBambooWallTexture('#d8b48a'), roughness: 0.85 })
      );
      body.position.set(0, 0.74, -0.2);
      const roof = new THREE.Mesh(
        createHipRoofGeo(2.55, 2.1, 0.62),
        new THREE.MeshStandardMaterial({ map: getRoofTileTexture('#c2410c'), roughness: 0.8 })
      );
      roof.position.set(0, 1.62, -0.15);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.75), mat('#f97316', 0.7));
      awning.position.set(0, 1.12, 0.86);
      awning.rotation.x = 0.32;
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.52, 0.5), mat('#78350f', 0.8));
      counter.position.set(0, 0.42, 0.78);
      for (const [cx, col] of [
        [-0.6, '#ef4444'],
        [0, '#22c55e'],
        [0.6, '#facc15'],
      ] as [number, string][]) {
        const cr = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.38), mat(col));
        cr.position.set(cx, 0.78, 0.78);
        g.add(cr);
      }
      g.add(body, roof, awning, counter);
    } else if (level === 2) {
      // Minimarket Desa Modern (100% symmetrical)
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.38, 2.1), mat('#f8fafc', 0.65));
      body.position.set(0, 0.85, -0.05);
      const shopWin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 0.08), glassCyan);
      shopWin.position.set(0, 0.82, 1.0);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.85, 0.1), mat('#0f172a'));
      door.position.set(0, 0.62, 1.01);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.36, 2.22), mat('#ea580c', 0.5));
      fascia.position.set(0, 1.65, -0.05);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.22, 0.1),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.7 })
      );
      sign.position.set(0, 1.66, 1.08);
      g.add(body, shopWin, door, fascia, sign);
    } else {
      // Lv.3 Supermarket Agraria 2 Lantai Modern Kaca & Emas
      const f1 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.15, 2.25), mat('#f1f5f9', 0.45));
      f1.position.set(0, 0.74, 0);
      const f2 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.05, 2.05), mat('#1e293b', 0.35, 0.4));
      f2.position.set(0, 1.84, 0);
      const glass1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 2.28), glassCyan);
      glass1.position.set(0, 0.74, 0);
      const glass2 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.68, 2.08), glassCyan);
      glass2.position.set(0, 1.84, 0);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.18, 2.25), goldMat);
      crown.position.set(0, 2.45, 0);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.55), goldMat);
      canopy.position.set(0, 1.24, 1.32);
      g.add(f1, f2, glass1, glass2, crown, canopy);
    }
    return enableShadow(g);
  }

  if (kind === 'water_tower') {
    // 2x2: Lv.1 1 Toren -> Lv.2 2 Tangki Kembar -> Lv.3 Menara Air Modern Tinggi Berbaja!
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.8), mat('#475569', 0.88));
    pad.position.y = 0.08;
    g.add(pad);
    const steel = mat(level >= 3 ? '#cbd5e1' : '#475569', 0.4, 0.55);
    const legH = 1.9 + (level - 1) * 0.45;
    for (const [lx, lz] of [
      [-0.56, -0.56],
      [0.56, -0.56],
      [-0.56, 0.56],
      [0.56, 0.56],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, legH, 0.11), steel);
      leg.position.set(lx, 0.16 + legH / 2, lz);
      g.add(leg);
    }
    const deckY = 0.16 + legH;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 1.52), steel);
    deck.position.y = deckY;
    g.add(deck);

    if (level === 1) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.6, 1.15, 14), mat('#0284c7', 0.28, 0.2));
      tank.position.y = deckY + 0.64;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.34, 14), mat('#0369a1', 0.35));
      cap.position.y = deckY + 1.38;
      g.add(tank, cap);
    } else if (level === 2) {
      for (const tx of [-0.36, 0.36]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.25, 12), mat('#0ea5e9', 0.25, 0.25));
        tank.position.set(tx, deckY + 0.68, 0);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#0284c7'));
        cap.position.set(tx, deckY + 1.3, 0);
        g.add(tank, cap);
      }
    } else {
      // Lv.3 Sleek Modern Sphere/Cylinder Water Tower with glowing cyan band
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, legH, 12), mat('#e2e8f0', 0.35, 0.4));
      core.position.y = 0.16 + legH / 2;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.52, 1.15, 16), mat('#f8fafc', 0.25, 0.35));
      bowl.position.y = deckY + 0.64;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.18, 16), mat('#0ea5e9', 0.2, 0.4));
      ring.position.y = deckY + 0.75;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#0284c7', 0.22, 0.35));
      dome.position.y = deckY + 1.22;
      g.add(core, bowl, ring, dome);
    }
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, legH, 8), steelMat);
    pipe.position.y = 0.16 + legH / 2;
    g.add(pipe);
    return enableShadow(g);
  }

  if (kind === 'gazebo') {
    // 3x3: Lv.1 Saung Bambu -> Lv.2 Pendopo Kayu Jati -> Lv.3 Paviliun Kaca Modern + Air Mancur!
    const stoneRim = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 2.8), mat('#78716c', 0.88));
    stoneRim.position.y = 0.07;
    const pond = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.14, 2.6),
      new THREE.MeshStandardMaterial({ map: getWaterTexture(), roughness: 0.2 })
    );
    pond.position.y = 0.09;
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.16, 1.9),
      mat(level >= 3 ? '#e2e8f0' : '#92400e', 0.7)
    );
    deck.position.y = 0.36;
    g.add(stoneRim, pond, deck);

    const postMat = level >= 3 ? steelMat : mat('#78350f', 0.85);
    for (const [px, pz] of [
      [-0.78, -0.78],
      [0.78, -0.78],
      [-0.78, 0.78],
      [0.78, 0.78],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.48, 8), postMat);
      post.position.set(px, 0.96, pz);
      g.add(post);
    }
    if (level === 1) {
      const roof = new THREE.Mesh(createHipRoofGeo(2.35, 2.35, 0.9), mat('#a16207', 0.92));
      roof.position.y = 2.02;
      g.add(roof);
    } else if (level === 2) {
      const roof1 = new THREE.Mesh(createHipRoofGeo(2.45, 2.45, 0.65), mat('#b45309', 0.75));
      roof1.position.y = 1.92;
      const roof2 = new THREE.Mesh(createHipRoofGeo(1.35, 1.35, 0.55), mat('#9a3412', 0.75));
      roof2.position.y = 2.42;
      g.add(roof1, roof2);
    } else {
      // Lv.3 Modern Glass Pavilion with glowing warm roof trim
      const glassWall = new THREE.Mesh(
        new THREE.BoxGeometry(1.62, 1.2, 1.62),
        new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.42, roughness: 0.1 })
      );
      glassWall.position.y = 1.05;
      const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 2.35), mat('#1e293b', 0.4));
      flatRoof.position.y = 1.76;
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 2.4), goldMat);
      goldTrim.position.y = 1.86;
      g.add(glassWall, flatRoof, goldTrim);
    }
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.0 })
    );
    lantern.position.y = 1.52;
    g.add(lantern);
    return enableShadow(g);
  }

  if (kind === 'mushola') {
    // 4x4: Lv.1 Mushola 1 Kubah -> Lv.2 Masjid 3 Kubah Simetris -> Lv.3 Masjid Agung Modern Kubah Emas + 2 Menara Kembar!
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.24, 3.7), mat('#e7e5e4', 0.82));
    base.position.y = 0.12;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.48 + (level - 1) * 0.2, 2.55), mat('#fefce8', 0.72));
    hall.position.set(0, 0.98 + (level - 1) * 0.1, -0.1);
    const roofY = 1.76 + (level - 1) * 0.2;
    const porchRoof = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.18, 3.3),
      mat(level >= 3 ? '#065f46' : '#0f766e', 0.65)
    );
    porchRoof.position.set(0, roofY, 0);
    const domeColor = level >= 3 ? '#f59e0b' : '#10b981';
    const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.35, 14), mat('#065f46'));
    domeBase.position.set(0, roofY + 0.24, -0.1);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(domeColor, 0.25, level >= 3 ? 0.65 : 0.25)
    );
    dome.position.set(0, roofY + 0.4, -0.1);
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.55, 6), goldMat);
    finial.position.set(0, roofY + 1.52, -0.1);
    g.add(base, hall, porchRoof, domeBase, dome, finial);

    // Symmetrical front pillars
    for (const px of [-1.25, -0.45, 0.45, 1.25]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 1.45, 8),
        mat(level >= 2 ? '#f8fafc' : '#78350f')
      );
      col.position.set(px, 0.96, 1.38);
      g.add(col);
    }
    if (level >= 2) {
      // Twin symmetrical side domes
      for (const sx of [-1.18, 1.18]) {
        const smDome = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          mat(domeColor, 0.28, 0.4)
        );
        smDome.position.set(sx, roofY + 0.1, -0.1);
        g.add(smDome);
      }
    }
    if (level >= 3) {
      // Twin symmetrical grand minarets in front corners!
      for (const mx of [-1.45, 1.45]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.1, 10), mat('#f8fafc', 0.5));
        tower.position.set(mx, 1.75, 1.35);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 10), goldMat);
        cap.position.set(mx, 3.6, 1.35);
        g.add(tower, cap);
      }
    }
    return enableShadow(g);
  }

  if (kind === 'greenhouse') {
    // 4x3: Crystal-Clear Glass Hydroponic Greenhouse!
    // Lv.1 Greenhouse Kaca 1 Tingkat -> Lv.2 Hydroponik 2 Tingkat + Tangki Nutrisi -> Lv.3 Smart Hydroponic Glasshouse 3 Tingkat + LED Grow-Light!
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.76, 0.18, 2.76), mat('#cbd5e1', 0.8));
    base.position.y = 0.09;
    const curb = new THREE.Mesh(new THREE.BoxGeometry(3.58, 0.16, 2.54), mat('#f8fafc', 0.65));
    curb.position.y = 0.24;
    g.add(base, curb);

    const frameMat = mat('#f8fafc', 0.38, 0.15); // Crisp bright white aluminum greenhouse frame!
    const accentFrame = mat(level >= 3 ? '#10b981' : '#0ea5e9', 0.4, 0.15);
    const clearGlass = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.3,
      roughness: 0.08,
      metalness: 0.05,
      depthWrite: false,
    });

    const ghW = 3.44;
    const ghD = 2.42;
    const wallH = level === 3 ? 1.56 : level === 2 ? 1.32 : 1.08;
    const roofH = level === 3 ? 0.72 : 0.58;
    const floorY = 0.32;

    // 1. Interior Multi-Tier White PVC Hydroponic NFT Grow Racks with Lush Green Crops & Strawberries!
    const tierYs = level === 3 ? [0.46, 0.96, 1.46] : level === 2 ? [0.46, 0.96] : [0.46];
    const pvcMat = mat('#f8fafc', 0.45);
    const leafMat = mat('#22c55e', 0.75);
    const leafDark = mat('#16a34a', 0.78);
    const berryMat = mat('#ef4444', 0.5);
    const ledMat = new THREE.MeshStandardMaterial({
      color: '#f0abfc',
      emissive: '#d946ef',
      emissiveIntensity: 1.15,
    });

    for (const rz of [-0.66, 0.66]) {
      // Vertical rack support legs
      for (const lx of [-1.25, 0, 1.25]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, tierYs[tierYs.length - 1] - 0.18, 0.44), steelMat);
        leg.position.set(lx, floorY + (tierYs[tierYs.length - 1] - 0.18) / 2, rz);
        g.add(leg);
      }
      tierYs.forEach((ty, tIdx) => {
        // White PVC hydroponic channel pipe tray
        const tray = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.1, 0.46), pvcMat);
        tray.position.set(0, ty, rz);
        g.add(tray);
        // Individual crisp leafy green hydroponic heads along the tray!
        for (let c = 0; c < 6; c++) {
          const cx = -1.1 + c * 0.44;
          const head = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.14, 0),
            (c + tIdx) % 2 === 0 ? leafMat : leafDark
          );
          head.scale.set(1.1, 0.75, 1.0);
          head.position.set(cx, ty + 0.13, rz);
          g.add(head);
          if (level >= 2 && (c + tIdx) % 2 === 1) {
            const berry = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), berryMat);
            berry.position.set(cx + 0.05, ty + 0.19, rz + 0.07);
            g.add(berry);
          }
        }
        // Full-spectrum pink-violet LED grow-light bar above each shelf on Lv.2-3
        if (level >= 2) {
          const led = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.035, 0.08), ledMat);
          led.position.set(0, ty + 0.34, rz);
          g.add(led);
        }
      });
    }

    // Center aisle walkway strip + white hydroponic nutrient tank & climate unit at back end
    const aisle = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 0.54), mat('#94a3b8', 0.8));
    aisle.position.set(0, floorY + 0.01, 0);
    g.add(aisle);

    if (level >= 2) {
      const nutTank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.76, 12), mat('#0ea5e9', 0.35, 0.15));
      nutTank.position.set(-1.38, floorY + 0.38, 0);
      const nutCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 12), frameMat);
      nutCap.position.set(-1.38, floorY + 0.78, 0);
      g.add(nutTank, nutCap);
    }

    // 2. Crisp White Aluminum Perimeter Frame Ribs (open mullions — NEVER solid black walls!)
    const ribXs = [-ghW / 2, -ghW / 6, ghW / 6, ghW / 2];
    for (const rx of ribXs) {
      for (const rz of [-ghD / 2, ghD / 2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, wallH, 0.075), frameMat);
        post.position.set(rx, floorY + wallH / 2, rz);
        g.add(post);
      }
      // Symmetrical pitched roof rafters meeting cleanly at center ridge
      const rafterLen = Math.hypot(ghD / 2, roofH);
      const rafterAngle = Math.atan2(roofH, ghD / 2);
      for (const sz of [-1, 1]) {
        const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, rafterLen), frameMat);
        rafter.position.set(rx, floorY + wallH + roofH / 2, sz * (ghD / 4));
        rafter.rotation.x = sz * rafterAngle;
        g.add(rafter);
      }
    }
    // Horizontal eaves beams + bright ridge spine
    for (const rz of [-ghD / 2, ghD / 2]) {
      const eave = new THREE.Mesh(new THREE.BoxGeometry(ghW + 0.08, 0.08, 0.08), accentFrame);
      eave.position.set(0, floorY + wallH, rz);
      g.add(eave);
    }
    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(ghW + 0.12, 0.09, 0.09), accentFrame);
    ridgeBeam.position.set(0, floorY + wallH + roofH, 0);
    g.add(ridgeBeam);

    // Front glass double-door frame on +X side / +Z front center
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.08), frameMat);
    doorFrame.position.set(0, floorY + 0.48, ghD / 2 + 0.02);
    const doorPane = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.84, 0.1), glassCyan);
    doorPane.position.set(0, floorY + 0.48, ghD / 2 + 0.02);
    g.add(doorFrame, doorPane);

    // 3. Crystal-Clear Transparent Glass Enclosure (Walls + Pitched Gabled Glass Roof!)
    const glassBox = new THREE.Mesh(new THREE.BoxGeometry(ghW - 0.02, wallH - 0.02, ghD - 0.02), clearGlass);
    glassBox.position.set(0, floorY + wallH / 2, 0);
    g.add(glassBox);

    const roofSlopeLen = Math.hypot(ghD / 2 + 0.06, roofH);
    const roofSlopeAngle = Math.atan2(roofH, ghD / 2);
    for (const sz of [-1, 1]) {
      const glassRoof = new THREE.Mesh(new THREE.BoxGeometry(ghW + 0.06, 0.04, roofSlopeLen), clearGlass);
      glassRoof.position.set(0, floorY + wallH + roofH / 2 + 0.01, sz * (ghD / 4));
      glassRoof.rotation.x = sz * roofSlopeAngle;
      g.add(glassRoof);
    }

    // Lv.3 Rooftop Climate Vent Louvers & Smart Sensor Antenna
    if (level >= 3) {
      for (const vx of [-0.85, 0.85]) {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.24), frameMat);
        vent.position.set(vx, floorY + wallH + roofH + 0.06, 0);
        g.add(vent);
      }
    }

    return enableShadow(g);
  }

  if (kind === 'solar_park') {
    // 3x3: Realistic Zero-Clipping Photovoltaic Solar Power Farm (PLTS)!
    // Lv.1: 2 Clean Rows -> Lv.2: 2 Wide Multi-Module Arrays + Back Inverter Cabinets -> Lv.3: Smart PLTS + Back BESS Battery Container!
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.14, 2.78), mat('#cbd5e1', 0.86));
    base.position.y = 0.07;
    const gravel = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.03, 2.58), mat('#94a3b8', 0.92));
    gravel.position.y = 0.15;
    g.add(base, gravel);

    // Bright sapphire-blue photovoltaic cell material (low metalness so it stays rich blue without envMap!)
    const panelMat = new THREE.MeshStandardMaterial({
      map: getSolarPanelTexture(),
      color: '#93c5fd',
      roughness: 0.22,
      metalness: 0.14,
    });
    const aluMat = mat('#e2e8f0', 0.35, 0.2);
    const rackLegMat = mat('#64748b', 0.5, 0.2);

    // Helper: build one clean row of individual framed solar panel modules mounted on twin galvanized steel legs
    const addSolarRow = (rz: number, moduleCount: number, modW: number, modD: number) => {
      const gap = 0.06;
      const totalW = moduleCount * modW + (moduleCount - 1) * gap;
      // Galvanized steel support posts & horizontal rail
      for (const lx of [-totalW * 0.36, totalW * 0.36]) {
        const legFront = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.32, 6), rackLegMat);
        legFront.position.set(lx, 0.3, rz + 0.16);
        const legBack = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.52, 6), rackLegMat);
        legBack.position.set(lx, 0.4, rz - 0.16);
        g.add(legFront, legBack);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(totalW - 0.12, 0.05, 0.06), rackLegMat);
      rail.position.set(0, 0.48, rz);
      g.add(rail);

      // Individual crisp aluminum-framed solar modules tilted neatly toward the sun (+Z)
      const tiltGroup = new THREE.Group();
      tiltGroup.position.set(0, 0.56, rz);
      tiltGroup.rotation.x = 0.42;
      for (let m = 0; m < moduleCount; m++) {
        const mx = -totalW / 2 + modW / 2 + m * (modW + gap);
        const aluFrame = new THREE.Mesh(new THREE.BoxGeometry(modW, 0.045, modD), aluMat);
        aluFrame.position.set(mx, 0, 0);
        const pvCells = new THREE.Mesh(new THREE.BoxGeometry(modW - 0.06, 0.052, modD - 0.06), panelMat);
        pvCells.position.set(mx, 0.005, 0);
        tiltGroup.add(aluFrame, pvCells);
      }
      g.add(tiltGroup);
    };

    if (level === 1) {
      addSolarRow(-0.52, 2, 0.96, 0.72);
      addSolarRow(0.56, 2, 0.96, 0.72);
    } else if (level === 2) {
      // 2 clean wide 3-module solar arrays (front & middle) + dedicated back utility strip for twin inverter cabinets (ZERO clipping!)
      addSolarRow(-0.08, 3, 0.72, 0.66);
      addSolarRow(0.84, 3, 0.72, 0.66);

      for (const ix of [-0.58, 0.58]) {
        const inv = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.64, 0.36), mat('#f8fafc', 0.42));
        inv.position.set(ix, 0.48, -1.0);
        const invStripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.38), mat('#0284c7', 0.38));
        invStripe.position.set(ix, 0.76, -1.0);
        const invLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.08, 0.04),
          new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 0.9 })
        );
        invLed.position.set(ix, 0.54, -0.81);
        g.add(inv, invStripe, invLed);
      }
    } else {
      // Lv.3: Smart Solar Power Park — 2 crisp 4-module solar arrays + dedicated back BESS Battery Storage Container!
      addSolarRow(-0.02, 4, 0.54, 0.64);
      addSolarRow(0.86, 4, 0.54, 0.64);

      // Dedicated back concrete utility strip (z = -1.02) completely clear of all panels!
      const bess = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.68, 0.48), mat('#f8fafc', 0.4));
      bess.position.set(-0.22, 0.5, -1.0);
      const bessRoof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.09, 0.52), mat('#0284c7', 0.35, 0.15));
      bessRoof.position.set(-0.22, 0.86, -1.0);
      const bessGold = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.05, 0.54), goldMat);
      bessGold.position.set(-0.22, 0.92, -1.0);
      // Glowing emerald battery charge-level status bars on front of BESS container
      for (let b = 0; b < 3; b++) {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.12, 0.04),
          new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 1.1 })
        );
        bar.position.set(-0.72 + b * 0.32, 0.56, -0.75);
        g.add(bar);
      }
      // Yellow power bolt badge + compact grid transformer pole on back-right corner
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.04), mat('#facc15', 0.35));
      bolt.position.set(0.36, 0.56, -0.75);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.38, 8), aluMat);
      pole.position.set(1.02, 0.84, -1.0);
      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), aluMat);
      crossArm.position.set(1.02, 1.42, -1.0);
      g.add(bess, bessRoof, bessGold, bolt, pole, crossArm);
    }

    return enableShadow(g);
  }

  if (kind === 'kopdes_office') {
    // 5x4: GEDUNG KOPERASI DESA MERAH PUTIH (KOPDESKEL) — exact match to reference photo!
    // Maroon corrugated steel roof, dark upper vent strip, white columns, lower maroon awning,
    // crimson-red slatted folding doors + 2 glass storefront entrances, slate-grey KOPDESKEL logo wall,
    // and right-wing recessed truck loading bay ramp!
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.14, 3.84), mat('#cbd5e1', 0.86));
    base.position.y = 0.07;
    g.add(base);

    const whiteWall = mat('#f8fafc', 0.56);
    const darkVent = mat('#1e293b', 0.78);
    const maroonRoofMat = mat('#6b2434', 0.54, 0.14);
    const redDoorMat = mat('#b91c1c', 0.5, 0.12);
    const slateLogoMat = mat('#7c8794', 0.65);
    const plinthMat = mat('#334155', 0.8);

    const mainW = 4.62;
    const mainD = 2.68;
    const lowerH = 1.18;
    const beamH = 0.24;
    const ventH = 0.22;
    const totalWallH = lowerH + beamH + ventH; // 1.64
    const mainZ = -0.22;
    const frontZ = mainZ + mainD / 2; // +1.12

    // 2-step dark charcoal concrete porch plinth along the left 78% of the facade (stops before right truck ramp!)
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.66, 0.09, 0.42), plinthMat);
    step1.position.set(-0.48, 0.18, frontZ + 0.18);
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.08, 0.26), plinthMat);
    step2.position.set(-0.48, 0.25, frontZ + 0.08);
    g.add(step1, step2);

    // Main left-to-center enclosed hall body (leaving right-wing open for recessed drive-in truck bay!)
    const leftHallW = 3.68;
    const leftHallX = -0.47;
    const hallCore = new THREE.Mesh(new THREE.BoxGeometry(leftHallW, lowerH, mainD), whiteWall);
    hallCore.position.set(leftHallX, 0.14 + lowerH / 2, mainZ);
    g.add(hallCore);

    // Recessed Right-Wing Truck Loading Bay / Drive-In Ramp (exact match to right side of photo!)
    const bayW = 0.94;
    const bayX = 1.84;
    const bayBackWall = new THREE.Mesh(new THREE.BoxGeometry(bayW, lowerH + beamH, 0.14), mat('#334155', 0.82));
    bayBackWall.position.set(bayX, 0.14 + (lowerH + beamH) / 2, mainZ - mainD / 2 + 0.07);
    const bayRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, lowerH + beamH, mainD), whiteWall);
    bayRightWall.position.set(bayX + bayW / 2 - 0.07, 0.14 + (lowerH + beamH) / 2, mainZ);
    const bayFloor = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.1, 0.08, mainD), mat('#94a3b8', 0.85));
    bayFloor.position.set(bayX, 0.18, mainZ);
    // Sloped concrete truck ramp into loading bay!
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.08, 0.08, 0.56), mat('#cbd5e1', 0.85));
    ramp.position.set(bayX, 0.16, frontZ + 0.24);
    ramp.rotation.x = 0.12;
    // White lintel beam above the drive-in bay
    const bayLintel = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.06, 0.24, 0.18), whiteWall);
    bayLintel.position.set(bayX, 0.14 + lowerH + 0.12, frontZ - 0.06);
    g.add(bayBackWall, bayRightWall, bayFloor, ramp, bayLintel);

    // Upper Continuous White Ring Beam + Dark Shadowed Clerestory Ventilation Strip (full building width!)
    const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(mainW, beamH, mainD + 0.02), whiteWall);
    upperBeam.position.set(0, 0.14 + lowerH + beamH / 2, mainZ);
    const ventBand = new THREE.Mesh(new THREE.BoxGeometry(mainW - 0.04, ventH, mainD - 0.06), darkVent);
    ventBand.position.set(0, 0.14 + lowerH + beamH + ventH / 2, mainZ);
    g.add(upperBeam, ventBand);

    // Vertical white concrete columns & downspouts running up through the upper beam!
    for (const cx of [-2.26, -1.68, -1.1, -0.52, 0.06, 0.64, 1.35, 2.26]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, totalWallH, 0.12), whiteWall);
      col.position.set(cx, 0.14 + totalWallH / 2, frontZ + 0.01);
      g.add(col);
    }

    // 6 Storefront Bays on Left-Center: Bay 0 & Bay 4 = Aluminum Glass Doors; Bays 1, 2, 3, 5 = Crimson-Red Folding Steel Doors!
    const bayPositions = [-1.97, -1.39, -0.81, -0.23, 0.35];
    bayPositions.forEach((bx, bIdx) => {
      const isGlassDoor = bIdx === 0 || bIdx === 3;
      if (isGlassDoor) {
        // Aluminum-framed glass entrance flanked by open red folding shutters
        const glassBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.96, 0.05), mat('#334155', 0.25));
        glassBack.position.set(bx, 0.72, frontZ + 0.01);
        const glassPane = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.06), glassCyan);
        glassPane.position.set(bx, 0.72, frontZ + 0.025);
        const alumFrame = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.94, 0.07), steelMat);
        alumFrame.position.set(bx, 0.72, frontZ + 0.03);
        const sideFoldL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.96, 0.08), redDoorMat);
        sideFoldL.position.set(bx - 0.23, 0.72, frontZ + 0.03);
        const sideFoldR = sideFoldL.clone();
        sideFoldR.position.x = bx + 0.23;
        g.add(glassBack, glassPane, alumFrame, sideFoldL, sideFoldR);
      } else {
        // Bold Crimson-Red Slatted Folding Steel Door (Pintu Harmonika Merah)
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.96, 0.07), redDoorMat);
        door.position.set(bx, 0.72, frontZ + 0.02);
        // Subtle darker vertical fold seams
        for (const sx of [-0.14, 0, 0.14]) {
          const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.94, 0.08), mat('#7f1d1d', 0.65));
          seam.position.set(bx + sx, 0.72, frontZ + 0.025);
          g.add(seam);
        }
        g.add(door);
      }
    });

    // Lower Maroon Sloped Metal Awning Canopy running cleanly across the 5 storefront bays!
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.07, 0.44), maroonRoofMat);
    awning.position.set(-0.81, 1.28, frontZ + 0.2);
    awning.rotation.x = 0.2;
    g.add(awning);

    // Signature Slate-Grey Facade Wall Panel (Right-Center, between bays & loading dock) with KOPDESKEL MERAH PUTIH Logo!
    const logoWallW = 0.72;
    const logoWallH = 1.18;
    const logoWallX = 1.0;
    const logoPanelBack = new THREE.Mesh(new THREE.BoxGeometry(logoWallW, logoWallH, 0.06), slateLogoMat);
    logoPanelBack.position.set(logoWallX, 0.14 + logoWallH / 2, frontZ + 0.02);

    const kCanvas = document.createElement('canvas');
    kCanvas.width = 256;
    kCanvas.height = 384;
    const kCtx = kCanvas.getContext('2d')!;
    kCtx.fillStyle = '#7c8794';
    kCtx.fillRect(0, 0, 256, 384);
    // Red-white stylized house emblem ("KOP DES KEL")
    kCtx.fillStyle = '#ffffff';
    kCtx.beginPath();
    kCtx.moveTo(56, 128);
    kCtx.lineTo(126, 62);
    kCtx.lineTo(198, 128);
    kCtx.lineTo(198, 212);
    kCtx.lineTo(56, 212);
    kCtx.closePath();
    kCtx.fill();
    kCtx.strokeStyle = '#dc2626';
    kCtx.lineWidth = 10;
    kCtx.stroke();
    // Tiny Indonesian flag on emblem roof peak
    kCtx.fillStyle = '#dc2626';
    kCtx.fillRect(102, 42, 34, 10);
    kCtx.fillStyle = '#ffffff';
    kCtx.fillRect(102, 52, 34, 10);
    // "KOP DES KEL" inside emblem
    kCtx.fillStyle = '#dc2626';
    kCtx.font = '900 30px Arial, Helvetica, sans-serif';
    kCtx.textAlign = 'center';
    kCtx.textBaseline = 'middle';
    kCtx.fillText('KOP', 140, 114);
    kCtx.fillText('DES', 140, 146);
    kCtx.fillText('KEL', 140, 178);
    // Red window grid on left of emblem
    kCtx.fillStyle = '#dc2626';
    kCtx.fillRect(72, 134, 14, 14);
    kCtx.fillRect(90, 134, 14, 14);
    kCtx.fillRect(72, 152, 14, 14);
    kCtx.fillRect(90, 152, 14, 14);
    // Bold "KOPERASI" + "MERAH PUTIH" underneath (exact match to photo!)
    kCtx.fillStyle = '#0f172a';
    kCtx.font = '900 22px Arial, Helvetica, sans-serif';
    kCtx.fillText('KOPERASI', 128, 256);
    kCtx.font = '900 26px Arial, Helvetica, sans-serif';
    kCtx.textAlign = 'right';
    kCtx.fillStyle = '#dc2626';
    kCtx.fillText('MERAH ', 140, 294);
    kCtx.textAlign = 'left';
    kCtx.fillStyle = '#ffffff';
    kCtx.fillText('PUTIH', 140, 294);
    const kTex = new THREE.CanvasTexture(kCanvas);
    kTex.colorSpace = THREE.SRGBColorSpace;
    kTex.anisotropy = 4;

    const logoFrontPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(logoWallW - 0.04, logoWallH - 0.04),
      new THREE.MeshStandardMaterial({ map: kTex, roughness: 0.48 })
    );
    logoFrontPlane.position.set(logoWallX, 0.14 + logoWallH / 2, frontZ + 0.058);
    g.add(logoPanelBack, logoFrontPlane);

    // Wide-Span Dark Maroon Corrugated Steel Hipped Roof (matching photo's iconic wide industrial roof!)
    const roofH = level === 1 ? 0.72 : level === 2 ? 0.8 : 0.86;
    const mainRoof = new THREE.Mesh(
      createHipRoofGeo(mainW + 0.42, mainD + 0.42, roofH),
      new THREE.MeshStandardMaterial({ map: getRoofTileTexture('#6b2434'), roughness: 0.56 })
    );
    mainRoof.position.set(0, 0.14 + totalWallH + roofH / 2 - 0.04, mainZ);
    const roofEaveTrim = new THREE.Mesh(new THREE.BoxGeometry(mainW + 0.44, 0.09, mainD + 0.44), maroonRoofMat);
    roofEaveTrim.position.set(0, 0.14 + totalWallH, mainZ);
    g.add(mainRoof, roofEaveTrim);

    if (level >= 2) {
      // Lv.2: Twin Indonesian Merah-Putih Flagpoles + Stacked Produce Pallets inside right Loading Bay + Rooftop Solar!
      for (const fx of [-2.22, 2.22]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.35, 6), steelMat);
        pole.position.set(fx, 1.32, frontZ + 0.34);
        const fRed = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.03), mat('#dc2626'));
        fRed.position.set(fx + (fx > 0 ? -0.26 : 0.26), 2.35, frontZ + 0.34);
        const fWhite = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.03), mat('#ffffff'));
        fWhite.position.set(fx + (fx > 0 ? -0.26 : 0.26), 2.19, frontZ + 0.34);
        g.add(pole, fRed, fWhite);
      }
      // Stacked crates visible inside the right-wing loading bay
      for (const [px, py, col] of [
        [1.76, 0.34, '#d97706'],
        [1.76, 0.58, '#16a34a'],
        [1.96, 0.34, '#f8fafc'],
      ] as [number, number, string][]) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.34), mat(col, 0.72));
        crate.position.set(px, py, mainZ - 0.25);
        g.add(crate);
      }
    }

    if (level >= 3) {
      // Lv.3: Modern Graha Kopdes — Rooftop Glass Mezzanine Office + Warm LED Canopy Strip!
      const ledStrip = new THREE.Mesh(
        new THREE.BoxGeometry(3.02, 0.04, 0.05),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#facc15', emissiveIntensity: 1.2 })
      );
      ledStrip.position.set(-0.81, 1.22, frontZ + 0.42);
      const mezz = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.66, 1.15), whiteWall);
      mezz.position.set(-0.2, 0.14 + totalWallH + roofH + 0.22, mainZ);
      const mezzGlass = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.36, 1.18), glassCyan);
      mezzGlass.position.set(-0.2, 0.14 + totalWallH + roofH + 0.24, mainZ);
      const mezzCap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.32), maroonRoofMat);
      mezzCap.position.set(-0.2, 0.14 + totalWallH + roofH + 0.58, mainZ);
      g.add(ledStrip, mezz, mezzGlass, mezzCap);
    }
    return enableShadow(g);
  }

  if (kind === 'mbg_kitchen') {
    // 5x4: DAPUR SPPG MBG (Badan Gizi Nasional) — Lv.1 Dapur Higienis & Dermaga Ompreng -> Lv.2 Cold-Storage & Sterilizer -> Lv.3 Pusat SPPG 2 Lantai Modern!
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.78, 0.18, 3.78), mat('#cbd5e1', 0.82));
    base.position.y = 0.09;
    const navyBorder = new THREE.Mesh(new THREE.BoxGeometry(4.82, 0.05, 3.82), mat('#1e3a8a', 0.45));
    navyBorder.position.y = 0.18;
    g.add(base, navyBorder);

    // Loading bay parking apron stripes on front
    const apron = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.02, 0.88), mat('#94a3b8', 0.86));
    apron.position.set(0, 0.19, 1.38);
    g.add(apron);
    for (const lx of [-1.85, -0.45, 0.95, 2.05]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.72), mat('#facc15', 0.45));
      stripe.position.set(lx, 0.2, 1.38);
      g.add(stripe);
    }

    const whiteWall = mat('#ffffff', 0.38, 0.08);
    const navyMat = mat('#1e3a8a', 0.4, 0.12);
    const stainlessMat = mat('#e2e8f0', 0.28, 0.26);
    const hallW = 4.32;
    const hallD = 2.42;
    const hallH = level === 1 ? 1.56 : level === 2 ? 1.72 : 1.78;
    const hallZ = -0.34;

    // Main Hygienic White SPPG Kitchen Hall
    const hall = new THREE.Mesh(new THREE.BoxGeometry(hallW, hallH, hallD), whiteWall);
    hall.position.set(0, 0.18 + hallH / 2, hallZ);
    // Signature Navy-Blue & Gold BGN Roof Parapet Trim
    const navyFascia = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.14, 0.28, hallD + 0.14), navyMat);
    navyFascia.position.set(0, 0.18 + hallH + 0.1, hallZ);
    const goldAccent = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.18, 0.07, hallD + 0.18), goldMat);
    goldAccent.position.set(0, 0.18 + hallH - 0.06, hallZ);
    g.add(hall, navyFascia, goldAccent);

    // Crisp Procedural Signboard: "DAPUR SPPG • MBG / BADAN GIZI NASIONAL" mounted prominently on front!
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sCtx = signCanvas.getContext('2d')!;
    sCtx.fillStyle = '#1e3a8a';
    sCtx.fillRect(0, 0, 512, 128);
    sCtx.strokeStyle = '#facc15';
    sCtx.lineWidth = 8;
    sCtx.strokeRect(4, 4, 504, 120);
    // Circular BGN emblem on left
    sCtx.fillStyle = '#14532d';
    sCtx.beginPath();
    sCtx.arc(68, 64, 38, 0, Math.PI * 2);
    sCtx.fill();
    sCtx.strokeStyle = '#facc15';
    sCtx.lineWidth = 4;
    sCtx.beginPath();
    sCtx.arc(68, 64, 32, 0, Math.PI * 2);
    sCtx.stroke();
    sCtx.fillStyle = '#facc15';
    sCtx.beginPath();
    sCtx.moveTo(68, 42);
    sCtx.lineTo(84, 66);
    sCtx.lineTo(76, 84);
    sCtx.lineTo(60, 84);
    sCtx.lineTo(52, 66);
    sCtx.closePath();
    sCtx.fill();
    // Crisp white & gold signage text
    sCtx.fillStyle = '#ffffff';
    sCtx.font = '900 36px Arial, Helvetica, sans-serif';
    sCtx.textAlign = 'left';
    sCtx.textBaseline = 'middle';
    sCtx.fillText('DAPUR SPPG • MBG', 122, 48);
    sCtx.fillStyle = '#fde047';
    sCtx.font = '800 22px Arial, Helvetica, sans-serif';
    sCtx.fillText('BADAN GIZI NASIONAL', 122, 88);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 0.52, 0.1),
      [navyMat, navyMat, navyMat, navyMat, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 }), navyMat]
    );
    signBoard.position.set(0, 0.18 + hallH + 0.42, hallZ + hallD / 2 + 0.08);
    g.add(signBoard);

    // Panoramic Hygienic Kitchen Window (Left Wing) with visible warm kitchen glow + stainless cooking pots!
    const kitchenGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.72, 0.06),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 0.45, roughness: 0.2 })
    );
    kitchenGlow.position.set(-1.05, 0.96, hallZ + hallD / 2 + 0.01);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.78, 0.08), glassCyan);
    winGlass.position.set(-1.05, 0.96, hallZ + hallD / 2 + 0.03);
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.12), stainlessMat);
    winFrame.position.set(-1.05, 0.56, hallZ + hallD / 2 + 0.05);
    g.add(kitchenGlow, winGlass, winFrame);

    // Loading Bay Roll-Up Shutter Door (Right Wing) + Canopy Overhang
    const dockDoor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.15, 0.08), stainlessMat);
    dockDoor.position.set(1.18, 0.78, hallZ + hallD / 2 + 0.02);
    for (let ry = 0; ry < 5; ry++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.03, 0.09), mat('#94a3b8', 0.55));
      rib.position.set(1.18, 0.35 + ry * 0.21, hallZ + hallD / 2 + 0.03);
      g.add(rib);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, 0.65), navyMat);
    canopy.position.set(1.18, 1.44, hallZ + hallD / 2 + 0.34);
    g.add(dockDoor, canopy);

    // Stacked Blue & Silver Insulated MBG Ompreng (Meal Tray) Crates on Right Loading Bay
    for (const [cx, cy, cz, col] of [
      [0.62, 0.32, 1.18, '#0284c7'],
      [0.62, 0.54, 1.18, '#e2e8f0'],
      [0.98, 0.32, 1.18, '#1d4ed8'],
      [0.98, 0.54, 1.18, '#0284c7'],
      [1.34, 0.32, 1.18, '#e2e8f0'],
    ] as [number, number, number, string][]) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.28), mat(col, 0.42, 0.12));
      crate.position.set(cx, cy, cz);
      g.add(crate);
    }

    // === LIVE 3D STATION CUCI OMPRENG (Stainless Twin Sink + Soap Bubbles + Drying Rack + Animated Washer NPC!) ===
    const washTable = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 0.48), stainlessMat);
    washTable.position.set(-1.32, 0.46, 1.28);
    const washBasin = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.34), mat('#38bdf8', 0.18));
    washBasin.position.set(-1.32, 0.75, 1.28);
    const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6), stainlessMat);
    faucetStem.position.set(-1.32, 0.85, 1.14);
    const faucetSpout = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.12), stainlessMat);
    faucetSpout.position.set(-1.32, 0.95, 1.2);
    g.add(washTable, washBasin, faucetStem, faucetSpout);

    // Dirty ompreng stack on left edge & gleaming clean stainless ompreng stack on right drying rack!
    for (let st = 0; st < 4; st++) {
      const dirtyTray = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.045, 0.18),
        mat(st % 2 === 0 ? '#cbd5e1' : '#94a3b8', 0.45, 0.18)
      );
      dirtyTray.position.set(-1.84, 0.77 + st * 0.052, 1.28);
      const cleanTray = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.045, 0.18),
        mat('#f8fafc', 0.22, 0.28)
      );
      cleanTray.position.set(-0.78, 0.77 + st * 0.052, 1.28);
      g.add(dirtyTray, cleanTray);
    }

    // Animated rising white soap bubbles above the ompreng washing basin!
    for (let bi = 0; bi < 4; bi++) {
      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshStandardMaterial({
          color: '#e0f2fe',
          emissive: '#bae6fd',
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.85,
        })
      );
      bubble.name = `mbgWashBubble_${bi}`;
      bubble.position.set(-1.45 + bi * 0.1, 0.82, 1.28);
      g.add(bubble);
    }

    // Actively scrubbed stainless ompreng tray inside the soapy sink!
    const scrubTray = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.19), mat('#f8fafc', 0.2, 0.28));
    scrubTray.name = 'mbgScrubTray';
    scrubTray.position.set(-1.32, 0.78, 1.28);
    g.add(scrubTray);

    // Dedicated Animated NPC Pencuci Ompreng standing right at the washing sink (white uniform + cyan apron + hairnet!)
    const washerNpc = new THREE.Group();
    washerNpc.name = 'mbgWasherNpc';
    washerNpc.position.set(-1.32, 0.18, 1.66);
    washerNpc.rotation.y = Math.PI; // Faces north toward the washing sink!
    const wSkin = mat('#f2c29b', 0.75);
    const wUniform = mat('#f8fafc', 0.65);
    const wApron = mat('#0284c7', 0.6);
    const wPants = mat('#1e293b', 0.8);
    for (const lx of [-0.08, 0.08]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), wPants);
      leg.position.set(lx, 0.17, 0);
      washerNpc.add(leg);
    }
    const wTorso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.2), wUniform);
    wTorso.position.y = 0.52;
    const wApronFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.04), wApron);
    wApronFront.position.set(0, 0.48, 0.11);
    const wHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), wSkin);
    wHead.position.y = 0.84;
    const wHairnet = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.1, 0.27), mat('#bae6fd', 0.55));
    wHairnet.position.y = 0.96;
    const washerArmL = new THREE.Group();
    washerArmL.name = 'washerArmL';
    washerArmL.position.set(-0.2, 0.65, 0.04);
    const wArmLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.09), wUniform);
    wArmLMesh.position.y = -0.14;
    washerArmL.add(wArmLMesh);
    const washerArmR = new THREE.Group();
    washerArmR.name = 'washerArmR';
    washerArmR.position.set(0.2, 0.65, 0.04);
    const wArmRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.09), wUniform);
    wArmRMesh.position.y = -0.14;
    washerArmR.add(wArmRMesh);
    washerNpc.add(wTorso, wApronFront, wHead, wHairnet, washerArmL, washerArmR);
    g.add(washerNpc);

    // === LIVE 3D NPC NAIKKAN OMPRENG KE MOBIL MBG (Carries Stainless Ompreng Stack -> Hoists into MBG Van!) ===
    const loaderNpc = new THREE.Group();
    loaderNpc.name = 'mbgLoaderNpc';
    loaderNpc.position.set(1.05, 0.18, 1.56);
    const lVest = mat('#1e3a8a', 0.62);
    const lGoldStripe = mat('#facc15', 0.45);
    const lCap = mat('#1d4ed8', 0.65);

    const loaderLegL = new THREE.Group();
    loaderLegL.name = 'loaderLegL';
    loaderLegL.position.set(-0.08, 0.34, 0);
    const lLegLM = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), wPants);
    lLegLM.position.y = -0.17;
    loaderLegL.add(lLegLM);

    const loaderLegR = new THREE.Group();
    loaderLegR.name = 'loaderLegR';
    loaderLegR.position.set(0.08, 0.34, 0);
    const lLegRM = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), wPants);
    lLegRM.position.y = -0.17;
    loaderLegR.add(lLegRM);

    const lTorso = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.38, 0.21), lVest);
    lTorso.position.y = 0.52;
    const lStripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.22), lGoldStripe);
    lStripe.position.y = 0.54;
    const lHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), wSkin);
    lHead.position.y = 0.84;
    const lCapMesh = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.09, 0.28), lCap);
    lCapMesh.position.set(0, 0.96, 0.02);

    const loaderArmL = new THREE.Group();
    loaderArmL.name = 'loaderArmL';
    loaderArmL.position.set(-0.21, 0.65, 0.02);
    const lArmLM = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.09), lVest);
    lArmLM.position.y = -0.14;
    loaderArmL.add(lArmLM);

    const loaderArmR = new THREE.Group();
    loaderArmR.name = 'loaderArmR';
    loaderArmR.position.set(0.21, 0.65, 0.02);
    const lArmRM = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.09), lVest);
    lArmRM.position.y = -0.14;
    loaderArmR.add(lArmRM);

    // Carried MBG Ompreng Stack (Blue insulated crate + 3 gleaming stainless ompreng trays held in arms!)
    const carriedOmpreng = new THREE.Group();
    carriedOmpreng.name = 'carriedOmpreng';
    carriedOmpreng.position.set(0, 0.62, 0.3);
    const crateBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.26), mat('#0284c7', 0.42));
    carriedOmpreng.add(crateBox);
    for (let oi = 0; oi < 3; oi++) {
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.045, 0.22),
        mat(oi % 2 === 0 ? '#f8fafc' : '#cbd5e1', 0.22, 0.28)
      );
      tray.position.y = 0.1 + oi * 0.052;
      carriedOmpreng.add(tray);
    }

    loaderNpc.add(loaderLegL, loaderLegR, lTorso, lStripe, lHead, lCapMesh, loaderArmL, loaderArmR, carriedOmpreng);
    g.add(loaderNpc);

    // Commercial Stainless Exhaust Hoods & Rooftop Ventilation Ducts
    for (const vx of [-1.25, -0.35, 0.55]) {
      const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.54, 10), stainlessMat);
      duct.position.set(vx, 0.18 + hallH + 0.46, hallZ - 0.45);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 10), mat('#64748b', 0.45));
      cap.position.set(vx, 0.18 + hallH + 0.76, hallZ - 0.45);
      g.add(duct, cap);
    }

    if (level >= 2) {
      // Lv.2: Dual Cold-Storage Chiller Units + Clean White Sterilization Side Extension!
      for (const chx of [1.45, 1.92]) {
        const chiller = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.52), stainlessMat);
        chiller.position.set(chx, 0.18 + hallH + 0.44, hallZ - 0.4);
        const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10), mat('#1e293b', 0.6));
        fan.rotation.x = Math.PI / 2;
        fan.position.set(chx, 0.18 + hallH + 0.44, hallZ - 0.12);
        g.add(chiller, fan);
      }
    }

    if (level >= 3) {
      // Lv.3: 2nd-Floor Glass BGN Nutritionist Control Hub + Rooftop Crest Flagpole!
      const upperW = 3.25;
      const upperH = 0.88;
      const upperD = 1.65;
      const upperY = 0.18 + hallH + 0.24 + upperH / 2;
      const upperCore = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), whiteWall);
      upperCore.position.set(0, upperY, hallZ - 0.12);
      const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(upperW + 0.04, 0.52, upperD + 0.04), glassCyan);
      upperGlass.position.set(0, upperY + 0.04, hallZ - 0.12);
      const upperRoof = new THREE.Mesh(new THREE.BoxGeometry(upperW + 0.24, 0.14, upperD + 0.24), navyMat);
      upperRoof.position.set(0, upperY + upperH / 2 + 0.07, hallZ - 0.12);
      const upperGold = new THREE.Mesh(new THREE.BoxGeometry(upperW + 0.28, 0.05, upperD + 0.28), goldMat);
      upperGold.position.set(0, upperY + upperH / 2 + 0.16, hallZ - 0.12);
      g.add(upperCore, upperGlass, upperRoof, upperGold);

      // BGN Flagpole on front left corner
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.5, 6), stainlessMat);
      pole.position.set(-2.12, 1.42, 1.35);
      const flagTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.03), mat('#1e3a8a'));
      flagTop.position.set(-1.84, 2.52, 1.35);
      const flagBot = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.03), goldMat);
      flagBot.position.set(-1.84, 2.35, 1.35);
      g.add(pole, flagTop, flagBot);
    }

    return enableShadow(g);
  }

  if (kind === 'truck_garage') {
    // 5x3: Lv.1 Garasi 1 Truk -> Lv.2 Garasi Kembar 2 Truk -> Lv.3 Depot Logistik Modern 2 Lantai + 2 Truk!
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.16, 2.78), mat('#94a3b8', 0.86));
    base.position.y = 0.08;
    g.add(base);

    // Subtle concrete apron lines & yellow parking guides
    const apronMat = mat('#cbd5e1', 0.84);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.02, 0.52), apronMat);
    apron.position.set(0, 0.17, 1.08);
    g.add(apron);

    const wallMat = mat('#f1f5f9', 0.68);
    const wainscotMat = mat('#64748b', 0.76);
    const trimMat = mat(level >= 3 ? '#0284c7' : level === 2 ? '#0ea5e9' : '#ea580c', 0.45, 0.15);
    const shutterMat = mat('#cbd5e1', 0.52, 0.2);
    const ribMat = mat('#64748b', 0.6);
    const safetyYellow = mat('#facc15', 0.42, 0.1);

    const groundH = level === 1 ? 1.56 : level === 2 ? 1.66 : 1.72;
    const hangarW = 4.38;
    const hangarD = 2.18;
    const hangarZ = -0.22; // back at -1.31, front opening at +0.87

    // Back wall & side walls (bright industrial walls + dark slate lower wainscoting — never solid black!)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(hangarW, groundH, 0.16), wallMat);
    backWall.position.set(0, 0.16 + groundH / 2, hangarZ - hangarD / 2 + 0.08);
    const backTrim = new THREE.Mesh(new THREE.BoxGeometry(hangarW + 0.02, 0.44, 0.18), wainscotMat);
    backTrim.position.set(0, 0.16 + 0.22, hangarZ - hangarD / 2 + 0.08);
    g.add(backWall, backTrim);

    for (const sx of [-1, 1]) {
      const sideX = sx * (hangarW / 2 - 0.08);
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, groundH, hangarD), wallMat);
      sideWall.position.set(sideX, 0.16 + groundH / 2, hangarZ);
      const sideWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, hangarD + 0.02), wainscotMat);
      sideWainscot.position.set(sideX, 0.16 + 0.22, hangarZ);
      // Side industrial clerestory window
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.36, 1.15), glassCyan);
      sideWin.position.set(sideX, 0.16 + groundH - 0.42, hangarZ);
      g.add(sideWall, sideWainscot, sideWin);
    }

    // Symmetrical front structural pillars & lintel beam
    const frontZ = hangarZ + hangarD / 2 - 0.08;
    const pillarXs = level === 1 ? [-2.11, -0.82, 0.82, 2.11] : [-2.11, 0, 2.11];
    for (const px of pillarXs) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, groundH, 0.22), wallMat);
      pillar.position.set(px, 0.16 + groundH / 2, frontZ);
      const pillarBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.24), wainscotMat);
      pillarBase.position.set(px, 0.16 + 0.22, frontZ);
      g.add(pillar, pillarBase);
    }

    // Lv.1 side alcove walls & workshop details flanking the 1 central bay
    if (level === 1) {
      for (const sx of [-1, 1]) {
        const alcoveWall = new THREE.Mesh(new THREE.BoxGeometry(1.16, groundH, 0.16), wallMat);
        alcoveWall.position.set(sx * 1.46, 0.16 + groundH / 2, frontZ);
        const alcoveWin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.2), glassCyan);
        alcoveWin.position.set(sx * 1.46, 0.16 + groundH * 0.56, frontZ);
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.44, 10),
          mat(sx < 0 ? '#0284c7' : '#dc2626', 0.45, 0.2)
        );
        barrel.position.set(sx * 1.55, 0.38, frontZ + 0.28);
        g.add(alcoveWall, alcoveWin, barrel);
      }
    }

    // Front fascia header + yellow clearance bar + rolled-up corrugated garage shutters
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(hangarW + 0.08, 0.28, 0.26), trimMat);
    fascia.position.set(0, 0.16 + groundH - 0.1, frontZ + 0.02);
    const safetyStripe = new THREE.Mesh(new THREE.BoxGeometry(hangarW - 0.12, 0.07, 0.28), safetyYellow);
    safetyStripe.position.set(0, 0.16 + groundH - 0.26, frontZ + 0.02);
    g.add(fascia, safetyStripe);

    const bayXs = level === 1 ? [0] : [-1.05, 1.05];
    const bayW = level === 1 ? 1.44 : 1.88;
    for (const bx of bayXs) {
      // Partially rolled-up corrugated shutter at the top of each bay
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(bayW, 0.32, 0.08), shutterMat);
      shutter.position.set(bx, 0.16 + groundH - 0.42, frontZ);
      g.add(shutter);
      for (const ry of [-0.09, 0.0, 0.09]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.04, 0.025, 0.1), ribMat);
        rib.position.set(bx, 0.16 + groundH - 0.42 + ry, frontZ);
        g.add(rib);
      }
      // Overhead glowing LED bay lamp
      const bayLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.05, 0.08),
        new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.7 })
      );
      bayLight.position.set(bx, 0.16 + groundH - 0.28, frontZ + 0.13);
      g.add(bayLight);

      // Symmetrical yellow bay parking guide lines on the concrete floor
      for (const gx of [-bayW * 0.42, bayW * 0.42]) {
        const guide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 2.2), safetyYellow);
        guide.position.set(bx + gx, 0.172, 0.18);
        g.add(guide);
      }
    }

    // Helper: realistic symmetrical mini cargo truck with 4 wheels, hubcaps, chassis, loaded bed, detailed cab & headlights
    const addDetailedTruck = (tx: number, cabCol: string, bedCol: string) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0.16, 0.14);

      // 4 black tires with bright silver wheel rims
      const tireMat = mat('#18181b', 0.85);
      const hubMat = mat('#e2e8f0', 0.35, 0.25);
      for (const [wx, wz] of [
        [-0.46, -0.58],
        [0.46, -0.58],
        [-0.46, 0.46],
        [0.46, 0.46],
      ]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.13, 12), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, 0.17, wz);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.145, 10), hubMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(wx, 0.17, wz);
        tg.add(tire, hub);
      }

      // Dark steel chassis & silver front bumper
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 1.82), mat('#334155', 0.7));
      chassis.position.set(0, 0.24, -0.06);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.11, 0.1), mat('#e2e8f0', 0.35, 0.2));
      bumper.position.set(0, 0.24, 0.88);
      tg.add(chassis, bumper);

      // Rear cargo dump bed + palm/crop cargo heap
      const cargoBed = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.62, 1.16), mat(bedCol, 0.68));
      cargoBed.position.set(0, 0.61, -0.36);
      const bedRail = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 1.2), mat('#f59e0b', 0.5));
      bedRail.position.set(0, 0.92, -0.36);
      const cargoLoad = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 1.02), mat('#ea580c', 0.85));
      cargoLoad.position.set(0, 0.96, -0.36);
      tg.add(cargoBed, bedRail, cargoLoad);

      // Detailed front truck cab + windshield + dark grille + glowing headlights + roof spoiler
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.66, 0.58), mat(cabCol, 0.42, 0.12));
      cab.position.set(0, 0.62, 0.56);
      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.42), mat('#f8fafc', 0.45));
      cabRoof.position.set(0, 1.0, 0.5);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.28, 0.05), glassCyan);
      windshield.position.set(0, 0.72, 0.85);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.05), mat('#1e293b', 0.6));
      grille.position.set(0, 0.45, 0.855);
      tg.add(cab, cabRoof, windshield, grille);

      const hlMat = new THREE.MeshStandardMaterial({
        color: '#fef9c3',
        emissive: '#fef08a',
        emissiveIntensity: 0.9,
      });
      for (const hx of [-0.34, 0.34]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), hlMat);
        hl.position.set(hx, 0.44, 0.855);
        tg.add(hl);
      }

      g.add(tg);
    };

    if (level === 1) {
      addDetailedTruck(0, '#facc15', '#b45309');
    } else {
      addDetailedTruck(-1.05, '#facc15', '#b45309');
      addDetailedTruck(1.05, level >= 3 ? '#38bdf8' : '#fb923c', level >= 3 ? '#0369a1' : '#b45309');
    }

    // Helper: watertight 100% symmetrical 2-slope gabled industrial steel roof
    const addGabledIndustrialRoof = (roofY: number, rw: number, rd: number, rh: number, roofColor: string) => {
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-rd / 2, 0);
      gableShape.lineTo(0, rh);
      gableShape.lineTo(rd / 2, 0);
      gableShape.closePath();
      const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: rw - 0.14, bevelEnabled: false });
      gableGeo.translate(0, 0, -(rw - 0.14) / 2);
      gableGeo.rotateY(Math.PI / 2);
      const gableMesh = new THREE.Mesh(gableGeo, wallMat);
      gableMesh.position.set(0, roofY, hangarZ);
      g.add(gableMesh);

      const slopeLen = Math.hypot(rd / 2 + 0.18, rh);
      const slopeAngle = Math.atan2(rh, rd / 2);
      const roofSheetMat = mat(roofColor, 0.45, 0.18);
      for (const sz of [-1, 1]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.18, 0.09, slopeLen), roofSheetMat);
        panel.position.set(0, roofY + rh / 2 + 0.02, hangarZ + sz * (rd / 4 + 0.03));
        panel.rotation.x = sz * slopeAngle;
        g.add(panel);
      }
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.22, 0.1, 0.16), mat('#f8fafc', 0.4));
      ridge.position.set(0, roofY + rh + 0.04, hangarZ);
      g.add(ridge);
    };

    const topOfGround = 0.16 + groundH;
    if (level <= 2) {
      addGabledIndustrialRoof(topOfGround, hangarW, hangarD, level === 1 ? 0.62 : 0.72, level === 1 ? '#d97706' : '#0284c7');
    } else {
      // Lv.3: Integrated full-width modern 2nd-floor Glass Dispatch Control Office + sleek overhanging steel roof
      const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(hangarW + 0.18, 0.14, hangarD + 0.24), mat('#f8fafc', 0.45));
      floorSlab.position.set(0, topOfGround + 0.07, hangarZ + 0.04);
      const accentBand = new THREE.Mesh(new THREE.BoxGeometry(hangarW + 0.2, 0.07, hangarD + 0.26), goldMat);
      accentBand.position.set(0, topOfGround + 0.15, hangarZ + 0.04);
      g.add(floorSlab, accentBand);

      const upperH = 0.78;
      const upperY = topOfGround + 0.14 + upperH / 2;
      const upperCore = new THREE.Mesh(new THREE.BoxGeometry(hangarW - 0.04, upperH, hangarD - 0.04), wallMat);
      upperCore.position.set(0, upperY, hangarZ);
      // Wrap-around dispatch glass + crisp white vertical mullions
      const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(hangarW + 0.02, 0.48, hangarD + 0.02), glassCyan);
      upperGlass.position.set(0, upperY + 0.03, hangarZ);
      g.add(upperCore, upperGlass);

      for (const mx of [-2.08, -1.04, 0, 1.04, 2.08]) {
        for (const mz of [hangarZ - hangarD / 2, hangarZ + hangarD / 2]) {
          const mul = new THREE.Mesh(new THREE.BoxGeometry(0.11, upperH, 0.11), wallMat);
          mul.position.set(mx, upperY, mz);
          g.add(mul);
        }
      }

      // Clean low-pitched modern steel gable roof over the 2nd floor
      addGabledIndustrialRoof(topOfGround + 0.14 + upperH, hangarW + 0.12, hangarD + 0.18, 0.56, '#0369a1');

      // Rooftop comms antenna on back corner
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.52, 6), steelMat);
      mast.position.set(1.65, topOfGround + 0.14 + upperH + 0.45, hangarZ - 0.52);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#f87171', emissive: '#ef4444', emissiveIntensity: 0.9 })
      );
      beacon.position.set(1.65, topOfGround + 0.14 + upperH + 0.73, hangarZ - 0.52);
      g.add(mast, beacon);
    }

    return enableShadow(g);
  }

  if (kind === 'palm_block') {
    // 5x5: Lv.1 4 Pohon Sawit -> Lv.2 + Pos Timbang Tengah -> Lv.3 Estate Sawit Modern + Gardu Panen!
    const pad = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.14, 4.7), mat('#4d7a36', 0.92));
    pad.position.y = 0.07;
    g.add(pad);
    const treeScale = 0.9 + (level - 1) * 0.1;
    for (const [px, pz] of [
      [-1.32, -1.32],
      [1.32, -1.32],
      [-1.32, 1.32],
      [1.32, 1.32],
    ]) {
      const tree = createOilPalmTree(treeScale, true);
      tree.position.set(px, 0.12, pz);
      g.add(tree);
    }
    if (level >= 2) {
      // Symmetrical center TBS collection depot
      const depot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.15), mat('#d6d3d1'));
      depot.position.y = 0.42;
      const depotRoof = new THREE.Mesh(
        createHipRoofGeo(1.45, 1.45, 0.45),
        mat(level === 3 ? '#0284c7' : '#d97706', 0.6)
      );
      depotRoof.position.y = 0.92;
      g.add(depot, depotRoof);
    }
    return enableShadow(g);
  }

  if (kind === 'extra_chicken_coop' || kind === 'extra_goat_pen' || kind === 'extra_cow_barn') {
    // Extra Buildable Livestock Pens (4x3 for Chicken/Goat, 4x4 for Cow Barn) — Lv.1 -> Lv.2 -> Lv.3!
    const isCow = kind === 'extra_cow_barn';
    const isGoat = kind === 'extra_goat_pen';
    const padW = 3.74;
    const padD = isCow ? 3.72 : 2.74;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(padW, 0.14, padD), mat('#9c8465', 0.92));
    pad.position.y = 0.07;
    g.add(pad);

    // Clean perimeter livestock fence (scales visually with level 1 -> 2 -> 3!)
    g.add(createFenceBox(padW - 0.18, padD - 0.18, level as PenTier));

    // Symmetrical Barn Shelter on back half
    const barnW = isCow ? 2.8 : 2.45;
    const barnD = isCow ? 1.55 : 1.15;
    const barnH = 0.95 + (level - 1) * 0.22;
    const barnZ = -(padD / 2) + barnD / 2 + 0.25;
    const barnWall = mat(level >= 2 ? '#f8fafc' : '#e7d5bc', 0.65);
    const roofCol = isCow ? '#0284c7' : isGoat ? '#16a34a' : '#dc2626';
    const barn = new THREE.Mesh(new THREE.BoxGeometry(barnW, barnH, barnD), barnWall);
    barn.position.set(-0.25, 0.14 + barnH / 2, barnZ);
    const roof = new THREE.Mesh(
      createHipRoofGeo(barnW + 0.36, barnD + 0.34, 0.58 + (level - 1) * 0.12),
      mat(roofCol, 0.55)
    );
    roof.position.set(-0.25, 0.14 + barnH + 0.28 + (level - 1) * 0.06, barnZ);
    const barnDoor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.65, 0.08), mat('#78350f', 0.8));
    barnDoor.position.set(-0.25, 0.48, barnZ + barnD / 2 + 0.02);
    g.add(barn, roof, barnDoor);

    // Feed Silo beside barn (Lv.2-3, or always on Cow Barn)
    if (isCow || level >= 2) {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 1.38 + (level - 1) * 0.25, 12), steelMat);
      silo.position.set(1.38, 0.84 + (level - 1) * 0.12, barnZ);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.36, 12), mat(roofCol, 0.45));
      cap.position.set(1.38, 1.7 + (level - 1) * 0.25, barnZ);
      g.add(silo, cap);
    }

    // Live animated animals inside the extra pen (roam, hop, graze & peck inside fenced yard!)
    const sp: AnimalSpecies = isCow ? 'cow' : isGoat ? 'goat' : 'chicken';
    const minX = -1.22;
    const maxX = isGoat ? 0.92 : 1.22;
    const minZ = isCow ? 0.42 : 0.28;
    const maxZ = isCow ? 1.32 : 0.92;
    const positions: [number, number, number][] = isCow
      ? level >= 2
        ? [
            [-0.92, 0.72, 0.4],
            [0.05, 1.12, -0.3],
            [0.92, 0.76, -0.8],
          ]
        : [
            [-0.85, 0.78, 0.4],
            [0.75, 0.95, -0.6],
          ]
      : level >= 3
        ? [
            [-1.02, 0.48, 0.3],
            [-0.32, 0.78, -0.4],
            [0.36, 0.46, 0.9],
            [0.82, 0.76, -1.1],
          ]
        : [
            [-0.98, 0.54, 0.3],
            [-0.02, 0.74, -0.4],
            [0.78, 0.5, 0.8],
          ];
    positions.forEach(([ax, az, ry], idx) => {
      const ani = createAnimalMesh(sp);
      ani.name = `extraAnimal_${idx}`;
      ani.position.set(ax, 0.14, az);
      ani.rotation.y = ry;
      ani.userData.extraAnimal = {
        species: sp,
        minX,
        maxX,
        minZ,
        maxZ,
        x: ax,
        z: az,
        tx: ax,
        tz: az,
        rot: ry,
        waitTimer: 0.4 + idx * 0.7,
        phase: idx * 2.1 + Math.random() * 3,
        speed: sp === 'chicken' ? 0.72 : sp === 'goat' ? 0.58 : 0.38,
      };
      g.add(ani);
    });

    // Extra wool bales in Goat/Sheep Wool Pen!
    if (isGoat) {
      for (const wx of [1.22, 1.48]) {
        const woolBale = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), mat('#f8fafc', 0.92));
        woolBale.position.set(wx, 0.3, 0.88);
        g.add(woolBale);
      }
    }
    return enableShadow(g);
  }

  if (kind === 'wool_factory' || kind === 'milk_factory' || kind === 'meat_factory') {
    // Standalone Modern Livestock Production Factories (4x3, Lv.1 -> Lv.2 -> Lv.3)!
    const isMilk = kind === 'milk_factory';
    const isMeat = kind === 'meat_factory';
    const accentHex = isMilk ? '#0284c7' : isMeat ? '#dc2626' : '#d97706';
    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.76, 0.16, 2.76), mat('#cbd5e1', 0.8));
    pad.position.y = 0.08;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 2.8), mat(accentHex, 0.45));
    trim.position.y = 0.16;
    g.add(pad, trim);

    const wallMat = mat('#f8fafc', 0.46);
    const hallW = 2.42;
    const hallD = 1.92;
    const hallH = 1.18 + (level - 1) * 0.28;
    const hallX = isMilk ? 0.46 : -0.46;
    const hallZ = -0.14;

    // Main Bright Factory Hall + Pitched Gable Roof + Panoramic Glass Window
    const hall = new THREE.Mesh(new THREE.BoxGeometry(hallW, hallH, hallD), wallMat);
    hall.position.set(hallX, 0.16 + hallH / 2, hallZ);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.06, 0.14, hallD + 0.06), mat(accentHex, 0.4));
    fascia.position.set(hallX, 0.16 + hallH - 0.08, hallZ);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.46, 0.08), glassCyan);
    win.position.set(hallX, 0.16 + hallH * 0.62, hallZ + hallD / 2 + 0.01);
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.64, 0.08), steelMat);
    shutter.position.set(hallX - 0.35, 0.48, hallZ + hallD / 2 + 0.01);
    g.add(hall, fascia, win, shutter);

    // Symmetrical 2-slope industrial roof
    const rH = 0.56;
    const sh = new THREE.Shape();
    sh.moveTo(-hallD / 2, 0);
    sh.lineTo(0, rH);
    sh.lineTo(hallD / 2, 0);
    sh.closePath();
    const gGeo = new THREE.ExtrudeGeometry(sh, { depth: hallW - 0.06, bevelEnabled: false });
    gGeo.translate(0, 0, -(hallW - 0.06) / 2);
    gGeo.rotateY(Math.PI / 2);
    const gMesh = new THREE.Mesh(gGeo, wallMat);
    gMesh.position.set(hallX, 0.16 + hallH, hallZ);
    g.add(gMesh);
    const sLen = Math.hypot(hallD / 2 + 0.12, rH);
    const sAng = Math.atan2(rH, hallD / 2);
    for (const sz of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.16, 0.08, sLen), mat(accentHex, 0.46, 0.15));
      panel.position.set(hallX, 0.16 + hallH + rH / 2 + 0.02, hallZ + sz * (hallD / 4 + 0.02));
      panel.rotation.x = sz * sAng;
      g.add(panel);
    }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.2, 0.09, 0.12), wallMat);
    ridge.position.set(hallX, 0.16 + hallH + rH + 0.04, hallZ);
    g.add(ridge);

    // Specialized Iconic Industrial Equipment per Factory Type!
    if (isMilk) {
      // Twin Stainless Milk Silos + Blue Pipe + Golden Cheese Sign!
      for (const sz of [-0.56, 0.36]) {
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 1.45 + (level - 1) * 0.25, 16), wallMat);
        silo.position.set(-1.18, 0.88 + (level - 1) * 0.12, sz);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.16, 16), mat('#0ea5e9', 0.35));
        band.position.set(-1.18, 1.15 + (level - 1) * 0.15, sz);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), steelMat);
        dome.position.set(-1.18, 1.6 + (level - 1) * 0.25, sz);
        g.add(silo, band, dome);
      }
      const cheeseLogo = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14), goldMat);
      cheeseLogo.rotation.x = Math.PI / 2;
      cheeseLogo.position.set(hallX, 0.16 + hallH + 0.26, hallZ + hallD / 2 + 0.04);
      g.add(cheeseLogo);
    } else if (isMeat) {
      // Cold-Chain Chiller Refrigeration Towers + Red-White Cold Crates!
      for (const sz of [-0.54, 0.34]) {
        const chiller = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.25 + (level - 1) * 0.22, 0.72), steelMat);
        chiller.position.set(1.2, 0.78 + (level - 1) * 0.11, sz);
        const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), mat('#334155', 0.5));
        fan.rotation.z = Math.PI / 2;
        fan.position.set(1.63, 0.92 + (level - 1) * 0.12, sz);
        const coldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.74), mat('#38bdf8', 0.35));
        coldStripe.position.set(1.2, 1.32 + (level - 1) * 0.22, sz);
        g.add(chiller, fan, coldStripe);
      }
      for (const cx of [-1.0, -0.56, -0.12]) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.28), mat('#ef4444', 0.5));
        box.position.set(cx, 0.28, 1.06);
        g.add(box);
      }
    } else {
      // Wool & Textile Mill: Fluffy White Wool Bales + Colorful Dyed Yarn Spools!
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 1.65), mat('#78350f', 0.85));
      pallet.position.set(1.18, 0.2, -0.1);
      g.add(pallet);
      for (const [wx, wz, wy] of [
        [1.18, -0.58, 0.44],
        [1.18, -0.08, 0.44],
        [1.18, 0.42, 0.44],
        [1.18, -0.32, 0.78],
        [1.18, 0.18, 0.78],
      ]) {
        const bale = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.42), mat('#fefce8', 0.9));
        bale.position.set(wx, wy, wz);
        g.add(bale);
      }
      // Colorful yarn spools lined cleanly in front
      for (const [sx, col] of [
        [-1.02, '#f59e0b'],
        [-0.64, '#ef4444'],
        [-0.26, '#0ea5e9'],
        [0.12, '#22c55e'],
      ] as [number, string][]) {
        const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 10), mat(col, 0.5));
        spool.position.set(sx, 0.34, 1.05);
        g.add(spool);
      }
    }

    return enableShadow(g);
  }

  // boss_hq: 5x4 Kantor Pusat Bos Sawit — Bright Modern Corporate Tower!
  // Lv.1: 2 Lantai + Kanopi Lobby -> Lv.2: 3 Lantai + Sayap Kembar + Helipad -> Lv.3: Menara 4 Lantai + Sayap Tinggi + Mahkota Emas & Helipad!
  const marbleMat = mat('#e2e8f0', 0.62);
  const plazaMat = mat('#cbd5e1', 0.75);
  const stoneWhite = mat('#f8fafc', 0.48);
  const darkFrame = mat('#334155', 0.55);
  const lobbyGlow = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });

  // Grand marble plaza + VIP front steps + symmetrical ornamental planters
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.2, 3.68), plazaMat);
  base.position.y = 0.1;
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.04, 3.42), marbleMat);
  forecourt.position.y = 0.22;
  const steps = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 0.42), stoneWhite);
  steps.position.set(0, 0.22, 1.62);
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.03, 0.72), mat('#b91c1c', 0.85));
  carpet.position.set(0, 0.25, 1.46);
  g.add(base, forecourt, steps, carpet);

  for (const sx of [-1.88, 1.88]) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.56), stoneWhite);
    planter.position.set(sx, 0.35, 1.42);
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), mat('#16a34a', 0.8));
    shrub.position.set(sx, 0.56, 1.42);
    g.add(planter, shrub);
  }

  // Helper: build one crisp architectural office floor with white floor slab, sky-blue curtain glass & vertical white mullions
  const towerZ = -0.18;
  const addOfficeFloor = (yBottom: number, fw: number, fh: number, fd: number, isLobby: boolean) => {
    // Structural core + glass curtain wall
    const core = new THREE.Mesh(new THREE.BoxGeometry(fw - 0.1, fh, fd - 0.1), stoneWhite);
    core.position.set(0, yBottom + fh / 2, towerZ);
    const glassBand = new THREE.Mesh(
      new THREE.BoxGeometry(fw - 0.02, fh - 0.18, fd - 0.02),
      isLobby ? glassCyan : glassCyan
    );
    glassBand.position.set(0, yBottom + fh / 2, towerZ);
    // Clean projecting horizontal architectural slab ledge at top of floor
    const slab = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.14, 0.16, fd + 0.14), stoneWhite);
    slab.position.set(0, yBottom + fh, towerZ);
    g.add(core, glassBand, slab);

    // Symmetrical crisp vertical concrete mullions on front & back
    const colCount = fw >= 3.1 ? 5 : 4;
    for (let i = 0; i < colCount; i++) {
      const mx = -fw / 2 + 0.06 + (i / (colCount - 1)) * (fw - 0.12);
      for (const mz of [towerZ - fd / 2 + 0.02, towerZ + fd / 2 - 0.02]) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, fh, 0.11), stoneWhite);
        mullion.position.set(mx, yBottom + fh / 2, mz);
        g.add(mullion);
      }
    }
    // Side mullions (left & right)
    for (const mx of [-fw / 2 + 0.02, fw / 2 - 0.02]) {
      for (const mz of [towerZ - fd * 0.22, towerZ + fd * 0.22]) {
        const sideMul = new THREE.Mesh(new THREE.BoxGeometry(0.11, fh, 0.11), stoneWhite);
        sideMul.position.set(mx, yBottom + fh / 2, mz);
        g.add(sideMul);
      }
    }
  };

  // Ground Lobby + Upper Office Floors (2, 3, or 4 stories)
  const mainW = level === 1 ? 3.46 : 2.74;
  const mainD = 2.32;
  const floors = level + 1; // 2, 3, 4 floors
  let curY = 0.24;

  for (let fl = 0; fl < floors; fl++) {
    const isLobby = fl === 0;
    const fh = isLobby ? 1.04 : 0.86;
    const stepShrink = fl >= 3 ? 0.24 : 0;
    addOfficeFloor(curY, mainW - stepShrink, fh, mainD - stepShrink * 0.7, isLobby);
    curY += fh;
  }

  // Grand Ground-Floor Entrance Doors & Porte-Cochère Canopy facing front (+Z)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.88, 0.12), darkFrame);
  doorFrame.position.set(0, 0.24 + 0.44, towerZ + mainD / 2 + 0.02);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 0.14), lobbyGlow);
  doorGlass.position.set(0, 0.24 + 0.42, towerZ + mainD / 2 + 0.02);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 0.82), stoneWhite);
  canopy.position.set(0, 1.18, towerZ + mainD / 2 + 0.42);
  const canopyGold = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.07, 0.88), goldMat);
  canopyGold.position.set(0, 1.24, towerZ + mainD / 2 + 0.42);
  g.add(doorFrame, doorGlass, canopy, canopyGold);

  for (const cx of [-0.78, 0.78]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.94, 10), goldMat);
    col.position.set(cx, 0.24 + 0.47, towerZ + mainD / 2 + 0.72);
    g.add(col);
  }

  // Symmetrical Executive Glass Side Wings (Lv.2: 2 stories, Lv.3: 3 stories)
  if (level >= 2) {
    const wingFloors = level === 2 ? 2 : 3;
    const wingW = 0.84;
    const wingD = 1.88;
    for (const sx of [-1, 1]) {
      const wx = sx * (mainW / 2 + wingW / 2 - 0.04);
      let wy = 0.24;
      for (let wf = 0; wf < wingFloors; wf++) {
        const wfh = wf === 0 ? 0.98 : 0.82;
        const wCore = new THREE.Mesh(new THREE.BoxGeometry(wingW - 0.06, wfh, wingD - 0.06), stoneWhite);
        wCore.position.set(wx, wy + wfh / 2, towerZ);
        const wGlass = new THREE.Mesh(new THREE.BoxGeometry(wingW, wfh - 0.18, wingD), glassCyan);
        wGlass.position.set(wx, wy + wfh / 2, towerZ);
        const wSlab = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.1, 0.14, wingD + 0.1), stoneWhite);
        wSlab.position.set(wx, wy + wfh, towerZ);
        g.add(wCore, wGlass, wSlab);
        wy += wfh;
      }
      // Crisp rooftop parapet trim on each wing
      const wingCrown = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.12, 0.08, wingD + 0.12), goldMat);
      wingCrown.position.set(wx, wy + 0.1, towerZ);
      g.add(wingCrown);
    }
  }

  // Bright Architectural Rooftop Parapet, Golden Cornice & Helipad / Skylight
  const topShrink = floors >= 4 ? 0.24 : 0;
  const topW = mainW - topShrink;
  const topD = mainD - topShrink * 0.7;

  // Warm luminous gold corporate fascia crown (NEVER muddy dark brown!)
  const goldBand = new THREE.Mesh(new THREE.BoxGeometry(topW + 0.18, 0.12, topD + 0.18), goldMat);
  goldBand.position.set(0, curY + 0.12, towerZ);
  // Light gray rooftop deck inset inside white parapet perimeter walls
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(topW - 0.04, 0.06, topD - 0.04), mat('#94a3b8', 0.8));
  roofDeck.position.set(0, curY + 0.18, towerZ);
  g.add(goldBand, roofDeck);

  const paraH = 0.18;
  const paraT = 0.11;
  const paraY = curY + 0.24;
  const pFront = new THREE.Mesh(new THREE.BoxGeometry(topW + 0.12, paraH, paraT), stoneWhite);
  pFront.position.set(0, paraY, towerZ + topD / 2);
  const pBack = new THREE.Mesh(new THREE.BoxGeometry(topW + 0.12, paraH, paraT), stoneWhite);
  pBack.position.set(0, paraY, towerZ - topD / 2);
  const pLeft = new THREE.Mesh(new THREE.BoxGeometry(paraT, paraH, topD + 0.04), stoneWhite);
  pLeft.position.set(-topW / 2, paraY, towerZ);
  const pRight = new THREE.Mesh(new THREE.BoxGeometry(paraT, paraH, topD + 0.04), stoneWhite);
  pRight.position.set(topW / 2, paraY, towerZ);
  g.add(pFront, pBack, pLeft, pRight);

  if (level === 1) {
    // Lv.1 Corporate Atrium Glass Skylight + neat twin HVAC units
    const skylight = new THREE.Mesh(createHipRoofGeo(1.42, 1.04, 0.36), glassCyan);
    skylight.position.set(0, curY + 0.38, towerZ);
    const skyFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 1.12), stoneWhite);
    skyFrame.position.set(0, curY + 0.24, towerZ);
    g.add(skyFrame, skylight);
    for (const hx of [-1.18, 1.18]) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.42), mat('#cbd5e1', 0.6));
      hvac.position.set(hx, curY + 0.32, towerZ - 0.56);
      g.add(hvac);
    }
  } else {
    // Lv.2 & Lv.3 Corporate Rooftop Helipad with unmistakable crisp 'H' markings!
    const heliPad = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.78, 0.08, 24), mat('#334155', 0.72));
    heliPad.position.set(0, curY + 0.24, towerZ);
    const heliRing = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.65, 24),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide })
    );
    heliRing.rotation.x = -Math.PI / 2;
    heliRing.position.set(0, curY + 0.29, towerZ);
    g.add(heliPad, heliRing);

    // Crisp bright 'H' emblem on the helipad
    const hMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    const hLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.62), hMat);
    hLeft.position.set(-0.2, curY + 0.295, towerZ);
    const hRight = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.62), hMat);
    hRight.position.set(0.2, curY + 0.295, towerZ);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.11), hMat);
    hBar.position.set(0, curY + 0.295, towerZ);
    g.add(hLeft, hRight, hBar);

    if (level >= 3) {
      // Lv.3 Corporate Crown Spire & Twin Comms Antennas at rear corners
      const fin = new THREE.Mesh(new THREE.BoxGeometry(topW * 0.76, 0.36, 0.14), goldMat);
      fin.position.set(0, curY + 0.48, towerZ - topD / 2 + 0.02);
      g.add(fin);
      for (const ax of [-topW / 2 + 0.22, topW / 2 - 0.22]) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.78, 6), steelMat);
        ant.position.set(ax, curY + 0.62, towerZ - topD / 2 + 0.16);
        const tip = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 8, 8),
          new THREE.MeshStandardMaterial({ color: '#f87171', emissive: '#ef4444', emissiveIntensity: 1.0 })
        );
        tip.position.set(ax, curY + 1.04, towerZ - topD / 2 + 0.16);
        g.add(ant, tip);
      }
    }
  }

  return enableShadow(g);
}

/**
 * 3D Construction Scaffolding + Animated Hammering Builder Overlay
 * shown over ANY building currently undergoing a timed upgrade!
 */
export function createConstructionOverlayMesh(w: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const hw = w / 2 - 0.15;
  const hd = d / 2 - 0.15;
  const poleMat = mat('#d97706', 0.7);
  const barMat = mat('#facc15', 0.6);
  const blackMat = mat('#18181b', 0.8);

  // 4 corner scaffolding towers + yellow-black safety perimeter bars
  for (const [cx, cz] of [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.35, 6), poleMat);
    pole.position.set(cx, 1.18, cz);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 8), mat('#f97316', 0.5));
    cone.position.set(cx * 0.92, 0.22, cz * 0.92);
    g.add(pole, cone);
  }

  for (const bh of [0.75, 1.75]) {
    const northBar = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.08, 0.07), barMat);
    northBar.position.set(0, bh, -hd);
    const southBar = northBar.clone();
    southBar.position.z = hd;
    const westBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, hd * 2), barMat);
    westBar.position.set(-hw, bh, 0);
    const eastBar = westBar.clone();
    eastBar.position.x = hw;
    g.add(northBar, southBar, westBar, eastBar);
  }

  // Animated 3D Builder standing in front, wearing a yellow safety hard-hat & hammering!
  const builder = new THREE.Group();
  builder.name = 'builder';
  builder.position.set(0, 0.08, hd + 0.32);
  builder.rotation.y = Math.PI; // Faces the building while working!

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.22), mat('#1e3a8a'));
  legs.position.y = 0.2;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.24), mat('#f97316'));
  torso.position.y = 0.58;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.25), barMat);
  stripe.position.y = 0.56;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.26), mat('#f5c9a6'));
  head.position.y = 0.94;
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mat('#facc15', 0.35)
  );
  helmet.position.y = 1.04;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.04, 10), mat('#eab308'));
  brim.position.y = 1.04;

  // Hammering right arm pivot
  const hammerArm = new THREE.Group();
  hammerArm.name = 'hammerArm';
  hammerArm.position.set(0.24, 0.74, 0);
  const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.11), mat('#f97316'));
  armMesh.position.y = -0.14;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 5), mat('#78350f'));
  handle.position.set(0, -0.32, 0.14);
  handle.rotation.x = Math.PI / 2;
  const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.1), blackMat);
  hammerHead.position.set(0, -0.32, 0.32);
  hammerArm.add(armMesh, handle, hammerHead);

  // Dust/spark puff when hammer hits
  const workSpark = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.14, 0),
    new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.85 })
  );
  workSpark.name = 'workSpark';
  workSpark.position.set(0.24, 0.58, 0.42);

  builder.add(legs, torso, stripe, head, helmet, brim, hammerArm, workSpark);
  g.add(builder);

  return enableShadow(g);
}

export type NpcRole =
  | 'peternak'
  | 'pekerja_pabrik'
  | 'penjaga_warung'
  | 'supir_truk'
  | 'satpam'
  | 'eksekutif'
  | 'petugas_kopdes'
  | 'pemanen_sawit'
  | 'warga';

/**
 * Role-appropriate articulated 3D Nusantara NPC characters
 * (matching Warung, Garasi Truk, Kantor Pusat Bos Sawit, Kopdes, Pabrik, Kebun Sawit, Ternak & Warga Desa!)
 */
export function createNpcMesh(role: NpcRole, variant = 0): THREE.Group {
  const g = new THREE.Group();

  const wargaShirts = ['#0d9488', '#7c3aed', '#d97706', '#db2777', '#0284c7'];
  const skinTones = ['#e6b88a', '#d4a373', '#f1c29b', '#c68b59'];
  const skinCol = skinTones[variant % skinTones.length];

  let shirtCol = '#16a34a';
  let pantsCol = '#1f2937';
  if (role === 'peternak') {
    shirtCol = '#15803d';
    pantsCol = '#57534e';
  } else if (role === 'pekerja_pabrik') {
    shirtCol = '#1d4ed8';
    pantsCol = '#1e293b';
  } else if (role === 'penjaga_warung') {
    shirtCol = '#ea580c';
    pantsCol = '#44403c';
  } else if (role === 'supir_truk') {
    shirtCol = '#f97316';
    pantsCol = '#1e3a8a';
  } else if (role === 'satpam') {
    shirtCol = '#e0f2fe';
    pantsCol = '#1e3a8a';
  } else if (role === 'eksekutif') {
    shirtCol = '#1e293b';
    pantsCol = '#0f172a';
  } else if (role === 'petugas_kopdes') {
    shirtCol = '#d6c49e';
    pantsCol = '#78716c';
  } else if (role === 'pemanen_sawit') {
    shirtCol = '#4d7c0f';
    pantsCol = '#365314';
  } else {
    shirtCol = wargaShirts[variant % wargaShirts.length];
    pantsCol = '#334155';
  }

  // Articulated legs
  const legMat = mat(pantsCol, 0.8);
  const legL = new THREE.Group();
  legL.name = 'legL';
  legL.position.set(-0.075, 0.32, 0);
  const legLM = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.13), legMat);
  legLM.position.y = -0.16;
  legL.add(legLM);

  const legR = new THREE.Group();
  legR.name = 'legR';
  legR.position.set(0.075, 0.32, 0);
  const legRM = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.13), legMat);
  legRM.position.y = -0.16;
  legR.add(legRM);
  g.add(legL, legR);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.35, 0.21), mat(shirtCol, 0.72));
  torso.position.y = 0.5;
  g.add(torso);

  // Articulated arms
  const armMat = mat(shirtCol, 0.72);
  const armL = new THREE.Group();
  armL.name = 'armL';
  armL.position.set(-0.2, 0.63, 0);
  const armLM = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.095), armMat);
  armLM.position.y = -0.12;
  armL.add(armLM);

  const armR = new THREE.Group();
  armR.name = 'armR';
  armR.position.set(0.2, 0.63, 0);
  const armRM = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.095), armMat);
  armRM.position.y = -0.12;
  armR.add(armRM);
  g.add(armL, armR);

  // Head + simple hair base
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), mat(skinCol, 0.78));
  head.position.y = 0.79;
  g.add(head);

  // Role-specific Nusantara uniforms, headgear & held props!
  if (role === 'peternak') {
    // Caping bambu + yellow feed bucket in right hand
    const caping = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.22, 8), mat('#ddb462', 0.82));
    caping.position.y = 1.0;
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.14, 7), mat('#eab308', 0.5));
    bucket.position.set(0, -0.26, 0.06);
    armR.add(bucket);
    g.add(caping);
  } else if (role === 'pekerja_pabrik') {
    // Yellow safety helmet + white work apron
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat('#facc15', 0.35)
    );
    helmet.position.y = 0.89;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 10), mat('#eab308', 0.4));
    brim.position.y = 0.89;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.04), mat('#f8fafc', 0.75));
    apron.position.set(0, 0.42, 0.11);
    g.add(helmet, brim, apron);
  } else if (role === 'penjaga_warung') {
    // Crisp white shopkeeper apron + dark neat hair bun
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.04), mat('#f8fafc', 0.72));
    apron.position.set(0, 0.43, 0.11);
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.26), mat('#18181b', 0.85));
    hair.position.y = 0.91;
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mat('#18181b', 0.85));
    bun.position.set(0, 0.84, -0.14);
    g.add(apron, hair, bun);
  } else if (role === 'supir_truk') {
    // High-vis reflective stripes on orange vest + blue trucker cap
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.065, 0.23), mat('#fef08a', 0.35));
    stripe.position.y = 0.5;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.11, 0.25), mat('#0284c7', 0.55));
    cap.position.y = 0.92;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.12), mat('#0369a1', 0.55));
    visor.position.set(0, 0.89, 0.15);
    g.add(stripe, cap, visor);
  } else if (role === 'satpam') {
    // Indonesian Security Guard: navy tie, shoulder epaulets, peaked security cap & baton
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.03), mat('#1e3a8a', 0.6));
    tie.position.set(0, 0.52, 0.115);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.11, 10), mat('#1e3a8a', 0.55));
    cap.position.y = 0.94;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.11), mat('#0f172a', 0.4));
    visor.position.set(0, 0.89, 0.14);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.03), mat('#fbbf24', 0.3, 0.2));
    badge.position.set(0.09, 0.58, 0.115);
    g.add(tie, cap, visor, badge);
  } else if (role === 'eksekutif') {
    // Modern Boss HQ executive: white shirt V, golden tie, neat hair & leather briefcase
    const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.03), mat('#f8fafc', 0.5));
    innerShirt.position.set(0, 0.53, 0.108);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.03), mat('#fbbf24', 0.35, 0.2));
    tie.position.set(0, 0.52, 0.118);
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.1, 0.25), mat('#18181b', 0.78));
    hair.position.y = 0.91;
    const briefcase = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.26), mat('#78350f', 0.55));
    briefcase.position.set(0, -0.26, 0.02);
    armR.add(briefcase);
    g.add(innerShirt, tie, hair);
  } else if (role === 'petugas_kopdes') {
    // Khaki Nusantara PDH uniform + black Peci + clipboard
    const peci = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.26), mat('#18181b', 0.7));
    peci.position.y = 0.94;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.03), mat('#b45309', 0.7));
    board.position.set(0, -0.18, 0.12);
    armL.add(board);
    g.add(peci);
  } else if (role === 'pemanen_sawit') {
    // Plantation helmet + orange vest + harvesting pole
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat('#f59e0b', 0.4)
    );
    helmet.position.y = 0.89;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.225), mat('#f97316', 0.65));
    vest.position.y = 0.52;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.35, 5), mat('#cbd5e1', 0.4, 0.2));
    pole.position.set(0, 0.15, 0.08);
    pole.rotation.x = 0.18;
    armR.add(pole);
    g.add(helmet, vest);
  } else {
    // Warga Desa: alternating peci / hijab / casual hair
    if (variant % 3 === 0) {
      const peci = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.26), mat('#18181b', 0.72));
      peci.position.y = 0.94;
      g.add(peci);
    } else if (variant % 3 === 1) {
      // Modest Nusantara kerudung
      const hijab = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.26, 0.28),
        mat(variant % 2 === 0 ? '#f472b6' : '#fef3c7', 0.75)
      );
      hijab.position.set(0, 0.82, -0.02);
      g.add(hijab);
    } else {
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.1, 0.25), mat('#27272a', 0.8));
      hair.position.y = 0.91;
      g.add(hair);
    }
  }

  g.scale.setScalar(0.92);
  return enableShadow(g);
}

/** Autonomous Employee / NPC Village House (Lv.1 Panggung Kayu -> Lv.2 Tembok Genteng -> Lv.3 Minimalis Modern!) */
export function createNpcHouseMesh(level: 1 | 2 | 3, accentHex: string): THREE.Group {
  const g = new THREE.Group();
  const warmWin = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#f59e0b',
    emissiveIntensity: 0.55,
  });

  // Neat residential village yard pad
  const yard = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.14, 3.1),
    mat(level >= 3 ? '#cbd5e1' : '#86efac', 0.88)
  );
  yard.position.y = 0.07;
  g.add(yard);

  if (level === 1) {
    // Lv.1: Cozy Wooden Stilt House (Rumah Panggung Kayu Pegawai)
    const wood = mat('#8b5a2b', 0.86);
    for (const [sx, sz] of [
      [-0.95, -0.75],
      [0.95, -0.75],
      [-0.95, 0.75],
      [0.95, 0.75],
    ]) {
      const stilt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.14), wood);
      stilt.position.set(sx, 0.34, sz);
      g.add(stilt);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 1.95), wood);
    deck.position.set(0, 0.56, 0);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 1.02, 1.45),
      new THREE.MeshStandardMaterial({ map: getBambooWallTexture('#e5cfa3'), roughness: 0.85 })
    );
    body.position.set(0, 1.12, -0.15);
    const roof = new THREE.Mesh(
      createHipRoofGeo(2.55, 2.05, 0.76),
      new THREE.MeshStandardMaterial({ map: getRoofTileTexture('#c2410c'), roughness: 0.76 })
    );
    roof.position.set(0, 1.96, -0.1);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.06), wood);
    door.position.set(-0.32, 0.94, 0.58);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.06), warmWin);
    win.position.set(0.42, 1.12, 0.58);
    const steps = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.32, 0.44), wood);
    steps.position.set(-0.32, 0.32, 1.08);
    g.add(deck, body, roof, door, win, steps);
  } else if (level === 2) {
    // Lv.2: Neat Nusantara Brick & Terracotta Tile House with Front Porch Pillars
    const porch = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 2.35), mat('#d6d3d1', 0.82));
    porch.position.y = 0.22;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.24, 1.65), mat('#fefce8', 0.72));
    body.position.set(0, 0.92, -0.18);
    const roof = new THREE.Mesh(
      createHipRoofGeo(2.95, 2.35, 0.82),
      mat(accentHex, 0.58, 0.1)
    );
    roof.position.set(0, 1.92, -0.1);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.78, 0.06), mat('#78350f', 0.78));
    door.position.set(0, 0.7, 0.66);
    for (const wx of [-0.72, 0.72]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.06), warmWin);
      win.position.set(wx, 0.96, 0.66);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 1.22, 8), mat('#f8fafc', 0.5));
      col.position.set(wx * 1.45, 0.92, 0.96);
      g.add(win, col);
    }
    g.add(porch, body, roof, door);
  } else {
    // Lv.3: Sleek Modern Minimalist Employee Residence with Carport Canopy & Panoramic Glass!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.18, 2.65), mat('#e2e8f0', 0.68));
    deck.position.y = 0.22;
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.48, 1.75), mat('#f8fafc', 0.45));
    mainBody.position.set(0, 1.04, -0.16);
    const accentWall = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.5, 1.82), mat(accentHex, 0.45, 0.12));
    accentWall.position.set(-0.88, 1.05, -0.16);
    const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.16, 2.18), mat('#f8fafc', 0.4));
    flatRoof.position.set(0, 1.84, -0.06);
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.08, 2.22), mat(accentHex, 0.4));
    roofTrim.position.set(0, 1.94, -0.06);
    const glassWin = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.68, 0.07), mat('#60a5fa', 0.16, 0.16));
    glassWin.position.set(0.48, 1.12, 0.73);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.86, 0.07), mat('#78350f', 0.65));
    door.position.set(-0.88, 0.74, 0.76);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 0.66), mat('#f8fafc', 0.42));
    canopy.position.set(0.48, 1.42, 0.98);
    g.add(deck, mainBody, accentWall, flatRoof, roofTrim, glassWin, door, canopy);
  }

  // Cheerful ornamental garden bush beside yard
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), mat('#16a34a', 0.8));
  bush.position.set(1.35, 0.34, 1.12);
  g.add(bush);

  return enableShadow(g);
}

/** 3D Autonomous Smart Farming Quadcopter Agri-Drone with spinning rotors & laser scanner cone! */
export function createIotAgriDroneMesh(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = mat('#f8fafc', 0.32, 0.2);
  const cyanMat = mat('#0ea5e9', 0.3, 0.2);
  const darkCarbon = mat('#334155', 0.5);

  const hub = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.42), bodyMat);
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.3), cyanMat);
  topCap.position.y = 0.12;
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 1.5 })
  );
  eye.position.set(0, -0.02, 0.22);
  g.add(hub, topCap, eye);

  // 4 carbon arms + 4 spinning rotor discs
  const armPositions: [number, number][] = [
    [-0.48, -0.38],
    [0.48, -0.38],
    [-0.48, 0.38],
    [0.48, 0.38],
  ];
  armPositions.forEach(([ax, az], idx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.045, 0.06), darkCarbon);
    arm.position.set(ax * 0.55, 0.02, az * 0.55);
    arm.rotation.y = Math.atan2(ax, az);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 8), cyanMat);
    motor.position.set(ax, 0.06, az);
    const rotor = new THREE.Group();
    rotor.name = `droneRotor_${idx}`;
    rotor.position.set(ax, 0.12, az);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.015, 0.05), mat('#e2e8f0', 0.3));
    const disc = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.22, 14),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    disc.rotation.x = -Math.PI / 2;
    rotor.add(blade, disc);
    g.add(arm, motor, rotor);
  });

  // Translucent emerald-cyan downward scanning laser cone
  const scanCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 2.8, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  scanCone.name = 'droneScanCone';
  scanCone.position.y = -1.5;
  g.add(scanCone);

  return enableShadow(g, false, false);
}

/** 3D Smart Farming IoT Moisture / Telemetry Sensor Stake with pulsing LED & micro-solar panel! */
export function createIotSensorStakeMesh(colorHex = '#38bdf8'): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.88, 8), mat('#f8fafc', 0.35));
  pole.position.y = 0.44;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.14), mat('#e2e8f0', 0.35));
  box.position.y = 0.66;
  const miniSolar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.18), mat('#1d4ed8', 0.25, 0.2));
  miniSolar.position.set(0, 0.9, 0);
  miniSolar.rotation.x = 0.35;
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 8),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.6,
    })
  );
  led.name = 'iotLed';
  led.position.set(0, 0.99, 0);
  g.add(pole, box, miniSolar, led);
  return enableShadow(g, false, true);
}

/**
 * Visible 3D Farm Irrigation System (Pompa Sumur Bor + Blue PVC Feeder Pipes + 4 Rotating Water Sprinklers with Spray Arcs!)
 * Attached cleanly to farmZoneGroup whenever hasIrrigationPump OR iot.smart_irrigation is active!
 */
export function createIrrigationSystemMesh(): THREE.Group {
  const g = new THREE.Group();
  const pipeBlue = mat('#0284c7', 0.35, 0.18);
  const chrome = mat('#e2e8f0', 0.28, 0.25);
  const pumpBlue = mat('#0ea5e9', 0.32, 0.2);
  const redValve = mat('#dc2626', 0.45);
  const sprayMat = new THREE.MeshBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  // 1. Borehole Water Pump & Pressure Tank Station beside West edge of farm plots (-4.55, -1.6)
  const pumpPad = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.55), mat('#cbd5e1', 0.8));
  pumpPad.position.set(-4.58, 0.09, -1.4);
  const wellPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.52, 10), chrome);
  wellPipe.position.set(-4.68, 0.42, -1.78);
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.56), pumpBlue);
  motor.position.set(-4.56, 0.34, -1.26);
  const pressureTank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.74, 14), mat('#f8fafc', 0.35));
  pressureTank.position.set(-4.56, 0.54, -0.82);
  const tankBand = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.12, 14), pipeBlue);
  tankBand.position.set(-4.56, 0.62, -0.82);
  const tankTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    pumpBlue
  );
  tankTop.position.set(-4.56, 0.91, -0.82);
  const valve = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 10), redValve);
  valve.position.set(-4.26, 0.56, -1.26);
  g.add(pumpPad, wellPipe, motor, pressureTank, tankBand, tankTop, valve);

  // 2. Clean Blue PVC Distribution Header & Lateral Feeder Pipes running along the dividers between crop rows!
  const headerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 5.2, 8), pipeBlue);
  headerPipe.rotation.x = Math.PI / 2;
  headerPipe.position.set(-4.15, 0.14, 0);
  g.add(headerPipe);

  for (const lz of [-1.2, 1.2]) {
    const lateral = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 8.2, 8), pipeBlue);
    lateral.rotation.z = Math.PI / 2;
    lateral.position.set(-0.05, 0.13, lz);
    g.add(lateral);
  }

  // 3. 4 Rotating Tall Water Sprinklers positioned cleanly at plot grid intersections!
  const sprinklerCoords: [number, number][] = [
    [-2.05, -1.2],
    [2.05, -1.2],
    [-2.05, 1.2],
    [2.05, 1.2],
  ];
  sprinklerCoords.forEach(([sx, sz], idx) => {
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.82, 8), chrome);
    riser.position.set(sx, 0.52, sz);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 8), pipeBlue);
    collar.position.set(sx, 0.2, sz);
    g.add(riser, collar);

    // Spinning T-nozzle + dual arcing water spray jets + shimmering droplets
    const head = new THREE.Group();
    head.name = `sprinklerHead_${idx}`;
    head.position.set(sx, 0.94, sz);

    const nozzleBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.055), pumpBlue);
    head.add(nozzleBar);

    for (const dir of [-1, 1]) {
      // Water spray fan jet
      const jet = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.15, 8, 1, true),
        sprayMat
      );
      jet.position.set(dir * 0.68, -0.04, 0);
      jet.rotation.z = dir * 1.42;
      head.add(jet);

      // Sparkling droplets arcing outward
      for (let d = 1; d <= 3; d++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), sprayMat);
        drop.position.set(dir * (0.35 + d * 0.34), 0.06 - d * d * 0.04, (d % 2 === 0 ? 1 : -1) * 0.08);
        head.add(drop);
      }
    }
    g.add(head);
  });

  return enableShadow(g, false, true);
}

export type DeliveryVehicleStyle = 'pickup' | 'box_truck' | 'tanker' | 'cargo_pickup';

let cachedMbgBoxRightTex: THREE.CanvasTexture | null = null;
let cachedMbgBoxLeftTex: THREE.CanvasTexture | null = null;
let cachedMbgDoorRightTex: THREE.CanvasTexture | null = null;
let cachedMbgDoorLeftTex: THREE.CanvasTexture | null = null;
let cachedMbgRearTex: THREE.CanvasTexture | null = null;

let cachedKopdesSideRightTex: THREE.CanvasTexture | null = null;
let cachedKopdesSideLeftTex: THREE.CanvasTexture | null = null;
let cachedKopdesRearTex: THREE.CanvasTexture | null = null;

function createKopdesSideTexture(side: 'right' | 'left'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Crisp white steel cargo bed wall
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  // Upper slatted rack section (dark shadowed gaps between white horizontal steel rails)
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 12, 512, 92);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 36, 512, 16);
  ctx.fillRect(0, 96, 512, 16);
  // Signature Bold Crimson-Red Horizontal Stripe across the upper slat!
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, 62, 512, 22);

  // Vertical steel stanchion ribs (tiang bak) spaced evenly like Colt Diesel Kopdes
  ctx.fillStyle = '#e2e8f0';
  for (let x = 14; x < 512; x += 62) {
    ctx.fillRect(x, 0, 12, 240);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 2, 0, 8, 240);
    ctx.fillStyle = '#e2e8f0';
  }

  // Lower clean white signage panel
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 112, 512, 122);

  // Red stylized "KOP DES" house logo on the rear end + "KOPERASI DESA MERAH PUTIH"
  const drawKopdesLogo = (lx: number, ly: number) => {
    ctx.save();
    ctx.translate(lx, ly);
    // Red house outline roof & pillar
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(4, 34);
    ctx.lineTo(30, 8);
    ctx.lineTo(58, 34);
    ctx.moveTo(12, 28);
    ctx.lineTo(12, 74);
    ctx.lineTo(78, 74);
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.font = '900 24px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('KOP', 24, 32);
    ctx.fillText('DES', 24, 54);
    ctx.font = '800 9px Arial, Helvetica, sans-serif';
    ctx.fillText('MERAH PUTIH', 24, 68);
    ctx.restore();
  };

  if (side === 'right') {
    // Photo orientation: rear is on LEFT, cab is on RIGHT
    drawKopdesLogo(22, 130);
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 38px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('KOPERASI DESA', 124, 158);
    ctx.fillStyle = '#18181b';
    ctx.font = '800 25px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('MERAH PUTIH', 460, 198);
  } else {
    // Mirrored side: cab is on LEFT, rear is on RIGHT
    drawKopdesLogo(404, 130);
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 38px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('KOPERASI DESA', 36, 158);
    ctx.fillStyle = '#18181b';
    ctx.font = '800 25px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MERAH PUTIH', 36, 198);
  }

  // Bottom orange reflective safety strip dashes (exact match to photo!)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 234, 512, 22);
  ctx.fillStyle = '#f97316';
  for (let x = 22; x < 490; x += 62) {
    ctx.fillRect(x, 240, 42, 8);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createKopdesRearTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  // Upper slatted red-white tailgate bars (matching rear truck on right of photo!)
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(10, 16, 236, 16);
  ctx.fillRect(10, 46, 236, 16);
  ctx.fillRect(10, 76, 236, 18);

  // Vertical white frame ribs
  ctx.fillStyle = '#ffffff';
  for (const rx of [10, 86, 160, 236]) {
    ctx.fillRect(rx, 0, 10, 106);
  }
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 248);

  // Center red KOPDES house badge on white tailgate
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(86, 152);
  ctx.lineTo(116, 126);
  ctx.lineTo(148, 152);
  ctx.moveTo(94, 146);
  ctx.lineTo(94, 194);
  ctx.lineTo(166, 194);
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.font = '900 22px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOP', 106, 152);
  ctx.fillText('DES', 106, 174);
  ctx.font = '800 9px Arial, Helvetica, sans-serif';
  ctx.fillText('MERAH PUTIH', 106, 188);

  // Bottom red-white reflective corner brackets & dashes
  ctx.fillStyle = '#dc2626';
  for (let x = 20; x < 230; x += 38) {
    ctx.fillRect(x, 224, 24, 10);
  }
  ctx.fillRect(16, 204, 8, 30);
  ctx.fillRect(232, 204, 8, 30);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getKopdesTextures() {
  if (!cachedKopdesSideRightTex) {
    cachedKopdesSideRightTex = createKopdesSideTexture('right');
    cachedKopdesSideLeftTex = createKopdesSideTexture('left');
    cachedKopdesRearTex = createKopdesRearTexture();
  }
  return {
    sideRight: cachedKopdesSideRightTex!,
    sideLeft: cachedKopdesSideLeftTex!,
    rear: cachedKopdesRearTex!,
  };
}

function createMbgBoxSideTexture(side: 'right' | 'left'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  // Pure white aluminum cargo panel
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle metallic frame border & lower skirt seam ribs (matching Carry MBG box)
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 310);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(10, 266, 492, 4);
  ctx.fillRect(10, 286, 492, 4);

  // Signature Navy-Blue Batik Mega Mendung / Nusantara Cloud Motif on upper-rear corner
  const navy = '#1e3a8a';
  const rearX = side === 'right' ? 14 : 498;
  const dir = side === 'right' ? 1 : -1;

  ctx.save();
  ctx.translate(rearX, 16);
  ctx.scale(dir, 1);
  ctx.strokeStyle = navy;
  ctx.fillStyle = navy;
  ctx.lineCap = 'round';

  // Outer scalloped Nusantara cloud arch
  const lobes: [number, number, number][] = [
    [22, 22, 18],
    [54, 18, 20],
    [88, 28, 21],
    [104, 58, 20],
    [94, 92, 19],
    [70, 118, 18],
    [42, 134, 18],
    [16, 132, 16],
  ];
  ctx.lineWidth = 5;
  lobes.forEach(([lx, ly, lr]) => {
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly, lr * 0.45, 0, Math.PI * 2);
    ctx.fill();
  });
  // Inner spiral curls
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(46, 68, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = navy;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(46, 68, 30, -0.4, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(46, 68, 16, 0.4, Math.PI * 1.85);
  ctx.stroke();
  ctx.fillStyle = navy;
  ctx.beginPath();
  ctx.arc(46, 68, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp Bold Navy-Blue Typography: "SATUAN PELAYANAN PEMENUHAN GIZI" (lower-front side, matching photo!)
  ctx.fillStyle = navy;
  ctx.font = '900 31px Arial, Helvetica, sans-serif';
  ctx.textBaseline = 'middle';
  if (side === 'right') {
    ctx.textAlign = 'right';
    ctx.fillText('SATUAN PELAYANAN', 488, 204);
    ctx.fillText('PEMENUHAN GIZI', 488, 240);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText('SATUAN PELAYANAN', 24, 204);
    ctx.fillText('PEMENUHAN GIZI', 24, 240);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createMbgDoorTexture(side: 'right' | 'left'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 192);

  // Subtle black cab door handle
  ctx.fillStyle = '#18181b';
  ctx.fillRect(side === 'right' ? 16 : 206, 20, 34, 12);

  // Circular Emblem Badan Gizi Nasional (Navy + Green + Gold crest)
  const logoX = 64;
  const logoY = 104;
  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  ctx.arc(logoX, logoY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(logoX, logoY, 29, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.arc(logoX, logoY, 21, 0, Math.PI * 2);
  ctx.fill();
  // Gold central emblem star/garuda silhouette
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(logoX, logoY - 14);
  ctx.lineTo(logoX + 12, logoY + 2);
  ctx.lineTo(logoX + 6, logoY + 12);
  ctx.lineTo(logoX - 6, logoY + 12);
  ctx.lineTo(logoX - 12, logoY + 2);
  ctx.closePath();
  ctx.fill();

  // Bold Navy Text: BADAN GIZI NASIONAL
  ctx.fillStyle = '#1e3a8a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 26px Arial, Helvetica, sans-serif';
  ctx.fillText('BADAN', 108, 78);
  ctx.fillText('GIZI', 108, 105);
  ctx.font = '900 22px Arial, Helvetica, sans-serif';
  ctx.fillText('NASIONAL', 108, 130);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createMbgRearTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  // Twin rear door center seam & silver lock handles
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 10);
  ctx.lineTo(128, 246);
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  ctx.fillRect(114, 156, 8, 36);
  ctx.fillRect(134, 156, 8, 36);

  // Navy Header Badge
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '900 32px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BGN • MBG', 128, 68);
  ctx.font = '700 16px Arial, Helvetica, sans-serif';
  ctx.fillText('SATUAN PELAYANAN', 128, 98);
  ctx.fillText('PEMENUHAN GIZI', 128, 118);

  // Reflective red-white safety bar at bottom
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff';
    ctx.fillRect(24 + i * 26, 220, 26, 12);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getMbgTextures() {
  if (!cachedMbgBoxRightTex) {
    cachedMbgBoxRightTex = createMbgBoxSideTexture('right');
    cachedMbgBoxLeftTex = createMbgBoxSideTexture('left');
    cachedMbgDoorRightTex = createMbgDoorTexture('right');
    cachedMbgDoorLeftTex = createMbgDoorTexture('left');
    cachedMbgRearTex = createMbgRearTexture();
  }
  return {
    boxRight: cachedMbgBoxRightTex!,
    boxLeft: cachedMbgBoxLeftTex!,
    doorRight: cachedMbgDoorRightTex!,
    doorLeft: cachedMbgDoorLeftTex!,
    rear: cachedMbgRearTex!,
  };
}

/**
 * Animated Nusantara Logistics Delivery Vehicles:
 * - 'box_truck': Iconic Mobil Distribusi MBG (Badan Gizi Nasional — Satuan Pelayanan Pemenuhan Gizi)
 * - 'pickup': Pick-Up Bak Terbuka Hasil Kebun & Pabrik
 * - 'tanker': Truk Tangki Susu & CPO
 * Faces +Z by default, includes 4 spinning wheels (`wheel_0..3`), brake lights, hazard blinkers & toggleable `vehicleCargo`!
 */
export function createDeliveryVehicleMesh(style: DeliveryVehicleStyle): THREE.Group {
  const g = new THREE.Group();
  const tireMat = mat('#18181b', 0.86);
  const rimMat = mat('#cbd5e1', 0.32, 0.22);
  const chassisMat = mat('#27272a', 0.78);
  const glassMat = mat('#334155', 0.16, 0.18);
  const hlMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 1.0,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#fca5a5',
    emissive: '#ef4444',
    emissiveIntensity: 0.85,
  });
  const blinkerMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 1.25,
  });

  const isPickup = style === 'pickup';
  const isTanker = style === 'tanker';
  const isMbg = style === 'box_truck';
  const isCargoPickup = style === 'cargo_pickup';

  const wheelCoords: [number, number][] = isPickup
    ? [
        [-0.49, -0.76],
        [0.49, -0.76],
        [-0.49, 0.72],
        [0.49, 0.72],
      ]
    : isCargoPickup
      ? [
          [-0.44, -0.58],
          [0.44, -0.58],
          [-0.44, 0.56],
          [0.44, 0.56],
        ]
      : isMbg
        ? [
            [-0.47, -0.68],
            [0.47, -0.68],
            [-0.47, 0.68],
            [0.47, 0.68],
          ]
        : [
            [-0.5, -0.78],
            [0.5, -0.78],
            [-0.5, 0.68],
            [0.5, 0.68],
          ];

  const wheelRadius = isPickup ? 0.22 : 0.19;
  const activeRimMat = isPickup ? mat('#27272a', 0.52, 0.18) : rimMat;
  const activeHubMat = isPickup ? mat('#e2e8f0', 0.32, 0.22) : chassisMat;

  wheelCoords.forEach(([wx, wz], idx) => {
    const wg = new THREE.Group();
    wg.name = `wheel_${idx}`;
    wg.position.set(wx, wheelRadius, wz);
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius, wheelRadius, isPickup ? 0.16 : 0.14, 14),
      tireMat
    );
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius * 0.58, wheelRadius * 0.58, isPickup ? 0.172 : 0.152, 10),
      activeRimMat
    );
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius * 0.24, wheelRadius * 0.24, isPickup ? 0.185 : 0.165, 8),
      activeHubMat
    );
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, rim, hub);
    g.add(wg);
  });

  const cargoGroup = new THREE.Group();
  cargoGroup.name = 'vehicleCargo';
  cargoGroup.visible = false;

  if (isMbg) {
    // === ICONIC MOBIL DISTRIBUSI MBG (BADAN GIZI NASIONAL — SATUAN PELAYANAN PEMENUHAN GIZI) ===
    const tex = getMbgTextures();
    const whitePaint = mat('#ffffff', 0.32, 0.08);
    const silverTrim = mat('#cbd5e1', 0.35, 0.22);
    const darkBumper = mat('#27272a', 0.78);
    const mirrorMat = mat('#18181b', 0.55);

    // Undercarriage chassis frame + mudflaps
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 2.26), chassisMat);
    chassis.position.set(0, 0.25, -0.02);
    g.add(chassis);

    // Compact Suzuki Carry / Gran Max White Cab-Over Front
    const cabLower = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.42, 0.78), whitePaint);
    cabLower.position.set(0, 0.52, 0.72);
    const cabUpper = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.62), whitePaint);
    cabUpper.position.set(0, 0.9, 0.65);

    // Slanted Windshield + Dark Side Cab Windows
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.4, 0.06), glassMat);
    windshield.position.set(0, 0.89, 1.0);
    windshield.rotation.x = -0.34;
    const sideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.44), glassMat);
    sideWinL.position.set(-0.46, 0.9, 0.68);
    const sideWinR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.44), glassMat);
    sideWinR.position.set(0.46, 0.9, 0.68);

    // Side Mirrors on Stalks
    for (const sx of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), mirrorMat);
      stalk.position.set(sx * 0.52, 0.82, 0.88);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.08), mirrorMat);
      mirror.position.set(sx * 0.57, 0.84, 0.88);
      g.add(stalk, mirror);
    }

    // Matte Charcoal Lower Front Bumper + Dark Grille (signature Carry look from photo!)
    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.22, 0.14), darkBumper);
    fBumper.position.set(0, 0.34, 1.09);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.06), mirrorMat);
    grille.position.set(0, 0.53, 1.11);
    const noseCap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.18, 0.22), whitePaint);
    noseCap.position.set(0, 0.67, 0.99);
    g.add(cabLower, cabUpper, windshield, sideWinL, sideWinR, fBumper, grille, noseCap);

    // Cab Door Decals: Circular BGN Logo + "BADAN GIZI NASIONAL" on BOTH sides!
    const doorPlaneR = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.38),
      new THREE.MeshStandardMaterial({ map: tex.doorRight, roughness: 0.38 })
    );
    doorPlaneR.position.set(0.476, 0.54, 0.68);
    doorPlaneR.rotation.y = Math.PI / 2;
    const doorPlaneL = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.38),
      new THREE.MeshStandardMaterial({ map: tex.doorLeft, roughness: 0.38 })
    );
    doorPlaneL.position.set(-0.476, 0.54, 0.68);
    doorPlaneL.rotation.y = -Math.PI / 2;
    g.add(doorPlaneR, doorPlaneL);

    // Tall Crisp White Aluminum Cargo Box (matches exact height & proportion of photo!)
    const boxW = 1.04;
    const boxH = 1.06;
    const boxL = 1.48;
    const boxZ = -0.44;
    const boxY = 0.32 + boxH / 2;

    const boxBody = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, boxL), mat('#f8fafc', 0.36));
    boxBody.position.set(0, boxY, boxZ);

    // Textured Side Panels: Navy Batik Mega Mendung + "SATUAN PELAYANAN PEMENUHAN GIZI"
    const sidePanelR = new THREE.Mesh(
      new THREE.PlaneGeometry(boxL - 0.02, boxH - 0.02),
      new THREE.MeshStandardMaterial({ map: tex.boxRight, roughness: 0.38 })
    );
    sidePanelR.position.set(boxW / 2 + 0.008, boxY, boxZ);
    sidePanelR.rotation.y = Math.PI / 2;

    const sidePanelL = new THREE.Mesh(
      new THREE.PlaneGeometry(boxL - 0.02, boxH - 0.02),
      new THREE.MeshStandardMaterial({ map: tex.boxLeft, roughness: 0.38 })
    );
    sidePanelL.position.set(-boxW / 2 - 0.008, boxY, boxZ);
    sidePanelL.rotation.y = -Math.PI / 2;

    const rearPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(boxW - 0.02, boxH - 0.02),
      new THREE.MeshStandardMaterial({ map: tex.rear, roughness: 0.4 })
    );
    rearPanel.position.set(0, boxY, boxZ - boxL / 2 - 0.008);
    rearPanel.rotation.y = Math.PI;

    // Metallic Aluminum Corner Rails + Orange Under-Box Side Reflectors
    const topRailL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, boxL + 0.02), silverTrim);
    topRailL.position.set(-boxW / 2, boxY + boxH / 2, boxZ);
    const topRailR = topRailL.clone();
    topRailR.position.x = boxW / 2;
    const rearStep = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.07, 0.14), darkBumper);
    rearStep.position.set(0, 0.28, boxZ - boxL / 2 - 0.04);
    g.add(boxBody, sidePanelR, sidePanelL, rearPanel, topRailL, topRailR, rearStep);

    for (const sx of [-1, 1]) {
      for (const sz of [-0.08, -0.96]) {
        const refMarker = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.05, 0.09),
          mat('#f97316', 0.35)
        );
        refMarker.position.set(sx * (boxW / 2 - 0.02), 0.3, sz);
        g.add(refMarker);
      }
    }

    // Rectangular Headlights + Amber Corner Blinkers + Brake Taillights
    for (const hx of [-0.34, 0.34]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.06), hlMat);
      hl.position.set(hx, 0.53, 1.1);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.06), tailMat.clone());
      tl.name = hx < 0 ? 'tailL' : 'tailR';
      tl.position.set(hx, 0.35, boxZ - boxL / 2 - 0.03);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.07), blinkerMat);
      bl.name = hx < 0 ? 'blinkerL' : 'blinkerR';
      bl.position.set(hx * 1.24, 0.53, 1.09);
      bl.visible = false;
      g.add(hl, tl, bl);
    }

    // Loaded indicator: stainless MBG insulated meal/harvest crate + green roof dispatch status light
    const mbgCrate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.18), mat('#0284c7', 0.4));
    mbgCrate.position.set(0, 0.42, boxZ - boxL / 2 - 0.09);
    const readyBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 1.5 })
    );
    readyBeacon.position.set(0, boxY + boxH / 2 + 0.07, boxZ + boxL / 2 - 0.15);
    cargoGroup.add(mbgCrate, readyBeacon);

    g.add(cargoGroup);
    return enableShadow(g);
  }

  if (isPickup) {
    // === ICONIC TRUK KOPERASI DESA MERAH PUTIH (KOPDES — Colt Diesel Bak Besi Putih-Merah!) ===
    const kTex = getKopdesTextures();
    const whitePaint = mat('#ffffff', 0.34, 0.08);
    const steelWhite = mat('#f8fafc', 0.38, 0.1);
    const darkTrim = mat('#18181b', 0.68);
    const redAccent = mat('#ef4444', 0.42);

    // Heavy-duty truck chassis frame
    const kChassis = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 2.52), chassisMat);
    kChassis.position.set(0, 0.28, -0.02);
    g.add(kChassis);

    // White Colt Diesel / Canter Forward-Control Cab
    const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.86, 0.74), whitePaint);
    cabBody.position.set(0, 0.77, 0.86);
    const cabVisor = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.18), whitePaint);
    cabVisor.position.set(0, 1.22, 1.18);
    const kWindshield = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.38, 0.06), glassMat);
    kWindshield.position.set(0, 0.94, 1.22);
    kWindshield.rotation.x = -0.16;
    const kSideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.52), glassMat);
    kSideWinL.position.set(-0.49, 0.93, 0.88);
    const kSideWinR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.52), glassMat);
    kSideWinR.position.set(0.49, 0.93, 0.88);
    // Black wheel arches & white front bumper + dark front grille
    const kBumper = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.16, 0.12), whitePaint);
    kBumper.position.set(0, 0.38, 1.25);
    const kGrille = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.05), darkTrim);
    kGrille.position.set(0, 0.58, 1.24);
    g.add(cabBody, cabVisor, kWindshield, kSideWinL, kSideWinR, kBumper, kGrille);

    // Curved Truck Side Mirrors on Stalks
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), darkTrim);
      arm.position.set(sx * 0.54, 1.04, 1.12);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.08), darkTrim);
      mir.position.set(sx * 0.6, 0.96, 1.12);
      g.add(arm, mir);
    }

    // Open-Top White Steel Cargo Bed with Tall Slatted Sides + Raised Front Headboard & Ladder!
    const bedW = 1.06;
    const bedH = 0.84;
    const bedL = 1.66;
    const bedZ = -0.44;
    const bedY = 0.42 + bedH / 2;

    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.06, 0.08, bedL - 0.06), mat('#475569', 0.8));
    bedFloor.position.set(0, 0.44, bedZ);

    // Front headboard (taller than side walls right behind cab, matching photo!)
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(bedW, bedH + 0.16, 0.09), steelWhite);
    headboard.position.set(0, bedY + 0.08, bedZ + bedL / 2 - 0.04);
    const hbRedBar = new THREE.Mesh(new THREE.BoxGeometry(bedW + 0.02, 0.08, 0.1), redAccent);
    hbRedBar.position.set(0, bedY + 0.18, bedZ + bedL / 2 - 0.04);

    // Side & Rear Structural Walls + Crisp Textured KOPDES Signage Panels!
    const wallThick = 0.07;
    const wallR = new THREE.Mesh(new THREE.BoxGeometry(wallThick, bedH, bedL), steelWhite);
    wallR.position.set(bedW / 2 - wallThick / 2, bedY, bedZ);
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(wallThick, bedH, bedL), steelWhite);
    wallL.position.set(-bedW / 2 + wallThick / 2, bedY, bedZ);
    const wallBack = new THREE.Mesh(new THREE.BoxGeometry(bedW, bedH, wallThick), steelWhite);
    wallBack.position.set(0, bedY, bedZ - bedL / 2 + wallThick / 2);

    const panelR = new THREE.Mesh(
      new THREE.PlaneGeometry(bedL - 0.02, bedH - 0.02),
      new THREE.MeshStandardMaterial({ map: kTex.sideRight, roughness: 0.4 })
    );
    panelR.position.set(bedW / 2 + 0.008, bedY, bedZ);
    panelR.rotation.y = Math.PI / 2;

    const panelL = new THREE.Mesh(
      new THREE.PlaneGeometry(bedL - 0.02, bedH - 0.02),
      new THREE.MeshStandardMaterial({ map: kTex.sideLeft, roughness: 0.4 })
    );
    panelL.position.set(-bedW / 2 - 0.008, bedY, bedZ);
    panelL.rotation.y = -Math.PI / 2;

    const panelRear = new THREE.Mesh(
      new THREE.PlaneGeometry(bedW - 0.02, bedH - 0.02),
      new THREE.MeshStandardMaterial({ map: kTex.rear, roughness: 0.42 })
    );
    panelRear.position.set(0, bedY, bedZ - bedL / 2 - 0.008);
    panelRear.rotation.y = Math.PI;

    // White Side-Underrun Safety Guardrails (pengaman kolong samping khas truk Kopdes!)
    for (const sx of [-1, 1]) {
      for (const gy of [0.22, 0.34]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.96), whitePaint);
        rail.position.set(sx * (bedW / 2 - 0.04), gy, -0.02);
        g.add(rail);
      }
      // Side access ladder rungs behind cab
      for (let ry = 0; ry < 4; ry++) {
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.14), whitePaint);
        rung.position.set(sx * (bedW / 2 + 0.02), 0.56 + ry * 0.18, bedZ + bedL / 2 + 0.02);
        g.add(rung);
      }
    }

    g.add(bedFloor, headboard, hbRedBar, wallR, wallL, wallBack, panelR, panelL, panelRear);

    // Headlights, Taillights & Loading Hazard Blinkers
    for (const hx of [-0.36, 0.36]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.06), hlMat);
      hl.position.set(hx, 0.56, 1.24);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.06), tailMat.clone());
      tl.name = hx < 0 ? 'tailL' : 'tailR';
      tl.position.set(hx, 0.34, bedZ - bedL / 2 - 0.03);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.07), blinkerMat);
      bl.name = hx < 0 ? 'blinkerL' : 'blinkerR';
      bl.position.set(hx * 1.25, 0.56, 1.23);
      bl.visible = false;
      g.add(hl, tl, bl);
    }

    // Visible Loadable Kopdes Harvest Sacks & Produce Crates inside open bed!
    const sackPositions: [number, number, number, string][] = [
      [-0.22, 0.72, -0.1, '#f8fafc'],
      [0.22, 0.74, -0.1, '#facc15'],
      [-0.22, 0.72, -0.58, '#16a34a'],
      [0.22, 0.72, -0.58, '#d97706'],
      [0, 0.96, -0.34, '#ef4444'],
      [-0.2, 0.7, -1.0, '#f59e0b'],
      [0.2, 0.7, -1.0, '#f8fafc'],
    ];
    sackPositions.forEach(([sx, sy, sz, col]) => {
      const item = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.42), mat(col, 0.78));
      item.position.set(sx, sy, sz);
      cargoGroup.add(item);
    });

    g.add(cargoGroup);
    return enableShadow(g);
  }

  // === GENERAL FACTORY PICKUP & TANKER STYLES ===
  const bumperMat = mat('#e2e8f0', 0.35, 0.2);
  const bodyLen = isCargoPickup ? 1.92 : 2.38;
  const cabZ = isCargoPickup ? 0.56 : 0.78;
  const frontZ = isCargoPickup ? 0.94 : 1.18;
  const rearZ = isCargoPickup ? -0.94 : -1.16;

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.13, bodyLen), chassisMat);
  chassis.position.set(0, 0.25, 0);
  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.12, 0.1), bumperMat);
  fBumper.position.set(0, 0.26, frontZ + 0.02);
  g.add(chassis, fBumper);

  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(isCargoPickup ? 0.9 : 0.98, isCargoPickup ? 0.68 : 0.76, isCargoPickup ? 0.66 : 0.68),
    mat(isCargoPickup ? '#0ea5e9' : '#f8fafc', 0.4, 0.12)
  );
  cab.position.set(0, isCargoPickup ? 0.64 : 0.68, cabZ);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.28, 0.06), glassMat);
  windshield.position.set(0, isCargoPickup ? 0.74 : 0.8, frontZ - 0.04);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.05), mat('#1e293b', 0.6));
  grille.position.set(0, 0.48, frontZ - 0.02);
  g.add(cab, windshield, grille);

  for (const hx of [-0.34, 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), hlMat);
    hl.position.set(hx, 0.46, frontZ - 0.01);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), tailMat.clone());
    tl.name = hx < 0 ? 'tailL' : 'tailR';
    tl.position.set(hx, 0.44, rearZ - 0.02);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.07), blinkerMat);
    bl.name = hx < 0 ? 'blinkerL' : 'blinkerR';
    bl.position.set(hx * 1.15, 0.46, frontZ - 0.01);
    bl.visible = false;
    g.add(hl, tl, bl);
  }

  if (isCargoPickup) {
    // Open sky-blue Nusantara pickup bed for general Processing/Warehouse market deliveries!
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 1.12), mat('#475569', 0.7));
    bedFloor.position.set(0, 0.34, -0.36);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 1.12), mat('#0284c7', 0.45));
    sideL.position.set(-0.44, 0.5, -0.36);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 1.12), mat('#0284c7', 0.45));
    sideR.position.set(0.44, 0.5, -0.36);
    const tailGate = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.32, 0.07), mat('#0284c7', 0.45));
    tailGate.position.set(0, 0.5, -0.9);
    g.add(bedFloor, sideL, sideR, tailGate);

    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.42), mat('#d97706', 0.75));
    c1.position.set(-0.2, 0.54, -0.22);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.42), mat('#16a34a', 0.75));
    c2.position.set(0.2, 0.55, -0.22);
    const sack1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.38), mat('#f8fafc', 0.85));
    sack1.position.set(-0.18, 0.52, -0.66);
    const sack2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.38), mat('#facc15', 0.7));
    sack2.position.set(0.18, 0.54, -0.66);
    cargoGroup.add(c1, c2, sack1, sack2);
  } else if (isTanker) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.48, 16), mat('#f8fafc', 0.32, 0.22));
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.76, -0.4);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 16), mat('#0ea5e9', 0.35));
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.76, -0.4);
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.1, 10), mat('#fbbf24', 0.35, 0.2));
    hatch.position.set(0, 1.24, -0.4);
    g.add(tank, band, hatch);

    const fullBadge = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 1.5 })
    );
    fullBadge.position.set(0, 1.35, -0.4);
    cargoGroup.add(fullBadge);
  }

  g.add(cargoGroup);
  return enableShadow(g);
}
