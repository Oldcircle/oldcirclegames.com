// 石光官网：视频看得见才播，语言提示。没有统计，不存任何东西。
(() => {
  const { lang, suggest } = window.HOURGEM;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const near = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause();
    }), { rootMargin: "120px" });
    document.querySelectorAll("video[data-auto]").forEach(v => near.observe(v));
  }

  // 语言：浏览器语言有译本时给一条提示，不自动跳转。从站内切过来的不再提示
  const pick = navigator.languages.map(l => {
    if (/^zh/i.test(l)) return /hant|tw|hk|mo/i.test(l) ? "zh-Hant" : "zh-Hans";
    const two = l.slice(0, 2).toLowerCase();
    return Object.keys(suggest).find(k => k.slice(0, 2).toLowerCase() === two);
  }).find(Boolean);
  if (pick && pick !== lang && !document.referrer.startsWith(location.origin)) {
    const bar = document.createElement("div"), a = document.createElement("a"), x = document.createElement("button");
    bar.className = "suggest"; a.lang = pick; [a.textContent, a.href] = suggest[pick];
    x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "Close"); x.onclick = () => bar.remove();
    bar.append(a, x); document.body.prepend(bar);
  }
  const langs = document.querySelector(".langs");
  addEventListener("click", e => { if (!langs.contains(e.target)) langs.open = false; });
  addEventListener("keydown", e => { if (e.key === "Escape") langs.open = false; });
})();
