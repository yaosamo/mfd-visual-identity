const NS = 'http://www.w3.org/2000/svg';

const app = document.querySelector('#app');

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

function htmlEl(tag, attrs = {}) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

function addText(parent, attrs, text, cls = '') {
  const t = svgEl('text', attrs);
  if (cls) t.setAttribute('class', cls);
  t.textContent = text;
  parent.appendChild(t);
  return t;
}

function createWidget(id) {
  const root = htmlEl('section', { class: 'widget', id });
  const screen = htmlEl('div', { class: 'screen' });
  const svg = svgEl('svg', { class: 'widget-svg', viewBox: '0 0 420 420' });
  const scan = htmlEl('div', { class: 'scanlines' });
  const vignette = htmlEl('div', { class: 'vignette' });

  root.appendChild(screen);
  screen.appendChild(svg);
  screen.appendChild(scan);
  screen.appendChild(vignette);

  return { root, screen, svg };
}

function buildEngineWidget() {
  const { root, svg } = createWidget('engine-widget');
  const g = svgEl('g', { class: 'sym' });
  svg.appendChild(g);

  const rows = [
    {
      label: 'TAS:',
      col: 'L',
      disabled: false,
      value: 356,
      next: (v) => Math.max(220, Math.min(480, v + (Math.random() - 0.5) * 8)),
      fmt: (v) => `${Math.round(v)}`.padStart(3, '0')
    },
    {
      label: 'CAS:',
      col: 'L',
      disabled: false,
      value: 332,
      next: (v) => Math.max(200, Math.min(430, v + (Math.random() - 0.5) * 7)),
      fmt: (v) => `${Math.round(v)}`.padStart(3, '0')
    },
    {
      label: 'MACH:',
      col: 'L',
      disabled: false,
      value: 0.82,
      next: (v) => Math.max(0.4, Math.min(1.2, v + (Math.random() - 0.5) * 0.03)),
      fmt: (v) => v.toFixed(2)
    },
    {
      label: 'GS:',
      col: 'L',
      disabled: false,
      value: 362,
      next: (v) => Math.max(200, Math.min(500, v + (Math.random() - 0.5) * 10)),
      fmt: (v) => `${Math.round(v)}`.padStart(3, '0')
    },
    {
      label: 'ALT:',
      col: 'R',
      disabled: false,
      value: 15141,
      next: (v) => Math.max(12000, Math.min(19999, v + (Math.random() - 0.5) * 90)),
      fmt: (v) => `${Math.round(v)}`.padStart(5, '0')
    },
    {
      label: 'V/S:',
      col: 'R',
      disabled: false,
      value: 820,
      next: (v) => Math.max(-2200, Math.min(2200, v + (Math.random() - 0.5) * 140)),
      fmt: (v) => `${Math.round(v) >= 0 ? '+' : ''}${Math.round(v)}`
    },
    {
      label: 'AOA:',
      col: 'R',
      disabled: false,
      value: 4.8,
      next: (v) => Math.max(-2, Math.min(15, v + (Math.random() - 0.5) * 0.45)),
      fmt: (v) => v.toFixed(1)
    },
    { label: 'EGT:', col: 'R', disabled: true, value: 'OFF', next: (v) => v, fmt: (v) => v }
  ];

  const groups = [];
  const liveRows = [];
  rows.forEach((row, i) => {
    const r = i % 4;
    const xBase = row.col === 'L' ? 30 : 224;
    const y = 88 + r * 24;

    const rowG = svgEl('g', { class: `metric-row${row.disabled ? ' disabled' : ''}` });
    rowG.appendChild(svgEl('rect', { x: xBase - 6, y: y - 16, width: 168, height: 22 }));
    addText(rowG, { x: xBase + 70, y, 'text-anchor': 'end' }, row.label, 'small');
    const valueNode = addText(
      rowG,
      { x: xBase + 82, y, 'text-anchor': 'start' },
      row.fmt(row.value),
      'std num value'
    );

    g.appendChild(rowG);
    groups.push(rowG);
    liveRows.push({ row, rowG, valueNode });
  });

  addText(g, { x: 210, y: 384, 'text-anchor': 'middle' }, 'MENU', 'menu');

  groups.forEach((rowG) => {
    rowG.addEventListener('click', () => {
      groups.forEach((n) => n.classList.remove('selected'));
      if (!rowG.classList.contains('disabled')) rowG.classList.add('selected');
    });
  });

  const activeRows = liveRows.filter((item) => !item.row.disabled);
  let sweepGeneration = 0;
  function runSweep() {
    sweepGeneration += 1;
    const gen = sweepGeneration;
    activeRows.forEach((item, i) => {
      setTimeout(() => {
        if (gen !== sweepGeneration) return;
        item.row.value = item.row.next(item.row.value);
        item.valueNode.textContent = item.row.fmt(item.row.value);
        item.rowG.classList.add('selected');
        setTimeout(() => item.rowG.classList.remove('selected'), 110);
      }, i * 90);
    });
  }

  runSweep();
  setInterval(runSweep, 980);

  return root;
}

