import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Cria uma caixa simples posicionada na cena.
 */
function createBox(w, h, d, color, x = 0, y = 0, z = 0, roughness = 0.72) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness })
  );
  mesh.position.set(x, y, z);
  return mesh;
}

/**
 * Cena 3D da Sala de Aula:
 * - Carteiras e cadeiras escolares, mesa do professor, quadro verde
 * - Janelas, porta, ar-condicionado na parede e protótipo instalado
 * - Mudança visual conforme temperatura/umidade e estado do ar-condicionado
 */
export function createClassroomScene(host) {
  if (!host) {
    return { setPaused() {}, update() {} };
  }

  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(7.6, 5.8, 8.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.target.set(0, 1.4, -0.3);
    controls.update();

    // Iluminação com variação térmica sutil
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x45606e, 1.9);
    const sunLight = new THREE.DirectionalLight(0xffffff, 1.45);
    sunLight.position.set(6, 9, 5);
    scene.add(hemiLight, sunLight);

    const room = new THREE.Group();
    scene.add(room);

    // ---------------- ESTRUTURA DA SALA ----------------
    // Piso e rodapé
    room.add(createBox(10.2, 0.22, 7.6, 0xcab08e, 0, -0.11, 0, 0.85));

    // Parede dos fundos (quadro e ar-condicionado) e paredes laterais
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4ead9, roughness: 0.85 });
    const makeWall = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z);
      room.add(m);
      return m;
    };
    makeWall(10.2, 4.1, 0.18, 0, 2.05, -3.7);
    makeWall(0.18, 4.1, 7.6, -5.0, 2.05, 0);
    makeWall(0.18, 4.1, 7.6, 5.0, 2.05, 0);

    // Quadro verde com moldura de madeira e apagador
    room.add(createBox(3.7, 1.55, 0.06, 0x8a5b36, -0.5, 2.05, -3.58));
    room.add(createBox(3.5, 1.35, 0.08, 0x154f44, -0.5, 2.05, -3.56, 0.9));
    room.add(createBox(3.5, 0.07, 0.16, 0x8a5b36, -0.5, 1.32, -3.48));
    room.add(createBox(0.22, 0.06, 0.08, 0xebeff2, -1.2, 1.38, -3.46));

    // Porta na parede esquerda
    room.add(createBox(0.1, 2.75, 1.35, 0x7b4c2d, -4.88, 1.38, 1.4));
    room.add(createBox(0.13, 0.08, 0.16, 0xd8b95b, -4.83, 1.32, 0.88, 0.3));

    // Duas janelas na parede direita
    [-1.4, 1.4].forEach((zPos) => {
      room.add(createBox(0.1, 1.65, 1.85, 0x6c7c85, 4.88, 2.2, zPos));
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 1.45, 1.65),
        new THREE.MeshStandardMaterial({
          color: 0xa4dff0,
          roughness: 0.2,
          transparent: true,
          opacity: 0.82
        })
      );
      glass.position.set(4.88, 2.2, zPos);
      room.add(glass);
    });

    // ---------------- CARTEIRAS E MESA DO PROFESSOR ----------------
    const addDeskAndChair = (x, z) => {
      const desk = new THREE.Group();
      desk.position.set(x, 0, z);
      // Tampo da carteira
      desk.add(createBox(1.18, 0.08, 0.72, 0xb88456, 0, 0.88, 0, 0.65));
      // Estrutura metálica
      desk.add(createBox(0.06, 0.86, 0.06, 0x454f57, -0.5, 0.43, -0.28));
      desk.add(createBox(0.06, 0.86, 0.06, 0x454f57, 0.5, 0.43, -0.28));
      desk.add(createBox(0.06, 0.86, 0.06, 0x454f57, -0.5, 0.43, 0.28));
      desk.add(createBox(0.06, 0.86, 0.06, 0x454f57, 0.5, 0.43, 0.28));
      // Cadeira
      desk.add(createBox(0.56, 0.06, 0.52, 0x246775, 0, 0.54, 0.56));
      desk.add(createBox(0.56, 0.44, 0.06, 0x246775, 0, 0.84, 0.8));
      desk.add(createBox(0.05, 0.54, 0.05, 0x454f57, -0.22, 0.27, 0.76));
      desk.add(createBox(0.05, 0.54, 0.05, 0x454f57, 0.22, 0.27, 0.76));
      room.add(desk);
    };

    // 3 colunas x 2 fileiras de carteiras
    [-2.7, 0, 2.7].forEach((x) => {
      [-0.4, 1.75].forEach((z) => addDeskAndChair(x, z));
    });

    // Mesa do professor próxima ao quadro
    room.add(createBox(1.55, 0.08, 0.82, 0x9c6b42, -3.2, 0.92, -2.35));
    room.add(createBox(0.08, 0.9, 0.72, 0x46525c, -3.9, 0.45, -2.35));
    room.add(createBox(0.08, 0.9, 0.72, 0x46525c, -2.5, 0.45, -2.35));

    // ---------------- PROTÓTIPO INSTALADO NA PAREDE ----------------
    const protoCase = createBox(0.42, 0.52, 0.14, 0xffffff, 1.85, 1.85, -3.55, 0.4);
    const protoVent = createBox(0.24, 0.16, 0.04, 0x394b56, 1.85, 1.95, -3.47);
    const protoLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0x2be67b,
        emissive: 0x1ac765,
        emissiveIntensity: 1.6
      })
    );
    protoLed.position.set(1.85, 1.72, -3.46);
    room.add(protoCase, protoVent, protoLed);

    // ---------------- APARELHO DE AR-CONDICIONADO ----------------
    const acGroup = new THREE.Group();
    acGroup.position.set(2.9, 3.35, -3.32);

    const acBody = createBox(2.25, 0.58, 0.52, 0xf8faf9, 0, 0, 0, 0.35);
    const acVent = createBox(1.95, 0.14, 0.08, 0x2c3b44, 0, -0.2, 0.23);
    const acLouver = createBox(1.95, 0.04, 0.16, 0xe4ecee, 0, -0.26, 0.25);
    const acLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.07, 0.03),
      new THREE.MeshStandardMaterial({
        color: 0xa43838,
        emissive: 0x6e1f1f,
        emissiveIntensity: 0.9
      })
    );
    acLed.position.set(0.78, 0.08, 0.265);
    acGroup.add(acBody, acVent, acLouver, acLed);
    room.add(acGroup);

    // ---------------- PARTÍCULAS DE AR FRIO ----------------
    const particlesGroup = new THREE.Group();
    const particleOffsets = [];
    for (let i = 0; i < 36; i++) {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0x8ae8ff,
          transparent: true,
          opacity: 0.72
        })
      );
      particleOffsets.push({
        xBase: 2.05 + (i % 9) * 0.21,
        phase: (i / 36) * Math.PI * 2,
        speed: 0.7 + (i % 5) * 0.14
      });
      particlesGroup.add(p);
    }
    particlesGroup.visible = false;
    room.add(particlesGroup);

    // Estado de animação e cores térmicas
    let paused = false;
    let visible = true;
    let needsRender = true;
    let airOn = false;
    const targetBg = new THREE.Color(0xd7ecef);
    const currentBg = new THREE.Color(0xd7ecef);
    const targetWall = new THREE.Color(0xf4ead9);
    scene.background = currentBg;

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      needsRender = true;
    };

    new ResizeObserver(resize).observe(host);
    resize();

    new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) needsRender = true;
      },
      { threshold: 0.05 }
    ).observe(host);

    controls.addEventListener('change', () => {
      needsRender = true;
    });

    // Navegação por teclado para acessibilidade
    host.addEventListener('keydown', (event) => {
      const step = 0.28;
      let handled = true;
      if (event.key === 'ArrowLeft') controls.target.x -= step;
      else if (event.key === 'ArrowRight') controls.target.x += step;
      else if (event.key === 'ArrowUp') camera.position.y = Math.min(10, camera.position.y + step);
      else if (event.key === 'ArrowDown') camera.position.y = Math.max(1.5, camera.position.y - step);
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
      const s = timeMs * 0.001;

      if (!paused) {
        // LED do protótipo pisca indicando medição contínua
        protoLed.material.emissiveIntensity = 1.0 + Math.sin(s * 4.8) * 0.9;

        // Transição suave das cores do ambiente (quente <-> agradável)
        currentBg.lerp(targetBg, 0.06);
        wallMat.color.lerp(targetWall, 0.06);

        // Movimento da aleta do ar-condicionado
        const targetAngle = airOn ? 0.58 : 0.02;
        acLouver.rotation.x += (targetAngle - acLouver.rotation.x) * 0.12;

        // Fluxo descendente de ar frio quando o aparelho está ligado
        if (airOn) {
          particlesGroup.children.forEach((p, idx) => {
            const info = particleOffsets[idx];
            const prog = (s * info.speed + info.phase) % 1;
            p.position.x = info.xBase + Math.sin(s * 2 + idx) * 0.09;
            p.position.y = 3.05 - prog * 2.15;
            p.position.z = -3.0 + prog * 3.1;
            p.material.opacity = Math.sin(prog * Math.PI) * 0.78;
          });
        }
        needsRender = true;
      }

      if (controls.update() || needsRender) {
        renderer.render(scene, camera);
        needsRender = false;
      }
    });

    return {
      setPaused(value) {
        paused = Boolean(value);
        needsRender = true;
      },
      update(temperature, _humidity, isAirOn) {
        airOn = Boolean(isAirOn);
        particlesGroup.visible = airOn;

        // LED verde quando ligado, vermelho escuro quando desligado
        acLed.material.color.setHex(airOn ? 0x2de07f : 0xa43838);
        acLed.material.emissive.setHex(airOn ? 0x19bd63 : 0x6e1f1f);
        acLed.material.emissiveIntensity = airOn ? 1.8 : 0.7;

        // Cor ambiente: quente quando >= 26 °C e ar ainda desligado, ou muito quente; fresco quando confortável/resfriando
        if (airOn) {
          targetBg.setHex(0xcfeef2);
          targetWall.setHex(0xeef6f7);
        } else if (temperature >= 26) {
          targetBg.setHex(0xf9c7a4);
          targetWall.setHex(0xfbe5d2);
        } else if (temperature >= 24.5) {
          targetBg.setHex(0xf3dfc8);
          targetWall.setHex(0xf7eee1);
        } else {
          targetBg.setHex(0xd9eff0);
          targetWall.setHex(0xf4ead9);
        }

        needsRender = true;
      }
    };
  } catch {
    host.innerHTML =
      '<div class="webgl-fallback"><strong>Visualização 3D indisponível neste dispositivo.</strong><p>Você pode continuar testando a regra de temperatura e histerese pelos controles deslizantes ao lado.</p></div>';
    return { setPaused() {}, update() {} };
  }
}
