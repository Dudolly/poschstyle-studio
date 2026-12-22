(() => {
  const STORAGE_SUB = 'poschstyle_subscribed_v1';
  const STORAGE_PROG = 'poschstyle_programs_v1';
  const STORAGE_VIDEOS = 'poschstyle_videos_v1';
  const sessionBlobUrls = {};
  const DEFAULT_COVERS = [
    'images/anna-01.jpg',
    'images/anna-portrait.jpg',
    'images/hero-studio.jpg',
    'images/anna-photo-4.jpg',
    'images/anna-social.jpg',
    'images/anna-editorial-6.jpg'
  ];

  const PROGRAMS = [
    {
      id: 'prog-14-morning',
      title: '14-Tage Keine Ausreden! Morning Flow',
      badge: '14 Tage · 10–20 Min / Tag',
      description: 'Starte jeden Morgen klar und stark mit Anna Posch — eine ausgewogene Mischung aus Vinyasa Flow, Pilates und kurzem Yoga-HIIT.',
      days: [
        { day: 'Tag 1', label: 'Vienna Morning Vinyasa (20 Min)', videoId: 'seed-vinyasa-vienna' },
        { day: 'Tag 2', label: 'Sculpted Core & Posture Pilates (10 Min)', videoId: 'seed-pilates-core' },
        { day: 'Tag 3', label: 'Express Yoga-HIIT (10 Min)', videoId: 'seed-express-hiit' },
        { day: 'Tag 4', label: 'Long & Lean Full-Body Pilates (20 Min)', videoId: 'seed-pilates-full' },
        { day: 'Tag 5', label: 'Vienna Morning Vinyasa (20 Min)', videoId: 'seed-vinyasa-vienna' },
        { day: 'Tag 6', label: 'Keine Ausreden! Yoga-HIIT Burn (45 Min)', videoId: 'seed-yoga-hiit' },
        { day: 'Tag 7', label: 'After-Hours Entspannung & Yin (20 Min)', videoId: 'seed-evening-reset' }
      ]
    },
    {
      id: 'prog-7-pilates',
      title: '7-Tage Pilates & Posture Reset',
      badge: '7 Tage · Core & Haltung',
      description: 'Eine fokussierte Woche für tiefe Bauchmuskulatur, definierte Schultern und eine elegante, aufrechte Körperhaltung.',
      days: [
        { day: 'Tag 1', label: 'Sculpted Core & Posture Pilates (10 Min)', videoId: 'seed-pilates-core' },
        { day: 'Tag 2', label: 'Long & Lean Full-Body Pilates (20 Min)', videoId: 'seed-pilates-full' },
        { day: 'Tag 3', label: 'Vienna Morning Vinyasa (20 Min)', videoId: 'seed-vinyasa-vienna' },
        { day: 'Tag 4', label: 'Sculpted Core & Posture Pilates (10 Min)', videoId: 'seed-pilates-core' },
        { day: 'Tag 5', label: 'Express Yoga-HIIT (10 Min)', videoId: 'seed-express-hiit' },
        { day: 'Tag 6', label: 'Long & Lean Full-Body Pilates (20 Min)', videoId: 'seed-pilates-full' },
        { day: 'Tag 7', label: 'After-Hours Entspannung & Yin (20 Min)', videoId: 'seed-evening-reset' }
      ]
    },
    {
      id: 'prog-evening',
      title: 'Abend-Entspannung',
      badge: '5 Abende · Ruhiger schlafen',
      description: 'Sanftes Yin Yoga und bewusste Atmung zum Abschalten nach langen Tagen — für ruhigere Abende und tiefen Schlaf.',
      days: [
        { day: 'Abend 1', label: 'After-Hours Entspannung & Yin (20 Min)', videoId: 'seed-evening-reset' },
        { day: 'Abend 2', label: 'Sanfter Posture Release (10 Min)', videoId: 'seed-pilates-core' },
        { day: 'Abend 3', label: 'Hüftöffner & Atemführung (20 Min)', videoId: 'seed-evening-reset' },
        { day: 'Abend 4', label: 'Slow Vinyasa Stretch (20 Min)', videoId: 'seed-vinyasa-vienna' },
        { day: 'Abend 5', label: 'Deep Rest & Savasana (20 Min)', videoId: 'seed-evening-reset' }
      ]
    }
  ];

  const state = {
    videos: [],
    isSubscribed: localStorage.getItem(STORAGE_SUB) === 'true',
    programChecks: loadProgramChecks(),
    activeTab: 'entdecken',
    activeVideo: null,
    demoTimer: null,
    demoElapsed: 0,
    demoPlaying: false
  };

  function loadProgramChecks() {
    try { return JSON.parse(localStorage.getItem(STORAGE_PROG) || '{}'); }
    catch { return {}; }
  }

  function saveProgramChecks() {
    localStorage.setItem(STORAGE_PROG, JSON.stringify(state.programChecks));
  }

  function setSubscribed(val) {
    state.isSubscribed = Boolean(val);
    localStorage.setItem(STORAGE_SUB, String(state.isSubscribed));
    updateSubUI();
    renderVideos();
    if (state.activeVideo) openVideoModal(state.activeVideo);
  }

  function updateSubUI() {
    const btn = document.getElementById('subToggleBtn');
    const lbl = document.getElementById('subToggleLabel');
    const banner = document.getElementById('aboStatusBanner');
    btn.classList.toggle('is-sub', state.isSubscribed);
    lbl.textContent = state.isSubscribed ? 'Ansicht: Abo aktiv' : 'Ansicht: Free';
    banner.classList.toggle('hidden', !state.isSubscribed);
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === 'tab-' + tabName);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function saveVideosToStorage() {
    try {
      const serializable = state.videos.map((v) => ({
        ...v,
        videoUrl: (typeof v.videoUrl === 'string' && v.videoUrl.startsWith('blob:')) ? '' : v.videoUrl
      }));
      localStorage.setItem(STORAGE_VIDEOS, JSON.stringify(serializable));
    } catch {
      // ignore storage quota errors
    }
  }

  function normalizeVideoPaths(list) {
    return (Array.isArray(list) ? list : []).map((v) => ({
      ...v,
      coverImage: typeof v.coverImage === 'string' ? v.coverImage.replace(/^\/images\//, 'images/') : v.coverImage,
      thumbnail: typeof v.thumbnail === 'string' ? v.thumbnail.replace(/^\/images\//, 'images/') : v.thumbnail,
      cover: typeof v.cover === 'string' ? v.cover.replace(/^\/images\//, 'images/') : v.cover,
      videoUrl: sessionBlobUrls[v.id] || v.videoUrl || ''
    }));
  }

  async function fetchVideos() {
    const stored = localStorage.getItem(STORAGE_VIDEOS);
    if (stored !== null) {
      try {
        state.videos = normalizeVideoPaths(JSON.parse(stored));
      } catch {
        state.videos = [];
      }
    } else {
      try {
        const res = await fetch('data/videos.json');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        state.videos = normalizeVideoPaths(await res.json());
      } catch {
        state.videos = [];
      }
    }
    document.getElementById('heroCount').textContent = String(state.videos.length);
    renderVideos();
    renderManageList();
  }

  function getFilteredVideos() {
    const q = document.getElementById('searchInput').value.trim().toLowerCase();
    const dur = document.getElementById('durationFilter').value;
    const foc = document.getElementById('focusFilter').value;
    const lvl = document.getElementById('levelFilter').value;

    return state.videos.filter((v) => {
      if (dur !== 'all' && String(v.duration) !== dur) return false;
      if (foc !== 'all' && v.focus !== foc) return false;
      if (lvl !== 'all' && v.level !== lvl) return false;
      if (q) {
        const hay = [
          v.title, v.subtitle, v.description, v.focus, v.level,
          ...(v.looks || []).map((l) => l.name + ' ' + l.brand)
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function coverFor(video, idx) {
    return video.coverImage || DEFAULT_COVERS[idx % DEFAULT_COVERS.length];
  }

  function renderVideos() {
    const list = getFilteredVideos();
    const grid = document.getElementById('videoGrid');
    const empty = document.getElementById('emptyState');
    const count = document.getElementById('resultsCount');

    count.textContent = list.length + (list.length === 1 ? ' Session' : ' Sessions');
    grid.innerHTML = '';

    if (list.length === 0) {
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    list.forEach((v, idx) => {
      const card = document.createElement('article');
      card.className = 'video-card';
      const locked = !v.isFree && !state.isSubscribed;
      const badgeClass = v.isFree ? 'access-free' : 'access-abo';
      const badgeText = v.isFree ? 'Kostenlos' : (state.isSubscribed ? 'Abo · Aktiv' : 'Abo');
      const lookCount = (v.looks || []).length;
      const imgSrc = coverFor(v, idx);
      const pos = v.coverPos || 'center 20%';

      card.innerHTML = `
        <div class="video-cover">
          <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(v.title)}" style="object-position:${escapeHtml(pos)}" loading="lazy" />
          <div class="cover-scrim"></div>
          <div class="cover-top">
            <span class="tag-pill">${escapeHtml(v.focus)}</span>
            <span class="access-badge ${badgeClass}">${badgeText}</span>
          </div>
          <div class="cover-bottom">
            <span class="tag-pill">${v.duration} Min · ${escapeHtml(v.level)}</span>
            <span class="play-chip">${locked ? '🔒' : '▶'}</span>
          </div>
        </div>
        <div class="video-body">
          <div class="video-meta-line">${escapeHtml(v.instructor || 'Anna Posch')} · ${v.videoUrl ? 'HD-Video' : 'Studio-Session'}</div>
          <h3>${escapeHtml(v.title)}</h3>
          <p>${escapeHtml(v.subtitle || v.description)}</p>
          <div class="video-look-hint">
            <span>${lookCount > 0 ? 'Shop the Look (' + lookCount + ')' : 'Poschstyle Studio'}</span>
            <span>${v.spotifyUrl ? '♫ Spotify' : ''}</span>
          </div>
        </div>
      `;

      card.addEventListener('click', () => openVideoModal(v, idx));
      grid.appendChild(card);
    });
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function stopDemoTimer() {
    if (state.demoTimer) {
      clearInterval(state.demoTimer);
      state.demoTimer = null;
    }
    state.demoPlaying = false;
  }

  function openVideoModal(video, idx = 0) {
    stopDemoTimer();
    state.activeVideo = video;
    state.demoElapsed = 0;

    const modal = document.getElementById('playerModal');
    const stage = document.getElementById('playerStage');
    const tags = document.getElementById('modalTags');
    const badge = document.getElementById('modalAccessBadge');
    const title = document.getElementById('modalTitle');
    const desc = document.getElementById('modalDesc');
    const spotifyWrap = document.getElementById('modalSpotifyWrap');
    const spotifyLabel = document.getElementById('modalSpotifyLabel');
    const spotifyLink = document.getElementById('modalSpotifyLink');
    const chaptersWrap = document.getElementById('modalChaptersWrap');
    const chaptersEl = document.getElementById('modalChapters');
    const looksWrap = document.getElementById('modalLooksWrap');
    const looksEl = document.getElementById('modalLooks');

    tags.innerHTML = `
      <span class="tag-pill">${video.duration} Min</span>
      <span class="tag-pill">${escapeHtml(video.focus)}</span>
      <span class="tag-pill">${escapeHtml(video.level)}</span>
    `;
    badge.className = 'access-badge ' + (video.isFree ? 'access-free' : 'access-abo');
    badge.textContent = video.isFree ? 'Kostenlos' : (state.isSubscribed ? 'Im Abo enthalten' : 'Abo-Session');
    title.textContent = video.title;
    desc.textContent = video.description || video.subtitle || '';

    if (video.spotifyUrl) {
      spotifyWrap.classList.remove('hidden');
      spotifyLabel.textContent = video.spotifyLabel || 'Anna Posch · Studio-Playlist';
      spotifyLink.href = video.spotifyUrl;
    } else {
      spotifyWrap.classList.add('hidden');
    }

    const locked = !video.isFree && !state.isSubscribed;

    if (locked) {
      stage.innerHTML = `
        <div class="paywall-overlay">
          <img class="guided-bg-img" src="${escapeHtml(coverFor(video, idx))}" alt="" />
          <span class="tag-pill" style="position:relative;z-index:2;">THE POSCHSTYLE MEMBERSHIP</span>
          <h3 style="position:relative;z-index:2;">Keine Ausreden — starte deine 7-Tage-Testphase</h3>
          <p style="position:relative;z-index:2;">Schalte „${escapeHtml(video.title)}“ sowie alle Vinyasa-, Pilates- und Yoga-HIIT-Sessions sofort frei.</p>
          <button type="button" id="modalUnlockBtn" class="btn btn-light" style="position:relative;z-index:2;">7 Tage gratis testen &amp; abspielen</button>
        </div>
      `;
      document.getElementById('modalUnlockBtn').addEventListener('click', () => setSubscribed(true));
    } else if (video.videoUrl) {
      stage.innerHTML = `
        <video controls playsinline preload="metadata" src="${escapeHtml(video.videoUrl)}">
          Dein Browser unterstützt dieses Videoformat leider nicht.
        </video>
      `;
    } else {
      renderGuidedPlayer(stage, video, idx);
    }

    const chapters = video.chapters || [];
    if (chapters.length > 0 && !video.videoUrl && !locked) {
      chaptersWrap.classList.remove('hidden');
      chaptersEl.innerHTML = '';
      chapters.forEach((ch, cIdx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chapter-chip' + (cIdx === 0 ? ' active' : '');
        b.dataset.time = String(ch.time);
        b.textContent = formatTime(ch.time) + ' · ' + ch.label;
        b.addEventListener('click', () => {
          state.demoElapsed = ch.time;
          updateGuidedUI(video);
        });
        chaptersEl.appendChild(b);
      });
    } else {
      chaptersWrap.classList.add('hidden');
    }

    const looks = video.looks || [];
    if (looks.length > 0) {
      looksWrap.classList.remove('hidden');
      looksEl.innerHTML = looks.map((item) => `
        <div class="look-card">
          <span class="look-brand">${escapeHtml(item.brand || 'Poschstyle Edit')}</span>
          <span class="look-name">${escapeHtml(item.name)}</span>
          <div class="look-foot">
            <strong>${escapeHtml(item.price || '')}</strong>
            ${item.url ? `<a class="look-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Shop ↗</a>` : '<span class="muted">Empfehlung</span>'}
          </div>
        </div>
      `).join('');
    } else {
      looksWrap.classList.add('hidden');
    }

    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function renderGuidedPlayer(stage, video, idx) {
    const totalSec = Math.max(60, (video.duration || 10) * 60);
    stage.innerHTML = `
      <div class="guided-player">
        <img class="guided-bg-img" src="${escapeHtml(coverFor(video, idx))}" alt="" />
        <div class="guided-top">
          <span>THE POSCHSTYLE STUDIO · DEMO-PLAYER</span>
          <span>${escapeHtml(video.focus)} · ${video.duration} Min</span>
        </div>
        <div class="guided-center">
          <div id="breathOrb" class="breath-orb"></div>
          <div id="guidedPose" class="guided-pose">Bereit für deine Matte</div>
          <div id="guidedTimer" class="guided-timer">00:00 / ${formatTime(totalSec)}</div>
        </div>
        <div class="guided-controls">
          <input id="guidedScrub" class="scrub-bar" type="range" min="0" max="${totalSec}" value="0" />
          <div class="guided-btn-row">
            <button type="button" id="demoBackBtn" class="player-btn">-15s</button>
            <button type="button" id="demoPlayBtn" class="player-btn primary">▶ Session starten</button>
            <button type="button" id="demoFwdBtn" class="player-btn">+15s</button>
            <button type="button" id="demoResetBtn" class="player-btn">↺</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('demoPlayBtn').addEventListener('click', () => {
      if (state.demoPlaying) {
        stopDemoTimer();
      } else {
        state.demoPlaying = true;
        state.demoTimer = setInterval(() => {
          state.demoElapsed = Math.min(totalSec, state.demoElapsed + 1);
          if (state.demoElapsed >= totalSec) stopDemoTimer();
          updateGuidedUI(video);
        }, 1000);
      }
      updateGuidedUI(video);
    });

    document.getElementById('demoBackBtn').addEventListener('click', () => {
      state.demoElapsed = Math.max(0, state.demoElapsed - 15);
      updateGuidedUI(video);
    });
    document.getElementById('demoFwdBtn').addEventListener('click', () => {
      state.demoElapsed = Math.min(totalSec, state.demoElapsed + 15);
      updateGuidedUI(video);
    });
    document.getElementById('demoResetBtn').addEventListener('click', () => {
      stopDemoTimer();
      state.demoElapsed = 0;
      updateGuidedUI(video);
    });
    document.getElementById('guidedScrub').addEventListener('input', (e) => {
      state.demoElapsed = Number(e.target.value);
      updateGuidedUI(video);
    });

    updateGuidedUI(video);
  }

  function updateGuidedUI(video) {
    const totalSec = Math.max(60, (video.duration || 10) * 60);
    const orb = document.getElementById('breathOrb');
    const poseEl = document.getElementById('guidedPose');
    const timerEl = document.getElementById('guidedTimer');
    const scrub = document.getElementById('guidedScrub');
    const playBtn = document.getElementById('demoPlayBtn');
    if (!orb) return;

    orb.classList.toggle('playing', state.demoPlaying);
    playBtn.textContent = state.demoPlaying ? '❚❚ Pause' : (state.demoElapsed > 0 ? '▶ Weiter' : '▶ Session starten');
    timerEl.textContent = formatTime(state.demoElapsed) + ' / ' + formatTime(totalSec);
    scrub.value = String(state.demoElapsed);

    const chapters = video.chapters || [];
    let current = chapters[0] || { label: video.title, time: 0 };
    chapters.forEach((ch) => {
      if (state.demoElapsed >= ch.time) current = ch;
    });
    poseEl.textContent = current.label;

    document.querySelectorAll('.chapter-chip').forEach((chip) => {
      chip.classList.toggle('active', Number(chip.dataset.time) === current.time);
    });
  }

  function closeVideoModal() {
    stopDemoTimer();
    const modal = document.getElementById('playerModal');
    document.getElementById('playerStage').innerHTML = '';
    modal.classList.add('hidden');
    document.body.style.overflow = '';
    state.activeVideo = null;
  }

  function renderPrograms() {
    const wrap = document.getElementById('programsList');
    wrap.innerHTML = '';

    PROGRAMS.forEach((prog) => {
      const doneCount = prog.days.filter((_, i) => state.programChecks[prog.id + '_' + i]).length;
      const pct = Math.round((doneCount / prog.days.length) * 100);

      const card = document.createElement('article');
      card.className = 'program-card';
      card.innerHTML = `
        <div>
          <span class="eyebrow">${escapeHtml(prog.badge)}</span>
          <h3>${escapeHtml(prog.title)}</h3>
          <p class="muted small">${escapeHtml(prog.description)}</p>
        </div>
        <div>
          <div class="section-head" style="margin-bottom:0.4rem;">
            <span class="small"><strong>${doneCount} von ${prog.days.length}</strong> abgeschlossen</span>
            <span class="small muted">${pct} %</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        <ul class="day-list"></ul>
      `;

      const ul = card.querySelector('.day-list');
      prog.days.forEach((d, idx) => {
        const key = prog.id + '_' + idx;
        const checked = Boolean(state.programChecks[key]);
        const li = document.createElement('li');
        li.className = 'day-item' + (checked ? ' done' : '');
        li.innerHTML = `
          <label>
            <input type="checkbox" ${checked ? 'checked' : ''} />
            <span><strong>${escapeHtml(d.day)}:</strong> ${escapeHtml(d.label)}</span>
          </label>
          <button type="button" class="day-open-btn">Öffnen</button>
        `;

        li.querySelector('input').addEventListener('change', (e) => {
          state.programChecks[key] = e.target.checked;
          saveProgramChecks();
          renderPrograms();
        });

        li.querySelector('.day-open-btn').addEventListener('click', () => {
          const found = state.videos.find((v) => v.id === d.videoId) || state.videos[0];
          if (found) openVideoModal(found);
        });

        ul.appendChild(li);
      });

      wrap.appendChild(card);
    });
  }

  function addLookRow(defaults = {}) {
    const container = document.getElementById('lookRowsContainer');
    const row = document.createElement('div');
    row.className = 'look-row-item';
    row.innerHTML = `
      <input type="text" class="look-name-in" placeholder="Produkt (z. B. Sculpt Legging)" value="${escapeHtml(defaults.name || '')}" />
      <input type="text" class="look-brand-in" placeholder="Marke" value="${escapeHtml(defaults.brand || '')}" />
      <input type="text" class="look-price-in" placeholder="Preis (z. B. 89 €)" value="${escapeHtml(defaults.price || '')}" />
      <input type="url" class="look-url-in" placeholder="https://…" value="${escapeHtml(defaults.url || '')}" />
      <button type="button" class="btn btn-danger remove-look-btn" title="Entfernen">✕</button>
    `;
    row.querySelector('.remove-look-btn').addEventListener('click', () => row.remove());
    container.appendChild(row);
  }

  function renderManageList() {
    const list = document.getElementById('manageVideosList');
    if (state.videos.length === 0) {
      list.innerHTML = '<p class="muted small">Noch keine Sessions vorhanden.</p>';
      return;
    }
    list.innerHTML = '';
    state.videos.forEach((v) => {
      const item = document.createElement('div');
      item.className = 'manage-item';
      item.innerHTML = `
        <div>
          <strong>${escapeHtml(v.title)}</strong>
          <small>${v.duration} Min · ${escapeHtml(v.focus)} · ${v.isFree ? 'Kostenlos' : 'Abo'}</small>
        </div>
        <button type="button" class="btn btn-danger">Löschen</button>
      `;
      item.querySelector('button').addEventListener('click', async () => {
        if (!confirm('Session „' + v.title + '“ wirklich löschen?')) return;
        state.videos = state.videos.filter((itemV) => itemV.id !== v.id);
        delete sessionBlobUrls[v.id];
        saveVideosToStorage();
        document.getElementById('heroCount').textContent = String(state.videos.length);
        renderVideos();
        renderManageList();
      });
      list.appendChild(item);
    });
  }

  async function handleUploadSubmit(e) {
    e.preventDefault();
    const feedback = document.getElementById('uploadFeedback');
    const submitBtn = document.getElementById('submitVideoBtn');
    feedback.className = 'feedback-msg';
    feedback.textContent = '';

    const title = document.getElementById('fTitle').value.trim();
    if (!title) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Wird gespeichert …';

    try {
      let videoUrl = document.getElementById('fVideoUrl').value.trim();
      const fileInput = document.getElementById('fVideoFile');
      const file = fileInput.files && fileInput.files[0];
      const newId = 'custom-' + Date.now();

      if (file) {
        videoUrl = URL.createObjectURL(file);
        sessionBlobUrls[newId] = videoUrl;
      }

      const looks = Array.from(document.querySelectorAll('.look-row-item')).map((row) => ({
        name: row.querySelector('.look-name-in').value.trim(),
        brand: row.querySelector('.look-brand-in').value.trim(),
        price: row.querySelector('.look-price-in').value.trim(),
        url: row.querySelector('.look-url-in').value.trim()
      })).filter((l) => l.name);

      const accessVal = document.querySelector('input[name="accessType"]:checked').value;
      const duration = Number(document.getElementById('fDuration').value) || 20;
      const cover = DEFAULT_COVERS[state.videos.length % DEFAULT_COVERS.length];

      const newVideo = {
        id: newId,
        title,
        subtitle: document.getElementById('fSubtitle').value.trim() || 'Neue Studio-Session mit Anna Posch',
        description: document.getElementById('fDesc').value.trim() || 'Frisch hochgeladene Session im The Poschstyle Studio.',
        duration,
        focus: document.getElementById('fFocus').value,
        level: document.getElementById('fLevel').value,
        isFree: accessVal === 'free',
        coverImage: cover,
        thumbnail: cover,
        cover,
        videoUrl,
        spotifyUrl: document.getElementById('fSpotifyUrl').value.trim() || 'https://open.spotify.com/search/vinyasa%20yoga%20flow',
        chapters: [
          { time: 0, label: 'Ankommen & Warm-up' },
          { time: Math.round(duration * 20), label: 'Haupt-Flow' },
          { time: Math.round(duration * 50), label: 'Cool-down & Savasana' }
        ],
        looks
      };

      state.videos.unshift(newVideo);
      saveVideosToStorage();

      e.target.reset();
      document.getElementById('lookRowsContainer').innerHTML = '';
      addLookRow();
      document.getElementById('heroCount').textContent = String(state.videos.length);
      renderVideos();
      renderManageList();

      feedback.textContent = file
        ? '✓ Session veröffentlicht! Lokale Videodatei ist in dieser Browser-Sitzung direkt abspielbar.'
        : '✓ Session veröffentlicht und lokal in deiner Bibliothek gespeichert!';
    } catch (err) {
      feedback.className = 'feedback-msg error';
      feedback.textContent = err.message || 'Es ist ein Fehler aufgetreten.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Session veröffentlichen';
    }
  }

  function resetFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('durationFilter').value = 'all';
    document.getElementById('focusFilter').value = 'all';
    document.getElementById('levelFilter').value = 'all';
    renderVideos();
  }

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelector('[data-tab-link="entdecken"]').addEventListener('click', (e) => {
    e.preventDefault();
    switchTab('entdecken');
  });

  document.getElementById('subToggleBtn').addEventListener('click', () => setSubscribed(!state.isSubscribed));
  document.getElementById('heroPlayBtn').addEventListener('click', () => {
    if (state.videos[0]) openVideoModal(state.videos[0], 0);
  });
  document.getElementById('heroAboutBtn').addEventListener('click', () => switchTab('about'));
  document.getElementById('teaserAboutBtn').addEventListener('click', () => switchTab('about'));

  ['searchInput', 'durationFilter', 'focusFilter', 'levelFilter'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderVideos);
    document.getElementById(id).addEventListener('change', renderVideos);
  });
  document.getElementById('resetFiltersBtn').addEventListener('click', resetFilters);
  document.getElementById('emptyResetBtn').addEventListener('click', resetFilters);

  document.querySelectorAll('.activate-abo-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setSubscribed(true);
      switchTab('entdecken');
    });
  });
  document.getElementById('cancelTrialBtn').addEventListener('click', () => setSubscribed(false));

  document.getElementById('addLookRowBtn').addEventListener('click', () => addLookRow());
  document.getElementById('uploadForm').addEventListener('submit', handleUploadSubmit);

  document.getElementById('closeModalBtn').addEventListener('click', closeVideoModal);
  document.getElementById('modalBackdrop').addEventListener('click', closeVideoModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.activeVideo) closeVideoModal();
  });

  updateSubUI();
  addLookRow({ name: '', brand: '', price: '', url: '' });
  renderPrograms();
  fetchVideos();
})();
