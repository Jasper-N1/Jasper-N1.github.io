const atlasRoot = "https://jasper-n1.github.io/n1website-pages/heartbeat/";
const organs = [
  ["Heart", ["FJ2428"], ["LDL Cholesterol", "HDL Cholesterol", "Triglycerides"], "Blood pressure and lipids give cardiovascular context. No cardiac imaging is recorded."],
  ["Lungs", ["left lung", "right lung"], [], "The atlas shows airways and vessels. No spirometry or lung imaging is recorded."],
  ["Brain", ["brain"], [], "No brain imaging or neurological test is recorded."],
  ["Eyes", ["FJ1317", "FJ1368"], [], "No eye exam or vision test is recorded."],
  ["Liver", ["FJ2816", "FJ2818", "FJ2819", "FJ2820", "FJ2821", "FJ2822", "FJ2823", "FJ2824", "FJ2409"], ["ALT", "AST", "GGT", "Alkaline Phosphatase", "Total Bilirubin", "Albumin"], "Blood markers related to liver function and injury."],
  ["Gallbladder", ["FJ2817"], ["Total Bilirubin", "Alkaline Phosphatase", "GGT"], "These blood tests give context on bile flow. No gallbladder imaging is recorded."],
  ["Pancreas", ["FJ2629"], ["Fasting Glucose", "HbA1c"], "These blood tests track glucose regulation. No pancreatic imaging or enzyme test is recorded."],
  ["Spleen", ["FJ2561"], ["Platelets", "White Blood Cells"], "Blood counts give general context. No spleen imaging or function test is recorded."],
  ["Stomach", ["FJ2564"], [], "H. pylori antibody was recorded as normal. No endoscopy is recorded."],
  ["Esophagus", ["FJ2563"], [], "No esophageal imaging, endoscopy or reflux study is recorded."],
  ["Small intestine", ["small intestine"], ["Vitamin B12", "Iron"], "Blood nutrient levels give indirect context. No intestinal absorption test is recorded."],
  ["Large intestine", ["large intestine"], [], "No colonoscopy or stool test is recorded."],
  ["Kidneys", ["kidney"], ["Creatinine", "eGFR", "Urea", "Uric Acid", "Potassium", "Sodium", "Urine specific gravity"], "Creatinine is measured in blood, eGFR is calculated, and protein and ketones come from spot urine."],
  ["Adrenal glands", ["adrenal gland"], [], "No cortisol, aldosterone or adrenal imaging is recorded."],
  ["Urinary bladder", ["FJ3149"], ["Urine pH", "Urine erythrocytes", "Urine leukocytes"], "Spot urine results give urinary tract context. No bladder imaging or emptying test is recorded."],
  ["Prostate", ["FJ3139"], ["PSA (total)"], "PSA is measured in blood. No prostate imaging is recorded."],
  ["Testes", ["testis"], [], "No testosterone, fertility test or testicular imaging is recorded."],
  ["Pituitary gland", ["FJ1796"], ["TSH"], "TSH is a pituitary hormone measured in the thyroid panel. No pituitary imaging is recorded."],
  ["Trachea", ["FJ2541"], [], "No airway imaging or bronchoscopy is recorded."],
  ["Skin", ["FJ2810"], [], "No skin exam or biopsy is recorded."]
];
export function mountOrganExplorer({ H, byName, fd, BP, WEIGHT, openDrawer }) {
  const select = document.querySelector("#organ-select");
  const stage = document.querySelector("#organ-stage");
  const status = stage.querySelector(".model-status");
  const overlay = stage.querySelector(".model-overlay");
  const spin = stage.querySelector(".model-spin");
  const readings = document.querySelector("#organ-readings");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  for (const [index, [name]] of organs.entries()) select.add(new Option(name, String(index)));
  select.addEventListener("change", showReadings);
  showReadings();

  function showReadings() {
    const organ = organs[select.value];
    stage.toggleAttribute("data-organ", Boolean(organ));
    const [name, , markers, note] = organ ?? ["Full body", [], [], "Select an organ to view it in isolation and see the related entries in Jasper’s record."];
    const list = H("dl");
    const add = (label, value, source, flag, action) => {
      const term = H("dt", {}, label);
      if (action) {
        const link = H("button", {type:"button", class:"model-marker"}, label);
        link.onclick = action;
        term.replaceChildren(link);
      }
      term.append(H("small", {}, source));
      const result = H("dd", flag ? {"data-flag":""} : {}, value);
      const row = H("div", {class:"model-data-row"});
      row.append(term, result);
      list.append(row);
    };

    for (const marker of markers) {
      const m = byName(marker);
      const flag = m.flag === "high" ? " · Above lab range" : m.flag === "low" ? " · Below lab range" : "";
      const source = marker === "eGFR" ? "Calculated" : m.group === "Urine" ? "Spot urine" : "Blood";
      add(marker, [m.v, m.unit].filter(Boolean).join(" "), source + " · " + fd(m.date, true) + flag, flag, () => openDrawer(m));
    }

    if (!organ || name === "Heart") {
      const [date, systolic, diastolic] = BP.at(-1);
      add("Blood pressure", systolic + "/" + diastolic + " mmHg", "N1 home reading · " + fd(date, true));
    }
    if (!organ) {
      const [date, weight] = WEIGHT.at(-1);
      add("Weight", weight + " kg", "N1 weight log · " + fd(date, true));
    }
    if (name === "Kidneys") {
      add("Urine protein", "Trace", "Spot urine dipstick · 18 Nov 2026", true);
      add("Urine ketones", "+++", "Spot urine dipstick · 18 Nov 2026", true);
    }
    readings.replaceChildren(H("h3", {}, name), H("p", {}, note));
    if (list.childElementCount) readings.append(list);
    if (name === "Kidneys") {
      readings.append(H("p", {class:"model-context"}, "Urine protein was trace, negative, then trace across the three draws. Creatine was logged at about 3 g/day and resumed 32 days before the November draw."));
    }
  }

  async function get(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Could not load anatomy");
    return response;
  }

  const colors = {
    skeletal:0xe2d9ba, muscular:0xa85b50, cardiac:0xb96760, sensory:0xb0c8ce,
    arterial:0xc05245, venous:0x527c9f, nervous:0xd8b565, respiratory:0xb98991,
    digestive:0xb8916b, urinary:0xb47961, lymphatic:0x879f7c, endocrine:0xc5a09a,
    reproductive:0xbda098, integumentary:0xba9b7d, connective:0xaec3bb
  };
  const organColors = {
    Heart:0xb96760, Brain:0xd8aea8, Eyes:0xddd6cc, Liver:0x9f5351, Gallbladder:0x87975d,
    Pancreas:0xd1a26f, Spleen:0x895769, Kidneys:0xa45650
  };

  async function init() {
    const [THREE, atlas] = await Promise.all([
      import(atlasRoot + "vendor/three.module.min.js"),
      get(atlasRoot + "models/atlas.json").then(response => response.json())
    ]);
    const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    stage.prepend(renderer.domElement);
    renderer.domElement.setAttribute("role", "img");

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9eb3bd, 1.25));
    for (const [color, intensity, position] of [[0xfffbf6, 2.4, [-2,4,3]], [0xd9f3ff, 1.9, [2.5,2,-3]]]) {
      const light = new THREE.DirectionalLight(color, intensity);
      light.position.fromArray(position);
      scene.add(light);
    }

    const body = new THREE.Group();
    const groups = new Map([["body", body]]);
    const materials = new Map();
    const parts = new Map(atlas.parts.map(part => [part.id, part]));
    const concepts = new Map(atlas.concepts.map(concept => [concept.name.toLowerCase(), concept.elements]));
    const batches = new Map();
    let visible = false;
    let frame = 0;
    let previous = 0;
    let active;
    let playing = false;
    let selection = 0;
    let zoom;

    function chunk(index) {
      if (!batches.has(index)) {
        const file = atlas.chunks[index].gzip.split("/").pop();
        const job = get(atlasRoot + "models/" + file).then(async response => {
          const bytes = new Uint8Array(await response.arrayBuffer());
          const buffer = bytes[0] === 31 && bytes[1] === 139
            ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
            : bytes.buffer;
          if (buffer.byteLength !== atlas.chunks[index].bytes) throw new Error("Incomplete anatomy data");
          return buffer;
        }).catch(error => {
          batches.delete(index);
          throw error;
        });
        batches.set(index, job);
      }
      return batches.get(index);
    }

    function mesh(items, buffer, color) {
      const vertices = items.reduce((sum, part) => sum + part.vertexCount, 0);
      const indices = new Uint32Array(items.reduce((sum, part) => sum + part.indexCount, 0));
      const positions = new Float32Array(vertices * 3);
      const normals = new Int16Array(vertices * 3);
      let vertexOffset = 0;
      let indexOffset = 0;
      for (const part of items) {
        const length = part.vertexCount * 3;
        positions.set(new Float32Array(buffer, part.positions, length), vertexOffset * 3);
        normals.set(new Int16Array(buffer, part.normals, length), vertexOffset * 3);
        const source = new Uint32Array(buffer, part.indices, part.indexCount);
        for (const index of source) indices[indexOffset++] = index + vertexOffset;
        vertexOffset += part.vertexCount;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3, true));
      geometry.setIndex(new THREE.BufferAttribute(indices, 1));
      if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({color, roughness:.55, side:THREE.DoubleSide}));
      return new THREE.Mesh(geometry, materials.get(color));
    }

    function center(group) {
      const box = new THREE.Box3().setFromObject(group);
      const origin = box.getCenter(new THREE.Vector3());
      for (const child of group.children) child.position.sub(origin);
      group.userData.size = box.getSize(new THREE.Vector3());
      group.userData.origin = origin;
    }

    async function loadBody() {
      if (body.userData.size) return;
      body.clear();
      let cursor = 0;
      let done = 0;
      await Promise.all(Array.from({length:3}, async () => {
        while (cursor < atlas.chunks.length) {
          const index = cursor++;
          const buffer = await chunk(index);
          const entries = atlas.parts.filter(part => part.chunk === index && part.system !== "integumentary");
          for (const [system, items] of Object.entries(Object.groupBy(entries, part => part.system))) {
            body.add(mesh(items, buffer, colors[system]));
          }
          done++;
          if (select.value === "body") status.textContent = "Loading full-body anatomy… " + Math.round(done / atlas.chunks.length * 100) + "%";
        }
      }));
      center(body);
    }

    async function loadOrgan(key) {
      const [name, ids] = organs[key];
      const chosen = [...new Set(ids.flatMap(id => concepts.get(id) ?? [id]))].map(id => parts.get(id));
      const group = new THREE.Group();
      await Promise.all(Object.entries(Object.groupBy(chosen, part => part.chunk)).map(async ([index, items]) => {
        const buffer = await chunk(Number(index));
        if (name === "Lungs") {
          for (const [system, structures] of Object.entries(Object.groupBy(items, part => part.system))) {
            group.add(mesh(structures, buffer, colors[system]));
          }
        } else {
          group.add(mesh(items, buffer, organColors[name] ?? colors[items[0].system]));
        }
      }));
      center(group);
      return group;
    }

    function draw(stamp) {
      frame = 0;
      if (!active || !visible) return;
      if (zoom) {
        zoom.started ??= stamp;
        const progress = Math.min((stamp - zoom.started) / 900, 1);
        const eased = progress * progress * (3 - 2 * progress);
        const target = zoom.organ.userData.origin.clone().sub(body.userData.origin).multiplyScalar(eased);
        const radius = THREE.MathUtils.lerp(radiusFor(body), radiusFor(zoom.organ), eased);
        frameCamera(radius, target);
        if (progress === 1) {
          const { organ, name } = zoom;
          zoom = undefined;
          present(organ, name, 0);
        }
      } else if (playing && previous) {
        active.rotation.y += Math.min(stamp - previous, 50) * .00046;
      }
      renderer.render(scene, camera);
      previous = stamp;
      if (playing || zoom) requestFrame();
    }

    function requestFrame() {
      if (!frame && visible && active) frame = requestAnimationFrame(draw);
    }

    function resize() {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
      renderer.setSize(width, height, false);
      if (!active) return;
      const radius = radiusFor(active);
      if (!zoom) frameCamera(radius);
      if (active === body) {
        overlay.style.paddingBlock = Math.max(0, (height - active.userData.size.y / (2 * radius) * height) / 2) + "px";
      }
      requestFrame();
    }

    function radiusFor(group) {
      const size = group.userData.size;
      const aspect = stage.clientWidth / stage.clientHeight;
      const full = group === body;
      return Math.max(size.y, (full ? size.x : Math.hypot(size.x, size.z)) / aspect) * (full ? 1.1 : 1.28) / 2;
    }

    function frameCamera(radius, target) {
      const aspect = stage.clientWidth / stage.clientHeight;
      const x = target?.x ?? 0;
      const y = target?.y ?? 0;
      camera.left = -radius * aspect;
      camera.right = radius * aspect;
      camera.top = radius;
      camera.bottom = -radius;
      camera.near = .001;
      camera.far = 10;
      camera.position.set(x, y + (active === body ? 0 : radius * .38), 3);
      camera.lookAt(x, y, 0);
      camera.updateProjectionMatrix();
    }

    function present(group, name, rotation) {
      if (active) scene.remove(active);
      active = group;
      active.rotation.y = rotation;
      scene.add(active);
      renderer.domElement.setAttribute("aria-label", name ? "Rotating " + name + " reference anatomy" : "Full-body reference anatomy");
      stage.setAttribute("data-ready", "");
      status.hidden = true;
      spin.hidden = !name;
      setPlaying(Boolean(name) && !reduce.matches);
      resize();
    }

    function setPlaying(value) {
      playing = value;
      previous = 0;
      spin.textContent = playing ? "Pause rotation" : "Play rotation";
      requestFrame();
    }

    let bodyJob;
    async function showModel() {
      const token = ++selection;
      const key = select.value;
      const full = key === "body";
      zoom = undefined;
      spin.hidden = true;
      status.hidden = false;
      status.textContent = full ? "Loading full-body anatomy…" : "Loading " + organs[key][0].toLowerCase() + "…";
      setPlaying(false);
      try {
        if (full || !reduce.matches) {
          bodyJob ??= loadBody().catch(error => {
            bodyJob = undefined;
            throw error;
          });
        }
        const organJob = full || groups.has(key) ? Promise.resolve() : loadOrgan(key).then(group => groups.set(key, group));
        // An isolated organ can still open if an unrelated full-body chunk fails.
        const overview = full ? bodyJob : bodyJob?.catch(error => console.error(error));
        await Promise.all([organJob, overview]);
        if (token !== selection) return;
        const group = groups.get(key);
        const name = full ? undefined : organs[key][0].toLowerCase();
        if (!full && !reduce.matches && body.userData.size) {
          present(body, undefined, 0);
          zoom = { organ: group, name };
          renderer.domElement.setAttribute("aria-label", "Zooming into " + name + " on the full-body reference anatomy");
          requestFrame();
        } else {
          present(group, name, full ? 0 : .38);
        }
      } catch (error) {
        if (token === selection) status.textContent = "The anatomy could not load. Choose another view to continue.";
        console.error(error);
      }
    }

    spin.onclick = () => setPlaying(!playing);
    reduce.addEventListener("change", () => {
      if (zoom && reduce.matches) {
        const { organ, name } = zoom;
        zoom = undefined;
        present(organ, name, 0);
      } else {
        setPlaying(active && active !== body && !reduce.matches);
      }
    });
    new ResizeObserver(resize).observe(stage);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      previous = 0;
      requestFrame();
    }).observe(stage);
    select.addEventListener("change", showModel);
    await showModel();
  }

  const loader = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    loader.disconnect();
    init().catch(error => {
      status.textContent = "The 3D view is unavailable on this device.";
      console.error(error);
    });
  }, {rootMargin:"300px"});
  loader.observe(stage);
}
