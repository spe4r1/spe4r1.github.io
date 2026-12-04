(() => {
  "use strict";

  const portfolio = window.portfolio;
  const book = document.querySelector(".book");
  const sheets = book.querySelector(".sheets");
  const reader = Boolean(document.getElementById("reader"));
  const prefix = reader ? "index.html" : "";
  const homeLink = (tab) => prefix + "#" + tab;
  const tabs = [["home", "홈"], ["about", "프로필"], ["experience", "다이어리"], ["projects", "사진첩"], ["contact", "연락처"]];

  const mast = document.createElement("header");
  mast.className = "book-mast";
  const titleTag = reader ? "div" : "h1";
  mast.innerHTML = `<div class="counts"><span>DIARY <b></b></span><i></i><span>PHOTO <b></b></span></div>
    <${titleTag} class="book-title"><a href="${homeLink("home")}"><span class="pixel-heart" aria-hidden="true"></span> SPE4R의 미니홈피</a></${titleTag}>`;
  const [diaryCount, albumCount] = mast.querySelectorAll("b");
  diaryCount.textContent = String(portfolio.resume.flatMap(group => group.entries).length).padStart(2, "0");
  albumCount.textContent = String(portfolio.projects.length).padStart(2, "0");
  book.prepend(mast);

  const navigation = document.createElement("nav");
  navigation.className = "book-tabs";
  navigation.setAttribute("aria-label", "미니홈피 메뉴");
  for (const [key, label] of tabs) {
    const link = document.createElement("a");
    link.href = homeLink(key);
    link.dataset.tab = key;
    link.textContent = label;
    navigation.append(link);
  }
  mast.after(navigation);

  const profile = document.createElement("aside");
  profile.className = "paper sidebar";
  profile.setAttribute("aria-label", "미니홈피 주인");
  profile.innerHTML = `<div class="owner">
    <div class="portrait"><canvas width="32" height="38" aria-hidden="true"></canvas></div>
    <div class="owner-info"><span class="owner-label">PROFILE</span><a class="owner-name" href="${homeLink("about")}"></a>
    <p class="owner-interests"></p></div></div>
    <div class="sidebar-footer"><div class="music-player"><div class="player-head"><span>♪ BGM</span><i class="equalizer" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i></div>
    <div class="player-controls"><button type="button" class="play-music" aria-label="배경음악 재생" aria-pressed="false">▶</button><span>창가의 오후</span></div>
    <audio loop preload="none" src="assets/window-seat.wav"></audio><span class="sr-only" role="status"></span></div></div>`;
  profile.querySelector(".owner-name").textContent = portfolio.name;
  profile.querySelector(".owner-interests").textContent = portfolio.interests.join(" · ");
  const currentProject = new URLSearchParams(location.search).get("project");
  const destinations = portfolio.projects.filter(project => project.slug !== currentProject);
  if (destinations.length) {
    const wave = document.createElement("a");
    wave.className = "wave-link";
    wave.textContent = "프로젝트 파도타기";
    wave.title = "사진첩에서 프로젝트 한 편 열기";
    function chooseProject() {
      const project = destinations[Math.floor(Math.random() * destinations.length)];
      wave.href = "article.html?project=" + encodeURIComponent(project.slug);
    }
    chooseProject();
    window.addEventListener("pageshow", chooseProject);
    profile.querySelector(".sidebar-footer").append(wave);
  }
  sheets.prepend(profile);
  const rings = document.createElement("div");
  rings.className = "rings";
  rings.setAttribute("aria-hidden", "true");
  rings.innerHTML = "<i></i><i></i><i></i><i></i>";
  sheets.append(rings);

  // A screen-headed pixel mascot shared by the portrait and the room.
  function drawMinimi(canvas) {
    const c = canvas.getContext("2d");
    if (!c) return;
    const ink = "#3f5057", shell = "#e0dbc3", light = "#fff5d8", shade = "#a8aba0";
    function rect(x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h); }
    rect(7,35,18,1,"#698a8c66"); rect(10,36,13,1,"#698a8c55");
    rect(10,29,4,5,ink); rect(18,29,4,5,ink);
    rect(8,33,7,2,ink); rect(17,33,7,2,ink);
    rect(10,32,3,2,"#66858a"); rect(18,32,3,2,"#66858a");
    rect(8,22,15,8,ink); rect(9,23,13,6,"#54838b"); rect(9,23,3,6,"#82b0ac");
    rect(13,23,5,3,"#e5ca75"); rect(14,25,4,2,"#b98e48");
    rect(5,24,3,5,ink); rect(5,25,2,3,light);
    rect(23,23,3,4,ink); rect(25,21,3,4,ink); rect(25,21,2,3,light);
    rect(13,3,2,3,ink); rect(11,1,2,3,ink); rect(10,0,2,2,"#e6ad67");
    rect(6,5,18,1,ink); rect(4,6,22,1,ink); rect(3,7,24,14,ink);
    rect(4,21,22,1,ink); rect(6,22,18,1,ink);
    rect(5,7,20,14,shell); rect(4,8,1,11,light); rect(6,6,17,2,light);
    rect(23,8,3,12,shade); rect(6,20,17,2,shade);
    rect(6,9,16,10,ink); rect(7,10,14,8,"#263e4b");
    rect(7,10,13,1,"#53727a"); rect(9,12,2,3,"#99edcf"); rect(16,12,2,3,"#99edcf");
    rect(12,16,3,1,"#99edcf"); rect(8,16,2,1,"#db9c8c"); rect(18,16,2,1,"#db9c8c");
    rect(23,12,2,1,"#778780"); rect(23,14,2,1,"#778780"); rect(23,18,1,1,"#d37753");
    if (canvas.classList.contains("step-sprite")) {
      c.clearRect(4,30,23,5);
      rect(8,30,5,3,ink); rect(6,32,6,2,ink); rect(7,31,3,2,"#66858a");
      rect(18,30,4,2,ink); rect(20,31,5,2,ink); rect(21,31,3,1,"#66858a");
    }
    if (canvas.classList.contains("side-sprite")) {
      c.clearRect(2,5,27,18);
      rect(8,5,15,17,ink); rect(6,7,19,13,ink); rect(8,7,15,14,shell);
      rect(8,6,13,2,light); rect(7,9,4,10,"#263e4b"); rect(7,12,2,3,"#99edcf");
      rect(12,8,1,12,shade); rect(22,8,2,12,shade);
      for (let row = 10; row < 16; row += 2) rect(15,row,5,1,"#89968e");
      c.clearRect(23,22,6,5); rect(18,23,4,5,ink); rect(18,26,3,2,light);
    }
    const sitting = canvas.classList.contains("seated-sprite");
    if (sitting || canvas.classList.contains("back-sprite")) {
      rect(5,8,18,12,shell); rect(5,8,2,11,shade);
      for (let row = 10; row < 16; row += 2) rect(10,row,9,1,"#89968e");
      rect(17,17,4,2,light); rect(19,17,2,1,shade);
      c.clearRect(23,21,6,6); rect(10,23,12,5,"#54838b"); rect(19,23,3,5,"#82b0ac");
    }
    if (sitting) {
      c.clearRect(0,23,32,15);
      rect(9,22,14,7,ink); rect(10,23,12,5,"#54838b"); rect(19,23,3,5,"#82b0ac");
      rect(5,22,5,4,ink); rect(4,21,4,3,light);
      rect(9,28,14,3,ink); rect(8,27,7,2,"#6b8b93");
      rect(8,29,4,4,ink); rect(5,32,7,2,ink); rect(6,31,4,2,"#9aa8a5");
    }
  }
  for (const canvas of document.querySelectorAll(".portrait canvas, .room-friend canvas, .ie-avatar")) drawMinimi(canvas);

  const music = profile.querySelector("audio");
  const play = profile.querySelector(".play-music");
  const player = profile.querySelector(".music-player");
  const musicStatus = player.querySelector('[role="status"]');
  music.volume = .34;
  function showPlayback() {
    const playing = !music.paused;
    player.classList.toggle("playing", playing);
    play.textContent = playing ? "Ⅱ" : "▶";
    play.setAttribute("aria-pressed", String(playing));
    play.setAttribute("aria-label", playing ? "배경음악 일시정지" : "배경음악 재생");
  }
  play.addEventListener("click", async () => {
    if (music.paused) {
      try { await music.play(); musicStatus.textContent = ""; }
      catch { musicStatus.textContent = "음악을 재생할 수 없습니다."; }
    } else music.pause();
  });
  music.addEventListener("play", showPlayback);
  music.addEventListener("pause", showPlayback);
  window.addEventListener("pagehide", () => music.pause());

  function selectTab(key) {
    for (const link of navigation.querySelectorAll("a")) {
      if (link.dataset.tab === key) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  }
  if (reader) { selectTab("projects"); return; }

  const main = document.getElementById("main");
  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    main.focus();
  });
  const leaves = [...main.querySelectorAll(".leaf")];
  const aliases = { top: "home", main: "home", articles: "projects" };
  function openPage() {
    const hash = location.hash.slice(1);
    const year = /^year-\d{4}$/.test(hash);
    const key = year ? "experience" : (aliases[hash] || hash || "home");
    const current = leaves.find(leaf => leaf.id === key) || leaves[0];
    for (const leaf of leaves) leaf.hidden = leaf !== current;
    selectTab(current.id);
    main.scrollTop = 0;
    if (year) requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({block: "start"}));
  }
  window.addEventListener("hashchange", openPage);
  openPage();

  const greetings = ["반가워요!", "제 공부방에 오신 걸 환영해요.", "사진첩에서 프로젝트를 만나보세요!"];
  let greeting = 0, timer;
  const speech = document.getElementById("room-speech");
  function sayHi() {
    clearTimeout(timer);
    speech.textContent = greetings[greeting++ % greetings.length];
    timer = setTimeout(() => { speech.textContent = ""; }, 3400);
  }
  document.getElementById("room-friend").addEventListener("click", sayHi);
  document.getElementById("say-hi").addEventListener("click", sayHi);
})();
