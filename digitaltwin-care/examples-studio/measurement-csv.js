(() => {
  const storageKey = "jasper-measurement-csv";
  const formats = {
    labs: ["marker", "date", "value"],
    weight: ["date", "kg"],
    fat: ["date", "percent"],
    bp: ["date", "systolic", "diastolic"],
    heart: ["date", "bpm"],
    glucose: ["date", "glucose"]
  };

  function parse(text) {
    const rows = [];
    let row = [], field = "", quoted = false, closed = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (quoted) {
        if (char !== '"') field += char;
        else if (text[i + 1] === '"') { field += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (char === "," || char === "\r" || char === "\n") {
        row.push(field);
        field = "";
        closed = false;
        if (char !== ",") {
          if (char === "\r" && text[i + 1] === "\n") i++;
          rows.push(row);
          row = [];
        }
      } else if (char === '"' && !field && !closed) quoted = true;
      else if (closed || char === '"') throw new Error("Check the CSV quotation marks.");
      else field += char;
    }
    if (quoted) throw new Error("A quoted CSV field is missing its closing quote.");
    rows.push([...row, field]);
    return rows.filter(row => row.some(value => value.trim()));
  }

  function read(text, labs) {
    const [header, ...rows] = parse(text.replace(/^\uFEFF/, ""));
    if (!header?.length || !rows.length) throw new Error("The CSV has no readings.");
    const columns = header.map(value => value.trim().toLowerCase());
    if (new Set(columns).size !== columns.length) throw new Error("Use unique column names.");
    const combined = columns.includes("dataset");
    const inferred = Object.keys(formats).find(kind => formats[kind].every(key => columns.includes(key)));
    if (!combined && !inferred) throw new Error("Use the measurement template or a CSV exported from Lab results, Weights, Body fat, or Blood pressure. For monitoring, use date,bpm or date,glucose with an optional time column.");
    const markers = new Map(labs.map(([name, unit]) => [name.toLowerCase(),[name,unit]]));
    const result = {labs:[],weight:[],fat:[],bp:[],heart:[],glucose:[]};
    for (const [index, row] of rows.entries()) {
      const fail = message => { throw new Error("Data row " + (index + 1) + " — " + message); };
      if (row.length !== columns.length) fail("column count differs from the header.");
      const value = key => row[columns.indexOf(key)]?.trim() ?? "";
      const kind = combined ? value("dataset").toLowerCase() : inferred;
      if (!Object.hasOwn(formats,kind) || !formats[kind].every(key => columns.includes(key))) fail("unknown dataset or missing required columns.");
      const date = value("date"), time = Date.parse(date);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(time) || new Date(time).toISOString().slice(0,10) !== date) fail("use a valid date in YYYY-MM-DD format.");
      const number = key => {
        const raw = value(key), n = Number(raw);
        if (!raw || !Number.isFinite(n)) fail("invalid number in " + key + ".");
        return n;
      };
      if (kind === "labs") {
        const marker = markers.get(value("marker").toLowerCase());
        if (!marker) fail("unrecognized lab marker.");
        if (value("unit") && value("unit") !== marker[1]) fail("unit differs from the existing marker.");
        result.labs.push([marker[0],date,number("value")]);
      } else if (kind === "heart" || kind === "glucose") {
        const reading = number(kind === "heart" ? "bpm" : "glucose");
        const time = value("time");
        if (reading <= 0 || (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))) fail("use a positive reading and optional HH:MM time.");
        result[kind].push([date,reading,time]);
      } else {
        const readings = formats[kind].slice(1).map(number);
        if (readings.some(n => n <= 0) || (kind === "fat" && readings[0] > 100) || (kind === "bp" && readings[0] < readings[1])) fail("invalid measurement.");
        result[kind].push([date,...readings]);
      }
    }
    return result;
  }

  function mergeRows(base, incoming) {
    const dates = new Set(incoming.map(([date]) => date));
    const seen = new Set();
    return base.filter(([date]) => !dates.has(date)).concat(incoming.filter(row => {
      const key = JSON.stringify(row);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })).sort(([a],[b]) => a.localeCompare(b));
  }

  let imported = null;
  function load(base) {
    const existing = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    imported = existing;
    if (!existing) return base;
    return {
      labs:base.labs.map(([name, unit, lo, hi, group, values]) => {
        const readings = new Map(values);
        for (const [marker,date,value] of existing.labs) if (marker === name) readings.set(date,value);
        return [name,unit,lo,hi,group,[...readings].sort(([a],[b]) => a.localeCompare(b))];
      }),
      weight:mergeRows(base.weight,existing.weight),
      fat:mergeRows(base.fat,existing.fat),
      bp:mergeRows(base.bp,existing.bp)
    };
  }

  function mount(labs) {
    const input = document.getElementById("measurement-csv");
    const status = document.getElementById("measurement-csv-status");
    const reset = document.getElementById("measurement-csv-reset");
    reset.hidden = !sessionStorage.getItem(storageKey);
    if (!reset.hidden) status.textContent = "Imported measurements are active in this browser tab.";
    reset.onclick = () => { sessionStorage.removeItem(storageKey); location.reload(); };
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        const incoming = read(await file.text(), labs);
        const previous = JSON.parse(sessionStorage.getItem(storageKey) || "null");
        if (previous) {
          const labsByKey = new Map([...previous.labs,...incoming.labs].map(row => [row.slice(0,2).join("|"),row]));
          incoming.labs = [...labsByKey.values()];
          for (const kind of ["weight","fat","bp","heart","glucose"]) incoming[kind] = mergeRows(previous[kind] ?? [], incoming[kind]);
        }
        sessionStorage.setItem(storageKey,JSON.stringify(incoming));
        location.reload();
      } catch (error) {
        status.textContent = error.message;
        input.value = "";
      }
    };
  }
  function source(kind, date, fallback = "N1") {
    return imported?.[kind]?.some(row => row[kind === "labs" ? 1 : 0] === date) ? "Imported CSV" : fallback;
  }
  function monitoring() {
    return ["heart","glucose"].flatMap(kind => (imported?.[kind] ?? []).map(([date,value,time]) => ({
      kind,date,value,time,timestamp:time ? date + "T" + time + ":00Z" : date,
      reading:value + (kind === "heart" ? " bpm" : " mmol/L"),source:"Imported CSV"
    })));
  }
  window.measurementCSV = {load,mount,source,monitoring};
})();
