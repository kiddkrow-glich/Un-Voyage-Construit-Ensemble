import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { JourneySceneId } from "../types/journey";
import {
  createCheckInArch,
  createBooksLandmark,
  createInstancedTrees,
  createRoadCurve,
  createRoadRibbon,
  createRoadTexture,
  createRuledPaperTexture,
  createSchoolBusLandmark,
  createSchoolDestination,
  createSuppliesLandmark,
  createTerrainMesh,
  getCameraTargetForScene,
  groundHeightAt,
} from "./worldBuilders";

interface JourneyWorld3DProps {
  activeScene: JourneySceneId;
  onSelectStop?: (stopId: JourneySceneId) => void;
  reducedMotion?: boolean;
}

const _desiredPos = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();
const _mouseVec = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement("canvas");
    const gl = probeCanvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const JourneyWorld3D: React.FC<JourneyWorld3DProps> = ({
  activeScene,
  onSelectStop,
  reducedMotion = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const activeSceneRef = useRef<JourneySceneId>(activeScene);
  const onSelectStopRef = useRef(onSelectStop);
  const cameraAnimatingRef = useRef<boolean>(false);

  useEffect(() => {
    activeSceneRef.current = activeScene;
    cameraAnimatingRef.current = true;
  }, [activeScene]);

  useEffect(() => {
    onSelectStopRef.current = onSelectStop;
  }, [onSelectStop]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#E8F4FC");
    scene.fog = new THREE.FogExp2("#E8F4FC", 0.0115);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.25, 180);
    const initialTarget = getCameraTargetForScene(activeSceneRef.current);
    camera.position.copy(initialTarget.position);

    const controls = new OrbitControls(camera, canvas);
    controls.target.copy(initialTarget.lookAt);
    controls.enableDamping = !isSoftwareGl && !reducedMotion;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.minDistance = 6;
    controls.maxDistance = 42;
    controls.enablePan = false;
    controls.update();

    const handleUserControlStart = () => {
      cameraAnimatingRef.current = false;
    };
    controls.addEventListener("start", handleUserControlStart);

    // Environment reflection map (PMREM + RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3-Point Warm/Cool Studio Outdoor Lighting
    const hemiLight = new THREE.HemisphereLight("#BAE6FD", "#CBD5E1", 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight("#FFF7E6", 1.55);
    sunLight.position.set(22, 32, 18);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 90;
      const d = 34;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight("#00AEEF", 0.42);
    rimLight.position.set(-24, 14, -22);
    scene.add(rimLight);

    const disposables: {
      geometries: THREE.BufferGeometry[];
      materials: THREE.Material[];
      textures: THREE.Texture[];
    } = {
      geometries: [],
      materials: [],
      textures: [envTex],
    };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const roadTex = createRoadTexture(maxAniso);
    const paperTex = createRuledPaperTexture(maxAniso);
    disposables.textures.push(roadTex, paperTex);

    // Terrain & Road
    const terrain = createTerrainMesh(disposables);
    scene.add(terrain);

    const roadCurve = createRoadCurve();
    const roadRibbon = createRoadRibbon(roadCurve, roadTex, disposables);
    scene.add(roadRibbon);

    // Check-in Arch & Trees
    const arch = createCheckInArch(disposables);
    scene.add(arch);

    const trees = createInstancedTrees(disposables);
    scene.add(trees);

    // Interactive Stops & School Destination
    const supplies = createSuppliesLandmark(paperTex, disposables);
    const books = createBooksLandmark(paperTex, disposables);
    const bus = createSchoolBusLandmark(disposables);
    const school = createSchoolDestination(disposables);

    scene.add(supplies.group, books.group, bus.group, school.group);

    // Moving traveler beacon + ground halo ring along the road
    const beaconGeo = new THREE.SphereGeometry(0.32, 16, 16);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: "#00AEEF",
      emissive: "#00AEEF",
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);

    const haloGeo = new THREE.RingGeometry(0.45, 0.72, 28);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: "#00AEEF",
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);

    const suppliesBaseY = supplies.group.position.y;
    const booksBaseY = books.group.position.y;
    const busBaseY = bus.group.position.y;

    disposables.geometries.push(beaconGeo, haloGeo);
    disposables.materials.push(beaconMat, haloMat);
    scene.add(beaconMesh, haloMesh);

    const clickables = [
      supplies.hitBox,
      books.hitBox,
      bus.hitBox,
      school.hitBox,
    ];
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };
    let lastMoveCheck = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (moved > 8) return; // Ignore orbit drags

      const rect = canvas.getBoundingClientRect();
      _mouseVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouseVec, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0) {
        const stopId = hits[0].object.userData.stopId as JourneySceneId | undefined;
        if (stopId && onSelectStopRef.current) {
          onSelectStopRef.current(stopId);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveCheck < 75) return;
      lastMoveCheck = now;

      const rect = canvas.getBoundingClientRect();
      _mouseVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouseVec, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      canvas.style.cursor = hits.length > 0 ? "pointer" : "grab";
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointermove", onPointerMove);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const sceneToProgressT = (id: JourneySceneId): number => {
      switch (id) {
        case "checkin":
        case "boarding":
          return 0.04;
        case "departure":
          return 0.22;
        case "stop-supplies":
          return 0.42;
        case "stop-books":
          return 0.62;
        case "stop-bus":
          return 0.8;
        case "mosaic":
        case "destination":
          return 0.96;
      }
    };

    let currentBeaconT = sceneToProgressT(activeSceneRef.current);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (cameraAnimatingRef.current) {
        const target = getCameraTargetForScene(activeSceneRef.current);
        _desiredPos.copy(target.position);
        _desiredLook.copy(target.lookAt);

        if (reducedMotion) {
          camera.position.copy(_desiredPos);
          controls.target.copy(_desiredLook);
          cameraAnimatingRef.current = false;
        } else {
          const factor = 1 - Math.exp(-3.4 * delta);
          camera.position.lerp(_desiredPos, factor);
          controls.target.lerp(_desiredLook, factor);
          if (
            camera.position.distanceToSquared(_desiredPos) < 0.02 &&
            controls.target.distanceToSquared(_desiredLook) < 0.02
          ) {
            cameraAnimatingRef.current = false;
          }
        }
      }

      // Gentle landmark highlights & road beacon progression
      const targetT = sceneToProgressT(activeSceneRef.current);
      currentBeaconT = THREE.MathUtils.damp(currentBeaconT, targetT, 3.5, delta);
      roadCurve.getPointAt(currentBeaconT, _desiredPos);
      const groundY = groundHeightAt(_desiredPos.x, _desiredPos.z);
      const baseBeaconY = Math.max(_desiredPos.y, groundY);
      beaconMesh.position.set(
        _desiredPos.x,
        baseBeaconY + 0.58 + (reducedMotion ? 0 : Math.sin(elapsed * 2.4) * 0.14),
        _desiredPos.z
      );
      haloMesh.position.set(_desiredPos.x, baseBeaconY + 0.12, _desiredPos.z);

      if (!reducedMotion) {
        const haloPulse = 1 + Math.sin(elapsed * 2.8) * 0.16;
        haloMesh.scale.set(haloPulse, 1, haloPulse);
        haloMat.opacity = 0.36 + Math.cos(elapsed * 2.8) * 0.12;

        supplies.group.rotation.y = Math.sin(elapsed * 0.55) * 0.08;
        supplies.group.position.y = suppliesBaseY + Math.sin(elapsed * 1.4) * 0.05;

        books.group.rotation.y = Math.cos(elapsed * 0.5) * 0.08;
        books.group.position.y = booksBaseY + Math.cos(elapsed * 1.35) * 0.05;

        bus.group.position.y = busBaseY + Math.sin(elapsed * 3.1) * 0.03;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      controls.removeEventListener("start", handleUserControlStart);
      controls.dispose();

      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
      disposables.textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [reducedMotion]);

  if (webglUnavailable) {
    return (
      <div
        className="w-full h-full bg-gradient-to-b from-[#DDF1FC] via-[#EAF5FC] to-[#D6EAE2] flex items-center justify-center"
        aria-hidden="true"
      >
        <svg viewBox="0 0 1200 600" className="w-full h-full object-cover opacity-80">
          <path
            d="M0 460 Q 320 380, 620 440 T 1200 360 L 1200 600 L 0 600 Z"
            fill="#C4DFCE"
          />
          <path
            d="M80 560 C 280 490, 520 520, 740 430 C 900 370, 1020 350, 1100 310"
            fill="none"
            stroke="#2A3447"
            strokeWidth="36"
            strokeLinecap="round"
          />
          <path
            d="M80 560 C 280 490, 520 520, 740 430 C 900 370, 1020 350, 1100 310"
            fill="none"
            stroke="#00AEEF"
            strokeWidth="6"
            strokeDasharray="16 14"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full touch-none"
      aria-label="Interactive 3D journey landscape"
    />
  );
};