function buildCompassWidget() {
  const { root, svg } = createWidget('compass-widget');
  const defs = svgEl('defs');
  defs.appendChild(
    svgEl('filter', { id: 'compass-bloom', x: '-30%', y: '-30%', width: '160%', height: '160%' })
  );
  defs.firstChild.appendChild(svgEl('feGaussianBlur', { stdDeviation: '10' }));
  svg.appendChild(defs);

  const scene = svgEl('g', { id: 'compass-scene', class: 'sym' });
  const rotor = svgEl('g', { class: 'compass-rotor', id: 'compass-rotor' });

  rotor.appendChild(svgEl('circle', { cx: 210, cy: 210, r: 160, class: 'compass-ring' }));

  for (let deg = 0; deg < 360; deg += 5) {
    const rad = ((deg - 90) * Math.PI) / 180;
    const major = deg % 30 === 0;
    const r1 = 160;
    const r2 = major ? 146 : 154;
    rotor.appendChild(
      svgEl('line', {
        x1: (210 + Math.cos(rad) * r1).toFixed(1),
        y1: (210 + Math.sin(rad) * r1).toFixed(1),
        x2: (210 + Math.cos(rad) * r2).toFixed(1),
        y2: (210 + Math.sin(rad) * r2).toFixed(1),
        class: major ? 'tick-major' : 'tick-minor'
      })
    );
  }

  const cardinals = [
    { t: 'N', d: 0 },
    { t: 'E', d: 90 },
    { t: 'S', d: 180 },
    { t: 'W', d: 270 }
  ];
  cardinals.forEach(({ t, d }) => {
    const rad = ((d - 90) * Math.PI) / 180;
    addText(
      rotor,
      { x: (210 + Math.cos(rad) * 130).toFixed(1), y: (210 + Math.sin(rad) * 130 + 8).toFixed(1), 'text-anchor': 'middle' },
      t,
      'menu'
    );
  });

  const waypoint = svgEl('polygon', {
    points: '210,82 220,92 210,102 200,92',
    class: 'waypoint'
  });
  rotor.appendChild(waypoint);

  scene.appendChild(rotor);
  scene.appendChild(svgEl('line', { x1: 210, y1: 210, x2: 210, y2: 84, 'stroke-width': 4 }));
  scene.appendChild(svgEl('polygon', { points: '210,58 220,84 210,76 200,84', class: 'heading-pointer' }));
  scene.appendChild(svgEl('line', { x1: 198, y1: 210, x2: 222, y2: 210, 'stroke-width': 2 }));
  scene.appendChild(svgEl('line', { x1: 210, y1: 198, x2: 210, y2: 222, 'stroke-width': 2 }));

  addText(scene, { x: 24, y: 30 }, 'POS/INS', 'small');
  addText(scene, { x: 170, y: 30 }, 'SCL 1:8', 'small');
  addText(scene, { x: 372, y: 30, 'text-anchor': 'end' }, 'FPAS', 'small');

  addText(scene, { x: 24, y: 392 }, 'SNSRS', 'small');
  addText(scene, { x: 186, y: 392 }, 'MENU', 'small');
  addText(scene, { x: 372, y: 392, 'text-anchor': 'end' }, 'TIME', 'small');

  const autoBox = svgEl('rect', { x: 170, y: 366, width: 80, height: 28, class: 'auto-box active' });
  scene.appendChild(autoBox);
  addText(scene, { x: 210, y: 386, 'text-anchor': 'middle' }, 'AUTO', 'small');

  const bloom = svgEl('use', { href: '#compass-scene', filter: 'url(#compass-bloom)', opacity: '0.2' });
  svg.appendChild(bloom);
  svg.appendChild(scene);

  rotor.style.transform = 'rotate(0deg)';
  rotor.style.transformOrigin = '210px 210px';

  setInterval(() => {
    autoBox.classList.toggle('active');
  }, 1600);

  return { root, rotor };
}

