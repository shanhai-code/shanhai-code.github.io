/* 页面渲染与交互逻辑 */
(function () {
  const site = window.SITE;
  if (!site) return;

  const ICONS = {
    listening: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    reading: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    watching: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3V9z"/><path d="M8 21h8"/></svg>',
    learning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.73 0 0 .84-.27 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 7l9 6 9-6"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function renderProfile() {
    const p = site.profile || {};
    const brandText = document.getElementById("nav-brand-text");
    if (brandText) brandText.textContent = `${p.name || "山海"} / ${p.enName || "Shanhai"}`;

    const navAvatar = document.getElementById("nav-avatar");
    const aboutAvatar = document.getElementById("about-avatar");
    if (p.avatar) {
      if (navAvatar) navAvatar.src = p.avatar;
      if (aboutAvatar) aboutAvatar.src = p.avatar;
    }

    const greeting = document.getElementById("hero-greeting");
    if (greeting) {
      const hour = new Date().getHours();
      let msg = "晚上好，旅人 ✦";
      if (hour >= 0 && hour < 5) msg = "夜深了，仍在看星星吗 ✦";
      else if (hour >= 5 && hour < 11) msg = "早安，旅人 ✦";
      else if (hour >= 11 && hour < 14) msg = "午好，微风正轻 ✦";
      else if (hour >= 14 && hour < 18) msg = "傍晚好，等一场晚霞 ✦";
      greeting.textContent = msg;
    }

    // 渲染主标题并把 ☆ 高亮为淡金色
    const heroTitle = document.getElementById("hero-title");
    if (heroTitle && p.tagline) {
      heroTitle.textContent = "";
      const parts = String(p.tagline).split("☆");
      parts.forEach((part, idx) => {
        if (part) heroTitle.appendChild(document.createTextNode(part));
        if (idx < parts.length - 1) {
          heroTitle.appendChild(el("span", "star-accent", "☆"));
        }
      });
    }

    // 渲染副标题并高亮关键字
    const heroSub = document.getElementById("hero-subtitle");
    if (heroSub && p.subtitle) {
      heroSub.textContent = "";
      const highlights = { "微风": "hl-gold", "光影": "hl-orange", "夜色": "hl-cyan" };
      const regex = /(微风|光影|夜色)/g;
      const tokens = String(p.subtitle).split(regex);
      tokens.forEach((tk) => {
        if (highlights[tk]) {
          heroSub.appendChild(el("span", highlights[tk], tk));
        } else if (tk) {
          heroSub.appendChild(document.createTextNode(tk));
        }
      });
    }

    const aboutName = document.getElementById("about-name");
    const aboutEn = document.getElementById("about-en");
    const aboutTagline = document.getElementById("about-tagline");
    const aboutBio = document.getElementById("about-bio");
    const footerName = document.getElementById("footer-name");

    if (aboutName) aboutName.textContent = p.name || "山海";
    if (aboutEn) aboutEn.textContent = p.enName || "Shanhai";
    if (aboutTagline) aboutTagline.textContent = p.tagline || "";
    if (aboutBio) aboutBio.textContent = p.bio || "";
    if (footerName) footerName.textContent = p.name || "山海";

    // 社交链接
    const linksBox = document.getElementById("about-links");
    if (linksBox) {
      linksBox.textContent = "";
      const linkItems = Array.isArray(site.links) ? [...site.links] : [];
      if (p.github && !linkItems.some((l) => l.url === p.github)) {
        linkItems.unshift({ label: "GitHub", url: p.github, type: "github" });
      }
      if (p.email) {
        linkItems.push({ label: p.email, url: "mailto:" + p.email, type: "mail" });
      }
      linkItems.forEach((item) => {
        const a = el("a", "social-btn");
        a.href = item.url;
        if (item.url.startsWith("http")) {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        }
        const iconSpan = el("span", "social-icon");
        iconSpan.innerHTML = ICONS[item.type] || ICONS.link;
        a.appendChild(iconSpan);
        a.appendChild(el("span", null, item.label));
        linksBox.appendChild(a);
      });
    }
  }

  function renderNow() {
    const now = site.now || {};
    const loc = document.getElementById("now-location");
    if (loc) loc.textContent = now.location || "";

    const list = document.getElementById("now-list");
    if (!list) return;
    list.textContent = "";

    const rows = [
      { key: "listening", label: "在听", value: now.listening },
      { key: "reading", label: "在读", value: now.reading },
      { key: "watching", label: "在看", value: now.watching },
      { key: "learning", label: "在学", value: now.learning }
    ];

    rows.forEach((r) => {
      if (!r.value) return;
      const li = el("li", "now-item");
      const iconBox = el("span", "now-icon");
      iconBox.innerHTML = ICONS[r.key] || "";
      const textBox = el("div", "now-text");
      textBox.appendChild(el("span", "now-label", r.label));
      textBox.appendChild(el("span", "now-value", r.value));
      li.appendChild(iconBox);
      li.appendChild(textBox);
      list.appendChild(li);
    });
  }

  function renderPosts() {
    const posts = Array.isArray(site.posts) ? site.posts : [];
    const list = document.getElementById("diary-list");
    if (!list) return;
    list.textContent = "";

    posts.forEach((post, index) => {
      const card = el("article", "diary-card glass-panel reveal");
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `阅读日记：${post.title}`);
      card.dataset.index = String(index);

      const top = el("div", "diary-card-top");
      const metaLeft = el("div", "diary-card-meta");
      metaLeft.appendChild(el("time", "diary-date", post.date));
      if (post.mood) {
        metaLeft.appendChild(el("span", "diary-mood", post.mood));
      }
      top.appendChild(metaLeft);
      if (post.tag) {
        top.appendChild(el("span", "tag-pill", post.tag));
      }

      const title = el("h3", "diary-title", post.title);
      const excerpt = el("p", "diary-excerpt", post.excerpt);

      const foot = el("div", "diary-card-foot");
      const where = [post.location, post.weather].filter(Boolean).join(" · ");
      foot.appendChild(el("span", "diary-where", where));
      foot.appendChild(el("span", "diary-readmore", "展开阅读 →"));

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(excerpt);
      card.appendChild(foot);

      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - rect.left) + "px");
        card.style.setProperty("--my", (e.clientY - rect.top) + "px");
      });

      card.addEventListener("click", () => openPostModal(post));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openPostModal(post);
        }
      });

      list.appendChild(card);
    });

    // 更新页脚最后更新日期
    const updatedEl = document.getElementById("footer-updated");
    if (updatedEl && posts.length > 0) {
      const dates = posts.map((p) => p.date).filter(Boolean).sort();
      if (dates.length) updatedEl.textContent = dates[dates.length - 1];
    }
  }

  function renderHeatmap() {
    const grid = document.getElementById("heatmap-grid");
    const countEl = document.getElementById("heatmap-count");
    if (!grid) return;
    grid.textContent = "";

    const posts = Array.isArray(site.posts) ? site.posts : [];
    const postMap = new Map();
    posts.forEach((p) => {
      if (p.date) {
        if (!postMap.has(p.date)) postMap.set(p.date, []);
        postMap.get(p.date).push(p);
      }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // 如果数据里有比本地时间更晚的日期，以更晚者为窗口终点
    let endDate = new Date(today);
    postMap.forEach((_, dateStr) => {
      const d = new Date(dateStr + "T00:00:00");
      if (!isNaN(d.getTime()) && d > endDate) endDate = d;
    });

    // 12 周 × 7 天，终点对齐本周六（或覆盖 endDate 的 12 列）
    const dayOfWeek = endDate.getDay(); // 0=日..6=六
    const gridEnd = new Date(endDate);
    gridEnd.setDate(endDate.getDate() + (6 - dayOfWeek));
    const totalDays = 12 * 7;
    const gridStart = new Date(gridEnd);
    gridStart.setDate(gridEnd.getDate() - (totalDays - 1));

    let litInWindow = 0;
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const key = `${y}-${m}-${day}`;

      const cell = el("span", "heat-cell");
      const dayPosts = postMap.get(key);
      if (d > endDate) {
        cell.classList.add("future");
        cell.title = key;
      } else if (dayPosts && dayPosts.length > 0) {
        litInWindow += 1;
        cell.classList.add("lit");
        cell.dataset.level = dayPosts.length > 1 ? "2" : "1";
        cell.title = `${key} · ${dayPosts.map((p) => p.title).join(" / ")}`;
        cell.addEventListener("click", () => openPostModal(dayPosts[0]));
      } else {
        cell.title = `${key} · 静默的一天`;
      }
      grid.appendChild(cell);
    }

    if (countEl) {
      const totalRecorded = Math.max(postMap.size, litInWindow);
      countEl.textContent = `已记录 ${totalRecorded} 天`;
    }
  }

  function renderAlbum() {
    const photos = Array.isArray(site.photos) ? site.photos : [];
    const masonry = document.getElementById("album-masonry");
    if (!masonry) return;
    masonry.textContent = "";

    photos.forEach((photo, idx) => {
      const figure = el("figure", "album-card glass-panel reveal");
      figure.tabIndex = 0;
      figure.setAttribute("role", "button");
      figure.setAttribute("aria-label", `查看大图：${photo.caption || "相册照片"}`);

      const imgWrap = el("div", "album-img-wrap");
      const img = document.createElement("img");
      img.src = photo.src;
      img.alt = photo.caption || "";
      img.loading = "lazy";
      img.decoding = "async";
      imgWrap.appendChild(img);

      const overlay = el("figcaption", "album-caption");
      overlay.appendChild(el("span", "album-caption-text", photo.caption || ""));
      if (photo.date) {
        overlay.appendChild(el("span", "album-caption-date", photo.date));
      }

      figure.appendChild(imgWrap);
      figure.appendChild(overlay);

      figure.addEventListener("click", () => openLightbox(idx));
      figure.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(idx);
        }
      });

      masonry.appendChild(figure);
    });
  }

  function renderFootprints() {
    const items = Array.isArray(site.footprints) ? site.footprints : [];
    const list = document.getElementById("timeline-list");
    if (!list) return;
    list.textContent = "";

    items.forEach((item) => {
      const li = el("li", "timeline-item reveal");
      li.appendChild(el("span", "timeline-node"));
      const box = el("div", "timeline-card glass-panel");
      const top = el("div", "timeline-top");
      top.appendChild(el("span", "timeline-date", item.date || ""));
      top.appendChild(el("h3", "timeline-place", item.place || ""));
      box.appendChild(top);
      box.appendChild(el("p", "timeline-note", item.note || ""));
      li.appendChild(box);
      list.appendChild(li);
    });
  }

  /* 弹窗与灯箱 */
  const postModal = document.getElementById("post-modal");
  const postModalClose = document.getElementById("post-modal-close");
  const lightboxModal = document.getElementById("lightbox-modal");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  let activePhotoIndex = 0;

  function updateScrollLock() {
    const anyOpen = (postModal && !postModal.hidden) || (lightboxModal && !lightboxModal.hidden);
    document.body.classList.toggle("modal-open", Boolean(anyOpen));
  }

  function openPostModal(post) {
    if (!postModal || !post) return;
    document.getElementById("modal-post-date").textContent = post.date || "";
    const tagEl = document.getElementById("modal-post-tag");
    tagEl.textContent = post.tag || "";
    tagEl.hidden = !post.tag;

    const extra = [post.mood, post.location, post.weather].filter(Boolean).join(" · ");
    document.getElementById("modal-post-extra").textContent = extra;
    document.getElementById("modal-post-title").textContent = post.title || "";

    const body = document.getElementById("modal-post-body");
    body.textContent = "";
    const paragraphs = Array.isArray(post.content) ? post.content : [post.excerpt || ""];
    paragraphs.forEach((p) => {
      body.appendChild(el("p", null, p));
    });

    postModal.hidden = false;
    updateScrollLock();
    if (postModalClose) postModalClose.focus();
  }

  function closePostModal() {
    if (!postModal) return;
    postModal.hidden = true;
    updateScrollLock();
  }

  function updateLightboxView() {
    const photos = Array.isArray(site.photos) ? site.photos : [];
    if (!photos.length) return;
    activePhotoIndex = (activePhotoIndex + photos.length) % photos.length;
    const current = photos[activePhotoIndex];
    const img = document.getElementById("lightbox-img");
    const text = document.getElementById("lightbox-text");
    const counter = document.getElementById("lightbox-counter");
    if (img) {
      img.src = current.src;
      img.alt = current.caption || "";
    }
    if (text) {
      text.textContent = [current.date, current.caption].filter(Boolean).join(" · ");
    }
    if (counter) {
      counter.textContent = `${activePhotoIndex + 1} / ${photos.length}`;
    }
  }

  function openLightbox(index) {
    if (!lightboxModal) return;
    activePhotoIndex = index;
    updateLightboxView();
    lightboxModal.hidden = false;
    updateScrollLock();
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightboxModal) return;
    lightboxModal.hidden = true;
    updateScrollLock();
  }

  if (postModalClose) postModalClose.addEventListener("click", closePostModal);
  if (postModal) {
    postModal.addEventListener("click", (e) => {
      if (e.target === postModal) closePostModal();
    });
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", (e) => {
      e.stopPropagation();
      activePhotoIndex -= 1;
      updateLightboxView();
    });
  }
  if (lightboxNext) {
    lightboxNext.addEventListener("click", (e) => {
      e.stopPropagation();
      activePhotoIndex += 1;
      updateLightboxView();
    });
  }
  if (lightboxModal) {
    lightboxModal.addEventListener("click", (e) => {
      if (e.target === lightboxModal) closeLightbox();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (lightboxModal && !lightboxModal.hidden) closeLightbox();
      else if (postModal && !postModal.hidden) closePostModal();
    } else if (lightboxModal && !lightboxModal.hidden) {
      if (e.key === "ArrowLeft") {
        activePhotoIndex -= 1;
        updateLightboxView();
      } else if (e.key === "ArrowRight") {
        activePhotoIndex += 1;
        updateLightboxView();
      }
    }
  });

  /* 移动端菜单 */
  const navToggle = document.getElementById("nav-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  function setMobileMenu(open) {
    if (!navToggle || !mobileMenu) return;
    mobileMenu.hidden = !open;
    navToggle.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  }

  if (navToggle && mobileMenu) {
    navToggle.addEventListener("click", () => setMobileMenu(mobileMenu.hidden));
    mobileMenu.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => setMobileMenu(false));
    });
  }

  /* Scrollspy 与 Reveal 入场动画 */
  function setupObservers() {
    const sections = document.querySelectorAll("main section[id]");
    const navLinks = document.querySelectorAll(".nav-link, .mobile-link");

    function setActive(id) {
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.dataset.section === id);
      });
    }

    if ("IntersectionObserver" in window) {
      const spyObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActive(entry.target.id);
            }
          });
        },
        { rootMargin: "-38% 0px -48% 0px", threshold: 0.01 }
      );
      sections.forEach((sec) => spyObserver.observe(sec));

      const revealEls = document.querySelectorAll(".reveal");
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -40px 0px", threshold: 0.06 }
      );
      revealEls.forEach((node) => revealObserver.observe(node));
    } else {
      document.querySelectorAll(".reveal").forEach((n) => n.classList.add("is-visible"));
    }
  }

  /* Hero 背景轻微鼠标视差 */
  function setupParallax() {
    const hero = document.getElementById("home");
    const bgWrap = document.getElementById("hero-bg-wrap");
    if (!hero || !bgWrap) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;

    hero.addEventListener("pointermove", (e) => {
      if (reduced.matches || e.pointerType === "touch") return;
      const rect = hero.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const tx = (-nx * 20).toFixed(2);
      const ty = (-ny * 16).toFixed(2);
      bgWrap.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(1.035)`;
    });

    hero.addEventListener("pointerleave", () => {
      bgWrap.style.transform = "translate3d(0, 0, 0) scale(1.02)";
    });
  }

  /* 回到顶部 */
  const backToTop = document.getElementById("back-to-top");
  if (backToTop) {
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  renderProfile();
  renderNow();
  renderPosts();
  renderHeatmap();
  renderAlbum();
  renderFootprints();
  setupObservers();
  setupParallax();
})();
