const template = `
<link rel="stylesheet" href="${new URL('./motion-study.css', import.meta.url)}">
<h3 id="title" part="title"></h3>
<p class="intro" id="intro" part="intro"></p>
<nav id="chapters" part="chapters" aria-label="Motion chapters"></nav>
  <div class="stage" id="stage" part="stage">
    <p class="stage-tag label" part="stage-label"></p>
    <canvas id="specimen" part="canvas" width="860" height="672" role="img" aria-label="Video-based anatomical study"></canvas>
    <div id="hotspots" part="hotspots"></div>
    <slot name="video-story"></slot>
    <slot name="image-panel"></slot>
  </div>
  <slot name="stage-overlay"></slot>
  <div class="control" part="controls">
    <button type="button" id="play" disabled>Play</button>
    <input type="range" id="angle" disabled step=".1" aria-label="Tracked joint angle in degrees">
    <output id="angle-value" for="angle">83°</output>
  </div>
  <div class="tissue-control" id="tissue-control" hidden>
    <label for="divider">Tissue divider</label><input type="range" id="divider" min="0" max="100" value="52">
    <div class="tissue-key" id="tissue-key"></div>
  </div>
  <div class="readouts" id="readouts"></div>
  <div class="explain" part="explanation">
    <div><h2 id="chapter-title"></h2><p id="chapter-copy"></p></div>
    <div class="note"><p class="label">Selected structure</p><p id="structure">Select a point on the specimen to identify it.</p></div>
  </div>
  <details part="sources"><summary>Where the measurements come from</summary><p id="source-copy"></p><p><a id="study-source"></a> <a id="study-license">License</a></p></details>
<video muted playsinline loop preload="auto" hidden></video>
`;

