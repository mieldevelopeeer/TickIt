/**
 * Offline Multi-Page PDF Exporter for TickIt
 * Draws crisp high-DPI ticket sheets on Canvas and packages them into a valid PDF 1.4 binary.
 */
(function (global) {
  "use strict";

  const MM_TO_PT = 72 / 25.4;

  const FONT_MAP = {
    sans: 'Arial, Helvetica, "Liberation Sans", sans-serif',
    modern: '"Segoe UI", system-ui, -apple-system, sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    mono: 'Consolas, "Courier New", monospace',
  };

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function dataUrlToUint8Array(dataUrl) {
    const base64 = dataUrl.split(",")[1];
    const raw = atob(base64);
    const arr = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      arr[i] = raw.charCodeAt(i);
    }
    return arr;
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    if (radius === 0) {
      ctx.rect(x, y, w, h);
    } else {
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
  }

  function drawDottedRing(ctx, cx, cy, r, color, dotCount) {
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < dotCount; i++) {
      const angle = (i / dotCount) * Math.PI * 2;
      const dx = cx + Math.cos(angle) * r;
      const dy = cy + Math.sin(angle) * r;
      ctx.beginPath();
      ctx.arc(dx, dy, Math.max(0.7, r * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRightWatermark(ctx, x, y, w, h, accentColor) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // Subtle circular dot-matrix rings matching the reference image
    const minDim = Math.min(w, h);
    ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
    ctx.beginPath();
    ctx.arc(x + w * 0.56, y + h * 0.34, minDim * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + w * 0.72, y + h * 0.74, minDim * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Dotted circle rings
    drawDottedRing(ctx, x + w * 0.35, y + h * 0.72, minDim * 0.22, "rgba(100,116,139,0.28)", 16);
    drawDottedRing(ctx, x + w * 0.35, y + h * 0.72, minDim * 0.14, "rgba(100,116,139,0.22)", 10);

    // Small solid gray circle top-right
    ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
    ctx.beginPath();
    ctx.arc(x + w * 0.68, y + h * 0.32, minDim * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Small solid gray dot bottom-left
    ctx.fillStyle = "rgba(148, 163, 184, 0.32)";
    ctx.beginPath();
    ctx.arc(x + w * 0.52, y + h * 0.87, minDim * 0.038, 0, Math.PI * 2);
    ctx.fill();

    // Warm yellow/accent circle behind number
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.62, y + h * 0.64, minDim * 0.11, minDim * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTicketOnCanvas(ctx, ticketNumber, x, y, w, h, state, pxPerMm, logoImg) {
    const pxPerPt = (pxPerMm * 25.4) / 72;
    const cssPxToCanvas = (pxPerMm * 25.4) / 96;
    const borderPx = state.borderWidth * cssPxToCanvas;
    const radiusPx = state.cornerRadius * cssPxToCanvas;
    const fontFamily = FONT_MAP[state.fontFamily] || FONT_MAP.sans;

    ctx.save();
    drawRoundedRectPath(ctx, x, y, w, h, radiusPx);
    ctx.clip();

    // Base fill
    ctx.fillStyle = state.centerBgColor;
    ctx.fillRect(x, y, w, h);

    const leftW = state.showLeftStub ? (w * state.leftStubPct) / 100 : 0;
    const perfW = state.showLeftStub && state.showPerforation ? 8 * cssPxToCanvas : 0;
    const rightW = state.showRightStub ? (w * state.rightStubPct) / 100 : 0;
    const centerX = x + leftW + perfW;
    const centerW = Math.max(10, w - leftW - perfW - rightW);

    // 1. Left Stub
    if (state.showLeftStub) {
      ctx.fillStyle = state.leftBgColor;
      ctx.fillRect(x, y, leftW, h);

      const labelSize = Math.max(7, state.leftNumberSize * 0.38) * pxPerPt;
      const numSize = state.leftNumberSize * pxPerPt;
      const cx = x + leftW / 2;
      const cy = y + h / 2;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.font = `700 ${labelSize}px ${fontFamily}`;
      ctx.fillStyle = state.leftTextColor;
      ctx.fillText(state.ticketLabel || "Ticket No.", cx, cy - numSize * 0.45, leftW * 0.9);

      ctx.font = `800 ${numSize}px ${fontFamily}`;
      if (state.numberOutline) {
        ctx.lineWidth = Math.max(1.2, numSize * 0.055);
        ctx.strokeStyle = "rgba(59, 130, 246, 0.5)";
        ctx.strokeText(ticketNumber, cx, cy + labelSize * 0.45, leftW * 0.92);
      }
      ctx.fillStyle = state.leftTextColor;
      ctx.fillText(ticketNumber, cx, cy + labelSize * 0.45, leftW * 0.92);
    }

    // 2. Perforation Tear Strip
    if (state.showLeftStub && state.showPerforation) {
      const px = x + leftW;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px, y, perfW, h);

      // Right edge thin divider
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = Math.max(0.8, 1 * cssPxToCanvas);
      ctx.beginPath();
      ctx.moveTo(px + perfW, y);
      ctx.lineTo(px + perfW, y + h);
      ctx.stroke();

      // Tiny arrow at top
      ctx.fillStyle = "#334155";
      ctx.font = `700 ${7 * cssPxToCanvas}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("▲", px + perfW / 2, y + 2 * cssPxToCanvas);

      // Dashed tear line
      ctx.save();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = Math.max(1, 1.3 * cssPxToCanvas);
      ctx.setLineDash([3 * cssPxToCanvas, 2.5 * cssPxToCanvas]);
      ctx.beginPath();
      ctx.moveTo(px + perfW / 2, y + 10 * cssPxToCanvas);
      ctx.lineTo(px + perfW / 2, y + h - 2 * cssPxToCanvas);
      ctx.stroke();
      ctx.restore();
    } else if (state.showLeftStub) {
      ctx.strokeStyle = state.borderColor;
      ctx.lineWidth = Math.max(1, borderPx * 0.75);
      ctx.beginPath();
      ctx.moveTo(x + leftW, y);
      ctx.lineTo(x + leftW, y + h);
      ctx.stroke();
    }

    // 3. Center Info Panel
    ctx.fillStyle = state.centerBgColor;
    ctx.fillRect(centerX, y, centerW, h);

    const padX = 12 * cssPxToCanvas;
    const padY = 6 * cssPxToCanvas;
    const innerX = centerX + padX;
    const innerW = Math.max(10, centerW - padX * 2);

    const fieldFontPt = state.fieldFontSize || 10;
    const fieldFontPx = fieldFontPt * pxPerPt;
    const rowGapPx = (state.fieldGap || 14) * cssPxToCanvas;

    const hasHeader = Boolean((state.headerTitle && state.headerTitle.trim()) || logoImg);
    const hasFooter = Boolean(state.footerNote && state.footerNote.trim());
    const headerH = hasHeader ? 18 * cssPxToCanvas : 0;
    const footerH = hasFooter ? 12 * cssPxToCanvas : 0;

    const fieldCount = state.fields.length;
    const fieldsBlockH =
      fieldCount > 0 ? fieldCount * fieldFontPx * 1.25 + (fieldCount - 1) * rowGapPx : 0;
    const totalContentH = headerH + fieldsBlockH + footerH;
    let curY = y + Math.max(padY, (h - totalContentH) / 2);

    if (hasHeader) {
      let hx = innerX;
      if (logoImg) {
        const maxLogoH = 16 * cssPxToCanvas;
        const ratio = logoImg.width / Math.max(1, logoImg.height);
        const lw = Math.min(40 * cssPxToCanvas, maxLogoH * ratio);
        ctx.drawImage(logoImg, hx, curY, lw, maxLogoH);
        hx += lw + 6 * cssPxToCanvas;
      }
      if (state.headerTitle && state.headerTitle.trim()) {
        ctx.fillStyle = state.centerTextColor;
        ctx.font = `800 ${10 * pxPerPt}px ${fontFamily}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(state.headerTitle.trim().toUpperCase(), hx, curY + 2 * cssPxToCanvas, innerW - (hx - innerX));
      }
      curY += headerH + 2 * cssPxToCanvas;
    }

    // Fields
    ctx.fillStyle = state.centerTextColor;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    for (let i = 0; i < state.fields.length; i++) {
      const f = state.fields[i];
      const baselineY = curY + fieldFontPx;
      ctx.font = `500 ${fieldFontPx}px ${fontFamily}`;
      const labelText = f.label || "";
      const labelW = ctx.measureText(labelText).width;
      ctx.fillStyle = state.centerTextColor;
      ctx.fillText(labelText, innerX, baselineY);

      const lineStartX = innerX + labelW + 6 * cssPxToCanvas;
      if (f.type === "text") {
        ctx.font = `600 ${fieldFontPx}px ${fontFamily}`;
        ctx.fillText(f.value || "", lineStartX, baselineY, Math.max(10, innerX + innerW - lineStartX));
      } else {
        if (innerX + innerW > lineStartX + 8) {
          ctx.save();
          ctx.strokeStyle = state.centerTextColor;
          ctx.lineWidth = Math.max(0.8, 1.2 * cssPxToCanvas);
          if (state.lineStyle === "dashed") {
            ctx.setLineDash([4 * cssPxToCanvas, 3 * cssPxToCanvas]);
          } else if (state.lineStyle === "dotted") {
            ctx.setLineDash([1.5 * cssPxToCanvas, 2.5 * cssPxToCanvas]);
          }
          ctx.beginPath();
          ctx.moveTo(lineStartX, baselineY + 1.5 * cssPxToCanvas);
          ctx.lineTo(innerX + innerW, baselineY + 1.5 * cssPxToCanvas);
          ctx.stroke();
          ctx.restore();
        }
      }

      curY += fieldFontPx * 1.25 + rowGapPx;
    }

    if (hasFooter) {
      ctx.fillStyle = state.centerTextColor;
      ctx.globalAlpha = 0.78;
      ctx.font = `400 ${7.5 * pxPerPt}px ${fontFamily}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(state.footerNote.trim(), innerX, curY - rowGapPx * 0.4, innerW);
      ctx.globalAlpha = 1;
    }

    // 4. Right Stub
    if (state.showRightStub) {
      const rx = x + w - rightW;
      ctx.fillStyle = state.rightBgColor;
      ctx.fillRect(rx, y, rightW, h);

      if (state.showWatermark) {
        drawRightWatermark(ctx, rx, y, rightW, h, state.accentColor);
      }

      // Divider between center and right
      ctx.strokeStyle = state.borderColor;
      ctx.lineWidth = Math.max(1, borderPx * 0.75);
      ctx.beginPath();
      ctx.moveTo(rx, y);
      ctx.lineTo(rx, y + h);
      ctx.stroke();

      const labelSize = Math.max(6.5, state.rightNumberSize * 0.42) * pxPerPt;
      const numSize = state.rightNumberSize * pxPerPt;
      const rcx = rx + rightW / 2;
      const rcy = y + h / 2;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = state.rightTextColor;

      ctx.font = `700 ${labelSize}px ${fontFamily}`;
      ctx.fillText(state.ticketLabel || "Ticket No.", rcx, rcy - numSize * 0.48, rightW * 0.9);

      ctx.font = `800 ${numSize}px ${fontFamily}`;
      ctx.fillText(ticketNumber, rcx, rcy + labelSize * 0.48, rightW * 0.92);
    }

    ctx.restore();

    // Outer Ticket Border
    if (borderPx > 0) {
      ctx.save();
      drawRoundedRectPath(ctx, x + borderPx / 2, y + borderPx / 2, w - borderPx, h - borderPx, radiusPx);
      ctx.strokeStyle = state.borderColor;
      ctx.lineWidth = borderPx;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCutMarksOnCanvas(ctx, x, y, w, h, cssPxToCanvas) {
    const len = 5 * cssPxToCanvas;
    const off = 2 * cssPxToCanvas;
    ctx.save();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = Math.max(0.8, 1 * cssPxToCanvas);

    // Top-left
    ctx.beginPath();
    ctx.moveTo(x - off, y - off + len);
    ctx.lineTo(x - off, y - off);
    ctx.lineTo(x - off + len, y - off);
    ctx.stroke();

    // Top-right
    ctx.beginPath();
    ctx.moveTo(x + w + off - len, y - off);
    ctx.lineTo(x + w + off, y - off);
    ctx.lineTo(x + w + off, y - off + len);
    ctx.stroke();

    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(x - off, y + h + off - len);
    ctx.lineTo(x - off, y + h + off);
    ctx.lineTo(x - off + len, y + h + off);
    ctx.stroke();

    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(x + w + off - len, y + h + off);
    ctx.lineTo(x + w + off, y + h + off);
    ctx.lineTo(x + w + off, y + h + off - len);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Packages an array of JPEG pages into a standard multi-page PDF 1.4 binary Blob.
   */
  function buildPdfBlob(pages) {
    const encoder = new TextEncoder();
    const chunks = [];
    let byteLen = 0;

    function pushStr(str) {
      const bytes = encoder.encode(str);
      chunks.push(bytes);
      byteLen += bytes.length;
    }

    function pushBytes(bytes) {
      chunks.push(bytes);
      byteLen += bytes.length;
    }

    const offsets = [];
    function startObj(id) {
      offsets[id] = byteLen;
      pushStr(`${id} 0 obj\n`);
    }

    pushStr("%PDF-1.4\n");
    pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const pageCount = pages.length;
    const pageObjIds = [];
    for (let i = 0; i < pageCount; i++) {
      // Each page uses 3 objects: Page, Content stream, Image XObject
      pageObjIds.push(3 + i * 3);
    }

    // 1: Catalog
    startObj(1);
    pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    // 2: Pages
    startObj(2);
    const kids = pageObjIds.map((id) => `${id} 0 R`).join(" ");
    pushStr(`<< /Type /Pages /Kids [ ${kids} ] /Count ${pageCount} >>\nendobj\n`);

    for (let i = 0; i < pageCount; i++) {
      const p = pages[i];
      const pageId = 3 + i * 3;
      const contentId = pageId + 1;
      const imgId = pageId + 2;

      const wPt = (p.pageWidthMm * MM_TO_PT).toFixed(2);
      const hPt = (p.pageHeightMm * MM_TO_PT).toFixed(2);

      // Page object
      startObj(pageId);
      pushStr(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im${i} ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
      );

      // Content stream
      const streamCmd = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im${i} Do\nQ\n`;
      startObj(contentId);
      pushStr(`<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream\nendobj\n`);

      // Image XObject (DCTDecode JPEG)
      startObj(imgId);
      pushStr(
        `<< /Type /XObject /Subtype /Image /Width ${p.pxWidth} /Height ${p.pxHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
      );
      pushBytes(p.jpegBytes);
      pushStr("\nendstream\nendobj\n");
    }

    // Cross-reference table
    const totalObjs = 3 + pageCount * 3;
    const xrefOffset = byteLen;
    pushStr(`xref\n0 ${totalObjs}\n`);
    pushStr("0000000000 65535 f \n");
    for (let id = 1; id < totalObjs; id++) {
      const offStr = String(offsets[id]).padStart(10, "0");
      pushStr(`${offStr} 00000 n \n`);
    }

    pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

    return new Blob(chunks, { type: "application/pdf" });
  }

  async function exportTicketsToPdf(options) {
    const { state, ticketNumbers, layout } = options;
    const {
      pageWidthMm,
      pageHeightMm,
      marginMm,
      marginTopMm,
      marginLeftMm,
      gapMm,
      cols,
      perPage,
      ticketW,
      ticketH,
    } = layout;

    // 9 pixels per mm (~228 DPI) gives razor-sharp print quality with fast export
    const pxPerMm = 9;
    const cssPxToCanvas = (pxPerMm * 25.4) / 96;
    const pxWidth = Math.round(pageWidthMm * pxPerMm);
    const pxHeight = Math.round(pageHeightMm * pxPerMm);

    const canvas = document.createElement("canvas");
    canvas.width = pxWidth;
    canvas.height = pxHeight;
    const ctx = canvas.getContext("2d");

    const logoImg = await loadImage(state.logoDataUrl);
    const pages = [];

    for (let start = 0; start < ticketNumbers.length; start += perPage) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, pxWidth, pxHeight);

      const slice = ticketNumbers.slice(start, start + perPage);
      for (let idx = 0; idx < slice.length; idx++) {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const topMargin = Number.isFinite(marginTopMm) ? marginTopMm : marginMm;
        const leftMargin = Number.isFinite(marginLeftMm) ? marginLeftMm : marginMm;
        const xMm = leftMargin + col * (ticketW + gapMm);
        const yMm = topMargin + row * (ticketH + gapMm);

        const x = xMm * pxPerMm;
        const y = yMm * pxPerMm;
        const w = ticketW * pxPerMm;
        const h = ticketH * pxPerMm;

        drawTicketOnCanvas(ctx, slice[idx], x, y, w, h, state, pxPerMm, logoImg);
        if (state.showCutMarks) {
          drawCutMarksOnCanvas(ctx, x, y, w, h, cssPxToCanvas);
        }
      }

      const jpegUrl = canvas.toDataURL("image/jpeg", 0.94);
      pages.push({
        pageWidthMm,
        pageHeightMm,
        pxWidth,
        pxHeight,
        jpegBytes: dataUrlToUint8Array(jpegUrl),
      });

      // Yield briefly to keep UI responsive on very large batches
      if (pages.length % 5 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    return buildPdfBlob(pages);
  }

  global.TickItPDF = {
    exportTicketsToPdf,
  };
})(window);

