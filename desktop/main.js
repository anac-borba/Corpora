// Vellum — app de desktop que abre o Vellum (publicado no claude.ai) numa janela própria.
// O conteúdo vive no claude.ai: guias, IA e dados se atualizam sozinhos.
const { app, BrowserWindow, Menu, shell, session } = require("electron");
const path = require("path");
const fs = require("fs");

const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));

// Sites que podem abrir DENTRO do app (o Vellum e o login do claude.ai).
// Qualquer outro link (chamado do CloudChat, Auvo etc.) abre no navegador padrão.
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

// User agent de Chrome comum: evita que o login do Google recuse a janela.
const UA = () =>
  session.defaultSession.getUserAgent().replace(/\sElectron\/\S+/, "").replace(/\s(skunk\.?|Vellum)\/\S+/i, "");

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
      partition: "persist:vellum", // mantém o login entre aberturas
      contextIsolation: true,
      sandbox: true,
    },
  });

  win.webContents.setUserAgent(UA());
  win.loadURL(cfg.url);

  // Não deixa a página trocar o título da janela.
  win.on("page-title-updated", (e) => { e.preventDefault(); win.setTitle(cfg.title); });

  // Links que abririam nova janela: internos (ex.: login do Google) ficam no app, o resto vai pro navegador.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isInternal(url)) {
      return { action: "allow", overrideBrowserWindowOptions: { autoHideMenuBar: true, webPreferences: { partition: "persist:vellum" } } };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (!isInternal(url)) { e.preventDefault(); shell.openExternal(url); }
  });
}

function buildMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac ? [{ label: "Vellum", submenu: [{ role: "about", label: "Sobre o Vellum" }, { type: "separator" }, { role: "hide", label: "Ocultar" }, { role: "quit", label: "Sair" }] }] : []),
    { label: "Editar", submenu: [{ role: "undo", label: "Desfazer" }, { role: "redo", label: "Refazer" }, { type: "separator" }, { role: "cut", label: "Recortar" }, { role: "copy", label: "Copiar" }, { role: "paste", label: "Colar" }, { role: "selectAll", label: "Selecionar tudo" }] },
    { label: "Ver", submenu: [
      { label: "Início do Vellum", accelerator: "CmdOrCtrl+Shift+H", click: () => win && win.loadURL(cfg.url) },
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

// Só uma janela do Vellum por vez.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    buildMenu();
    createWindow();
    app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
}
