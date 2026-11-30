const sceneSection = document.querySelector("[data-scene-section]");
const sceneRoot = sceneSection?.querySelector("[data-three-scene]");

if (!sceneSection || !sceneRoot) {
  // This module is intentionally optional on pages without an engineering scene.
} else {
  const sceneStatus = sceneRoot.querySelector("[data-scene-status]");
  const sceneButtons = Array.from(sceneRoot.querySelectorAll("[data-scene-node]"));
  const chapters = Array.from(sceneSection.querySelectorAll("[data-scene-chapter]"));
  const readoutKicker = sceneRoot.querySelector("[data-scene-readout-kicker]");
  const readoutTitle = sceneRoot.querySelector("[data-scene-readout-title]");
  const readoutCopy = sceneRoot.querySelector("[data-scene-readout-copy]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktopPointer = window.matchMedia("(min-width: 980px) and (pointer: fine)").matches;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const saveData = Boolean(connection && connection.saveData);
  const lowMemory = (typeof navigator.deviceMemory === "number" && navigator.deviceMemory < 4)
    || (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4);
  const webglAvailable = "WebGLRenderingContext" in window && supportsWebGL();
  const nodeDetails = {
    interface: {
      kicker: "01 / EXPERIENCE",
      title: "Interface layer",
      copy: "Angular and TypeScript frontends turn live system state into focused workflows for operators, analysts and product users."
    },
    api: {
      kicker: "02 / SERVICES",
      title: "Application services",
      copy: "Python and Django services coordinate domain logic, validation and REST APIs across the application boundary."
    },
    ai: {
      kicker: "03 / INTELLIGENCE",
      title: "Applied intelligence",
      copy: "Computer vision and machine-learning workflows interpret image or operational signals and pass useful results into the product."
    },
    data: {
      kicker: "04 / DATA",
      title: "Data platform",
      copy: "SQL-backed models and event pipelines preserve operational history and make application data available for reliable analysis."
    },
    edge: {
      kicker: "05 / INDUSTRIAL EDGE",
      title: "Connected systems",
      copy: "PLC and HMI signals, heartbeat checks and production events connect shop-floor equipment with the software platform."
    },
    analytics: {
      kicker: "06 / DECISIONS",
      title: "Analytics and BI",
      copy: "Power BI, DAX and application metrics turn traceable records into operational insight and measurable business context."
    }
  };

  let activeChapter = -1;
  let pinnedSelection = false;
  let chapterFrame = 0;
  let scrollProgress = 0;
  let focusedNodeIds = new Set(["edge"]);

  function updateReadout(nodeId) {
    const detail = nodeDetails[nodeId];
    if (!detail) return;
    if (readoutKicker) readoutKicker.textContent = detail.kicker;
    if (readoutTitle) readoutTitle.textContent = detail.title;
    if (readoutCopy) readoutCopy.textContent = detail.copy;
  }

  function applyFocus(nodeIds, primaryId) {
    const validIds = nodeIds.filter((id) => Boolean(nodeDetails[id]));
    const primary = nodeDetails[primaryId] ? primaryId : validIds[0];
    focusedNodeIds = new Set(validIds);
    sceneButtons.forEach((button) => {
      const id = button.dataset.sceneNode;
      const focused = focusedNodeIds.has(id);
      button.classList.toggle("is-in-focus", focused);
      button.setAttribute("aria-pressed", String(id === primary));
    });
    if (primary) updateReadout(primary);
  }

  function selectNode(nodeId, pinSelection) {
    if (!nodeDetails[nodeId]) return;
    pinnedSelection = Boolean(pinSelection);
    applyFocus([nodeId], nodeId);
  }

  sceneButtons.forEach((button) => {
    const nodeId = button.dataset.sceneNode;
    button.addEventListener("pointerenter", () => selectNode(nodeId, false));
    button.addEventListener("focus", () => selectNode(nodeId, true));
    button.addEventListener("click", () => selectNode(nodeId, true));
    button.addEventListener("pointerleave", () => {
      if (!pinnedSelection && !sceneRoot.querySelector("[data-scene-node]:focus")) {
        restoreChapterFocus();
      }
    });
    button.addEventListener("blur", () => {
      window.setTimeout(() => {
        if (!sceneRoot.querySelector("[data-scene-node]:focus") && !pinnedSelection) restoreChapterFocus();
      }, 0);
    });
  });

  function restoreChapterFocus() {
    if (activeChapter < 0 || !chapters[activeChapter]) return;
    const ids = (chapters[activeChapter].dataset.focus || "").split(",").map((id) => id.trim()).filter(Boolean);
    if (ids.length) applyFocus(ids, ids[0]);
  }

  function measureScrollState() {
    const rect = sceneSection.getBoundingClientRect();
    const travel = Math.max(1, rect.height + window.innerHeight);
    scrollProgress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / travel));

    if (!chapters.length) return;
    const marker = window.innerHeight * 0.52;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;
    chapters.forEach((chapter, index) => {
      const bounds = chapter.getBoundingClientRect();
      const center = bounds.top + bounds.height * 0.5;
      const distance = Math.abs(center - marker);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    if (closestIndex !== activeChapter) {
      activeChapter = closestIndex;
      pinnedSelection = false;
      restoreChapterFocus();
      chapters.forEach((chapter, index) => chapter.classList.toggle("is-active", index === activeChapter));
    }
  }

  function scheduleScrollState() {
    if (chapterFrame) return;
    chapterFrame = window.requestAnimationFrame(() => {
      chapterFrame = 0;
      measureScrollState();
    });
  }

  window.addEventListener("scroll", scheduleScrollState, { passive: true });
  window.addEventListener("resize", scheduleScrollState, { passive: true });
  scheduleScrollState();

  if (reducedMotion.matches || !desktopPointer || saveData || lowMemory || !webglAvailable || !("IntersectionObserver" in window)) {
    if (sceneStatus) {
      const reason = reducedMotion.matches ? "Motion preference" : !desktopPointer ? "Compact or touch device" : saveData ? "Data saver" : lowMemory ? "Constrained device" : "WebGL unavailable";
      sceneStatus.textContent = reason + ". Static engineering diagram active; the system layers remain interactive.";
    }
  } else {
    initialiseScene().catch(() => {
      if (sceneStatus) sceneStatus.textContent = "WebGL layer unavailable. Static engineering diagram and interactive system labels remain available.";
    });
  }

  async function initialiseScene() {
    // Import only after capability checks so the mobile and fallback paths do not download Three.js.
    const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js");
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: (window.devicePixelRatio || 1) <= 1.5,
      powerPreference: "low-power",
      stencil: false
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x08111a, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.setAttribute("role", "presentation");

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 60);
    camera.position.set(0, 0, 9.2);
    const assembly = new THREE.Group();
    scene.add(assembly);

    scene.add(new THREE.AmbientLight(0x9bb8c7, 1.1));
    const keyLight = new THREE.DirectionalLight(0xe6f2f5, 2.1);
    keyLight.position.set(3.5, 4, 5);
    scene.add(keyLight);
    const edgeLight = new THREE.PointLight(0x3e9db8, 18, 12);
    edgeLight.position.set(-3, -1, 3);
    scene.add(edgeLight);

    const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x14232d, metalness: 0.72, roughness: 0.3 });
    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x1d3947,
      metalness: 0.7,
      roughness: 0.24,
      clearcoat: 0.65,
      emissive: 0x062b3a,
      emissiveIntensity: 0.72
    });
    const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x77c7d6, transparent: true, opacity: 0.72 });
    const nodeMaterial = new THREE.MeshStandardMaterial({
      color: 0x172a36,
      metalness: 0.64,
      roughness: 0.3,
      emissive: 0x06202b,
      emissiveIntensity: 0.3
    });
    const packetMaterial = new THREE.MeshBasicMaterial({ color: 0x8be2e1 });
    const packetGeometry = new THREE.SphereGeometry(0.035, 8, 8);
    const nodeGeometry = new THREE.BoxGeometry(0.5, 0.38, 0.42);
    const nodeBaseGeometry = new THREE.CylinderGeometry(0.38, 0.42, 0.12, 6);
    const nodeEdgeGeometry = new THREE.EdgesGeometry(nodeGeometry);
    const ledGeometry = new THREE.SphereGeometry(0.035, 8, 8);
    const ledMaterial = new THREE.MeshBasicMaterial({ color: 0x8be2e1 });

    // The central assembly represents the application control plane, not a decorative particle.
    const foundation = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.94, 0.16, 8), baseMaterial);
    foundation.position.y = -0.27;
    assembly.add(foundation);
    const upperPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.76, 0.1, 8), coreMaterial);
    upperPlate.position.y = -0.13;
    assembly.add(upperPlate);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.64, 0.82), baseMaterial);
    housing.position.y = 0.25;
    assembly.add(housing);
    const housingEdges = new THREE.LineSegments(new THREE.EdgesGeometry(housing.geometry), edgeMaterial);
    housingEdges.position.copy(housing.position);
    assembly.add(housingEdges);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 1), coreMaterial);
    core.position.set(0, 0.36, 0);
    assembly.add(core);
    const coreRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.83, 0.012, 8, 80),
      new THREE.MeshBasicMaterial({ color: 0x5ba8bc, transparent: true, opacity: 0.62 })
    );
    coreRing.position.y = -0.12;
    assembly.add(coreRing);

    const nodeCoordinates = {
      interface: [-2.55, 1.48, 0.08],
      api: [0, 2.35, -0.12],
      ai: [2.55, 1.48, 0.04],
      data: [2.55, -1.48, -0.08],
      edge: [0, -2.35, 0.1],
      analytics: [-2.55, -1.48, -0.04]
    };
    const linkRecords = [];
    const nodeRecords = [];

    Object.entries(nodeCoordinates).forEach(([id, position], index) => {
      const target = new THREE.Vector3(position[0], position[1], position[2]);
      const start = new THREE.Vector3(0, 0, 0);
      const curve = new THREE.CatmullRomCurve3([
        start,
        new THREE.Vector3(position[0] * 0.43, position[1] * 0.43, position[2] + 0.3),
        target
      ]);
      const linkMaterial = new THREE.MeshBasicMaterial({
        color: index % 2 === 0 ? 0x5797ac : 0x487d98,
        transparent: true,
        opacity: 0.28
      });
      const link = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.009, 5, false), linkMaterial);
      assembly.add(link);

      const packet = new THREE.Mesh(packetGeometry, packetMaterial);
      assembly.add(packet);
      linkRecords.push({ id, curve, material: linkMaterial, packet, offset: index / 6, speed: 0.075 + (index % 3) * 0.012 });

      const node = new THREE.Group();
      node.position.copy(target);
      const pedestal = new THREE.Mesh(nodeBaseGeometry, baseMaterial);
      pedestal.position.y = -0.16;
      node.add(pedestal);
      const block = new THREE.Mesh(nodeGeometry, nodeMaterial);
      block.position.y = 0.1;
      node.add(block);
      const outline = new THREE.LineSegments(nodeEdgeGeometry, edgeMaterial);
      outline.position.copy(block.position);
      node.add(outline);
      const statusLed = new THREE.Mesh(ledGeometry, ledMaterial);
      statusLed.position.set(0.12, 0.34, 0.22);
      node.add(statusLed);
      assembly.add(node);
      nodeRecords.push({ id, group: node, led: statusLed, phase: index * 0.7 });
    });

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let visible = false;
    let frame = 0;
    const clock = new THREE.Clock();

    function resize() {
      const bounds = sceneRoot.getBoundingClientRect();
      const width = Math.max(1, bounds.width);
      const height = Math.max(1, bounds.height);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    function updatePointer(event) {
      const bounds = sceneRoot.getBoundingClientRect();
      pointer.targetX = ((event.clientX - bounds.left) / Math.max(1, bounds.width) - 0.5) * 2;
      pointer.targetY = ((event.clientY - bounds.top) / Math.max(1, bounds.height) - 0.5) * 2;
    }

    function render() {
      frame = 0;
      if (!visible || document.hidden) return;
      const elapsed = clock.getElapsedTime();
      pointer.x += (pointer.targetX - pointer.x) * 0.035;
      pointer.y += (pointer.targetY - pointer.y) * 0.035;

      assembly.rotation.y = -0.08 + elapsed * 0.012 + pointer.x * 0.035 + scrollProgress * 0.09;
      assembly.rotation.x = 0.06 + pointer.y * 0.025;
      core.rotation.y = elapsed * 0.16;
      core.rotation.x = Math.sin(elapsed * 0.12) * 0.05;
      coreRing.rotation.z = elapsed * 0.055;
      camera.position.x = pointer.x * 0.1;
      camera.position.y = -pointer.y * 0.07 + Math.sin(scrollProgress * Math.PI) * 0.035;
      camera.position.z = 9.2 - scrollProgress * 0.18;
      camera.lookAt(0, 0, 0);

      linkRecords.forEach((link) => {
        const focused = focusedNodeIds.has(link.id);
        link.material.opacity = focused ? 0.72 : 0.2;
        const progress = (elapsed * link.speed + link.offset) % 1;
        link.packet.position.copy(link.curve.getPointAt(progress));
        link.packet.visible = focused || progress > 0.08;
      });

      nodeRecords.forEach((node) => {
        const focused = focusedNodeIds.has(node.id);
        const pulse = 1 + Math.sin(elapsed * 1.1 + node.phase) * 0.018;
        const targetScale = (focused ? 1.08 : 1) * pulse;
        node.group.scale.setScalar(targetScale);
        node.led.material = ledMaterial;
        node.led.scale.setScalar(focused ? 1.2 : 0.82);
      });

      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(render);
    }

    function start() {
      if (visible && !document.hidden && !frame) frame = window.requestAnimationFrame(render);
    }
    function stop() {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    }
    function onVisibilityChange() {
      if (document.hidden) stop();
      else start();
    }
    function onPointerLeave() {
      pointer.targetX = 0;
      pointer.targetY = 0;
    }

    resize();
    sceneRoot.appendChild(renderer.domElement);
    sceneRoot.classList.add("is-enhanced");

    const intersectionObserver = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
      else stop();
    }, { rootMargin: "100px" });
    intersectionObserver.observe(sceneRoot);

    const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
    if (resizeObserver) resizeObserver.observe(sceneRoot);
    else window.addEventListener("resize", resize, { passive: true });
    sceneRoot.addEventListener("pointermove", updatePointer, { passive: true });
    sceneRoot.addEventListener("pointerleave", onPointerLeave, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", cleanup, { once: true });

    function cleanup() {
      stop();
      intersectionObserver.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener("resize", resize);
      sceneRoot.removeEventListener("pointermove", updatePointer);
      sceneRoot.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      sceneRoot.classList.remove("is-enhanced");
      if (renderer.domElement.parentNode === sceneRoot) sceneRoot.removeChild(renderer.domElement);

      const geometries = new Set();
      const materials = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) {
          if (Array.isArray(object.material)) object.material.forEach((material) => materials.add(material));
          else materials.add(object.material);
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      if (typeof renderer.forceContextLoss === "function") renderer.forceContextLoss();
    }

    if (sceneStatus) sceneStatus.textContent = "Interactive 3D system map active. Select a node or follow the scroll-led chapters.";
    measureScrollState();
    start();
  }
}
