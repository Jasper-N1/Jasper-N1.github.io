const viewer = document.querySelector('motion-study');
const watch = document.querySelector('#story-watch');
const notes = document.querySelector('.case-notes');
const dateReadout = document.querySelector('.story-date');
const bloodMarkers = {
  creatinine: ['Creatinine · µmol/L', ['113.6', '99.2', '119.4'], [0, 2]],
  egfr: ['Calculated eGFR', ['70', '82', '66']],
  urea: ['Urea · mmol/L', ['5.45', '5.77', '6.25']],
  urate: ['Uric acid · µmol/L', ['520', '328', '541'], [0, 2]],
  albumin: ['Albumin · g/L', ['45', '46', '46.3']],
  sodium: ['Sodium · mmol/L', ['139', '141', '138']],
  potassium: ['Potassium · mmol/L', ['4.9', '5.2', '5.3']],
  chloride: ['Chloride · mmol/L', ['103', '103', '100']],
  calcium: ['Calcium · mmol/L', ['2.26', '2.40', '2.42']],
  magnesium: ['Magnesium · mmol/L', ['0.83', '0.76', '0.80']],
  phosphate: ['Phosphate · mmol/L', ['0.90', '1.18', '1.26']],
  glucose: ['Fasting glucose · mmol/L', ['4.19', '4.61', '3.77'], [2]],
};
const urineMarkers = {
  protein: ['Protein · dipstick', ['Trace', 'Negative', 'Trace'], [0, 2]],
  ketones: ['Ketones · dipstick', ['Negative', 'Negative', '+++'], [2]],
  gravity: ['Specific gravity · spot urine', ['1.028', '1.014', '1.021']],
  ph: ['pH', ['6.0', '6.5', '6.0']],
  blood: ['Blood · dipstick', ['Negative', 'Negative', 'Negative']],
  glucose: ['Glucose · dipstick', ['Negative', 'Negative', 'Negative']],
  cells: ['Red and white cells · microscopy', ['0 / 0', '0 / 0', '0 / 0']],
  nitrite: ['Nitrite', ['Negative', 'Negative', 'Negative']],
  leukocytes: ['Leukocyte esterase', ['Negative', 'Negative', 'Negative']],
  sediment: ['Crystals, casts, epithelial cells', ['None', 'None', 'None']],
  bacteria: ['Bacteria', ['None', 'None', 'None']],
  bilirubin: ['Bilirubin · dipstick', ['+', 'Negative', 'Negative'], [0]],
  urobilinogen: ['Urobilinogen', ['+', 'Negative', 'Normal'], [0]],
};
function markerGroup(title, source, keys, draw) {
  const section = document.createElement('section');
  const heading = document.createElement('h3');
  heading.textContent = title;
  section.append(heading);
  for (const key of keys) {
    const [label, values, flagged = []] = source[key];
    const row = document.createElement('div');
    row.className = 'marker-row';
    const name = document.createElement('strong');
    name.textContent = label;
    const readings = document.createElement('div');
    readings.className = 'marker-values';
    values.forEach((value, index) => {
      if (draw !== undefined && draw !== index) return;
      const reading = document.createElement('span');
      reading.textContent = value;
      if (!/^\d/.test(value)) reading.classList.add('text-result');
      if (flagged.includes(index)) {
        reading.classList.add('flag');
        reading.title = 'Flagged in lab report';
      }
      readings.append(reading);
    });
    row.append(name, readings);
    section.append(row);
  }
  return section;
}

const trends = [
  {label: 'Blood creatinine · µmol/L', values: [113.6, 99.2, 119.4], trend: 'Calculated eGFR · 70 → 82 → 66'},
  {label: 'Blood uric acid · µmol/L', values: [520, 328, 541], trend: 'Lab range 180–470'},
  {label: 'Blood albumin · g/L', values: [45, 46, 46.3], trend: 'Lab range 35–50'},
  {label: 'Urine · specific gravity', values: [1.028, 1.014, 1.021], trend: 'Spot concentration · range 1.001–1.030'},
];
function makeGraph(process) {
  const box = document.createElement('div');
  box.className = 'trend-graph';
  const {label, values, trend} = process;
  const low = Math.min(...values), high = Math.max(...values);
  const points = values.map((value, index) => [28 + 78 * index, 47 - 28 * (value - low) / (high - low)]);
  box.innerHTML = `<strong>${label}</strong><svg viewBox="0 0 212 58" role="img" aria-label="${values.join(' to ')}">
    <polyline points="${points.map(point => point.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2"/>
    ${points.map(([x,y], i) => `<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/><text x="${x}" y="${y - 7}" text-anchor="middle" fill="#1c1b17" font-size="12">${values[i]}</text>`).join('')}
    </svg><div class="trend-dates"><span>May ’25</span><span>May ’26</span><span>Nov ’26</span></div><p>${trend}</p>`;
  return box;
}

