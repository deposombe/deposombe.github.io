{
  // Shows the line that offers this page in the browser's language, when there is such a page and that language comes
  // before this page's own. Nobody is sent anywhere, and nothing is stored or sent.
  const here = document.documentElement.lang.split("-")[0];
  const offers = [...document.querySelectorAll(".lang-offer")];
  let chosen = false;
  try {
    const from = new URL(document.referrer);
    chosen = from.origin === location.origin && offers.some((offer) => from.pathname.startsWith(`/${offer.dataset.lang}/`));
  } catch (e) {}
  if (!chosen) {
    for (const language of navigator.languages || [navigator.language]) {
      const code = language.toLowerCase().split("-")[0];
      if (code === here) break;
      const offer = offers.find((line) => line.dataset.lang === code);
      if (offer) { offer.hidden = false; break; }
    }
  }
}
