// SPDX-License-Identifier: AGPL-3.0-or-later
// Reads the playing track from the Media Session API (set by most web players) and shows the result.
// Content scripts cannot import modules, so all matching happens in background.js.
(() => {
    // The built-in and the user's extra sites can overlap; run only once per page.
    if (window.__navidromeChecker) return;
    window.__navidromeChecker = true;

    const msg = (key, subs) => chrome.i18n.getMessage(key, subs);

    // Symbols drawn on a 24x24 grid, each centred on (12,12), so they sit exactly in the middle of the
    // round button. Emoji would not: their position depends on the page's fonts.
    const ICONS = {
        checking: '<circle class="spin" cx="12" cy="12" r="7" stroke-dasharray="30 14"/>',
        found: '<path d="M6.5 12.5 10.5 16.5 17.5 8.5"/>',
        missing: '<path d="M7.5 7.5 16.5 16.5M16.5 7.5 7.5 16.5"/>',
        wished: '<path d="M8 5.5h8v13l-4-3.25-4 3.25z"/>',
        error: '<path d="M12 5.5v8"/><circle class="dot" cx="12" cy="17.5" r="1.5"/>',
        setup: '<path d="M9.25 9.25a2.75 2.75 0 1 1 3.9 2.5c-.7.33-1.15.95-1.15 1.7v.3"/><circle class="dot" cx="12" cy="17.5" r="1.5"/>',
    };
    // [on white / as fill, on the dark surface]; each pair keeps at least 3:1 contrast for the symbol.
    // The first colour matches the toolbar badge in background.js.
    const COLORS = {
        checking: ["#757575", "#9e9e9e"], found: ["#2e9e5b", "#4caf50"], missing: ["#d32f2f", "#ef5350"],
        wished: ["#3f7de0", "#6b9cf0"], error: ["#d97706", "#ffa726"], setup: ["#757575", "#9e9e9e"],
    };
    const LOOKS = ["dark", "light", "filled"];

    let track = null;  // { title, artist, album, page }
    let result = null; // answer from background.js
    let showIndicator = true;

    // Shadow DOM keeps the page's CSS away from the button and ours away from the page.
    const host = document.createElement("div");
    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `<style>
        button { all: initial; position: fixed; z-index: 2147483647; box-sizing: border-box; width: 40px; height: 40px;
            display: flex; align-items: center; justify-content: center; padding: 0; margin: 0;
            border: 0; border-radius: 50%; cursor: pointer;
            box-shadow: 0 3px 5px -1px rgba(0,0,0,.2), 0 6px 10px rgba(0,0,0,.14), 0 1px 18px rgba(0,0,0,.12); }
        button.light { background: #fff; color: var(--c); border: 2px solid var(--c); box-shadow: 0 1px 6px rgba(0,0,0,.35); }
        button.dark { background: #303030; color: var(--cd); }
        button.filled { background: var(--c); color: #fff; }
        button.filled svg { stroke-width: 3; }
        button[hidden] { display: none; }
        button:focus-visible { outline: 3px solid #3f7de0; outline-offset: 2px; }
        svg { display: block; width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2.5;
            stroke-linecap: round; stroke-linejoin: round; }
        .dot { fill: currentColor; stroke: none; }
        .spin { transform-origin: 12px 12px; animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
    </style><button type="button" hidden></button>`;
    const button = root.querySelector("button");

    function setLook(look) {
        button.className = LOOKS.includes(look) ? look : LOOKS[0];
    }

    const POSITIONS = ["bottom-right", "bottom-left", "top-right", "top-left"];
    function place(position) {
        const [vertical, horizontal] = (POSITIONS.includes(position) ? position : POSITIONS[0]).split("-");
        Object.assign(button.style, { top: "", bottom: "", left: "", right: "", [vertical]: "20px", [horizontal]: "20px" });
    }

    function updateVisibility() {
        button.hidden = !showIndicator || !track || result?.state === "off";
    }

    function render(state) {
        if (ICONS[state]) {
            button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[state]}</svg>`;
            button.style.setProperty("--c", COLORS[state][0]);
            button.style.setProperty("--cd", COLORS[state][1]);
        }
        const label = {
            checking: msg("stateChecking"),
            found: result?.song ? msg("stateFoundDetail", [result.song.title, result.song.artist]) + " · " + msg("clickToOpen") : "",
            missing: msg("stateMissing") + " · " + msg("clickToWish"),
            error: msg("stateError", [result?.error || ""]),
            setup: msg("stateSetup"),
            wished: msg("stateWished"),
        }[state] || "";
        button.title = label;
        button.setAttribute("aria-label", label);
        updateVisibility();
    }

    button.addEventListener("click", async () => {
        if (!result) return;
        if (result.state === "found" && result.link) window.open(result.link, "_blank", "noopener");
        else if (result.state === "missing") {
            await chrome.runtime.sendMessage({ type: "wish", track });
            render("wished");
        } else if (result.state === "setup" || result.state === "error") chrome.runtime.sendMessage({ type: "openOptions" });
    });

    async function check(next) {
        track = next;
        result = null;
        render("checking");
        const answer = await chrome.runtime.sendMessage({ type: "check", track });
        if (track !== next) return; // a newer song started meanwhile
        result = answer;
        render(answer.state);
    }

    // The page owns navigator.mediaSession; polling is the only way to notice a new song from the content script.
    let lastKey = "";
    function poll() {
        const meta = navigator.mediaSession?.metadata;
        const key = meta ? `${meta.title}\n${meta.artist}\n${meta.album}` : "";
        if (key === lastKey) return;
        lastKey = key;
        if (meta?.title) {
            check({ title: meta.title, artist: meta.artist || "", album: meta.album || "", page: location.href });
        } else {
            track = result = null;
            render("checking");
            chrome.runtime.sendMessage({ type: "clear" });
        }
    }

    // The popup asks the open tab what is playing.
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (message.type === "status") sendResponse({ track, result });
    });

    chrome.storage.local.get(["showIndicator", "indicatorPosition", "indicatorStyle"]).then(({ showIndicator: v, indicatorPosition, indicatorStyle }) => {
        showIndicator = v !== false;
        place(indicatorPosition);
        setLook(indicatorStyle);
        document.documentElement.append(host);
        render(result?.state || "checking");
        poll();
        setInterval(poll, 2000);
    });
    chrome.storage.onChanged.addListener(changes => {
        if (changes.indicatorPosition) place(changes.indicatorPosition.newValue);
        if (changes.indicatorStyle) setLook(changes.indicatorStyle.newValue);
        if (changes.showIndicator) {
            showIndicator = changes.showIndicator.newValue !== false;
            updateVisibility();
        }
        // Login or switched-off sites changed: ask again for the current song.
        if (track && (changes.disabledSites || changes.apiKey || changes.token || changes.authMode || changes.serverUrl)) check(track);
    });
})();