document.querySelector('#kidney-trends').replaceChildren(...trends.map(makeGraph));
const remainingMarkers = document.querySelector('#all-kidney-markers');
remainingMarkers.append(
  markerGroup('Blood results', bloodMarkers, Object.keys(bloodMarkers)),
  markerGroup('Urine results', urineMarkers, Object.keys(urineMarkers)),
);

const drawDates = ['2025-05-22', '2026-05-11', '2026-11-18'];
const drawLabels = ['22 May 2025', '11 May 2026', '18 Nov 2026'];
const timeline = document.querySelector('.timeline-track');
const drawButtons = [...timeline.querySelectorAll('[data-draw]')];
const firstDate = Date.parse(drawDates[0]);
const lastDate = Date.parse(drawDates[2]);
const datePosition = date => (Date.parse(date) - firstDate) / (lastDate - firstDate) * 100;
const scrubber = timeline.querySelector('.timeline-scrubber');
const positions = drawDates.map(datePosition);
const clipTimes = [0, 2.35, 3.85];
const formatDate = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
const activityList = document.querySelector('.activity-list');
const activity = [
  ['2025-05-22', 'Lab draw', [['Creatinine 113.6 µmol/L', 'High'], 'eGFR 70', ['Urate 520 µmol/L', 'High'], ['Urine protein trace', 'Flagged'], ['Urine bilirubin +', 'Flagged'], ['Urine urobilinogen +', 'Flagged']], 'Creatinine and urate were above range before the first creatine entry in the available log.'],
  ['2026-05-11', 'Lab draw', ['Creatinine 99.2 µmol/L', 'eGFR 82', 'Urate 328 µmol/L', 'Urine protein negative'], 'Creatinine and urate returned to their lab ranges.'],
  ['2026-08-31', 'Creatine started', ['~3 g/day'], 'First creatine entry. Vitamin D3 1,000 IU/day and magnesium bisglycinate 250 mg/day were also logged from this date.'],
  ['2026-09-01', 'Weight baseline', ['88.1 kg'], 'First weight in the available September log.'],
  ['2026-09-02', 'Soy protein logged', ['8 large tbsp'], 'Added to the breakfast shake in the supplement log. Total dietary protein near the draws is unknown.'],
  ['2026-10-10', 'Creatine paused', [], 'The first logged period ended. No lab draw was recorded during the gap.'],
  ['2026-10-17', 'Creatine resumed', ['~3 g/day'], 'Restarted 32 days before the November draw.'],
  ['2026-11-01', 'Vitamin D3 dose increased', ['1,000 → 2,000 IU/day'], 'Relevant supplement context for the blood calcium readings.'],
  ['2026-11-18', 'Lab draw', [['Creatinine 119.4 µmol/L', 'High'], 'eGFR 66', ['Urate 541 µmol/L', 'High'], ['Fasting glucose 3.77 mmol/L', 'Low'], ['Urine protein trace', 'Flagged'], ['Urine ketones +++', 'Flagged'], 'Weight 82.0 kg'], 'Compared with May, creatinine rose 20.2 µmol/L and calculated eGFR fell 16.'],
];
let latestActivity = -1;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function activityRow([date, label, metrics, update]) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  const time = document.createElement('time');
  time.dateTime = date;
  time.textContent = formatDate.format(Date.parse(date));
  const title = document.createElement('strong');
  title.textContent = label;
  const header = document.createElement('span');
  header.className = 'activity-event-header';
  header.append(title, time);
  const values = document.createElement('span');
  values.className = 'activity-metrics';
  for (const metric of metrics) {
    const value = document.createElement('span');
    const [reading, flag] = Array.isArray(metric) ? metric : [metric];
    value.textContent = reading;
    if (flag) {
      value.classList.add('activity-flag');
      const status = document.createElement('b');
      status.className = 'activity-status';
      status.textContent = flag;
      value.append(' ', status);
    }
    values.append(value);
  }
  const copy = document.createElement('span');
  copy.className = 'activity-context';
  copy.textContent = update;
  button.append(header);
  if (metrics.length) button.append(values);
  button.append(copy);
  button.addEventListener('click', () => scrubToPosition(datePosition(date)));
  item.append(button);
  return item;
}

