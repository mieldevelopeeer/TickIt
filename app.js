(function () {
  "use strict";

  const STORAGE_KEY = "tickit_studio_state_v1";

  const PAPER_SIZES = {
    a4: { label: "A4", w: 210, h: 297 },
    letter: { label: "US Letter", w: 215.9, h: 279.4 },
    legal: { label: "US Legal", w: 215.9, h: 355.6 },
  };

  const FONT_STACKS = {
    sans: 'Arial, Helvetica, "Liberation Sans", sans-serif',
    modern: '"Segoe UI", system-ui, -apple-system, sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    mono: 'Consolas, "Courier New", monospace',
  };

  const PRESETS = {
    classic: {
      leftBgColor: "#000000",
      leftTextColor: "#ffffff",
      centerBgColor: "#ffffff",
      centerTextColor: "#111111",
      rightBgColor: "#ffffff",
      rightTextColor: "#000000",
      accentColor: "#ffb703",
      borderColor: "#000000",
      borderWidth: 2,
      cornerRadius: 0,
      numberOutline: true,
      showWatermark: true,
      showPerforation: true,
    },
    midnight: {
      leftBgColor: "#0f172a",
      leftTextColor: "#f8fafc",
      centerBgColor: "#ffffff",
      centerTextColor: "#0f172a",
      rightBgColor: "#f8fafc",
      rightTextColor: "#0f172a",
      accentColor: "#eab308",
      borderColor: "#0f172a",
      borderWidth: 2,
      cornerRadius: 4,
      numberOutline: false,
      showWatermark: true,
      showPerforation: true,
    },
    crimson: {
      leftBgColor: "#7f1d1d",
      leftTextColor: "#fffbeb",
      centerBgColor: "#fffdf7",
      centerTextColor: "#450a0a",
      rightBgColor: "#fffbeb",
      rightTextColor: "#7f1d1d",
      accentColor: "#f59e0b",
      borderColor: "#7f1d1d",
      borderWidth: 2,
      cornerRadius: 6,
      numberOutline: false,
      showWatermark: true,
      showPerforation: true,
    },
    ocean: {
      leftBgColor: "#0f766e",
      leftTextColor: "#ffffff",
      centerBgColor: "#ffffff",
      centerTextColor: "#0f172a",
      rightBgColor: "#f0fdfa",
      rightTextColor: "#134e4a",
      accentColor: "#38bdf8",
      borderColor: "#0f766e",
      borderWidth: 1.5,
      cornerRadius: 6,
      numberOutline: false,
      showWatermark: true,
      showPerforation: true,
    },
    minimal: {
      leftBgColor: "#ffffff",
      leftTextColor: "#111111",
      centerBgColor: "#ffffff",
      centerTextColor: "#111111",
      rightBgColor: "#ffffff",
      rightTextColor: "#111111",
      accentColor: "#e2e8f0",
      borderColor: "#111111",
      borderWidth: 1.5,
      cornerRadius: 0,
      numberOutline: false,
      showWatermark: false,
      showPerforation: true,
    },
    royal: {
      leftBgColor: "#312e81",
      leftTextColor: "#ffffff",
      centerBgColor: "#ffffff",
      centerTextColor: "#1e1b4b",
      rightBgColor: "#fdf4ff",
      rightTextColor: "#312e81",
      accentColor: "#ec4899",
      borderColor: "#312e81",
      borderWidth: 2,
      cornerRadius: 8,
      numberOutline: false,
      showWatermark: true,
      showPerforation: true,
    },
  };

  function getDefaultState() {
    return {
      preset: "classic",
      ticketCount: 50,
      startNumber: 1,
      zeroPad: 3,
      stepNumber: 1,
      numberPrefix: "",
      numberSuffix: "",
      ticketLabel: "Ticket No.",
      useCustomList: false,
      customNumberList: "001\n002\n003\n004\n005",

      fields: [
        { id: "f1", label: "Name:", type: "line", value: "" },
        { id: "f2", label: "Address:", type: "line", value: "" },
      ],
      headerTitle: "",
      footerNote: "",
      lineStyle: "solid",
      fieldFontSize: 10,
      fieldGap: 14,

      ticketWidthMm: 180,
      ticketHeightMm: 52,
      leftStubPct: 25,
      rightStubPct: 20,
      showLeftStub: true,
      showRightStub: true,
      showPerforation: true,
      showWatermark: true,

      leftBgColor: "#000000",
      leftTextColor: "#ffffff",
      centerBgColor: "#ffffff",
      centerTextColor: "#111111",
      rightBgColor: "#ffffff",
      rightTextColor: "#000000",
      accentColor: "#ffb703",
      borderColor: "#000000",
      borderWidth: 2,
      cornerRadius: 0,

      fontFamily: "sans",
      leftNumberSize: 28,
      rightNumberSize: 20,
      numberOutline: true,
      logoDataUrl: "",

      paperSize: "a4",
      customPaperWidth: 210,
      customPaperHeight: 297,
      customPaperUnit: "mm",
      paperOrientation: "portrait",
      columnsPerPage: "auto",
      marginMode: "uniform",
      pageMarginMm: 10,
      marginTopMm: 10,
      marginRightMm: 10,
      marginBottomMm: 10,
      marginLeftMm: 10,
      ticketGapMm: 3,
      showCutMarks: true,

      previewIndex: 1,
      sheetZoom: 65,
      viewMode: "both",
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      return { ...getDefaultState(), ...parsed };
    } catch {
      return getDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors (e.g., large logo)
    }
  }

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function generateTicketNumbers() {
    if (state.useCustomList) {
      const list = (state.customNumberList || "")
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      return list.length > 0 ? list.slice(0, 2000) : ["001"];
    }
    const count = Math.max(1, Math.min(2000, Number(state.ticketCount) || 1));
    const start = Math.max(0, Number(state.startNumber) || 0);
    const step = Math.max(1, Number(state.stepNumber) || 1);
    const pad = Math.max(1, Math.min(8, Number(state.zeroPad) || 1));
    const prefix = state.numberPrefix || "";
    const suffix = state.numberSuffix || "";

    const out = [];
    for (let i = 0; i < count; i++) {
      const val = start + i * step;
      out.push(`${prefix}${String(val).padStart(pad, "0")}${suffix}`);
    }
    return out;
  }

  function getPaperSpec() {
    if (state.paperSize === "custom") {
      const unit = state.customPaperUnit === "in" ? "in" : "mm";
      const factor = unit === "in" ? 25.4 : 1;
      const rawW = Number(state.customPaperWidth);
      const rawH = Number(state.customPaperHeight);
      const safeW = Number.isFinite(rawW) && rawW > 0 ? rawW : unit === "in" ? 8.5 : 210;
      const safeH = Number.isFinite(rawH) && rawH > 0 ? rawH : unit === "in" ? 11 : 297;
      const wMm = Math.max(40, Math.min(1200, safeW * factor));
      const hMm = Math.max(40, Math.min(1200, safeH * factor));
      const fmt = (n) => Number(n.toFixed(2));
      return {
        shortLabel: `Custom ${fmt(safeW)}×${fmt(safeH)} ${unit}`,
        label: `Custom (${fmt(safeW)} × ${fmt(safeH)} ${unit})`,
        w: wMm,
        h: hMm,
      };
    }
    const preset = PAPER_SIZES[state.paperSize] || PAPER_SIZES.a4;
    return {
      shortLabel: preset.label,
      label: preset.label,
      w: preset.w,
      h: preset.h,
    };
  }

  function computeSheetLayout() {
    const paper = getPaperSpec();
    const isLandscape = state.paperOrientation === "landscape";
    const pageWidthMm = isLandscape ? paper.h : paper.w;
    const pageHeightMm = isLandscape ? paper.w : paper.h;

    const clampMargin = (val, fallback = 10) => {
      const n = Number(val);
      return Number.isFinite(n) ? Math.max(0, Math.min(60, n)) : fallback;
    };

    const marginMm = clampMargin(state.pageMarginMm, 10);
    const isCustomMargin = state.marginMode === "custom";
    const marginTopMm = isCustomMargin ? clampMargin(state.marginTopMm, marginMm) : marginMm;
    const marginRightMm = isCustomMargin ? clampMargin(state.marginRightMm, marginMm) : marginMm;
    const marginBottomMm = isCustomMargin ? clampMargin(state.marginBottomMm, marginMm) : marginMm;
    const marginLeftMm = isCustomMargin ? clampMargin(state.marginLeftMm, marginMm) : marginMm;

    const gapMm = Math.max(0, Math.min(20, Number(state.ticketGapMm) || 0));

    const availW = Math.max(20, pageWidthMm - marginLeftMm - marginRightMm);
    const availH = Math.max(20, pageHeightMm - marginTopMm - marginBottomMm);

    const ticketW = Math.min(availW, Math.max(40, Number(state.ticketWidthMm) || 180));
    const ticketH = Math.min(availH, Math.max(20, Number(state.ticketHeightMm) || 52));

    let cols;
    if (state.columnsPerPage === "auto") {
      cols = Math.max(1, Math.floor((availW + gapMm) / (ticketW + gapMm)));
    } else {
      cols = Math.max(1, Number(state.columnsPerPage) || 1);
    }

    const rows = Math.max(1, Math.floor((availH + gapMm) / (ticketH + gapMm)));
    const perPage = cols * rows;

    return {
      shortPaperLabel: paper.shortLabel,
      paperLabel: `${paper.label} ${isLandscape ? "Landscape" : "Portrait"}`,
      pageWidthMm,
      pageHeightMm,
      marginMm,
      marginTopMm,
      marginRightMm,
      marginBottomMm,
      marginLeftMm,
      gapMm,
      cols,
      rows,
      perPage,
      ticketW,
      ticketH,
    };
  }

  function buildWatermarkSvg(accentColor) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 120 120");
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svg.classList.add("ticket-right-watermark");

    const circles = [
      { cx: 68, cy: 38, r: 28, fill: "rgba(148,163,184,0.13)" },
      { cx: 88, cy: 88, r: 30, fill: "rgba(148,163,184,0.14)" },
      { cx: 79, cy: 36, r: 9, fill: "rgba(148,163,184,0.45)" },
      { cx: 62, cy: 104, r: 4.5, fill: "rgba(148,163,184,0.35)" },
    ];
    for (const c of circles) {
      const el = document.createElementNS(svgNS, "circle");
      el.setAttribute("cx", c.cx);
      el.setAttribute("cy", c.cy);
      el.setAttribute("r", c.r);
      el.setAttribute("fill", c.fill);
      svg.appendChild(el);
    }

    // Dotted circle rings matching the bottom-left graphic in reference
    const rings = [
      { cx: 40, cy: 86, r: 24, dots: 16, dotR: 1.3, op: 0.3 },
      { cx: 40, cy: 86, r: 15, dots: 10, dotR: 1.1, op: 0.24 },
    ];
    for (const ring of rings) {
      for (let i = 0; i < ring.dots; i++) {
        const a = (i / ring.dots) * Math.PI * 2;
        const dot = document.createElementNS(svgNS, "circle");
        dot.setAttribute("cx", (ring.cx + Math.cos(a) * ring.r).toFixed(1));
        dot.setAttribute("cy", (ring.cy + Math.sin(a) * ring.r).toFixed(1));
        dot.setAttribute("r", ring.dotR);
        dot.setAttribute("fill", `rgba(100,116,139,${ring.op})`);
        svg.appendChild(dot);
      }
    }

    // Accent yellow/gold oval behind the number
    const accent = document.createElementNS(svgNS, "ellipse");
    accent.setAttribute("cx", "76");
    accent.setAttribute("cy", "77");
    accent.setAttribute("rx", "13");
    accent.setAttribute("ry", "17");
    accent.setAttribute("fill", accentColor);
    svg.appendChild(accent);

    return svg;
  }

  function createTicketElement(ticketNum, layout) {
    const ticket = document.createElement("div");
    ticket.className = "ticket";
    ticket.style.width = `${layout.ticketW}mm`;
    ticket.style.height = `${layout.ticketH}mm`;
    ticket.style.border = `${state.borderWidth}px solid ${state.borderColor}`;
    ticket.style.borderRadius = `${state.cornerRadius}px`;
    ticket.style.fontFamily = FONT_STACKS[state.fontFamily] || FONT_STACKS.sans;

    // Left Stub
    if (state.showLeftStub) {
      const left = document.createElement("div");
      left.className = "ticket-left";
      left.style.width = `${state.leftStubPct}%`;
      left.style.background = state.leftBgColor;
      left.style.color = state.leftTextColor;

      const label = document.createElement("div");
      label.className = "ticket-stub-label";
      label.style.fontSize = `${Math.max(7, state.leftNumberSize * 0.38)}pt`;
      label.textContent = state.ticketLabel || "Ticket No.";

      const num = document.createElement("div");
      num.className = "ticket-stub-number" + (state.numberOutline ? " has-outline" : "");
      num.style.fontSize = `${state.leftNumberSize}pt`;
      num.textContent = ticketNum;

      left.appendChild(label);
      left.appendChild(num);
      ticket.appendChild(left);

      if (state.showPerforation) {
        const perf = document.createElement("div");
        perf.className = "ticket-perf";
        ticket.appendChild(perf);
      } else {
        left.style.borderRight = `${Math.max(1, state.borderWidth * 0.75)}px solid ${state.borderColor}`;
      }
    }

    // Center Info Panel
    const center = document.createElement("div");
    center.className = "ticket-center";
    center.style.background = state.centerBgColor;
    center.style.color = state.centerTextColor;

    if ((state.headerTitle && state.headerTitle.trim()) || state.logoDataUrl) {
      const hdr = document.createElement("div");
      hdr.className = "ticket-center-header";
      if (state.logoDataUrl) {
        const img = document.createElement("img");
        img.className = "ticket-logo";
        img.src = state.logoDataUrl;
        img.alt = "Logo";
        hdr.appendChild(img);
      }
      if (state.headerTitle && state.headerTitle.trim()) {
        const title = document.createElement("div");
        title.className = "ticket-header-title";
        title.textContent = state.headerTitle.trim();
        hdr.appendChild(title);
      }
      center.appendChild(hdr);
    }

    const fieldsWrap = document.createElement("div");
    fieldsWrap.className = "ticket-fields";
    fieldsWrap.style.gap = `${state.fieldGap}px`;

    for (const f of state.fields) {
      const row = document.createElement("div");
      row.className = "ticket-field-row";
      row.style.fontSize = `${state.fieldFontSize}pt`;

      const lbl = document.createElement("span");
      lbl.className = "ticket-field-label";
      lbl.textContent = f.label || "";
      row.appendChild(lbl);

      if (f.type === "text") {
        const val = document.createElement("span");
        val.className = "ticket-field-value";
        val.textContent = f.value || "";
        row.appendChild(val);
      } else {
        const line = document.createElement("span");
        line.className = "ticket-field-line";
        line.style.borderBottom = `1.25px ${state.lineStyle || "solid"} ${state.centerTextColor}`;
        row.appendChild(line);
      }
      fieldsWrap.appendChild(row);
    }
    center.appendChild(fieldsWrap);

    if (state.footerNote && state.footerNote.trim()) {
      const ftr = document.createElement("div");
      ftr.className = "ticket-footer-note";
      ftr.textContent = state.footerNote.trim();
      center.appendChild(ftr);
    }

    ticket.appendChild(center);

    // Right Stub
    if (state.showRightStub) {
      const right = document.createElement("div");
      right.className = "ticket-right";
      right.style.width = `${state.rightStubPct}%`;
      right.style.background = state.rightBgColor;
      right.style.color = state.rightTextColor;
      right.style.borderLeft = `${Math.max(1, state.borderWidth * 0.75)}px solid ${state.borderColor}`;

      if (state.showWatermark) {
        right.appendChild(buildWatermarkSvg(state.accentColor));
      }

      const rLabel = document.createElement("div");
      rLabel.className = "ticket-stub-label";
      rLabel.style.fontSize = `${Math.max(6.5, state.rightNumberSize * 0.42)}pt`;
      rLabel.textContent = state.ticketLabel || "Ticket No.";

      const rNum = document.createElement("div");
      rNum.className = "ticket-stub-number";
      rNum.style.fontSize = `${state.rightNumberSize}pt`;
      rNum.textContent = ticketNum;

      right.appendChild(rLabel);
      right.appendChild(rNum);
      ticket.appendChild(right);
    }

    return ticket;
  }

  function createSheetPagesFragment(ticketNumbers, layout, maxPages) {
    const frag = document.createDocumentFragment();
    const totalPages = Math.ceil(ticketNumbers.length / layout.perPage);
    const pagesToRender = maxPages ? Math.min(totalPages, maxPages) : totalPages;

    for (let p = 0; p < pagesToRender; p++) {
      const start = p * layout.perPage;
      const slice = ticketNumbers.slice(start, start + layout.perPage);

      const page = document.createElement("div");
      page.className = "sheet-page";
      page.style.width = `${layout.pageWidthMm}mm`;
      page.style.height = `${layout.pageHeightMm}mm`;
      page.style.padding = `${layout.marginTopMm}mm ${layout.marginRightMm}mm ${layout.marginBottomMm}mm ${layout.marginLeftMm}mm`;

      const grid = document.createElement("div");
      grid.className = "sheet-grid";
      grid.style.gridTemplateColumns = `repeat(${layout.cols}, ${layout.ticketW}mm)`;
      grid.style.gap = `${layout.gapMm}mm`;

      for (const num of slice) {
        const slot = document.createElement("div");
        slot.className = "ticket-slot";
        if (state.showCutMarks) {
          ["tl", "tr", "bl", "br"].forEach((pos) => {
            const m = document.createElement("span");
            m.className = `cut-mark ${pos}`;
            slot.appendChild(m);
          });
        }
        slot.appendChild(createTicketElement(num, layout));
        grid.appendChild(slot);
      }

      page.appendChild(grid);

      if (maxPages) {
        const wrap = document.createElement("div");
        wrap.className = "sheet-wrapper";
        const lbl = document.createElement("div");
        lbl.className = "sheet-label";
        lbl.textContent = `Page ${p + 1} of ${totalPages} (${slice[0]} – ${slice[slice.length - 1]})`;
        wrap.appendChild(lbl);
        wrap.appendChild(page);
        frag.appendChild(wrap);
      } else {
        frag.appendChild(page);
      }
    }

    if (maxPages && totalPages > maxPages) {
      const notice = document.createElement("div");
      notice.className = "tip-box";
      notice.textContent = `Showing first ${maxPages} of ${totalPages} pages in live preview for smooth performance. All ${totalPages} pages (${ticketNumbers.length} tickets) will be included when printing or downloading PDF.`;
      frag.appendChild(notice);
    }

    return frag;
  }

  function updateDynamicPrintStyle(layout) {
    let styleEl = document.getElementById("dynamicPageStyle");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "dynamicPageStyle";
      document.head.appendChild(styleEl);
    }
    const sizeVal = `${layout.pageWidthMm}mm ${layout.pageHeightMm}mm`;
    styleEl.textContent = `@page { size: ${sizeVal}; margin: 0; }`;
  }

  function renderFieldsEditor() {
    const list = $("fieldsList");
    list.innerHTML = "";

    state.fields.forEach((f, idx) => {
      const card = document.createElement("div");
      card.className = "field-item";

      const top = document.createElement("div");
      top.className = "field-item-top";

      const labelInput = document.createElement("input");
      labelInput.type = "text";
      labelInput.value = f.label;
      labelInput.placeholder = "Field label (e.g. Name:)";
      labelInput.addEventListener("input", (e) => {
        state.fields[idx].label = e.target.value;
        onStateChange(false);
      });

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "icon-btn";
      upBtn.title = "Move up";
      upBtn.textContent = "↑";
      upBtn.disabled = idx === 0;
      upBtn.addEventListener("click", () => {
        if (idx > 0) {
          const tmp = state.fields[idx - 1];
          state.fields[idx - 1] = state.fields[idx];
          state.fields[idx] = tmp;
          renderFieldsEditor();
          onStateChange(true);
        }
      });

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "icon-btn";
      downBtn.title = "Move down";
      downBtn.textContent = "↓";
      downBtn.disabled = idx === state.fields.length - 1;
      downBtn.addEventListener("click", () => {
        if (idx < state.fields.length - 1) {
          const tmp = state.fields[idx + 1];
          state.fields[idx + 1] = state.fields[idx];
          state.fields[idx] = tmp;
          renderFieldsEditor();
          onStateChange(true);
        }
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn danger";
      delBtn.title = "Remove field";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", () => {
        state.fields.splice(idx, 1);
        renderFieldsEditor();
        onStateChange(true);
      });

      top.appendChild(labelInput);
      top.appendChild(upBtn);
      top.appendChild(downBtn);
      top.appendChild(delBtn);

      const bottom = document.createElement("div");
      bottom.className = "field-item-bottom";

      const typeSel = document.createElement("select");
      typeSel.innerHTML = `
        <option value="line">Blank Fill Line</option>
        <option value="text">Pre-filled Text</option>
      `;
      typeSel.value = f.type || "line";
      typeSel.addEventListener("change", (e) => {
        state.fields[idx].type = e.target.value;
        renderFieldsEditor();
        onStateChange(true);
      });

      bottom.appendChild(typeSel);

      if (f.type === "text") {
        const valInput = document.createElement("input");
        valInput.type = "text";
        valInput.value = f.value || "";
        valInput.placeholder = "Enter text value...";
        valInput.addEventListener("input", (e) => {
          state.fields[idx].value = e.target.value;
          onStateChange(false);
        });
        bottom.appendChild(valInput);
      }

      card.appendChild(top);
      card.appendChild(bottom);
      list.appendChild(card);
    });
  }

  function renderPreviews() {
    const numbers = generateTicketNumbers();
    const layout = computeSheetLayout();
    const totalPages = Math.ceil(numbers.length / layout.perPage);

    // Clamp previewIndex
    if (state.previewIndex > numbers.length) state.previewIndex = numbers.length;
    if (state.previewIndex < 1) state.previewIndex = 1;
    const sampleNumber = numbers[state.previewIndex - 1] || "001";

    // Update topbar & range metadata
    $("rangePreview").innerHTML =
      `Range: <strong>${escapeHtml(numbers[0])}</strong> to <strong>${escapeHtml(numbers[numbers.length - 1])}</strong> (${numbers.length} ticket${numbers.length === 1 ? "" : "s"})`;
    $("sheetSummary").innerHTML =
      `<span>${numbers.length} ticket${numbers.length === 1 ? "" : "s"}</span><span class="dot">•</span><span>${totalPages} page${totalPages === 1 ? "" : "s"} (${escapeHtml(layout.shortPaperLabel)})</span>`;
    $("ticketSizeMeta").textContent = `${layout.ticketW} mm × ${layout.ticketH} mm • Ticket #${sampleNumber}`;
    $("sheetLayoutMeta").textContent =
      `${layout.paperLabel} • ${layout.cols} col${layout.cols > 1 ? "s" : ""} × ${layout.rows} row${layout.rows > 1 ? "s" : ""} (${layout.perPage} per page)`;
    $("previewCounter").textContent = `${state.previewIndex} / ${numbers.length}`;
    $("previewIndex").value = state.previewIndex;
    $("previewIndex").max = numbers.length;

    // Single Ticket Preview
    const singleStage = $("singleStage");
    singleStage.innerHTML = "";
    singleStage.appendChild(createTicketElement(sampleNumber, layout));

    // Sheet Preview (limit live DOM preview to 20 pages for speed)
    const sheetsContainer = $("sheetsContainer");
    sheetsContainer.innerHTML = "";
    sheetsContainer.appendChild(createSheetPagesFragment(numbers, layout, 20));
    const scale = (Number(state.sheetZoom) || 65) / 100;
    sheetsContainer.style.transform = `scale(${scale})`;
    $("zoomPercent").textContent = `${Math.round(scale * 100)}%`;

    // Update dynamic @page size
    updateDynamicPrintStyle(layout);

    // View mode
    const ws = document.querySelector(".workspace");
    ws.classList.remove("mode-single", "mode-sheet");
    if (state.viewMode === "single") ws.classList.add("mode-single");
    if (state.viewMode === "sheet") ws.classList.add("mode-sheet");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function syncInputsFromState() {
    const map = [
      "ticketCount",
      "startNumber",
      "zeroPad",
      "stepNumber",
      "numberPrefix",
      "numberSuffix",
      "ticketLabel",
      "customNumberList",
      "headerTitle",
      "footerNote",
      "lineStyle",
      "fieldFontSize",
      "fieldGap",
      "ticketWidthMm",
      "ticketHeightMm",
      "leftStubPct",
      "rightStubPct",
      "leftBgColor",
      "leftTextColor",
      "centerBgColor",
      "centerTextColor",
      "rightBgColor",
      "rightTextColor",
      "accentColor",
      "borderColor",
      "borderWidth",
      "cornerRadius",
      "fontFamily",
      "leftNumberSize",
      "rightNumberSize",
      "paperSize",
      "customPaperWidth",
      "customPaperHeight",
      "customPaperUnit",
      "paperOrientation",
      "columnsPerPage",
      "marginMode",
      "pageMarginMm",
      "marginTopMm",
      "marginRightMm",
      "marginBottomMm",
      "marginLeftMm",
      "ticketGapMm",
      "previewIndex",
      "sheetZoom",
    ];
    for (const id of map) {
      const el = $(id);
      if (el) el.value = state[id];
    }

    const checks = [
      "useCustomList",
      "showLeftStub",
      "showRightStub",
      "showPerforation",
      "showWatermark",
      "numberOutline",
      "showCutMarks",
    ];
    for (const id of checks) {
      const el = $(id);
      if (el) el.checked = Boolean(state[id]);
    }

    $("customListWrap").classList.toggle("hidden", !state.useCustomList);
    $("customPaperSizeWrap").classList.toggle("hidden", state.paperSize !== "custom");
    $("uniformMarginWrap").classList.toggle("hidden", state.marginMode === "custom");
    $("customMarginWrap").classList.toggle("hidden", state.marginMode !== "custom");
    const isInches = state.customPaperUnit === "in";
    $("customPaperWidth").min = isInches ? "1.5" : "40";
    $("customPaperWidth").max = isInches ? "48" : "1200";
    $("customPaperHeight").min = isInches ? "1.5" : "40";
    $("customPaperHeight").max = isInches ? "48" : "1200";
    $("btnRemoveLogo").classList.toggle("hidden", !state.logoDataUrl);

    document.querySelectorAll(".preset-card").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.preset === state.preset);
    });

    document.querySelectorAll(".btn-toggle").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === state.viewMode);
    });
  }

  let renderDebounce = null;
  function onStateChange(immediate = false) {
    saveState();
    if (immediate) {
      clearTimeout(renderDebounce);
      renderPreviews();
    } else {
      clearTimeout(renderDebounce);
      renderDebounce = setTimeout(renderPreviews, 50);
    }
  }

  function bindControls() {
    // Tabs
    document.querySelectorAll(".tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        $(`panel-${tab.dataset.tab}`).classList.add("active");
      });
    });

    // View toggles
    document.querySelectorAll(".btn-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.viewMode = btn.dataset.view;
        syncInputsFromState();
        onStateChange(true);
      });
    });

    // Numeric & text inputs
    const numericIds = new Set([
      "ticketCount",
      "startNumber",
      "zeroPad",
      "stepNumber",
      "fieldFontSize",
      "fieldGap",
      "ticketWidthMm",
      "ticketHeightMm",
      "leftStubPct",
      "rightStubPct",
      "borderWidth",
      "cornerRadius",
      "leftNumberSize",
      "rightNumberSize",
      "customPaperWidth",
      "customPaperHeight",
      "pageMarginMm",
      "marginTopMm",
      "marginRightMm",
      "marginBottomMm",
      "marginLeftMm",
      "ticketGapMm",
      "previewIndex",
      "sheetZoom",
    ]);

    const inputIds = [
      "ticketCount",
      "startNumber",
      "zeroPad",
      "stepNumber",
      "numberPrefix",
      "numberSuffix",
      "ticketLabel",
      "customNumberList",
      "headerTitle",
      "footerNote",
      "lineStyle",
      "fieldFontSize",
      "fieldGap",
      "ticketWidthMm",
      "ticketHeightMm",
      "leftStubPct",
      "rightStubPct",
      "leftBgColor",
      "leftTextColor",
      "centerBgColor",
      "centerTextColor",
      "rightBgColor",
      "rightTextColor",
      "accentColor",
      "borderColor",
      "borderWidth",
      "cornerRadius",
      "fontFamily",
      "leftNumberSize",
      "rightNumberSize",
      "paperSize",
      "customPaperWidth",
      "customPaperHeight",
      "customPaperUnit",
      "paperOrientation",
      "columnsPerPage",
      "marginMode",
      "pageMarginMm",
      "marginTopMm",
      "marginRightMm",
      "marginBottomMm",
      "marginLeftMm",
      "ticketGapMm",
      "previewIndex",
      "sheetZoom",
    ];

    for (const id of inputIds) {
      const el = $(id);
      if (!el) continue;
      el.addEventListener("input", () => {
        if (id === "customPaperUnit") {
          const prevUnit = state.customPaperUnit;
          const nextUnit = el.value === "in" ? "in" : "mm";
          if (prevUnit !== nextUnit) {
            const factor = nextUnit === "in" ? 1 / 25.4 : 25.4;
            state.customPaperWidth = Number(((Number(state.customPaperWidth) || 210) * factor).toFixed(2));
            state.customPaperHeight = Number(((Number(state.customPaperHeight) || 297) * factor).toFixed(2));
          }
          state.customPaperUnit = nextUnit;
          syncInputsFromState();
          onStateChange(true);
          return;
        }

        state[id] = numericIds.has(id) ? Number(el.value) : el.value;
        if (id === "paperSize") {
          $("customPaperSizeWrap").classList.toggle("hidden", state.paperSize !== "custom");
        }
        if (id === "marginMode") {
          $("uniformMarginWrap").classList.toggle("hidden", state.marginMode === "custom");
          $("customMarginWrap").classList.toggle("hidden", state.marginMode !== "custom");
        }
        if (id === "paperSize") {
          $("customPaperSizeWrap").classList.toggle("hidden", state.paperSize !== "custom");
        }
        if (id === "marginMode") {
          $("uniformMarginWrap").classList.toggle("hidden", state.marginMode === "custom");
          $("customMarginWrap").classList.toggle("hidden", state.marginMode !== "custom");
        }
        if (["leftBgColor", "leftTextColor", "centerBgColor", "rightBgColor", "accentColor", "borderColor"].includes(id)) {
          state.preset = "custom";
          document.querySelectorAll(".preset-card").forEach((b) => b.classList.remove("active"));
        }
        onStateChange(false);
      });
    }

    // Checkboxes
    const checkIds = [
      "useCustomList",
      "showLeftStub",
      "showRightStub",
      "showPerforation",
      "showWatermark",
      "numberOutline",
      "showCutMarks",
    ];
    for (const id of checkIds) {
      $(id).addEventListener("change", (e) => {
        state[id] = e.target.checked;
        if (id === "useCustomList") {
          $("customListWrap").classList.toggle("hidden", !state.useCustomList);
        }
        onStateChange(true);
      });
    }

    // Quick quantity pills
    document.querySelectorAll(".pill[data-count]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.useCustomList = false;
        state.ticketCount = Number(btn.dataset.count);
        syncInputsFromState();
        onStateChange(true);
      });
    });

    // Quick add info field buttons
    $("btnAddField").addEventListener("click", () => {
      state.fields.push({
        id: "f" + Date.now(),
        label: "Contact:",
        type: "line",
        value: "",
      });
      renderFieldsEditor();
      onStateChange(true);
    });

    document.querySelectorAll(".pill-add").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.fields.push({
          id: "f" + Date.now() + Math.random().toString(16).slice(2, 5),
          label: btn.dataset.label,
          type: "line",
          value: "",
        });
        renderFieldsEditor();
        onStateChange(true);
      });
    });

    // Presets
    document.querySelectorAll(".preset-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = PRESETS[btn.dataset.preset];
        if (!p) return;
        state.preset = btn.dataset.preset;
        Object.assign(state, p);
        syncInputsFromState();
        onStateChange(true);
      });
    });

    // Preview navigation
    $("btnPrevTicket").addEventListener("click", () => {
      state.previewIndex = Math.max(1, state.previewIndex - 1);
      onStateChange(true);
    });
    $("btnNextTicket").addEventListener("click", () => {
      const total = generateTicketNumbers().length;
      state.previewIndex = Math.min(total, state.previewIndex + 1);
      onStateChange(true);
    });

    // Logo upload
    $("logoUpload").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.logoDataUrl = String(reader.result || "");
        syncInputsFromState();
        onStateChange(true);
        showToast("Logo added to ticket");
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    });

    $("btnRemoveLogo").addEventListener("click", () => {
      state.logoDataUrl = "";
      syncInputsFromState();
      onStateChange(true);
    });

    // Reset
    $("btnReset").addEventListener("click", () => {
      if (!confirm("Reset ticket design and fields back to the default layout?")) return;
      state = getDefaultState();
      syncInputsFromState();
      renderFieldsEditor();
      onStateChange(true);
      showToast("Reset to default classic design");
    });

    // Save / Load JSON preset
    $("btnExportJson").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "tickit-design.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("Design preset saved");
    });

    $("inputImportJson").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          state = { ...getDefaultState(), ...parsed };
          syncInputsFromState();
          renderFieldsEditor();
          onStateChange(true);
          showToast("Design preset loaded");
        } catch {
          showToast("Invalid preset JSON file");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    // Print / Save as Vector PDF
    $("btnPrint").addEventListener("click", () => {
      const numbers = generateTicketNumbers();
      const layout = computeSheetLayout();
      updateDynamicPrintStyle(layout);

      const printRoot = $("printRoot");
      printRoot.innerHTML = "";
      printRoot.appendChild(createSheetPagesFragment(numbers, layout, 0));

      window.print();
    });

    // Clean print root after printing to keep DOM lightweight
    window.addEventListener("afterprint", () => {
      $("printRoot").innerHTML = "";
    });

    // Direct Download .PDF
    $("btnDownloadPdf").addEventListener("click", async () => {
      const btn = $("btnDownloadPdf");
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Generating PDF...";

      try {
        const numbers = generateTicketNumbers();
        const layout = computeSheetLayout();
        const pdfBlob = await window.TickItPDF.exportTicketsToPdf({
          state,
          ticketNumbers: numbers,
          layout,
        });
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `tickets-${numbers[0]}-to-${numbers[numbers.length - 1]}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        showToast(`Downloaded PDF (${numbers.length} tickets)`);
      } catch (err) {
        console.error(err);
        showToast("PDF export failed — try Print / Save PDF instead");
      } finally {
        btn.disabled = false;
        btn.textContent = originalText;
      }
    });
  }

  // Initialize
  syncInputsFromState();
  renderFieldsEditor();
  bindControls();
  renderPreviews();
})();

