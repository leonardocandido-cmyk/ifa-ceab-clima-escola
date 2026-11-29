/**
 * Painel das salas com dados simulados para demonstração.
 * Atualiza suavemente a cada 4 segundos e permite substituir a Sala 101
 * por medições reais quando um ESP32 é conectado.
 */

const initialRooms = [
  { name: 'Sala 101', temp: 24.4, humidity: 58 },
  { name: 'Sala 102', temp: 26.5, humidity: 54 },
  { name: 'Sala 103', temp: 22.8, humidity: 61 },
  { name: 'Sala 104', temp: 29.3, humidity: 49 },
  { name: 'Sala 105', temp: 25.1, humidity: 57 },
  { name: 'Sala 106', temp: 27.2, humidity: 52 },
  { name: 'Sala 107', temp: 23.6, humidity: 63 },
  { name: 'Sala 108', temp: 29.8, humidity: 46 },
  { name: 'Sala 109', temp: 24.9, humidity: 59 },
  { name: 'Sala 110', temp: 26.1, humidity: 55 }
];

const rooms = initialRooms.map((item) => ({
  name: item.name,
  temp: item.temp,
  humidity: item.humidity,
  air: item.temp >= 26,
  isLive: false,
  history: Array.from({ length: 12 }, (_, idx) =>
    Number((item.temp + Math.sin(idx * 0.6) * 0.7).toFixed(1))
  )
}));

let currentFilter = 'all';

function getCondition(temp) {
  if (temp >= 29) return 'hot';
  if (temp >= 26) return 'attention';
  return 'comfortable';
}

function getConditionLabel(condition) {
  if (condition === 'hot') return { icon: '♨', text: 'Quente' };
  if (condition === 'attention') return { icon: '⚠', text: 'Atenção' };
  return { icon: '✓', text: 'Confortável' };
}

function createSparklineSvg(history, condition) {
  const min = 18;
  const max = 34;
  const colorMap = {
    comfortable: '#178a52',
    attention: '#c78500',
    hot: '#c93838'
  };

  const points = history
    .map((val, idx) => {
      const x = (idx * 100) / Math.max(history.length - 1, 1);
      const clamped = Math.max(min, Math.min(max, val));
      const y = 26 - ((clamped - min) / (max - min)) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return `
    <svg class="sparkline" viewBox="0 0 100 30" role="img" aria-label="Tendência recente de temperatura">
      <polyline
        fill="none"
        stroke="${colorMap[condition]}"
        stroke-width="2.6"
        stroke-linecap="round"
        stroke-linejoin="round"
        points="${points}"
      />
    </svg>
  `;
}

export function initRoomsDashboard() {
  const grid = document.querySelector('#roomsGrid');
  const avgEl = document.querySelector('#averageTemp');
  const airCountEl = document.querySelector('#airCount');
  const comfortCountEl = document.querySelector('#comfortCount');
  const filterButtons = document.querySelectorAll('[data-filter]');

  function render() {
    const filtered = rooms.filter((room) => {
      if (currentFilter === 'all') return true;
      if (currentFilter === 'air') return room.air;
      return getCondition(room.temp) === currentFilter;
    });

    if (filtered.length === 0) {
      grid.innerHTML =
        '<p class="empty-filter">Nenhuma sala corresponde a este filtro no momento.</p>';
    } else {
      grid.innerHTML = filtered
        .map((room) => {
          const cond = getCondition(room.temp);
          const label = getConditionLabel(cond);
          const liveBadge = room.isLive ? '<span class="room-live-tag">AO VIVO</span>' : '';

          return `
            <article class="room-card ${cond}">
              <div class="room-head">
                <span class="room-name">${room.name}${liveBadge}</span>
                <span class="room-air ${room.air ? 'on' : ''}">
                  ${room.air ? '❄ Ar ligado' : '○ Ar desligado'}
                </span>
              </div>

              <div class="room-metrics">
                <span class="room-temp">${room.temp.toFixed(1).replace('.', ',')} °C</span>
                <span class="room-humidity">${room.humidity.toFixed(0)}% umid.</span>
              </div>

              <div class="room-badge ${cond}">
                <span aria-hidden="true">${label.icon}</span>
                <span>${label.text}</span>
              </div>

              ${createSparklineSvg(room.history, cond)}
            </article>
          `;
        })
        .join('');
    }

    const avg = rooms.reduce((sum, r) => sum + r.temp, 0) / rooms.length;
    const airOnTotal = rooms.filter((r) => r.air).length;
    const comfortTotal = rooms.filter((r) => getCondition(r.temp) === 'comfortable').length;

    avgEl.textContent = `${avg.toFixed(1).replace('.', ',')} °C`;
    airCountEl.textContent = `${airOnTotal} de ${rooms.length}`;
    comfortCountEl.textContent = `${comfortTotal} de ${rooms.length}`;
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      currentFilter = button.dataset.filter;
      filterButtons.forEach((btn) => btn.classList.toggle('active', btn === button));
      render();
    });
  });

  // Atualização suave a cada 4 segundos simulando o comportamento térmico com histerese
  setInterval(() => {
    rooms.forEach((room) => {
      if (room.isLive) return;

      const drift = room.air ? -0.35 : 0.22;
      const noise = (Math.random() - 0.48) * 0.7;
      room.temp = Math.max(19.5, Math.min(32.5, room.temp + drift + noise));
      room.humidity = Math.max(35, Math.min(82, room.humidity + (Math.random() - 0.5) * 2.5));

      // Regra de histerese: liga >= 26 °C, desliga <= 23 °C
      if (!room.air && room.temp >= 26) room.air = true;
      else if (room.air && room.temp <= 23) room.air = false;

      room.history.push(Number(room.temp.toFixed(1)));
      if (room.history.length > 12) room.history.shift();
    });
    render();
  }, 4000);

  render();

  return {
    setLive(data) {
      const target = rooms[0];
      target.isLive = true;
      target.name = data.sala || 'Sala 101';
      target.temp = Number(data.temperatura);
      target.humidity = Number(data.umidade);
      target.air = Boolean(data.ar_ligado);
      target.history.push(Number(target.temp.toFixed(1)));
      if (target.history.length > 12) target.history.shift();
      render();
    },
    fallback() {
      const target = rooms[0];
      target.isLive = false;
      target.name = 'Sala 101';
      render();
    }
  };
}
