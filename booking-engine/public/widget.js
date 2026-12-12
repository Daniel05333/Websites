/*!
 * Booking widget loader. Embeds the booking flow of one business on any website.
 * Only the public business slug is used here; no credentials ever reach the page.
 *
 * Inline:   <script src="https://YOUR-APP/widget.js" data-business-id="your-slug" async></script>
 *           or <div data-booking-widget="your-slug"></div> + the script tag anywhere.
 * Button:   <script src="https://YOUR-APP/widget.js" data-business-id="your-slug" data-mode="button" data-label="Book now" async></script>
 * Any element: <a href="#" data-booking-open="your-slug">Book</a>
 * API:      BookingEngine.open({ business: "your-slug", service: "<service id>" }); BookingEngine.close();
 *
 * Options (data-* on the script or container): primary, secondary (hex), radius (px), font,
 * service (service id), layout ("compact" | "full"), label, position ("right" | "left").
 */
(function () {
  "use strict";
  var script = document.currentScript;
  if (!script || !script.src) {
    var all = document.querySelectorAll('script[src*="widget.js"]');
    script = all[all.length - 1];
  }
  if (!script) return;
  var base = new URL(script.src, location.href).origin;
  var SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/i;
  var counter = 0;
  var frames = {};

  function opts(el, extra) {
    var d = (el && el.dataset) || {};
    var o = {
      business: d.businessId || d.business || d.bookingWidget || d.bookingOpen || (script.dataset && script.dataset.businessId),
      primary: d.primary, secondary: d.secondary, radius: d.radius, font: d.font, service: d.service, layout: d.layout,
    };
    for (var k in extra || {}) if (extra[k] != null) o[k] = extra[k];
    // fall back to the options given on the script tag
    var sd = script.dataset || {};
    ["primary", "secondary", "radius", "font", "service", "layout"].forEach(function (k) { if (o[k] == null && sd[k] != null) o[k] = sd[k]; });
    return o;
  }

  function src(o, frameId, layout) {
    if (!o.business || !SLUG.test(o.business)) throw new Error("[booking widget] missing or invalid data-business-id");
    var p = new URLSearchParams({ frame: frameId, layout: o.layout || layout });
    if (o.primary) p.set("primary", String(o.primary).replace("#", ""));
    if (o.secondary) p.set("secondary", String(o.secondary).replace("#", ""));
    if (o.radius) p.set("radius", String(o.radius));
    if (o.font) p.set("font", String(o.font));
    if (o.service) p.set("service", String(o.service));
    return base + "/embed/" + encodeURIComponent(o.business) + "?" + p.toString();
  }

  function iframe(o, layout) {
    var id = "bk-" + ++counter;
    var f = document.createElement("iframe");
    f.src = src(o, id, layout);
    f.title = "Online booking";
    f.loading = "lazy";
    f.setAttribute("allow", "payment");
    f.style.cssText = "display:block;width:100%;border:0;min-height:420px;background:transparent;color-scheme:normal";
    frames[id] = f;
    return f;
  }

  window.addEventListener("message", function (e) {
    if (e.origin !== base || !e.data || typeof e.data !== "object") return;
    var f = frames[e.data.frame];
    if (!f) return;
    if (e.data.type === "bk:height" && typeof e.data.height === "number" && !f.__modal) {
      f.style.height = Math.max(300, Math.min(e.data.height + 4, 6000)) + "px";
    }
    if (e.data.type === "bk:close" && f.__modal) close();
  });

  function mount(el, extra) {
    if (!el || el.__bkMounted) return;
    el.__bkMounted = true;
    el.appendChild(iframe(opts(el, extra), "compact"));
  }

  // ── modal ──
  var modal = null, lastFocus = null, prevOverflow = "";
  function close() {
    if (!modal) return;
    for (var id in frames) if (frames[id].__modal) delete frames[id];
    modal.remove();
    modal = null;
    document.documentElement.style.overflow = prevOverflow;
    document.removeEventListener("keydown", onKey);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e) { if (e.key === "Escape") close(); }
  function open(extra, trigger) {
    close();
    var o = opts(trigger, extra || {});
    lastFocus = document.activeElement;
    modal = document.createElement("div");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Online booking");
    modal.style.cssText = "position:fixed;inset:0;z-index:2147483646;display:flex;align-items:flex-end;justify-content:center;background:rgba(9,9,11,.55);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px)";
    var panel = document.createElement("div");
    var wide = window.matchMedia("(min-width: 640px)").matches;
    panel.style.cssText = "position:relative;width:100%;max-width:" + (o.layout === "full" ? "960px" : "560px") + ";height:" + (wide ? "min(760px,92vh)" : "94vh") +
      ";background:#fff;border-radius:" + (wide ? "18px" : "18px 18px 0 0") + ";overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.3)" + (wide ? ";margin:auto" : "");
    var f = iframe(o, "compact");
    f.__modal = true;
    f.loading = "eager";
    f.style.height = "100%";
    f.style.minHeight = "0";
    var x = document.createElement("button");
    x.type = "button";
    x.setAttribute("aria-label", "Close");
    x.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    x.style.cssText = "position:absolute;top:10px;right:10px;z-index:1;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border:0;border-radius:999px;background:rgba(244,244,245,.95);color:#18181b;cursor:pointer";
    x.onclick = close;
    panel.appendChild(f);
    panel.appendChild(x);
    modal.appendChild(panel);
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    document.body.appendChild(modal);
    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    x.focus();
  }

  function floatingButton() {
    var d = script.dataset;
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = d.label || "Book now";
    var color = d.primary ? "#" + String(d.primary).replace("#", "") : "#18181b";
    b.style.cssText = "position:fixed;bottom:20px;" + (d.position === "left" ? "left" : "right") + ":20px;z-index:2147483645;padding:14px 22px;border:0;border-radius:999px;background:" + color +
      ";color:#fff;font:600 15px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);cursor:pointer";
    b.onclick = function () { open({}, script); };
    document.body.appendChild(b);
  }

  function init() {
    document.querySelectorAll("[data-booking-widget]").forEach(function (el) { mount(el); });
    var mode = (script.dataset && script.dataset.mode) || "";
    if (script.dataset && script.dataset.businessId) {
      if (mode === "button") floatingButton();
      else if (mode !== "none" && mode !== "modal" && !document.querySelector("[data-booking-widget]")) {
        var target = script.dataset.target ? document.querySelector(script.dataset.target) : null;
        var holder = target || document.createElement("div");
        if (!target) script.parentNode.insertBefore(holder, script.nextSibling);
        mount(holder, { business: script.dataset.businessId });
      }
    }
  }

  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-booking-open]") : null;
    if (!t) return;
    e.preventDefault();
    open({}, t);
  });

  window.BookingEngine = {
    open: function (o) { open(o || {}, null); },
    close: close,
    mount: function (el, o) { mount(typeof el === "string" ? document.querySelector(el) : el, o || {}); },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
