// SPDX-License-Identifier: AGPL-3.0-or-later
// Texts come from _locales/<lang>/messages.json; the browser picks the language.
export const msg = (key, substitutions) => chrome.i18n.getMessage(key, substitutions);

// Fills elements marked with data-i18n (text).
document.documentElement.lang = chrome.i18n.getUILanguage();
for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = msg(el.dataset.i18n);
