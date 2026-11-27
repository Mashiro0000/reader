// Windows (and Mac/Linux) desktop app: a window that shows the static build in out/.
// Files are served on app://reader/ (a fixed, secure origin), so saved documents and settings
// survive restarts and browser APIs like crypto.randomUUID work.
const { app, BrowserWindow, protocol, net, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "out");
const ORIGIN = "app://reader";

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

function fileFor(url) {
  const { pathname } = new URL(url);
  let file = path.normalize(path.join(ROOT, decodeURIComponent(pathname)));
  if (!file.startsWith(ROOT)) return null; // no escaping the app folder
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    fs.accessSync(file);
    return file;
  } catch {
    return null;
  }
}

const isWeb = (url) => /^https?:\/\//i.test(url);

app.whenReady().then(() => {
  protocol.handle("app", async (req) => {
    const file = fileFor(req.url);
    if (!file) return new Response("Not found", { status: 404 });
    const res = await net.fetch(pathToFileURL(file).toString());
    // Cross-origin isolation lets the built-in voice use several CPU cores (SharedArrayBuffer).
    // "credentialless" still allows loading the voice model from huggingface.co.
    const headers = new Headers(res.headers);
    headers.set("Cross-Origin-Opener-Policy", "same-origin");
    headers.set("Cross-Origin-Embedder-Policy", "credentialless");
    if (file.endsWith(".wasm")) headers.set("Content-Type", "application/wasm");
    return new Response(res.body, { status: res.status, headers });
  });

  const win = new BrowserWindow({
    width: 1100,
    height: 820,
    minWidth: 360,
    title: "Reader",
    icon: path.join(__dirname, "..", "public", "icons", "icon-512.png"),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });

  // Links to websites open in the normal browser; the app window only ever shows the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isWeb(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (url.startsWith(ORIGIN)) return;
    e.preventDefault();
    if (isWeb(url)) shell.openExternal(url);
  });

  win.loadURL(`${ORIGIN}/`);
});

app.on("window-all-closed", () => app.quit());
