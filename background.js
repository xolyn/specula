const MENU_ROOT = "specula-root";
const MENU_LATEX = "specula-latex";
const MENU_MERMAID = "specula-mermaid";

function registerMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ROOT,
      title: "specula",
      contexts: ["selection"],
    });
    chrome.contextMenus.create({
      id: MENU_LATEX,
      parentId: MENU_ROOT,
      title: "render as latex",
      contexts: ["selection"],
    });
    chrome.contextMenus.create({
      id: MENU_MERMAID,
      parentId: MENU_ROOT,
      title: "render as mermaid",
      contexts: ["selection"],
    });
  });
}

chrome.runtime.onInstalled.addListener(registerMenus);

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id || !info.selectionText) return;
  if (info.menuItemId !== MENU_LATEX && info.menuItemId !== MENU_MERMAID) return;

  const mode = info.menuItemId === MENU_LATEX ? "latex" : "mermaid";

  chrome.scripting
    .executeScript({
      target: { tabId: tab.id },
      func: (text, modeArg) => {
        globalThis.__speculaInject = { text, mode: modeArg };
      },
      args: [info.selectionText, mode],
    })
    .then(() =>
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["inject.js"],
      })
    )
    .catch((err) => {
      console.error("[Specula] 注入失败（某些页面如 chrome://、应用商店、PDF 内嵌页无法注入）:", err);
    });
});
