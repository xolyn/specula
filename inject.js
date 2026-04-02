(() => {
  const payload = globalThis.__speculaInject;
  delete globalThis.__speculaInject;
  if (!payload?.text) return;

  const existing = document.getElementById("__specula_ext_host");
  if (existing && typeof existing.__speculaCleanup === "function") {
    existing.__speculaCleanup();
  }

  const host = document.createElement("div");
  host.id = "__specula_ext_host";
  host.setAttribute(
    "style",
    [
      "position:fixed",
      "inset:0",
      "z-index:2147483647",
      "background:rgba(0,0,0,0.45)",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "padding:16px",
      "box-sizing:border-box",
    ].join(";")
  );

  const panel = document.createElement("div");
  panel.setAttribute(
    "style",
    [
      "position:relative",
      "width:min(920px,96vw)",
      "height:min(85vh,900px)",
      "background:#fff",
      "border-radius:10px",
      "box-shadow:0 12px 40px rgba(0,0,0,0.25)",
      "overflow:hidden",
      "display:flex",
      "flex-direction:column",
    ].join(";")
  );

  const iframe = document.createElement("iframe");
  iframe.setAttribute(
    "style",
    "border:0;width:100%;height:100%;flex:1;display:block;"
  );
  iframe.sandbox =
    "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox";

  const onKey = (e) => {
    if (e.key === "Escape") close();
  };

  const onMessage = (ev) => {
    if (ev.source !== iframe.contentWindow) return;
    if (ev.data?.type === "__specula_close") close();
  };

  const close = () => {
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("message", onMessage);
    host.remove();
  };

  host.__speculaCleanup = close;

  host.addEventListener("click", (e) => {
    if (e.target === host) close();
  });

  window.addEventListener("message", onMessage);
  window.addEventListener("keydown", onKey, true);

  const onIframeLoad = () => {
    iframe.contentWindow.postMessage(
      { type: "__specula_render", payload },
      "*"
    );
  };
  iframe.addEventListener("load", onIframeLoad);
  iframe.src = chrome.runtime.getURL("modal.html");

  panel.appendChild(iframe);
  host.appendChild(panel);
  document.documentElement.appendChild(host);
})();
