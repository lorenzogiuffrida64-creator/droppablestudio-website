/*!
 * Droppable Studio — consent banner + first-party analytics.
 * One file for every page (Next app and the static pre-call page).
 *
 * Consent (GDPR + ePrivacy, Garante 10 June 2021 guidelines):
 *  - nothing is stored on the device until the visitor chooses;
 *  - "Reject all" and "Accept all" are equally easy, closing (×) = reject;
 *  - the choice lasts 6 months, then we ask again; "Cookie settings" anywhere
 *    on the site ([data-ds-consent]) reopens it.
 *
 * Without consent: events are anonymous (no cookie, no id; the server keeps
 * no IP), so traffic and form drop-off still add up.
 * With analytics consent: a first-party visitor id (cookie ds_vid, 13 months)
 * and a per-tab session id let visits, forms and the pre-call page be joined.
 * With recordings consent: PostHog (EU) session replay, inputs masked.
 *
 * API: window.ds.track(name, props) · ds.identify(email, name) ·
 *      ds.vid() · ds.attribution() · ds.consent() · ds.openConsent()
 * Calls made before this file loads queue in window.dsq.
 */
(function () {
  "use strict";
  if (window.ds && window.ds.__v) return;
  if (/^\/(admin|go)(\/|$)/.test(location.pathname)) return; // the dashboard and the setter tool are not tracked

  var POLICY_VERSION = "2026-12-09";
  var CONSENT_COOKIE = "ds_consent";
  var VID_COOKIE = "ds_vid";
  var SIX_MONTHS = 182 * 864e5;
  var THIRTEEN_MONTHS = 395 * 864e5;
  var ENDPOINT = "/api/t";
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

  /* ---------------------------------------------------------------- utils */
  function getCookie(n) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + n + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : null;
  }
  function setCookie(n, v, ms) {
    var secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie =
      n + "=" + encodeURIComponent(v) + "; Max-Age=" + Math.floor(ms / 1000) +
      "; Path=/; SameSite=Lax" + secure;
  }
  function delCookie(n) {
    document.cookie = n + "=; Max-Age=0; Path=/";
    var d = location.hostname.replace(/^www\./, "");
    document.cookie = n + "=; Max-Age=0; Path=/; Domain=." + d;
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
  function now() { return Date.now(); }
  function path() { return location.pathname; }
  function reducedMotion() {
    return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* ---------------------------------------------------------------- consent */
  // cookie value: "<version>|<analytics 0/1>|<replay 0/1>|<epoch ms>"
  function readConsent() {
    var raw = getCookie(CONSENT_COOKIE);
    if (!raw) return null;
    var p = raw.split("|");
    if (p.length !== 4 || p[0] !== POLICY_VERSION) return null;
    if (now() - Number(p[3]) > SIX_MONTHS) return null;
    return { analytics: p[1] === "1", replay: p[2] === "1" };
  }
  var consent = readConsent();

  function analyticsOn() { return !!(consent && consent.analytics); }

  // Pages sent privately to specific people (agency form, mentorship funnel,
  // lesson videos):
  // no banner is shown there. Unless the visitor already chose, nothing is
  // stored on their device; the visit is measured with an in-memory id only
  // (gone when the tab closes), which also links it to the brief they send.
  var QUIET = /^\/(inquiry|brief|mentorship|droppablesecret)(\/|$)/;
  function quietPage() { return QUIET.test(location.pathname); }

  /* ---------------------------------------------------------------- ids */
  var vid = null;
  var sid = null;
  var memSid = uid(); // this tab only, never written to the device
  function ensureIds() {
    if (!analyticsOn()) { vid = null; sid = memSid; return; }
    vid = getCookie(VID_COOKIE);
    if (!vid || !/^[A-Za-z0-9_-]{8,64}$/.test(vid)) vid = uid();
    setCookie(VID_COOKIE, vid, THIRTEEN_MONTHS); // refresh expiry
    try {
      sid = sessionStorage.getItem("ds_sid");
      if (!sid) { sid = uid(); sessionStorage.setItem("ds_sid", sid); }
    } catch (e) { sid = sid || uid(); }
  }
  ensureIds();

  /* ---------------------------------------------------------------- lead link */
  // A setter's short link (/m/<code>) lands on /mentorship?l=<code>. The code
  // is kept in memory and in the URL of every funnel page (so a refresh or a
  // full page load keeps it); nothing is written to the lead's device.
  var LEAD_RE = /^[a-hjkmnp-z2-9]{7}$/;
  var FUNNEL = /^\/mentorship(\/|$)/;
  var lead = (function () {
    var c = (new URLSearchParams(location.search).get("l") || "").toLowerCase();
    return LEAD_RE.test(c) ? c : null;
  })();
  // The visit's UTMs (ads) ride along the same way, so an application sent
  // after a refresh or from a new tab still knows which ad it came from.
  var origReplace = history.replaceState;
  function keepLeadInUrl() {
    if (!FUNNEL.test(location.pathname)) return;
    var u = new URL(location.href);
    var changed = false;
    if (lead && u.searchParams.get("l") !== lead) { u.searchParams.set("l", lead); changed = true; }
    UTM_KEYS.forEach(function (k) {
      var v = attribution && attribution[k];
      if (v && !u.searchParams.get(k)) { u.searchParams.set(k, v); changed = true; }
    });
    if (!changed) return;
    try { origReplace.call(history, history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
  }

  /* ---------------------------------------------------------------- team devices */
  // ?internal=1 marks this browser as a team device (cookie, the team's own
  // choice), ?internal=0 unmarks it. Signing in to /admin or /go marks it too.
  // Team events are still sent but flagged, and left out of every number.
  (function () {
    var f = new URLSearchParams(location.search).get("internal");
    if (f === "1") setCookie("ds_internal", "1", THIRTEEN_MONTHS);
    else if (f === "0") delCookie("ds_internal");
  })();
  function internal() { return getCookie("ds_internal") === "1"; }

  /* the visitor's time zone, so "time of day" is their local time */
  var TZ = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } })();

  /* ---------------------------------------------------------------- attribution */
  // first touch of this visit: kept in memory (survives client-side
  // navigation); with consent also in sessionStorage across full reloads
  var attribution = (function () {
    var stored = null;
    if (analyticsOn()) {
      try { stored = JSON.parse(sessionStorage.getItem("ds_attr") || "null"); } catch (e) {}
    }
    if (stored) return stored;
    var q = new URLSearchParams(location.search);
    var a = { landing: path() };
    UTM_KEYS.forEach(function (k) { var v = q.get(k); if (v) a[k] = v.slice(0, 100); });
    if (!a.utm_source && q.get("ref")) a.utm_source = q.get("ref").slice(0, 100);
    if (!a.utm_source && q.get("fbclid")) a.utm_source = "facebook_ads";
    if (!a.utm_source && q.get("gclid")) a.utm_source = "google_ads";
    try {
      if (document.referrer) {
        var r = new URL(document.referrer);
        if (r.hostname !== location.hostname) a.ref = r.hostname.replace(/^www\./, "");
      }
    } catch (e) {}
    return a;
  })();
  function persistAttribution() {
    if (!analyticsOn()) return;
    try { sessionStorage.setItem("ds_attr", JSON.stringify(attribution)); } catch (e) {}
  }
  persistAttribution();

  /* ---------------------------------------------------------------- transport */
  var queue = [];
  var timer = null;
  var leaving = false;

  function payload(events) {
    return JSON.stringify({
      v: 1,
      vid: vid,
      sid: sid,
      consented: analyticsOn(),
      lead: lead || undefined,
      internal: internal() || undefined,
      tz: TZ || undefined,
      attr: attribution,
      lang: (navigator.language || "").slice(0, 12),
      sw: screen && screen.width,
      events: events
    });
  }
  function flush() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!queue.length) return;
    var batch = queue.splice(0, 50);
    var body = payload(batch);
    var sent = false;
    if (navigator.sendBeacon) {
      try { sent = navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" })); } catch (e) {}
    }
    if (!sent) {
      try {
        fetch(ENDPOINT, { method: "POST", body: body, keepalive: true,
          headers: { "Content-Type": "application/json" } }).catch(function () {});
      } catch (e) {}
    }
    if (queue.length) flush();
  }
  function schedule() {
    if (leaving || queue.length >= 10) return flush();
    if (!timer) timer = setTimeout(flush, 1500);
  }

  function track(name, props) {
    if (typeof name !== "string" || !name) return;
    var clean = {};
    if (props && typeof props === "object") {
      for (var k in props) {
        var v = props[k];
        if (v === undefined || v === null) continue;
        if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") clean[k] = v;
      }
    }
    var t = now();
    queue.push({ n: name.slice(0, 40), t: t, h: new Date(t).getHours(), path: path(), p: clean });
    // a link click usually means the page is about to go away: send now
    // rather than trust the unload beacon (unreliable on iOS Safari)
    if (name === "click" && clean.kind && clean.kind !== "button") return flush();
    schedule();
  }

  /* ---------------------------------------------------------------- identify */
  var pendingIdentity = null;
  function identify(email, name, source) {
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email))) return;
    pendingIdentity = { email: String(email).trim().slice(0, 200), name: name ? String(name).slice(0, 120) : undefined, source: source };
    sendIdentity();
  }
  function sendIdentity() {
    // linking behaviour to a named person is profiling → only with consent
    if (!pendingIdentity || !analyticsOn() || !vid) return;
    var body = JSON.stringify({ v: 1, vid: vid, identify: pendingIdentity });
    try {
      fetch(ENDPOINT, { method: "POST", body: body, keepalive: true,
        headers: { "Content-Type": "application/json" } }).catch(function () {});
    } catch (e) {}
    if (window.posthog && consent && consent.replay) {
      try { window.posthog.identify(vid, { email: pendingIdentity.email, name: pendingIdentity.name }); } catch (e) {}
    }
    pendingIdentity = null;
  }

  /* ---------------------------------------------------------------- page lifecycle */
  var page = null; // { path, start, active, visibleSince, maxScroll, marks }
  function startPage() {
    page = {
      path: path(),
      active: 0,
      visibleSince: document.visibilityState === "visible" ? now() : null,
      maxScroll: 0,
      marks: {}
    };
    track("page_view", {
      title: (document.title || "").slice(0, 120),
      vw: window.innerWidth, vh: window.innerHeight,
      lang: (navigator.language || "").slice(0, 12)
    });
    onScroll();
    setTimeout(scanSections, 600);
  }
  function endPage() {
    if (!page) return;
    if (page.visibleSince) { page.active += now() - page.visibleSince; page.visibleSince = null; }
    flushVideoSummaries();
    queue.push({ n: "page_leave", t: now(), h: new Date().getHours(), path: page.path,
      p: { active_ms: Math.min(page.active, 36e5), max_scroll: page.maxScroll,
           last_section: page.lastSection || undefined, last_section_idx: page.lastIdx,
           sections_seen: page.seenCount || 0, last_field: page.lastField || undefined } });
    if (sectionObs) sectionObs.disconnect();
    page = null;
  }
  function onScroll() {
    if (!page) return;
    var h = document.documentElement;
    var scrollable = h.scrollHeight - h.clientHeight;
    var pct = scrollable <= 0 ? 100 : Math.round(((window.scrollY || h.scrollTop) / scrollable) * 100);
    if (pct > page.maxScroll) page.maxScroll = Math.min(100, pct);
    [25, 50, 75, 100].forEach(function (m) {
      if (page.maxScroll >= m && !page.marks[m]) { page.marks[m] = 1; track("scroll_depth", { pct: m }); }
    });
  }
  var scrollRaf = 0;
  window.addEventListener("scroll", function () {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(function () { scrollRaf = 0; onScroll(); });
  }, { passive: true });

  document.addEventListener("visibilitychange", function () {
    if (!page) return;
    if (document.visibilityState === "hidden") {
      if (page.visibleSince) { page.active += now() - page.visibleSince; page.visibleSince = null; }
      leaving = true; flush(); leaving = false;
    } else {
      page.visibleSince = now();
    }
  });
  window.addEventListener("pagehide", function () { leaving = true; endPage(); flush(); });

  // client-side navigation (Next.js router)
  function onRoute() {
    keepLeadInUrl();
    if (page && page.path === path()) return;
    if (!consent && !quietPage() && !document.getElementById("ds-cc")) setTimeout(function () { openBanner(false); }, 0);
    endPage();
    startPage();
  }
  ["pushState", "replaceState"].forEach(function (m) {
    var orig = history[m];
    history[m] = function () {
      var r = orig.apply(this, arguments);
      setTimeout(onRoute, 0);
      return r;
    };
  });
  window.addEventListener("popstate", function () { setTimeout(onRoute, 0); });

  /* ---------------------------------------------------------------- sections */
  // Which blocks of a page people actually reach (>= 40% on screen), so the
  // audit shows where they stop scrolling. Label: data-track-section,
  // aria-label, id, or the section's first heading.
  var sectionObs = null;
  function sectionLabel(el, i) {
    var t = el.getAttribute("data-track-section") || el.getAttribute("aria-label");
    if (!t) { var h = el.querySelector("h1, h2, h3"); t = h && h.textContent; }
    if (!t) t = el.id || (el.tagName === "FOOTER" ? "Footer" : "");
    t = (t || "").replace(/\s+/g, " ").trim().slice(0, 60);
    return t || "Section " + (i + 1);
  }
  function scanSections() {
    if (!page || !("IntersectionObserver" in window)) return;
    var p = page;
    var els = Array.prototype.filter.call(
      document.querySelectorAll("main section, body > section, [data-track-section], footer"),
      function (el) { return !el.closest("#ds-cc") && el.offsetHeight > 80 && !(el.parentElement && el.parentElement.closest("main section")); });
    if (!els.length) return;
    p.seen = {}; p.seenCount = 0;
    if (sectionObs) sectionObs.disconnect();
    sectionObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || page !== p) return;
        var i = els.indexOf(en.target);
        if (i < 0 || p.seen[i]) return;
        p.seen[i] = 1; p.seenCount++;
        var name = sectionLabel(en.target, i);
        if (p.lastIdx === undefined || i > p.lastIdx) { p.lastIdx = i; p.lastSection = name; }
        track("section_view", { section: name, idx: i, of: els.length });
      });
    }, { threshold: [0.4] });
    els.forEach(function (el) { sectionObs.observe(el); });
  }

  /* ---------------------------------------------------------------- form fields */
  // Time spent in each field, how often it was changed, whether it ended up
  // filled — never what was typed. Works for any form on the site.
  var fieldState = {};
  function fieldKey(el) {
    var host = el.closest("[data-field]");
    var k = (host && host.getAttribute("data-field")) || el.getAttribute("name") || el.id;
    if (!k) { var l = el.id && document.querySelector('label[for="' + el.id + '"]'); k = l && l.textContent; }
    return (k || "field").replace(/\s+/g, " ").trim().slice(0, 60);
  }
  function formKey(el) {
    var f = el.closest("[data-track-form], form");
    return (f && f.getAttribute("data-track-form")) || path();
  }
  function trackable(el) {
    if (!el || !el.matches || !el.matches("input, select, textarea")) return false;
    if (el.type === "hidden" || el.tabIndex === -1 || el.closest("#ds-cc")) return false;
    return !/password/i.test(el.type || "");
  }
  function filled(el) {
    if (el.type === "radio" || el.type === "checkbox") {
      var host = el.closest("[data-field], fieldset, form");
      return !!(host && host.querySelector("input:checked"));
    }
    return !!String(el.value || "").trim();
  }
  document.addEventListener("focusin", function (e) {
    var el = e.target; if (!trackable(el)) return;
    var k = formKey(el) + "|" + fieldKey(el);
    var st = fieldState[k] || (fieldState[k] = { ms: 0, changes: 0, focus: null, visits: 0 });
    st.focus = now(); st.visits++;
    if (page) page.lastField = fieldKey(el);
  }, true);
  document.addEventListener("change", function (e) {
    var el = e.target; if (!trackable(el)) return;
    var k = formKey(el) + "|" + fieldKey(el);
    var st = fieldState[k] || (fieldState[k] = { ms: 0, changes: 0, focus: null, visits: 0 });
    st.changes++;
    if (page) page.lastField = fieldKey(el);
    if (el.type === "radio" || el.type === "checkbox") reportField(el, st);
  }, true);
  document.addEventListener("focusout", function (e) {
    var el = e.target; if (!trackable(el)) return;
    var st = fieldState[formKey(el) + "|" + fieldKey(el)];
    if (st) reportField(el, st);
  }, true);
  function reportField(el, st) {
    if (st.focus) { st.ms += now() - st.focus; st.focus = null; }
    track("field_time", { form: formKey(el), field: fieldKey(el), ms: Math.min(st.ms, 36e5),
      changes: st.changes, visits: st.visits, filled: filled(el) });
  }

  /* rage clicks: 3+ clicks on the same spot within a second = frustration */
  var rage = { el: null, n: 0, t: 0 };
  document.addEventListener("click", function (e) {
    var el = e.target; var t = now();
    if (el === rage.el && t - rage.t < 1000) rage.n++; else { rage.el = el; rage.n = 1; }
    rage.t = t;
    if (rage.n === 3) {
      var host = el.closest && el.closest("a, button, [data-track], section, [data-field]");
      track("rage_click", { label: host ? labelOf(host) || host.tagName.toLowerCase() : String(el.tagName || "").toLowerCase() });
    }
  }, true);

  /* ---------------------------------------------------------------- clicks */
  function labelOf(el) {
    var t = el.getAttribute("data-track") || el.getAttribute("aria-label") || el.textContent || "";
    return t.replace(/\s+/g, " ").trim().slice(0, 60);
  }
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest && e.target.closest("a, button, [data-track]");
    if (!el || el.closest("[data-track-ignore]")) return;
    if (el.closest("#ds-cc")) return;
    var props = { label: labelOf(el) };
    if (el.tagName === "A" && el.href) {
      try {
        var u = new URL(el.href, location.href);
        if (u.protocol === "mailto:" || u.protocol === "tel:") { props.kind = u.protocol.slice(0, -1); }
        else if (u.hostname !== location.hostname) { props.kind = "outbound"; props.host = u.hostname.replace(/^www\./, ""); }
        else { props.kind = "internal"; props.href = u.pathname; }
      } catch (err) {}
    } else {
      // form controls inside the inquiry form are tracked by the form itself
      if (!el.hasAttribute("data-track") && el.closest("form")) return;
      props.kind = "button";
    }
    track("click", props);
  }, true);

  /* ---------------------------------------------------------------- video */
  // Works for <video> with controls / data-track-video, and Wistia
  // <wistia-player>. Counts seconds actually watched (not just seeking).
  var videos = [];
  function videoName(el) {
    var n = el.getAttribute("data-track-video");
    if (n) return n;
    var host = el.closest("[aria-label]");
    var l = (host && host.getAttribute("aria-label")) || el.getAttribute("aria-label");
    if (l) return l.replace(/^Play:\s*/i, "").slice(0, 80);
    var src = el.getAttribute("media-id") || el.currentSrc || el.getAttribute("src") || "video";
    return String(src).split("/").pop().slice(0, 80);
  }
  function watchVideo(el) {
    if (el.__dsWatched) return;
    if (el.tagName === "VIDEO" && !el.controls && !el.hasAttribute("data-track-video")) return;
    el.__dsWatched = true;
    var v = { el: el, name: videoName(el), watched: 0, last: null, played: false, marks: {}, duration: 0,
              pauses: 0, wasPlaying: false, pos: 0, maxPos: 0, plays: 0 };
    videos.push(v);
    el.addEventListener("play", function () {
      if (!v.played) { v.played = true; track("video_play", { video: v.name }); }
    });
  }
  function tickVideos() {
    for (var i = 0; i < videos.length; i++) {
      var v = videos[i];
      var el = v.el;
      var t = Number(el.currentTime) || 0;
      var d = Number(el.duration) || 0;
      if (d && isFinite(d)) v.duration = d;
      var paused = el.paused === true || el.state === "paused" || el.state === "ended";
      if (!paused && !v.wasPlaying) v.plays++;
      if (paused && v.wasPlaying && !(v.duration && t >= v.duration - 1)) v.pauses++;
      v.wasPlaying = !paused;
      if (v.played) { v.pos = t; if (t > v.maxPos) v.maxPos = t; }
      if (v.last !== null && t > v.last && t - v.last <= 2.5 && !paused) {
        v.watched += t - v.last;
        if (!v.played) { v.played = true; track("video_play", { video: v.name }); }
      }
      v.last = t;
      if (v.duration) {
        var pct = Math.min(100, Math.round((v.watched / v.duration) * 100));
        [25, 50, 75, 90, 100].forEach(function (m) {
          var reached = m === 100 ? pct >= 97 : pct >= m;
          if (reached && !v.marks[m]) { v.marks[m] = 1; track("video_progress", { video: v.name, pct: m }); }
        });
      }
    }
  }
  function flushVideoSummaries() {
    videos.forEach(function (v) {
      if (!v.played || v.reported === Math.round(v.watched)) return;
      v.reported = Math.round(v.watched);
      queue.push({ n: "video_summary", t: now(), h: new Date().getHours(), path: path(),
        p: { video: v.name, watched_s: Math.round(v.watched), duration_s: Math.round(v.duration),
             pct: v.duration ? Math.min(100, Math.round((v.watched / v.duration) * 100)) : 0,
             // where the viewer was when they left / stopped, and the furthest point reached
             stop_s: Math.round(v.pos), stop_pct: v.duration ? Math.min(100, Math.round((v.pos / v.duration) * 100)) : 0,
             furthest_pct: v.duration ? Math.min(100, Math.round((v.maxPos / v.duration) * 100)) : 0,
             pauses: v.pauses, plays: Math.max(1, v.plays) } });
    });
  }
  function scanVideos(root) {
    if (!root.querySelectorAll) return;
    if (root.matches && root.matches("video, wistia-player")) watchVideo(root);
    root.querySelectorAll("video, wistia-player").forEach(watchVideo);
    if (root.matches && root.matches(WISTIA_IFRAME)) wistiaIframe(root);
    root.querySelectorAll(WISTIA_IFRAME).forEach(wistiaIframe);
  }

  // Wistia iframe embeds (fast.wistia.net/embed/iframe/<id>): their player
  // lives on Wistia's domain, so it is reached through Wistia's own player
  // API (E-v1.js binds to iframes with the "wistia_embed" class).
  var WISTIA_IFRAME = 'iframe[src*="fast.wistia.net/embed/iframe/"]';
  var wistiaLoaded = false;
  function wistiaIframe(fr) {
    if (fr.__dsWatched) return;
    var m = /embed\/iframe\/([A-Za-z0-9]+)/.exec(fr.getAttribute("src") || "");
    if (!m) return;
    fr.__dsWatched = true;
    if (!/\bwistia_embed\b/.test(fr.className)) fr.className += " wistia_embed";
    if (!fr.getAttribute("name")) fr.setAttribute("name", "wistia_embed");
    var id = m[1];
    var name = (fr.getAttribute("data-track-video") || fr.getAttribute("title") || id).slice(0, 80);
    window._wq = window._wq || [];
    window._wq.push({ id: id, onReady: function (w) {
      // a stand-in with the same shape as a <video> for the shared ticker
      var facade = {
        tagName: "WISTIA-IFRAME",
        get isConnected() { return fr.isConnected; },
        get currentTime() { try { return w.time(); } catch (e) { return 0; } },
        get duration() { try { return w.duration(); } catch (e) { return 0; } },
        get state() { try { return w.state(); } catch (e) { return "paused"; } },
        getAttribute: function (a) { return a === "data-track-video" ? name : fr.getAttribute(a); },
        closest: function () { return null; },
        addEventListener: function () {}
      };
      facade.__dsName = name;
      watchVideo(facade);
      try { w.bind("play", function () {
        var v = videos.filter(function (x) { return x.el === facade; })[0];
        if (v && !v.played) { v.played = true; track("video_play", { video: v.name }); }
      }); } catch (e) {}
    } });
    if (!wistiaLoaded) {
      wistiaLoaded = true;
      var s = document.createElement("script");
      s.src = "https://fast.wistia.net/assets/external/E-v1.js"; s.async = true;
      document.head.appendChild(s);
    }
  }
  setInterval(function () {
    // drop players removed from the DOM (client-side navigation)
    videos = videos.filter(function (v) { return v.el.isConnected || (flushVideoSummaries(), false); });
    if (videos.length) tickVideos();
  }, 1000);
  if ("MutationObserver" in window) {
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) scanVideos(n); }); });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  /* ---------------------------------------------------------------- booking */
  // Calendly embeds report their steps by postMessage: calendar shown,
  // time picked, call booked. Tracked on every page that embeds one.
  var CAL = { "calendly.event_type_viewed": "calendar_view",
              "calendly.date_and_time_selected": "calendar_time_picked",
              "calendly.event_scheduled": "calendar_booked" };
  var calSeen = {};
  window.addEventListener("message", function (e) {
    if (e.origin !== "https://calendly.com" || !e.data || !CAL[e.data.event]) return;
    var n = CAL[e.data.event];
    if (n === "calendar_view" && calSeen[path()]) return; // re-renders repeat it
    calSeen[path()] = 1;
    var p = {};
    if (window.__dsMtFs && /^\/mentorship/.test(path())) p.fs = window.__dsMtFs;
    track(n, p);
    if (n === "calendar_booked") flush();
  });

  /* ---------------------------------------------------------------- errors */
  var errCount = 0;
  window.addEventListener("error", function (e) {
    if (errCount++ > 5 || !e.message) return;
    track("js_error", { msg: String(e.message).slice(0, 200), src: String(e.filename || "").split("/").pop().slice(0, 80) });
  });

  /* ---------------------------------------------------------------- recordings (PostHog EU) */
  var phLoaded = false;
  function loadReplay() {
    if (phLoaded || !consent || !consent.replay) return;
    phLoaded = true;
    fetch("/api/t/config").then(function (r) { return r.json(); }).then(function (cfg) {
      if (!cfg || !cfg.posthogKey) return;
      // official stub (trimmed to the methods we call), then array.js replays the queue
      (function (t, e) {
        var o, n, p, r;
        if (e.__SV) return;
        window.posthog = e; e._i = [];
        e.init = function (i, s, a) {
          function g(t, e) { var o = e.split("."); 2 == o.length && (t = t[o[0]], e = o[1]); t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; }
          (p = t.createElement("script")).type = "text/javascript"; p.crossOrigin = "anonymous"; p.async = !0;
          p.src = s.api_host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js";
          (r = t.getElementsByTagName("script")[0]).parentNode.insertBefore(p, r);
          var u = e; void 0 !== a ? (u = e[a] = []) : (a = "posthog");
          u.people = u.people || [];
          o = "init capture identify reset opt_in_capturing opt_out_capturing startSessionRecording stopSessionRecording register set_config".split(" ");
          for (n = 0; n < o.length; n++) g(u, o[n]);
          e._i.push([i, s, a]);
        };
        e.__SV = 1;
      })(document, window.posthog || []);
      window.posthog.init(cfg.posthogKey, {
        api_host: cfg.posthogHost || "https://eu.i.posthog.com",
        person_profiles: "identified_only",
        autocapture: false,          // our own tracker covers events
        capture_pageview: false,
        capture_pageleave: false,
        disable_surveys: true,
        session_recording: {
          maskAllInputs: true,       // never record what people type
          maskTextSelector: "[data-ph-mask]"
        },
        loaded: function (ph) { if (vid) ph.identify(vid); }
      });
    }).catch(function () { phLoaded = false; });
  }
  function stopReplay() {
    if (window.posthog) {
      try { window.posthog.stopSessionRecording(); window.posthog.opt_out_capturing(); window.posthog.reset(); } catch (e) {}
    }
    document.cookie.split("; ").forEach(function (c) { var n = c.split("=")[0]; if (/^ph_/.test(n)) delCookie(n); });
    try { Object.keys(localStorage).forEach(function (k) { if (/^ph_|^__ph/.test(k)) localStorage.removeItem(k); }); } catch (e) {}
  }

  /* ---------------------------------------------------------------- apply a choice */
  function setConsent(analytics, replay) {
    replay = !!(replay && analytics); // recordings need analytics
    var hadReplay = consent && consent.replay;
    consent = { analytics: !!analytics, replay: replay };
    setCookie(CONSENT_COOKIE, [POLICY_VERSION, analytics ? 1 : 0, replay ? 1 : 0, now()].join("|"), SIX_MONTHS);
    if (analyticsOn()) { ensureIds(); persistAttribution(); }
    else {
      vid = sid = null;
      delCookie(VID_COOKIE);
      try { sessionStorage.removeItem("ds_sid"); sessionStorage.removeItem("ds_attr"); } catch (e) {}
    }
    if (replay) loadReplay(); else if (hadReplay || window.posthog) stopReplay();
    // proof of consent (art. 7(1) GDPR) — no IP stored server-side
    var body = JSON.stringify({ v: 1, vid: vid, consent: {
      analytics: !!analytics, replay: replay, version: POLICY_VERSION, path: path() } });
    try { fetch(ENDPOINT, { method: "POST", body: body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(function () {}); } catch (e) {}
    sendIdentity();
    document.dispatchEvent(new CustomEvent("ds:consent", { detail: consent }));
  }

  /* ---------------------------------------------------------------- banner UI */
  var CSS =
    "#ds-cc{position:fixed;z-index:2147483000;left:20px;bottom:20px;max-width:430px;width:calc(100% - 40px);" +
    "background:#243A52;color:#CFD7C7;border-radius:20px;padding:22px 22px 18px;box-shadow:0 24px 60px -18px rgba(27,44,64,.65);" +
    "--ds-font:-apple-system,BlinkMacSystemFont,'SF Pro Text',var(--font-sf-pro,Inter),Inter,system-ui,sans-serif;font:500 14px/1.5 var(--ds-font);letter-spacing:-.01em}" +
    "#ds-cc.ds-in{animation:dsIn .45s cubic-bezier(.2,.8,.2,1) both}" +
    "@keyframes dsIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}" +
    "#ds-cc *{box-sizing:border-box}" +
    "#ds-cc .ds-t{margin:0 34px 8px 0;font:700 19px/1.2 var(--ds-font);letter-spacing:-.04em;color:#EAF0E3}" +
    "#ds-cc .ds-t em{font-family:var(--font-garamond,'Apple Garamond','EB Garamond','Instrument Serif',Georgia,serif);font-style:italic;font-weight:400;letter-spacing:0;font-size:1.12em}" +
    "#ds-cc p{margin:0 0 14px;color:#CFD7C7}" +
    "#ds-cc a{color:#EAF0E3;text-decoration:underline;text-underline-offset:2px}" +
    "#ds-cc .ds-x{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;border:0;background:transparent;color:#9FB0A6;font-size:22px;line-height:1;cursor:pointer}" +
    "#ds-cc .ds-x:hover{color:#EAF0E3;background:rgba(207,215,199,.1)}" +
    "#ds-cc .ds-row{display:flex;gap:8px;flex-wrap:wrap}" +
    "#ds-cc .ds-b{flex:1 1 0;min-width:110px;padding:11px 14px;border-radius:999px;border:1.5px solid #CFD7C7;background:#CFD7C7;color:#1B2C40;font:700 13px/1 var(--ds-font);letter-spacing:-.02em;cursor:pointer;transition:background .2s,color .2s}" +
    "#ds-cc .ds-b:hover{background:#EAF0E3;border-color:#EAF0E3}" +
    "#ds-cc .ds-link{flex-basis:100%;background:none;border:0;color:#9FB0A6;font:500 13px/1 var(--ds-font);padding:10px 0 0;cursor:pointer;text-decoration:underline;text-underline-offset:2px}" +
    "#ds-cc .ds-link:hover{color:#EAF0E3}" +
    "#ds-cc :focus-visible{outline:2px solid #EAF0E3;outline-offset:3px}" +
    "#ds-cc .ds-opts{margin:4px 0 14px;border-top:1px solid rgba(207,215,199,.18)}" +
    "#ds-cc .ds-opt{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid rgba(207,215,199,.18)}" +
    "#ds-cc .ds-opt div{flex:1}" +
    "#ds-cc .ds-opt b{display:block;color:#EAF0E3;font-weight:700}" +
    "#ds-cc .ds-opt span{display:block;color:#9FB0A6;font-size:12.5px;margin-top:2px}" +
    "#ds-cc .ds-sw{appearance:none;-webkit-appearance:none;flex:none;width:42px;height:24px;border-radius:999px;background:rgba(207,215,199,.25);position:relative;cursor:pointer;margin-top:2px;transition:background .2s}" +
    "#ds-cc .ds-sw::after{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#CFD7C7;transition:transform .2s}" +
    "#ds-cc .ds-sw:checked{background:#CFD7C7}#ds-cc .ds-sw:checked::after{background:#243A52;transform:translateX(18px)}" +
    "#ds-cc .ds-sw:disabled{opacity:.55;cursor:default}" +
    "@media (max-width:560px){#ds-cc{left:10px;bottom:10px;width:calc(100% - 20px);padding:18px 16px 14px}}" +
    "@media (prefers-reduced-motion:reduce){#ds-cc.ds-in{animation:none}#ds-cc .ds-sw,#ds-cc .ds-sw::after,#ds-cc .ds-b{transition:none}}";

  var box = null;
  function openBanner(showOptions) {
    if (box) box.remove();
    if (!document.getElementById("ds-cc-css")) {
      var st = document.createElement("style");
      st.id = "ds-cc-css"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    var c = consent || { analytics: false, replay: false };
    box = document.createElement("section");
    box.id = "ds-cc";
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "Cookie choices");
    if (!reducedMotion()) box.className = "ds-in";
    box.innerHTML =
      '<button type="button" class="ds-x" data-a="reject" aria-label="Close and reject optional cookies">&times;</button>' +
      '<p class="ds-t">Cookies, <em>briefly.</em></p>' +
      "<p>Essential cookies keep the site working. With your OK we also measure visits and, separately, record anonymised sessions so we can make the site better. Nothing is sold, nothing is used for ads. " +
      '<a href="/cookie-policy">Cookie policy</a> · <a href="/privacy-policy">Privacy</a></p>' +
      '<div class="ds-opts"' + (showOptions ? "" : " hidden") + ">" +
        '<label class="ds-opt"><div><b>Essential</b><span>Remembers this choice and keeps forms and bookings working. Always on.</span></div>' +
          '<input class="ds-sw" type="checkbox" checked disabled aria-label="Essential cookies, always on"></label>' +
        '<label class="ds-opt"><div><b>Analytics</b><span>First-party visit statistics (pages, sources, form steps, video views), so we know what works.</span></div>' +
          '<input class="ds-sw" type="checkbox" id="ds-a"' + (c.analytics ? " checked" : "") + "></label>" +
        '<label class="ds-opt"><div><b>Session recordings</b><span>Anonymised replays of how the page is used, via PostHog (EU). What you type is never recorded.</span></div>' +
          '<input class="ds-sw" type="checkbox" id="ds-r"' + (c.replay ? " checked" : "") + "></label>" +
      "</div>" +
      '<div class="ds-row">' +
        '<button type="button" class="ds-b" data-a="reject">Reject all</button>' +
        (showOptions
          ? '<button type="button" class="ds-b" data-a="save">Save choices</button>'
          : '<button type="button" class="ds-b" data-a="accept">Accept all</button>') +
        (showOptions ? '<button type="button" class="ds-b" data-a="accept">Accept all</button>' : "") +
        (showOptions ? "" : '<button type="button" class="ds-link" data-a="choose">Choose what to allow</button>') +
      "</div>";
    document.body.appendChild(box);

    var a = box.querySelector("#ds-a"), r = box.querySelector("#ds-r");
    if (r) r.addEventListener("change", function () { if (r.checked && a) a.checked = true; });
    if (a) a.addEventListener("change", function () { if (!a.checked && r) r.checked = false; });

    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-a]");
      if (!b) return;
      var act = b.getAttribute("data-a");
      if (act === "choose") { openBanner(true); var f = document.querySelector("#ds-a"); if (f) f.focus(); return; }
      if (act === "accept") setConsent(true, true);
      else if (act === "reject") setConsent(false, false);
      else if (act === "save") setConsent(a && a.checked, r && r.checked);
      closeBanner();
    });
    box.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { setConsent(false, false); closeBanner(); }
    });
  }
  function closeBanner() {
    if (!box) return;
    var had = box.contains(document.activeElement);
    box.remove(); box = null;
    if (had && document.body) document.body.focus && document.body.focus();
  }

  // "Cookie settings" links/buttons anywhere
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest("[data-ds-consent]");
    if (!t) return;
    e.preventDefault();
    openBanner(true);
  });

  /* ---------------------------------------------------------------- public API */
  var api = {
    __v: 1,
    track: track,
    identify: identify,
    vid: function () { return vid || undefined; },
    sid: function () { return sid || undefined; },
    lead: function () { return lead || undefined; },
    attribution: function () { return attribution; },
    consent: function () { return consent ? { analytics: consent.analytics, replay: consent.replay } : null; },
    openConsent: function () { openBanner(true); }
  };
  var pre = window.dsq || [];
  window.ds = api;
  window.dsq = { push: function (c) { run(c); } };
  function run(c) {
    if (!c || !c.length) return;
    var fn = api[c[0]];
    if (typeof fn === "function") fn.apply(api, c.slice(1));
  }

  function boot() {
    keepLeadInUrl();
    startPage();
    scanVideos(document);
    pre.forEach(run);
    if (!consent && !quietPage()) openBanner(false);
    else if (consent && consent.replay) loadReplay();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
