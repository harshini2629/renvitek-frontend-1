/**
 * PDF Export Utility
 *
 * Strategy:
 *  - margin: 0 so section-header / report-title bars bleed fully to the page edge.
 *  - Body gets padding: 0 8mm — a text safety gutter on left/right.
 *  - Header/section-header elements use negative margin to cancel the gutter, staying edge-to-edge.
 *  - Aggressive break-inside: avoid on every <tr> so rows never split across pages.
 */

/* ─── Shared print CSS (injected for both download and print) ──────────────── */
const PRINT_CSS = `
  /* ---------- global colour/rendering ---------- */
  *, *::before, *::after {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    box-sizing: border-box !important;
  }

  html {
    margin: 0 !important;
    padding: 0 !important;
    width: 100% !important;
  }

  /* Body gutter — text/tables stay 8mm from the paper edge */
  body {
    margin: 0 !important;
    padding: 0 8mm !important;
    width: 100% !important;
    background: #fff !important;
    color: #000 !important;
  }

  body > *:first-child {
    margin-top: 0 !important;
    padding-top: 0 !important;
  }

  /* ---------- edge-to-edge banner/header elements ---------- */
  /* Pull left/right out of the 8mm gutter so they bleed to the paper edge */
  .report-title,
  .report-header,
  .section-header,
  [class*="section-title"],
  [class*="report-banner"],
  [style*="background:#333"],
  [style*="background: #333"],
  [style*="background:rgb(51"],
  [style*="background: rgb(51"],
  [style*="background:#3"],
  [style*="background:#f1f1f1"],
  [style*="background: #f1f1f1"],
  [style*="background:#eee"],
  [style*="background: #eee"],
  [style*="background:gray"],
  [style*="background:Grey"] {
    margin-left: -8mm !important;
    margin-right: -8mm !important;
    padding-left: 8mm !important;
    padding-right: 8mm !important;
    width: calc(100% + 16mm) !important;
    display: block !important;
  }

  /* ---------- tables ---------- */
  table {
    width: 100% !important;
    border-collapse: collapse !important;
    margin-top: 0 !important;
    margin-bottom: 0 !important;
    table-layout: auto !important;
  }

  thead {
    display: table-header-group !important;
  }

  /* ---------- strict row integrity — rows must NEVER split ---------- */
  tr, td, th, tbody tr {
    page-break-inside: avoid !important;
    break-inside: avoid-page !important;
  }

  /* Prevent text from being cut in the middle of a word/line */
  p, span, td, th {
    widows: 3 !important;
    orphans: 3 !important;
    overflow-wrap: break-word !important;
    word-break: normal !important;
  }

  td, th {
    padding-top: 5px !important;
    padding-bottom: 5px !important;
  }

  /* ---------- section headers always stay with their first data row ---------- */
  .section-header,
  .report-header,
  .report-title,
  h1, h2, h3, h4 {
    page-break-inside: avoid !important;
    break-inside: avoid !important;
    page-break-after: avoid !important;
    break-after: avoid !important;
    margin-bottom: 0 !important; /* Eliminate white space below headers */
  }

  /* ---------- zero vertical whitespace between blocks ---------- */
  p, h1, h2, h3, h4, div, section, article, table {
    margin-top: 0 !important;
    margin-bottom: 0 !important;
  }

  /* Force font-display for stability */
  @font-face { font-display: block !important; }

  /* ---------- hide interactive UI chrome ---------- */
  .no-print, button, .controls, .resizer-script { display: none !important; }
`;

/* ─── Prepare HTML (inject print enhancements + wrap header section) ────── */
export const prepareReportHtml = (htmlString) => {
  if (!htmlString || htmlString.trim() === "") return htmlString;

  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, "text/html");

  if (!doc.head) {
    const head = doc.createElement("head");
    doc.documentElement.insertBefore(head, doc.body);
  }

  if (!doc.getElementById("codex-report-print-enhancements")) {
    const style = doc.createElement("style");
    style.id = "codex-report-print-enhancements";
    style.textContent = `@media print { ${PRINT_CSS} }`;
    doc.head.appendChild(style);
  }

  const bodyChildren = Array.from(doc.body.children);
  const firstTable = bodyChildren.find((node) => node.tagName === "TABLE");

  if (firstTable && !doc.querySelector(".report-keep-together")) {
    const wrapper = doc.createElement("div");
    wrapper.className = "report-keep-together";
    const firstTableIndex = bodyChildren.indexOf(firstTable);
    const sectionNodes = bodyChildren.slice(0, firstTableIndex + 1);
    if (sectionNodes.length > 0) {
      doc.body.insertBefore(wrapper, doc.body.firstChild);
      sectionNodes.forEach((node) => wrapper.appendChild(node));
    }
  }

  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
};