function mount(scope, study, manifest) {
  const {tracking} = study;
  const video = scope.querySelector('video');
  const stage = scope.querySelector('#stage');
  const canvas = scope.querySelector('#specimen');
  if (study.canvas) [canvas.width, canvas.height] = study.canvas;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const slider = scope.querySelector('#angle');
  const play = scope.querySelector('#play');
  const divider = scope.querySelector('#divider');
  const hotspotGroup = scope.querySelector('#hotspots');
  const poster = new Image();
  poster.src = new URL(study.poster, manifest);
  const readouts = study.readouts.map(metric => {
    const row = document.createElement('div');
    const label = document.createElement('span');
    const value = document.createElement('strong');
    label.className = 'label';
    label.textContent = metric.label;
    row.append(label, value);
    scope.querySelector('#readouts').append(row);
    return {...metric, value};
  });
  scope.querySelector('#title').textContent = study.title;
  scope.querySelector('#intro').textContent = study.intro;
  scope.querySelector('.stage-tag').textContent = study.stageLabel;
  scope.querySelector('#source-copy').textContent = study.source.description;
  scope.querySelector('#study-source').href = study.source.url;
  scope.querySelector('#study-source').textContent = study.source.name;
  const license = scope.querySelector('#study-license');
  if (study.source.license) license.href = new URL(study.source.license, manifest);
  else license.remove();
  scope.querySelector('#readouts').hidden = !readouts.length;
  const swatches = (tracking.tissue || []).map(tissue => {
    const item = document.createElement('span');
    item.textContent = tissue.name.toLowerCase();
    item.style.setProperty('--swatch', 'rgb(' + tissue.out.join(',') + ')');
    return item;
  });
  scope.querySelector('#tissue-key').append(...swatches);

  let chapter = 0;
  let frameRequest = 0;
  let camera = study.chapters[0].camera;
  let transition;
  let drag;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const tint = document.createElement('canvas');
  tint.width = 260;
  tint.height = 203;
  const tintCtx = tint.getContext('2d', {willReadFrequently:true});
  const timed = study.scrub === 'time';
  const minimum = timed ? 0 : tracking.ang_mono[0];
  const maximum = timed ? (tracking.n - 1) / tracking.fps : tracking.ang_mono.at(-1);
  if (timed) {
    slider.step = String(1 / tracking.fps);
    slider.setAttribute('aria-label', 'Motion timeline in seconds');
  }
  slider.min = minimum;
  slider.max = maximum;
  slider.value = minimum;

  function seek(value) {
    if (timed) {
      video.currentTime = value;
      return;
    }
    const angle = value;
    const index = tracking.ang_mono.findIndex(value => value >= angle);
    if (index <= 0) {
      video.currentTime = index === 0 ? tracking.ang_t[0] : tracking.ang_t.at(-1);
      return;
    }
    const a = tracking.ang_mono[index - 1];
    const b = tracking.ang_mono[index];
    const fraction = b === a ? 0 : (angle - a) / (b - a);
    video.currentTime = tracking.ang_t[index - 1] + fraction * (tracking.ang_t[index] - tracking.ang_t[index - 1]);
  }

  function paintTissue(divide) {
    tintCtx.drawImage(canvas, 0, 0, tint.width, tint.height);
    const data = tintCtx.getImageData(0, 0, tint.width, tint.height);
    const pixels = data.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      if (Math.max(r, g, b) < 50) continue;
      let match, closest = Infinity;
      for (const tissue of tracking.tissue) {
        const [tr, tg, tb] = tissue.ref;
        const distance = (r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2;
        if (distance < closest) { closest = distance; match = tissue.out; }
      }
      for (let channel = 0; channel < 3; channel++) pixels[i + channel] = match[channel];
    }
    tintCtx.putImageData(data, 0, 0);
    const split = Math.round(tint.width * divide);
    if (split < tint.width) {
      ctx.drawImage(tint, split, 0, tint.width - split, tint.height, canvas.width * divide, 0, canvas.width * (1 - divide), canvas.height);
    }
    ctx.fillStyle = '#f7f6f0';
    ctx.fillRect(canvas.width * divide - 1, 0, 2, canvas.height);
  }

  function draw(now) {
    frameRequest = 0;
    if (study.followTimeline && !video.seeking) {
      const current = study.chapters.findLastIndex(item => item.time <= video.currentTime + 0.025);
      const index = Math.max(0, current);
      if (index !== chapter) selectChapter(index, false);
    }
    const width = canvas.width, height = canvas.height;
    const frame = Math.min(tracking.n - 1, Math.round(video.currentTime * tracking.fps));
    const angle = timed ? video.currentTime : tracking.ang[frame];
    slider.value = Math.max(minimum, Math.min(maximum, angle));
    scope.querySelector('#angle-value').textContent = angle.toFixed(1) + (timed ? ' s' : '°');
    for (const {track, decimals, unit, value} of readouts) {
      value.textContent = tracking[track][frame].toFixed(decimals) + (['×', '°'].includes(unit) ? '' : ' ') + unit;
    }

    if (transition) {
      const fraction = Math.min(1, (now - transition.started) / 440);
      const ease = fraction * fraction * (3 - 2 * fraction);
      camera = transition.from.map((value, i) => value + (transition.to[i] - value) * ease);
      if (fraction === 1) transition = null;
    }
    const [zoom, cx, cy] = camera;
    const scale = Math.min(width / tracking.sw, height / tracking.sh) * zoom;
    const x = width / 2 - cx * scale, y = height / 2 - cy * scale;
    ctx.fillStyle = '#1d1e20';
    ctx.fillRect(0, 0, width, height);
    const source = video.readyState >= 2 ? video : poster;
    if (source !== poster || poster.complete && poster.naturalWidth) {
      ctx.drawImage(source, x, y, tracking.sw * scale, tracking.sh * scale);
      const {tissue, leverage, outlines} = study.chapters[chapter];
      if (tissue) paintTissue(Number(divider.value) / 100);
      if (outlines) {
        const split = width * Number(divider.value) / 100;
        ctx.save();
        ctx.beginPath();
        ctx.rect(split, 0, width - split, height);
        ctx.clip();
        ctx.strokeStyle = '#b8e0f3';
        ctx.fillStyle = 'rgba(124, 225, 229, .18)';
        ctx.lineWidth = 2;
        for (const {anchor, radius, rotation} of outlines) {
          const [px, py] = tracking.anchors[anchor][frame];
          ctx.beginPath();
          ctx.ellipse(x + px * scale, y + py * scale, radius[0] * scale, radius[1] * scale, rotation, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = '#f7f6f0';
        ctx.fillRect(split - 1, 0, 2, height);
      }
      if (leverage) {
        const point = key => {
          const [px, py] = (tracking.anchors[key][frame] ?? tracking.anchors[key][0]);
          return [x + px * scale, y + py * scale];
        };
        const [ex, ey] = point(leverage.pivot);
        const [hx, hy] = point(leverage.load);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#9db5c8';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(hx, ey);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#d9b15e';
        ctx.beginPath();
        leverage.pull.forEach((key, index) => {
          if (index === 0) ctx.moveTo(...point(key));
          else ctx.lineTo(...point(key));
        });
        ctx.stroke();
      }
    }

    for (const button of hotspotGroup.querySelectorAll('button')) {
      const [px, py] = (tracking.anchors[button.dataset.anchor][frame] ?? tracking.anchors[button.dataset.anchor][0]);
      const left = (x + px * scale) / width * 100, top = (y + py * scale) / height * 100;
      button.style.left = left + '%';
      button.style.top = top + '%';
      button.hidden = left < 4 || left > 96 || top < 6 || top > 94;
      const label = button.nextElementSibling;
      label.style.left = (label.dataset.side === 'left' ? Math.max(22, left) : Math.min(72, left)) + '%';
      label.style.top = top + '%';
      label.hidden = button.hidden;
    }
    if (!video.paused || transition) schedule();
  }
  function schedule() {
    if (!frameRequest) frameRequest = requestAnimationFrame(draw);
  }

  const chapters = scope.querySelector('#chapters');
  study.chapters.forEach(({name}, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.addEventListener('click', () => selectChapter(index));
    chapters.append(button);
  });
  function selectChapter(index, jump = true) {
    chapter = index;
    const config = study.chapters[index];
    if (jump && Number.isFinite(config.time) && video.readyState >= 2) video.currentTime = config.time;
    if (reduceMotion.matches) camera = config.camera;
    else transition = {from:camera, to:config.camera, started:performance.now()};
    [...chapters.children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    scope.host.dispatchEvent(new CustomEvent('motion-chapter-change', {detail: index}));
    scope.querySelector('#chapter-title').textContent = config.name;
    scope.querySelector('#chapter-copy').textContent = config.description;
    scope.querySelector('#structure').textContent = config.outlines ? 'The blue outlines mark the illustrated kidney regions.' : config.tissue ? 'The colours indicate classes inferred from the generated image.' : 'Select a point on the specimen to identify it.';
    scope.querySelector('#tissue-control').hidden = !config.tissue && !config.outlines;
    scope.querySelector('label[for="divider"]').textContent = config.outlines ? 'Anatomy divider' : 'Tissue divider';
    hotspotGroup.replaceChildren();
    for (const {anchor:key, label:text, labelSide} of config.hotspots) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hotspot';
      button.dataset.anchor = key;
      button.textContent = '+';
      button.setAttribute('aria-label', text);
      button.addEventListener('click', () => { scope.querySelector('#structure').textContent = study.structures[key]; });
      if (study.structureTooltips) {
        const tooltip = document.createElement('span');
        tooltip.className = 'structure-tooltip';
        tooltip.textContent = study.structures[key];
        button.setAttribute('aria-describedby', 'structure-tip-' + key);
        tooltip.id = 'structure-tip-' + key;
        tooltip.setAttribute('role', 'tooltip');
        button.setAttribute('aria-expanded', 'false');
        button.append(tooltip);
        button.addEventListener('click', () => {
          const open = button.getAttribute('aria-expanded') === 'true';
          for (const hotspot of hotspotGroup.querySelectorAll('[aria-expanded]')) {
            hotspot.setAttribute('aria-expanded', 'false');
          }
          button.setAttribute('aria-expanded', String(!open));
        });
      }
      const label = document.createElement('span');
      label.className = 'hotspot-label';
      if (labelSide) label.dataset.side = labelSide;
      label.textContent = text;
      label.setAttribute('aria-hidden', 'true');
      hotspotGroup.append(button, label);
    }
    schedule();
  }
  poster.addEventListener('load', schedule);
  video.addEventListener('loadeddata', () => {
    slider.disabled = false;
    play.disabled = false;
    schedule();
  });
  video.addEventListener('seeked', schedule);
  video.addEventListener('play', () => { play.textContent = 'Pause'; schedule(); });
  video.addEventListener('pause', () => { play.textContent = 'Play'; });
  play.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => { play.textContent = 'Play'; });
    else video.pause();
  });
  slider.addEventListener('input', () => { video.pause(); seek(Number(slider.value)); });
  divider.addEventListener('input', schedule);
  stage.addEventListener('pointerdown', event => {
    if (event.target !== canvas) return;
    video.pause();
    drag = {pointer:event.pointerId, x:event.clientX, angle:Number(slider.value)};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.pointer === event.pointerId) {
      seek(Math.max(minimum, Math.min(maximum, drag.angle + (event.clientX - drag.x) / stage.clientWidth * (maximum - minimum))));
    }
  });
  stage.addEventListener('lostpointercapture', () => { drag = null; });
  selectChapter(0, false);
  fetch(new URL(study.video, manifest))
    .then(response => {
      if (!response.ok) throw new Error('Motion clip unavailable');
      return response.blob();
    })
    .then(blob => { video.defaultPlaybackRate = study.playbackRate ?? 1; video.src = URL.createObjectURL(blob); video.playbackRate = video.defaultPlaybackRate; })
    .catch(() => { scope.querySelector('.stage-tag').textContent = 'Motion clip could not load'; });
}

class MotionStudy extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    if (this.hasAttribute("eager")) {
      this.load();
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      this.load();
    }, {rootMargin:'300px'});
    observer.observe(this);
  }

  async load() {
    const manifest = new URL(this.getAttribute('src'), document.baseURI);
    try {
      const response = await fetch(manifest);
      if (!response.ok) throw new Error('Motion study unavailable');
      const study = await response.json();
      for (const asset of ['video', 'poster']) {
        if (this.hasAttribute(asset)) study[asset] = this.getAttribute(asset);
      }
      const scope = this.attachShadow({mode:'open'});
      scope.innerHTML = template;
      mount(scope, study, manifest);
    } catch {
      const scope = this.shadowRoot || this.attachShadow({mode:'open'});
      scope.textContent = 'This motion study could not load.';
    }
  }
}

customElements.define('motion-study', MotionStudy);
