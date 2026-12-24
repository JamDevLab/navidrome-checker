// SPDX-License-Identifier: Apache-2.0
// Talks to the Subsonic API (the extension origin is not bound by the music site's CORS rules),
// sets the toolbar badge per tab and registers the content script on the user's extra sites.
import { apiUrl, authParams, isDisabled, subsonicBody, searchQueries, cleanArtist, findSong, findAlbum, albumLink, parseSites, addWish } from "./core.js";

const SETTINGS = ["serverUrl", "authMode", "apiKey", "user", "token", "salt", "disabledSites"];
const BADGE = {
    found: ["✓", "#2e9e5b"],
    missing: ["✗", "#d32f2f"],
    error: ["!", "#d97706"],
    setup: ["?", "#757575"],
};

// shortcut: in-memory cache, lost whenever the worker sleeps; enough to avoid repeat requests while a song plays.
const cache = new Map();

async function api(settings, endpoint, params) {
    const auth = authParams(settings);
    if (!settings.serverUrl || !auth) throw Object.assign(new Error("not set up"), { code: "setup" });
    const res = await fetch(apiUrl(settings.serverUrl, auth, endpoint, params), { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return subsonicBody(await res.json());
}

async function check(track) {
    const settings = await chrome.storage.local.get(SETTINGS);
    if (isDisabled(track.page, settings.disabledSites)) return { state: "off" };
    if (!settings.serverUrl || !authParams(settings)) return { state: "setup" };
    const key = JSON.stringify([settings.serverUrl, settings.authMode, track.title, track.artist, track.album]);
    if (cache.has(key)) return cache.get(key);

    try {
        let song = null;
        for (const query of searchQueries(track.title, track.artist)) {
            const songs = (await api(settings, "search3", { query, songCount: 100, albumCount: 0, artistCount: 0 })).searchResult3?.song;
            if ((song = findSong(songs, track))) break;
        }
        let album = null;
        for (const query of searchQueries(track.album, track.artist)) {
            const albums = (await api(settings, "search3", { query, songCount: 0, albumCount: 50, artistCount: 0 })).searchResult3?.album;
            if ((album = findAlbum(albums, track))) break;
        }
        const albumId = song?.albumId || album?.id;
        const result = {
            state: song ? "found" : "missing",
            song: song && { title: song.title, artist: song.artist, album: song.album },
            album: album && { name: album.name, songCount: album.songCount },
            link: albumId ? albumLink(settings.serverUrl, albumId) : null,
        };
        cache.set(key, result);
        return result;
    } catch (e) {
        // Missing host permission and network errors both end up here as a TypeError from fetch.
        return { state: "error", error: errorText(e) };
    }
}

// OpenSubsonic: 42 = login method not supported (API key on Navidrome < 0.65), 44 = invalid API key.
function errorText(e) {
    return { 42: chrome.i18n.getMessage("apiKeyUnsupported"), 44: chrome.i18n.getMessage("apiKeyInvalid"), setup: chrome.i18n.getMessage("stateSetup") }[e.code] || e.message;
}

function setBadge(tabId, state) {
    if (tabId === undefined) return;
    const [text, color] = BADGE[state] || ["", "#000"];
    chrome.action.setBadgeText({ tabId, text });
    chrome.action.setBadgeBackgroundColor({ tabId, color });
}

// The newest message per tab; the answer for an earlier song must not overwrite its badge.
const newest = new Map();
chrome.tabs.onRemoved.addListener(tabId => newest.delete(tabId));

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const tabId = sender.tab?.id;
    if (message.type === "check" || message.type === "clear") newest.set(tabId, message);
    if (message.type === "check") {
        check(message.track).then(result => {
            if (newest.get(tabId) === message) setBadge(tabId, result.state);
            sendResponse(result);
        });
        return true; // keeps the channel open for the async answer
    }
    if (message.type === "clear") {
        setBadge(tabId, null);
        return false;
    }
    if (message.type === "wish") {
        chrome.storage.local.get("wishlist").then(async ({ wishlist = [] }) => {
            const next = addWish(wishlist, { ...message.track, artist: cleanArtist(message.track.artist) });
            await chrome.storage.local.set({ wishlist: next });
            sendResponse({ added: next.length > wishlist.length });
        });
        return true;
    }
    if (message.type === "openOptions") {
        chrome.runtime.openOptionsPage();
        return false;
    }
    if (message.type === "ping") {
        chrome.storage.local.get(SETTINGS)
            .then(settings => api(settings, "ping"))
            .then(() => sendResponse({ ok: true }), e => sendResponse({ ok: false, error: errorText(e) }));
        return true;
    }
    return false;
});

// The content script for the user's extra sites is registered at runtime, only for sites the user allowed.
const CUSTOM_ID = "custom-sites";
async function registerCustomSites() {
    const { customSites } = await chrome.storage.local.get("customSites");
    let patterns = [];
    try {
        patterns = parseSites(customSites);
    } catch {
        // the options page validates before saving; ignore an invalid stored list
    }
    const allowed = [];
    for (const p of patterns) {
        if (await chrome.permissions.contains({ origins: [p] })) allowed.push(p);
    }
    await chrome.scripting.unregisterContentScripts({ ids: [CUSTOM_ID] }).catch(() => {});
    if (!allowed.length) return;
    try {
        await chrome.scripting.registerContentScripts([{ id: CUSTOM_ID, matches: allowed, js: ["src/content.js"], runAt: "document_idle" }]);
    } catch (e) {
        console.warn("Could not register extra sites:", e);
    }
}

// One run after the other: saving the settings fires several events at once, and two runs would register the same id twice.
let syncing = Promise.resolve();
function syncCustomSites() {
    syncing = syncing.then(registerCustomSites).catch(e => console.warn("Could not register extra sites:", e));
}

chrome.runtime.onInstalled.addListener(syncCustomSites);
chrome.runtime.onStartup.addListener(syncCustomSites);
chrome.storage.onChanged.addListener(changes => {
    if (changes.customSites) syncCustomSites();
    if (changes.serverUrl || changes.token || changes.apiKey || changes.authMode) cache.clear();
});
chrome.permissions.onAdded.addListener(syncCustomSites);
chrome.permissions.onRemoved.addListener(syncCustomSites);