function renderActivity(position) {
  const index = activity.findLastIndex(([date]) => datePosition(date) <= position + 0.0001);
  if (index === latestActivity) return;
  if (index < latestActivity) {
    for (let i = latestActivity; i > index; i--) activityList.firstElementChild.remove();
  } else {
    const animate = !reducedMotion.matches && activityList.scrollTop < 8;
    const previous = animate
      ? [...activityList.children].map(row => [row, row.getBoundingClientRect().top])
      : [];
    const arriving = activity.slice(latestActivity + 1, index + 1).reverse().map(activityRow);
    activityList.prepend(...arriving);
    if (animate) {
      for (const [row, top] of previous) {
        const offset = top - row.getBoundingClientRect().top;
        if (offset) row.animate([{transform:`translateY(${offset}px)`}, {transform:'none'}], {duration:280,easing:'ease-out'});
      }
      for (const row of arriving) {
        row.animate([{opacity:0,transform:'translate(18px,-8px)'}, {opacity:1,transform:'none'}], {duration:320,easing:'ease-out'});
      }
    }
  }
  latestActivity = index;
  activityList.scrollTop = 0;
}


function interpolate(value, from, to) {
  const segment = value < from[1] ? 0 : 1;
  const fraction = Math.max(0, Math.min(1, (value - from[segment]) / (from[segment + 1] - from[segment])));
  return to[segment] + fraction * (to[segment + 1] - to[segment]);
}

function showPosition(position) {
  scrubber.value = String(Math.round(position * 10));
  const date = formatDate.format(firstDate + (lastDate - firstDate) * position / 100);
  scrubber.setAttribute('aria-valuetext', date);
  dateReadout.textContent = date;
  timeline.style.setProperty('--draw-progress', position + '%');
  renderActivity(position);
}

function scrubToPosition(position) {
  const video = getVideo();
  if (!video || video.readyState < 2) return;
  video.pause();
  video.currentTime = interpolate(position, positions, clipTimes);
  const draw = positions.findLastIndex(point => point <= position + 0.05);
  if (draw !== chapter) showChapter(draw);
  showPosition(position);
}

scrubber.addEventListener('input', () => scrubToPosition(Number(scrubber.value) / 10));
showPosition(0);

for (const [index, button] of drawButtons.entries()) {
  button.style.left = datePosition(drawDates[index]) + '%';
  button.addEventListener('click', () => seekChapter(index));
}
for (const band of timeline.querySelectorAll('.creatine-band')) {
  const start = datePosition(band.dataset.start);
  band.style.left = start + '%';
  band.style.width = (datePosition(band.dataset.end) - start) + '%';
}
let chapter = 0;
let boundVideo;

const visitBlood = ['creatinine', 'egfr', 'urate', 'glucose'];
const visitUrine = ['protein', 'ketones', 'gravity', 'bilirubin', 'urobilinogen'];
const visits = drawLabels.map((label, index) => {
  const visit = document.createElement('article');
  visit.className = 'draw-card';
  const heading = document.createElement('h3');
  heading.textContent = label;
  const results = document.createElement('div');
  results.className = 'draw-results';
  results.append(
    markerGroup('Blood', bloodMarkers, visitBlood, index),
    markerGroup('Urine', urineMarkers, visitUrine, index),
  );
  visit.append(heading, results);
  return visit;
});
notes.replaceChildren(...visits);

