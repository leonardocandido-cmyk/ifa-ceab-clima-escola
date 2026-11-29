import { createHeroScene, createPrototypeScene } from './scene-prototype.js';
import { createClassroomScene } from './scene-classroom.js';
import { initRoomsDashboard } from './rooms-dashboard.js';
import { initEsp32Connection } from './live-esp32.js';

/**
 * Código exato do ESP32 exibido na seção "Código do protótipo"
 * e copiado pelo botão "Copiar código".
 */
const espCode = `/*
  Monitoramento de temperatura e umidade com controle automático
  de ar-condicionado - ESP32 + DHT22 + módulo relé
  Projeto IFA - Colégio Arnaldo Busato
*/
#include <WiFi.h>
#include <WebServer.h>
#include <DHT.h>

// ---------- CONFIGURAÇÕES ----------
const char* WIFI_SSID  = "NOME_DA_REDE";
const char* WIFI_SENHA = "SENHA_DA_REDE";
const char* NOME_SALA  = "Sala 101";

#define PINO_DHT   4        // pino de dados do DHT22
#define TIPO_DHT   DHT22
#define PINO_RELE  26       // pino de sinal do módulo relé
const bool RELE_ATIVO_EM_LOW = false;  // coloque true se o seu relé liga com nível baixo

const float TEMP_LIGAR    = 26.0;   // liga o ar acima deste valor (°C)
const float TEMP_DESLIGAR = 23.0;   // desliga o ar abaixo deste valor (°C)
const unsigned long TEMPO_MIN_TROCA   = 180000UL; // 3 min entre trocas
const unsigned long INTERVALO_LEITURA = 5000UL;   // leitura a cada 5 s

// ---------- VARIÁVEIS ----------
DHT dht(PINO_DHT, TIPO_DHT);
WebServer servidor(80);

float temperatura = NAN;
float umidade = NAN;
bool arLigado = false;
bool modoAutomatico = true;
unsigned long ultimaLeitura = 0;
unsigned long ultimaTroca = 0;
bool houveTroca = false;

// ---------- FUNÇÕES ----------
void aplicarRele(bool ligar) {
  bool nivel = RELE_ATIVO_EM_LOW ? !ligar : ligar;
  digitalWrite(PINO_RELE, nivel ? HIGH : LOW);
  arLigado = ligar;
  ultimaTroca = millis();
  houveTroca = true;
  Serial.println(ligar ? "Ar-condicionado LIGADO" : "Ar-condicionado DESLIGADO");
}

bool podeTrocar() {
  return !houveTroca || (millis() - ultimaTroca >= TEMPO_MIN_TROCA);
}

void lerSensor() {
  float t = dht.readTemperature();
  float u = dht.readHumidity();
  if (isnan(t) || isnan(u)) {
    Serial.println("Erro ao ler o DHT22");
    temperatura = NAN;
    umidade = NAN;
    return;
  }
  temperatura = t;
  umidade = u;
  Serial.printf("Temperatura: %.1f C | Umidade: %.1f %%\\n", t, u);
}

void controleAutomatico() {
  if (!modoAutomatico || isnan(temperatura) || !podeTrocar()) return;
  if (!arLigado && temperatura >= TEMP_LIGAR)      aplicarRele(true);
  else if (arLigado && temperatura <= TEMP_DESLIGAR) aplicarRele(false);
}

void enviarCabecalhos() {
  // permite que a página do site leia os dados do ESP32
  servidor.sendHeader("Access-Control-Allow-Origin", "*");
  servidor.sendHeader("Cache-Control", "no-store");
}

void rotaDados() {
  enviarCabecalhos();
  bool erro = isnan(temperatura) || isnan(umidade);
  String json = "{";
  json += "\\"sala\\":\\"" + String(NOME_SALA) + "\\",";
  json += "\\"temperatura\\":" + (erro ? String("null") : String(temperatura, 1)) + ",";
  json += "\\"umidade\\":" + (erro ? String("null") : String(umidade, 1)) + ",";
  json += "\\"ar_ligado\\":" + String(arLigado ? "true" : "false") + ",";
  json += "\\"modo\\":\\"" + String(modoAutomatico ? "automatico" : "manual") + "\\",";
  json += "\\"erro\\":" + String(erro ? "true" : "false");
  json += "}";
  servidor.send(200, "application/json", json);
}

void rotaModo() {
  enviarCabecalhos();
  if (servidor.hasArg("auto")) modoAutomatico = servidor.arg("auto") == "1";
  rotaDados();
}

void rotaAr() {
  enviarCabecalhos();
  if (!modoAutomatico && servidor.hasArg("estado")) {
    aplicarRele(servidor.arg("estado") == "1");
  }
  rotaDados();
}

void conectarWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_SENHA);
  Serial.print("Conectando ao Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("Conectado! IP: ");
  Serial.println(WiFi.localIP());
}

// ---------- PROGRAMA PRINCIPAL ----------
void setup() {
  Serial.begin(115200);
  pinMode(PINO_RELE, OUTPUT);
  digitalWrite(PINO_RELE, RELE_ATIVO_EM_LOW ? HIGH : LOW); // começa desligado
  dht.begin();
  conectarWiFi();

  servidor.on("/dados", rotaDados);
  servidor.on("/modo", rotaModo);
  servidor.on("/ar", rotaAr);
  servidor.begin();
  lerSensor();
}

void loop() {
  servidor.handleClient();

  if (WiFi.status() != WL_CONNECTED) {
    WiFi.reconnect();
    delay(1000);
  }

  if (millis() - ultimaLeitura >= INTERVALO_LEITURA) {
    ultimaLeitura = millis();
    lerSensor();
    controleAutomatico();
  }
}`;