function buildAttitudeWidget() {
  const { root, svg } = createWidget('attitude-widget');
  const defs = svgEl('defs');
  const clip = svgEl('clipPath', { id: 'att-clip' });
  clip.appendChild(svgEl('circle', { cx: 210, cy: 210, r: 170 }));
  defs.appendChild(clip);
  const filt = svgEl('filter', { id: 'att-bloom', x: '-30%', y: '-30%', width: '160%', height: '160%' });
  filt.appendChild(svgEl('feGaussianBlur', { stdDeviation: '10' }));
  defs.appendChild(filt);
  svg.appendChild(defs);

  const scene = svgEl('g', { id: 'att-scene', class: 'sym' });
  const maskRing = svgEl('circle', { cx: 210, cy: 210, r: 170, 'stroke-width': 3 });
  scene.appendChild(maskRing);

  const horizonGroup = svgEl('g', {
    class: 'horizon-group',
    id: 'att-horizon',
    'clip-path': 'url(#att-clip)'
  });
  horizonGroup.appendChild(svgEl('line', { x1: 40, y1: 210, x2: 380, y2: 210, 'stroke-width': 3 }));

  for (let deg = -30; deg <= 30; deg += 10) {
    if (deg === 0) continue;
    const y = 210 - deg * 4;
    const major = Math.abs(deg) % 20 === 0 || Math.abs(deg) === 10 || Math.abs(deg) === 30;
    horizonGroup.appendChild(
      svgEl('line', {
        x1: major ? 145 : 165,
        y1: y,
        x2: major ? 275 : 255,
        y2: y,
        'stroke-width': major ? 2 : 1
      })
    );
    addText(horizonGroup, { x: 136, y: y + 4, 'text-anchor': 'end' }, `${Math.abs(deg)}`, 'small');
    addText(horizonGroup, { x: 284, y: y + 4 }, `${Math.abs(deg)}`, 'small');
  }
  scene.appendChild(horizonGroup);

  scene.appendChild(svgEl('line', { x1: 170, y1: 210, x2: 200, y2: 210, 'stroke-width': 3 }));
  scene.appendChild(svgEl('line', { x1: 220, y1: 210, x2: 250, y2: 210, 'stroke-width': 3 }));
  scene.appendChild(svgEl('line', { x1: 200, y1: 210, x2: 210, y2: 222, 'stroke-width': 3 }));
  scene.appendChild(svgEl('line', { x1: 220, y1: 210, x2: 210, y2: 222, 'stroke-width': 3 }));

  scene.appendChild(svgEl('rect', { x: 26, y: 26, width: 88, height: 44, 'stroke-width': 2 }));
  scene.appendChild(svgEl('rect', { x: 306, y: 26, width: 88, height: 44, 'stroke-width': 2 }));
  addText(scene, { x: 70, y: 56, 'text-anchor': 'middle' }, '286', 'emph num');
  const warn = addText(scene, { x: 350, y: 56, 'text-anchor': 'middle' }, '15141', 'emph num warning');

  addText(scene, { x: 32, y: 394 }, 'INS', 'small');
  addText(scene, { x: 210, y: 394, 'text-anchor': 'middle' }, 'MENU', 'small');
  const stbyBox = svgEl('rect', { x: 324, y: 370, width: 68, height: 28, class: 'stby-box active', 'stroke-width': 2 });
  scene.appendChild(stbyBox);
  addText(scene, { x: 358, y: 390, 'text-anchor': 'middle' }, 'STBY', 'small');

  scene.appendChild(svgEl('rect', { x: 176, y: 348, width: 16, height: 6 }));
  scene.appendChild(svgEl('rect', { x: 198, y: 348, width: 24, height: 6 }));
  scene.appendChild(svgEl('rect', { x: 228, y: 348, width: 16, height: 6 }));

  const bloom = svgEl('use', { href: '#att-scene', filter: 'url(#att-bloom)', opacity: '0.2' });
  svg.appendChild(bloom);
  svg.appendChild(scene);

  horizonGroup.style.transform = 'rotate(0deg) translateY(0px)';
  horizonGroup.style.transformOrigin = '210px 210px';

  setInterval(() => {
    stbyBox.classList.toggle('active');
    warn.classList.toggle('warning');
  }, 2000);

  return { root, horizonGroup };
}

function mount() {
  const hint = htmlEl('div', { class: 'overlay-text small' });
  hint.textContent = 'MOVE YOUR MOUSE';
  hint.style.position = 'fixed';
  hint.style.top = '10px';
  hint.style.left = '50%';
  hint.style.transform = 'translateX(-50%)';
  hint.style.pointerEvents = 'none';
  hint.style.zIndex = '20';

  const dashboard = htmlEl('section', { class: 'dashboard' });
  const engine = buildEngineWidget();
  const compass = buildCompassWidget();
  const attitude = buildAttitudeWidget();
  app.appendChild(hint);
  dashboard.appendChild(engine);
  dashboard.appendChild(compass.root);
  dashboard.appendChild(attitude.root);
  app.appendChild(dashboard);

  document.querySelectorAll('.screen').forEach((screen) => {
    setInterval(() => {
      const v = 0.97 + Math.random() * 0.03;
      screen.style.setProperty('--flicker', v.toFixed(3));
    }, 80);
  });

  function updateByMouse(clientX, clientY) {
    const nx = (clientX / window.innerWidth) * 2 - 1;
    const ny = (clientY / window.innerHeight) * 2 - 1;

    const heading = nx * 180;
    compass.rotor.style.transform = `rotate(${-heading.toFixed(1)}deg)`;

    const roll = nx * 22;
    const pitch = ny * 28;
    attitude.horizonGroup.style.transform = `rotate(${roll.toFixed(1)}deg) translateY(${pitch.toFixed(1)}px)`;
  }

  window.addEventListener('mousemove', (e) => updateByMouse(e.clientX, e.clientY));
  window.addEventListener('touchmove', (e) => {
    if (e.touches[0]) updateByMouse(e.touches[0].clientX, e.touches[0].clientY);
  });
}

mount();
