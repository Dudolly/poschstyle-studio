(() => {
  const STORAGE_CUSTOM = "poschstyle_custom_sessions_v2";
  const STORAGE_ABO = "poschstyle_abo_v2";

  const state = {
    videos: [],
    content: null,
    activeTab: "studio",
    category: "all",
    duration: "all",
    activePlaylistId: null,
    timerInterval: null,
    timerSeconds: 0,
    timerInitial: 0,
    timerRunning: false,
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function extractYouTubeId(url) {
    if (!url) return "";
    const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : "";
  }

  function getCustomSessions() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CUSTOM) || "[]");
    } catch {
      return [];
    }
  }

  function saveCustomSessions(list) {
    try {
      localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(list));
    } catch {
      /* ignore quota errors */
    }
  }

  function allSessions() {
    return [...getCustomSessions(), ...state.videos];
  }

  /* ---------- Navigation ---------- */
  function setTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === "tab-" + tabName);
    });
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      if (btn.classList.contains("nav-btn") || btn.classList.contains("mob-btn")) {
        btn.classList.toggle("active", btn.dataset.tab === tabName);
      }
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindNavigation() {
    document.querySelectorAll("[data-tab]").forEach((el) => {
      el.addEventListener("click", () => setTab(el.dataset.tab));
    });
    document.querySelectorAll("[data-tab-link]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        setTab(el.dataset.tabLink);
      });
    });
  }

  /* ---------- Studio Rendering ---------- */
  function renderWeeklySchedule() {
    const host = document.getElementById("weeklyScheduleGrid");
    if (!host || !state.content) return;
    host.innerHTML = state.content.weeklySchedule
      .map(
        (d) => `
        <button class="schedule-card" data-open-video="${esc(d.videoId)}" type="button">
          <span class="schedule-day">${esc(d.day)} · ${esc(d.label)}</span>
          <span class="schedule-focus">${esc(d.focus)}</span>
          <span class="schedule-note">${esc(d.note)}</span>
        </button>`
      )
      .join("");
    host.querySelectorAll("[data-open-video]").forEach((btn) => {
      btn.addEventListener("click", () => openWorkoutById(btn.dataset.openVideo));
    });
  }

  function renderWorkouts() {
    const grid = document.getElementById("workoutGrid");
    const countEl = document.getElementById("workoutCountLabel");
    if (!grid) return;

    const filtered = allSessions().filter((v) => {
      if (state.category !== "all" && v.category !== state.category) return false;
      if (state.duration === "short" && v.duration > 15) return false;
      if (state.duration === "medium" && (v.duration < 16 || v.duration > 28)) return false;
      if (state.duration === "long" && v.duration < 29) return false;
      return true;
    });

    if (countEl) {
      countEl.textContent = filtered.length + (filtered.length === 1 ? " Session" : " Sessions");
    }

    if (!filtered.length) {
      grid.innerHTML = '<p class="muted">Keine Sessions für diesen Filter gefunden — wähle oben eine andere Kategorie oder Dauer.</p>';
      return;
    }

    grid.innerHTML = filtered
      .map(
        (v) => `
        <article class="workout-card" data-open-video="${esc(v.id)}" tabindex="0" role="button" aria-label="${esc(v.title)} öffnen">
          <div class="workout-thumb">
            <img src="${esc(v.coverImage || "images/collect-02.jpg")}" alt="${esc(v.title)}" style="object-position:${esc(v.coverPos || "center 20%")}" loading="lazy" />
            <div class="thumb-badges">
              <span class="chip">${esc(v.category)}</span>
              <span class="chip">${esc(v.duration)} Min</span>
            </div>
            <span class="play-dot" aria-hidden="true">&#9654;</span>
          </div>
          <div class="workout-info">
            <h3>${esc(v.title)}</h3>
            <p>${esc(v.subtitle || v.description)}</p>
            <div class="workout-foot">
              <span>${esc(v.level || "Alle Level")}</span>
              <span>${v.youtubeId ? "YouTube Studio" : "Lokales Video"} &rarr;</span>
            </div>
          </div>
        </article>`
      )
      .join("");

    grid.querySelectorAll("[data-open-video]").forEach((card) => {
      card.addEventListener("click", () => openWorkoutById(card.dataset.openVideo));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openWorkoutById(card.dataset.openVideo);
        }
      });
    });
  }

  function renderPrograms() {
    const grid = document.getElementById("programsGrid");
    if (!grid || !state.content) return;
    const byId = new Map(allSessions().map((v) => [v.id, v]));
    grid.innerHTML = state.content.programs
      .map((p) => {
        const items = p.videoIds
          .map((id) => byId.get(id))
          .filter(Boolean)
          .map(
            (v) =>
              `<li><button type="button" data-open-video="${esc(v.id)}"><span>${esc(v.title)}</span><span class="muted">${esc(v.duration)} Min</span></button></li>`
          )
          .join("");
        return `
          <article class="program-card">
            <div class="program-cover"><img src="${esc(p.coverImage)}" alt="${esc(p.title)}" loading="lazy" /></div>
            <div class="program-body">
              <span class="eyebrow">${esc(p.eyebrow)}</span>
              <h3>${esc(p.title)}</h3>
              <p class="muted">${esc(p.subtitle)}</p>
              <ul class="program-list">${items}</ul>
            </div>
          </article>`;
      })
      .join("");

    grid.querySelectorAll("[data-open-video]").forEach((btn) => {
      btn.addEventListener("click", () => openWorkoutById(btn.dataset.openVideo));
    });
  }

  function bindFilters() {
    document.querySelectorAll("#categoryFilters .pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat;
        document.querySelectorAll("#categoryFilters .pill").forEach((b) => b.classList.toggle("active", b === btn));
        renderWorkouts();
      });
    });
    document.querySelectorAll("#durationFilters .pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.duration = btn.dataset.dur;
        document.querySelectorAll("#durationFilters .pill").forEach((b) => b.classList.toggle("active", b === btn));
        renderWorkouts();
      });
    });
  }

  /* ---------- Podcast ECHT POSCH ---------- */
  function renderPodcast() {
    if (!state.content) return;
    const pod = state.content.podcast;
    const descEl = document.getElementById("podcastDesc");
    if (descEl) descEl.textContent = pod.description;

    const listEl = document.getElementById("episodeList");
    if (!listEl) return;
    listEl.innerHTML = pod.episodes
      .map(
        (ep, idx) => `
        <article class="episode-card">
          <div class="episode-main">
            <div class="episode-meta">${esc(ep.date)} · ${esc(ep.duration)}</div>
            <h3>${esc(ep.title)}</h3>
            <p>${esc(ep.description)}</p>
          </div>
          <div class="episode-actions">
            <button class="btn btn-sm btn-primary" data-play-ep="${idx}" type="button">&#9654; Anhören</button>
            <a href="${esc(ep.link)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">Details</a>
          </div>
        </article>`
      )
      .join("");

    listEl.querySelectorAll("[data-play-ep]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ep = pod.episodes[Number(btn.dataset.playEp)];
        if (!ep) return;
        const bar = document.getElementById("nativeAudioBar");
        const audio = document.getElementById("nativeAudioEl");
        const title = document.getElementById("audioNowTitle");
        bar.classList.remove("hidden");
        title.textContent = ep.title + " (" + ep.duration + ")";
        audio.src = ep.mp3Url;
        audio.play().catch(() => {});
        bar.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  }

  /* ---------- Spotify Playlists ---------- */
  function renderPlaylists() {
    if (!state.content) return;
    const lists = state.content.spotify.playlists;
    if (!state.activePlaylistId && lists.length) state.activePlaylistId = lists[0].id;

    const host = document.getElementById("playlistCards");
    if (!host) return;
    host.innerHTML = lists
      .map(
        (pl) => `
        <button class="playlist-card ${pl.id === state.activePlaylistId ? "active" : ""}" data-playlist-id="${esc(pl.id)}" type="button">
          <div>
            <span class="eyebrow">${esc(pl.mood)}</span>
            <h3>${esc(pl.title)}</h3>
            <p>${esc(pl.description)}</p>
          </div>
          <span class="playlist-saves">${esc(pl.saves)}</span>
        </button>`
      )
      .join("");

    host.querySelectorAll("[data-playlist-id]").forEach((btn) => {
      btn.addEventListener("click", () => selectPlaylist(btn.dataset.playlistId));
    });
  }

  function selectPlaylist(id) {
    const pl = state.content.spotify.playlists.find((p) => p.id === id);
    if (!pl) return;
    state.activePlaylistId = pl.id;
    document.getElementById("activePlaylistMood").textContent = pl.mood;
    document.getElementById("activePlaylistTitle").textContent = pl.title;
    document.getElementById("spotifyPlaylistEmbed").src = pl.embedUrl;
    document.getElementById("activePlaylistLink").href = pl.url;
    renderPlaylists();
  }

  /* ---------- Gallery ---------- */
  function renderGallery() {
    const host = document.getElementById("editorialGallery");
    if (!host || !state.content) return;
    host.innerHTML = state.content.gallery
      .map((g) => `<figure class="gallery-item"><img src="${esc(g.src)}" alt="${esc(g.alt)}" loading="lazy" /></figure>`)
      .join("");
  }

  /* ---------- Player Modal & Timer ---------- */
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function stopTimer() {
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.timerInterval = null;
    state.timerRunning = false;
    const btn = document.getElementById("timerToggleBtn");
    if (btn) btn.textContent = "Start";
  }

  function initTimer(minutes) {
    stopTimer();
    state.timerInitial = Math.max(1, Number(minutes) || 20) * 60;
    state.timerSeconds = state.timerInitial;
    document.getElementById("timerDisplay").textContent = formatTime(state.timerSeconds);
  }

  function openWorkoutById(id) {
    const v = allSessions().find((x) => x.id === id);
    if (!v) return;
    document.getElementById("modalMeta").textContent =
      (v.category || "Studio") + " · " + v.duration + " Min · " + (v.level || "Alle Level");
    document.getElementById("modalTitle").textContent = v.title;
    document.getElementById("modalDesc").textContent = v.description || v.subtitle || "";

    const stage = document.getElementById("modalVideoStage");
    if (v.youtubeId) {
      stage.innerHTML = `<iframe src="https://www.youtube.com/embed/${esc(v.youtubeId)}?rel=0&modestbranding=1&playsinline=1" title="${esc(v.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
    } else if (v.videoUrl) {
      stage.innerHTML = `<video src="${esc(v.videoUrl)}" controls playsinline></video>`;
    } else {
      stage.innerHTML = `<img src="${esc(v.coverImage || "images/collect-01.jpg")}" alt="${esc(v.title)}" style="width:100%;height:100%;object-fit:cover;" />`;
    }

    initTimer(v.duration);

    const spBox = document.getElementById("modalSpotifyBox");
    if (v.spotifyUrl) {
      spBox.classList.remove("hidden");
      document.getElementById("modalSpotifyLabel").textContent = v.spotifyLabel || "Anna-Maria Posch";
      document.getElementById("modalSpotifyLink").href = v.spotifyUrl;
    } else {
      spBox.classList.add("hidden");
    }

    const looksWrap = document.getElementById("modalLooksWrap");
    const looksList = document.getElementById("modalLooksList");
    if (v.looks && v.looks.length) {
      looksWrap.classList.remove("hidden");
      looksList.innerHTML = v.looks
        .map(
          (l) =>
            `<a class="look-chip" href="${esc(l.url)}" target="_blank" rel="noopener"><strong>${esc(l.name)}</strong><span>${esc(l.brand)} · ${esc(l.price)}</span></a>`
        )
        .join("");
    } else {
      looksWrap.classList.add("hidden");
    }

    document.getElementById("playerModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    stopTimer();
    document.getElementById("modalVideoStage").innerHTML = "";
    document.getElementById("playerModal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function bindModal() {
    document.getElementById("closeModalBtn").addEventListener("click", closeModal);
    document.getElementById("modalBackdrop").addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !document.getElementById("playerModal").classList.contains("hidden")) {
        closeModal();
      }
    });

    document.getElementById("timerToggleBtn").addEventListener("click", () => {
      if (state.timerRunning) {
        stopTimer();
      } else {
        state.timerRunning = true;
        document.getElementById("timerToggleBtn").textContent = "Pause";
        state.timerInterval = setInterval(() => {
          if (state.timerSeconds > 0) {
            state.timerSeconds -= 1;
            document.getElementById("timerDisplay").textContent = formatTime(state.timerSeconds);
          } else {
            stopTimer();
          }
        }, 1000);
      }
    });

    document.getElementById("timerResetBtn").addEventListener("click", () => {
      stopTimer();
      state.timerSeconds = state.timerInitial;
      document.getElementById("timerDisplay").textContent = formatTime(state.timerSeconds);
    });
  }

  /* ---------- Creator Studio & Abo ---------- */
  function renderCustomUploads() {
    const host = document.getElementById("customUploadsList");
    if (!host) return;
    const list = getCustomSessions();
    if (!list.length) {
      host.innerHTML = "";
      return;
    }
    host.innerHTML =
      '<span class="eyebrow">DEINE EIGENEN SESSIONS</span>' +
      list
        .map(
          (v) => `
          <div class="custom-row">
            <div><strong>${esc(v.title)}</strong> <span class="muted">· ${esc(v.category)} · ${esc(v.duration)} Min</span></div>
            <button class="btn btn-sm btn-outline" data-del-custom="${esc(v.id)}" type="button">Entfernen</button>
          </div>`
        )
        .join("");
    host.querySelectorAll("[data-del-custom]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = getCustomSessions().filter((x) => x.id !== btn.dataset.delCustom);
        saveCustomSessions(next);
        renderCustomUploads();
        renderWorkouts();
      });
    });
  }

  function bindCreatorAndAbo() {
    const form = document.getElementById("creatorForm");
    const fb = document.getElementById("uploadFeedback");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = document.getElementById("upTitle").value.trim();
        const category = document.getElementById("upCategory").value;
        const duration = Number(document.getElementById("upDuration").value) || 20;
        const ytRaw = document.getElementById("upYoutube").value.trim();
        const desc = document.getElementById("upDesc").value.trim();
        const fileInput = document.getElementById("upFile");
        const file = fileInput.files && fileInput.files[0];

        const youtubeId = extractYouTubeId(ytRaw);
        const videoUrl = file ? URL.createObjectURL(file) : "";

        const newItem = {
          id: "custom-" + Date.now(),
          youtubeId,
          videoUrl,
          title,
          subtitle: desc || "Neu hinzugefügte Studio-Session",
          description: desc || "Eigene Creator-Session im The Poschstyle Studio.",
          duration,
          category,
          level: "Alle Level",
          coverImage: "images/collect-06.jpg",
          coverPos: "center 20%",
          spotifyUrl: "https://open.spotify.com/playlist/1iqM3jO74uN6kIf225Pudr",
          spotifyLabel: "April Flow · Anna-Maria Posch",
        };

        const next = [newItem, ...getCustomSessions()];
        saveCustomSessions(next);
        form.reset();
        fb.textContent = "Veröffentlicht! Deine Session ist jetzt im Studio sichtbar.";
        renderCustomUploads();
        renderWorkouts();
      });
    }

    const syncAbo = () => {
      const plan = localStorage.getItem(STORAGE_ABO);
      const banner = document.getElementById("aboStatusBanner");
      const hBtn = document.getElementById("headerMemberBtn");
      if (plan) {
        banner.classList.remove("hidden");
        if (hBtn) hBtn.textContent = "Mitglied aktiv";
      } else {
        banner.classList.add("hidden");
        if (hBtn) hBtn.textContent = "7 Tage testen";
      }
    };

    document.querySelectorAll(".activate-abo-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        localStorage.setItem(STORAGE_ABO, btn.dataset.plan || "Jahresabo");
        syncAbo();
      });
    });
    const cancelBtn = document.getElementById("cancelTrialBtn");
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_ABO);
        syncAbo();
      });
    }
    syncAbo();
  }

  /* ---------- Init ---------- */
  async function init() {
    bindNavigation();
    bindFilters();
    bindModal();
    bindCreatorAndAbo();

    const heroBtn = document.getElementById("heroStartFlowBtn");
    if (heroBtn) {
      heroBtn.addEventListener("click", () => {
        if (state.videos.length) openWorkoutById(state.videos[0].id);
      });
    }

    try {
      const [vRes, cRes] = await Promise.all([fetch("data/videos.json"), fetch("data/content.json")]);
      state.videos = await vRes.json();
      state.content = await cRes.json();
      renderWeeklySchedule();
      renderWorkouts();
      renderPrograms();
      renderPodcast();
      renderPlaylists();
      renderGallery();
      renderCustomUploads();
    } catch (err) {
      console.error("Fehler beim Laden der Studio-Daten:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