/**
 * Realce de sintaxe simples e seguro em HTML para código C++ do ESP32.
 */
function highlightCpp(source) {
  const escaped = source
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const tokenRegex =
    /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|^\s*#(?:include|define)[^\n]*|\b(?:const|bool|float|unsigned|long|void|if|else|return|while|true|false|String|NAN|HIGH|LOW|OUTPUT)\b|\b\d+(?:\.\d+)?(?:UL)?\b)/gm;

  return escaped.replace(tokenRegex, (match) => {
    if (match.startsWith('/*') || match.startsWith('//')) {
      return `<span class="tok-comment">${match}</span>`;
    }
    if (match.trimStart().startsWith('#')) {
      return `<span class="tok-prep">${match}</span>`;
    }
    if (match.startsWith('"')) {
      return `<span class="tok-string">${match}</span>`;
    }
    if (/^\d/.test(match)) {
      return `<span class="tok-number">${match}</span>`;
    }
    return `<span class="tok-keyword">${match}</span>`;
  });
}

// Exibe código destacado e configura botão de cópia
document.querySelector('#espCode').innerHTML = highlightCpp(espCode);

const copyBtn = document.querySelector('#copyCode');
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(espCode);
    copyBtn.textContent = 'Código copiado!';
  } catch {
    copyBtn.textContent = 'Selecione e copie manualmente';
  }
  setTimeout(() => {
    copyBtn.textContent = 'Copiar código';
  }, 1800);
});

// Barra de progresso de rolagem e destaque da barra flutuante
const scrollProgressBar = document.querySelector('#scrollProgressBar');
const navbar = document.querySelector('#navbar');

window.addEventListener(
  'scroll',
  () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    if (scrollProgressBar && maxScroll > 0) {
      scrollProgressBar.style.width = `${(scrollTop / maxScroll) * 100}%`;
    }
    if (navbar) {
      navbar.classList.toggle('scrolled', scrollTop > 40);
    }
  },
  { passive: true }
);

// Menu hambúrguer e overlay móvel (seguindo o padrão do projeto anterior)
const hamburgerBtn = document.querySelector('#hamburgerBtn');
const mobileMenuOverlay = document.querySelector('#mobileMenuOverlay');
const mobileLinks = document.querySelectorAll('.mobile-nav-link, .mobile-menu-cta');

function openMobileMenu() {
  if (!hamburgerBtn || !mobileMenuOverlay) return;
  hamburgerBtn.classList.add('is-open');
  mobileMenuOverlay.classList.add('is-open');
  hamburgerBtn.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
}

