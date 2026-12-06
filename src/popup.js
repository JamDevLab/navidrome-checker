// SPDX-License-Identifier: AGPL-3.0-or-later
import { toCsv } from "./core.js";
import { msg } from "./i18n.js";

const $ = id => document.getElementById(id);
for (const el of document.querySelectorAll("[data-i18n-label]")) {
    el.title = msg(el.dataset.i18nLabel);
    el.setAttribute("aria-label", el.title);
}
$("settings").addEventListener("click", () => chrome.runtime.openOptionsPage());

// ---- Current tab ----

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
let status = null;
try {
    status = await chrome.tabs.sendMessage(tab.id, { type: "status" });
} catch {
    // no content script on this page
}

if (status?.result?.state === "off") {
    $("no-player").hidden = false;
    $("no-player").textContent = msg("stateOff");
} else if (!status?.track) {
    $("no-player").hidden = false;
} else {
    const { track, result } = status;
    $("track").hidden = false;
    $("track-title").textContent = track.title;
    $("track-artist").textContent = track.artist;
    const state = result?.state || "checking";
    const notice = $("notice");
    notice.className = `notice ${{ found: "ok", missing: "bad", error: "warn", setup: "warn" }[state] || ""}`;
    notice.textContent = {
        checking: msg("stateChecking"),
        found: result?.song ? msg("stateFoundDetail", [result.song.title, result.song.artist]) : "",
        missing: msg("stateMissing"),
        error: msg("stateError", [result?.error || ""]),
        setup: msg("stateSetup"),
    }[state];
    if (result?.album) $("album").textContent = msg("albumPresent", [result.album.name, String(result.album.songCount)]);
    else if (track.album && result && state !== "error" && state !== "setup") $("album").textContent = msg("albumMissing", [track.album]);
    if (result?.link) {
        $("open").hidden = false;
        $("open").addEventListener("click", () => chrome.tabs.create({ url: result.link }));
    }
    if (state === "missing") {
        $("wish").hidden = false;
        $("wish").addEventListener("click", async () => {
            const { added } = await chrome.runtime.sendMessage({ type: "wish", track });
            $("wish").textContent = added ? msg("stateWished") : msg("alreadyWished");
            $("wish").disabled = true;
        });
    }
    if (state === "setup" || state === "error") {
        $("open").hidden = false;
        $("open").textContent = msg("settings");
        $("open").addEventListener("click", () => chrome.runtime.openOptionsPage());
    }
}

// ---- Wishlist ----

async function renderWishlist() {
    const { wishlist = [] } = await chrome.storage.local.get("wishlist");
    $("wish-count").textContent = wishlist.length;
    $("wish-empty").hidden = wishlist.length > 0;
    $("export").hidden = wishlist.length === 0;
    $("wish-items").replaceChildren(...wishlist.map((w, i) => {
        const li = document.createElement("li");
        const text = document.createElement("span");
        text.textContent = `${w.artist} – ${w.title}`;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "icon-button";
        remove.textContent = "×";
        remove.title = msg("remove");
        remove.setAttribute("aria-label", `${msg("remove")}: ${text.textContent}`);
        remove.addEventListener("click", async () => {
            await chrome.storage.local.set({ wishlist: wishlist.filter((_, j) => j !== i) });
            renderWishlist();
        });
        li.append(text, remove);
        return li;
    }));
}
chrome.storage.onChanged.addListener(changes => changes.wishlist && renderWishlist());
renderWishlist();

$("export").addEventListener("click", async () => {
    const { wishlist = [] } = await chrome.storage.local.get("wishlist");
    // BOM so that Excel opens the UTF-8 file with the right umlauts.
    const url = URL.createObjectURL(new Blob(["﻿" + toCsv(wishlist)], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "navidrome-wishlist.csv" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});
