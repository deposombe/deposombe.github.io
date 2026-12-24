{
  const words = {
    de: { pause: (film) => `${film} anhalten`, play: (film) => `${film} abspielen`, film: "Film" },
    zh: { pause: (film) => `暂停${/^\w/.test(film) ? " " : ""}${film}`, play: (film) => `播放${/^\w/.test(film) ? " " : ""}${film}`, film: "影片" },
    ja: { pause: (film) => `${film}を一時停止`, play: (film) => `${film}を再生`, film: "動画" },
  }[document.documentElement.lang.split("-")[0]] || { pause: (film) => `Pause ${film}`, play: (film) => `Play ${film}`, film: "the film" };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const still = reduce || navigator.connection?.saveData === true;

  document.querySelectorAll(".film[data-autoplay]").forEach((film) => {
    const video = film.querySelector("video");
    const button = film.querySelector(".film-toggle");
    let wanted = !still;
    video.controls = false;
    video.loop = !still;
    button.hidden = false;
    film.classList.add("is-ready");

    const show = () => {
      button.dataset.state = wanted ? "playing" : "paused";
      button.setAttribute("aria-label", (wanted ? words.pause : words.play)(film.dataset.film || words.film));
      film.classList.toggle("is-idle", !wanted && (video.ended || video.currentTime === 0));
    };
    const play = () => {
      video.play().catch((error) => {
        if (error.name === "NotAllowedError") wanted = false;
        show();
      });
    };
    const toggle = () => {
      wanted = !wanted;
      if (wanted) play();
      else video.pause();
      show();
    };
    button.addEventListener("click", toggle);
    if (!video.closest("a")) video.addEventListener("click", toggle);
    video.addEventListener("ended", () => {
      wanted = false;
      show();
    });
    new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.25) {
        if (wanted) play();
      } else if (!video.paused) {
        video.pause();
      }
    }, { threshold: [0, 0.25] }).observe(video);
    show();
  });

  document.querySelectorAll("[data-video]").forEach((list) => {
    const video = document.getElementById(list.dataset.video);
    const seek = (seconds) => {
      if (video.readyState > 0) video.currentTime = seconds;
      else video.addEventListener("loadedmetadata", () => { video.currentTime = seconds; }, { once: true });
    };
    list.addEventListener("click", (event) => {
      const link = event.target.closest("a[data-t]");
      if (!link) return;
      event.preventDefault();
      seek(Number(link.dataset.t));
      video.play().catch(() => {});
      video.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    });
    const start = Number(new URLSearchParams(location.search).get("t"));
    if (start > 0) seek(start);
  });
}
