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
    { label: 'TAS:', value: '356', col: 'L' },
    { label: 'CAS:', value: '332', col: 'L' },
    { label: 'MACH:', value: '0.82', col: 'L' },
    { label: 'GS:', value: '362', col: 'L' },
    { label: 'ALT:', value: '15141', col: 'R' },
    { label: 'V/S:', value: '+820', col: 'R' },
    { label: 'AOA:', value: '4.8', col: 'R' },
    { label: 'EGT:', value: 'OFF', col: 'R', disabled: true }
  ];

  const groups = [];
  rows.forEach((row, i) => {
    const r = i % 4;
    const xBase = row.col === 'L' ? 30 : 224;
    const y = 88 + r * 24;

    const rowG = svgEl('g', { class: `metric-row${row.disabled ? ' disabled' : ''}` });
    rowG.appendChild(svgEl('rect', { x: xBase - 6, y: y - 16, width: 168, height: 22 }));
    addText(rowG, { x: xBase + 70, y, 'text-anchor': 'end' }, row.label, 'small');
    addText(rowG, { x: xBase + 82, y, 'text-anchor': 'start' }, row.value, 'std num value');

    g.appendChild(rowG);
    groups.push(rowG);
  });

  addText(g, { x: 210, y: 384, 'text-anchor': 'middle' }, 'MENU', 'menu');

  groups.forEach((rowG) => {
    rowG.addEventListener('click', () => {
      groups.forEach((n) => n.classList.remove('selected'));
      if (!rowG.classList.contains('disabled')) rowG.classList.add('selected');
    });
  });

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
  const rotor = svgEl('g', { class: 'compass-rotor' });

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

  let heading = 0;
  setInterval(() => {
    heading = (heading + 12 + Math.random() * 10) % 360;
    rotor.style.transform = `rotate(${-heading}deg)`;
    rotor.style.transformOrigin = '210px 210px';
  }, 900);

  setInterval(() => {
    autoBox.classList.toggle('active');
  }, 1600);

  return root;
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

  const horizonGroup = svgEl('g', { class: 'horizon-group', 'clip-path': 'url(#att-clip)' });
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

  let roll = 0;
  let pitch = 0;
  setInterval(() => {
    roll = Math.max(-22, Math.min(22, roll + (Math.random() - 0.5) * 14));
    pitch = Math.max(-26, Math.min(26, pitch + (Math.random() - 0.5) * 18));
    horizonGroup.style.transform = `rotate(${roll.toFixed(1)}deg) translateY(${pitch.toFixed(1)}px)`;
    horizonGroup.style.transformOrigin = '210px 210px';
  }, 700);

  setInterval(() => {
    stbyBox.classList.toggle('active');
    warn.classList.toggle('warning');
  }, 2000);

  return root;
}

function mount() {
  const dashboard = htmlEl('section', { class: 'dashboard' });
  dashboard.appendChild(buildEngineWidget());
  dashboard.appendChild(buildCompassWidget());
  dashboard.appendChild(buildAttitudeWidget());
  app.appendChild(dashboard);

  document.querySelectorAll('.screen').forEach((screen) => {
    setInterval(() => {
      const v = 0.97 + Math.random() * 0.03;
      screen.style.setProperty('--flicker', v.toFixed(3));
    }, 80);
  });
}

mount();