function showChapter(index) {
  chapter = index;
  for (const [position, button] of drawButtons.entries()) {
    if (position === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
}

function getVideo() {
  return viewer.shadowRoot?.querySelector('video');
}

const anatomyCopy = document.querySelector('#anatomy-copy');
const anatomyTags = [...document.querySelectorAll('.anatomy-tags button')];
const anatomyDescriptions = {
  inlet: 'Brings blood into the kidney’s capillary filter. The blood carries water, salts and waste products such as creatinine.',
  outlet: 'Carries blood out of the filter. Blood cells, most albumin and the fluid that did not cross the filter continue through this vessel.',
  filter: 'Pressure moves some water and small dissolved substances across these tiny vessel walls. Blood cells and most albumin stay in circulation.',
  space: 'Collects the fluid that crosses the capillary walls and funnels it into the proximal tubule.',
  tubule: 'Returns much of the filtered water, salts and glucose to the blood. It also secretes some substances into the fluid that will become urine.',
};
let selectedAnatomy;

function positionAnatomyCard() {
  if (!selectedAnatomy) return;
  const hotspot = viewer.shadowRoot?.querySelector('[part="anatomy-marker-active"]');
  if (!hotspot || hotspot.hidden) return;
  const stage = viewer.getBoundingClientRect();
  const marker = hotspot.getBoundingClientRect();
  const width = anatomyCopy.offsetWidth;
  const height = anatomyCopy.offsetHeight;
  const right = marker.right - stage.left + 10;
  const left = right + width <= stage.width - 10 ? right : marker.left - stage.left - width - 10;
  const top = marker.top - stage.top - 6;
  anatomyCopy.style.left = Math.max(10, Math.min(left, stage.width - width - 10)) + 'px';
  anatomyCopy.style.top = Math.max(10, Math.min(top, stage.height - height - 125)) + 'px';
}
window.addEventListener('resize', positionAnatomyCard);

function updateAnatomy() {
  for (const hotspot of viewer.shadowRoot?.querySelectorAll('.hotspot') ?? []) {
    const selected = hotspot.dataset.anchor === selectedAnatomy?.dataset.anchor;
    hotspot.setAttribute('part', selected ? 'anatomy-marker-active' : 'anatomy-marker');
    hotspot.tabIndex = -1;
    hotspot.setAttribute('aria-hidden', 'true');
    hotspot.nextElementSibling.setAttribute('part', 'anatomy-marker');
  }
}

function selectAnatomy(tag) {
  selectedAnatomy = tag;
  for (const option of anatomyTags) option.setAttribute('aria-pressed', String(option === tag));
  anatomyCopy.hidden = !tag;
  if (tag) {
    anatomyCopy.querySelector('strong').textContent = tag.textContent;
    anatomyCopy.querySelector('p').textContent = anatomyDescriptions[tag.dataset.anchor];
  }
  updateAnatomy();
  requestAnimationFrame(positionAnatomyCard);
}

for (const tag of anatomyTags) {
  tag.addEventListener('click', () => {
    const video = getVideo();
    if (!video || video.readyState < 2) return;
    if (tag === selectedAnatomy) {
      selectAnatomy(undefined);
      return;
    }
    video.pause();
    seekChapter(Number(tag.dataset.chapter));
    selectAnatomy(tag);
  });
}

viewer.addEventListener('motion-chapter-change', event => {
  const video = getVideo();
  if (video && video !== boundVideo) {
    boundVideo = video;
    const updatePlayback = () => {
      watch.textContent = video.paused ? '▶' : 'Ⅱ';
      watch.setAttribute('aria-label', video.paused ? 'Play process' : 'Pause process');
    };
    video.addEventListener('play', updatePlayback);
    video.addEventListener('pause', updatePlayback);
    const syncPosition = () => showPosition(interpolate(video.currentTime, clipTimes, positions));
    video.addEventListener('timeupdate', syncPosition);
    video.addEventListener('seeked', syncPosition);
    video.addEventListener('seeked', () => requestAnimationFrame(positionAnatomyCard));
    video.addEventListener('loadeddata', () => {
      scrubber.disabled = false;
      if (document.documentElement.classList.contains('inline')) {
        parent.postMessage('kidney-filtration-ready', location.origin);
      }
      video.playbackRate = 0.32;
      if (!document.documentElement.classList.contains('inline') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        video.play().catch(() => {});
      }
    }, {once: true});
  }
  showChapter(event.detail);
  queueMicrotask(() => {
    if (selectedAnatomy && Number(selectedAnatomy.dataset.chapter) !== event.detail) {
      selectAnatomy(undefined);
    } else {
      updateAnatomy();
    }
  });
});

function seekChapter(index) {
  const video = getVideo();
  if (!video || video.readyState < 2) return;
  if (index === 0) video.currentTime = 0;
  else viewer.shadowRoot.querySelectorAll('#chapters button')[index].click();
}

watch.addEventListener('click', () => {
  const video = getVideo();
  if (!video || video.readyState < 2) return;
  if (video.paused) video.play().catch(() => {});
  else video.pause();
});
showChapter(0);
