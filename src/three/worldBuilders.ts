import * as THREE from "three";
import type { JourneySceneId } from "../types/journey";

export interface RoadCameraTarget {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
}

// Winding journey path in world XZ space
export const ROAD_CONTROL_POINTS = [
  new THREE.Vector3(-24, 0, 18),   // Check-in & Boarding origin
  new THREE.Vector3(-14, 0, 11),   // Departure / 1 DT explanation
  new THREE.Vector3(-5, 0, 4),     // Stop 1: Supplies
  new THREE.Vector3(4, 0, -4),     // Stop 2: Books
  new THREE.Vector3(14, 0, -12),   // Stop 3: School Bus
  new THREE.Vector3(24, 0, -22),   // Destination: School
];

export function createRoadCurve(): THREE.CatmullRomCurve3 {
  const elevated = ROAD_CONTROL_POINTS.map((p) => {
    const h = groundHeightAt(p.x, p.z);
    return new THREE.Vector3(p.x, h + 0.06, p.z);
  });
  return new THREE.CatmullRomCurve3(elevated, false, "catmullrom", 0.45);
}

/**
 * Deterministic terrain elevation function: flat along the road corridor,
 * gently rolling Mediterranean hills outside it.
 */
export function groundHeightAt(x: number, z: number): number {
  // Approximate distance from diagonal corridor x + z ≈ -2 .. 2
  const diagDist = Math.abs(x + z * 1.05 - 0.5) * 0.7;
  const corridorFlatten = THREE.MathUtils.smoothstep(diagDist, 4.5, 13.0);

  // Subtle upward slope toward the school summit (+x, -z)
  const summitRise = THREE.MathUtils.smoothstep(x - z, 12, 46) * 2.2;

  const hills =
    (Math.sin(x * 0.14) * Math.cos(z * 0.14) * 2.4 +
      Math.sin(x * 0.07 + 1.2) * 1.4 +
      Math.cos(z * 0.09 - 0.5) * 1.1) *
    corridorFlatten;

  return Math.max(-0.4, hills + summitRise);
}

