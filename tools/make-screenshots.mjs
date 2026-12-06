// Screenshots of the real popup and settings page with demo data, in English and German.
// Output: docs/screenshots/{en,de}/{found,missing,settings,overview}.png. Usage: node tools/make-screenshots.mjs
// The extension pages are served over a local HTTP server and the chrome.* API is replaced by a mock,
// so no Navidrome server and no installed extension are needed.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { launch, ROOT } from "./chrome.mjs";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404).end();
        return;
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }).end(fs.readFileSync(file));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

// Demo data only: obviously made-up placeholder names, no real artists or songs.
const FOUND = {
    track: { title: "Example Song (Remastered 2019)", artist: "The Sample Rates", album: "Demo Tapes", page: "" },
    result: { state: "found", song: { title: "Example Song", artist: "Sample Rates" }, album: { name: "Demo Tapes", songCount: 11 }, link: "https://music.example.org/app/#/album/1/show" },
};
const MISSING = {
    track: { title: "Placeholder Blues", artist: "Lorem Ipsum Trio", album: "Test Pressing", page: "" },
    result: { state: "missing", song: null, album: null, link: null },
};
const WISHLIST = [
    { artist: "Lorem Ipsum Trio", title: "Placeholder Blues", album: "Test Pressing" },
    { artist: "Ada Mock-up", title: "Fixture No. 2", album: "" },
    { artist: "Null & Void", title: "Undefined", album: "Edge Cases" },
];

// Runs in the page before any script: fake chrome.* API.
const mock = (lang, messages, status) => `(() => {
    const messages = ${JSON.stringify(messages)};
    const store = { serverUrl: "https://music.example.org", authMode: "apiKey", apiKey: "demo-key", disabledSites: ["soundcloud.com"], showIndicator: true,
        customSites: "player.example.com", wishlist: ${JSON.stringify(WISHLIST)} };
    window.chrome = {
        i18n: {
            getUILanguage: () => "${lang}",
            getMessage: (key, subs = []) => (messages[key]?.message ?? "").replace(/\\$(\\$|\\d)/g, (_, x) => x === "$" ? "$" : subs[x - 1]),
        },
        storage: {
            local: {
                get: async keys => Object.fromEntries([].concat(keys).filter(k => k in store).map(k => [k, store[k]])),
                set: async values => Object.assign(store, values),
            },
            onChanged: { addListener: () => {} },
        },
        permissions: { request: async () => true },
        tabs: { query: async () => [{ id: 1 }], sendMessage: async () => (${JSON.stringify(status)}), create: () => {} },
        runtime: { getManifest: () => (${JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8")))}), openOptionsPage: () => {}, sendMessage: async () => ({ ok: true, added: true }) },
    };
})();`;

const chrome = await launch();
try {
    for (const lang of ["en", "de"]) {
        const messages = JSON.parse(fs.readFileSync(path.join(ROOT, `_locales/${lang}/messages.json`), "utf8"));
        const out = name => path.join(ROOT, `docs/screenshots/${lang}/${name}.png`);
        const shoot = async (name, width) => {
            await chrome.cdp("Emulation.setDeviceMetricsOverride", { width, height: 100, deviceScaleFactor: 2, mobile: false });
            await chrome.sleep(300);
            const height = await chrome.eval("Math.ceil(document.documentElement.scrollHeight)");
            await chrome.screenshot(out(name), width, height, 2);
        };
        const page = async (status, url, then) => {
            const { identifier } = await chrome.cdp("Page.addScriptToEvaluateOnNewDocument", { source: mock(lang, messages, status) });
            await chrome.cdp("Page.navigate", { url: `${base}${url}` });
            await chrome.sleep(1000);
            await then();
            await chrome.cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier });
        };

        await page(FOUND, "/src/popup.html", () => shoot("found", 344));
        await page(MISSING, "/src/popup.html", async () => {
            await chrome.eval(`document.getElementById("wishlist").open = true`);
            await shoot("missing", 344);
        });
        await page(FOUND, "/src/options.html", () => shoot("settings", 960));

        // Overview: a made-up player page with the status button and the opened popup, as in real use.
        const img = file => `data:image/png;base64,${fs.readFileSync(file).toString("base64")}`;
        const html = `<html><body><style>
            body{margin:0;width:960px;height:720px;overflow:hidden;font-family:"Noto Sans","DejaVu Sans",sans-serif;background:#121212;color:#eee}
            .bar{height:44px;background:#dfe1e5;display:flex;align-items:center;gap:10px;padding:0 14px}
            .url{flex:1;height:28px;border-radius:14px;background:#fff;color:#555;font-size:14px;line-height:28px;padding:0 14px}
            .ext{position:relative;width:26px;height:26px}
            .ext img{width:26px;height:26px}
            .ext b{position:absolute;right:-6px;bottom:-4px;background:#2e9e5b;color:#fff;font-size:10px;padding:0 4px;border-radius:4px}
            .cover{position:absolute;left:60px;top:120px;width:360px;height:360px;border-radius:8px;background:linear-gradient(135deg,#3f7de0,#7c4dff 60%,#e0457b)}
            .meta{position:absolute;left:60px;top:505px}
            .meta h2{margin:0;font-size:26px}.meta p{margin:6px 0;color:#aaa}
            .player{position:absolute;left:0;right:0;bottom:0;height:70px;background:#1e1e1e;border-top:1px solid #333}
            .progress{position:absolute;left:220px;right:220px;top:44px;height:4px;background:#444;border-radius:2px}
            .progress i{display:block;width:40%;height:4px;background:#eee;border-radius:2px}
            .dot{position:absolute;right:20px;bottom:96px;width:40px;height:40px;border-radius:50%;background:#303030;
                display:flex;align-items:center;justify-content:center;box-shadow:0 3px 5px -1px rgba(0,0,0,.2),0 6px 10px rgba(0,0,0,.14),0 1px 18px rgba(0,0,0,.12)}
            .popup{position:absolute;right:18px;top:52px;width:344px;border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5)}
            </style>
            <div class="bar"><div class="url">player.example.com</div><div class="ext"><img src="${img(path.join(ROOT, "icons/icon48.png"))}"><b>✓</b></div></div>
            <div class="cover"></div>
            <div class="meta"><h2>${FOUND.track.title}</h2><p>${FOUND.track.artist} · ${FOUND.track.album}</p></div>
            <div class="player"><div class="progress"><i></i></div></div>
            <div class="dot"><svg viewBox="0 0 24 24" width="24" height="24" style="fill:none;stroke:#4caf50;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round"><path d="M6.5 12.5 10.5 16.5 17.5 8.5"/></svg></div>
            <img class="popup" src="${img(out("found"))}"></body></html>`;
        const { frameTree } = await chrome.cdp("Page.getFrameTree");
        await chrome.cdp("Page.setDocumentContent", { frameId: frameTree.frame.id, html });
        await chrome.screenshot(out("overview"), 960, 720, 1);
    }
} finally {
    chrome.close();
    server.close();
}
process.exit();
