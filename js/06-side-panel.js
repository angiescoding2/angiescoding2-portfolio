/* =========================================================
   5. SIDE TEXT + PATH
   ========================================================= */
function setPanel(key, instant){
  S.panel = key;
  const el = $("#panel"), draw = () => {
    const p = T[S.lang].p[key];
    el.innerHTML = `<p class="eyebrow"></p><h1></h1>${p.b.map(() => "<p></p>").join("")}`;
    el.querySelector(".eyebrow").textContent = p.e;
    el.querySelector("h1").textContent = p.t;
    el.querySelectorAll("p:not(.eyebrow)").forEach((n,i) => n.textContent = p.b[i]);
    if (p.tags) el.insertAdjacentHTML("beforeend", `<div class="tags">${p.tags.map(x => `<span>${x}</span>`).join("")}</div>`);
    if (key === "app" && S.view === "app") el.insertAdjacentHTML("beforeend", `<div><button type="button" class="panel-back" data-back>← ${t("back_sms")}</button></div>`);
    if (p.ig) el.insertAdjacentHTML("beforeend", `<a class="ig" href="https://www.instagram.com/angies.coding2/" target="_blank" rel="noopener">@angies.coding2 ↗</a>`);
    el.classList.remove("swap");
  };
  if (instant || reduce) return draw();
  el.classList.add("swap"); setTimeout(draw, 280);
}
function renderPath(current){
  const now = current || (S.view === "app" ? "app" : S.panel);
  $("#pathList").innerHTML = PATH.map(([id,k,n]) => {
    const seen = id === "app" ? S.seen.has("appOpened") : S.seen.has(id);
    return `<li class="${seen ? "seen" : ""} ${now === id ? "now" : ""}"><button type="button" data-go="${id}"><span class="k">${t(k)} ${n}</span><span class="n">${t("ch_"+id)}</span></button></li>`;
  }).join("");
}