export function getCameraTargetForScene(sceneId: JourneySceneId): RoadCameraTarget {
  switch (sceneId) {
    case "checkin":
      return {
        position: new THREE.Vector3(-31, 7.5, 27),
        lookAt: new THREE.Vector3(-12, 1.5, 9),
      };
    case "boarding":
      return {
        position: new THREE.Vector3(-26, 6.2, 23),
        lookAt: new THREE.Vector3(-10, 1.8, 8),
      };
    case "departure":
      return {
        position: new THREE.Vector3(-19.5, 5.2, 17.5),
        lookAt: new THREE.Vector3(-9, 1.6, 7),
      };
    case "stop-supplies":
      return {
        position: new THREE.Vector3(-9.5, 4.6, 11.5),
        lookAt: new THREE.Vector3(-4.5, 2.0, 2.2),
      };
    case "stop-books":
      return {
        position: new THREE.Vector3(-0.5, 4.8, 3.8),
        lookAt: new THREE.Vector3(4.5, 2.0, -4.5),
      };
    case "stop-bus":
      return {
        position: new THREE.Vector3(8.5, 4.8, -4.2),
        lookAt: new THREE.Vector3(14.5, 1.8, -12.5),
      };
    case "mosaic":
      return {
        position: new THREE.Vector3(-4, 22, 20),
        lookAt: new THREE.Vector3(4, 1.5, -5),
      };
    case "destination":
      return {
        position: new THREE.Vector3(14.5, 6.4, -10.5),
        lookAt: new THREE.Vector3(24.5, 4.2, -22.5),
      };
  }
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  // Warm slate asphalt
  ctx.fillStyle = "#2A3447";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle aggregate grain
  for (let i = 0; i < 2400; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(14,8,104,0.08)";
    ctx.fillRect(px, py, 2, 2);
  }

  // Cyan & cloud edge lines
  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(26, 0, 10, 512);
  ctx.fillRect(476, 0, 10, 512);

  // Dashed center line
  ctx.fillStyle = "#00AEEF";
  for (let y = 20; y < 512; y += 96) {
    ctx.fillRect(250, y, 12, 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 22);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRuledPaperTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#FAF7F0";
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = "rgba(0, 174, 239, 0.25)";
  ctx.lineWidth = 2;
  for (let y = 48; y < 512; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(200, 42, 69, 0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(76, 0);
  ctx.lineTo(76, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTerrainMesh(disposables: {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(140, 140, 96, 96);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cLow = new THREE.Color("#EBF4FA");
  const cMid = new THREE.Color("#D6EAE2");
  const cHigh = new THREE.Color("#C4DFCE");
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    const t = THREE.MathUtils.clamp((y + 0.4) / 4.2, 0, 1);
    if (t < 0.45) {
      tmp.copy(cLow).lerp(cMid, t / 0.45);
    } else {
      tmp.copy(cMid).lerp(cHigh, (t - 0.45) / 0.55);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
  });

  disposables.geometries.push(geo);
  disposables.materials.push(mat);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function createRoadRibbon(
  curve: THREE.CatmullRomCurve3,
  roadTex: THREE.CanvasTexture,
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  }
): THREE.Group {
  const group = new THREE.Group();
  const segments = 140;
  const halfWidth = 1.65;
  const points = curve.getSpacedPoints(segments);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getTangentAt(t, tangent);
    side.crossVectors(up, tangent).normalize();

    const p = points[i];
    const left = p.clone().addScaledVector(side, -halfWidth);
    const right = p.clone().addScaledVector(side, halfWidth);

    positions.push(left.x, left.y + 0.02, left.z);
    positions.push(right.x, right.y + 0.02, right.z);

    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, t, 1, t);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  roadGeo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  roadGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.78,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Glowing cyan progress tube along the road edge
  const guideGeo = new THREE.TubeGeometry(curve, 120, 0.09, 8, false);
  const guideMat = new THREE.MeshStandardMaterial({
    color: "#00AEEF",
    emissive: "#00AEEF",
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.2,
  });
  const guideMesh = new THREE.Mesh(guideGeo, guideMat);
  guideMesh.position.y = 0.06;
  group.add(guideMesh);

  disposables.geometries.push(roadGeo, guideGeo);
  disposables.materials.push(roadMat, guideMat);

  return group;
}

export function createCheckInArch(disposables: {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}): THREE.Group {
  const group = new THREE.Group();
  const basePos = ROAD_CONTROL_POINTS[0];
  const y0 = groundHeightAt(basePos.x, basePos.z);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: "#F8FAFC",
    roughness: 0.65,
    metalness: 0.05,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: "#00AEEF",
    roughness: 0.35,
    metalness: 0.2,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: "#0E0868",
    roughness: 0.45,
    metalness: 0.25,
  });

  const pillarGeo = new THREE.CylinderGeometry(0.24, 0.3, 4.0, 16);
  const leftPillar = new THREE.Mesh(pillarGeo, stoneMat);
  leftPillar.position.set(-2.2, 2.0, 0);
  leftPillar.castShadow = true;

  const rightPillar = new THREE.Mesh(pillarGeo, stoneMat);
  rightPillar.position.set(2.2, 2.0, 0);
  rightPillar.castShadow = true;

  const archShape = new THREE.TorusGeometry(2.2, 0.22, 12, 32, Math.PI);
  const archMesh = new THREE.Mesh(archShape, cyanMat);
  archMesh.position.set(0, 4.0, 0);
  archMesh.castShadow = true;

  const crestGeo = new THREE.BoxGeometry(2.4, 0.55, 0.35);
  const crestMesh = new THREE.Mesh(crestGeo, navyMat);
  crestMesh.position.set(0, 6.15, 0);
  crestMesh.castShadow = true;

  group.add(leftPillar, rightPillar, archMesh, crestMesh);
  group.position.set(basePos.x + 1.5, y0, basePos.z - 1.5);
  group.rotation.y = Math.PI / 4;

  disposables.geometries.push(pillarGeo, archShape, crestGeo);
  disposables.materials.push(stoneMat, cyanMat, navyMat);

  return group;
}

export function createSuppliesLandmark(
  paperTex: THREE.CanvasTexture,
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  }
): { group: THREE.Group; hitBox: THREE.Mesh } {
  const group = new THREE.Group();
  const anchorX = -4.5;
  const anchorZ = 1.5;
  const y0 = groundHeightAt(anchorX, anchorZ);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: "#EEF4F8",
    roughness: 0.72,
    metalness: 0.05,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: "#00AEEF",
    roughness: 0.35,
    metalness: 0.15,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: "#E7C49A",
    roughness: 0.7,
    metalness: 0.0,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: "#CBD5E1",
    roughness: 0.22,
    metalness: 0.85,
  });
  const roseMat = new THREE.MeshStandardMaterial({
    color: "#C82A45",
    roughness: 0.65,
    metalness: 0.05,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: "#0E0868",
    roughness: 0.45,
    metalness: 0.15,
  });
  const paperMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.85,
  });

  // Base plinth (bottom-center pivot at y=0)
  const plinthGeo = new THREE.CylinderGeometry(2.1, 2.35, 0.5, 24);
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0.25;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // Notebook stack
  const coverGeo = new THREE.BoxGeometry(2.1, 0.18, 2.7);
  const cover = new THREE.Mesh(coverGeo, navyMat);
  cover.position.set(-0.35, 0.59, 0.15);
  cover.rotation.y = 0.22;
  cover.castShadow = true;

  const pageGeo = new THREE.BoxGeometry(1.95, 0.22, 2.52);
  const pages = new THREE.Mesh(pageGeo, paperMat);
  pages.position.set(-0.35, 0.75, 0.15);
  pages.rotation.y = 0.22;
  pages.castShadow = true;

  // Giant sculptural pencil tilted dynamically
  const pencilGroup = new THREE.Group();
  const shaftGeo = new THREE.CylinderGeometry(0.24, 0.24, 2.6, 6);
  const shaft = new THREE.Mesh(shaftGeo, cyanMat);
  shaft.position.y = 1.6;
  shaft.castShadow = true;

  const coneGeo = new THREE.ConeGeometry(0.24, 0.65, 6);
  const cone = new THREE.Mesh(coneGeo, woodMat);
  cone.position.y = 3.22;
  cone.castShadow = true;

  const tipGeo = new THREE.ConeGeometry(0.08, 0.25, 6);
  const tip = new THREE.Mesh(tipGeo, navyMat);
  tip.position.y = 3.45;

  const ferruleGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.25, 16);
  const ferrule = new THREE.Mesh(ferruleGeo, metalMat);
  ferrule.position.y = 0.22;

  const eraserGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.28, 16);
  const eraser = new THREE.Mesh(eraserGeo, roseMat);
  eraser.position.y = 0.0;

  pencilGroup.add(shaft, cone, tip, ferrule, eraser);
  pencilGroup.position.set(0.85, 0.65, -0.35);
  pencilGroup.rotation.set(0.18, 0.2, -0.26);
  group.add(cover, pages, pencilGroup);

  // Ruler leaning alongside
  const rulerGeo = new THREE.BoxGeometry(0.36, 2.3, 0.08);
  const ruler = new THREE.Mesh(rulerGeo, woodMat);
  ruler.position.set(-1.1, 1.45, -0.55);
  ruler.rotation.set(-0.2, 0.3, 0.28);
  ruler.castShadow = true;
  group.add(ruler);

  // Hit proxy for raycasting
  const hitGeo = new THREE.BoxGeometry(4.6, 4.4, 4.6);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(hitGeo, hitMat);
  hitBox.position.y = 2.2;
  hitBox.userData.stopId = "stop-supplies";
  group.add(hitBox);

  group.position.set(anchorX, y0, anchorZ);

  disposables.geometries.push(
    plinthGeo,
    coverGeo,
    pageGeo,
    shaftGeo,
    coneGeo,
    tipGeo,
    ferruleGeo,
    eraserGeo,
    rulerGeo,
    hitGeo
  );
  disposables.materials.push(
    plinthMat,
    cyanMat,
    woodMat,
    metalMat,
    roseMat,
    navyMat,
    paperMat,
    hitMat
  );

  return { group, hitBox };
}

