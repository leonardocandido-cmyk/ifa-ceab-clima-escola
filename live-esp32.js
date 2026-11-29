/**
 * Integração opcional com o ESP32 real na rede Wi-Fi local.
 * Rotas esperadas no ESP32:
 * - GET http://<IP>/dados
 * - GET http://<IP>/modo?auto=1 (ou auto=0)
 * - GET http://<IP>/ar?estado=1 (ou estado=0, apenas no modo manual)
 */

export function initEsp32Connection(dashboard) {
  const ipInput = document.querySelector('#espIp');
  const connectBtn = document.querySelector('#connectEsp');
  const disconnectBtn = document.querySelector('#disconnectEsp');
  const statusEl = document.querySelector('#connectionStatus');
  const remoteBox = document.querySelector('#espRemoteControls');
  const toggleModeBtn = document.querySelector('#toggleAutoMode');
  const toggleAirBtn = document.querySelector('#toggleManualAir');

  let pollTimer = null;
  let activeIp = '';
  let lastData = null;

  function setConnectionStatus(connected, message) {
    statusEl.className = `connection-status ${connected ? 'connected' : 'disconnected'}`;
    statusEl.innerHTML = `<span aria-hidden="true">●</span> ${
      connected ? 'Conectado' : 'Desconectado'
    } — ${message}`;
    disconnectBtn.hidden = !connected;
    remoteBox.hidden = !connected;
  }

  function updateRemoteButtons(data) {
    lastData = data;
    const isAuto = data.modo !== 'manual';
    toggleModeBtn.textContent = `Modo: ${isAuto ? 'Automático' : 'Manual'}`;
    toggleAirBtn.disabled = isAuto;
    toggleAirBtn.textContent = isAuto
      ? 'Controle manual (mude o modo)'
      : data.ar_ligado
      ? 'Desligar ar manualmente'
      : 'Ligar ar manualmente';
  }

  async function requestJson(url) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        cache: 'no-store'
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async function pollEsp32() {
    if (!activeIp) return;
    try {
      const data = await requestJson(`http://${activeIp}/dados`);
      if (data.erro || data.temperatura === null || Number.isNaN(Number(data.temperatura))) {
        throw new Error('Leitura do sensor indisponível');
      }
      dashboard.setLive(data);
      updateRemoteButtons(data);
      setConnectionStatus(
        true,
        `${data.sala || 'Sala 101'} recebendo leituras reais de ${activeIp}.`
      );
    } catch {
      stopPolling(false);
      dashboard.fallback();
      setConnectionStatus(
        false,
        'falha ou tempo esgotado na conexão; a Sala 101 voltou aos dados simulados.'
      );
    }
  }

  function stopPolling(updateMsg = true) {
    clearInterval(pollTimer);
    pollTimer = null;
    activeIp = '';
    if (updateMsg) {
      dashboard.fallback();
      setConnectionStatus(false, 'Sala 101 exibindo dados simulados.');
    }
  }

  connectBtn.addEventListener('click', () => {
    const cleaned = ipInput.value
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/.*$/, '');

    if (!cleaned) {
      setConnectionStatus(false, 'informe o endereço IP exibido no Monitor Serial.');
      ipInput.focus();
      return;
    }

    clearInterval(pollTimer);
    activeIp = cleaned;
    setConnectionStatus(false, `tentando conectar em ${activeIp}...`);
    pollEsp32();
    pollTimer = setInterval(pollEsp32, 5000);
  });

  disconnectBtn.addEventListener('click', () => {
    stopPolling(true);
  });

  toggleModeBtn.addEventListener('click', async () => {
    if (!activeIp || !lastData) return;
    const nextAuto = lastData.modo === 'manual' ? 1 : 0;
    try {
      const data = await requestJson(`http://${activeIp}/modo?auto=${nextAuto}`);
      dashboard.setLive(data);
      updateRemoteButtons(data);
    } catch {
      stopPolling(false);
      dashboard.fallback();
      setConnectionStatus(false, 'perda de conexão ao alternar o modo.');
    }
  });

  toggleAirBtn.addEventListener('click', async () => {
    if (!activeIp || !lastData || lastData.modo !== 'manual') return;
    const nextState = lastData.ar_ligado ? 0 : 1;
    try {
      const data = await requestJson(`http://${activeIp}/ar?estado=${nextState}`);
      dashboard.setLive(data);
      updateRemoteButtons(data);
    } catch {
      stopPolling(false);
      dashboard.fallback();
      setConnectionStatus(false, 'perda de conexão ao enviar comando do ar.');
    }
  });
}
