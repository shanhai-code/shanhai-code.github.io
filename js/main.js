/* 页面渲染、全量云端实时同步、星夜弹幕、许愿瓶、足迹、多图上传与日记评论编辑 */
(function () {
  const store = window.SITE_STORE;
  if (!store) return;
  const cloud = window.SITE_CLOUD || null;

  const GITHUB_REPO = "shanhai-code/shanhai-code.github.io";
  const DEFAULT_AVATAR = "https://avatars.githubusercontent.com/u/362236636?v=4";
  const CLOUD_LIKES_KEY = "shanhai_cloud_likes";
  const POST_LIKES_KEY = "shanhai_post_likes";
  const PHOTO_LIKES_KEY = "shanhai_photo_likes";
  const WISH_LIKES_KEY = "shanhai_wish_likes";
  const DANMAKU_OFF_KEY = "shanhai_danmaku_off";

  const ICONS = {
    listening: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    reading: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    watching: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3V9z"/><path d="M8 21h8"/></svg>',
    learning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.73 0 0 .84-.27 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 7l9 6 9-6"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
  };

  const DEFAULT_WISHES = [
    { id: "w-seed-1", author: "山海", text: "希望今年能拍到一次真正的海边银河 ☆", color: "cyan", date: "2026-12-01", stars: 8, done: false },
    { id: "w-seed-2", author: "星野旅人", text: "愿每个熬夜写代码的人都能遇上好梦与晚风。", color: "gold", date: "2026-12-05", stars: 5, done: true },
    { id: "w-seed-3", author: "夜航猫", text: "下一次去日本一定要坐一次海边夜行电车！", color: "pink", date: "2026-12-08", stars: 4, done: false }
  ];

  let baseSite = store.getMergedSite();
  let cloudPosts = [];
  let cloudPhotos = [];
  let cloudGuestbook = [];
  let cloudMeta = null;
  let remoteIssues = [];
  let hasInitialCloudGuestbook = false;

  let searchQuery = "";
  let activeTag = "全部";
  let activePhotoIndex = 0;

  let draftPostImg = "";
  let draftUploadFiles = []; // [{ src, width, height, sizeKB }]
  let selectedMood = "🌠";
  let selectedBadge = "🌙";
  let selectedWishColor = "cyan";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function showToast(message, isError) {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    const item = el("div", isError ? "toast error" : "toast", message);
    stack.appendChild(item);
    setTimeout(() => item.remove(), 3400);
  }

  function onStorageQuotaError() {
    showToast("浏览器本地存储空间已满，请适当删除旧图片或导出备份。", true);
  }

  function getCloudFailPrefix(err) {
    if (err && err.code === "permission-denied") return "云端写入被安全规则拒绝，";
    if (err && err.message === "CLOUD_TIMEOUT") return "云端响应超时，";
    return "当前离线或云端暂不可用，";
  }

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function loadMap(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch (_) {
      return {};
    }
  }

  function setMapFlag(key, id, val) {
    try {
      const m = loadMap(key);
      if (val) m[id] = true;
      else delete m[id];
      localStorage.setItem(key, JSON.stringify(m));
    } catch (_) {}
  }

  function getClientId() {
    return cloud ? cloud.getClientId() : "";
  }

  function isAdmin() {
    return Boolean(store.isAdminMode && store.isAdminMode());
  }

  function getViewData() {
    const myClientId = getClientId();
    const admin = isAdmin();
    const gbLikes = loadMap(CLOUD_LIKES_KEY);
    const postLikes = loadMap(POST_LIKES_KEY);
    const photoLikes = loadMap(PHOTO_LIKES_KEY);
    const wishLikes = loadMap(WISH_LIKES_KEY);

    const profile = Object.assign(
      {},
      baseSite.profile || {},
      (cloudMeta && cloudMeta.profileOverride) || {}
    );
    const now = Object.assign(
      {},
      baseSite.now || {},
      (cloudMeta && cloudMeta.nowOverride) || {}
    );

    const heroBg =
      baseSite.customHeroBg ||
      (cloudMeta && typeof cloudMeta.heroBg === "string" && cloudMeta.heroBg) ||
      "assets/hero.jpg";

    const seenPostIds = new Set();
    const posts = [];
    cloudPosts.forEach((p) => {
      if (!seenPostIds.has(p.id)) {
        seenPostIds.add(p.id);
        const owner = Boolean(p.clientId && p.clientId === myClientId);
        posts.push(
          Object.assign({}, p, {
            isCloud: true,
            likedByMe: Boolean(postLikes[p.id]),
            canEdit: owner || admin,
            canDelete: owner || admin
          })
        );
      }
    });
    (baseSite.posts || []).forEach((p) => {
      if (!seenPostIds.has(p.id)) {
        seenPostIds.add(p.id);
        posts.push(Object.assign({}, p, { canDelete: Boolean(p.isCustom) }));
      }
    });

    const photos = [
      ...cloudPhotos.map((ph) => {
        const owner = Boolean(ph.clientId && ph.clientId === myClientId);
        return Object.assign({}, ph, {
          isCloud: true,
          likedByMe: Boolean(photoLikes[ph.id]),
          canDelete: owner || admin
        });
      }),
      ...(baseSite.photos || []).map((ph) => Object.assign({}, ph, { canDelete: Boolean(ph.isCustom) }))
    ];

    const cloudFootprints = Array.isArray(cloudMeta && cloudMeta.footprints)
      ? cloudMeta.footprints.map((fp) =>
          Object.assign({}, fp, {
            isCloud: true,
            canDelete: admin || Boolean(fp.clientId && fp.clientId === myClientId)
          })
        )
      : [];
    const footprints = [...cloudFootprints.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), ...(baseSite.footprints || [])];

    const rawCloudWishes = Array.isArray(cloudMeta && cloudMeta.wishes) ? cloudMeta.wishes : [];
    const wishes = (rawCloudWishes.length > 0
      ? rawCloudWishes.map((w) =>
          Object.assign({}, w, {
            isCloud: true,
            likedByMe: Boolean(wishLikes[w.id]),
            canManage: admin || Boolean(w.clientId && w.clientId === myClientId)
          })
        )
      : DEFAULT_WISHES.map((w) => Object.assign({}, w, { isSeed: true, likedByMe: Boolean(wishLikes[w.id]) }))
    ).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const guestbook = [
      ...cloudGuestbook.map((g) => {
        const owner = Boolean(g.clientId && g.clientId === myClientId);
        return Object.assign({}, g, {
          isCloud: true,
          likedByMe: Boolean(gbLikes[g.id]),
          canDelete: owner || admin
        });
      }),
      ...remoteIssues,
      ...(baseSite.guestbook || []).map((g) => Object.assign({}, g, { canDelete: Boolean(g.isCustom) }))
    ];

    const visitCount = cloudMeta && typeof cloudMeta.visitCount === "number" ? cloudMeta.visitCount : null;

    return {
      profile,
      now,
      heroBg,
      posts,
      photos,
      footprints,
      wishes,
      guestbook,
      visitCount,
      links: baseSite.links || []
    };
  }

  function updateCloudPill(nextStatus) {
    const pill = document.getElementById("cloud-status-pill");
    const text = document.getElementById("cloud-status-text");
    if (!pill || !text) return;
    pill.classList.remove("online", "connecting", "offline");
    pill.classList.add(nextStatus);
    if (nextStatus === "online") text.textContent = "云端实时已连接";
    else if (nextStatus === "connecting") text.textContent = "云端连接中…";
    else text.textContent = "离线本地模式";
  }

  function renderProfile() {
    const view = getViewData();
    const p = view.profile || {};
    const brandText = document.getElementById("nav-brand-text");
    if (brandText) brandText.textContent = `${p.name || "山海"} / ${p.enName || "Shanhai"}`;

    const navAvatar = document.getElementById("nav-avatar");
    const aboutAvatar = document.getElementById("about-avatar");
    const avatarSrc = p.avatar || DEFAULT_AVATAR;
    if (navAvatar) navAvatar.src = avatarSrc;
    if (aboutAvatar) aboutAvatar.src = avatarSrc;

    // 同步恢复 hero-bg img（若之前曾因报错 remove，则重新挂载）
    const bgWrap = document.getElementById("hero-bg-wrap");
    let heroBg = document.getElementById("hero-bg-img");
    if (!heroBg && bgWrap) {
      heroBg = document.createElement("img");
      heroBg.id = "hero-bg-img";
      heroBg.className = "hero-bg";
      heroBg.alt = "";
      heroBg.onerror = function () { this.remove(); };
      bgWrap.prepend(heroBg);
    }
    if (heroBg) heroBg.src = view.heroBg;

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

    const heroTitle = document.getElementById("hero-title");
    if (heroTitle && p.tagline) {
      heroTitle.textContent = "";
      const parts = String(p.tagline).split("☆");
      parts.forEach((part, idx) => {
        if (part) heroTitle.appendChild(document.createTextNode(part));
        if (idx < parts.length - 1) heroTitle.appendChild(el("span", "star-accent", "☆"));
      });
    }

    const heroSub = document.getElementById("hero-subtitle");
    if (heroSub && p.subtitle) {
      heroSub.textContent = "";
      const highlights = { "微风": "hl-gold", "光影": "hl-orange", "夜色": "hl-cyan" };
      String(p.subtitle).split(/(微风|光影|夜色)/g).forEach((tk) => {
        if (highlights[tk]) heroSub.appendChild(el("span", highlights[tk], tk));
        else if (tk) heroSub.appendChild(document.createTextNode(tk));
      });
    }

    const aboutName = document.getElementById("about-name");
    const aboutEn = document.getElementById("about-en");
    const aboutTagline = document.getElementById("about-tagline");
    const aboutBio = document.getElementById("about-bio");
    const footerName = document.getElementById("footer-name");
    const footerVisits = document.getElementById("footer-visits");

    if (aboutName) aboutName.textContent = p.name || "山海";
    if (aboutEn) aboutEn.textContent = p.enName || "Shanhai";
    if (aboutTagline) aboutTagline.textContent = p.tagline || "";
    if (aboutBio) aboutBio.textContent = p.bio || "";
    if (footerName) footerName.textContent = p.name || "山海";
    if (footerVisits && view.visitCount !== null) {
      footerVisits.textContent = String(view.visitCount);
    }

    const linksBox = document.getElementById("about-links");
    if (linksBox) {
      linksBox.textContent = "";
      const linkItems = Array.isArray(view.links) ? [...view.links] : [];
      if (p.github && !linkItems.some((l) => l.url === p.github)) {
        linkItems.unshift({ label: "GitHub", url: p.github, type: "github" });
      }
      if (p.email) linkItems.push({ label: p.email, url: "mailto:" + p.email, type: "mail" });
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
    const now = getViewData().now || {};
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

  function renderDiaryTags() {
    const bar = document.getElementById("diary-tags");
    if (!bar) return;
    bar.textContent = "";

    const posts = getViewData().posts;
    const tags = ["全部"];
    posts.forEach((p) => {
      if (p.tag && !tags.includes(p.tag)) tags.push(p.tag);
    });
    if (!tags.includes(activeTag)) activeTag = "全部";

    tags.forEach((tag) => {
      const btn = el("button", "filter-chip" + (tag === activeTag ? " active" : ""), tag);
      btn.type = "button";
      btn.addEventListener("click", () => {
        activeTag = tag;
        renderDiaryTags();
        renderPosts(true);
      });
      bar.appendChild(btn);
    });
  }

  function renderPosts(immediateVisible) {
    const posts = getViewData().posts;
    const list = document.getElementById("diary-list");
    if (!list) return;
    list.textContent = "";

    const kw = searchQuery.trim().toLowerCase();
    const filtered = posts.filter((p) => {
      if (activeTag !== "全部" && p.tag !== activeTag) return false;
      if (!kw) return true;
      const hay = [
        p.title,
        p.excerpt,
        p.location,
        p.tag,
        ...(Array.isArray(p.content) ? p.content : [])
      ].join(" ").toLowerCase();
      return hay.includes(kw);
    });

    if (!filtered.length) {
      list.appendChild(el("div", "glass-panel empty-state", "没有找到匹配的日记，换个关键词或写下新的一篇吧 ☆"));
    } else {
      filtered.forEach((post) => {
        const card = el("article", "diary-card glass-panel reveal" + (immediateVisible ? " is-visible" : ""));
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", `阅读日记：${post.title}`);

        const top = el("div", "diary-card-top");
        const metaLeft = el("div", "diary-card-meta");
        metaLeft.appendChild(el("time", "diary-date", post.date));
        if (post.mood) metaLeft.appendChild(el("span", "diary-mood", post.mood));
        top.appendChild(metaLeft);

        const badges = el("div", "diary-card-badges");
        if (post.pinned) badges.appendChild(el("span", "tag-pill tag-pill-pin", "📌 置顶"));
        if (post.isCloud) badges.appendChild(el("span", "tag-pill tag-pill-cloud", "云端"));
        else if (post.isCustom) badges.appendChild(el("span", "tag-pill tag-pill-gold", "本机"));
        if (post.tag) badges.appendChild(el("span", "tag-pill", post.tag));
        top.appendChild(badges);

        card.appendChild(top);
        card.appendChild(el("h3", "diary-title", post.title));
        if (post.image) {
          const thumb = document.createElement("img");
          thumb.className = "diary-thumb";
          thumb.src = post.image;
          thumb.alt = post.title;
          thumb.loading = "lazy";
          card.appendChild(thumb);
        }
        card.appendChild(el("p", "diary-excerpt", post.excerpt));

        const foot = el("div", "diary-card-foot");
        const where = [post.location, post.weather].filter(Boolean).join(" · ");
        const statText = post.isCloud ? `❤️ ${post.likes || 0} · 💬 ${(post.comments || []).length}` : "";
        foot.appendChild(el("span", "diary-where", [where || "星夜记录", statText].filter(Boolean).join("  |  ")));
        foot.appendChild(el("span", "diary-readmore", "展开阅读 →"));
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
    }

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

    const posts = getViewData().posts;
    const postMap = new Map();
    posts.forEach((p) => {
      if (p.date) {
        if (!postMap.has(p.date)) postMap.set(p.date, []);
        postMap.get(p.date).push(p);
      }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let endDate = new Date(today);
    postMap.forEach((_, dateStr) => {
      const d = new Date(dateStr + "T00:00:00");
      if (!isNaN(d.getTime()) && d > endDate) endDate = d;
    });

    const dayOfWeek = endDate.getDay();
    const gridEnd = new Date(endDate);
    gridEnd.setDate(endDate.getDate() + (6 - dayOfWeek));
    const totalDays = 12 * 7;
    const gridStart = new Date(gridEnd);
    gridStart.setDate(gridEnd.getDate() - (totalDays - 1));

    let litInWindow = 0;
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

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

  function renderAlbum(immediateVisible) {
    const photos = getViewData().photos;
    const masonry = document.getElementById("album-masonry");
    if (!masonry) return;
    masonry.textContent = "";

    photos.forEach((photo, idx) => {
      const figure = el("figure", "album-card glass-panel reveal" + (immediateVisible ? " is-visible" : ""));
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

      if (photo.isCloud && cloud) {
        const likeBtn = el("button", "album-like-btn" + (photo.likedByMe ? " liked" : ""), `♥ ${photo.likes || 0}`);
        likeBtn.type = "button";
        likeBtn.title = "喜欢这张照片";
        likeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const nextLiked = !photo.likedByMe;
          setMapFlag(PHOTO_LIKES_KEY, photo.id, nextLiked);
          likeBtn.classList.toggle("liked", nextLiked);
          likeBtn.textContent = `♥ ${Math.max(0, (photo.likes || 0) + (nextLiked ? 1 : -1))}`;
          cloud.toggleLikePhoto(photo.id, nextLiked ? 1 : -1).catch(() => {
            setMapFlag(PHOTO_LIKES_KEY, photo.id, !nextLiked);
            renderAlbum(true);
            showToast("点赞同步失败，请稍后重试", true);
          });
        });
        imgWrap.appendChild(likeBtn);
      }

      if (photo.canDelete) {
        const delBtn = el("button", "album-del-btn", "✕");
        delBtn.type = "button";
        delBtn.title = "删除这张上传的照片";
        delBtn.setAttribute("aria-label", "删除照片");
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (photo.isCloud && cloud) {
            cloud.deletePhoto(photo.id)
              .then(() => showToast("已从云端相册删除"))
              .catch(() => showToast("云端删除失败，请检查网络", true));
          } else {
            store.deletePhoto(photo.src, true, onStorageQuotaError);
            baseSite = store.getMergedSite();
            renderAlbum(true);
            showToast("已删除该照片");
          }
        });
        imgWrap.appendChild(delBtn);
      }

      const overlay = el("figcaption", "album-caption");
      overlay.appendChild(el("span", "album-caption-text", photo.caption || ""));
      if (photo.date) {
        overlay.appendChild(el("span", "album-caption-date", photo.date + (photo.isCloud ? " · 云端" : "")));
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

  function renderFootprints(immediateVisible) {
    const items = getViewData().footprints;
    const list = document.getElementById("timeline-list");
    if (!list) return;
    list.textContent = "";

    items.forEach((item) => {
      const li = el("li", "timeline-item reveal" + (immediateVisible ? " is-visible" : ""));
      li.appendChild(el("span", "timeline-node"));
      const box = el("div", "timeline-card glass-panel");
      const top = el("div", "timeline-top");
      top.appendChild(el("span", "timeline-date", item.date || ""));
      top.appendChild(el("h3", "timeline-place", item.place || ""));
      if (item.isCloud) top.appendChild(el("span", "tag-pill tag-pill-cloud", "云端"));
      if (item.canDelete && item.isCloud && cloud) {
        const del = el("button", "timeline-del-btn", "删除");
        del.type = "button";
        del.addEventListener("click", () => {
          const rawList = Array.isArray(cloudMeta && cloudMeta.footprints) ? cloudMeta.footprints : [];
          const next = rawList.filter((fp) => fp.id !== item.id);
          cloud.updateFootprints(next)
            .then(() => showToast("已删除该云端足迹"))
            .catch(() => showToast("删除足迹失败，请稍后重试", true));
        });
        top.appendChild(del);
      }
      box.appendChild(top);
      box.appendChild(el("p", "timeline-note", item.note || ""));
      li.appendChild(box);
      list.appendChild(li);
    });
  }

  function renderWishes(immediateVisible) {
    const grid = document.getElementById("wishes-grid");
    if (!grid) return;
    grid.textContent = "";

    const wishes = getViewData().wishes;
    wishes.forEach((wish) => {
      const card = el(
        "article",
        `wish-card glass-panel theme-${wish.color || "cyan"}${wish.done ? " done" : ""} reveal${immediateVisible ? " is-visible" : ""}`
      );

      const head = el("div", "wish-head");
      const left = el("div", "guest-author-row");
      left.appendChild(el("span", "wish-author", wish.author || "旅人"));
      if (wish.done) left.appendChild(el("span", "tag-pill tag-pill-gold", "✓ 已实现"));
      else if (wish.isCloud) left.appendChild(el("span", "tag-pill tag-pill-cloud", "星愿"));
      head.appendChild(left);
      head.appendChild(el("time", "wish-date", wish.date || ""));
      card.appendChild(head);

      card.appendChild(el("p", "wish-text", wish.text || ""));

      const foot = el("div", "wish-foot");
      const starBtn = el("button", "guest-action-btn" + (wish.likedByMe ? " liked" : ""), `✨ 星光 ${wish.stars || 1}`);
      starBtn.type = "button";
      starBtn.addEventListener("click", () => {
        if (!wish.isCloud || !cloud) {
          const nextLiked = !wish.likedByMe;
          setMapFlag(WISH_LIKES_KEY, wish.id, nextLiked);
          renderWishes(true);
          showToast(nextLiked ? "已为这颗愿望加持星光 ✨" : "已收回星光");
          return;
        }
        const nextLiked = !wish.likedByMe;
        setMapFlag(WISH_LIKES_KEY, wish.id, nextLiked);
        const rawList = Array.isArray(cloudMeta && cloudMeta.wishes) ? cloudMeta.wishes : [];
        const next = rawList.map((w) =>
          w.id === wish.id ? Object.assign({}, w, { stars: Math.max(1, (w.stars || 1) + (nextLiked ? 1 : -1)) }) : w
        );
        cloud.updateWishes(next).catch(() => {
          setMapFlag(WISH_LIKES_KEY, wish.id, !nextLiked);
          renderWishes(true);
          showToast("加持星光失败，请检查网络", true);
        });
      });
      foot.appendChild(starBtn);

      if (wish.canManage && wish.isCloud && cloud) {
        const doneBtn = el("button", "guest-action-btn", wish.done ? "取消已实现" : "✓ 标记实现");
        doneBtn.type = "button";
        doneBtn.addEventListener("click", () => {
          const rawList = Array.isArray(cloudMeta && cloudMeta.wishes) ? cloudMeta.wishes : [];
          const next = rawList.map((w) => (w.id === wish.id ? Object.assign({}, w, { done: !w.done }) : w));
          cloud.updateWishes(next)
            .then(() => showToast(wish.done ? "已恢复许愿状态" : "愿望已实现，点亮金色星光 🌟"))
            .catch(() => showToast("操作失败，请稍后重试", true));
        });
        foot.appendChild(doneBtn);

        const delBtn = el("button", "guest-action-btn", "删除");
        delBtn.type = "button";
        delBtn.addEventListener("click", () => {
          const rawList = Array.isArray(cloudMeta && cloudMeta.wishes) ? cloudMeta.wishes : [];
          const next = rawList.filter((w) => w.id !== wish.id);
          cloud.updateWishes(next)
            .then(() => showToast("已删除该许愿星"))
            .catch(() => showToast("删除失败，请稍后重试", true));
        });
        foot.appendChild(delBtn);
      }

      card.appendChild(foot);
      grid.appendChild(card);
    });
  }

  function renderGuestbook(immediateVisible) {
    const list = document.getElementById("guestbook-list");
    if (!list) return;
    list.textContent = "";

    const allEntries = getViewData().guestbook;

    allEntries.forEach((item) => {
      const card = el("article", "guest-item glass-panel reveal" + (immediateVisible ? " is-visible" : ""));

      const head = el("div", "guest-head");
      const authorRow = el("div", "guest-author-row");
      authorRow.appendChild(el("span", "guest-badge", item.badge || "🌙"));
      authorRow.appendChild(el("span", "guest-author", item.author || "匿名旅人"));
      if (item.isCloud) authorRow.appendChild(el("span", "tag-pill tag-pill-cloud", "云端实时"));
      else if (item.isGithub) authorRow.appendChild(el("span", "tag-pill", "GitHub 公开"));
      else if (item.isCustom) authorRow.appendChild(el("span", "tag-pill tag-pill-gold", "本机"));
      head.appendChild(authorRow);
      head.appendChild(el("time", "guest-date", item.date || ""));
      card.appendChild(head);

      card.appendChild(el("p", "guest-text", item.text || ""));

      const foot = el("div", "guest-foot");
      if (item.isGithub && item.url) {
        const ghLink = el("a", "guest-action-btn", "在 GitHub 查看 / 回复 ↗");
        ghLink.href = item.url;
        ghLink.target = "_blank";
        ghLink.rel = "noopener noreferrer";
        foot.appendChild(ghLink);
        card.appendChild(foot);
      } else {
        const likeBtn = el("button", "guest-action-btn" + (item.likedByMe ? " liked" : ""), `☆ ${item.likes || 0}`);
        likeBtn.type = "button";
        likeBtn.addEventListener("click", () => {
          if (item.isCloud && cloud) {
            const nextLiked = !item.likedByMe;
            setMapFlag(CLOUD_LIKES_KEY, item.id, nextLiked);
            likeBtn.classList.toggle("liked", nextLiked);
            likeBtn.textContent = `☆ ${Math.max(0, (item.likes || 0) + (nextLiked ? 1 : -1))}`;
            cloud.toggleLikeGuestbook(item.id, nextLiked ? 1 : -1).catch(() => {
              setMapFlag(CLOUD_LIKES_KEY, item.id, !nextLiked);
              renderGuestbook(true);
              showToast("点赞同步失败，请稍后再试", true);
            });
          } else {
            const res = store.toggleLikeGuestbook(item.id, item.likes || 0, onStorageQuotaError);
            baseSite = store.getMergedSite();
            likeBtn.classList.toggle("liked", res.liked);
            likeBtn.textContent = `☆ ${res.likes}`;
          }
        });
        foot.appendChild(likeBtn);

        const replyToggleBtn = el("button", "guest-action-btn", "回复");
        replyToggleBtn.type = "button";
        foot.appendChild(replyToggleBtn);

        if (item.canDelete) {
          const delBtn = el("button", "guest-action-btn", "删除");
          delBtn.type = "button";
          delBtn.addEventListener("click", () => {
            if (item.isCloud && cloud) {
              cloud.deleteGuestbook(item.id)
                .then(() => showToast("已删除该云端留言"))
                .catch(() => showToast("删除失败，请检查网络", true));
            } else {
              store.deleteGuestbook(item.id, true, onStorageQuotaError);
              baseSite = store.getMergedSite();
              renderGuestbook(true);
              showToast("已删除该留言");
            }
          });
          foot.appendChild(delBtn);
        }

        card.appendChild(foot);

        if (Array.isArray(item.replies) && item.replies.length > 0) {
          const repliesBox = el("div", "guest-replies");
          item.replies.forEach((rp) => {
            const rpEl = el("div", "guest-reply-item");
            rpEl.appendChild(el("span", "guest-reply-author", (rp.author || "旅人") + "："));
            rpEl.appendChild(document.createTextNode(rp.text || ""));
            repliesBox.appendChild(rpEl);
          });
          card.appendChild(repliesBox);
        }

        const replyForm = el("form", "guest-reply-form");
        replyForm.hidden = true;
        const rpInput = document.createElement("input");
        rpInput.type = "text";
        rpInput.maxLength = 180;
        rpInput.placeholder = "写一句回应…";
        rpInput.required = true;
        const rpSubmit = el("button", "btn-primary btn-sm", "发送");
        rpSubmit.type = "submit";
        replyForm.appendChild(rpInput);
        replyForm.appendChild(rpSubmit);

        replyToggleBtn.addEventListener("click", () => {
          replyForm.hidden = !replyForm.hidden;
          if (!replyForm.hidden) rpInput.focus();
        });

        replyForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const txt = rpInput.value.trim();
          if (!txt) return;
          const authorName = (getViewData().profile && getViewData().profile.name) || "旅人";
          const replyPayload = { author: authorName, date: todayISO(), text: txt };

          if (item.isCloud && cloud) {
            rpSubmit.disabled = true;
            cloud.addReplyGuestbook(item.id, replyPayload)
              .then(() => showToast("云端回复已发送 ☆"))
              .catch(() => showToast("回复发送失败，请稍后重试", true))
              .finally(() => { rpSubmit.disabled = false; });
          } else {
            store.addReplyGuestbook(item.id, replyPayload, onStorageQuotaError);
            baseSite = store.getMergedSite();
            renderGuestbook(true);
            showToast("回复已添加 ☆");
          }
        });

        card.appendChild(replyForm);
      }

      list.appendChild(card);
    });
  }

  /* 首屏星夜弹幕引擎 */
  const danmakuLayer = document.getElementById("danmaku-layer");
  const danmakuToggle = document.getElementById("danmaku-toggle");
  let danmakuEnabled = (() => {
    try { return localStorage.getItem(DANMAKU_OFF_KEY) !== "1"; } catch (_) { return true; }
  })();
  let danmakuTimer = null;
  let danmakuIndex = 0;
  let danmakuTrack = 0;

  function shootDanmaku(item, highlight) {
    if (!danmakuLayer || !danmakuEnabled || document.hidden) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (danmakuLayer.children.length >= 3) return;

    const pill = el("div", "danmaku-item" + (highlight ? " highlight" : ""));
    const badge = item.badge || "🌙";
    const author = item.author || "旅人";
    const text = (item.text || "").replace(/\s+/g, " ").slice(0, 34);
    pill.textContent = `${badge} ${author}：${text}`;

    const tracks = ["12%", "42%", "72%"];
    pill.style.top = tracks[danmakuTrack % tracks.length];
    danmakuTrack += 1;
    pill.style.animationDuration = (11 + Math.random() * 4).toFixed(1) + "s";

    pill.addEventListener("animationend", () => pill.remove());
    danmakuLayer.appendChild(pill);
  }

  function updateDanmakuUI() {
    if (danmakuLayer) danmakuLayer.hidden = !danmakuEnabled;
    if (danmakuToggle) {
      danmakuToggle.classList.toggle("off", !danmakuEnabled);
      danmakuToggle.textContent = danmakuEnabled ? "🌠 星夜弹幕：开" : "🌠 星夜弹幕：关";
    }
    if (!danmakuEnabled && danmakuLayer) {
      danmakuLayer.textContent = "";
    }
  }

  function startDanmakuLoop() {
    if (danmakuTimer) clearInterval(danmakuTimer);
    updateDanmakuUI();
    setTimeout(() => {
      const pool = getViewData().guestbook;
      if (pool.length && danmakuEnabled) shootDanmaku(pool[0], false);
    }, 900);
    danmakuTimer = setInterval(() => {
      if (!danmakuEnabled) return;
      const pool = getViewData().guestbook;
      if (!pool.length) return;
      const item = pool[danmakuIndex % pool.length];
      danmakuIndex += 1;
      shootDanmaku(item, false);
    }, 3600);
  }

  danmakuToggle?.addEventListener("click", () => {
    danmakuEnabled = !danmakuEnabled;
    try {
      if (danmakuEnabled) localStorage.removeItem(DANMAKU_OFF_KEY);
      else localStorage.setItem(DANMAKU_OFF_KEY, "1");
    } catch (_) {}
    updateDanmakuUI();
    if (danmakuEnabled) {
      const pool = getViewData().guestbook;
      if (pool.length) shootDanmaku(pool[0], false);
    }
  });

  function fetchGithubGuestbook() {
    if (typeof fetch !== "function") return;
    const url = `https://api.github.com/repos/${GITHUB_REPO}/issues?labels=guestbook&state=open&per_page=20`;
    fetch(url, { headers: { Accept: "application/vnd.github+json" } })
      .then((res) => (res.ok ? res.json() : []))
      .then((items) => {
        if (!Array.isArray(items)) return;
        remoteIssues = items
          .filter((it) => !it.pull_request)
          .map((it) => ({
            id: "gh-" + it.number,
            author: (it.user && it.user.login) || "GitHub 访客",
            badge: "✨",
            date: (it.created_at || "").slice(0, 10),
            text: (it.body && it.body.trim()) || it.title || "",
            url: it.html_url,
            isGithub: true
          }));
        if (remoteIssues.length) renderGuestbook(true);
      })
      .catch(() => {});
  }

  /* 弹窗公共控制 */
  const postModal = document.getElementById("post-modal");
  const writeModal = document.getElementById("write-post-modal");
  const uploadModal = document.getElementById("upload-photo-modal");
  const footprintModal = document.getElementById("footprint-modal");
  const wishModal = document.getElementById("wish-modal");
  const adminModal = document.getElementById("admin-modal");
  const lightboxModal = document.getElementById("lightbox-modal");
  const allModals = [postModal, writeModal, uploadModal, footprintModal, wishModal, adminModal, lightboxModal].filter(Boolean);

  function updateScrollLock() {
    const anyOpen = allModals.some((m) => !m.hidden);
    document.body.classList.toggle("modal-open", anyOpen);
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.hidden = true;
    updateScrollLock();
  }

  allModals.forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) closeModal(m);
    });
  });

  /* 日记阅读、点赞、评论与编辑弹窗 */
  let currentOpenedPostId = null;
  function renderOpenedPostModal(post) {
    if (!postModal || !post) return;
    currentOpenedPostId = post.id;
    document.getElementById("modal-post-date").textContent = post.date || "";
    const tagEl = document.getElementById("modal-post-tag");
    tagEl.textContent = post.tag || "";
    tagEl.hidden = !post.tag;

    const extra = [post.mood, post.location, post.weather].filter(Boolean).join(" · ");
    document.getElementById("modal-post-extra").textContent = extra;
    document.getElementById("modal-post-title").textContent = post.title || "";

    const postImg = document.getElementById("modal-post-img");
    if (postImg) {
      if (post.image) {
        postImg.src = post.image;
        postImg.alt = post.title || "";
        postImg.hidden = false;
      } else {
        postImg.hidden = true;
        postImg.src = "";
      }
    }

    const body = document.getElementById("modal-post-body");
    body.textContent = "";
    const paragraphs = Array.isArray(post.content) ? post.content : [post.excerpt || ""];
    paragraphs.forEach((p) => body.appendChild(el("p", null, p)));

    const likeBtn = document.getElementById("modal-post-like");
    if (likeBtn) {
      likeBtn.hidden = !post.isCloud;
      likeBtn.classList.toggle("liked", Boolean(post.likedByMe));
      likeBtn.textContent = `❤️ ${post.likes || 0}`;
    }

    const editBtn = document.getElementById("modal-post-edit");
    if (editBtn) editBtn.hidden = !post.canEdit;

    const delBtn = document.getElementById("modal-post-delete");
    if (delBtn) {
      delBtn.hidden = !post.canDelete;
      delBtn.textContent = post.isCloud ? "删除日记" : "删除本地日记";
    }

    const commentsWrap = document.getElementById("modal-post-comments-wrap");
    const commentsList = document.getElementById("modal-post-comments");
    if (commentsWrap && commentsList) {
      commentsWrap.hidden = !post.isCloud;
      commentsList.textContent = "";
      const comments = Array.isArray(post.comments) ? post.comments : [];
      if (!comments.length) {
        commentsList.appendChild(el("p", "guestbook-hint", "还没有评论，留下第一句读后感吧～"));
      } else {
        comments.forEach((cm) => {
          const row = el("div", "guest-reply-item");
          row.appendChild(el("span", "guest-reply-author", (cm.author || "旅人") + "："));
          row.appendChild(document.createTextNode(cm.text || ""));
          commentsList.appendChild(row);
        });
      }
    }
  }

  function openPostModal(post) {
    renderOpenedPostModal(post);
    postModal.hidden = false;
    updateScrollLock();
    document.getElementById("post-modal-close")?.focus();
  }

  document.getElementById("post-modal-close")?.addEventListener("click", () => {
    currentOpenedPostId = null;
    closeModal(postModal);
  });

  document.getElementById("modal-post-like")?.addEventListener("click", () => {
    const post = getViewData().posts.find((p) => p.id === currentOpenedPostId);
    if (!post || !post.isCloud || !cloud) return;
    const nextLiked = !post.likedByMe;
    setMapFlag(POST_LIKES_KEY, post.id, nextLiked);
    cloud.toggleLikePost(post.id, nextLiked ? 1 : -1).catch(() => {
      setMapFlag(POST_LIKES_KEY, post.id, !nextLiked);
      showToast("点赞同步失败，请稍后重试", true);
    });
  });

  document.getElementById("modal-post-comment-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const post = getViewData().posts.find((p) => p.id === currentOpenedPostId);
    if (!post || !post.isCloud || !cloud) return;
    const authorInput = document.getElementById("modal-post-comment-author");
    const textInput = document.getElementById("modal-post-comment-text");
    const author = authorInput.value.trim();
    const text = textInput.value.trim();
    if (!author || !text) return;
    const btn = e.target.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    cloud.addCommentPost(post.id, { author, date: todayISO(), text })
      .then(() => {
        textInput.value = "";
        showToast("评论已发送 ☆");
      })
      .catch(() => showToast("评论发送失败，请稍后重试", true))
      .finally(() => { if (btn) btn.disabled = false; });
  });

  document.getElementById("modal-post-edit")?.addEventListener("click", () => {
    const post = getViewData().posts.find((p) => p.id === currentOpenedPostId);
    if (!post || !post.canEdit) return;
    closeModal(postModal);
    openWriteModalForEdit(post);
  });

  document.getElementById("modal-post-delete")?.addEventListener("click", () => {
    const target = getViewData().posts.find((p) => p.id === currentOpenedPostId);
    if (!target || !target.canDelete) return;
    if (target.isCloud && cloud) {
      cloud.deletePost(target.id)
        .then(() => {
          currentOpenedPostId = null;
          closeModal(postModal);
          showToast("已删除该云端日记");
        })
        .catch(() => showToast("删除失败，请检查网络", true));
    } else {
      store.deletePost(target.id, true, onStorageQuotaError);
      baseSite = store.getMergedSite();
      currentOpenedPostId = null;
      closeModal(postModal);
      renderDiaryTags();
      renderPosts(true);
      renderHeatmap();
      showToast("已删除该本地日记");
    }
  });

  /* 写日记 / 编辑日记弹窗 */
  const wpMoodPicker = document.getElementById("wp-mood-picker");
  function setActiveMood(mood) {
    selectedMood = mood || "🌠";
    wpMoodPicker?.querySelectorAll(".emoji-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.emoji === selectedMood);
    });
  }
  wpMoodPicker?.querySelectorAll(".emoji-btn").forEach((btn) => {
    btn.addEventListener("click", () => setActiveMood(btn.dataset.emoji));
  });

  function resetWriteForm() {
    draftPostImg = "";
    document.getElementById("write-post-form")?.reset();
    document.getElementById("wp-edit-id").value = "";
    document.getElementById("write-post-heading").textContent = "写一篇新日记 ✦";
    document.getElementById("wp-submit-btn").textContent = "保存日记并点亮今天 ☆";
    document.getElementById("wp-date").value = todayISO();
    document.getElementById("wp-tag").value = "星夜";
    document.getElementById("wp-pinned").checked = false;
    document.getElementById("wp-preview").hidden = true;
    setActiveMood("🌠");
  }

  function openWriteModalForEdit(post) {
    resetWriteForm();
    document.getElementById("wp-edit-id").value = post.id;
    document.getElementById("write-post-heading").textContent = "编辑云端日记 ✦";
    document.getElementById("wp-submit-btn").textContent = "保存修改并同步 ☆";
    document.getElementById("wp-title").value = post.title || "";
    document.getElementById("wp-date").value = post.date || todayISO();
    document.getElementById("wp-tag").value = post.tag || "星夜";
    document.getElementById("wp-location").value = post.location || "";
    document.getElementById("wp-weather").value = post.weather || "";
    document.getElementById("wp-content").value = Array.isArray(post.content) ? post.content.join("\n\n") : (post.excerpt || "");
    document.getElementById("wp-pinned").checked = Boolean(post.pinned);
    setActiveMood(post.mood || "🌠");
    if (post.image) {
      draftPostImg = post.image;
      document.getElementById("wp-preview-img").src = post.image;
      document.getElementById("wp-preview-meta").textContent = "已保留原有配图（重新选图可替换）";
      document.getElementById("wp-preview").hidden = false;
    }
    writeModal.hidden = false;
    updateScrollLock();
    document.getElementById("wp-title").focus();
  }

  document.getElementById("open-write-post-btn")?.addEventListener("click", () => {
    resetWriteForm();
    writeModal.hidden = false;
    updateScrollLock();
    document.getElementById("wp-title").focus();
  });
  document.getElementById("write-post-close")?.addEventListener("click", () => closeModal(writeModal));
  document.getElementById("wp-cancel")?.addEventListener("click", () => closeModal(writeModal));

  const wpImageInput = document.getElementById("wp-image");
  const wpDropzone = document.getElementById("wp-dropzone");
  function applyWpFile(file) {
    if (!file) return;
    store.compressImageToBudget(file, 820, 260)
      .then((res) => {
        draftPostImg = res.dataUrl;
        document.getElementById("wp-preview-img").src = res.dataUrl;
        document.getElementById("wp-preview-meta").textContent = `已压缩至 ${res.width}×${res.height} · 约 ${res.sizeKB} KB`;
        document.getElementById("wp-preview").hidden = false;
      })
      .catch((err) => showToast(err.message || "图片处理失败", true));
  }
  wpImageInput?.addEventListener("change", () => applyWpFile(wpImageInput.files[0]));
  setupDropzone(wpDropzone, (files) => applyWpFile(files[0]));

  document.getElementById("write-post-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const editId = document.getElementById("wp-edit-id").value.trim();
    const title = document.getElementById("wp-title").value.trim();
    const date = document.getElementById("wp-date").value || todayISO();
    const tag = document.getElementById("wp-tag").value.trim() || "星夜";
    const location = document.getElementById("wp-location").value.trim();
    const weather = document.getElementById("wp-weather").value.trim();
    const pinned = document.getElementById("wp-pinned").checked;
    const rawContent = document.getElementById("wp-content").value.trim();
    if (!title || !rawContent) return;

    const paragraphs = rawContent.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    const excerpt = paragraphs[0].slice(0, 72) + (paragraphs[0].length > 72 ? "……" : "");
    const postPayload = {
      id: editId || ("custom-" + Date.now()),
      date,
      title,
      tag,
      mood: selectedMood,
      weather,
      location,
      pinned,
      excerpt,
      content: paragraphs,
      image: draftPostImg || ""
    };

    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    let cloudFailMsg = "";
    if (cloud && cloud.isOnline()) {
      try {
        if (editId) {
          await cloud.updatePost(editId, postPayload);
          showToast("云端日记已更新 ☆");
        } else {
          await cloud.addPost(postPayload);
          showToast("日记已同步到云端，所有设备可见 ☆");
        }
        closeModal(writeModal);
        activeTag = "全部";
        if (submitBtn) submitBtn.disabled = false;
        return;
      } catch (err) {
        console.warn("[SITE_CLOUD write failed]", err);
        if (err && err.message && err.message.includes("体积过大")) {
          showToast(err.message, true);
          if (submitBtn) submitBtn.disabled = false;
          return;
        }
        cloudFailMsg = getCloudFailPrefix(err);
      }
    }

    if (editId) {
      showToast(cloudFailMsg + "编辑未完成", true);
      if (submitBtn) submitBtn.disabled = false;
      return;
    }

    if (!postPayload.image) delete postPayload.image;
    if (store.addPost(postPayload, onStorageQuotaError)) {
      baseSite = store.getMergedSite();
      closeModal(writeModal);
      activeTag = "全部";
      renderDiaryTags();
      renderPosts(true);
      renderHeatmap();
      showToast((cloudFailMsg || "当前离线，") + "日记已保存在本机 ☆", Boolean(cloudFailMsg));
    }
    if (submitBtn) submitBtn.disabled = false;
  });

  /* 相册多图批量上传弹窗 */
  function resetUploadForm() {
    draftUploadFiles = [];
    document.getElementById("upload-photo-form")?.reset();
    const d = new Date();
    document.getElementById("up-date").value = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}`;
    document.getElementById("up-preview").hidden = true;
    document.getElementById("up-preview-grid").textContent = "";
    document.getElementById("up-progress").hidden = true;
  }

  document.getElementById("open-upload-photo-btn")?.addEventListener("click", () => {
    resetUploadForm();
    uploadModal.hidden = false;
    updateScrollLock();
  });
  document.getElementById("upload-photo-close")?.addEventListener("click", () => closeModal(uploadModal));
  document.getElementById("up-cancel")?.addEventListener("click", () => closeModal(uploadModal));

  const upFileInput = document.getElementById("up-file");
  const upDropzone = document.getElementById("up-dropzone");
  async function applyUpFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type && f.type.startsWith("image/")).slice(0, 6);
    if (!files.length) return;
    draftUploadFiles = [];
    const grid = document.getElementById("up-preview-grid");
    grid.textContent = "";
    try {
      let totalKB = 0;
      for (const file of files) {
        const res = await store.compressImageToBudget(file, 960, 260);
        draftUploadFiles.push(res);
        totalKB += res.sizeKB;
        const img = document.createElement("img");
        img.src = res.dataUrl;
        img.alt = "待上传预览";
        grid.appendChild(img);
      }
      document.getElementById("up-preview-meta").textContent = `已选 ${draftUploadFiles.length} 张 · 压缩后共约 ${totalKB} KB`;
      document.getElementById("up-preview").hidden = false;
    } catch (err) {
      showToast(err.message || "图片处理失败", true);
    }
  }
  upFileInput?.addEventListener("change", () => applyUpFiles(upFileInput.files));
  setupDropzone(upDropzone, applyUpFiles);

  document.getElementById("upload-photo-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!draftUploadFiles.length) {
      showToast("请先挑选或拖入至少一张照片", true);
      return;
    }
    const baseCaption = document.getElementById("up-caption").value.trim() || "星夜碎片";
    const date = document.getElementById("up-date").value.trim();
    const submitBtn = document.getElementById("up-submit-btn");
    const progressEl = document.getElementById("up-progress");
    if (submitBtn) submitBtn.disabled = true;

    let cloudFailMsg = "";
    if (cloud && cloud.isOnline()) {
      try {
        for (let i = 0; i < draftUploadFiles.length; i++) {
          if (progressEl) {
            progressEl.hidden = false;
            progressEl.textContent = `正在上传 ${i + 1} / ${draftUploadFiles.length}…`;
          }
          const caption = draftUploadFiles.length > 1 ? `${baseCaption} (${i + 1}/${draftUploadFiles.length})` : baseCaption;
          await cloud.addPhoto({ src: draftUploadFiles[i].dataUrl, caption, date });
        }
        closeModal(uploadModal);
        showToast(`已将 ${draftUploadFiles.length} 张照片同步到云端相册 ✦`);
        if (submitBtn) submitBtn.disabled = false;
        return;
      } catch (err) {
        console.warn("[SITE_CLOUD write failed]", err);
        cloudFailMsg = getCloudFailPrefix(err);
      }
    }

    let ok = true;
    for (let i = 0; i < draftUploadFiles.length; i++) {
      const caption = draftUploadFiles.length > 1 ? `${baseCaption} (${i + 1}/${draftUploadFiles.length})` : baseCaption;
      if (!store.addPhoto({ src: draftUploadFiles[i].dataUrl, caption, date }, onStorageQuotaError)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      baseSite = store.getMergedSite();
      closeModal(uploadModal);
      renderAlbum(true);
      showToast((cloudFailMsg || "当前离线，") + "照片已保存在本机相册 ✦", Boolean(cloudFailMsg));
    }
    if (progressEl) progressEl.hidden = true;
    if (submitBtn) submitBtn.disabled = false;
  });

  function setupDropzone(zone, onFiles) {
    if (!zone) return;
    ["dragenter", "dragover"].forEach((evt) => {
      zone.addEventListener(evt, (e) => {
        e.preventDefault();
        zone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      zone.addEventListener(evt, (e) => {
        e.preventDefault();
        zone.classList.remove("dragover");
      });
    });
    zone.addEventListener("drop", (e) => {
      const fs = e.dataTransfer && e.dataTransfer.files;
      if (fs && fs.length) onFiles(fs);
    });
  }

  /* 记录足迹弹窗 */
  document.getElementById("open-footprint-btn")?.addEventListener("click", () => {
    document.getElementById("footprint-form")?.reset();
    const d = new Date();
    document.getElementById("fp-date").value = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}`;
    footprintModal.hidden = false;
    updateScrollLock();
    document.getElementById("fp-place").focus();
  });
  document.getElementById("footprint-close")?.addEventListener("click", () => closeModal(footprintModal));
  document.getElementById("fp-cancel")?.addEventListener("click", () => closeModal(footprintModal));

  document.getElementById("footprint-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const date = document.getElementById("fp-date").value.trim();
    const place = document.getElementById("fp-place").value.trim();
    const note = document.getElementById("fp-note").value.trim();
    if (!date || !place || !note) return;

    const btn = e.target.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;

    if (cloud && cloud.isOnline()) {
      try {
        await cloud.addFootprint({ date, place, note });
        closeModal(footprintModal);
        showToast("新足迹已同步到云端时间线 ☆");
        if (btn) btn.disabled = false;
        return;
      } catch (err) {
        console.warn("[SITE_CLOUD write failed]", err);
        showToast(getCloudFailPrefix(err) + "请稍后再试", true);
        if (btn) btn.disabled = false;
        return;
      }
    }
    showToast("当前离线，足迹需要连接云端后才能同步哦", true);
    if (btn) btn.disabled = false;
  });

  /* 星夜许愿瓶弹窗 */
  const wishColorPicker = document.getElementById("wish-color-picker");
  wishColorPicker?.querySelectorAll(".emoji-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      wishColorPicker.querySelectorAll(".emoji-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedWishColor = btn.dataset.color || "cyan";
    });
  });

  document.getElementById("open-wish-btn")?.addEventListener("click", () => {
    document.getElementById("wish-form")?.reset();
    wishModal.hidden = false;
    updateScrollLock();
    document.getElementById("wish-author").focus();
  });
  document.getElementById("wish-close")?.addEventListener("click", () => closeModal(wishModal));
  document.getElementById("wish-cancel")?.addEventListener("click", () => closeModal(wishModal));

  document.getElementById("wish-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const author = document.getElementById("wish-author").value.trim();
    const text = document.getElementById("wish-text").value.trim();
    if (!author || !text) return;

    const btn = e.target.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;

    if (cloud && cloud.isOnline()) {
      try {
        await cloud.addWish({ author, text, color: selectedWishColor, date: todayISO() });
        closeModal(wishModal);
        showToast("许愿星已升空，所有设备实时可见 ✨");
        if (btn) btn.disabled = false;
        return;
      } catch (err) {
        console.warn("[SITE_CLOUD write failed]", err);
        showToast(getCloudFailPrefix(err) + "请稍后再试", true);
        if (btn) btn.disabled = false;
        return;
      }
    }
    showToast("当前离线，许愿星需要连接云端后放飞哦", true);
    if (btn) btn.disabled = false;
  });

  /* 留言板提交 & GitHub Issue 联动 */
  const gbBadgePicker = document.getElementById("gb-badge-picker");
  gbBadgePicker?.querySelectorAll(".emoji-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      gbBadgePicker.querySelectorAll(".emoji-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedBadge = btn.dataset.emoji || "🌙";
    });
  });

  document.getElementById("guestbook-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const author = document.getElementById("gb-author").value.trim();
    const textEl = document.getElementById("gb-text");
    const text = textEl.value.trim();
    if (!author || !text) return;

    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const entry = {
      id: "gb-" + Date.now(),
      author,
      badge: selectedBadge,
      date: todayISO(),
      text,
      likes: 0,
      replies: []
    };

    let cloudFailMsg = "";
    if (cloud && cloud.isOnline()) {
      try {
        await cloud.addGuestbook(entry);
        textEl.value = "";
        showToast("已发布到星夜云端，所有设备实时可见 ☆");
        if (submitBtn) submitBtn.disabled = false;
        return;
      } catch (err) {
        console.warn("[SITE_CLOUD write failed]", err);
        cloudFailMsg = getCloudFailPrefix(err);
      }
    }

    if (store.addGuestbook(entry, onStorageQuotaError)) {
      baseSite = store.getMergedSite();
      textEl.value = "";
      renderGuestbook(true);
      showToast((cloudFailMsg || "当前未连上云端，") + "已暂存到本机浏览器 ☆", Boolean(cloudFailMsg));
    }
    if (submitBtn) submitBtn.disabled = false;
  });

  document.getElementById("gb-github-btn")?.addEventListener("click", () => {
    const author = document.getElementById("gb-author").value.trim() || "旅人";
    const text = document.getElementById("gb-text").value.trim() || "到此一游，留下一颗星星 ☆";
    const title = encodeURIComponent(`[留言] ${author}：${text.slice(0, 24)}`);
    const body = encodeURIComponent(text);
    const url = `https://github.com/${GITHUB_REPO}/issues/new?labels=guestbook&title=${title}&body=${body}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });

  /* 站长工作台 */
  function fillAdminForm() {
    const view = getViewData();
    const p = view.profile || {};
    const n = view.now || {};
    document.getElementById("ad-name").value = p.name || "";
    document.getElementById("ad-en").value = p.enName || "";
    document.getElementById("ad-tagline").value = p.tagline || "";
    document.getElementById("ad-subtitle").value = p.subtitle || "";
    document.getElementById("ad-bio").value = p.bio || "";
    document.getElementById("ad-loc").value = n.location || "";
    document.getElementById("ad-listen").value = n.listening || "";
    document.getElementById("ad-read").value = n.reading || "";
    document.getElementById("ad-watch").value = n.watching || "";
    document.getElementById("ad-learn").value = n.learning || "";
    const adminCb = document.getElementById("ad-admin-mode");
    if (adminCb) adminCb.checked = isAdmin();
  }

  document.getElementById("open-admin-btn")?.addEventListener("click", () => {
    fillAdminForm();
    adminModal.hidden = false;
    updateScrollLock();
  });
  document.getElementById("admin-close")?.addEventListener("click", () => closeModal(adminModal));

  document.getElementById("ad-admin-mode")?.addEventListener("change", (e) => {
    store.setAdminMode(e.target.checked);
    refreshAll(true);
    showToast(e.target.checked ? "已开启站长管理模式（可跨设备管理所有云端内容）" : "已关闭站长管理模式");
  });

  document.getElementById("admin-profile-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const profilePatch = {
      name: document.getElementById("ad-name").value.trim() || "山海",
      enName: document.getElementById("ad-en").value.trim() || "Shanhai",
      tagline: document.getElementById("ad-tagline").value.trim() || "把每一天，都写成星星 ☆",
      subtitle: document.getElementById("ad-subtitle").value.trim(),
      bio: document.getElementById("ad-bio").value.trim()
    };
    const nowPatch = {
      location: document.getElementById("ad-loc").value.trim(),
      listening: document.getElementById("ad-listen").value.trim(),
      reading: document.getElementById("ad-read").value.trim(),
      watching: document.getElementById("ad-watch").value.trim(),
      learning: document.getElementById("ad-learn").value.trim()
    };

    store.saveProfileAndNow(profilePatch, nowPatch, onStorageQuotaError);
    baseSite = store.getMergedSite();

    if (cloud && cloud.isOnline()) {
      try {
        await cloud.saveMeta(profilePatch, nowPatch);
        renderProfile();
        renderNow();
        showToast("个人资料与此刻状态已同步到云端 ✦");
        return;
      } catch (err) {
        console.warn("[SITE_CLOUD write failed]", err);
        renderProfile();
        renderNow();
        showToast(getCloudFailPrefix(err) + "已保存在本机 ✦", true);
        return;
      }
    }

    renderProfile();
    renderNow();
    showToast("个人资料与此刻状态已保存在本机 ✦");
  });

  document.getElementById("ad-avatar-file")?.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    store.compressImageToBudget(file, 256, 45, { square: true })
      .then(async (res) => {
        store.saveProfileAndNow({ avatar: res.dataUrl }, {}, onStorageQuotaError);
        baseSite = store.getMergedSite();
        if (cloud && cloud.isOnline()) {
          try {
            await cloud.saveAvatar(res.dataUrl);
            showToast(`新头像已云端同步（约 ${res.sizeKB} KB）✦`);
            return;
          } catch (err) {
            console.warn("[SITE_CLOUD write failed]", err);
          }
        }
        renderProfile();
        showToast("头像已保存在本机预览");
      })
      .catch((err) => showToast(err.message || "头像处理失败", true));
    e.target.value = "";
  });

  document.getElementById("ad-avatar-reset")?.addEventListener("click", async () => {
    store.saveProfileAndNow({ avatar: DEFAULT_AVATAR }, {}, onStorageQuotaError);
    baseSite = store.getMergedSite();
    if (cloud && cloud.isOnline()) {
      try {
        await cloud.saveAvatar(DEFAULT_AVATAR);
        showToast("已恢复默认头像并同步云端");
        return;
      } catch (_) {}
    }
    renderProfile();
    showToast("已恢复默认头像");
  });

  document.getElementById("ad-hero-file")?.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    store.compressImageToBudget(file, 1440, 420)
      .then(async (res) => {
        if (cloud && cloud.isOnline()) {
          try {
            store.setCustomHero("", onStorageQuotaError);
            baseSite = store.getMergedSite();
            await cloud.saveHeroBg(res.dataUrl);
            showToast(`首屏壁纸已云端同步（约 ${res.sizeKB} KB）✦`);
            return;
          } catch (err) {
            console.warn("[SITE_CLOUD write failed]", err);
          }
        }
        if (store.setCustomHero(res.dataUrl, onStorageQuotaError)) {
          baseSite = store.getMergedSite();
          renderProfile();
          showToast("已在本机临时更换首屏壁纸");
        }
      })
      .catch((err) => showToast(err.message || "壁纸处理失败", true));
    e.target.value = "";
  });

  document.getElementById("ad-hero-reset")?.addEventListener("click", async () => {
    store.setCustomHero("", onStorageQuotaError);
    baseSite = store.getMergedSite();
    if (cloud && cloud.isOnline()) {
      try {
        await cloud.saveHeroBg("");
        showToast("已恢复默认暗夜少女壁纸并同步云端");
        return;
      } catch (_) {}
    }
    renderProfile();
    showToast("已恢复默认暗夜少女壁纸");
  });

  document.getElementById("ad-export-js")?.addEventListener("click", () => {
    store.exportDataJs();
    showToast("已下载 data.js，覆盖仓库 js/data.js 即可更新静态兜底");
  });

  document.getElementById("ad-export-json")?.addEventListener("click", () => {
    store.exportBackupJson();
    showToast("已导出本地数据备份 JSON");
  });

  document.getElementById("ad-import-json")?.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        store.importBackupJson(String(reader.result || ""), onStorageQuotaError);
        baseSite = store.getMergedSite();
        refreshAll(true);
        fillAdminForm();
        showToast("已导入备份并恢复内容 ✦");
      } catch (err) {
        showToast(err.message || "备份解析失败", true);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  document.getElementById("ad-reset-all")?.addEventListener("click", () => {
    store.resetAll();
    baseSite = store.getMergedSite();
    refreshAll(true);
    fillAdminForm();
    showToast("已清空本机缓存修改，云端内容保持不变");
  });

  /* 相册灯箱 */
  function updateLightboxView() {
    const photos = getViewData().photos;
    if (!photos.length) return;
    activePhotoIndex = (activePhotoIndex + photos.length) % photos.length;
    const current = photos[activePhotoIndex];
    const img = document.getElementById("lightbox-img");
    const text = document.getElementById("lightbox-text");
    const counter = document.getElementById("lightbox-counter");
    const likeBtn = document.getElementById("lightbox-like");
    if (img) {
      img.src = current.src;
      img.alt = current.caption || "";
    }
    if (text) text.textContent = [current.date, current.caption].filter(Boolean).join(" · ");
    if (counter) counter.textContent = `${activePhotoIndex + 1} / ${photos.length}`;
    if (likeBtn) {
      likeBtn.hidden = !current.isCloud;
      likeBtn.classList.toggle("liked", Boolean(current.likedByMe));
      likeBtn.textContent = `♥ ${current.likes || 0}`;
    }
  }

  function openLightbox(index) {
    if (!lightboxModal) return;
    activePhotoIndex = index;
    updateLightboxView();
    lightboxModal.hidden = false;
    updateScrollLock();
    document.getElementById("lightbox-close")?.focus();
  }

  document.getElementById("lightbox-like")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const photos = getViewData().photos;
    const current = photos[activePhotoIndex];
    if (!current || !current.isCloud || !cloud) return;
    const nextLiked = !current.likedByMe;
    setMapFlag(PHOTO_LIKES_KEY, current.id, nextLiked);
    cloud.toggleLikePhoto(current.id, nextLiked ? 1 : -1).catch(() => {
      setMapFlag(PHOTO_LIKES_KEY, current.id, !nextLiked);
      updateLightboxView();
      showToast("点赞同步失败，请稍后重试", true);
    });
  });

  document.getElementById("lightbox-close")?.addEventListener("click", () => closeModal(lightboxModal));
  document.getElementById("lightbox-prev")?.addEventListener("click", (e) => {
    e.stopPropagation();
    activePhotoIndex -= 1;
    updateLightboxView();
  });
  document.getElementById("lightbox-next")?.addEventListener("click", (e) => {
    e.stopPropagation();
    activePhotoIndex += 1;
    updateLightboxView();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const openModal = allModals.find((m) => !m.hidden);
      if (openModal) closeModal(openModal);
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

  /* 搜索框 */
  document.getElementById("diary-search")?.addEventListener("input", (e) => {
    searchQuery = e.target.value || "";
    renderPosts(true);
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
            if (entry.isIntersecting) setActive(entry.target.id);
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
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const tx = (-nx * 20).toFixed(2);
      const ty = (-ny * 16).toFixed(2);
      bgWrap.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(1.035)`;
    });

    hero.addEventListener("pointerleave", () => {
      bgWrap.style.transform = "translate3d(0, 0, 0) scale(1.02)";
    });
  }

  document.getElementById("back-to-top")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  function refreshAll(immediateVisible) {
    renderProfile();
    renderNow();
    renderDiaryTags();
    renderPosts(immediateVisible);
    renderHeatmap();
    renderAlbum(immediateVisible);
    renderFootprints(immediateVisible);
    renderWishes(immediateVisible);
    renderGuestbook(immediateVisible);
  }

  refreshAll(false);
  setupObservers();
  setupParallax();
  fetchGithubGuestbook();
  startDanmakuLoop();

  // 启动 Firebase 云端实时同步
  if (cloud) {
    cloud.startRealtime({
      onStatusChange: (s) => {
        updateCloudPill(s);
        if (s === "online") cloud.recordVisitOnce();
      },
      onGuestbook: (items) => {
        const prevLen = cloudGuestbook.length;
        const newest = items[0];
        cloudGuestbook = items;
        renderGuestbook(true);
        if (hasInitialCloudGuestbook && items.length > prevLen && newest) {
          shootDanmaku(newest, true);
        }
        hasInitialCloudGuestbook = true;
      },
      onPosts: (items) => {
        cloudPosts = items;
        renderDiaryTags();
        renderPosts(true);
        renderHeatmap();
        if (postModal && !postModal.hidden && currentOpenedPostId) {
          const updated = getViewData().posts.find((p) => p.id === currentOpenedPostId);
          if (updated) renderOpenedPostModal(updated);
        }
      },
      onPhotos: (items) => {
        cloudPhotos = items;
        renderAlbum(true);
        if (lightboxModal && !lightboxModal.hidden) updateLightboxView();
      },
      onMeta: (data) => {
        cloudMeta = data;
        renderProfile();
        renderNow();
        renderFootprints(true);
        renderWishes(true);
      }
    });
  } else {
    updateCloudPill("offline");
  }
})();
