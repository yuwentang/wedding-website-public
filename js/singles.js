const allPages = [
  "號外！您的月老上線中",
  "單身名冊第二頁",
  "單身名冊第三頁",
  "單身名冊第四頁"
];

export function setupSingles(mode) {
  if (mode !== "preview" && mode !== "full") return;
  const preview = mode === "preview";
  const pages = preview ? allPages.slice(0, 1) : allPages;
  const entry = document.querySelector("#singles-entry");
  const reader = document.querySelector("#reader");
  const sheet = reader.querySelector(".sheet");
  const zoom = reader.querySelector("#zoom");
  const retry = reader.querySelector("#retry");
  const status = reader.querySelector('[role="status"]');
  const previous = reader.querySelector("#previous");
  const next = reader.querySelector("#next");
  reader.querySelector("nav").hidden = preview;
  reader.querySelector("#reader-preview").hidden = !preview;
  const cache = new Map();
  let current = 0;
  let start;

  function picture(index) {
    if (!cache.has(index)) {
      const image = new Image();
      image.alt = pages[index];
      image.draggable = false;
      image.src = `./images/singles/0${index + 1}.webp`;
      cache.set(index, image);
    }
    return cache.get(index);
  }

  function setZoom(large) {
    sheet.classList.toggle("large", large);
    zoom.setAttribute("aria-label", large ? "縮小圖片" : "放大圖片");
    reader.querySelector("#reader-hint").textContent = large
      ? "拖曳閱讀 · 點圖縮小"
      : preview ? "點圖放大" : "左右滑動翻頁 · 點圖放大";
  }

  async function show(index) {
    if (index < 0 || index >= pages.length) return;
    current = index;
    zoom.hidden = retry.hidden = true;
    setZoom(false);
    previous.disabled = index === 0;
    next.textContent = index === pages.length - 1 ? "回封面" : "下一頁 ›";
    reader.querySelector("nav span").textContent = `0${index + 1} / 0${pages.length}`;
    status.textContent = "載入中…";
    const image = picture(index);
    try {
      await image.decode();
    } catch {
      cache.delete(index);
      if (index !== current || !reader.open) return;
      status.textContent = "圖片載入失敗";
      retry.hidden = false;
      return;
    }
    if (index !== current || !reader.open) return;
    status.textContent = "";
    zoom.replaceChildren(image);
    zoom.hidden = false;
    if (index + 1 < pages.length) picture(index + 1);
  }

  zoom.onclick = event => {
    const bounds = zoom.getBoundingClientRect();
    const enlarge = !sheet.classList.contains("large");
    setZoom(enlarge);
    if (enlarge) {
      const x = event.detail ? (event.clientX - bounds.left) / bounds.width : 0.5;
      const y = event.detail ? (event.clientY - bounds.top) / bounds.height : 0.5;
      sheet.scrollLeft = x * zoom.offsetWidth - sheet.clientWidth / 2;
      sheet.scrollTop = y * zoom.offsetHeight - sheet.clientHeight / 2;
    }
  };
  zoom.ontouchstart = event => {
    start = !preview && event.touches.length === 1 && !sheet.classList.contains("large")
      && (window.visualViewport?.scale ?? 1) === 1 ? event.touches[0] : null;
  };
  zoom.ontouchend = event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      event.preventDefault();
      show(current + (dx < 0 ? 1 : -1));
    }
  };
  previous.onclick = () => show(current - 1);
  next.onclick = () => show((current + 1) % pages.length);
  retry.onclick = () => show(current);
  reader.onkeydown = event => {
    if (preview || sheet.classList.contains("large")) return;
    if (event.key === "ArrowLeft") show(current - 1);
    if (event.key === "ArrowRight") show(current + 1);
  };

  function sync() {
    if (location.hash !== "#singles") {
      reader.close();
    } else if (!reader.open) {
      reader.showModal();
      show(0);
    }
  }
  function close() {
    reader.close();
    if (history.state?.fromWedding) history.back();
    else history.replaceState(null, "", location.pathname + location.search);
  }
  entry.hidden = false;
  entry.querySelector("a").onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    history.pushState({ fromWedding: true }, "", "#singles");
    sync();
  };
  reader.querySelector("#reader-close").onclick = close;
  reader.oncancel = event => {
    event.preventDefault();
    close();
  };
  window.addEventListener("hashchange", sync);
  sync();
}