export function createBooksLandmark(
  paperTex: THREE.CanvasTexture,
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  }
): { group: THREE.Group; hitBox: THREE.Mesh } {
  const group = new THREE.Group();
  const anchorX = 4.6;
  const anchorZ = -6.2;
  const y0 = groundHeightAt(anchorX, anchorZ);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: "#EEF4F8",
    roughness: 0.72,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: "#0E0868",
    roughness: 0.45,
    metalness: 0.2,
  });
  const blueMat = new THREE.MeshStandardMaterial({
    color: "#0077CC",
    roughness: 0.45,
    metalness: 0.15,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: "#00AEEF",
    roughness: 0.4,
    metalness: 0.15,
  });
  const roseMat = new THREE.MeshStandardMaterial({
    color: "#C82A45",
    roughness: 0.55,
  });
  const pageMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.85,
  });

  const plinthGeo = new THREE.CylinderGeometry(2.2, 2.45, 0.5, 24);
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0.25;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // Stacked closed books
  const book1Geo = new THREE.BoxGeometry(2.5, 0.42, 1.85);
  const book1 = new THREE.Mesh(book1Geo, blueMat);
  book1.position.set(0, 0.71, 0);
  book1.rotation.y = -0.18;
  book1.castShadow = true;

  const book2Geo = new THREE.BoxGeometry(2.15, 0.36, 1.6);
  const book2 = new THREE.Mesh(book2Geo, cyanMat);
  book2.position.set(0.08, 1.1, -0.05);
  book2.rotation.y = 0.14;
  book2.castShadow = true;
  group.add(book1, book2);

  // Open sculptural book perched on top
  const openGroup = new THREE.Group();
  const coverHalfGeo = new THREE.BoxGeometry(1.5, 0.1, 2.0);
  const leftCover = new THREE.Mesh(coverHalfGeo, navyMat);
  leftCover.position.set(-0.76, 0.18, 0);
  leftCover.rotation.z = 0.24;
  leftCover.castShadow = true;

  const rightCover = new THREE.Mesh(coverHalfGeo, navyMat);
  rightCover.position.set(0.76, 0.18, 0);
  rightCover.rotation.z = -0.24;
  rightCover.castShadow = true;

  const pageHalfGeo = new THREE.BoxGeometry(1.36, 0.18, 1.86);
  const leftPage = new THREE.Mesh(pageHalfGeo, pageMat);
  leftPage.position.set(-0.72, 0.3, 0);
  leftPage.rotation.z = 0.24;
  leftPage.castShadow = true;

  const rightPage = new THREE.Mesh(pageHalfGeo, pageMat);
  rightPage.position.set(0.72, 0.3, 0);
  rightPage.rotation.z = -0.24;
  rightPage.castShadow = true;

  const ribbonGeo = new THREE.BoxGeometry(0.16, 0.04, 1.3);
  const ribbon = new THREE.Mesh(ribbonGeo, roseMat);
  ribbon.position.set(0.1, 0.44, 0.45);
  ribbon.rotation.z = -0.24;

  openGroup.add(leftCover, rightCover, leftPage, rightPage, ribbon);
  openGroup.position.set(0, 1.42, 0);
  openGroup.rotation.y = -0.45;
  group.add(openGroup);

  const hitGeo = new THREE.BoxGeometry(4.8, 3.8, 4.8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(hitGeo, hitMat);
  hitBox.position.y = 1.9;
  hitBox.userData.stopId = "stop-books";
  group.add(hitBox);

  group.position.set(anchorX, y0, anchorZ);

  disposables.geometries.push(
    plinthGeo,
    book1Geo,
    book2Geo,
    coverHalfGeo,
    pageHalfGeo,
    ribbonGeo,
    hitGeo
  );
  disposables.materials.push(
    plinthMat,
    navyMat,
    blueMat,
    cyanMat,
    roseMat,
    pageMat,
    hitMat
  );

  return { group, hitBox };
}

