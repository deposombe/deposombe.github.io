{
  // Where a visit came from, carried in the site's own links so it reaches the next page and Polar's checkout.
  // An explicit tag (?ref=, utm_*) wins. Without one, the site the visitor came from (reddit.com) becomes the tag,
  // unless the browser sends Global Privacy Control or Do Not Track. Nothing is stored.
  const OWN = ["deposombe.com", "deposombe.github.io"];
  const PREFIXES = /^(www|m|mobile|old|new|l|lm|out)\./;
  const APPS = {
    "com.reddit.frontpage": "reddit.com",
    "com.google.android.googlequicksearchbox": "google.com",
    "com.google.android.gm": "gmail",
  };
  const VALID = /^[\w.-]{1,64}$/;

  const normalize = (referrer) => {
    let url;
    try { url = new URL(referrer); } catch (e) { return ""; }
    if (url.protocol === "android-app:") {
      const app = (url.hostname || url.pathname.replace(/^\/+/, "").split("/")[0]).toLowerCase();
      return APPS[app] || (/^[a-z0-9.-]{1,64}$/.test(app) ? app : "");
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (!host || /^[\d.]+$/.test(host) || host.includes(":") || host.startsWith("[")) return "";
    if (OWN.some((own) => host === own || host.endsWith("." + own))) return "";
    const name = host.replace(PREFIXES, "");
    return name.includes(".") && /^[a-z0-9.-]{1,64}$/.test(name) ? name : "";
  };

  const found = new URLSearchParams(location.search);
  const tags = new Map();
  for (const [key, value] of found) {
    if (/^(ref|utm_(source|medium|campaign|content|term))$/.test(key) && VALID.test(value)) tags.set(key, value);
  }
  const declined = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  let derived = false;
  if (!tags.has("ref") && !tags.has("utm_source") && !declined) {
    const site = normalize(document.referrer);
    if (site) { tags.set("ref", site); derived = true; }
  }
  window.deposombeRef = { tag: tags.get("ref") || tags.get("utm_source") || "", derived, normalize };

  if (tags.size) {
    const polar = new Map([...tags].filter(([key]) => key !== "ref"));
    if (tags.has("ref") && !polar.has("utm_source")) polar.set("utm_source", tags.get("ref"));
    document.querySelectorAll("a[href]").forEach((link) => {
      if (link.getAttribute("href").startsWith("#")) return;
      let url;
      try { url = new URL(link.href); } catch (e) { return; }
      let add;
      if (url.origin === "https://buy.polar.sh") add = polar;
      else if (url.origin === location.origin && url.pathname.endsWith("/")) add = tags;
      else return;
      add.forEach((value, key) => url.searchParams.set(key, value));
      link.href = url.href;
    });
  }
}