function closeMobileMenu() {
  if (!hamburgerBtn || !mobileMenuOverlay) return;
  hamburgerBtn.classList.remove('is-open');
  mobileMenuOverlay.classList.remove('is-open');
  hamburgerBtn.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

if (hamburgerBtn) {
  hamburgerBtn.addEventListener('click', () => {
    if (hamburgerBtn.classList.contains('is-open')) closeMobileMenu();
    else openMobileMenu();
  });
}

if (mobileMenuOverlay) {
  mobileMenuOverlay.addEventListener('click', (event) => {
    if (event.target === mobileMenuOverlay) closeMobileMenu();
  });
}

mobileLinks.forEach((link) => {
  link.addEventListener('click', closeMobileMenu);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMobileMenu();
});

// Descrições simples dos hotspots do protótipo 3D
const partDetails = {
  esp32: {
    title: 'ESP32 (cérebro do projeto)',
    text: 'Microcontrolador (pequeno computador programável) com Wi‑Fi embutido. Lê o sensor pelo pino GPIO 4, aplica a regra de histerese e envia o comando pelo GPIO 26.'
  },
  dht22: {
    title: 'Sensor DHT22 (temperatura e umidade)',
    text: 'Mede a temperatura em °C e a umidade relativa do ar em %. Envia leituras digitais precisas para o ESP32 a cada 5 segundos.'
  },
  rele: {
    title: 'Módulo relé (interruptor elétrico)',
    text: 'Recebe o sinal do ESP32 e fecha ou abre o circuito de comando (contato seco/termostato) do ar-condicionado com isolamento.'
  },
  protoboard: {
    title: 'Protoboard e fios jumpers',
    text: 'Placa de ensaio sem solda usada para testar todas as conexões elétricas (3,3 V, 5 V, GND e sinais) com segurança durante as aulas.'
  },
  wifi: {
    title: 'Antena e transmissão Wi‑Fi',
    text: 'A antena na ponta da placa ESP32 publica o servidor web local (/dados) na rede Wi‑Fi da escola, sem precisar de internet externa.'
  }
};

const hotspotTitleEl = document.querySelector('#hotspotTitle');
const hotspotTextEl = document.querySelector('#hotspotText');
const hotspotButtons = document.querySelectorAll('.hotspot-btn');

function updateHotspotUI(partId, syncScene = true) {
  const info = partDetails[partId];
  if (!info) return;
  hotspotTitleEl.textContent = info.title;
  hotspotTextEl.textContent = info.text;
  hotspotButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.part === partId);
  });
  if (syncScene && prototypeScene) {
    prototypeScene.selectPart(partId);
  }
}

// Inicialização das cenas 3D WebGL
const heroScene = createHeroScene(document.querySelector('#heroScene'));
const prototypeScene = createPrototypeScene(document.querySelector('#prototypeScene'), (partId) => {
  updateHotspotUI(partId, false);
});
const classroomScene = createClassroomScene(document.querySelector('#classroomScene'));

hotspotButtons.forEach((btn) => {
  btn.addEventListener('click', () => updateHotspotUI(btn.dataset.part, true));
});

// Modo explodido e reiniciar visão do protótipo 3D
const explodeButton = document.querySelector('#explodeButton');
explodeButton.addEventListener('click', () => {
  const isExploded = prototypeScene.explode();
  explodeButton.setAttribute('aria-pressed', String(isExploded));
  explodeButton.textContent = isExploded ? 'Juntar componentes' : 'Ativar modo explodido';
});

document.querySelector('#resetPrototype').addEventListener('click', () => {
  prototypeScene.reset();
});

// Controle global de animações + respeito a prefers-reduced-motion
const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionToggle = document.querySelector('#motionToggle');
const motionToggleMobile = document.querySelector('#motionToggleMobile');
let animationsPaused = motionMedia.matches;

function applyMotionState(paused) {
  animationsPaused = paused;
  document.body.classList.toggle('reduced-motion', paused);
  heroScene.setPaused(paused);
  prototypeScene.setPaused(paused);
  classroomScene.setPaused(paused);
  const label = paused ? 'Retomar animações' : 'Pausar animações';
  [motionToggle, motionToggleMobile].forEach((btn) => {
    if (!btn) return;
    btn.textContent = label;
    btn.setAttribute('aria-pressed', String(paused));
  });
}

applyMotionState(animationsPaused);
motionToggle.addEventListener('click', () => applyMotionState(!animationsPaused));
if (motionToggleMobile) {
  motionToggleMobile.addEventListener('click', () => applyMotionState(!animationsPaused));
}

// Simulação da Sala 3D e regra visual de histerese
const tempSlider = document.querySelector('#temperature');
const humiditySlider = document.querySelector('#humidity');
const tempOut = document.querySelector('#temperatureOut');
const humidityOut = document.querySelector('#humidityOut');
const tempValueEl = document.querySelector('#tempValue');
const humidityValueEl = document.querySelector('#humidityValue');
const airStatusEl = document.querySelector('#airStatus');
const hysteresisMarker = document.querySelector('#hysteresisMarker');
const hysteresisStateText = document.querySelector('#hysteresisStateText');
const hysteresisExplain = document.querySelector('#hysteresisExplain');

let classroomAirOn = false;