export function createSchoolBusLandmark(disposables: {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}): { group: THREE.Group; hitBox: THREE.Mesh } {
  const group = new THREE.Group();
  const anchorX = 14.2;
  const anchorZ = -12.4;
  const y0 = groundHeightAt(anchorX, anchorZ);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#F5B82E",
    roughness: 0.3,
    metalness: 0.25,
  });
  const cyanStripeMat = new THREE.MeshStandardMaterial({
    color: "#00AEEF",
    roughness: 0.35,
    metalness: 0.2,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: "#0E0868",
    roughness: 0.45,
    metalness: 0.3,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#A5D8F3",
    roughness: 0.1,
    metalness: 0.65,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: "#1E293B",
    roughness: 0.85,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: "#E2E8F0",
    roughness: 0.2,
    metalness: 0.88,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FDE68A",
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  // Main chassis & upper cabin
  const lowerGeo = new THREE.BoxGeometry(3.8, 0.95, 1.65);
  const lower = new THREE.Mesh(lowerGeo, bodyMat);
  lower.position.set(0, 0.82, 0);
  lower.castShadow = true;

  const cabinGeo = new THREE.BoxGeometry(3.1, 0.85, 1.56);
  const cabin = new THREE.Mesh(cabinGeo, bodyMat);
  cabin.position.set(-0.25, 1.65, 0);
  cabin.castShadow = true;

  // Roof cap & SOS Cyan stripe
  const roofGeo = new THREE.BoxGeometry(3.18, 0.14, 1.6);
  const roof = new THREE.Mesh(roofGeo, navyMat);
  roof.position.set(-0.25, 2.12, 0);

  const stripeGeo = new THREE.BoxGeometry(3.84, 0.18, 1.68);
  const stripe = new THREE.Mesh(stripeGeo, cyanStripeMat);
  stripe.position.set(0, 0.95, 0);

  // Windshield + side windows
  const windGeo = new THREE.BoxGeometry(0.12, 0.66, 1.38);
  const windshield = new THREE.Mesh(windGeo, glassMat);
  windshield.position.set(1.3, 1.6, 0);

  const sideWinGeo = new THREE.BoxGeometry(2.6, 0.56, 1.59);
  const sideWin = new THREE.Mesh(sideWinGeo, glassMat);
  sideWin.position.set(-0.25, 1.62, 0);

  // 4 wheels (tire + hubcap)
  const tireGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.24, 20);
  tireGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.26, 14);
  hubGeo.rotateX(Math.PI / 2);

  const wheelCoords: [number, number][] = [
    [1.15, 0.82],
    [1.15, -0.82],
    [-1.15, 0.82],
    [-1.15, -0.82],
  ];

  for (const [wx, wz] of wheelCoords) {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(wx, 0.4, wz);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.position.set(wx, 0.4, wz);
    group.add(tire, hub);
  }

  // Headlights
  const lampGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12);
  lampGeo.rotateZ(Math.PI / 2);
  const lampL = new THREE.Mesh(lampGeo, lampMat);
  lampL.position.set(1.9, 0.72, 0.55);
  const lampR = new THREE.Mesh(lampGeo, lampMat);
  lampR.position.set(1.9, 0.72, -0.55);

  group.add(lower, cabin, roof, stripe, windshield, sideWin, lampL, lampR);

  const hitGeo = new THREE.BoxGeometry(4.6, 3.0, 2.8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(hitGeo, hitMat);
  hitBox.position.y = 1.4;
  hitBox.userData.stopId = "stop-bus";
  group.add(hitBox);

  group.position.set(anchorX, y0 + 0.05, anchorZ);
  // Orient along road toward school (+x, -z)
  group.rotation.y = Math.PI / 4;

  disposables.geometries.push(
    lowerGeo,
    cabinGeo,
    roofGeo,
    stripeGeo,
    windGeo,
    sideWinGeo,
    tireGeo,
    hubGeo,
    lampGeo,
    hitGeo
  );
  disposables.materials.push(
    bodyMat,
    cyanStripeMat,
    navyMat,
    glassMat,
    tireMat,
    rimMat,
    lampMat,
    hitMat
  );

  return { group, hitBox };
}

