// SPDX-License-Identifier: Apache-2.0
import { serverBase, originPattern, parseSites, makeToken, patternHost } from "./core.js";
import { msg } from "./i18n.js";

const $ = id => document.getElementById(id);
const statusEl = $("status");
let stored = {};

// The built-in sites come from the manifest, so this list never drifts from what actually runs.
const BUILT_IN = [...new Set(chrome.runtime.getManifest().content_scripts.flatMap(cs => cs.matches).map(patternHost))];

const authMode = () => document.querySelector("input[name=auth]:checked").value;
function showAuth() {
    for (const mode of ["apiKey", "password"]) $(`auth-${mode}`).hidden = authMode() !== mode;
}
for (const radio of document.querySelectorAll("input[name=auth]")) radio.addEventListener("change", showAuth);

// storage.local, not sync: key and token should not travel through browser sync.
chrome.storage.local.get(["serverUrl", "authMode", "apiKey", "user", "token", "showIndicator", "indicatorPosition", "indicatorStyle", "customSites", "disabledSites"]).then(s => {
    stored = s;
    $("url").value = s.serverUrl || "";
    // Setups from before API keys existed have a token but no authMode.
    const mode = s.authMode || (s.token ? "password" : "apiKey");
    document.querySelector(`input[name=auth][value=${mode}]`).checked = true;
    showAuth();
    $("apikey").value = s.apiKey || "";
    $("user").value = s.user || "";
    $("password").placeholder = s.token ? msg("passwordUnchanged") : "";
    $("indicator").checked = s.showIndicator !== false;
    $("position").value = s.indicatorPosition || "bottom-right";
    $("look").value = s.indicatorStyle || "dark";
    $("sites").value = s.customSites || "";

    const disabled = new Set(s.disabledSites || []);
    $("site-list").replaceChildren(...BUILT_IN.map(host => {
        const label = document.createElement("label");
        const box = Object.assign(document.createElement("input"), { type: "checkbox", value: host, checked: !disabled.has(host) });
        label.append(box, " ", host.replace(/^\*\./, ""));
        return label;
    }));
});

$("form").addEventListener("submit", event => {
    event.preventDefault();
    let base, sites;
    try {
        base = serverBase($("url").value);
    } catch {
        statusEl.textContent = `❌ ${msg("invalidAddress")}`;
        return;
    }
    try {
        sites = parseSites($("sites").value);
    } catch (e) {
        statusEl.textContent = `❌ ${msg("invalidSite", [e.message])}`;
        return;
    }
    const mode = authMode();
    const apiKey = $("apikey").value.trim();
    const user = $("user").value.trim();
    const password = $("password").value;
    if (mode === "apiKey" && !apiKey) {
        statusEl.textContent = `❌ ${msg("apiKeyNeeded")}`;
        return;
    }
    // The token depends on the password; without a new one it is only reusable for the same user.
    if (mode === "password" && (!user || (!password && (!stored.token || user !== stored.user)))) {
        statusEl.textContent = `❌ ${msg("passwordNeeded")}`;
        return;
    }
    const disabledSites = [...$("site-list").querySelectorAll("input:not(:checked)")].map(box => box.value);

    // permissions.request must run directly in the submit handler, before any await (Firefox drops the user gesture otherwise).
    chrome.permissions.request({ origins: [originPattern(base), ...sites] }).then(async granted => {
        const data = {
            serverUrl: base, authMode: mode, apiKey: mode === "apiKey" ? apiKey : "", user,
            showIndicator: $("indicator").checked, indicatorPosition: $("position").value, indicatorStyle: $("look").value,
            customSites: $("sites").value, disabledSites,
        };
        if (mode === "password" && password) {
            const salt = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, "0")).join("");
            Object.assign(data, { salt, token: makeToken(password, salt) });
        }
        await chrome.storage.local.set(data);
        stored = { ...stored, ...data };
        $("password").value = "";
        if (stored.token) $("password").placeholder = msg("passwordUnchanged");
        statusEl.textContent = granted ? `✅ ${msg("saved")}` : `⚠️ ${msg("savedNoPermission")}`;
    }).catch(e => {
        statusEl.textContent = `❌ ${e.message}`;
    });
});

// About line: version from the manifest, licence, copyright and a link to the source code.
{
    const source = Object.assign(document.createElement("a"), { href: "https://github.com/JamDevLab/navidrome-checker", textContent: msg("sourceCode"), target: "_blank", rel: "noopener" });
    $("about").append(`${msg("extName")} ${chrome.runtime.getManifest().version} · Apache-2.0 · Copyright (C) 2026 JamDevLab · `, source);
}

$("test").addEventListener("click", async () => {
    statusEl.textContent = msg("stateChecking");
    const { ok, error } = await chrome.runtime.sendMessage({ type: "ping" });
    statusEl.textContent = ok ? `✅ ${msg("connectionOk")}` : `❌ ${msg("stateError", [error || ""])}`;
});
