(function () {
  const out = document.getElementById("out");
  const zoomRoot = document.getElementById("zoomRoot");
  const viewport = document.getElementById("viewport");
  const titleEl = document.getElementById("title");
  const closeBtn = document.getElementById("close");
  const zoomOutBtn = document.getElementById("zoomOut");
  const zoomInBtn = document.getElementById("zoomIn");
  const zoomResetBtn = document.getElementById("zoomReset");
  const zoomLabel = document.getElementById("zoomLabel");

  let mermaidReady = false;

  const ZOOM_MIN = 0.25;
  const ZOOM_MAX = 5;
  const ZOOM_STEP_BTN = 0.15;
  const ZOOM_STEP_WHEEL = 0.08;
  let zoomScale = 1;

  function requestClose() {
    window.parent.postMessage({ type: "__specula_close" }, "*");
  }

  closeBtn.addEventListener("click", requestClose);

  function applyZoom() {
    zoomScale = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoomScale));
    zoomRoot.style.zoom = String(zoomScale);
    zoomLabel.textContent = `${Math.round(zoomScale * 100)}%`;
  }

  function resetZoom() {
    zoomScale = 1;
    applyZoom();
  }

  function showError(msg) {
    resetZoom();
    out.innerHTML = "";
    const p = document.createElement("pre");
    p.className = "err";
    p.textContent = msg;
    out.appendChild(p);
  }

  function setupZoomUi() {
    zoomOutBtn.addEventListener("click", () => {
      zoomScale -= ZOOM_STEP_BTN;
      applyZoom();
    });
    zoomInBtn.addEventListener("click", () => {
      zoomScale += ZOOM_STEP_BTN;
      applyZoom();
    });
    zoomResetBtn.addEventListener("click", resetZoom);

    viewport.setAttribute(
      "title",
      "提示：Ctrl（Mac：⌘）+ 滚轮 缩放内容；Shift + 滚轮 横向滚动。"
    );

    document.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          zoomScale += e.deltaY > 0 ? -ZOOM_STEP_WHEEL : ZOOM_STEP_WHEEL;
          applyZoom();
          return;
        }
        if (e.shiftKey) {
          e.preventDefault();
          viewport.scrollLeft += e.deltaY + e.deltaX;
        }
      },
      { passive: false, capture: true }
    );
  }

  setupZoomUi();

  async function ensureMermaid() {
    if (mermaidReady || typeof mermaid === "undefined") return;
    const init = mermaid.initialize({
      startOnLoad: false,
      securityLevel: "loose",
      theme: "neutral",
    });
    if (init != null && typeof init.then === "function") await init;
    mermaidReady = true;
  }

  /** 若首尾成对出现常见 LaTeX 定界符，则剥掉后再渲染（可重复剥多层）。 */
  function stripLatexDelimiters(raw) {
    let s = raw.replace(/^\uFEFF/, "").trim();
    let changed = true;
    while (changed) {
      changed = false;
      const pairs = [
        ["$$", "$$"],
        ["\\[", "\\]"],
        ["\\(", "\\)"],
        ["$", "$"],
      ];
      for (const [a, b] of pairs) {
        if (s.startsWith(a) && s.endsWith(b) && s.length >= a.length + b.length) {
          s = s.slice(a.length, -b.length).trim();
          changed = true;
          break;
        }
      }
      if (changed) continue;
      const m = s.match(/^\\begin\{([^}]+)\}([\s\S]*)\\end\{\1\}$/);
      if (m && m[1]) {
        s = m[2].trim();
        changed = true;
      }
    }
    return s;
  }

  async function renderLatex(text) {
    titleEl.textContent = "LaTeX";
    resetZoom();
    out.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.style.padding = "4px 0";
    wrap.style.minWidth = "min-content";
    if (typeof katex === "undefined") {
      showError("KaTeX 未能加载，请确认已安装 vendor/katex（可运行 npm install && npm run vendor）。");
      return;
    }
    const body = stripLatexDelimiters(text);
    if (!body) {
      showError("去掉定界符后没有可渲染的内容。");
      return;
    }
    try {
      katex.render(body, wrap, {
        displayMode: true,
        throwOnError: false,
        errorColor: "#b00020",
      });
    } catch (e) {
      showError(String(e?.message || e));
      return;
    }
    out.appendChild(wrap);
  }

  async function renderMermaid(text) {
    titleEl.textContent = "Mermaid";
    resetZoom();
    out.innerHTML = "";
    if (typeof mermaid === "undefined") {
      showError("Mermaid 未能加载，请确认已安装 vendor/mermaid.min.js（可运行 npm install && npm run vendor）。");
      return;
    }
    await ensureMermaid();
    const id = "mermaid-svg-" + Math.random().toString(36).slice(2);
    try {
      const { svg } = await mermaid.render(id, text);
      const holder = document.createElement("div");
      holder.style.display = "inline-block";
      holder.style.minWidth = "min-content";
      holder.innerHTML = svg;
      out.appendChild(holder);
    } catch (e) {
      showError(String(e?.message || e));
    }
  }

  window.addEventListener("message", (ev) => {
    if (ev.data?.type !== "__specula_render") return;
    const { text, mode } = ev.data.payload || {};
    if (!text) {
      showError("没有可渲染的内容。");
      return;
    }
    if (mode === "latex") {
      renderLatex(text);
    } else if (mode === "mermaid") {
      renderMermaid(text);
    } else {
      showError("未知模式: " + mode);
    }
  });
})();