export function createSchoolDestination(disposables: {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}): { group: THREE.Group; hitBox: THREE.Mesh } {
  const group = new THREE.Group();
  const anchorX = 25.5;
  const anchorZ = -23.5;
  const y0 = groundHeightAt(anchorX, anchorZ);

  const wallMat = new THREE.MeshStandardMaterial({
    color: "#F8FAFC",
    roughness: 0.75,
    metalness: 0.02,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: "#0077CC",
    roughness: 0.48,
    metalness: 0.15,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: "#0E0868",
    roughness: 0.45,
    metalness: 0.2,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: "#00AEEF",
    roughness: 0.35,
    metalness: 0.2,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: "#FEF3C7",
    emissive: "#FDE68A",
    emissiveIntensity: 0.45,
    roughness: 0.15,
  });
  const plazaMat = new THREE.MeshStandardMaterial({
    color: "#E2E8F0",
    roughness: 0.85,
  });

  // Courtyard terrace
  const plazaGeo = new THREE.CylinderGeometry(7.2, 7.6, 0.3, 32);
  const plaza = new THREE.Mesh(plazaGeo, plazaMat);
  plaza.position.y = 0.15;
  plaza.receiveShadow = true;
  group.add(plaza);

  // Main central hall
  const mainGeo = new THREE.BoxGeometry(6.6, 3.6, 4.2);
  const main = new THREE.Mesh(mainGeo, wallMat);
  main.position.set(0, 2.0, 0);
  main.castShadow = true;
  main.receiveShadow = true;

  // Left & Right wings
  const wingGeo = new THREE.BoxGeometry(3.2, 2.7, 3.4);
  const leftWing = new THREE.Mesh(wingGeo, wallMat);
  leftWing.position.set(-4.6, 1.55, 0.2);
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;

  const rightWing = new THREE.Mesh(wingGeo, wallMat);
  rightWing.position.set(4.6, 1.55, 0.2);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;

  // Pitched roofs (extruded triangular prisms or scaled cones/boxes)
  const mainRoofGeo = new THREE.ConeGeometry(4.9, 1.9, 4);
  mainRoofGeo.rotateY(Math.PI / 4);
  const mainRoof = new THREE.Mesh(mainRoofGeo, roofMat);
  mainRoof.position.set(0, 4.75, 0);
  mainRoof.scale.set(1.15, 1, 0.78);
  mainRoof.castShadow = true;

  const wingRoofGeo = new THREE.ConeGeometry(2.6, 1.25, 4);
  wingRoofGeo.rotateY(Math.PI / 4);
  const leftRoof = new THREE.Mesh(wingRoofGeo, cyanMat);
  leftRoof.position.set(-4.6, 3.5, 0.2);
  leftRoof.castShadow = true;

  const rightRoof = new THREE.Mesh(wingRoofGeo, cyanMat);
  rightRoof.position.set(4.6, 3.5, 0.2);
  rightRoof.castShadow = true;

  // Portico columns & arched doorway
  const colGeo = new THREE.CylinderGeometry(0.16, 0.18, 2.4, 12);
  for (const cx of [-1.2, 1.2]) {
    const col = new THREE.Mesh(colGeo, wallMat);
    col.position.set(cx, 1.4, 2.35);
    col.castShadow = true;
    group.add(col);
  }

  const pedimentGeo = new THREE.BoxGeometry(3.0, 0.35, 0.8);
  const pediment = new THREE.Mesh(pedimentGeo, navyMat);
  pediment.position.set(0, 2.75, 2.25);

  const doorGeo = new THREE.BoxGeometry(1.25, 2.05, 0.2);
  const door = new THREE.Mesh(doorGeo, navyMat);
  door.position.set(0, 1.25, 2.08);

  // Clock / bell gable
  const towerGeo = new THREE.BoxGeometry(1.3, 1.6, 1.3);
  const tower = new THREE.Mesh(towerGeo, wallMat);
  tower.position.set(0, 5.4, 0.2);
  tower.castShadow = true;

  const clockGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 20);
  clockGeo.rotateX(Math.PI / 2);
  const clock = new THREE.Mesh(clockGeo, windowMat);
  clock.position.set(0, 5.5, 0.86);

  // Glowing classroom windows
  const winGeo = new THREE.BoxGeometry(0.85, 1.05, 0.14);
  const winPositions: [number, number, number][] = [
    [-2.2, 2.3, 2.11],
    [2.2, 2.3, 2.11],
    [-4.6, 1.7, 1.91],
    [4.6, 1.7, 1.91],
  ];
  for (const [wx, wy, wz] of winPositions) {
    const win = new THREE.Mesh(winGeo, windowMat);
    win.position.set(wx, wy, wz);
    group.add(win);
  }

  // Grand entrance limestone steps & SOS Cyan pennant flagpole
  const step1Geo = new THREE.BoxGeometry(3.8, 0.22, 1.4);
  const step1 = new THREE.Mesh(step1Geo, plazaMat);
  step1.position.set(0, 0.26, 2.9);
  step1.receiveShadow = true;

  const poleGeo = new THREE.CylinderGeometry(0.05, 0.07, 4.4, 10);
  const pole = new THREE.Mesh(poleGeo, navyMat);
  pole.position.set(-3.1, 2.35, 2.6);
  pole.castShadow = true;

  const pennantGeo = new THREE.BoxGeometry(1.1, 0.62, 0.04);
  const pennant = new THREE.Mesh(pennantGeo, cyanMat);
  pennant.position.set(-2.55, 4.15, 2.6);

  group.add(
    main,
    leftWing,
    rightWing,
    mainRoof,
    leftRoof,
    rightRoof,
    pediment,
    door,
    tower,
    clock,
    step1,
    pole,
    pennant
  );

  const hitGeo = new THREE.BoxGeometry(12.5, 6.5, 6.5);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(hitGeo, hitMat);
  hitBox.position.y = 3.2;
  hitBox.userData.stopId = "destination";
  group.add(hitBox);

  group.position.set(anchorX, y0, anchorZ);
  group.rotation.y = -Math.PI / 4;

  disposables.geometries.push(
    plazaGeo,
    mainGeo,
    wingGeo,
    mainRoofGeo,
    wingRoofGeo,
    colGeo,
    pedimentGeo,
    doorGeo,
    towerGeo,
    clockGeo,
    winGeo,
    step1Geo,
    poleGeo,
    pennantGeo,
    hitGeo
  );
  disposables.materials.push(
    wallMat,
    roofMat,
    navyMat,
    cyanMat,
    windowMat,
    plazaMat,
    hitMat
  );

  return { group, hitBox };
}

