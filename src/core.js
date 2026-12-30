// SPDX-License-Identifier: Apache-2.0
// Pure logic: no browser APIs, so it runs in the background script, the UI pages and `node --test`.

export const API_VERSION = "1.16.1";
export const CLIENT_NAME = "navidrome-checker";

// ---- Server address and Subsonic API URLs ----

// Base address without trailing slash; throws for anything that is not http(s).
export function serverBase(url) {
    const u = new URL(url.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("invalid address");
    return u.origin + u.pathname.replace(/\/+$/, "");
}

// Match pattern for permissions.request, e.g. "https://music.example.org/*". No port: Firefox rejects ports.
export function originPattern(url) {
    const { protocol, hostname } = new URL(url);
    return `${protocol}//${hostname}/*`;
}

// Subsonic token auth: t = md5(password + salt). Only token and salt are stored, never the password.
export function makeToken(password, salt) {
    return md5(password + salt);
}

// Login parameters from the stored settings, or null if the login is not set up yet.
// OpenSubsonic API key (Navidrome 0.65+): only apiKey, a "u" next to it is an error 43.
export function authParams(settings) {
    if (settings.authMode === "apiKey") return settings.apiKey ? { apiKey: settings.apiKey } : null;
    return settings.user && settings.token ? { u: settings.user, t: settings.token, s: settings.salt } : null;
}

export function apiUrl(base, auth, endpoint, params = {}) {
    const query = new URLSearchParams({ ...auth, v: API_VERSION, c: CLIENT_NAME, f: "json", ...params });
    return `${base}/rest/${endpoint}?${query}`;
}

// Navidrome web UI page of an album (react-admin route).
export function albumLink(base, albumId) {
    return `${base}/app/#/album/${encodeURIComponent(albumId)}/show`;
}

// Unwraps a Subsonic JSON response; throws with the server's message on status "failed".
export function subsonicBody(json) {
    const body = json?.["subsonic-response"];
    if (!body) throw new Error("not a Subsonic server");
    if (body.status !== "ok") throw Object.assign(new Error(body.error?.message || "request failed"), { code: body.error?.code });
    return body;
}

// ---- Matching ----

// Bracketed or dashed extras that streaming sites add but a local library usually does not have.
const EXTRA = "feat\\.?|ft\\.?|featuring|with|official|video|audio|lyrics?|visuali[sz]er|remaster(ed)?|\\d{4} remaster|live|mono|stereo|explicit|clean|bonus track|deluxe|anniversary|version|mix(ed)? by";
const BRACKETED = new RegExp(`\\s*[(\\[][^)\\]]*\\b(${EXTRA})\\b[^)\\]]*[)\\]]`, "gi");
const DASHED = new RegExp(`\\s+[-–—]\\s+[^-–—]*\\b(${EXTRA})\\b.*$`, "i");

// Title as it would be searched: "Song (feat. X) - Remastered 2011" -> "Song".
export function cleanTitle(title) {
    return (title || "").replace(BRACKETED, "").replace(DASHED, "").replace(/\s+feat\.?\s.*$|\s+ft\.?\s.*$/i, "").trim();
}

// YouTube Music adds " - Topic" to auto-generated artist channels.
export function cleanArtist(artist) {
    return (artist || "").replace(/\s+-\s+Topic$/i, "").trim();
}

// Lower case, no accents, "&" = "and", no leading "the", only letters, digits and single spaces.
export function normalize(text) {
    return (text || "")
        .normalize("NFD").replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim()
        .replace(/^the /, "");
}

// "A feat. B, C & D" -> ["a", "b", "c", "d"]
function artistNames(artist) {
    return cleanArtist(artist)
        .split(/\s*(?:,|;|\/|\bx\b|\bfeat\.?|\bft\.?|\bfeaturing\b|\bwith\b|&|\band\b|\bund\b)\s*/i)
        .map(normalize)
        .filter(Boolean);
}

// True if one of the wanted artists appears in the found entry (or the whole names are equal).
export function artistMatches(wanted, ...found) {
    const want = normalize(cleanArtist(wanted));
    if (!want) return true; // the page gave no artist: the title alone decides
    const have = found.filter(Boolean);
    if (have.some(f => normalize(f) === want)) return true;
    const foundNames = new Set(have.flatMap(artistNames));
    return artistNames(wanted).some(name => foundNames.has(name));
}

// search3 queries, most specific first: common titles ("Intro", "Home") can return hundreds of songs,
// so the first artist narrows the search; the plain title is the fallback with a bigger result count.
export function searchQueries(name, artist) {
    const clean = cleanTitle(name);
    if (!clean) return [];
    const first = artistNames(artist)[0];
    return first ? [`${clean} ${first}`, clean] : [clean];
}

// Best song from a search3 result for the playing track, or null.
export function findSong(songs, { title, artist }) {
    const want = normalize(cleanTitle(title));
    if (!want) return null;
    return (songs || []).find(s =>
        normalize(cleanTitle(s.title)) === want && artistMatches(artist, s.artist, s.displayArtist, s.albumArtist)
    ) || null;
}

// Album from a search3 result with the same name and a matching artist, or null.
export function findAlbum(albums, { album, artist }) {
    const want = normalize(cleanTitle(album));
    if (!want) return null;
    return (albums || []).find(a => normalize(cleanTitle(a.name)) === want && artistMatches(artist, a.artist, a.displayArtist)) || null;
}

// ---- Extra sites ----

// One site per line ("example.com", "https://player.example.com" or a match pattern), "#" starts a comment.
// Returns match patterns; throws with the offending line.
export function parseSites(text) {
    const patterns = [];
    for (const raw of (text || "").split("\n")) {
        const line = raw.replace(/#.*/, "").trim();
        if (!line) continue;
        const withScheme = /^[a-z*]+:\/\//i.test(line) ? line : `https://${line}`;
        const m = withScheme.match(/^(https?|\*):\/\/(\*\.)?([a-z0-9.-]+\.[a-z]{2,}|localhost)(:\d+)?(\/.*)?$/i);
        if (!m) throw new Error(line);
        // Match patterns do not allow a port in Firefox; the host is enough for a music site.
        patterns.push(`${m[1]}://${m[2] || ""}${m[3].toLowerCase()}${m[5] && m[5] !== "/" ? m[5] : "/*"}`);
    }
    return [...new Set(patterns)];
}

// Host part of a match pattern: "https://*.bandcamp.com/*" -> "*.bandcamp.com".
export function patternHost(pattern) {
    return pattern.replace(/^[^:]+:\/\//, "").replace(/\/.*$/, "");
}

// True if the page belongs to one of the switched-off hosts (exact host or "*." for subdomains).
export function isDisabled(pageUrl, disabledHosts) {
    let host;
    try {
        host = new URL(pageUrl).hostname;
    } catch {
        return false;
    }
    return (disabledHosts || []).some(h => h === host || (h.startsWith("*.") && (host === h.slice(2) || host.endsWith(h.slice(1)))));
}

// ---- Wishlist ----

const wishKey = w => `${normalize(w.artist)}|${normalize(cleanTitle(w.title))}`;

// Adds a track unless it is already on the list; returns a new array.
export function addWish(list, { title, artist, album, page }) {
    const item = { title, artist: cleanArtist(artist), album: album || "", page: page || "", added: new Date().toISOString().slice(0, 10) };
    return list.some(w => wishKey(w) === wishKey(item)) ? list : [...list, item];
}

// RFC 4180: quote fields with commas, quotes or line breaks; double the quotes.
// A leading "'" keeps spreadsheets from running a song title like "=1+1" as a formula.
export function toCsv(list) {
    const field = v => {
        const text = String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&");
        return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const cols = ["artist", "title", "album", "page", "added"];
    return [cols.join(","), ...list.map(w => cols.map(c => field(w[c])).join(","))].join("\r\n") + "\r\n";
}

// ---- MD5 (RFC 1321) ----
// Subsonic token auth needs MD5, and WebCrypto does not offer it.

const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);

export function md5(text) {
    const bytes = new TextEncoder().encode(text);
    const len = ((bytes.length + 8) >>> 6) * 64 + 64;
    const msg = new Uint8Array(len);
    msg.set(bytes);
    msg[bytes.length] = 0x80;
    const view = new DataView(msg.buffer);
    view.setUint32(len - 8, (bytes.length * 8) >>> 0, true);
    view.setUint32(len - 4, Math.floor(bytes.length / 2 ** 29), true);

    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let off = 0; off < len; off += 64) {
        let a = a0, b = b0, c = c0, d = d0;
        for (let i = 0; i < 64; i++) {
            let f, g;
            if (i < 16) { f = (b & c) | (~b & d); g = i; }
            else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
            else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
            else { f = c ^ (b | ~d); g = (7 * i) % 16; }
            const sum = (a + f + K[i] + view.getUint32(off + g * 4, true)) | 0;
            a = d; d = c; c = b;
            b = (b + ((sum << S[i]) | (sum >>> (32 - S[i])))) | 0;
        }
        a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
    }
    const out = new DataView(new ArrayBuffer(16));
    [a0, b0, c0, d0].forEach((v, i) => out.setUint32(i * 4, v, true));
    return [...new Uint8Array(out.buffer)].map(x => x.toString(16).padStart(2, "0")).join("");
}
