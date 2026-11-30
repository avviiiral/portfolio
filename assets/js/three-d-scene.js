const sceneRoot = document.querySelector("[data-three-scene]");
const sceneSection = document.querySelector("[data-scene-section]");
const sceneStatus = document.querySelector("[data-scene-status]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const desktopPointer = window.matchMedia("(min-width: 980px) and (pointer: fine)").matches;
const saveData = Boolean(navigator.connection && navigator.connection.saveData);
const lowMemory = typeof navigator.deviceMemory === "number" && navigator.deviceMemory < 4;
const webglAvailable = "WebGLRenderingContext" in window;
const observersAvailable = "IntersectionObserver" in window;

if (sceneRoot && sceneSection && !reducedMotion && desktopPointer && !saveData && !lowMemory && webglAvailable && observersAvailable) {
  initialiseScene().catch(() => {
    if (sceneStatus) sceneStatus.textContent = "Static visual preview. The 3D layer could not be loaded; all information remains available in the page text.";
  });
}

async function initialiseScene() {
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js");
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x101814, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.setAttribute("role", "presentation");
  sceneRoot.appendChild(renderer.domElement);
  sceneRoot.classList.add("is-enhanced");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 6.4);
  const group = new THREE.Group();
  scene.add(group);
  scene.add(new THREE.AmbientLight(0xc7ddce, 1.25));
  const keyLight = new THREE.DirectionalLight(0xd9f4df, 2.2);
  keyLight.position.set(3, 4, 5);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x6a9f82, 26, 12);
  rimLight.position.set(-3, -1, 3);
  scene.add(rimLight);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.12, 4), new THREE.MeshPhysicalMaterial({ color: 0x9bb9a1, metalness: 0.34, roughness: 0.23, clearcoat: 0.8, clearcoatRoughness: 0.18 }));
  group.add(core);
  const ringMaterial = new THREE.MeshStandardMaterial({ color: 0x8bb49a, metalness: 0.7, roughness: 0.3, transparent: true, opacity: 0.86 });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.018, 8, 180), ringMaterial);
  ringA.rotation.set(0.8, 0.2, 0.25);
  group.add(ringA);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.012, 8, 180), new THREE.MeshBasicMaterial({ color: 0x6b9b7b, transparent: true, opacity: 0.72 }));
  ringB.rotation.set(1.2, 0.6, -0.4);
  group.add(ringB);
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.42, 0.018, 180, 8, 2, 3), new THREE.MeshBasicMaterial({ color: 0xc0d5c3, transparent: true, opacity: 0.58 }));
  group.add(knot);
  const nodeGeometry = new THREE.SphereGeometry(0.055, 12, 12);
  const nodeMaterial = new THREE.MeshStandardMaterial({ color: 0xd6e7d5, emissive: 0x31543b, emissiveIntensity: 0.8 });
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    const node = new THREE.Mesh(nodeGeometry, nodeMaterial);
    node.position.set(Math.cos(angle) * 2.05, Math.sin(angle) * 1.25, Math.sin(angle * 2) * 0.4);
    group.add(node);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), node.position.clone()]), new THREE.LineBasicMaterial({ color: 0x8eae93, transparent: true, opacity: 0.35 }));
    group.add(line);
  }
  const starPositions = new Float32Array(180 * 3);
  for (let index = 0; index < 180; index += 1) {
    starPositions[index * 3] = (Math.random() - 0.5) * 9;
    starPositions[index * 3 + 1] = (Math.random() - 0.5) * 7;
    starPositions[index * 3 + 2] = (Math.random() - 0.5) * 4 - 1;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xb6cdb9, size: 0.018, transparent: true, opacity: 0.6 })));
  let visible = false;
  let frame = 0;
  let scrollProgress = 0;
  const clock = new THREE.Clock();
  function resize() {
    const rect = sceneRoot.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  function readScrollProgress() {
    const rect = sceneSection.getBoundingClientRect();
    const range = Math.max(1, sceneSection.offsetHeight - window.innerHeight);
    scrollProgress = Math.max(0, Math.min(1, -rect.top / range));
  }
  function render() {
    frame = 0;
    if (!visible || document.hidden) return;
    readScrollProgress();
    const elapsed = clock.getElapsedTime();
    group.rotation.y = scrollProgress * Math.PI * 1.7 + elapsed * 0.055;
    group.rotation.x = 0.18 + scrollProgress * 0.9;
    group.rotation.z = scrollProgress * 0.38;
    ringA.rotation.y += 0.0012;
    ringB.rotation.x -= 0.0008;
    knot.rotation.z += 0.001;
    group.scale.setScalar(0.88 + Math.sin(scrollProgress * Math.PI) * 0.12);
    camera.position.z = 6.4 - scrollProgress * 0.5;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    frame = window.requestAnimationFrame(render);
  }
  function start() { if (visible && !document.hidden && !frame) frame = window.requestAnimationFrame(render); }
  function stop() { if (frame) window.cancelAnimationFrame(frame); frame = 0; }
  resize();
  const intersectionObserver = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) start(); else stop();
  }, { rootMargin: "120px" });
  intersectionObserver.observe(sceneRoot);
  const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
  if (resizeObserver) resizeObserver.observe(sceneRoot);
  else window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else start(); });
  if (sceneStatus) sceneStatus.textContent = "Optional 3D scene loaded. All information remains available in the page text.";
  start();
  window.addEventListener("pagehide", () => {
    stop();
    intersectionObserver.disconnect();
    if (resizeObserver) resizeObserver.disconnect(); else window.removeEventListener("resize", resize);
    renderer.dispose();
    scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material.dispose();
      }
    });
  }, { once: true });
}
