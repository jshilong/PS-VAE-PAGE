/* Minimal, dependency-free enhancements:
 * - Lightbox for images
 * - Copy BibTeX / copy link
 */

function $(sel, root = document) {
  return root.querySelector(sel);
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      return true;
    } catch {
      return false;
    }
  }
}

function toast(message) {
  const existing = $("#toast");
  if (existing) existing.remove();

  const el = document.createElement("div");
  el.id = "toast";
  el.textContent = message;
  Object.assign(el.style, {
    position: "fixed",
    left: "50%",
    bottom: "18px",
    transform: "translateX(-50%)",
    padding: "10px 12px",
    borderRadius: "999px",
    border: "1px solid var(--line)",
    background: "rgba(0,0,0,0.55)",
    color: "var(--text)",
    fontWeight: "800",
    fontSize: "13px",
    zIndex: "200",
    boxShadow: "var(--shadow2)",
    maxWidth: "min(520px, calc(100% - 24px))",
    textAlign: "center",
    backdropFilter: "blur(10px)",
  });
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function initCopyButtons() {
  const copyBibtex = $("#copyBibtex");
  const bib = $("#bibtexBlock");
  if (copyBibtex && bib) {
    copyBibtex.addEventListener("click", async () => {
      const ok = await copyToClipboard(bib.innerText.trim());
      toast(ok ? "BibTeX copied" : "Copy failed");
    });
  }

  const copyLink = $("#copyLink");
  if (copyLink) {
    copyLink.addEventListener("click", async () => {
      const url = window.location.href.split("#")[0] + "#top";
      const ok = await copyToClipboard(url);
      toast(ok ? "Link copied" : "Copy failed");
    });
  }
}

function initLightbox() {
  const lb = $("#lightbox");
  if (!lb) return;

  const img = $(".lightbox__img", lb);
  const cap = $(".lightbox__caption", lb);
  const custom = $(".lightbox__custom", lb);
  const close = $(".lightbox__close", lb);
  const backdrop = $(".lightbox__backdrop", lb);

  function openImage({ src, alt, caption }) {
    if (custom) {
      custom.innerHTML = "";
      custom.hidden = true;
    }
    img.hidden = false;
    img.src = src;
    img.alt = alt || "";
    cap.textContent = caption || alt || "";
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function openHtml({ selector, caption }) {
    const tpl = selector ? document.querySelector(selector) : null;
    const node = tpl?.content ? tpl.content.cloneNode(true) : null;
    if (!custom || !node) return;

    img.hidden = true;
    img.removeAttribute("src");
    img.alt = "";
    custom.innerHTML = "";
    custom.appendChild(node);
    custom.hidden = false;
    cap.textContent = caption || "";
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLb() {
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    // avoid flashing old image on next open
    setTimeout(() => {
      if (!lb.classList.contains("is-open")) {
        img.hidden = false;
        img.removeAttribute("src");
        img.alt = "";
        if (custom) {
          custom.innerHTML = "";
          custom.hidden = true;
        }
        cap.textContent = "";
      }
    }, 120);
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-lightbox], [data-lightbox-html]");
    if (!trigger) return;

    const htmlSel = trigger.getAttribute("data-lightbox-html");
    if (htmlSel) {
      openHtml({
        selector: htmlSel,
        caption: trigger.closest("figure")?.querySelector("figcaption")?.innerText?.trim() || "",
      });
      return;
    }

    const src = trigger.getAttribute("data-lightbox");
    if (!src) return;
    const image = trigger.querySelector("img");
    openImage({
      src,
      alt: image?.getAttribute("alt") || "",
      caption: trigger.closest("figure")?.querySelector("figcaption")?.innerText?.trim() || "",
    });
  });

  close?.addEventListener("click", closeLb);
  backdrop?.addEventListener("click", closeLb);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lb.classList.contains("is-open")) closeLb();
  });

  // Basic "zoom cursor" hint for large images: adjust cursor to pan on load
  img.addEventListener("load", () => {
    // no-op; kept for future extensions (pan/zoom)
  });
}

function initNavActiveLink() {
  const links = Array.from(document.querySelectorAll(".nav__link"));
  if (!links.length) return;

  const targets = links
    .map((a) => {
      const id = a.getAttribute("href")?.slice(1);
      const el = id ? document.getElementById(id) : null;
      return el ? { a, el } : null;
    })
    .filter(Boolean);

  const observer = new IntersectionObserver(
    (entries) => {
      // pick the most visible entry
      const vis = entries
        .filter((x) => x.isIntersecting)
        .sort((a, b) => (b.intersectionRatio || 0) - (a.intersectionRatio || 0))[0];
      if (!vis) return;

      for (const t of targets) t.a.removeAttribute("data-active");
      const match = targets.find((t) => t.el === vis.target);
      if (match) match.a.setAttribute("data-active", "true");
    },
    {
      root: null,
      rootMargin: "-20% 0px -70% 0px",
      threshold: [0.05, 0.12, 0.2, 0.3, 0.5],
    }
  );

  targets.forEach((t) => observer.observe(t.el));

  // Style active via inline injection to keep CSS lean
  const style = document.createElement("style");
  style.textContent = `
    .nav__link[data-active="true"] {
      color: var(--text);
      border-color: rgba(167, 139, 250, 0.35);
      background: rgba(167, 139, 250, 0.14);
    }
  `;
  document.head.appendChild(style);
}

window.addEventListener("DOMContentLoaded", () => {
  initCopyButtons();
  initLightbox();
  initNavActiveLink();

  // Smooth scroll with reduced-motion respect
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.style.scrollBehavior = "smooth";
  }
});


