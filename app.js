/* Vernier3D Interactive Project Page Logic (100% Synced with arXiv Preprint, Zero External Chart Deps) */
(function () {
  "use strict";

  // 1. Five Analytical PVMI Virtual Metrology Instruments
  const INSTRUMENTS = [
    {
      id: "surface_caliper",
      title: "surface_caliper(ids_a, ids_b, mode)",
      desc: "Computes surface gaps between targets A and B (3D shortest, vertical, horizontal, normal-projected, or center-to-surface) as the median across k=3 point-disjoint closest trimmed core pairs, checking ray obstructions and returning calibrated 95% confidence intervals plus parallax-optimal witness anchors.",
      badges: ["Disjoint k=3 Median", "Ray Obstruction Check", "Conformal CI95"],
      payload: {
        call: { tool: "surface_caliper", ids_a: ["D004_desk_underside"], ids_b: ["D000_floor"], mode: "vertical_clearance" },
        certificate: {
          value: 0.701,
          unit: "m",
          ci95: [0.679, 0.723],
          bound_type: "exact",
          obstructions: [],
          witness_views: ["v1_side (|cos|=0.04)", "v2_orthogonal"]
        }
      }
    },
    {
      id: "extent_gauge",
      title: "extent_gauge(ids, frame, axis_query)",
      desc: "Measures tail-adaptive quantile extents (0.5%-99.5% on clean axes; 1%-99% on heavy-tailed axes) along gravity or horizontal principal axes, returning floor elevation and local camera-visibility lower_bound occlusion advisories.",
      badges: ["Tail-Adaptive Quantiles", "Occlusion Lower-Bound", "Floor Elevation"],
      payload: {
        call: { tool: "extent_gauge", ids: ["D014_bookshelf_top"], frame: "gravity", axis_query: "y" },
        certificate: {
          value: 0.596,
          unit: "m",
          ci95: [0.571, 0.621],
          bound_type: "lower_bound",
          advisory: "Axis '+y' borders unobserved occluder; recorded as local lower bound."
        }
      }
    },
    {
      id: "clearance_sweeper",
      title: "clearance_sweeper(box_dims, corridor_zone)",
      desc: "Sweeps a rigid box (L, W, H) on a 3 cm voxel grid separating observed FREE/OCCUPIED from unobserved UNKNOWN space, returning PASS, COLLISION, or an uncertainty flag plus bottleneck witness anchors (83.3% BalAcc, +20.0 pp over SOR+Q-OBB across 60 real ScanNet corridors).",
      badges: ["3 cm Tri-State Grid", "FREE / OCC / UNKNOWN", "+20.0 pp Corridor BalAcc"],
      payload: {
        call: { tool: "clearance_sweeper", box_dims: [0.52, 0.35, 0.65], corridor_zone: "bed_desk_corridor" },
        certificate: {
          status: "PASS",
          min_margin_m: 0.058,
          ci95_m: [0.024, 0.092],
          unknown_fraction: 0.0
        }
      }
    },
    {
      id: "cross_section_slicer",
      title: "cross_section_slicer(axis, level, slab_thickness)",
      desc: "Projects a slab of trimmed core datums into a distortion-free 2D orthographic metric blueprint (0.5 m / 1.0 m grid) and computes non-convex room floor area via hole-filled 2D occupancy (78.86% MRA vs. 20.68% OBB).",
      badges: ["Orthographic Blueprint", "Non-Convex Occupancy", "78.86% RoomSz MRA"],
      payload: {
        call: { tool: "cross_section_slicer", axis: "z", level: 0.55, slab_thickness: 0.20 },
        output: {
          sliced_datums: ["D001_bed", "D002_desk", "D005_chair", "D009_door"],
          room_footprint_m2: 11.2,
          ci95_m2: [10.6, 11.8]
        }
      }
    },
    {
      id: "datum_refiner",
      title: "datum_refiner(datum_id, tightening_factor)",
      desc: "On-demand hierarchical local splitting: re-runs ASDD Stage 2 locally with tightened normal/planarity thresholds whenever sub-part precision is needed — cutting ScanNet chair-seat MAE to 1.52 cm (2.9x below masked RANSAC, 24.9x below SOR+Q-OBB).",
      badges: ["On-Demand Splitting", "1.52 cm Chair-Seat MAE", "591x Compression"],
      payload: {
        call: { tool: "datum_refiner", datum_id: "D007_chair", tightening_factor: 0.45 },
        output: {
          new_datum_ids: ["D007_0_chair_seat", "D007_1_chair_backrest"],
          seat_height_m: 0.462,
          triggered_subset_mae_drop: "7.38 cm -> 4.49 cm (-39.2%)"
        }
      }
    }
  ];

  // 2. Official VSI-Bench ScanNet Data (88 scenes, 1,047 Qs, 0%-5% floaters, native room estimators)
  const VSI_DATA = {
    overall: {
      label: "Overall Avg (4 Metric Tasks, Native RoomFP)",
      rates: [0, 1, 2, 5],
      series: [
        { name: "Vernier3D (Ours)", color: "#059669", dash: "", vals: [88.20, 88.19, 88.14, 88.38] },
        { name: "Raw-Mask", color: "#d97706", dash: "", vals: [74.66, 53.53, 46.93, 39.78] },
        { name: "OBB-Box (Whole-Object)", color: "#dc2626", dash: "", vals: [73.58, 42.42, 34.69, 29.34] },
        { name: "OBB-Centroid", color: "#4f46e5", dash: "6,4", vals: [58.53, 40.30, 36.82, 34.47] }
      ]
    },
    size: {
      label: "Object Size Estimation (356 Qs, MRA)",
      rates: [0, 1, 2, 5],
      series: [
        { name: "Vernier3D (Ours)", color: "#059669", dash: "", vals: [92.08, 92.10, 92.05, 92.25] },
        { name: "OBB / Raw-Mask", color: "#dc2626", dash: "", vals: [95.84, 41.99, 28.43, 21.54] }
      ]
    },
    abs: {
      label: "Absolute Distance (345 Qs, MRA)",
      rates: [0, 1, 2, 5],
      series: [
        { name: "Vernier3D (Ours)", color: "#059669", dash: "", vals: [86.52, 86.75, 86.96, 87.16] },
        { name: "Raw-Mask", color: "#d97706", dash: "", vals: [87.91, 79.45, 69.65, 57.30] },
        { name: "OBB-Box", color: "#dc2626", dash: "", vals: [85.57, 38.49, 26.90, 22.20] },
        { name: "OBB-Centroid", color: "#4f46e5", dash: "6,4", vals: [35.83, 35.86, 35.83, 35.88] }
      ]
    },
    rel: {
      label: "Relative Distance (258 Qs, 4-Way MCQ)",
      rates: [0, 1, 2, 5],
      series: [
        { name: "Vernier3D (Ours)", color: "#059669", dash: "", vals: [95.35, 95.35, 94.96, 95.35] },
        { name: "Raw-Mask", color: "#d97706", dash: "", vals: [94.19, 91.09, 88.37, 89.15] },
        { name: "OBB-Box", color: "#dc2626", dash: "", vals: [92.25, 87.60, 82.17, 79.46] },
        { name: "OBB-Centroid", color: "#4f46e5", dash: "6,4", vals: [81.78, 81.78, 81.78, 81.78] }
      ]
    },
    room: {
      label: "Room Size Estimation (88 Qs, MRA)",
      rates: [0, 1, 2, 5],
      series: [
        { name: "Vernier3D (2D Occupancy)", color: "#059669", dash: "", vals: [78.86, 78.64, 78.52, 78.75] },
        { name: "OBB / Raw Bounding Area", color: "#dc2626", dash: "", vals: [20.68, 1.59, 1.25, 1.02] }
      ]
    }
  };

  // 3. Five Real Published 3DGS Segmentors on 11 SplatSeg-360 Scenes (Table 3, Zero Synthetic Noise)
  const GS3D_MODELS = [
    { name: "Click-Gaussian (ECCV'24)", short: "Click-G", miou: 68.4, obb: 9.3, raw: 39.5, ror: 53.9, sor: 72.2, ver: 77.0, szRaw: 2.1, szVer: 78.3, gapRaw: 61.2, gapVer: 79.7, errRaw: 159.2, errVer: 17.4, pairs: 283 },
    { name: "LUDVIG (ICCV'25)", short: "LUDVIG", miou: 61.7, obb: 23.5, raw: 40.4, ror: 48.7, sor: 53.0, ver: 69.6, szRaw: 25.9, szVer: 71.3, gapRaw: 47.5, gapVer: 72.0, errRaw: 120.8, errVer: 27.4, pairs: 318 },
    { name: "FlashSplat (ECCV'24)", short: "FlashSplat", miou: 56.0, obb: 9.3, raw: 19.6, ror: 33.7, sor: 47.1, ver: 53.0, szRaw: 6.2, szVer: 75.7, gapRaw: 36.3, gapVer: 63.5, errRaw: 171.0, errVer: 33.6, pairs: 327 },
    { name: "GaussianCut (NeurIPS'24)", short: "GCut", miou: 51.2, obb: 21.0, raw: 42.4, ror: 58.6, sor: 60.2, ver: 76.9, szRaw: 22.0, szVer: 76.4, gapRaw: 60.0, gapVer: 77.5, errRaw: 105.9, errVer: 17.1, pairs: 297 },
    { name: "iSegMan (CVPR'25)", short: "iSegMan", miou: 42.8, obb: 16.7, raw: 32.4, ror: 53.4, sor: 51.5, ver: 67.3, szRaw: 17.0, szVer: 66.5, gapRaw: 46.1, gapVer: 70.5, errRaw: 156.8, errVer: 35.1, pairs: 327 }
  ];

  // --- Render PVMI Instrument Explorer ---
  function initInstruments() {
    const tabBar = document.getElementById("instrumentTabs");
    const detail = document.getElementById("instrumentDetail");
    if (!tabBar || !detail) return;

    function select(inst) {
      Array.from(tabBar.children).forEach((b) => b.classList.toggle("active", b.dataset.id === inst.id));
      const badgesHtml = inst.badges.map((b) => `<span class="inst-badge">${b}</span>`).join("");
      detail.innerHTML = `
        <div class="inst-desc">
          <h4>${inst.title}</h4>
          <p>${inst.desc}</p>
          <div class="inst-badges">${badgesHtml}</div>
        </div>
        <pre class="inst-code">${JSON.stringify(inst.payload, null, 2)}</pre>
      `;
    }

    INSTRUMENTS.forEach((inst, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn" + (idx === 0 ? " active" : "");
      btn.dataset.id = inst.id;
      btn.textContent = inst.id;
      btn.addEventListener("click", () => select(inst));
      tabBar.appendChild(btn);
    });
    select(INSTRUMENTS[0]);
  }

  // --- Render Interactive VSI-Bench Floater Stress Chart ---
  function initVsiChart() {
    const tabs = document.getElementById("vsiTaskTabs");
    const wrap = document.getElementById("vsiChartContainer");
    const aside = document.getElementById("vsiChartStats");
    if (!tabs || !wrap || !aside) return;

    const tabDefs = [
      ["overall", "Overall Avg"],
      ["size", "ObjSize"],
      ["abs", "AbsDist"],
      ["rel", "RelDist"],
      ["room", "RoomSz"]
    ];

    function render(key) {
      const cfg = VSI_DATA[key];
      Array.from(tabs.children).forEach((b) => b.classList.toggle("active", b.dataset.key === key));

      const W = 580, H = 300, pl = 52, pr = 26, pt = 24, pb = 42;
      const pw = W - pl - pr, ph = H - pt - pb;
      const tx = (r) => pl + (r / 5) * pw;
      const ty = (v) => pt + ph - (v / 100) * ph;

      let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
      [0, 20, 40, 60, 80, 100].forEach((y) => {
        const yy = ty(y);
        svg += `<line x1="${pl}" y1="${yy}" x2="${W - pr}" y2="${yy}" stroke="#e2e8f0" stroke-width="1"/>`;
        svg += `<text x="${pl - 8}" y="${yy + 4}" text-anchor="end" font-size="11" fill="#64748b">${y}%</text>`;
      });
      cfg.rates.forEach((r) => {
        const xx = tx(r);
        svg += `<line x1="${xx}" y1="${pt}" x2="${xx}" y2="${pt + ph}" stroke="#f1f5f9" stroke-width="1"/>`;
        svg += `<text x="${xx}" y="${pt + ph + 18}" text-anchor="middle" font-size="11" fill="#475569">${r}%</text>`;
      });
      svg += `<line x1="${pl}" y1="${pt}" x2="${pl}" y2="${pt + ph}" stroke="#334155" stroke-width="1.5"/>`;
      svg += `<line x1="${pl}" y1="${pt + ph}" x2="${W - pr}" y2="${pt + ph}" stroke="#334155" stroke-width="1.5"/>`;
      svg += `<text x="${pl + pw / 2}" y="${H - 6}" text-anchor="middle" font-size="12" fill="#334155" font-weight="600">Floating Outlier Contamination Rate (%)</text>`;

      cfg.series.forEach((s) => {
        const pts = cfg.rates.map((r, i) => `${tx(r).toFixed(1)},${ty(s.vals[i]).toFixed(1)}`).join(" ");
        const sw = s.name.startsWith("Vernier3D") ? 3.2 : 2.2;
        const da = s.dash ? ` stroke-dasharray="${s.dash}"` : "";
        svg += `<polyline fill="none" stroke="${s.color}" stroke-width="${sw}"${da} points="${pts}"/>`;
        cfg.rates.forEach((r, i) => {
          const x = tx(r), y = ty(s.vals[i]);
          svg += `<circle cx="${x}" cy="${y}" r="${s.name.startsWith("Vernier3D") ? 4.5 : 3.5}" fill="${s.color}" stroke="#fff" stroke-width="1.2"/>`;
          if (i === 0 || i === cfg.rates.length - 1) {
            const dy = s.name.startsWith("Vernier3D") ? -9 : 14;
            svg += `<text x="${x}" y="${y + dy}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${s.color}">${s.vals[i].toFixed(1)}</text>`;
          }
        });
      });
      svg += `</svg>`;
      wrap.innerHTML = svg;

      const rows = cfg.series.map((s) => {
        const delta = (s.vals[3] - s.vals[0]).toFixed(1);
        const sign = Number(delta) >= 0 ? "+" : "";
        return `
          <div class="aside-metric">
            <span style="display:flex;align-items:center;gap:7px;">
              <span style="width:10px;height:10px;border-radius:50%;background:${s.color};display:inline-block;"></span>
              <strong>${s.name}</strong>
            </span>
            <span style="font-family:var(--font-mono);font-size:12.5px;">
              ${s.vals[0].toFixed(1)}% &rarr; <strong>${s.vals[3].toFixed(1)}%</strong> (${sign}${delta})
            </span>
          </div>
        `;
      }).join("");
      aside.innerHTML = `
        <div class="aside-title">${cfg.label}</div>
        <div style="font-size:12.5px;color:var(--ink-muted);margin-bottom:10px;">0% Clean &rarr; 5% Floaters Drift</div>
        ${rows}
      `;
    }

    tabDefs.forEach(([k, lbl], idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn" + (idx === 0 ? " active" : "");
      btn.dataset.key = k;
      btn.textContent = lbl;
      btn.addEventListener("click", () => render(k));
      tabs.appendChild(btn);
    });
    render("overall");
  }

  // --- Render Autonomous VLMs & Head-to-Head Published 3D Agents Chart (Interactive Toggle!) ---
  function initVlmChart() {
    const el = document.getElementById("vlmChartContainer");
    const tabs = document.getElementById("vlmModeTabs");
    const sub = document.getElementById("vlmChartSubtitle");
    if (!el) return;

    function render7Vlms() {
      if (sub) {
        sub.innerHTML = `Autonomous OBB tools degrade 5/7 VLMs below Pure RGB, while Vernier3D lifts all 7 VLMs to <strong>78.6%&ndash;90.1%</strong> (open 8B Qwen3 <strong>83.3%</strong> beats Pure Gemini 3.8 <strong>49.7%</strong> at $0.04/100 Qs).`;
      }
      const W = 540, H = 278, pl = 38, pr = 10, pt = 30, pb = 48;
      const ph = H - pt - pb;
      const ty = (v) => pt + ph - (v / 104) * ph;

      const groups = [
        { label: "Gem 3.8", sub: "Closed", bars: [{ v: 49.7, lo: 41.6, hi: 57.8, c: "#94a3b8" }, { v: 46.4, lo: 38.1, hi: 54.7, c: "#ef4444" }, { v: 79.2, lo: 72.1, hi: 86.0, c: "#059669" }] },
        { label: "DS-Flash", sub: "Closed", bars: [{ v: 43.0, lo: 35.2, hi: 50.9, c: "#94a3b8" }, { v: 37.1, lo: 29.1, hi: 45.1, c: "#ef4444" }, { v: 88.2, lo: 83.4, hi: 92.5, c: "#059669" }] },
        { label: "Qwen3 8B", sub: "Open 8B", bars: [{ v: 37.4, lo: 30.1, hi: 44.8, c: "#94a3b8" }, { v: 37.4, lo: 29.4, hi: 45.4, c: "#ef4444" }, { v: 83.3, lo: 76.6, hi: 89.3, c: "#059669" }] },
        { label: "Qwen3 235B", sub: "Open MoE", bars: [{ v: 33.9, lo: 26.7, hi: 41.4, c: "#94a3b8" }, { v: 33.3, lo: 25.3, hi: 41.4, c: "#ef4444" }, { v: 80.6, lo: 74.7, hi: 86.2, c: "#059669" }] },
        { label: "Llama-4", sub: "Open MoE", bars: [{ v: 40.0, lo: 31.8, hi: 48.2, c: "#94a3b8" }, { v: 35.3, lo: 27.5, hi: 43.4, c: "#ef4444" }, { v: 90.1, lo: 85.9, hi: 93.6, c: "#059669" }] },
        { label: "GLM-4.6V", sub: "Open", bars: [{ v: 39.0, lo: 31.3, hi: 46.7, c: "#94a3b8" }, { v: 32.3, lo: 24.7, hi: 40.4, c: "#ef4444" }, { v: 78.6, lo: 71.9, hi: 84.9, c: "#059669" }] },
        { label: "Gemma-3", sub: "Open 27B", bars: [{ v: 33.0, lo: 25.5, hi: 40.8, c: "#94a3b8" }, { v: 33.3, lo: 25.5, hi: 41.2, c: "#ef4444" }, { v: 81.5, lo: 76.1, hi: 86.7, c: "#059669" }] }
      ];

      let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
      [0, 20, 40, 60, 80, 100].forEach((y) => {
        const yy = ty(y);
        svg += `<line x1="${pl}" y1="${yy}" x2="${W - pr}" y2="${yy}" stroke="#e2e8f0" stroke-width="1"/>`;
        svg += `<text x="${pl - 5}" y="${yy + 3.5}" text-anchor="end" font-size="9.5" fill="#64748b">${y}%</text>`;
      });
      svg += `<line x1="${pl}" y1="${pt + ph}" x2="${W - pr}" y2="${pt + ph}" stroke="#334155" stroke-width="1.5"/>`;

      const leg = [["Pure RGB", "#94a3b8", 42], ["Auto +OBB", "#ef4444", 150], ["Auto +Vernier3D (95% CI)", "#059669", 268]];
      leg.forEach(([lbl, col, lx]) => {
        svg += `<rect x="${lx}" y="6" width="11" height="11" rx="2" fill="${col}"/>`;
        svg += `<text x="${lx + 15}" y="15" font-size="11" font-weight="600" fill="#334155">${lbl}</text>`;
      });

      const step = (W - pl - pr) / groups.length;
      groups.forEach((g, gi) => {
        const gx = pl + gi * step + 10;
        g.bars.forEach((b, i) => {
          const bx = gx + i * 17;
          const bw = 15;
          const top = ty(b.v);
          const h = pt + ph - top;
          svg += `<rect x="${bx}" y="${top}" width="${bw}" height="${h}" rx="2.5" fill="${b.c}"/>`;
          const cx = bx + bw / 2;
          svg += `<line x1="${cx}" y1="${ty(b.lo)}" x2="${cx}" y2="${ty(b.hi)}" stroke="#0f172a" stroke-width="1.1"/>`;
          if (i === 2) {
            svg += `<text x="${cx}" y="${ty(b.hi) - 3}" text-anchor="middle" font-size="8.8" font-weight="700" fill="#059669">${b.v.toFixed(1)}</text>`;
          }
        });
        if (gi === 2) {
          svg += `<line x1="${pl + gi * step}" y1="${pt}" x2="${pl + gi * step}" y2="${pt + ph + 28}" stroke="#cbd5e1" stroke-dasharray="3,3" stroke-width="1.2"/>`;
        }
        svg += `<text x="${gx + 24}" y="${H - 22}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0f172a">${g.label}</text>`;
        svg += `<text x="${gx + 24}" y="${H - 9}" text-anchor="middle" font-size="8" fill="#64748b">${g.sub}</text>`;
      });
      svg += `</svg>`;
      el.innerHTML = svg;
    }

    function renderAgentsAndZeroGT() {
      if (sub) {
        sub.innerHTML = `Identical 100 Qs &amp; 3D inputs: Vernier3D beats <strong>Agent3D-Zero (+56.1 pp)</strong>, official <strong>VADAR (+51.7 / +21.1 pp)</strong>, and <strong>NVIDIA SpaceTools (+35.1 / +12.5 pp)</strong>, reaching <strong>75.5%</strong> Zero-GT on Llama-4.`;
      }
      const W = 540, H = 278, pl = 138, pr = 46, pt = 22, pb = 28;
      const pw = W - pl - pr, ph = H - pt - pb;
      const tx = (v) => pl + (v / 100) * pw;

      const rows = [
        { lbl: "Agent3D-Zero (BEV)", v: 32.1, c: "#94a3b8" },
        { lbl: "VADAR (Ctrl 2%)", v: 36.5, c: "#f59e0b" },
        { lbl: "SpaceTools (Ctrl 2%)", v: 53.1, c: "#6366f1" },
        { lbl: "Vernier3D (Ctrl, DS)", v: 88.2, c: "#059669", bold: true },
        { lbl: "VADAR (Zero-GT)", v: 51.5, c: "#f59e0b" },
        { lbl: "SpaceTools (Zero-GT)", v: 60.1, c: "#6366f1" },
        { lbl: "Vernier3D (Zero-GT, DS)", v: 72.6, c: "#059669", bold: true },
        { lbl: "Vernier3D (Zero-GT, Lla4)", v: 75.5, c: "#0284c7", bold: true }
      ];

      let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
      [0, 20, 40, 60, 80, 100].forEach((x) => {
        const xx = tx(x);
        svg += `<line x1="${xx}" y1="${pt}" x2="${xx}" y2="${pt + ph}" stroke="#e2e8f0" stroke-width="1"/>`;
        svg += `<text x="${xx}" y="${H - 8}" text-anchor="middle" font-size="9.5" fill="#64748b">${x}%</text>`;
      });

      const rh = ph / rows.length;
      rows.forEach((r, i) => {
        const y = pt + i * rh + 4;
        const bh = rh - 8;
        if (i === 4) {
          svg += `<line x1="12" y1="${y - 4}" x2="${W - 10}" y2="${y - 4}" stroke="#cbd5e1" stroke-dasharray="3,3" stroke-width="1.2"/>`;
        }
        svg += `<text x="${pl - 8}" y="${y + bh / 2 + 3.5}" text-anchor="end" font-size="10" font-weight="${r.bold ? "700" : "500"}" fill="${r.bold ? "#0f172a" : "#475569"}">${r.lbl}</text>`;
        svg += `<rect x="${pl}" y="${y}" width="${tx(r.v) - pl}" height="${bh}" rx="3" fill="${r.c}"/>`;
        svg += `<text x="${tx(r.v) + 5}" y="${y + bh / 2 + 3.5}" font-size="10" font-weight="700" fill="${r.c}">${r.v.toFixed(1)}%</text>`;
      });
      svg += `</svg>`;
      el.innerHTML = svg;
    }

    if (tabs) {
      [["vlms", "7 VLMs"], ["agents", "3D Agents & Zero-GT"]].forEach(([k, lbl], idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tab-btn" + (idx === 0 ? " active" : "");
        btn.textContent = lbl;
        btn.addEventListener("click", () => {
          Array.from(tabs.children).forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          if (k === "vlms") render7Vlms();
          else renderAgentsAndZeroGT();
        });
        tabs.appendChild(btn);
      });
    }
    render7Vlms();
  }

  // --- Render Outdoor Unmodified-GT KITTI-360 0%-5% Gap MAE Chart (Exact Table A6a) ---
  function initKittiChart() {
    const el = document.getElementById("kittiChartContainer");
    if (!el) return;
    const W = 500, H = 265, pl = 52, pr = 22, pt = 28, pb = 42;
    const pw = W - pl - pr, ph = H - pt - pb;
    const rates = [0, 1, 2, 5];
    const tx = (r) => pl + (r / 5) * pw;
    const ty = (v) => pt + ph - (v / 165) * ph;

    const series = [
      { name: "OBB-Box", col: "#dc2626", dash: "", vals: [99.74, 113.28, 118.47, 150.73], dy: -9 },
      { name: "Raw-Mask", col: "#d97706", dash: "", vals: [0.00, 15.41, 24.48, 51.50], dy: -9 },
      { name: "SOR (k-NN)", col: "#64748b", dash: "5,4", vals: [16.71, 15.17, 13.06, 13.58], dy: 14 },
      { name: "Vernier3D (Ours)", col: "#059669", dash: "", vals: [14.20, 14.98, 14.16, 17.27], dy: -9 }
    ];

    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
    [0, 40, 80, 120, 160].forEach((y) => {
      const yy = ty(y);
      svg += `<line x1="${pl}" y1="${yy}" x2="${W - pr}" y2="${yy}" stroke="#e2e8f0" stroke-width="1"/>`;
      svg += `<text x="${pl - 8}" y="${yy + 4}" text-anchor="end" font-size="10.5" fill="#64748b">${y} cm</text>`;
    });
    rates.forEach((r) => {
      svg += `<text x="${tx(r)}" y="${pt + ph + 18}" text-anchor="middle" font-size="11" fill="#475569">${r}%</text>`;
    });
    svg += `<line x1="${pl}" y1="${pt}" x2="${pl}" y2="${pt + ph}" stroke="#334155" stroke-width="1.5"/>`;
    svg += `<line x1="${pl}" y1="${pt + ph}" x2="${W - pr}" y2="${pt + ph}" stroke="#334155" stroke-width="1.5"/>`;
    svg += `<text x="${pl + pw / 2}" y="${H - 6}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#334155">Unmodified-GT LiDAR Outlier Rate (%) &mdash; Lower MAE is Better</text>`;

    series.forEach((s) => {
      const pts = rates.map((r, i) => `${tx(r).toFixed(1)},${ty(s.vals[i]).toFixed(1)}`).join(" ");
      const da = s.dash ? ` stroke-dasharray="${s.dash}"` : "";
      svg += `<polyline fill="none" stroke="${s.col}" stroke-width="${s.name.startsWith("Vernier3D") ? 3.2 : 2.1}"${da} points="${pts}"/>`;
      rates.forEach((r, i) => {
        svg += `<circle cx="${tx(r)}" cy="${ty(s.vals[i])}" r="${s.name.startsWith("Vernier3D") ? 4.2 : 3.4}" fill="${s.col}" stroke="#fff" stroke-width="1.1"/>`;
      });
      svg += `<text x="${tx(5) - 4}" y="${ty(s.vals[3]) + s.dy}" text-anchor="end" font-size="10.2" font-weight="700" fill="${s.col}">${s.name}: ${s.vals[3].toFixed(1)} cm</text>`;
    });
    svg += `</svg>`;
    el.innerHTML = svg;
  }

  // --- Render Interactive 5 Real 3DGS Segmentors mIoU vs. Metrology Chart (SplatSeg-360) ---
  function initGs3dChart() {
    const wrap = document.getElementById("gs3dChartContainer");
    const card = document.getElementById("gs3dDetailCard");
    if (!wrap || !card) return;

    let selectedIdx = 0;

    function renderDetail(m) {
      const gainRaw = (m.ver - m.raw).toFixed(1);
      const gainSor = (m.ver - m.sor).toFixed(1);
      card.innerHTML = `
        <div class="aside-title" style="color:var(--blue);">${m.name}</div>
        <div style="font-size:12.5px;color:var(--ink-muted);margin-bottom:10px;">
          11 Real SplatSeg-360 Scenes (DesktopObjects360 &amp; Residence360) &middot; ${m.pairs} pairs &middot; Click any point
        </div>
        <div class="aside-metric"><span>Real 3D Seg mIoU</span><strong style="font-family:var(--font-mono);">${m.miou.toFixed(1)}%</strong></div>
        <div class="aside-metric"><span>OBB / Raw-Mask Avg</span><strong style="color:var(--amber);font-family:var(--font-mono);">${m.obb.toFixed(1)}% / ${m.raw.toFixed(1)}%</strong></div>
        <div class="aside-metric"><span>ROR+LCC / SOR+Q-OBB</span><strong style="color:var(--ink-muted);font-family:var(--font-mono);">${m.ror.toFixed(1)}% / ${m.sor.toFixed(1)}%</strong></div>
        <div class="aside-metric"><span><strong>+ Vernier3D (15.9&times; faster)</strong></span><strong style="color:var(--emerald);font-family:var(--font-mono);">${m.ver.toFixed(1)}% (+${gainSor} vs. SOR, +${gainRaw} vs. Raw)</strong></div>
        <div class="aside-metric"><span>ObjSize MRA (Raw &rarr; Ours)</span><strong style="font-family:var(--font-mono);">${m.szRaw}% &rarr; ${m.szVer}%</strong></div>
        <div class="aside-metric"><span>AbsGap MRA (Raw &rarr; Ours)</span><strong style="font-family:var(--font-mono);">${m.gapRaw}% &rarr; ${m.gapVer}%</strong></div>
        <div class="aside-metric"><span>Size Rel. Error (Raw &rarr; Ours)</span><strong style="font-family:var(--font-mono);">${m.errRaw}% &rarr; ${m.errVer}%</strong></div>
      `;
    }

    function renderChart() {
      const W = 560, H = 310, pl = 52, pr = 26, pt = 34, pb = 44;
      const pw = W - pl - pr, ph = H - pt - pb;
      const tx = (miou) => pl + ((miou - 38) / 36) * pw;
      const ty = (v) => pt + ph - (v / 88) * ph;

      let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
      svg += `<defs><marker id="arrG" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><polygon points="0 0, 7 3.5, 0 7" fill="#059669"/></marker></defs>`;
      [0, 20, 40, 60, 80].forEach((y) => {
        svg += `<line x1="${pl}" y1="${ty(y)}" x2="${W - pr}" y2="${ty(y)}" stroke="#e2e8f0" stroke-width="1"/>`;
        svg += `<text x="${pl - 8}" y="${ty(y) + 4}" text-anchor="end" font-size="11" fill="#64748b">${y}%</text>`;
      });
      [40, 50, 60, 70].forEach((x) => {
        svg += `<line x1="${tx(x)}" y1="${pt}" x2="${tx(x)}" y2="${pt + ph}" stroke="#f1f5f9" stroke-width="1"/>`;
        svg += `<text x="${tx(x)}" y="${pt + ph + 18}" text-anchor="middle" font-size="11" fill="#475569">${x}%</text>`;
      });
      svg += `<line x1="${pl}" y1="${pt}" x2="${pl}" y2="${pt + ph}" stroke="#334155" stroke-width="1.5"/>`;
      svg += `<line x1="${pl}" y1="${pt + ph}" x2="${W - pr}" y2="${pt + ph}" stroke="#334155" stroke-width="1.5"/>`;
      svg += `<text x="${pl + pw / 2}" y="${H - 6}" text-anchor="middle" font-size="12" font-weight="600" fill="#334155">Real Published 3DGS Segmentation mIoU (%) &mdash; SplatSeg-360</text>`;

      svg += `<circle cx="52" cy="14" r="4" fill="#dc2626"/><text x="60" y="18" font-size="10.5" font-weight="600" fill="#334155">OBB</text>`;
      svg += `<circle cx="115" cy="14" r="4" fill="#d97706"/><text x="123" y="18" font-size="10.5" font-weight="600" fill="#334155">Raw Mask</text>`;
      svg += `<circle cx="218" cy="14" r="4" fill="#64748b"/><text x="226" y="18" font-size="10.5" font-weight="600" fill="#334155">SOR+Q-OBB</text>`;
      svg += `<circle cx="332" cy="14" r="4.8" fill="#059669"/><text x="342" y="18" font-size="10.5" font-weight="700" fill="#059669">+Vernier3D (+12.0 pp vs. SOR)</text>`;

      GS3D_MODELS.forEach((m, idx) => {
        const x = tx(m.miou);
        const active = idx === selectedIdx;
        svg += `<g class="gs3d-node" data-idx="${idx}" style="cursor:pointer;">`;
        if (active) {
          svg += `<rect x="${x - 16}" y="${pt}" width="32" height="${ph}" rx="6" fill="rgba(5,150,105,0.08)"/>`;
        }
        svg += `<line x1="${x}" y1="${ty(m.raw) - 5}" x2="${x}" y2="${ty(m.ver) + 7}" stroke="#059669" stroke-width="${active ? 3 : 2}" marker-end="url(#arrG)"/>`;
        svg += `<circle cx="${x}" cy="${ty(m.obb)}" r="${active ? 4.8 : 3.8}" fill="#dc2626" stroke="#fff" stroke-width="1.2"/>`;
        svg += `<circle cx="${x}" cy="${ty(m.raw)}" r="${active ? 5 : 4}" fill="#d97706" stroke="#fff" stroke-width="1.2"/>`;
        svg += `<circle cx="${x}" cy="${ty(m.sor)}" r="${active ? 5 : 4}" fill="#64748b" stroke="#fff" stroke-width="1.2"/>`;
        svg += `<circle cx="${x}" cy="${ty(m.ver)}" r="${active ? 6.5 : 5.5}" fill="#059669" stroke="#fff" stroke-width="1.5"/>`;
        svg += `<text x="${x}" y="${ty(m.ver) - 10}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">${m.short}</text>`;
        svg += `</g>`;
      });

      svg += `</svg>`;
      wrap.innerHTML = svg;
      wrap.querySelectorAll(".gs3d-node").forEach((node) => {
        node.addEventListener("click", () => {
          selectedIdx = Number(node.dataset.idx);
          renderChart();
          renderDetail(GS3D_MODELS[selectedIdx]);
        });
      });
    }

    renderChart();
    renderDetail(GS3D_MODELS[selectedIdx]);
  }

  // --- Gallery Filter Tabs & Lightbox ---
  function initGalleryAndLightbox() {
    const tabs = document.getElementById("galleryTabs");
    const items = document.querySelectorAll("#galleryGrid .gallery-item");
    if (tabs) {
      tabs.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          tabs.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const f = btn.dataset.filter;
          items.forEach((it) => {
            it.classList.toggle("hidden", f !== "all" && it.dataset.cat !== f);
          });
        });
      });
    }

    const lb = document.getElementById("lightbox");
    const lbImg = document.getElementById("lightboxImg");
    const lbCap = document.getElementById("lightboxCap");
    const lbClose = document.getElementById("lightboxClose");

    function closeLb() {
      lb.classList.remove("open");
      lb.setAttribute("aria-hidden", "true");
    }

    document.querySelectorAll(".zoomable").forEach((img) => {
      img.addEventListener("click", () => {
        lbImg.src = img.src;
        lbImg.alt = img.alt;
        lbCap.textContent = img.dataset.caption || img.alt;
        lb.classList.add("open");
        lb.setAttribute("aria-hidden", "false");
      });
    });
    lbClose.addEventListener("click", closeLb);
    lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLb(); });
  }

  // --- Copy BibTeX ---
  function initCopyBib() {
    const btn = document.getElementById("copyBibBtn");
    const code = document.getElementById("bibtexCode");
    if (!btn || !code) return;
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.innerText);
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = "Copy BibTeX"; }, 1800);
      } catch (_) {
        const range = document.createRange();
        range.selectNodeContents(code);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand("copy");
        sel.removeAllRanges();
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = "Copy BibTeX"; }, 1800);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initInstruments();
    initVsiChart();
    initVlmChart();
    initKittiChart();
    initGs3dChart();
    initGalleryAndLightbox();
    initCopyBib();
  });
})();
