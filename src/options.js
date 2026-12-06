// SPDX-License-Identifier: AGPL-3.0-or-later
import { serverBase, originPattern, parseSites, makeToken } from "./core.js";
import { msg } from "./i18n.js";

const $ = id => document.getElementById(id);
const statusEl = $("status");
let stored = {};

// storage.local, not sync: the token should not travel through browser sync.
chrome.storage.local.get(["serverUrl", "user", "token", "showIndicator", "indicatorPosition", "customSites"]).then(s => {
    stored = s;
    $("url").value = s.serverUrl || "";
    $("user").value = s.user || "";
    $("password").placeholder = s.token ? msg("passwordUnchanged") : "";
    $("indicator").checked = s.showIndicator !== false;
    $("position").value = s.indicatorPosition || "bottom-right";
    $("sites").value = s.customSites || "";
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
    const user = $("user").value.trim();
    const password = $("password").value;
    // The token depends on the password; without a new one it is only reusable for the same user.
    if (!password && (!stored.token || user !== stored.user)) {
        statusEl.textContent = `❌ ${msg("passwordNeeded")}`;
        return;
    }
    // permissions.request must run directly in the submit handler, before any await (Firefox drops the user gesture otherwise).
    chrome.permissions.request({ origins: [originPattern(base), ...sites] }).then(async granted => {
        const data = { serverUrl: base, user, showIndicator: $("indicator").checked, indicatorPosition: $("position").value, customSites: $("sites").value };
        if (password) {
            const salt = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, "0")).join("");
            Object.assign(data, { salt, token: makeToken(password, salt) });
        }
        await chrome.storage.local.set(data);
        stored = { ...stored, ...data };
        $("password").value = "";
        $("password").placeholder = msg("passwordUnchanged");
        statusEl.textContent = granted ? `✅ ${msg("saved")}` : `⚠️ ${msg("savedNoPermission")}`;
    });
});

$("test").addEventListener("click", async () => {
    statusEl.textContent = msg("stateChecking");
    const { ok, error } = await chrome.runtime.sendMessage({ type: "ping" });
    statusEl.textContent = ok ? `✅ ${msg("connectionOk")}` : `❌ ${msg("stateError", [error || ""])}`;
});