/* ─── Download PDF ──────────────────────────────────────────────────────── */
export const exportReportToPDF = async (htmlString, filename) => {
  if (!htmlString || htmlString.trim() === "") {
    alert("No report content available to download.");
    return;
  }

  const preparedHtml = prepareReportHtml(htmlString);
  const html2pdf = (await import("html2pdf.js")).default;

  // Hidden iframe for rendering at A4 width (794px @ 96dpi)
  const iframe = document.createElement("iframe");
  iframe.style.cssText =
    "position:fixed; left:0; top:0; width:794px; height:2000px; border:none; z-index:-9999; visibility:hidden;";
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(preparedHtml);
  iframeDoc.close();

  // Wait for images + fonts + layout
  await new Promise((resolve) => {
    const checkReady = async () => {
      const imgs = Array.from(iframeDoc.querySelectorAll("img"));
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((r) => { img.onload = r; img.onerror = r; })
        )
      );
      if (iframe.contentWindow.document.fonts) {
        await iframe.contentWindow.document.fonts.ready;
      }
      setTimeout(resolve, 1500); // 1.5s for final settle
    };
    if (iframeDoc.readyState === "complete") checkReady();
    else iframe.contentWindow.onload = checkReady;
  });

  const contentElement = iframeDoc.body;
  const styleElements = Array.from(
    iframeDoc.querySelectorAll("style, link[rel='stylesheet']")
  );

  const opt = {
    // margin 0 — the body CSS gutter handles safe spacing; headers bleed to edge
    margin: 0,
    filename: filename || "report.pdf",
    image: { type: "jpeg", quality: 1.0 },
    html2canvas: {
      scale: 3, // Ultra-sharp 3x scale
      useCORS: true,
      logging: false,
      scrollY: 0,
      scrollX: 0,
      letterRendering: true, // Prevents word cutting in some browsers
      onclone: (clonedDoc) => {
        styleElements.forEach((el) => {
          clonedDoc.head.appendChild(el.cloneNode(true));
        });
        const ps = clonedDoc.createElement("style");
        ps.textContent = `@page { size: A4 portrait; margin: 0; }\n${PRINT_CSS}`;
        clonedDoc.head.appendChild(ps);
      },
    },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait", compress: true },
    pagebreak: {
      mode: ["css", "legacy"],
      avoid: [
        ".report-keep-together",
        "tr", "td", "th",
        "h1", "h2", "h3", "h4",
        ".report-header", ".section-header", ".report-title",
        "img", "svg",
      ],
    },
  };

  try {
    await html2pdf().set(opt).from(contentElement).save();
  } catch (err) {
    console.error("Auto-download failed:", err);
    printReport(htmlString);
  } finally {
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  }
};

/* ─── Print (browser print dialog) ─────────────────────────────────────── */
export const printReport = (htmlString) => {
  if (!htmlString || htmlString.trim() === "") {
    alert("No report content available to print.");
    return;
  }

  const preparedHtml = prepareReportHtml(htmlString);
  const printCSS = `
    <style media="print">
      @page { size: A4 portrait; margin: 0; }
      ${PRINT_CSS}
    </style>
  `;

  const finalHtml = preparedHtml.includes("</head>")
    ? preparedHtml.replace("</head>", printCSS + "</head>")
    : printCSS + preparedHtml;

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Please allow popups to print the report.");
    return;
  }

  printWindow.document.open();
  printWindow.document.write(finalHtml);
  printWindow.document.close();

  const handlePrintAction = () => {
    printWindow.focus();
    printWindow.print();
  };

  if (printWindow.document.readyState === "complete") {
    setTimeout(handlePrintAction, 500);
  } else {
    printWindow.onload = () => setTimeout(handlePrintAction, 500);
    setTimeout(handlePrintAction, 3000);
  }
};
