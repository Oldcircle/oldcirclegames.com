(() => {
  "use strict";
  const root = document.documentElement;
  const zh = root.lang === "zh-Hans";
  const t = (en, cn) => zh ? cn : en;
  const el = id => document.getElementById(id);
  const base = document.body.dataset.pre + "hourgem/gems/";
  const theme = document.querySelector(".theme");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const dark = () => root.classList.contains("dark");
  const artwork = id => base + id + (dark() ? ".dark.png" : ".light.png");
  function setTheme(value) {
    root.classList.toggle("dark",value);
    theme.setAttribute("aria-pressed",String(value));
    document.querySelector('meta[name="theme-color"]').content = value ? "#121013" : "#dedbd7";
    document.querySelectorAll("[data-gem]").forEach(img => { img.src = artwork(img.dataset.gem); });
  }
  theme.onclick = () => setTheme(!dark());
  root.classList.add("active");
  const film = document.querySelector("video");
  if (film) {
    film.controls = true;
    if ("IntersectionObserver" in window && !reduced.matches) {
      const observer = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && !reduced.matches) film.play().catch(() => {});
        else film.pause();
      },{threshold:0.3});
      observer.observe(film);
      reduced.addEventListener("change", () => { if (reduced.matches) film.pause(); });
    }
  }
  if (!el("catalog")) return;
  const gems = JSON.parse(el("catalog").textContent);
  const canonical = document.querySelector('link[rel="canonical"]').href;
  const viewer = document.querySelector(".instrument");
  const scene = el("session");
  const sample = el("sample");
  const clock = el("clock");
  const fromURL = () => {
    const i = gems.findIndex(g => "#gem-"+g.id === location.hash);
    return i === -1 ? 4 : i;
  };
  let index = fromURL();
  function choose(i, updateURL) {
    index = (i + gems.length) % gems.length;
    const gem = gems[index];
    const stone = el("stone");
    stone.alt = gem.name;
    stone.dataset.gem = gem.id;
    stone.src = artwork(gem.id);
    el("gem-title").textContent = gem.name;
    el("gem-cut").textContent = gem.cut;
    el("serial").textContent = String(index+1).padStart(2,"0")+" / 44";
    document.querySelector(".language").hash = "gem-" + gem.id;
    if (updateURL) {
      if (!reduced.matches) stone.animate([{opacity:.35},{opacity:1}],{duration:300});
      try { history.replaceState(null,"","#gem-"+gem.id); } catch (_) { /* Local file preview */ }
    }
  }
  choose(index,false);
  window.addEventListener("hashchange", () => { if (!scene.open) choose(fromURL(),false); });
  el("prev").onclick = () => choose(index-1,true);
  el("next").onclick = () => choose(index+1,true);
  let origin;
  viewer.onpointerdown = ev => { origin = ev.clientX; viewer.setPointerCapture(ev.pointerId); };
  viewer.onpointercancel = () => { origin = undefined; };
  viewer.onpointerup = ev => {
    const dx = ev.clientX - origin;
    if (Math.abs(dx)>35) choose(index - Math.sign(dx),true);
    origin = undefined;
  };
  const title = document.title;
  const note = el("session-info");
  const save = el("download");
  const feedback = el("feedback");
  let interval, end, seconds, cardURL, gem, caption;
  function paintCard() {
    // Render the current web session only, entirely in the browser.
    const c = document.createElement("canvas");
    c.width=1080; c.height=1350;
    const ctx=c.getContext("2d");
    const color = key => getComputedStyle(root).getPropertyValue(key).trim();
    ctx.fillStyle=color("--paper"); ctx.fillRect(0,0,c.width,c.height);
    ctx.strokeStyle=color("--rule"); ctx.lineWidth=2;
    for (const y of [165,1160]) { ctx.beginPath();ctx.moveTo(72,y);ctx.lineTo(1008,y);ctx.stroke(); }
    ctx.textAlign="center";
    const line=(text,font,y,ink="--ink")=>{ctx.font=font;ctx.fillStyle=color(ink);ctx.fillText(text,540,y,910);};
    line("H O U R G E M     /     "+t("WEB SESSION","网页专注"),"32px monospace",112,"--blue");
    ctx.imageSmoothingEnabled=false; ctx.drawImage(sample,140,190,800,800);
    line(gem.name,'80px "Times New Roman",serif',1010);
    line((seconds/60)+t(" min"," 分钟")+"    ·    "+(seconds/1500).toFixed(2)+" ct","50px monospace",1110,"--blue");
    line("Hourgem   /   oldcirclegames.com/hourgem","31px sans-serif",1260,"--quiet");
    return c.toDataURL("image/png");
  }
  function finish() {
    clearInterval(interval);
    interval = null;
    note.textContent = caption;
    clock.textContent = (seconds/1500).toFixed(2)+" ct";
    document.title=title;
    el("stop").hidden=true;
    el("share").hidden=false;
    try {
      if (sample.naturalWidth) {
        cardURL=paintCard();
        save.href=cardURL;
        save.download="hourgem-"+gem.id+"-"+seconds/60+"min.png";
        save.hidden=false;
      }
    } catch (_) {
      feedback.textContent=t("Open the hosted page to save a card.","请在托管网页中保存纪念卡。");
    }
  }
  function render() {
    const remaining=Math.max(0, Math.min(seconds,Math.ceil((end-Date.now())/1000)));
    const value = [Math.floor(remaining/60), remaining%60].map(n=>String(n).padStart(2,"0")).join(":");
    clock.textContent=value;
    document.title=value+" · Hourgem";
    scene.style.setProperty("--amount", (100 - 100*remaining/seconds)+"%");
    if (!remaining) finish();
  }
  function start(duration) {
    if (scene.open) return;
    gem=gems[index];seconds=duration;end=Date.now()+seconds*1000;
    sample.dataset.gem=gem.id; sample.src=artwork(gem.id); sample.alt=gem.name;
    el("stop").hidden=false; el("share").hidden=true; save.hidden=true;
    note.textContent=t("Keep this tab open. Web preview only.","请保持标签页打开。本次仅为网页体验。");
    feedback.textContent="";
    const ct=(seconds/1500).toFixed(2);
    caption=t("I turned "+seconds/60+" min into "+ct+" ct · "+gem.name,
              "今天，我把 "+seconds/60+" 分钟切成了 "+ct+" 克拉的"+gem.name+"。");
    scene.showModal();
    interval=setInterval(render,250); render();
  }
  document.querySelectorAll("[data-start]").forEach(button => {
    button.onclick = () => start(Number(button.dataset.start));
  });
  function resume() { if (scene.open && interval) render(); }
  document.addEventListener("visibilitychange",resume);
  window.addEventListener("pageshow",resume);
  el("stop").onclick=()=>scene.close();
  scene.addEventListener("close",()=>{
    clearInterval(interval); interval=null; document.title=title;
    save.removeAttribute("href"); cardURL=null;
    choose(fromURL(),false);
  });
  el("share").onclick=async()=>{
    const url = canonical + "#gem-" + gem.id;
    try {
      if(navigator.share) await navigator.share({title:"Hourgem",text:caption,url});
      else { await navigator.clipboard.writeText(caption+" "+url); feedback.textContent=t("Link copied.","链接已复制。"); }
    } catch (err) {
      if(err.name!=="AbortError") feedback.textContent=caption+" "+url;
    }
  };
})();
