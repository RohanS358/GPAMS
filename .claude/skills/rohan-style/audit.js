// Paste into the page (browser console or a javascript tool) at each width. Returns what a person would trip over.
(() => {
  const shown = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden"; };
  const name = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/)[0] : "") + " " + (e.textContent || "").trim().slice(0, 24);
  const all = [...document.querySelectorAll("body *")].filter(shown);
  const controls = all.filter((e) => e.matches("a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]") && !(e.matches("a") && getComputedStyle(e).display === "inline" && e.closest("p,li"))); // links in a sentence are exempt (WCAG 2.5.8)
  const size = (e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); };
  const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
  const heads = all.filter((e) => e.matches("h1,h2,h3,h4"));
  const twice = heads.map((e) => e.textContent.trim().toLowerCase()).filter((t, i, a) => t && a.indexOf(t) !== i);
  return {
    width: innerWidth,
    sideScroll: document.documentElement.scrollWidth > innerWidth ? document.documentElement.scrollWidth : false,
    under24: controls.filter((e) => size(e) < 24).map(name),
    under44: controls.filter((e) => size(e) >= 24 && size(e) < 44).length,
    unnamed: controls.filter((e) => !(e.textContent.trim() || e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.title || e.labels?.length || e.querySelector("img[alt]:not([alt=''])"))).map(name),
    tinyText: all.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map(name),
    duplicateIds: [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))],
    repeatedHeadings: twice,
    titlesWithPeriod: heads.filter((e) => /[^.]\.$/.test(e.textContent.trim())).map(name),
    transitionAll: all.filter((e) => { const s = getComputedStyle(e); return s.transitionProperty === "all" && parseFloat(s.transitionDuration) > 0; }).map(name),
  };
})();
