(() => {
  "use strict";

  const home = document.getElementById("home");
  const scene = home.querySelector(".room-scene");
  const actor = scene.querySelector(".room-actor");
  const friend = document.getElementById("room-friend");
  const computer = scene.querySelector(".room-computer");
  const browser = document.getElementById("profile-browser");
  const maximize = document.getElementById("ie-maximize");
  const directions = new Map([
    ["ArrowLeft", [-1, 0]], ["ArrowRight", [1, 0]],
    ["ArrowUp", [0, -1]], ["ArrowDown", [0, 1]]
  ]);

  // Foot positions use the room illustration's 1280 × 720 coordinate system.
  const width = 1280, height = 720;
  const floor = {
    back: [688, 436], left: [294, 590], front: [591, 685], right: [946, 560]
  };
  const stool = {x: 431, y: 486};
  const deskApproach = {x: 515, y: 540};
  let x = width * 0.52, y = height * 0.77;
  let destination = null, frame = 0, lastTime = 0;
  let seated = false, openTimer;
  const pressed = new Set();

  function edgeX(start, end, atY) {
    return start[0] + (end[0] - start[0]) * (atY - start[1]) / (end[1] - start[1]);
  }

  function floorPoint(nextX, nextY) {
    const {back, left, front, right} = floor;
    const footY = Math.min(front[1], Math.max(back[1], nextY));
    const minX = footY < left[1] ? edgeX(back, left, footY) : edgeX(left, front, footY);
    const maxX = footY < right[1] ? edgeX(back, right, footY) : edgeX(right, front, footY);
    return {x: Math.min(maxX, Math.max(minX, nextX)), y: footY};
  }

  function place(next) {
    x = next.x;
    y = next.y;
    actor.style.left = (100 * x / width) + "%";
    actor.style.top = (100 * y / height) + "%";
  }

  function move(dx, dy) {
    const next = floorPoint(x + dx, y + dy);
    if (Math.abs(next.x - x) > 0.1) actor.classList.toggle("face-right", next.x > x);
    actor.classList.toggle("walking", Math.abs(next.x - x) + Math.abs(next.y - y) > 0.1);
    place(next);
    // The approach overlaps the walkable floor just in front of the painted stool.
    if (((x - 439) / 108) ** 2 + ((y - 510) / 72) ** 2 <= 1) sitAtDesk();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    destination = null;
    pressed.clear();
    actor.classList.remove("walking");
  }

  function sitAtDesk() {
    stop();
    seated = true;
    actor.classList.remove("face-right");
    actor.classList.add("seated");
    document.getElementById("room-speech").textContent = "";
    place(stool);
    openTimer = setTimeout(() => {
      if (seated && !home.hidden && !document.hidden) browser.showModal();
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600);
  }

  function leaveDesk() {
    clearTimeout(openTimer);
    if (!seated) return;
    seated = false;
    actor.classList.remove("seated");
    place({x: 565, y: 555});
  }

  function setMaximized(value) {
    browser.classList.toggle("maximized", value);
    const label = value ? "이전 크기로" : "창 최대화";
    maximize.setAttribute("aria-label", label);
    maximize.title = label;
  }
  maximize.addEventListener("click", () => setMaximized(!browser.classList.contains("maximized")));
  browser.addEventListener("close", () => {
    leaveDesk();
    setMaximized(false);
    if (!home.hidden) friend.focus({preventScroll: true});
  });

  function walk(time) {
    const stride = 270 * Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    let dx = 0, dy = 0;
    if (destination) {
      dx = destination.x - x;
      dy = destination.y - y;
      if (Math.hypot(dx, dy) <= stride) {
        move(dx, dy);
        stop();
        return;
      }
    } else {
      for (const key of pressed) {
        const [sx, sy] = directions.get(key);
        dx += sx;
        dy += sy;
      }
    }
    const length = Math.hypot(dx, dy) || 1;
    move(stride * dx / length, stride * dy / length);
    if (!seated) frame = requestAnimationFrame(walk);
  }

  function start() {
    if (frame || seated) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(walk);
  }

  function acceptsArrows(target) {
    return target === document.body || target === document.documentElement ||
      target === home || target === home.parentElement || scene.contains(target);
  }

  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && seated && !browser.open) leaveDesk();
    if (home.hidden || seated || !directions.has(event.key) || !acceptsArrows(event.target) ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (pressed.has(event.key)) return;
    destination = null;
    pressed.add(event.key);
    const [dx, dy] = directions.get(event.key);
    move(dx * 12, dy * 12);
    start();
  });
  window.addEventListener("keyup", event => {
    if (pressed.delete(event.key) && !pressed.size) stop();
  });

  scene.addEventListener("click", event => {
    if (seated) return;
    if (computer.contains(event.target)) {
      pressed.clear();
      destination = deskApproach;
      start();
      return;
    }
    if (friend.contains(event.target)) { stop(); return; }
    const rect = scene.getBoundingClientRect();
    const targetX = (event.clientX - rect.left) * width / rect.width;
    const targetY = (event.clientY - rect.top) * height / rect.height;
    const point = floorPoint(targetX, targetY);
    friend.focus({preventScroll: true});
    if (Math.hypot(point.x - targetX, point.y - targetY) > 20) return;
    pressed.clear();
    destination = point;
    start();
  });
  document.addEventListener("focusin", event => { if (!acceptsArrows(event.target)) stop(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
      if (!browser.open) leaveDesk();
    }
  });
  window.addEventListener("blur", stop);
  function exitRoom() {
    stop();
    leaveDesk();
    if (browser.open) browser.close();
  }
  window.addEventListener("pagehide", exitRoom);
  window.addEventListener("hashchange", exitRoom);
})();