export function createInstancedTrees(disposables: {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}): THREE.Group {
  const group = new THREE.Group();
  const candidates: Array<{ x: number; z: number; scale: number }> = [];

  for (let i = 0; i < 95; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const radius = 10 + (i % 7) * 5.2;
    const x = Math.cos(angle) * radius * 1.15;
    const z = Math.sin(angle) * radius * 1.15;

    // Keep clear of the road corridor and school plaza
    const diagDist = Math.abs(x + z * 1.05 - 0.5) * 0.7;
    if (diagDist < 5.5) continue;
    if (Math.hypot(x - 25.5, z + 23.5) < 9.5) continue;

    candidates.push({
      x,
      z,
      scale: 0.85 + ((i * 17) % 30) / 100,
    });
  }

  // Separate rounded olive/Mediterranean canopies vs tall tapered cypress trees
  const oliveIndices: number[] = [];
  const cypressIndices: number[] = [];
  candidates.forEach((_, idx) => {
    if (idx % 3 === 0) cypressIndices.push(idx);
    else oliveIndices.push(idx);
  });

  const trunkGeo = new THREE.CylinderGeometry(0.13, 0.22, 1.35, 8);
  trunkGeo.translate(0, 0.675, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: "#7A5B45",
    roughness: 0.9,
  });

  const canopyGeo = new THREE.DodecahedronGeometry(0.95, 1);
  canopyGeo.translate(0, 2.0, 0);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: "#FFFFFF",
    roughness: 0.82,
    metalness: 0.0,
  });

  const cypressGeo = new THREE.ConeGeometry(0.68, 3.3, 10);
  cypressGeo.translate(0, 2.55, 0);
  const cypressMat = new THREE.MeshStandardMaterial({
    color: "#FFFFFF",
    roughness: 0.85,
    metalness: 0.0,
  });

  const count = candidates.length;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, oliveIndices.length);
  const cypresses = new THREE.InstancedMesh(cypressGeo, cypressMat, cypressIndices.length);
  trunks.castShadow = true;
  canopies.castShadow = true;
  canopies.receiveShadow = true;
  cypresses.castShadow = true;
  cypresses.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const olivePalette = [
    new THREE.Color("#4D9A7D"),
    new THREE.Color("#5EB08E"),
    new THREE.Color("#3E856B"),
    new THREE.Color("#68B899"),
  ];
  const cypressPalette = [
    new THREE.Color("#2D6B56"),
    new THREE.Color("#367860"),
    new THREE.Color("#265B48"),
  ];

  candidates.forEach((c, idx) => {
    const y = groundHeightAt(c.x, c.z);
    dummy.position.set(c.x, y, c.z);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(c.scale, c.scale * (0.95 + (idx % 3) * 0.14), c.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
  });

  oliveIndices.forEach((cIdx, oIdx) => {
    const c = candidates[cIdx];
    const y = groundHeightAt(c.x, c.z);
    dummy.position.set(c.x, y, c.z);
    dummy.rotation.set(0, cIdx * 0.7, 0);
    dummy.scale.set(c.scale, c.scale * (0.95 + (cIdx % 3) * 0.12), c.scale);
    dummy.updateMatrix();
    canopies.setMatrixAt(oIdx, dummy.matrix);
    canopies.setColorAt(oIdx, olivePalette[oIdx % olivePalette.length]);
  });

  cypressIndices.forEach((cIdx, cyIdx) => {
    const c = candidates[cIdx];
    const y = groundHeightAt(c.x, c.z);
    dummy.position.set(c.x, y, c.z);
    dummy.rotation.set(0, cIdx * 0.5, 0);
    dummy.scale.set(c.scale, c.scale * (1.05 + (cIdx % 2) * 0.18), c.scale);
    dummy.updateMatrix();
    cypresses.setMatrixAt(cyIdx, dummy.matrix);
    cypresses.setColorAt(cyIdx, cypressPalette[cyIdx % cypressPalette.length]);
  });

  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  cypresses.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  if (cypresses.instanceColor) cypresses.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  cypresses.computeBoundingSphere();

  // Roadside limestone kilometer milestones at key stops
  const stoneMat = new THREE.MeshStandardMaterial({
    color: "#F8FAFC",
    roughness: 0.7,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: "#00AEEF",
    roughness: 0.35,
    metalness: 0.2,
  });
  const stoneGeo = new THREE.BoxGeometry(0.45, 0.9, 0.28);
  const capGeo = new THREE.BoxGeometry(0.48, 0.22, 0.3);

  const milestoneCoords: [number, number][] = [
    [-12.2, 12.6],
    [-2.4, 5.8],
    [6.6, -2.4],
    [16.2, -10.5],
  ];
  for (const [mx, mz] of milestoneCoords) {
    const my = groundHeightAt(mx, mz);
    const post = new THREE.Mesh(stoneGeo, stoneMat);
    post.position.set(mx, my + 0.45, mz);
    post.rotation.y = Math.PI / 4;
    post.castShadow = true;
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(mx, my + 0.96, mz);
    cap.rotation.y = Math.PI / 4;
    group.add(post, cap);
  }

  group.add(trunks, canopies, cypresses);
  disposables.geometries.push(trunkGeo, canopyGeo, cypressGeo, stoneGeo, capGeo);
  disposables.materials.push(trunkMat, canopyMat, cypressMat, stoneMat, capMat);

  return group;
}
