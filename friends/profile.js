document.addEventListener("DOMContentLoaded", () => {
  const KEYS = {
    AUTH_ROLE: "vk_auth_role_v1",
    GUEST_NAME: "vk_guest_name_v1",
    AVATAR: "skalozub_custom_avatar_v1",
    THEME: "vk_theme_v1",
    LIKES: "vk_likes_v1",
    COMMENTS: "vk_comments_v1",
    BLACKLIST: "vk_blacklist_v1"
  };

  // Определяем текущего персонажа по имени файла (famusov.html -> famusov)
  const pageSlug = window.location.pathname.split("/").pop().replace(".html", "");

  // 1. Авторизация (Скалозуб / Гость)
  let authRole = "guest";
  let guestName = "Гость";
  try {
    authRole = localStorage.getItem(KEYS.AUTH_ROLE) || "guest";
    guestName = localStorage.getItem(KEYS.GUEST_NAME) || "Гость";
  } catch (e) {}

  const isOwner = authRole === "skalozub";
  const headerUserName = document.querySelector(".vk-user-mini");
  const headerMiniAvatar = document.querySelector(".vk-avatar-mini");
  const headerRight = document.querySelector(".vk-header-right");

  if (headerUserName && headerMiniAvatar) {
    if (isOwner) {
      headerUserName.textContent = "Сергей Скалозуб";
      headerMiniAvatar.textContent = "СС";
    } else {
      headerUserName.textContent = guestName;
      headerMiniAvatar.textContent = guestName.slice(0, 2).toUpperCase();
      headerMiniAvatar.style.backgroundColor = "#3a86ff";
      headerMiniAvatar.style.color = "#fff";
    }
  }

  // Добавляем кнопку темы и кнопку выхода в шапку, если их нет
  if (headerRight && !document.getElementById("themeToggleBtn")) {
    const themeBtn = document.createElement("button");
    themeBtn.className = "theme-toggle-btn";
    themeBtn.id = "themeToggleBtn";
    themeBtn.title = "Переключить тему";
    headerRight.prepend(themeBtn);

    const authLink = document.createElement("a");
    authLink.href = "../login.html";
    authLink.className = "btn btn-secondary btn-sm";
    authLink.textContent = isOwner ? "Выйти" : "Войти";
    headerRight.appendChild(authLink);
  }

  // 2. Тёмная тема
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  if (themeToggleBtn) {
    const syncThemeIcon = () => {
      themeToggleBtn.textContent = document.documentElement.classList.contains("dark-theme") ? "☀️" : "🌙";
    };
    syncThemeIcon();

    themeToggleBtn.addEventListener("click", () => {
      document.documentElement.classList.add("theme-animating");
      const isDark = document.documentElement.classList.toggle("dark-theme");
      syncThemeIcon();
      try { localStorage.setItem(KEYS.THEME, isDark ? "dark" : "light"); } catch (e) {}
      setTimeout(() => document.documentElement.classList.remove("theme-animating"), 250);
    });
  }

  // 3. Аватарки (с учётом вложенности папки friends/)
  const AVATAR_FILES = {
    skalozub: "../avatars/skalozub.jpg",
    famusov: "../avatars/famusov.jpg",
    sofia: "../avatars/sofia.jpg",
    liza: "../avatars/liza.jpg",
    repetilov: "../avatars/repetilov.jpg",
    khlestova: "../avatars/khlestova.jpg",
    chatsky: "../avatars/chatsky.jpg"
  };

  function applyAvatar(selector, url) {
    document.querySelectorAll(selector).forEach((el) => {
      el.style.backgroundImage = `url(${url})`;
      el.classList.add("has-photo");
    });
  }

  let localSkalozubUrl = null;
  try {
    localSkalozubUrl = localStorage.getItem(KEYS.AVATAR);
    if (localSkalozubUrl) {
      applyAvatar(".av-skalozub", localSkalozubUrl);
      if (isOwner && headerMiniAvatar) applyAvatar(".vk-avatar-mini", localSkalozubUrl);
    }
  } catch (e) {}

  Object.entries(AVATAR_FILES).forEach(([key, src]) => {
    const img = new Image();
    img.onload = () => {
      if (key === "skalozub") {
        if (!localSkalozubUrl) {
          applyAvatar(".av-skalozub", src);
          if (isOwner && headerMiniAvatar) applyAvatar(".vk-avatar-mini", src);
        }
      } else {
        applyAvatar(`.av-${key}`, src);
      }
    };
    img.src = src;
  });

  // 4. Перевод «Мессенджера» и «Написать» на единый messenger.html
  const sidebarChat = document.getElementById("openChatSidebar");
  if (sidebarChat) sidebarChat.href = "../messenger.html";

  const openChatBtn = document.getElementById("openChatBtn");
  if (openChatBtn && pageSlug) {
    openChatBtn.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = `../messenger.html?peer=${encodeURIComponent(pageSlug)}`;
    });
  }

  // 5. Плашка ЧС на странице Чацкого (показываем только если он реально в ЧС у Скалозуба)
  const blBanner = document.querySelector(".blacklist-banner");
  if (blBanner) {
    let blacklistState = { chatsky: true };
    try {
      const savedBL = JSON.parse(localStorage.getItem(KEYS.BLACKLIST));
      if (savedBL && typeof savedBL === "object") blacklistState = savedBL;
    } catch (e) {}
    if (!isOwner || !blacklistState[pageSlug]) {
      blBanner.classList.add("hidden");
    }
  }

  // 6. Кнопка «Подробнее ▾»
  const toggleDetailsBtn = document.getElementById("toggleDetailsBtn");
  const profileDetails = document.getElementById("profileDetails");
  if (toggleDetailsBtn && profileDetails) {
    toggleDetailsBtn.addEventListener("click", () => {
      const isHidden = profileDetails.classList.toggle("hidden");
      toggleDetailsBtn.textContent = isHidden ? "Подробнее ▾" : "Скрыть ▴";
    });
  }

  // 7. Лайки и комментарии на стене друга
  const postsContainer = document.getElementById("postsContainer");
  if (!postsContainer) return;

  function loadStorageObj(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  let savedLikes = loadStorageObj(KEYS.LIKES, {});
  let savedComments = loadStorageObj(KEYS.COMMENTS, {});

  function appendCommentDOM(list, text, authorName, isSkalozubAuthor, dateStr) {
    const commentEl = document.createElement("div");
    commentEl.className = "comment";
    const initials = isSkalozubAuthor ? "СС" : authorName.slice(0, 2).toUpperCase();
    commentEl.innerHTML = `
      <div class="comment-avatar ${isSkalozubAuthor ? "av-skalozub" : "av-sofia"}"></div>
      <div class="comment-body">
        <span class="comment-author"></span>
        <span class="comment-text"></span>
        <div class="comment-date"></div>
      </div>
    `;
    const av = commentEl.querySelector(".comment-avatar");
    av.textContent = initials;
    commentEl.querySelector(".comment-author").textContent = authorName;
    commentEl.querySelector(".comment-text").textContent = text;
    commentEl.querySelector(".comment-date").textContent = dateStr;

    if (isSkalozubAuthor) {
      const activeUrl = localSkalozubUrl || AVATAR_FILES.skalozub;
      const test = new Image();
      test.onload = () => {
        av.style.backgroundImage = `url(${activeUrl})`;
        av.classList.add("has-photo");
      };
      test.src = activeUrl;
    }
    list.appendChild(commentEl);
  }

  document.querySelectorAll(".post-card").forEach((card, idx) => {
    const id = card.dataset.postId || `${pageSlug}-post-${idx}`;
    card.dataset.postId = id;

    if (savedLikes[id]) {
      const btn = card.querySelector(".like-btn");
      btn.dataset.count = savedLikes[id].count;
      btn.querySelector(".count").textContent = savedLikes[id].count;
      btn.classList.toggle("liked", savedLikes[id].liked);
    }
    if (Array.isArray(savedComments[id])) {
      const list = card.querySelector(".comments-list");
      savedComments[id].forEach((c) => appendCommentDOM(list, c.text, c.author || "Гость", c.isSkalozub, c.date));
    }
  });

  function addComment(postCard, input) {
    const text = input.value.trim();
    if (!text) return;
    const id = postCard.dataset.postId;
    const authorName = isOwner ? "Сергей Сергеевич Скалозуб" : guestName;
    appendCommentDOM(postCard.querySelector(".comments-list"), text, authorName, isOwner, "только что");
    input.value = "";
    if (!savedComments[id]) savedComments[id] = [];
    savedComments[id].push({ text, author: authorName, isSkalozub: isOwner, date: "сохранено" });
    try { localStorage.setItem(KEYS.COMMENTS, JSON.stringify(savedComments)); } catch (err) {}
  }

  postsContainer.addEventListener("click", (e) => {
    const likeBtn = e.target.closest(".like-btn");
    if (likeBtn) {
      const id = likeBtn.closest(".post-card").dataset.postId;
      let count = parseInt(likeBtn.dataset.count, 10);
      const isLiked = likeBtn.classList.toggle("liked");
      count = isLiked ? count + 1 : count - 1;
      likeBtn.dataset.count = count;
      likeBtn.querySelector(".count").textContent = count;
      savedLikes[id] = { liked: isLiked, count };
      try { localStorage.setItem(KEYS.LIKES, JSON.stringify(savedLikes)); } catch (err) {}
    }
    const focusBtn = e.target.closest(".comment-focus-btn");
    if (focusBtn) focusBtn.closest(".post-card").querySelector(".comment-input").focus();

    const sendBtn = e.target.closest(".send-comment-btn");
    if (sendBtn) {
      const card = sendBtn.closest(".post-card");
      addComment(card, card.querySelector(".comment-input"));
    }
  });

  postsContainer.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.classList.contains("comment-input")) {
      addComment(e.target.closest(".post-card"), e.target);
    }
  });
});