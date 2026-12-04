const atlasRoot = "https://jasper-n1.github.io/n1website-pages/heartbeat/";
const organs = [
  ["Heart", ["FJ2428"], ["LDL Cholesterol", "HDL Cholesterol", "Triglycerides"], "LDL cholesterol fell from 3.61 in May to 2.98 mmol/L in November 2026, but remained above the lab limit of 2.58 at all three draws. The latest home blood pressure was 132/62 mmHg. These are cardiovascular risk measurements. The record contains no test of how well the heart pumps."],
  ["Lungs", ["left lung", "right lung"], [], "Jasper’s record contains no spirometry or lung imaging. The oxygen saturation and breathing-rate series elsewhere in the example are simulated, so Jasper’s lung function remains unmeasured here."],
  ["Brain", ["brain"], [], "The record contains no brain imaging or neurological exam. The example’s simulated sleep data cannot establish a finding about Jasper’s brain."],
  ["Eyes", ["FJ1317", "FJ1368"], [], "There are no recorded vision, eye pressure, or retinal exam results. Jasper’s eye health remains unassessed in this record."],
  ["Liver", ["FJ2816", "FJ2818", "FJ2819", "FJ2820", "FJ2821", "FJ2822", "FJ2823", "FJ2824", "FJ2409"], ["ALT", "AST", "GGT", "Alkaline Phosphatase", "Total Bilirubin", "Albumin"], "ALT, AST, GGT, alkaline phosphatase, bilirubin and albumin stayed within their lab ranges across all three draws. The record contains no liver imaging, so it leaves questions such as liver fat and scarring open."],
  ["Gallbladder", ["FJ2817"], ["Total Bilirubin", "Alkaline Phosphatase", "GGT"], "Bilirubin, alkaline phosphatase and GGT stayed within the lab ranges across all three draws. Those are indirect markers of bile flow. There is no ultrasound to show whether Jasper has gallstones."],
  ["Pancreas", ["FJ2629"], ["Fasting Glucose", "HbA1c"], "HbA1c stayed below the lab’s upper limit across all three draws. Fasting glucose was below the lab range at 3.77 mmol/L in November 2026, after 4.61 in May. The record leaves the cause of the low reading and pancreatic function unresolved."],
  ["Spleen", ["FJ2561"], ["Platelets", "White Blood Cells"], "White blood cells and platelets stayed within their lab ranges across all three draws. These blood counts provide context, while spleen size and function remain unassessed."],
  ["Stomach", ["FJ2564"], [], "The record labels Jasper’s H. pylori antibody results normal. It contains no endoscopy findings or stool antigen or breath-test results to assess active infection."],
  ["Esophagus", ["FJ2563"], [], "The available record contains no endoscopy, swallowing study or reflux monitoring. It gives no direct evidence about Jasper’s esophageal function."],
  ["Small intestine", ["small intestine"], ["Vitamin B12", "Iron"], "Blood B12 and iron stayed within their lab ranges across all three draws. Their levels also depend on intake and supplements. The record contains no direct assessment of intestinal absorption."],
  ["Large intestine", ["large intestine"], [], "The record contains no colonoscopy or stool testing results. The data leave bowel findings and colorectal screening status unknown."],
  ["Kidneys", ["kidney"], ["Creatinine", "eGFR", "Urea", "Uric Acid", "Potassium", "Sodium", "Urine specific gravity"], "Blood creatinine rose from 99.2 to 119.4 µmol/L between May and November 2026, and calculated eGFR fell from 82 to 66. Creatine use could explain some of the change, but creatinine was already above range in 2025 and these tests leave actual filtration uncertain. Urine protein was trace, negative, then trace. There is no urine albumin-to-creatinine ratio to quantify it."],
  ["Adrenal glands", ["adrenal gland"], [], "Jasper has no recorded cortisol, aldosterone or adrenal imaging results. The available measurements leave adrenal hormone function unknown."],
  ["Urinary bladder", ["FJ3149"], ["Urine pH", "Urine erythrocytes", "Urine leukocytes"], "Urine microscopy found zero red and white blood cells at all three draws. These spot samples give urinary tract context. The record contains no test of bladder structure or emptying."],
  ["Prostate", ["FJ3139"], ["PSA (total)"], "PSA was 0.46, 0.32 and 0.46 µg/L across the three draws, all within the lab range. Jasper has no recorded prostate exam or imaging in this dataset."],
  ["Testes", ["testis"], [], "The record contains no testosterone, semen analysis or testicular imaging results. Testicular function and fertility remain unassessed here."],
  ["Pituitary gland", ["FJ1796"], ["TSH"], "TSH was 1.69, 2.89 and 2.37 mIU/L across the three draws, all within range. TSH is one signal the pituitary sends to the thyroid. The record cannot establish overall pituitary function from that test alone."],
  ["Trachea", ["FJ2541"], [], "The record contains no bronchoscopy or airway imaging. Jasper’s trachea has no direct assessment in this dataset."]
];
export function mountOrganExplorer({ H, byName, fd, BP, WEIGHT, openDrawer, visualOnly = false }) {
  const trigger = document.querySelector("#organ-trigger");
  const options = document.querySelector("#organ-options");
  const dropdown = trigger.parentElement;
  let updateModel = () => {};
  const stage = document.querySelector("#organ-stage");
  const status = stage.querySelector(".model-status");
  const spin = stage.querySelector(".model-spin");
  const summary = document.querySelector("#organ-summary");
  const readings = document.querySelector("#organ-readings");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  const choices = [["body", "Full body"], ...organs.map(([name], index) => [String(index), name])];
  const requested = new URLSearchParams(location.search).get("organ")?.trim().toLowerCase();
  const [initialKey, initialName] = choices.find(([, name]) => name.toLowerCase() === requested) ?? choices[0];
  let selectedKey = initialKey;
  trigger.textContent = initialName;
  if (visualOnly) trigger.setAttribute("aria-label", "Choose an organ: " + initialName);
  const buttons = choices.map(([key, name]) => {
    const button = H("button", {type:"button", class:"organ-option", "aria-pressed":String(key === selectedKey)}, name);
    button.onclick = () => {
      closeOptions(true);
      if (key === selectedKey) return;
      options.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      selectedKey = key;
      trigger.textContent = name;
      if (visualOnly) trigger.setAttribute("aria-label", "Choose an organ: " + name);
      showReadings();
      updateModel();
    };
    options.append(button);
    return button;
  });

  function closeOptions(restoreFocus = false) {
    options.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) trigger.focus();
  }

  function openOptions() {
    const rect = trigger.getBoundingClientRect();
    const below = innerHeight - rect.bottom - 14;
    const above = rect.top - 14;
    const openAbove = below < 240 && above > below;
    options.toggleAttribute("data-above", openAbove);
    options.style.setProperty("--organ-menu-space", Math.max(80, openAbove ? above : below) + "px");
    options.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    options.querySelector('[aria-pressed="true"]').focus();
  }

  trigger.onclick = () => options.hidden ? openOptions() : closeOptions();
  dropdown.addEventListener("keydown", event => {
    if (event.key === "Tab" && !options.hidden) {
      // Let the browser move focus before dismissing on keyboard exit.
      setTimeout(() => {
        if (!dropdown.contains(document.activeElement)) closeOptions();
      }, 0);
    } else if (event.key === "Escape" && !options.hidden) {
      event.preventDefault();
      closeOptions(true);
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      if (options.hidden) {
        openOptions();
        return;
      }
      const current = buttons.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
        : Math.max(0, Math.min(buttons.length - 1, current + (event.key === "ArrowDown" ? 1 : -1)));
      buttons[next].focus();
    }
  });
  document.addEventListener("pointerdown", event => {
    if (!dropdown.contains(event.target) && !options.hidden) closeOptions();
  });
  showReadings();

  function showReadings() {
    const organ = organs[selectedKey];
    stage.toggleAttribute("data-organ", Boolean(organ));
    if (visualOnly) return;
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
    readings.replaceChildren(H("h3", {}, name));
    if (list.childElementCount) readings.append(list);
    else readings.append(H("p", {}, "No directly relevant measurements in the record."));

    summary.replaceChildren(
      H("h3", {}, organ ? name + " · Main findings" : "How to read this view"),
      H("p", {}, note)
    );
    if (name === "Kidneys") {
      summary.append(H("p", {}, "Uric acid exceeded the lab limit in 2025 and November 2026. November’s spot urine also showed +++ ketones. Jasper resumed creatine at about 3 g/day, 32 days before that draw."));
      summary.append(H("a", {href:"https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/tests-diagnosis"}, "How eGFR and urine albumin are used (NIDDK)"));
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

    // Share the atlas geometry so the blue layer stays registered as the camera moves.
    const twinMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthFunc: THREE.EqualDepth,
      side: THREE.DoubleSide,
      uniforms: {tint: {value: new THREE.Color("#35a8ec")}},
      vertexShader: `
        varying vec3 viewNormal;
        void main() {
          viewNormal = normalMatrix * normal;
          gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.0));
        }
      `,
      fragmentShader: `
        uniform vec3 tint;
        varying vec3 viewNormal;
        void main() {
          float rim = pow(1.0 - abs(normalize(viewNormal).z), 2.0);
          gl_FragColor = vec4(tint, 0.12 + rim * 0.28);
          #include <colorspace_fragment>
        }
      `
    });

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
          if (selectedKey === "body") status.textContent = "Loading full-body anatomy… " + Math.round(done / atlas.chunks.length * 100) + "%";
        }
      }));
      center(body);
      const twin = new THREE.Group();
      for (const original of body.children) {
        const layer = new THREE.Mesh(original.geometry, twinMaterial);
        layer.position.copy(original.position);
        twin.add(layer);
      }
      body.add(twin);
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

    // Composite complete silhouettes so internal surfaces do not show through one another.
    const fadeType = renderer.extensions.has("EXT_color_buffer_float") ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const fadeTarget = new THREE.WebGLRenderTarget(1, 1, {type:fadeType});
    const fadeScene = new THREE.Scene();
    const fadeCamera = new THREE.Camera();
    const fadeMaterial = new THREE.ShaderMaterial({
      transparent:true,
      depthTest:false,
      depthWrite:false,
      uniforms:{image:{value:fadeTarget.texture}, opacity:{value:1}},
      vertexShader:`
        varying vec2 layerUV;
        void main() {
          layerUV = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader:`
        uniform sampler2D image;
        uniform float opacity;
        varying vec2 layerUV;
        void main() {
          vec4 layer = texture2D(image, layerUV);
          gl_FragColor = vec4(layer.rgb / max(layer.a, 0.0001), layer.a * opacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const fadeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fadeMaterial);
    fadeQuad.frustumCulled = false;
    fadeScene.add(fadeQuad);

    function paintLayer(opacity) {
      renderer.setRenderTarget(fadeTarget);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      fadeMaterial.uniforms.opacity.value = opacity;
      renderer.render(fadeScene, fadeCamera);
    }

    function clearZoom() {
      if (!zoom) return;
      scene.remove(zoom.organ);
      zoom.organ.position.set(0, 0, 0);
      zoom = undefined;
    }

    function slideBetweenOrgans(progress) {
      const aspect = stage.clientWidth / stage.clientHeight;
      const { organ, direction } = zoom;
      const dx = direction.x / aspect, dy = direction.y;
      const span = Math.max(Math.abs(dx), Math.abs(dy));
      const axis = span ? new THREE.Vector2(dx / span, dy / span) : new THREE.Vector2(1, 0);
      const eased = THREE.MathUtils.smoothstep(progress, 0, 1);
      const frameOrgan = (group, offset) => {
        const radius = radiusFor(group);
        frameCamera(radius, {
          x:axis.x * 2 * radius * aspect * offset,
          y:axis.y * 2 * radius * offset
        }, .38);
      };

      renderer.autoClear = false;
      renderer.clear();
      frameOrgan(active, eased);
      paintLayer(1 - .35 * eased);
      active.visible = false;
      organ.visible = true;
      frameOrgan(organ, eased - 1);
      paintLayer(.65 + .35 * eased);
      organ.visible = false;
      active.visible = true;
      renderer.autoClear = true;
    }

    function draw(stamp) {
      frame = 0;
      if (!active || !visible) return;
      if (zoom) {
        zoom.started ??= stamp;
        const progress = Math.min((stamp - zoom.started) / (zoom.direction ? 650 : 1200), 1);
        if (progress === 1) {
          const { organ, name } = zoom;
          clearZoom();
          present(organ, name, 0);
          renderer.render(scene, camera);
        } else if (zoom.direction) {
          slideBetweenOrgans(progress);
        } else {
          const eased = THREE.MathUtils.smoothstep(progress, 0, 1);
          const target = zoom.organ.position.clone().multiplyScalar(eased);
          const radius = THREE.MathUtils.lerp(radiusFor(body), radiusFor(zoom.organ), eased);
          const tilt = THREE.MathUtils.smoothstep(progress, .48, 1) * .38;
          frameCamera(radius, target, tilt);
          const bodyOpacity = 1 - THREE.MathUtils.smoothstep(progress, .24, .89);
          const organOpacity = THREE.MathUtils.smoothstep(progress, .38, .94);
          renderer.autoClear = false;
          renderer.clear();
          if (bodyOpacity > 0) paintLayer(bodyOpacity);
          if (organOpacity > 0) {
            body.visible = false;
            zoom.organ.visible = true;
            paintLayer(organOpacity);
            zoom.organ.visible = false;
            body.visible = true;
          }
          renderer.autoClear = true;
        }
      } else {
        if (playing && previous) active.rotation.y += Math.min(stamp - previous, 50) * .00046;
        renderer.render(scene, camera);
      }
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
      fadeTarget.setSize(renderer.domElement.width, renderer.domElement.height);
      if (!active) return;
      const radius = radiusFor(active);
      if (!zoom) frameCamera(radius);
      requestFrame();
    }

    function radiusFor(group) {
      const size = group.userData.size;
      const aspect = stage.clientWidth / stage.clientHeight;
      const full = group === body;
      return Math.max(size.y, (full ? size.x : Math.hypot(size.x, size.z)) / aspect) * (full ? 1.1 : 1.28) / 2;
    }

    function frameCamera(radius, target, tilt = active === body ? 0 : .38) {
      const aspect = stage.clientWidth / stage.clientHeight;
      const x = target?.x ?? 0;
      const y = target?.y ?? 0;
      camera.left = -radius * aspect;
      camera.right = radius * aspect;
      camera.top = radius;
      camera.bottom = -radius;
      camera.near = .001;
      camera.far = 10;
      const z = target?.z ?? 0;
      camera.position.set(x, y + radius * tilt, z + 3);
      camera.lookAt(x, y, z);
      camera.updateProjectionMatrix();
    }

    function present(group, name, rotation) {
      if (active) scene.remove(active);
      active = group;
      active.rotation.y = rotation;
      active.visible = true;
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
      const key = selectedKey;
      const full = key === "body";
      clearZoom();
      spin.hidden = true;
      status.hidden = false;
      status.textContent = full ? "Loading full-body anatomy…" : "Loading " + organs[key][0].toLowerCase() + "…";
      setPlaying(false);
      try {
        const fromOrgan = active && active !== body;
        if (full || (!fromOrgan && !reduce.matches)) {
          bodyJob ??= loadBody().catch(error => {
            bodyJob = undefined;
            throw error;
          });
        }
        const organJob = full || groups.has(key) ? Promise.resolve() : loadOrgan(key).then(group => groups.set(key, group));
        // An isolated organ can still open if an unrelated full-body chunk fails.
        const overview = full ? bodyJob : fromOrgan ? undefined : bodyJob?.catch(error => console.error(error));
        await Promise.all([organJob, overview]);
        if (token !== selection) return;
        const group = groups.get(key);
        const name = full ? undefined : organs[key][0].toLowerCase();
        if (!full && !reduce.matches && fromOrgan && group !== active) {
          group.rotation.y = 0;
          group.visible = false;
          scene.add(group);
          zoom = { organ:group, name, direction:group.userData.origin.clone().sub(active.userData.origin) };
          status.hidden = true;
          renderer.domElement.setAttribute("aria-label", "Moving to " + name + " reference anatomy");
          requestFrame();
        } else if (!full && !reduce.matches && !fromOrgan && body.userData.size) {
          present(body, undefined, 0);
          group.position.copy(group.userData.origin).sub(body.userData.origin);
          group.rotation.y = 0;
          group.visible = false;
          scene.add(group);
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
        clearZoom();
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
    updateModel = showModel;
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
