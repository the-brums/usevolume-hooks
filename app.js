(function () {
  "use strict";
  var PER_PAGE = 48;
  var phoneMQ = window.matchMedia("(max-width: 720px)");
  var DATA = [];
  var state = { q: "", view: "hooks", types: [], tags: [], sort: "default", page: 1 };

  var $ = function (id) { return document.getElementById(id); };
  var listEl = $("list"), countEl = $("count"), pagerEl = $("pager"), resetEl = $("reset");
  var qEl = $("q"), sortEl = $("sort");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtNum(n) { return typeof n === "number" ? n.toLocaleString("en-US") : n; }
  function mult(n) { return typeof n === "number" ? fmtNum(n) + "x" : n; }

  // ---------- URL state ----------
  function readURL() {
    var p = new URLSearchParams(location.search);
    state.q = p.get("q") || "";
    var v = p.get("view"); state.view = (v === "guides" || v === "all") ? v : "hooks";
    state.types = (p.get("type") || "").split("|").filter(Boolean);
    state.tags = (p.get("tag") || "").split("|").filter(Boolean);
    var s = p.get("sort"); state.sort = ["median", "top", "accounts", "newest", "oldest"].indexOf(s) >= 0 ? s : "default";
    state.page = Math.max(1, parseInt(p.get("page") || "1", 10) || 1);
  }
  function writeURL() {
    var p = new URLSearchParams();
    if (state.q) p.set("q", state.q);
    if (state.view !== "hooks") p.set("view", state.view);
    if (state.types.length) p.set("type", state.types.join("|"));
    if (state.tags.length) p.set("tag", state.tags.join("|"));
    if (state.sort !== "default") p.set("sort", state.sort);
    if (state.page > 1) p.set("page", String(state.page));
    var qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
  }

  // ---------- search index ----------
  function norm(s) { return String(s || "").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"'); }
  function buildIndex(d) {
    d.forEach(function (o, i) {
      o._i = i;
      o._s = norm([o.f, o.fl, o.fn, o.t, o.s, o.n, o.why, (o.rh || []).join(" "), o.yv, o.ea, o.bf, o.pt, (o.tags || []).join(" "), o.ocr].filter(Boolean).join(" \n "));
    });
  }
  function tokens(q) {
    var out = [], re = /"([^"]+)"|(\S+)/g, m;
    while ((m = re.exec(q))) out.push(norm(m[1] || m[2]));
    return out.filter(Boolean);
  }

  function topValue(o) {
    if (typeof o.top === "number" && !/likes/i.test(o.tl || "")) return o.top;
    if (typeof o.tp === "number") return o.tp;
    return null;
  }

  function inView(o) {
    if (state.view === "hooks") return o.h === 1;
    if (state.view === "guides") return o.h === 0;
    return true;
  }

  function filtered() {
    var toks = tokens(state.q);
    var res = DATA.filter(function (o) {
      if (!inView(o)) return false;
      if (state.types.length && state.types.indexOf(o.t) < 0) return false;
      if (state.tags.length) {
        var t = o.tags || [];
        for (var i = 0; i < state.tags.length; i++) if (t.indexOf(state.tags[i]) < 0) return false;
      }
      for (var j = 0; j < toks.length; j++) if (o._s.indexOf(toks[j]) < 0) return false;
      return true;
    });
    var s = state.sort;
    function byNum(get) {
      return function (a, b) {
        var x = get(a), y = get(b);
        if (x == null && y == null) return a._i - b._i;
        if (x == null) return 1;
        if (y == null) return -1;
        return (y - x) || (a._i - b._i);
      };
    }
    if (s === "median") res.sort(byNum(function (o) { return typeof o.m === "number" ? o.m : null; }));
    else if (s === "top") res.sort(byNum(topValue));
    else if (s === "accounts") res.sort(byNum(function (o) { return typeof o.a === "number" ? o.a : null; }));
    else if (s === "newest") res.sort(function (a, b) { return (b.d || "").localeCompare(a.d || "") || a._i - b._i; });
    else if (s === "oldest") res.sort(function (a, b) { return (a.d || "").localeCompare(b.d || "") || a._i - b._i; });
    return res;
  }

  // ---------- highlight ----------
  function hl(text) {
    var safe = esc(text);
    var toks = tokens(state.q).filter(function (t) { return t.length >= 2; });
    if (!toks.length) return safe;
    var re = new RegExp("(" + toks.map(function (t) { return esc(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")", "gi");
    // only highlight outside of HTML entities
    return safe.split(/(&[a-z]+;|&#\d+;)/).map(function (part, idx) { return idx % 2 ? part : part.replace(re, "<mark>$1</mark>"); }).join("");
  }

  // color [bracketed placeholders] like the Volume poster cards; input is already escaped/highlighted
  function accent(safe) {
    return safe.replace(/\[[^\[\]]*\]/g, function (m) { return '<span class="ph">' + m + '</span>'; });
  }

  // ---------- render ----------
  function copyBtn(text, label, big) {
    return '<button type="button" class="copy' + (big ? " big" : "") + '" data-copy="' + esc(text) + '" title="Copy to clipboard" aria-label="Copy ' + esc(label) + '">' +
      '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9" fill="none" stroke="currentColor" stroke-width="2"/></svg>' +
      '<span>' + esc(label) + '</span></button>';
  }

  function guideTitle(o) {
    var src = (o.ocr || "").split(" / ").map(function (x) { return x.trim(); }).filter(function (x) {
      var letters = (x.match(/[a-z]/gi) || []).length;
      return x.length >= 12 && letters >= 8 && letters / x.length > 0.6;
    });
    return src.length ? src[0] : (o.pt || o.t);
  }

  function dateLabel(d) {
    if (!d) return "";
    var dt = new Date(d + "T12:00:00");
    return isNaN(dt) ? d : dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function renderCard(o) {
    var guide = o.h === 0;
    var h = '<article class="card ' + (guide ? "guide" : "poster") + '" id="' + esc(o.id) + '">';

    // top metadata row
    h += '<div class="p-top"><div class="p-top-l">';
    h += '<span class="p-num">' + esc(o.cn || o.id) + '</span>';
    h += '<span class="p-type">' + esc(o.t) + '</span>';
    if (o.n) h += '<span class="niche">' + esc(o.n) + '</span>';
    if (guide && o.ix) h += '<span class="p-type">image ' + o.ix + '</span>';
    h += '</div>';
    var badge = o.mb || (o.s && o.s !== "Volume Library" ? o.s : "");
    if (badge) h += '<span class="p-badge">' + esc(badge) + '</span>';
    h += '</div>';

    var title = o.f || "";
    var hooks = o.rh || [];
    var skipFirst = false;
    if (guide) {
      h += '<p class="p-kicker">Guide / explainer</p>';
      h += '<p class="fmt small plain">' + hl(guideTitle(o)) + '</p>';
    } else if (title) {
      h += '<div class="p-kicker-row"><span class="p-kicker">' + esc(o.hlb || "Hook format") + '</span>' + copyBtn(title, "Copy hook", true) + '</div>';
      h += '<p class="fmt">' + accent(hl(title)) + '</p>';
      if (o.fn && o.fn.toLowerCase() !== title.toLowerCase()) h += '<p class="fname">' + hl(o.fn) + '</p>';
    } else if (hooks.length) {
      skipFirst = true;
      h += '<div class="p-kicker-row"><span class="p-kicker">Real hook</span>' + copyBtn(hooks[0], "Copy hook", true) + '</div>';
      h += '<p class="fmt small">' + hl(hooks[0]) + '</p>';
      if (o.fn) h += '<p class="fname">' + hl(o.fn) + '</p>';
    } else if (o.sheet_t) {
      h += '<p class="p-kicker">Hook list</p><p class="fmt small">' + hl(o.sheet_t) + '</p>';
    } else {
      h += '<p class="fmt small plain">' + hl(o.fn || o.pt || o.t) + '</p>';
    }
    if (o.why) h += '<p class="why">' + hl(o.why) + '</p>';

    // hero multiplier
    if (typeof o.m === "number") {
      var ml = (o.ml || "Median vs usual");
      h += '<div class="p-hero"><span class="p-kicker">' + esc(ml) + '</span><b class="p-mult">' + mult(o.m) + '</b>';
      if (/median|typical|format/i.test(ml)) h += '<span class="p-hero-sub">Compared to the account\u2019s usual reach</span>';
      h += '</div>';
    }

    // metric boxes
    var boxes = "";
    var bo = o.om ? /^Breakout posts:\s*(.+)$/i.exec(o.om) : null;
    if (bo) boxes += '<div class="p-box"><b>' + esc(bo[1]) + '</b><span>Breakout posts</span></div>';
    if (typeof o.a === "number") boxes += '<div class="p-box"><b>' + fmtNum(o.a) + '</b><span>Unique accounts</span></div>';
    if (o.top != null) boxes += '<div class="p-box"><b>' + (typeof o.top === "number" ? mult(o.top) : esc(o.top)) + '</b><span>' + esc(o.tl || "Top hook") + '</span></div>';
    if (typeof o.tp === "number") boxes += '<div class="p-box"><b>' + mult(o.tp) + '</b><span>Top post vs. usual</span></div>';
    if (boxes) h += '<div class="p-boxes">' + boxes + '</div>';
    if (o.om && !bo) h += '<p class="kv">' + esc(o.om) + '</p>';

    if (o.tags && o.tags.length) {
      h += '<div class="p-sec"><span class="p-kicker">' + esc(o.osl || "What is on screen") + '</span><div class="onscr">' + o.tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + '</div></div>';
    }

    var shown = skipFirst ? hooks.slice(1) : hooks;
    if (shown.length) {
      h += '<div class="p-sec"><span class="p-kicker">' + esc(skipFirst ? "More real hooks" : (o.rhl || "Real hooks")) + '</span><ul class="hooks">';
      shown.forEach(function (x) { h += '<li><span>' + hl(x) + '</span>' + copyBtn(x, "Copy") + '</li>'; });
      h += '</ul></div>';
    }
    if (o.yv) h += '<p class="kv"><b>Your version:</b> ' + hl(o.yv) + ' ' + copyBtn(o.yv, "Copy") + '</p>';
    if (o.ea) h += '<p class="kv"><b>Example accounts:</b> ' + hl(o.ea) + '</p>';
    if (o.bf) h += '<p class="kv"><b>Best for:</b> ' + hl(o.bf) + '</p>';
    if (o.fl) h += '<details class="ocr"><summary>Full card text (as read)</summary><pre>' + hl(o.fl) + '</pre></details>';
    if (o.ocr) h += '<details class="ocr"><summary>Text read from the image</summary><pre>' + hl(o.ocr) + '</pre></details>';

    h += '<div class="cfoot"><span class="pt" title="' + esc(o.pt || "") + '">' + esc(o.ld ? "Volume Library, " + o.ld : dateLabel(o.d)) + (o.pt ? " \u00b7 \u201c" + hl(o.pt) + "\u201d" : "") + '</span>';
    h += '<span class="cfoot-actions">';
    if (o.img) h += '<button type="button" class="imgbtn" data-img="' + esc(o.img) + '" data-post="' + esc(o.u) + '" data-title="' + esc(title || (hooks[0] || o.pt || o.id)) + '"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="1.8" fill="currentColor"/><path d="m4 18 5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>Original image</button>';
    h += (o.tpn ? '<span class="posted">Posted ' + o.tpn + 'x</span>' : "") + '<a href="' + esc(o.u) + '" target="_blank" rel="noopener">Original post \u2197</a></span></div>';
    h += '</article>';
    return h;
  }

  function renderChips() {
    var base = DATA.filter(inView);
    var types = {}, tags = {};
    base.forEach(function (o) {
      types[o.t] = (types[o.t] || 0) + 1;
      (o.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; });
    });
    state.types = state.types.filter(function (t) { return types[t]; });
    state.tags = state.tags.filter(function (t) { return tags[t]; });
    function chips(map, sel, attr) {
      var keys = Object.keys(map).sort(function (a, b) { return map[b] - map[a] || a.localeCompare(b); });
      if (!keys.length) return '<span style="font-size:13px;color:#8a8a8a;padding-top:4px">None for this collection</span>';
      return keys.map(function (k) {
        return '<button type="button" class="chip' + (sel.indexOf(k) >= 0 ? " on" : "") + '" data-' + attr + '="' + esc(k) + '" aria-pressed="' + (sel.indexOf(k) >= 0) + '">' + esc(k) + '<span class="n">' + fmtNum(map[k]) + '</span></button>';
      }).join("");
    }
    $("types").innerHTML = chips(types, state.types, "type");
    $("tags").innerHTML = chips(tags, state.tags, "tag");
    Array.prototype.forEach.call(document.querySelectorAll("#view button"), function (b) {
      b.classList.toggle("on", b.getAttribute("data-view") === state.view);
    });
  }

  function renderPager(total, pages) {
    if (pages <= 1) { pagerEl.innerHTML = ""; return; }
    var p = state.page, out = [];
    function btn(n, label, dis, on) { return '<button type="button" data-page="' + n + '"' + (dis ? " disabled" : "") + (on ? ' class="on" aria-current="page"' : "") + '>' + label + '</button>'; }
    if (phoneMQ.matches) {
      pagerEl.innerHTML = btn(p - 1, "\u2039 Prev", p <= 1) + '<span class="pinfo">Page ' + p + ' of ' + pages + '</span>' + btn(p + 1, "Next \u203a", p >= pages);
      return;
    }
    out.push(btn(p - 1, phoneMQ.matches ? "\u2039" : "\u2039 Prev", p <= 1));
    var set = {};
    var near = phoneMQ.matches ? [1, pages, p - 1, p, p + 1] : [1, 2, pages - 1, pages, p - 2, p - 1, p, p + 1, p + 2];
    near.forEach(function (n) { if (n >= 1 && n <= pages) set[n] = 1; });
    var nums = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    var prev = 0;
    nums.forEach(function (n) {
      if (prev && n - prev > 1) out.push('<span class="gap">\u2026</span>');
      out.push(btn(n, String(n), false, n === p));
      prev = n;
    });
    out.push(btn(p + 1, phoneMQ.matches ? "\u203a" : "Next \u203a", p >= pages));
    pagerEl.innerHTML = out.join("");
  }

  function render(scroll) {
    var res = filtered();
    var pages = Math.max(1, Math.ceil(res.length / PER_PAGE));
    if (state.page > pages) state.page = pages;
    var start = (state.page - 1) * PER_PAGE;
    var slice = res.slice(start, start + PER_PAGE);
    listEl.innerHTML = slice.length ? slice.map(renderCard).join("") : '<div class="empty">No cards match. Try a different search or clear the filters.</div>';
    var label = state.view === "hooks" ? "hook & format cards" : state.view === "guides" ? "guides & explainers" : "cards";
    countEl.textContent = res.length
      ? fmtNum(res.length) + " " + label + " · showing " + fmtNum(start + 1) + "\u2013" + fmtNum(start + slice.length)
      : "0 " + label;
    var active = state.q || state.types.length || state.tags.length || state.view !== "hooks" || state.sort !== "default";
    resetEl.hidden = !active;
    renderPager(res.length, pages);
    updateBadge();
    writeURL();
    if (scroll) {
      var top = document.querySelector(".results-bar").getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    }
  }

  // ---------- clipboard ----------
  var toastTimer;
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1600);
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta); return ok;
  }
  function doCopy(btn) {
    var text = btn.getAttribute("data-copy");
    var done = function () {
      btn.classList.add("done");
      var s = btn.querySelector("span"), old = s.textContent; s.textContent = "Copied";
      setTimeout(function () { btn.classList.remove("done"); s.textContent = old; }, 1400);
      toast("Copied: " + (text.length > 70 ? text.slice(0, 70) + "\u2026" : text));
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text) ? done() : toast("Copy failed. Select the text and copy it manually."); });
    } else {
      fallbackCopy(text) ? done() : toast("Copy failed. Select the text and copy it manually.");
    }
  }


  // ---------- original image lightbox ----------
  var lb = $("lightbox"), lbImg = $("lbImg"), lbLastFocus = null;
  function imgURL(name, size) { return "https://pbs.twimg.com/media/" + name + "?name=" + size; }
  function openLightbox(btn) {
    var name = btn.getAttribute("data-img"), post = btn.getAttribute("data-post");
    lbLastFocus = btn;
    $("lbTitle").textContent = btn.getAttribute("data-title") || "";
    $("lbFull").href = imgURL(name, "orig");
    $("lbPost").href = post; $("lbMsgPost").href = post;
    $("lbMsg").hidden = true; lbImg.hidden = false;
    lbImg.removeAttribute("src");
    lbImg.src = imgURL(name, "large");
    lb.hidden = false;
    document.body.classList.add("lb-open");
    $("lbClose").focus();
  }
  function closeLightbox() {
    if (lb.hidden) return;
    lb.hidden = true;
    lbImg.removeAttribute("src");
    document.body.classList.remove("lb-open");
    if (lbLastFocus && lbLastFocus.focus) lbLastFocus.focus();
  }
  lbImg.addEventListener("error", function () { if (!lbImg.getAttribute("src")) return; lbImg.hidden = true; $("lbMsg").hidden = false; });
  $("lbClose").addEventListener("click", closeLightbox);
  $("lbStage").addEventListener("click", function (e) { if (e.target === $("lbStage") || e.target === lbImg && false) closeLightbox(); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "Tab") { // simple focus trap
      var f = lb.querySelectorAll("a[href], button"); var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // ---------- events ----------
  var qTimer;
  qEl.addEventListener("input", function () {
    clearTimeout(qTimer);
    qTimer = setTimeout(function () { state.q = qEl.value.trim(); state.page = 1; render(false); }, 120);
  });
  sortEl.addEventListener("change", function () { state.sort = sortEl.value; state.page = 1; render(false); });
  $("view").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-view]"); if (!b) return;
    state.view = b.getAttribute("data-view"); state.page = 1; renderChips(); render(false);
  });
  $("types").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-type]"); if (!b) return;
    var v = b.getAttribute("data-type"), i = state.types.indexOf(v);
    if (i >= 0) state.types.splice(i, 1); else state.types.push(v);
    state.page = 1; renderChips(); render(false);
  });
  $("tags").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-tag]"); if (!b) return;
    var v = b.getAttribute("data-tag"), i = state.tags.indexOf(v);
    if (i >= 0) state.tags.splice(i, 1); else state.tags.push(v);
    state.page = 1; renderChips(); render(false);
  });
  pagerEl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-page]"); if (!b || b.disabled) return;
    state.page = parseInt(b.getAttribute("data-page"), 10); render(true);
  });
  listEl.addEventListener("click", function (e) {
    var b = e.target.closest("button.copy"); if (b) doCopy(b);
    var ib = e.target.closest("button.imgbtn"); if (ib) openLightbox(ib);
  });
  resetEl.addEventListener("click", function () {
    state = { q: "", view: "hooks", types: [], tags: [], sort: "default", page: 1 };
    qEl.value = ""; sortEl.value = "default"; renderChips(); render(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && document.activeElement !== qEl && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); qEl.focus(); }
    if (e.key === "Escape" && document.activeElement === qEl && qEl.value) { qEl.value = ""; state.q = ""; state.page = 1; render(false); }
  });
  $("filtersToggle").addEventListener("click", function () {
    var open = $("filterPanel").classList.toggle("open");
    this.setAttribute("aria-expanded", open ? "true" : "false");
  });
  if (phoneMQ.addEventListener) phoneMQ.addEventListener("change", function () { if (DATA.length) render(false); });
  window.addEventListener("popstate", function () { readURL(); syncControls(); renderChips(); render(false); });

  function syncControls() { qEl.value = state.q; sortEl.value = state.sort; }

  function updateBadge() {
    var n = state.types.length + state.tags.length + (state.view !== "hooks" ? 1 : 0);
    var b = $("filterBadge");
    b.textContent = String(n);
    b.hidden = n === 0;
    $("filtersToggle").setAttribute("aria-label", n ? "Filters, " + n + " active" : "Filters");
  }

  // ---------- boot ----------
  readURL(); syncControls();
  fetch("data/hooks.json").then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }).then(function (d) {
    DATA = d; buildIndex(DATA);
    var hooks = DATA.filter(function (o) { return o.h === 1; }).length;
    $("stat-hooks").textContent = fmtNum(hooks);
    $("stat-guides").textContent = fmtNum(DATA.length - hooks);
    renderChips(); render(false);
  }).catch(function (err) {
    countEl.textContent = "Could not load the catalog data (" + err.message + ").";
  });
})();
