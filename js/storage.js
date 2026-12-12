/* 本地持久化、图片压缩、数据合并与导出工具 */
(function () {
  const STORAGE_KEY = "shanhai_site_v2";
  const ADMIN_MODE_KEY = "shanhai_admin_mode";

  function isAdminMode() {
    try {
      return localStorage.getItem(ADMIN_MODE_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function setAdminMode(enabled) {
    try {
      if (enabled) localStorage.setItem(ADMIN_MODE_KEY, "1");
      else localStorage.removeItem(ADMIN_MODE_KEY);
      return true;
    } catch (_) {
      return false;
    }
  }

  function defaultState() {
    return {
      profileOverride: {},
      nowOverride: {},
      customPosts: [],
      deletedPostIds: [],
      customPhotos: [],
      deletedPhotoSrcs: [],
      customGuestbook: [],
      guestbookLikes: {},
      guestbookLikedByMe: {},
      guestbookReplies: {},
      deletedGuestbookIds: [],
      customHeroBg: ""
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed || {});
    } catch (_) {
      return defaultState();
    }
  }

  function saveState(state, onQuotaError) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      if (typeof onQuotaError === "function") {
        onQuotaError(err);
      }
      return false;
    }
  }

  function getMergedSite() {
    const base = window.SITE || {};
    const st = loadState();

    const profile = Object.assign({}, base.profile || {}, st.profileOverride || {});
    const now = Object.assign({}, base.now || {}, st.nowOverride || {});

    const deletedPosts = new Set(st.deletedPostIds || []);
    const customPosts = (st.customPosts || []).map((p) => Object.assign({}, p, { isCustom: true }));
    const basePosts = (base.posts || []).filter((p) => !deletedPosts.has(p.id));
    const posts = [...customPosts, ...basePosts];

    const deletedPhotos = new Set(st.deletedPhotoSrcs || []);
    const customPhotos = (st.customPhotos || []).map((ph) => Object.assign({}, ph, { isCustom: true }));
    const basePhotos = (base.photos || []).filter((ph) => !deletedPhotos.has(ph.src));
    const photos = [...customPhotos, ...basePhotos];

    const deletedGb = new Set(st.deletedGuestbookIds || []);
    const customGb = (st.customGuestbook || []).map((g) => Object.assign({}, g, { isCustom: true }));
    const baseGb = (base.guestbook || []).filter((g) => !deletedGb.has(g.id));
    const guestbook = [...customGb, ...baseGb].map((g) => {
      const extraLikes = typeof st.guestbookLikes[g.id] === "number" ? st.guestbookLikes[g.id] : g.likes || 0;
      const extraReplies = Array.isArray(st.guestbookReplies[g.id]) ? st.guestbookReplies[g.id] : [];
      return Object.assign({}, g, {
        likes: extraLikes,
        likedByMe: Boolean(st.guestbookLikedByMe && st.guestbookLikedByMe[g.id]),
        replies: [...(g.replies || []), ...extraReplies]
      });
    });

    return {
      profile,
      now,
      posts,
      photos,
      footprints: Array.isArray(base.footprints) ? base.footprints : [],
      guestbook,
      links: Array.isArray(base.links) ? base.links : [],
      customHeroBg: st.customHeroBg || ""
    };
  }

  function compressImageFile(file, maxSide, quality) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("请选择图片文件"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("读取图片失败"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("解析图片失败"));
        img.onload = () => {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          const maxDim = Math.max(w, h);
          const scale = maxDim > maxSide ? maxSide / maxDim : 1;
          const nw = Math.max(1, Math.round(w * scale));
          const nh = Math.max(1, Math.round(h * scale));

          const canvas = document.createElement("canvas");
          canvas.width = nw;
          canvas.height = nh;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, nw, nh);

          const dataUrl = canvas.toDataURL("image/jpeg", quality || 0.78);
          const sizeKB = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
          resolve({ dataUrl, sizeKB, width: nw, height: nh });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function compressImageToBudget(file, maxSide, maxKB, options) {
    const opts = options || {};
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("请选择图片文件"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("读取图片失败"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("解析图片失败"));
        img.onload = () => {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          let sx = 0, sy = 0, sw = w, sh = h;
          if (opts.square) {
            const side = Math.min(w, h);
            sx = Math.floor((w - side) / 2);
            sy = Math.floor((h - side) / 2);
            sw = side;
            sh = side;
          }

          let curMaxSide = maxSide || 1200;
          const qualities = [0.78, 0.68, 0.58, 0.48, 0.38];
          let best = null;

          for (let attempt = 0; attempt < qualities.length; attempt++) {
            const q = qualities[attempt];
            let nw, nh;
            if (opts.square) {
              nw = Math.min(sw, curMaxSide);
              nh = nw;
            } else {
              const maxDim = Math.max(sw, sh);
              const scale = maxDim > curMaxSide ? curMaxSide / maxDim : 1;
              nw = Math.max(1, Math.round(sw * scale));
              nh = Math.max(1, Math.round(sh * scale));
            }

            const canvas = document.createElement("canvas");
            canvas.width = nw;
            canvas.height = nh;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, nw, nh);

            const dataUrl = canvas.toDataURL("image/jpeg", q);
            const sizeKB = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
            best = { dataUrl, sizeKB, width: nw, height: nh };
            if (!maxKB || sizeKB <= maxKB) break;
            if (!opts.square && attempt >= 1) {
              curMaxSide = Math.max(320, Math.round(curMaxSide * 0.8));
            }
          }
          resolve(best);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function addPost(post, onQuotaError) {
    const st = loadState();
    st.customPosts.unshift(post);
    return saveState(st, onQuotaError);
  }

  function deletePost(id, isCustom, onQuotaError) {
    const st = loadState();
    if (isCustom) {
      st.customPosts = st.customPosts.filter((p) => p.id !== id);
    } else if (!st.deletedPostIds.includes(id)) {
      st.deletedPostIds.push(id);
    }
    return saveState(st, onQuotaError);
  }

  function addPhoto(photo, onQuotaError) {
    const st = loadState();
    st.customPhotos.unshift(photo);
    return saveState(st, onQuotaError);
  }

  function deletePhoto(src, isCustom, onQuotaError) {
    const st = loadState();
    if (isCustom) {
      st.customPhotos = st.customPhotos.filter((ph) => ph.src !== src);
    } else if (!st.deletedPhotoSrcs.includes(src)) {
      st.deletedPhotoSrcs.push(src);
    }
    return saveState(st, onQuotaError);
  }

  function addGuestbook(entry, onQuotaError) {
    const st = loadState();
    st.customGuestbook.unshift(entry);
    return saveState(st, onQuotaError);
  }

  function deleteGuestbook(id, isCustom, onQuotaError) {
    const st = loadState();
    if (isCustom) {
      st.customGuestbook = st.customGuestbook.filter((g) => g.id !== id);
    } else if (!st.deletedGuestbookIds.includes(id)) {
      st.deletedGuestbookIds.push(id);
    }
    return saveState(st, onQuotaError);
  }

  function toggleLikeGuestbook(id, baseLikes, onQuotaError) {
    const st = loadState();
    const already = Boolean(st.guestbookLikedByMe[id]);
    const current = typeof st.guestbookLikes[id] === "number" ? st.guestbookLikes[id] : baseLikes || 0;
    st.guestbookLikedByMe[id] = !already;
    st.guestbookLikes[id] = Math.max(0, current + (already ? -1 : 1));
    saveState(st, onQuotaError);
    return { liked: !already, likes: st.guestbookLikes[id] };
  }

  function addReplyGuestbook(id, reply, onQuotaError) {
    const st = loadState();
    if (!Array.isArray(st.guestbookReplies[id])) st.guestbookReplies[id] = [];
    st.guestbookReplies[id].push(reply);
    return saveState(st, onQuotaError);
  }

  function saveProfileAndNow(profilePatch, nowPatch, onQuotaError) {
    const st = loadState();
    st.profileOverride = Object.assign({}, st.profileOverride || {}, profilePatch || {});
    st.nowOverride = Object.assign({}, st.nowOverride || {}, nowPatch || {});
    return saveState(st, onQuotaError);
  }

  function setCustomHero(dataUrl, onQuotaError) {
    const st = loadState();
    st.customHeroBg = dataUrl || "";
    return saveState(st, onQuotaError);
  }

  function triggerDownload(filename, text, mimeType) {
    const blob = new Blob([text], { type: mimeType || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportDataJs() {
    const merged = getMergedSite();
    const cleanSite = {
      profile: merged.profile,
      now: merged.now,
      posts: merged.posts.map((p) => {
        const copy = Object.assign({}, p);
        delete copy.isCustom;
        return copy;
      }),
      photos: merged.photos.map((ph) => {
        const copy = Object.assign({}, ph);
        delete copy.isCustom;
        return copy;
      }),
      footprints: merged.footprints,
      guestbook: merged.guestbook.map((g) => {
        const copy = Object.assign({}, g);
        delete copy.isCustom;
        delete copy.likedByMe;
        return copy;
      }),
      links: merged.links
    };
    const code = "// 由站长工作台导出，直接覆盖仓库 js/data.js 即可永久上线\nwindow.SITE = " + JSON.stringify(cleanSite, null, 2) + ";\n";
    triggerDownload("data.js", code, "application/javascript;charset=utf-8");
  }

  function exportBackupJson() {
    const st = loadState();
    triggerDownload("shanhai-backup.json", JSON.stringify(st, null, 2), "application/json;charset=utf-8");
  }

  function importBackupJson(jsonText, onQuotaError) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object") {
      throw new Error("备份文件格式不正确");
    }
    const next = Object.assign(defaultState(), parsed);
    return saveState(next, onQuotaError);
  }

  function resetAll() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (_) {
      return false;
    }
  }

  window.SITE_STORE = {
    getMergedSite,
    compressImageFile,
    compressImageToBudget,
    isAdminMode,
    setAdminMode,
    addPost,
    deletePost,
    addPhoto,
    deletePhoto,
    addGuestbook,
    deleteGuestbook,
    toggleLikeGuestbook,
    addReplyGuestbook,
    saveProfileAndNow,
    setCustomHero,
    exportDataJs,
    exportBackupJson,
    importBackupJson,
    resetAll
  };
})();
