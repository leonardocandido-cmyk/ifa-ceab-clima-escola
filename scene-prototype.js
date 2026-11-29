import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Cria a base compartilhada para cenas Three.js com:
 * - Limite de pixel ratio até 2 (desempenho em telas densas)
 * - ResizeObserver responsivo
 * - IntersectionObserver para pausar renderização fora da tela
 * - Suporte a navegação por teclado no contêiner
 */
function createSceneBase(host, cameraPos = [6.4, 5.2, 6.8], targetPos = [0, 0.4, 0]) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(...cameraPos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.2;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.target.set(...targetPos);
  controls.update();

  // Iluminação equilibrada para leitura clara dos componentes
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x2c4b5c, 1.85);
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.65);
  dirLight.position.set(5, 9, 6);
  const fillLight = new THREE.DirectionalLight(0xbbe8f2, 0.65);
  fillLight.position.set(-6, 4, -5);
  scene.add(hemiLight, dirLight, fillLight);

  let paused = false;
  let visible = true;
  let needsRender = true;
  let animateCallback = () => {};

  const resize = () => {
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    needsRender = true;
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible) needsRender = true;
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(host);

  controls.addEventListener('change', () => {
    needsRender = true;
  });

  // Navegação acessível por teclado quando o canvas estiver focado
  host.addEventListener('keydown', (event) => {
    const step = 0.25;
    let handled = true;
    if (event.key === 'ArrowLeft') controls.target.x -= step;
    else if (event.key === 'ArrowRight') controls.target.x += step;
    else if (event.key === 'ArrowUp') camera.position.y = Math.min(10, camera.position.y + step);
    else if (event.key === 'ArrowDown') camera.position.y = Math.max(1.2, camera.position.y - step);
    else if (event.key === '+' || event.key === '=') camera.position.multiplyScalar(0.92);
    else if (event.key === '-') camera.position.multiplyScalar(1.08);
    else handled = false;

    if (handled) {
      event.preventDefault();
      controls.update();
      needsRender = true;
    }
  });

  renderer.setAnimationLoop((timeMs) => {
    if (!visible) return;
    if (!paused) {
      animateCallback(timeMs);
      needsRender = true;
    }
    if (controls.update() || needsRender) {
      renderer.render(scene, camera);
      needsRender = false;
    }
  });

  return {
    scene,
    camera,
    controls,
    renderer,
    setAnimate: (fn) => {
      animateCallback = fn;
    },
    setPaused: (value) => {
      paused = Boolean(value);
      needsRender = true;
    },
    forceRender: () => {
      needsRender = true;
    },
    reset: () => {
      camera.position.set(...cameraPos);
      controls.target.set(...targetPos);
      controls.update();
      needsRender = true;
    }
  };
}

/**
 * Fallback textual quando o navegador não suporta WebGL.
 */
function renderWebglFallback(host, text) {
  host.innerHTML = `<div class="webgl-fallback"><strong>Visualização 3D indisponível neste dispositivo.</strong><p>${text}</p></div>`;
  return {
    setPaused() {},
    reset() {},
    explode() {
      return false;
    },
    selectPart() {}
  };
}

/**
 * Cria uma caixa simples com material fosco padrão.
 */
function createBox(w, h, d, color, x = 0, y = 0, z = 0, roughness = 0.55, metalness = 0.05) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  );
  mesh.position.set(x, y, z);
  return mesh;
}

/**
 * Cria um fio jumper curvo em 3D conectando pontos de referência.
 */
function createWire(points, color) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geometry = new THREE.TubeGeometry(curve, 24, 0.032, 8, false);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
  return new THREE.Mesh(geometry, material);
}

/**
 * Cena sutil de fundo para a seção Hero (ondas de conexão e partículas térmicas).
 */
export function createHeroScene(host) {
  if (!host) return { setPaused() {} };
  try {
    const base = createSceneBase(host, [0, 1.5, 9.5], [0, 0, 0]);
    base.controls.enabled = false;

    const root = new THREE.Group();
    root.position.set(2.3, 0.1, 0);

    // Anéis representando ondas Wi-Fi e troca térmica
    const rings = [];
    const ringColors = [0x128983, 0x0b5d69, 0xe06b3c];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.55 + i * 0.72, 0.045, 12, 72),
        new THREE.MeshBasicMaterial({
          color: ringColors[i],
          transparent: true,
          opacity: 0.34 - i * 0.07
        })
      );
      ring.rotation.x = 0.35 + i * 0.18;
      ring.rotation.y = -0.25 * i;
      rings.push(ring);
      root.add(ring);
    }

    // Esferas suaves representando pontos de leitura na escola
    const particles = new THREE.Group();
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const radius = 2.1 + (i % 3) * 0.75;
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.065 + (i % 2) * 0.025, 12, 12),
        new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xe06b3c : 0x128983,
          transparent: true,
          opacity: 0.65
        })
      );
      dot.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle) * (radius * 0.65),
        ((i % 5) - 2) * 0.35
      );
      particles.add(dot);
    }
    root.add(particles);
    base.scene.add(root);

    base.setAnimate((t) => {
      const s = t * 0.001;
      root.rotation.z = s * 0.09;
      particles.rotation.y = s * 0.16;
      rings.forEach((ring, idx) => {
        const pulse = 1 + Math.sin(s * 1.4 + idx) * 0.045;
        ring.scale.setScalar(pulse);
      });
    });

    return base;
  } catch {
    return { setPaused() {} };
  }
}

