{
  const found = new URLSearchParams(location.search);
  const tags = new Map();
  for (const [key, value] of found) {
    if (/^(ref|utm_(source|medium|campaign|content|term))$/.test(key) && /^[\w.-]{1,64}$/.test(value)) tags.set(key, value);
  }

  if (tags.size) {
    const polar = new Map([...tags].filter(([key]) => key !== "ref"));
    if (tags.has("ref") && !polar.has("utm_source")) polar.set("utm_source", tags.get("ref"));
    const pages = ["/", "/rapidfire/", "/rapidfire/tour/", "/cinnamon/"];
    document.querySelectorAll("a[href]").forEach((link) => {
      if (link.getAttribute("href").startsWith("#")) return;
      const url = new URL(link.href);
      let add;
      if (url.origin === "https://buy.polar.sh") add = polar;
      else if (url.origin === location.origin && pages.includes(url.pathname)) add = tags;
      else return;
      add.forEach((value, key) => url.searchParams.set(key, value));
      link.href = url.href;
    });
  }
}
