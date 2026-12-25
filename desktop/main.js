const { app, BrowserWindow, Menu, shell, session } = require("electron");
const path = require("path");
const fs = require("fs");

const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));

const INTERNAL = [
  /(^|\.)claude\.ai$/,
  /(^|\.)claudeusercontent\.com$/,
  /(^|\.)anthropic\.com$/,
  /^accounts\.google\.com$/,
  /^appleid\.apple\.com$/,
];
const isInternal = (u) => {
  try { const h = new URL(u).hostname; return INTERNAL.some((r) => r.test(h)); }
  catch { return false; }
};

const UA = () =>
  session.defaultSession.getUserAgent().replace(/\sElectron\/\S+/, "").replace(/\s(skunk\.?|Corpora)\/\S+/i, "");

const abrirFora = (url) => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); };

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 380,
    minHeight: 560,
    title: cfg.title,
    backgroundColor: "#F5F4EE",
    icon: path.join(__dirname, "build", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      partition: "persist:vellum",
      contextIsolation: true,
      sandbox: true,
    },
  });

  win.webContents.setUserAgent(UA());
  win.loadURL(cfg.url);

  win.on("page-title-updated", (e) => { e.preventDefault(); win.setTitle(cfg.title); });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isInternal(url)) {
      return { action: "allow", overrideBrowserWindowOptions: { autoHideMenuBar: true, webPreferences: { partition: "persist:vellum" } } };
    }
    abrirFora(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (!isInternal(url)) { e.preventDefault(); abrirFora(url); }
  });
}

function buildMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac ? [{ label: "Corpora", submenu: [{ role: "about", label: "Sobre o Corpora" }, { type: "separator" }, { role: "hide", label: "Ocultar" }, { role: "quit", label: "Sair" }] }] : []),
    { label: "Editar", submenu: [{ role: "undo", label: "Desfazer" }, { role: "redo", label: "Refazer" }, { type: "separator" }, { role: "cut", label: "Recortar" }, { role: "copy", label: "Copiar" }, { role: "paste", label: "Colar" }, { role: "selectAll", label: "Selecionar tudo" }] },
    { label: "Ver", submenu: [
      { label: "Início do Corpora", accelerator: "CmdOrCtrl+Shift+H", click: () => win && win.loadURL(cfg.url) },
      { role: "reload", label: "Recarregar" },
      { type: "separator" },
      { role: "zoomIn", label: "Aumentar" }, { role: "zoomOut", label: "Diminuir" }, { role: "resetZoom", label: "Tamanho normal" },
      { type: "separator" },
      { role: "togglefullscreen", label: "Tela cheia" },
    ] },
    { label: "Janela", submenu: [{ role: "minimize", label: "Minimizar" }, { role: "close", label: "Fechar" }] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    session.fromPartition("persist:vellum").setPermissionRequestHandler((_, pedido, responder) => responder(["clipboard-sanitized-write", "fullscreen"].includes(pedido)));
    buildMenu();
    createWindow();
    app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
}