function updateClassroomState() {
  const temp = Number(tempSlider.value);
  const humidity = Number(humiditySlider.value);

  // Regra de histerese idêntica ao código do ESP32
  if (!classroomAirOn && temp >= 26) {
    classroomAirOn = true;
  } else if (classroomAirOn && temp <= 23) {
    classroomAirOn = false;
  }

  const formattedTemp = temp.toFixed(1).replace('.', ',');
  tempOut.textContent = formattedTemp;
  humidityOut.textContent = String(humidity);
  tempValueEl.textContent = `${formattedTemp} °C`;
  humidityValueEl.textContent = `${humidity}%`;

  airStatusEl.className = `ac-status ${classroomAirOn ? 'on' : 'off'}`;
  airStatusEl.innerHTML = `<span class="status-icon" aria-hidden="true">${
    classroomAirOn ? '❄' : '○'
  }</span><span>Ar-condicionado: <strong>${
    classroomAirOn ? 'LIGADO' : 'DESLIGADO'
  }</strong></span>`;

  // Posição do marcador na faixa de 18 a 40 °C
  const percent = ((temp - 18) / (40 - 18)) * 100;
  hysteresisMarker.style.left = `${Math.max(0, Math.min(100, percent)).toFixed(1)}%`;

  if (temp >= 26) {
    hysteresisStateText.textContent = 'Acima de 26 °C (liga)';
    hysteresisExplain.textContent =
      'A sala atingiu ou passou de 26 °C: o ESP32 aciona o relé para ligar o ar-condicionado.';
  } else if (temp <= 23) {
    hysteresisStateText.textContent = 'Abaixo de 23 °C (desliga)';
    hysteresisExplain.textContent =
      'A sala atingiu 23 °C ou menos: o ambiente está fresco e o sistema desliga o aparelho para economizar energia.';
  } else {
    hysteresisStateText.textContent = 'Faixa de histerese (23–26 °C)';
    hysteresisExplain.textContent = classroomAirOn
      ? 'Mesmo abaixo de 26 °C, o ar continua ligado até chegar em 23 °C. Essa margem evita liga/desliga repetido.'
      : 'Mesmo acima de 23 °C, o ar segue desligado até chegar em 26 °C. Isso protege o compressor.';
  }

  classroomScene.update(temp, humidity, classroomAirOn);
}

tempSlider.addEventListener('input', updateClassroomState);
humiditySlider.addEventListener('input', updateClassroomState);
updateClassroomState();

// Botão "Simular um dia de aula"
const daySimBtn = document.querySelector('#daySimulation');
const simClockBadge = document.querySelector('#simClockBadge');
const simTimeEl = document.querySelector('#simTime');
let daySimTimer = null;

function stopDaySimulation() {
  clearInterval(daySimTimer);
  daySimTimer = null;
  daySimBtn.textContent = 'Simular um dia de aula';
}

daySimBtn.addEventListener('click', () => {
  if (daySimTimer) {
    stopDaySimulation();
    return;
  }

  // Curva de aula das 07:30 às 17:30
  let step = 0;
  const totalSteps = 40;
  simClockBadge.hidden = false;
  daySimBtn.textContent = 'Parar simulação do dia';

  daySimTimer = setInterval(() => {
    const progress = step / totalSteps;
    const minutesFromStart = Math.round(progress * 600); // 10 horas letivas
    const hour = 7 + Math.floor((30 + minutesFromStart) / 60);
    const minute = (30 + minutesFromStart) % 60;
    simTimeEl.textContent = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

    // Manhã fresca -> pico quente -> resfriamento -> subida leve à tarde
    const baseTemp = 21.5 + 8.5 * Math.sin(progress * Math.PI) + (classroomAirOn ? -2.2 : 0.6);
    const clampedTemp = Math.round(Math.max(19, Math.min(34, baseTemp)) * 2) / 2;
    const simHumidity = Math.round(64 - 14 * Math.sin(progress * Math.PI));

    tempSlider.value = clampedTemp;
    humiditySlider.value = simHumidity;
    updateClassroomState();

    step += 1;
    if (step > totalSteps) {
      stopDaySimulation();
    }
  }, 320);
});

// Se o usuário mover os sliders manualmente durante a simulação, interrompe o ciclo automático
tempSlider.addEventListener('pointerdown', stopDaySimulation);
humiditySlider.addEventListener('pointerdown', stopDaySimulation);

// Inicializa o painel das salas e a conexão opcional ao ESP32 real
const dashboard = initRoomsDashboard();
initEsp32Connection(dashboard);
