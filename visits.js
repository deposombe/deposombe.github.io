{
  const LIVE = "deposombe.com";
  const TEST_ENDPOINT = "https://deposombe-test.goatcounter.com/count";
  const CHECKOUTS = {
    polar_cl_T0tx3ocgry3MnPBrWOjg9Mb2wFvdgLCWuRchk3XVyEW: "rapidfire",
    polar_cl_Am6ucYBo5TyosRPpOiG3q6p00Gwr4ktguK9o94YajHR: "cinnamon",
    polar_cl_Ya1iZhTlbOc4MM21aOciOKKIhcLmpvxF6S3ss09E1LT: "magic-wand",
    polar_cl_rO7dsg8SarsRRaRjo1JXbolGkiAT9xJdjBF0X2Ms5Mh: "bundle",
  };
  const OUTBOUND = {
    "youtube.com": "youtube", "www.youtube.com": "youtube", "github.com": "github", "x.com": "x",
    "bsky.app": "bluesky", "mastodon.social": "mastodon", "brew.sh": "brew",
  };

  const query = new URLSearchParams(location.search);
  const live = location.hostname === LIVE;
  const test = !live && query.has("gc-test");
  const debug = location.hash === "#visits-debug";
  const declined = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  const counter = document.querySelector("script[data-goatcounter]");
  const notFound = document.currentScript?.dataset.page === "404";

  // ref.js (loaded first) decides the visit's tag: an explicit ?ref=/utm_source, else the referring site's name.
  let tag = window.deposombeRef?.tag;
  if (tag === undefined) {
    for (const key of ["ref", "utm_source"]) {
      const value = query.get(key);
      if (value && /^[\w.-]{1,64}$/.test(value)) { tag = value; break; }
    }
  }
  tag = tag || undefined;
  const external = (() => {
    try {
      const from = new URL(document.referrer);
      return from.hostname === location.hostname ? "" : from.hostname;
    } catch (e) { return ""; }
  })();
  const source = tag || external || (document.referrer ? "internal" : "direct");

  if (test && counter) counter.dataset.goatcounter = TEST_ENDPOINT;
  window.goatcounter = {
    no_onload: true,
    allow_local: test,
    referrer: (from) => tag || from,
  };

  const path = location.pathname;
  const page = notFound ? "404" : path.replace(/^\/|\/$/g, "").replace(/\//g, "-") || "home";

  // A translated page counts as its own page (zh-rapidfire), and its links as the English page's links do.
  const LANGUAGE = /^\/(de|zh|ja)(?=\/)/;
  const languageOf = (address) => address.match(LANGUAGE)?.[1] || "en";
  const plain = (address) => address.replace(LANGUAGE, "");

  const placeOf = (element) => {
    if (path.includes("/docs/") || element.closest("footer")) return page;
    let section = "";
    document.querySelectorAll("main h2[id]").forEach((heading) => {
      if (heading.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) section = heading.id;
    });
    return section ? `${page}#${section}` : page;
  };

  const send = (vars) => {
    if (declined || !window.goatcounter.count) return;
    if (debug) { console.info("visits:", decodeURIComponent(window.goatcounter.url(vars) || "")); return; }
    if (!live && !test) return;
    window.goatcounter.count(vars);
  };
  const event = (name, title) => send({ path: name, title: title || name, referrer: source, event: true });

  const linkEvent = (link) => {
    let url;
    try { url = new URL(link.href); } catch (e) { return; }
    const place = placeOf(link);
    const download = url.href.match(/^https:\/\/github\.com\/deposombe\/(\w+)-releases\/releases\/download\/v([\d.]+)\/.+\.dmg$/);
    if (download) {
      const app = download[1].replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
      return event(`download-${app}@${place}`, `${download[1]} ${download[2]}`);
    }
    if (url.origin === "https://buy.polar.sh") {
      const app = CHECKOUTS[url.pathname.split("/").pop()] || "unknown";
      return event(`buy-${app}@${place}`);
    }
    if (url.href.startsWith("https://polar.sh/deposombe/portal")) return event(`portal@${place}`);
    if (url.protocol === "mailto:") return event(`email-support@${place}`);
    if (url.origin === location.origin) {
      if (languageOf(url.pathname) !== languageOf(path) && plain(url.pathname) === plain(path) && !url.hash) {
        return event(`lang-${languageOf(url.pathname)}@${page}`);
      }
      return pageEvent(plain(url.pathname), plain(path), url, place);
    }
    const site = OUTBOUND[url.hostname];
    if (site && !download) event(`out-${site}@${place}`);
  };

  const pageEvent = (target, path, url, place) => {
    const file = target.match(/\/([\w-]+\.(?:zip|png|svg|jpg|mp4))$/);
    if (file && path === "/press/") return event(`file-${target.startsWith("/press/") ? "" : target.split("/")[1] + "-"}${file[1]}@${place}`);
    const app = target.match(/^\/(rapidfire|cinnamon|magic-wand)\/$/);
    if (app && target !== path && url.hash === "#buy") return event(`get-${app[1]}@${place}`);
    if (app && target !== path) return event(`open-${app[1]}@${place}`);
    const docs = target.match(/^\/(rapidfire|cinnamon|magic-wand)\/docs\/$/);
    if (docs && !path.includes("/docs/")) return event(`docs-${docs[1]}@${place}`);
    if (target === "/rapidfire/tour/" && target !== path) return event(`open-tour@${place}`);
    if (target === "/press/" && target !== path) return event(`open-press@${place}`);
    if (target === "/" && url.hash === "#bundle" && target !== path) return event(`open-bundle@${place}`);
    if (target === "/" && path.includes("/docs/")) return event(`docs-to-home@${page}`);
  };

  const filmName = (element) => {
    const video = element.closest(".film")?.querySelector("video");
    const match = video?.getAttribute("src")?.match(/^\/(\w+)\/(\w+)\.mp4$/);
    return match ? (match[2] === "hero" ? match[1] : `${match[1]}-${match[2]}`) : "film";
  };

  const start = () => {
    if (!window.goatcounter.count) return;

    const view = () => send({ path: notFound ? "/404" : path });
    if (document.visibilityState === "visible") view();
    else {
      const later = () => {
        if (document.visibilityState !== "visible") return;
        document.removeEventListener("visibilitychange", later);
        view();
      };
      document.addEventListener("visibilitychange", later);
    }
    if (notFound) send({ path: `404:${path}`, title: path, referrer: document.referrer || "direct", event: true });

    const clicked = (click) => {
      if (click.type === "auxclick" && click.button !== 1) return;
      const link = click.target.closest("a[href]");
      if (link) {
        if (link.dataset.t !== undefined && link.closest("[data-video]")) {
          const chapters = [...link.closest("[data-video]").querySelectorAll("a[data-t]")];
          return event(`tour-chapter-${chapters.indexOf(link) + 1}@${page}`, link.textContent.trim());
        }
        return linkEvent(link);
      }
      if (click.type !== "click") return;
      const copy = click.target.closest("button.copy");
      if (copy) {
        const app = (copy.dataset.copy || "").match(/deposombe\/tap\/([\w-]+)/);
        return event(`brew-${app ? app[1] : "unknown"}@${placeOf(copy)}`);
      }
      const film = click.target.closest(".film[data-autoplay] .film-toggle, .film[data-autoplay] video");
      if (film) {
        const button = film.closest(".film").querySelector(".film-toggle");
        if (!button || button.hidden) return;
        const state = button.dataset.state === "playing" ? "play" : "pause";
        event(`film-${state}-${filmName(film)}@${placeOf(film)}`);
      }
    };
    document.addEventListener("click", clicked);
    document.addEventListener("auxclick", clicked);

    document.querySelectorAll('video[src$="/tour.mp4"]').forEach((video) => {
      const place = placeOf(video);
      const sent = new Set();
      const once = (name) => {
        if (sent.has(name)) return;
        sent.add(name);
        event(`${name}@${place}`);
      };
      let watched = 0;
      let last = null;
      video.addEventListener("play", () => {
        once("tour-start");
        last = video.currentTime;
      });
      video.addEventListener("seeking", () => { last = null; });
      video.addEventListener("seeked", () => { last = video.paused ? null : video.currentTime; });
      video.addEventListener("pause", () => { last = null; });
      video.addEventListener("timeupdate", () => {
        if (!video.duration || video.paused) return;
        const now = video.currentTime;
        if (last !== null && now > last && now - last < 2) watched += now - last;
        last = now;
        const share = watched / video.duration;
        for (const mark of [25, 50, 75]) if (share >= mark / 100) once(`tour-${mark}`);
        if (share >= 0.95) once("tour-100");
      });
    });

    const price = document.querySelector("main h2#price");
    const app = plain(path).match(/^\/(rapidfire|cinnamon|magic-wand)\/$/);
    if (price && app && "IntersectionObserver" in window) {
      const watch = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        event(`saw-price-${app[1]}`);
      });
      watch.observe(price);
    }

    const bundle = document.querySelector("main h2#bundle");
    if (bundle && "IntersectionObserver" in window) {
      const watch = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        event("saw-price-bundle");
      });
      watch.observe(bundle);
    }
  };

  document.addEventListener("DOMContentLoaded", start);
}
