const $ = (id) => document.getElementById(id);

// a picture the server failed to send is asked for again, twice at most
const again = (img) => {
  const n = +(img.dataset.tries || 0), src = img.getAttribute("src").split("?")[0];
  if (n < 2) { img.dataset.tries = n + 1; setTimeout(() => { if (img.getAttribute("src").split("?")[0] === src) img.src = `${src}?r=${n + 1}`; }, 700 * (n + 1)); }
};
addEventListener("error", (ev) => { if (ev.target instanceof HTMLImageElement && ev.target.isConnected) again(ev.target); }, true);
for (const img of document.images) if (img.getAttribute("src") && img.complete && !img.naturalWidth) again(img);

// pack pages: the strip of pictures
$("g-thumbs")?.addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  $("g-main").src = b.dataset.src;
  $("g-main").alt = b.dataset.alt;
  for (const o of $("g-thumbs").children) o.setAttribute("aria-pressed", o === b);
});

// the tour: YouTube is only called when the visitor presses play
document.querySelector("[data-yt]")?.addEventListener("click", (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  const a = ev.currentTarget, f = document.createElement("iframe");
  f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1&rel=0`;
  f.title = a.dataset.title;
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.referrerPolicy = "strict-origin-when-cross-origin";
  a.replaceWith(f);
  f.focus();
});

// home: environments or props
if ($("kinds")) {
  const pick = () => {
    const links = [...$("kinds").children], on = links.find((a) => a.hash === location.hash) || links[0], kind = on.hash.slice(1);
    for (const a of links) a === on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    for (const p of $("packs").children) p.hidden = kind !== "all" && p.dataset.kind !== kind;
    const n = $("packs").querySelectorAll(":scope > :not([hidden])").length;
    $("packs").classList.toggle("one", n === 1);
    $("packs").classList.toggle("lead", n > 1 && n % 2 === 1);
  };
  addEventListener("hashchange", pick);
  pick();
}

// what is inside a pack
if ($("list")) {
  const cards = [...document.querySelectorAll(".card")], cats = [...document.querySelectorAll(".cat")];
  const links = new Map([...document.querySelectorAll("#side a")].map((a) => [a.hash.slice(1), a]));
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = new Map(cards.map((c) => [c, plain([c.textContent, c.dataset.text, c.dataset.name.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " "), c.closest(".cat").querySelector("h2").firstChild.data].join(" "))]));
  const shown = () => cards.filter((c) => !c.parentElement.hidden);

  const search = () => {
    const q = plain($("q").value).split(/\s+/).filter(Boolean);
    for (const c of cards) c.parentElement.hidden = !q.every((w) => words.get(c).includes(w));
    for (const s of cats) {
      const n = s.querySelectorAll("li:not([hidden])").length;
      s.hidden = !n;
      s.querySelector("h2 small").textContent = n;
      links.get(s.id).hidden = !n;
    }
    $("none").hidden = shown().length > 0;
  };
  $("q").addEventListener("input", search);
  if ($("q").value) search();

  // the category being read is lit in the menu
  let on;
  const spy = () => {
    const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 40;
    const now = cats.filter((s) => !s.hidden && s.getBoundingClientRect().top < line).pop() || cats.find((s) => !s.hidden);
    const a = now && links.get(now.id);
    if (a === on) return;
    on?.classList.remove("on");
    on?.removeAttribute("aria-current");
    on = a;
    if (!a) return;
    a.classList.add("on");
    a.setAttribute("aria-current", "true");
    const s = $("side"), r = a.getBoundingClientRect(), b = s.getBoundingClientRect();
    if (r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > b.bottom) s.scrollTo({ left: s.scrollLeft + r.left - b.left - 16, top: s.scrollTop + r.top - b.top - 60 });
  };
  let wait;
  addEventListener("scroll", () => { wait ||= requestAnimationFrame(() => { wait = 0; spy(); }); }, { passive: true });
  spy();

  // one asset, close up
  let at;
  const show = (c) => {
    at = c;
    const d = c.dataset, img = $("v-img");
    img.src = c.querySelector("img").src;                 // the small one at once, the large one when it is ready
    const big = new Image();
    big.onload = () => { if (at === c) img.src = big.src; };
    big.src = `img/l/${d.id}.webp`;
    img.alt = d.text;
    $("v-title").textContent = c.textContent;
    $("v-text").textContent = d.text;
    $("v-text").hidden = d.text === c.textContent;
    $("v-name").textContent = d.name;
    $("v-size").textContent = d.size;
    $("v-tris").textContent = d.tris;
    $("v-lods").textContent = d.lods;
  };
  const step = (k) => { const l = shown(); show(l[(l.indexOf(at) + k + l.length) % l.length]); };
  $("list").addEventListener("click", (ev) => { const c = ev.target.closest(".card"); if (c) { show(c); $("view").showModal(); } });
  $("v-prev").addEventListener("click", () => step(-1));
  $("v-next").addEventListener("click", () => step(1));
  $("v-close").addEventListener("click", () => $("view").close());
  $("view").addEventListener("click", (ev) => { if (ev.target === $("view")) $("view").close(); });
  $("view").addEventListener("keydown", (ev) => { if (ev.key === "ArrowRight") step(1); if (ev.key === "ArrowLeft") step(-1); });
  $("view").addEventListener("close", () => { at.focus({ preventScroll: true }); at.scrollIntoView({ block: "nearest" }); });
}