/**
 * Cena principal do Protótipo em 3D:
 * Protoboard, ESP32 com antena e LED piscando, ondas Wi-Fi,
 * sensor DHT22, módulo relé, jumpers e hotspots clicáveis.
 */
export function createPrototypeScene(host, onSelectPart = () => {}) {
  if (!host) return renderWebglFallback(document.createElement('div'), '');

  try {
    const base = createSceneBase(host, [5.8, 4.7, 6.2], [0, 0.45, 0]);
    base.scene.background = new THREE.Color(0xdcebf0);

    const root = new THREE.Group();
    base.scene.add(root);

    // ---------------- 1. PROTOBOARD ----------------
    const protoGroup = new THREE.Group();
    const board = createBox(5.8, 0.28, 3.7, 0xf4ecd8, 0, 0.14, 0, 0.7);
    const centerTrench = createBox(5.5, 0.04, 0.22, 0xd8ceb6, 0, 0.27, 0, 0.8);
    const railRedTop = createBox(5.4, 0.02, 0.06, 0xd64545, 0, 0.29, -1.62);
    const railBlueTop = createBox(5.4, 0.02, 0.06, 0x2d7ab8, 0, 0.29, -1.42);
    const railRedBot = createBox(5.4, 0.02, 0.06, 0xd64545, 0, 0.29, 1.42);
    const railBlueBot = createBox(5.4, 0.02, 0.06, 0x2d7ab8, 0, 0.29, 1.62);
    protoGroup.add(board, centerTrench, railRedTop, railBlueTop, railRedBot, railBlueBot);

    // Grade de furos com InstancedMesh para ótimo desempenho
    const holeGeo = new THREE.BoxGeometry(0.055, 0.02, 0.055);
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x5c5346 });
    const cols = 22;
    const rows = 10;
    const holes = new THREE.InstancedMesh(holeGeo, holeMat, cols * rows);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const zOffset = iz < 5 ? -1.1 + iz * 0.21 : 0.26 + (iz - 5) * 0.21;
        dummy.position.set(-2.4 + ix * 0.228, 0.285, zOffset);
        dummy.updateMatrix();
        holes.setMatrixAt(idx++, dummy.matrix);
      }
    }
    protoGroup.add(holes);
    root.add(protoGroup);

    // ---------------- 2. MÓDULO ESP32 ----------------
    const espGroup = new THREE.Group();
    espGroup.position.set(-1.15, 0.56, 0.05);

    const espPcb = createBox(2.2, 0.13, 1.24, 0x0d5c6b, 0, 0, 0, 0.45, 0.1);
    const rfShield = createBox(0.86, 0.16, 0.92, 0xbec9d1, 0.48, 0.14, 0, 0.3, 0.75);
    const usbPort = createBox(0.28, 0.16, 0.44, 0xd4dde3, -1.04, 0.12, 0, 0.25, 0.8);
    const antennaArea = createBox(0.42, 0.02, 0.96, 0x164452, 0.88, 0.075, 0, 0.6);
    const bootBtn = createBox(0.14, 0.07, 0.14, 0x222b33, -0.78, 0.1, 0.32);
    const enBtn = createBox(0.14, 0.07, 0.14, 0x222b33, -0.78, 0.1, -0.32);

    // LED verde/ciano piscante no ESP32
    const espLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 14, 14),
      new THREE.MeshStandardMaterial({
        color: 0x35ff96,
        emissive: 0x18d873,
        emissiveIntensity: 2.2
      })
    );
    espLed.position.set(-0.55, 0.12, -0.42);

    espGroup.add(espPcb, rfShield, usbPort, antennaArea, bootBtn, enBtn, espLed);

    // Fileira de pinos dourados
    for (let i = -4; i <= 4; i++) {
      espGroup.add(createBox(0.05, 0.24, 0.05, 0xdcb44e, i * 0.22, -0.14, -0.52, 0.3, 0.8));
      espGroup.add(createBox(0.05, 0.24, 0.05, 0xdcb44e, i * 0.22, -0.14, 0.52, 0.3, 0.8));
    }
    root.add(espGroup);

    // ---------------- 3. ONDAS WI-FI ANIMADAS ----------------
    const wifiGroup = new THREE.Group();
    wifiGroup.position.set(-0.22, 1.05, 0.05);
    const wifiWaves = [];
    for (let i = 0; i < 3; i++) {
      const wave = new THREE.Mesh(
        new THREE.TorusGeometry(0.28 + i * 0.22, 0.024, 10, 32, Math.PI * 0.75),
        new THREE.MeshBasicMaterial({
          color: 0x128983,
          transparent: true,
          opacity: 0.75
        })
      );
      wave.rotation.z = Math.PI * 0.125;
      wave.rotation.x = Math.PI * 0.15;
      wifiWaves.push(wave);
      wifiGroup.add(wave);
    }
    root.add(wifiGroup);

    // ---------------- 4. SENSOR DHT22 ----------------
    const dhtGroup = new THREE.Group();
    dhtGroup.position.set(1.55, 0.78, -0.78);

    const dhtBody = createBox(0.84, 0.92, 0.44, 0xf2f4f0, 0, 0, 0, 0.55);
    const dhtTab = createBox(0.55, 0.2, 0.12, 0xe2e6e0, 0, 0.52, -0.14, 0.6);
    dhtGroup.add(dhtBody, dhtTab);

    // Grade frontal de ventilação do DHT22
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        dhtGroup.add(
          createBox(0.14, 0.1, 0.04, 0x3b4954, -0.2 + c * 0.2, -0.2 + r * 0.16, 0.225, 0.8)
        );
      }
    }
    // 4 pinos metálicos inferiores
    for (let p = 0; p < 4; p++) {
      dhtGroup.add(createBox(0.045, 0.36, 0.045, 0xcad2d6, -0.24 + p * 0.16, -0.58, 0, 0.3, 0.85));
    }
    root.add(dhtGroup);

    // ---------------- 5. MÓDULO RELÉ ----------------
    const relayGroup = new THREE.Group();
    relayGroup.position.set(1.52, 0.58, 0.86);

    const relayBoard = createBox(1.42, 0.12, 1.06, 0x11735b, 0, 0, 0, 0.5);
    const relayCube = createBox(0.82, 0.68, 0.68, 0x1e81b0, -0.15, 0.38, 0, 0.45);
    const terminalBlock = createBox(0.28, 0.34, 0.74, 0x26945d, 0.52, 0.21, 0, 0.5);
    const optoChip = createBox(0.22, 0.12, 0.32, 0x212930, -0.56, 0.12, -0.2, 0.6);
    const relayLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xff9f43,
        emissive: 0xe67e22,
        emissiveIntensity: 1.5
      })
    );
    relayLed.position.set(-0.56, 0.14, 0.3);
    relayGroup.add(relayBoard, relayCube, terminalBlock, optoChip, relayLed);

    // Pinos de entrada do relé (VCC, IN, GND)
    for (let p = 0; p < 3; p++) {
      relayGroup.add(createBox(0.05, 0.24, 0.05, 0xdcb44e, -0.56, -0.12, -0.16 + p * 0.16, 0.3, 0.8));
    }
    root.add(relayGroup);

    // ---------------- 6. FIOS JUMPER COLORIDOS ----------------
    const wiresGroup = new THREE.Group();
    // GPIO 4 -> DHT22 DATA (verde água)
    wiresGroup.add(createWire([[-0.5, 0.48, -0.47], [0.25, 0.92, -0.78], [1.47, 0.5, -0.78]], 0x128983));
    // 3V3 -> DHT22 VCC (vermelho)
    wiresGroup.add(createWire([[-0.94, 0.48, -0.47], [0.1, 0.78, -1.1], [1.31, 0.5, -0.78]], 0xd13b3b));
    // GND -> DHT22 GND (preto/cinza escuro)
    wiresGroup.add(createWire([[-0.72, 0.48, -0.47], [0.35, 0.66, -0.52], [1.79, 0.5, -0.78]], 0x2c3a47));
    // GPIO 26 -> Relé IN (laranja)
    wiresGroup.add(createWire([[-0.65, 0.48, 0.56], [0.15, 0.9, 0.86], [0.96, 0.56, 0.86]], 0xe06b3c));
    // 5V -> Relé VCC (vermelho)
    wiresGroup.add(createWire([[-1.15, 0.48, 0.56], [0.05, 0.76, 1.25], [0.96, 0.56, 0.7]], 0xd13b3b));
    // GND -> Relé GND (cinza escuro)
    wiresGroup.add(createWire([[-0.9, 0.48, 0.56], [0.22, 0.62, 1.05], [0.96, 0.56, 1.02]], 0x2c3a47));
    root.add(wiresGroup);

    // ---------------- 7. HOTSPOTS CLICÁVEIS ----------------
    const hotspotSpecs = [
      { id: 'esp32', pos: [-1.15, 1.25, 0.05] },
      { id: 'dht22', pos: [1.55, 1.65, -0.78] },
      { id: 'rele', pos: [1.52, 1.48, 0.86] },
      { id: 'protoboard', pos: [-0.2, 0.62, 1.55] },
      { id: 'wifi', pos: [-0.22, 1.78, 0.05] }
    ];

    const hotspots = [];
    let selectedId = 'esp32';

    hotspotSpecs.forEach((spec) => {
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshStandardMaterial({
          color: spec.id === selectedId ? 0xe06b3c : 0x0b5d69,
          emissive: spec.id === selectedId ? 0xe06b3c : 0x0b5d69,
          emissiveIntensity: 0.45
        })
      );
      marker.position.set(...spec.pos);
      marker.userData.partId = spec.id;
      hotspots.push(marker);
      root.add(marker);
    });

    function selectPart(partId, notify = true) {
      selectedId = partId;
      hotspots.forEach((m) => {
        const active = m.userData.partId === partId;
        m.material.color.setHex(active ? 0xe06b3c : 0x0b5d69);
        m.material.emissive.setHex(active ? 0xe06b3c : 0x0b5d69);
        m.material.emissiveIntensity = active ? 0.85 : 0.35;
      });
      base.forceRender();
      if (notify) onSelectPart(partId);
    }

    // Raycaster para clique nos hotspots 3D
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    base.renderer.domElement.addEventListener('pointerdown', (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    });

    base.renderer.domElement.addEventListener('pointerup', (e) => {
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (moved > 6) return; // Ignora quando o usuário apenas girou a cena
      const rect = base.renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, base.camera);
      const hits = raycaster.intersectObjects(hotspots, false);
      if (hits.length > 0) {
        selectPart(hits[0].object.userData.partId, true);
      }
    });

    // Posições normais e explodidas para interpolação suave
    const basePositions = {
      proto: new THREE.Vector3(0, 0, 0),
      esp: new THREE.Vector3(-1.15, 0.56, 0.05),
      dht: new THREE.Vector3(1.55, 0.78, -0.78),
      relay: new THREE.Vector3(1.52, 0.58, 0.86),
      wires: new THREE.Vector3(0, 0, 0),
      wifi: new THREE.Vector3(-0.22, 1.05, 0.05)
    };

    const explodedPositions = {
      proto: new THREE.Vector3(0, -0.45, 0),
      esp: new THREE.Vector3(-1.95, 1.45, 0.05),
      dht: new THREE.Vector3(2.25, 1.55, -1.25),
      relay: new THREE.Vector3(2.2, 1.35, 1.35),
      wires: new THREE.Vector3(0, 0.55, 0),
      wifi: new THREE.Vector3(-1.05, 2.2, 0.05)
    };

    let exploded = false;

    base.setAnimate((t) => {
      const s = t * 0.001;

      // LED do ESP32 piscando suavemente
      espLed.material.emissiveIntensity = 1.1 + Math.sin(s * 5.2) * 1.1;
      relayLed.material.emissiveIntensity = 0.8 + Math.cos(s * 3.0) * 0.5;

      // Ondas de Wi-Fi subindo e expandindo
      wifiWaves.forEach((wave, i) => {
        const phase = (s * 0.9 + i * 0.33) % 1;
        wave.position.y = phase * 0.65;
        wave.scale.setScalar(0.85 + phase * 0.55);
        wave.material.opacity = (1 - phase) * 0.78;
      });

      // Pulsação sutil no hotspot selecionado
      hotspots.forEach((m, i) => {
        const isSelected = m.userData.partId === selectedId;
        const scale = isSelected ? 1.2 + Math.sin(s * 4) * 0.14 : 0.95;
        m.scale.setScalar(scale);
        m.position.y = hotspotSpecs[i].pos[1] + Math.sin(s * 2.2 + i) * 0.04;
      });

      // Interpolação suave do modo explodido
      const target = exploded ? explodedPositions : basePositions;
      protoGroup.position.lerp(target.proto, 0.1);
      espGroup.position.lerp(target.esp, 0.1);
      dhtGroup.position.lerp(target.dht, 0.1);
      relayGroup.position.lerp(target.relay, 0.1);
      wiresGroup.position.lerp(target.wires, 0.1);
      wifiGroup.position.lerp(target.wifi, 0.1);
    });

    return {
      setPaused: base.setPaused,
      reset: base.reset,
      selectPart: (id) => selectPart(id, false),
      explode: () => {
        exploded = !exploded;
        base.forceRender();
        return exploded;
      }
    };
  } catch {
    return renderWebglFallback(
      host,
      'O protótipo conecta o sensor DHT22 (GPIO 4) e o módulo relé (GPIO 26) ao ESP32 em uma protoboard alimentada via USB.'
    );
  }
}
