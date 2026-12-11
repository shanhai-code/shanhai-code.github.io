/* Firebase Firestore 云端实时同步层（支持断网/未开代理优雅降级至本地模式） */
(function () {
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDnuVXObL7YeT20pfKJQDKyjnl4ncHU5bk",
    authDomain: "shanhai-site.firebaseapp.com",
    projectId: "shanhai-site",
    storageBucket: "shanhai-site.firebasestorage.app",
    messagingSenderId: "762797973651",
    appId: "1:762797973651:web:0dce6d8491bc0fc1a06d66",
    measurementId: "G-FX5JYKQXFL"
  };

  const CLIENT_ID_KEY = "shanhai_client_id";
  const MAX_DOC_BYTES = 900 * 1024;
  const OP_TIMEOUT_MS = 15000;

  let db = null;
  let status = "connecting"; // 'connecting' | 'online' | 'offline'
  let lastError = null;
  let statusListener = null;
  let unsubscribers = [];
  let connectTimer = null;

  function getClientId() {
    try {
      let id = localStorage.getItem(CLIENT_ID_KEY);
      if (!id) {
        id = "c_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        localStorage.setItem(CLIENT_ID_KEY, id);
      }
      return id;
    } catch (_) {
      return "c_ephemeral_" + Math.random().toString(36).slice(2, 8);
    }
  }

  function setStatus(next) {
    if (status === next) return;
    status = next;
    if (typeof statusListener === "function") {
      try {
        statusListener(status);
      } catch (_) {}
    }
  }

  function isOnline() {
    return status === "online" && Boolean(db);
  }

  function withTimeout(promise, ms) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("CLOUD_TIMEOUT")), ms || OP_TIMEOUT_MS);
      promise.then(
        (val) => {
          clearTimeout(t);
          resolve(val);
        },
        (err) => {
          clearTimeout(t);
          reject(err);
        }
      );
    });
  }

  function checkDocSize(obj) {
    const size = new Blob([JSON.stringify(obj)]).size;
    if (size > MAX_DOC_BYTES) {
      throw new Error("图片或内容体积过大，请换一张更小的图片再试");
    }
  }

  function initDb() {
    if (db) return db;
    if (typeof firebase === "undefined" || typeof firebase.firestore !== "function") {
      setStatus("offline");
      return null;
    }
    try {
      if (!firebase.apps || firebase.apps.length === 0) {
        firebase.initializeApp(FIREBASE_CONFIG);
      }
      db = firebase.firestore();
      try {
        db.settings({ experimentalAutoDetectLongPolling: true });
      } catch (_) {}
      return db;
    } catch (_) {
      setStatus("offline");
      return null;
    }
  }

  function startRealtime(callbacks) {
    const cb = callbacks || {};
    statusListener = typeof cb.onStatusChange === "function" ? cb.onStatusChange : null;

    const database = initDb();
    if (!database) {
      setStatus("offline");
      return;
    }

    setStatus("connecting");
    if (statusListener) statusListener("connecting");

    unsubscribers.forEach((fn) => {
      try { fn(); } catch (_) {}
    });
    unsubscribers = [];

    if (connectTimer) clearTimeout(connectTimer);
    connectTimer = setTimeout(() => {
      if (status === "connecting") {
        setStatus("offline");
      }
    }, OP_TIMEOUT_MS);

    const markOnline = () => {
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
      setStatus("online");
    };

    const handleErr = (err) => {
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
      lastError = err || null;
      if (err) {
        console.warn("[SITE_CLOUD]", err.code || "", err.message || err);
      }
      setStatus("offline");
    };

    // 1. 留言板实时流
    unsubscribers.push(
      database
        .collection("guestbook")
        .orderBy("createdAt", "desc")
        .limit(100)
        .onSnapshot(
          (snap) => {
            markOnline();
            const items = [];
            snap.forEach((doc) => {
              const d = doc.data() || {};
              items.push({
                id: doc.id,
                author: d.author || "旅人",
                badge: d.badge || "🌙",
                date: d.date || "",
                text: d.text || "",
                likes: typeof d.likes === "number" ? d.likes : 0,
                replies: Array.isArray(d.replies) ? d.replies : [],
                clientId: d.clientId || "",
                createdAt: d.createdAt || 0,
                isCloud: true
              });
            });
            if (typeof cb.onGuestbook === "function") cb.onGuestbook(items);
          },
          handleErr
        )
    );

    // 2. 日记实时流
    unsubscribers.push(
      database
        .collection("posts")
        .orderBy("createdAt", "desc")
        .limit(50)
        .onSnapshot(
          (snap) => {
            markOnline();
            const items = [];
            snap.forEach((doc) => {
              const d = doc.data() || {};
              items.push({
                id: doc.id,
                date: d.date || "",
                title: d.title || "",
                tag: d.tag || "星夜",
                mood: d.mood || "🌠",
                weather: d.weather || "",
                location: d.location || "",
                excerpt: d.excerpt || "",
                content: Array.isArray(d.content) ? d.content : [],
                image: d.image || "",
                clientId: d.clientId || "",
                createdAt: d.createdAt || 0,
                isCloud: true
              });
            });
            if (typeof cb.onPosts === "function") cb.onPosts(items);
          },
          handleErr
        )
    );

    // 3. 相册实时流
    unsubscribers.push(
      database
        .collection("photos")
        .orderBy("createdAt", "desc")
        .limit(50)
        .onSnapshot(
          (snap) => {
            markOnline();
            const items = [];
            snap.forEach((doc) => {
              const d = doc.data() || {};
              items.push({
                id: doc.id,
                src: d.src || "",
                caption: d.caption || "",
                date: d.date || "",
                clientId: d.clientId || "",
                createdAt: d.createdAt || 0,
                isCloud: true
              });
            });
            if (typeof cb.onPhotos === "function") cb.onPhotos(items);
          },
          handleErr
        )
    );

    // 4. 资料与此刻 Now 实时文档
    unsubscribers.push(
      database
        .collection("meta")
        .doc("site")
        .onSnapshot(
          (doc) => {
            markOnline();
            if (typeof cb.onMeta === "function") {
              cb.onMeta(doc.exists ? doc.data() || {} : null);
            }
          },
          handleErr
        )
    );
  }

  function addGuestbook(entry) {
    const database = initDb();
    if (!database) return Promise.reject(new Error("OFFLINE"));
    const payload = {
      author: String(entry.author || "").slice(0, 24),
      badge: String(entry.badge || "🌙").slice(0, 8),
      date: String(entry.date || ""),
      text: String(entry.text || "").slice(0, 500),
      likes: 0,
      replies: [],
      clientId: getClientId(),
      createdAt: Date.now()
    };
    checkDocSize(payload);
    return withTimeout(database.collection("guestbook").add(payload), OP_TIMEOUT_MS);
  }

  function deleteGuestbook(docId) {
    const database = initDb();
    if (!database) return Promise.reject(new Error("OFFLINE"));
    return withTimeout(database.collection("guestbook").doc(docId).delete(), OP_TIMEOUT_MS);
  }

  function toggleLikeGuestbook(docId, delta) {
    const database = initDb();
    if (!database) return Promise.reject(new Error("OFFLINE"));
    return withTimeout(
      database.collection("guestbook").doc(docId).update({
        likes: firebase.firestore.FieldValue.increment(delta)
      }),
      OP_TIMEOUT_MS
    );
  }

  function addReplyGuestbook(docId, reply) {
    const database = initDb();
    if (!database) return Promise.reject(new Error("OFFLINE"));
    const item = {
      author: String(reply.author || "旅人").slice(0, 24),
      date: String(reply.date || ""),
      text: String(reply.text || "").slice(0, 220)
    };
    return withTimeout(
      database.collection("guestbook").doc(docId).update({
        replies: firebase.firestore.FieldValue.arrayUnion(item)
      }),
      OP_TIMEOUT_MS
    );
  }

  function addPost(post) {
    const database = initDb();
    if (!database) return Promise.reject(new Error("OFFLINE"));
    const payload = {
      date: String(post.date || ""),
      title: String(post.title || "").slice(0, 60),
      tag: String(post.tag || "星夜").slice(0, 16),
      mood: String(post.mood || "🌠").slice(0, 8),
      weather: String(post.weather || "").slice(0, 24),
      location: String(post.location || "").slice(0, 32),
      excerpt: String(post.excerpt || "").slice(0, 160),
      content: Array.isArray(post.content) ? post.content : [],
      image: post.image || "",
      clientId: getClientId(),
      createdAt: Date.now()
    };
    checkDocSize(payload);
    return withTimeout(database.collection("posts").add(payload), OP_TIMEOUT_MS);
  }

  function deletePost(docId) {
    const database = initDb();
    if (!database) return Promise.reject(new Error("OFFLINE"));
    return withTimeout(database.collection("posts").doc(docId).delete(), OP_TIMEOUT_MS);
  }

  function addPhoto(photo) {
    const database = initDb();
    if (!database) return Promise.reject(new Error("OFFLINE"));
    const payload = {
      src: String(photo.src || ""),
      caption: String(photo.caption || "").slice(0, 100),
      date: String(photo.date || "").slice(0, 20),
      clientId: getClientId(),
      createdAt: Date.now()
    };
    checkDocSize(payload);
    return withTimeout(database.collection("photos").add(payload), OP_TIMEOUT_MS);
  }

  function deletePhoto(docId) {
    const database = initDb();
    if (!database) return Promise.reject(new Error("OFFLINE"));
    return withTimeout(database.collection("photos").doc(docId).delete(), OP_TIMEOUT_MS);
  }

  function saveMeta(profilePatch, nowPatch) {
    const database = initDb();
    if (!database) return Promise.reject(new Error("OFFLINE"));
    const payload = {
      profileOverride: profilePatch || {},
      nowOverride: nowPatch || {},
      updatedAt: Date.now()
    };
    checkDocSize(payload);
    return withTimeout(
      database.collection("meta").doc("site").set(payload, { merge: true }),
      OP_TIMEOUT_MS
    );
  }

  window.SITE_CLOUD = {
    getClientId,
    isOnline,
    getStatus: () => status,
    getLastError: () => lastError,
    startRealtime,
    addGuestbook,
    deleteGuestbook,
    toggleLikeGuestbook,
    addReplyGuestbook,
    addPost,
    deletePost,
    addPhoto,
    deletePhoto,
    saveMeta
  };
})();
