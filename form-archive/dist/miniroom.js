(() => {
  "use strict";

  const home = document.getElementById("home");
  const scene = home.querySelector(".room-scene");
  const actor = scene.querySelector(".room-actor");
  const friend = document.getElementById("room-friend");
  const computer = scene.querySelector(".room-computer");
  const screen = scene.querySelector(".crt-screen");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const browser = document.getElementById("profile-browser");
  const maximize = document.getElementById("ie-maximize");
  const titlebar = browser.querySelector(".ie-titlebar");
  let drag = null;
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
  const deskApproach = {x: 475, y: 546};
  const besideStool = {x: 447, y: 525};
  let x = width * 0.52, y = height * 0.77;
  let destination = null, frame = 0, lastTime = 0;
  let deskVisit = null;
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

  function roomPosition(point) {
    return {left: (100 * point.x / width) + "%", top: (100 * point.y / height) + "%"};
  }

  function place(next) {
    x = next.x;
    y = next.y;
    Object.assign(actor.style, roomPosition(next));
  }

  function move(dx, dy) {
    const requestedX = x + dx;
    const next = floorPoint(requestedX, y + dy);
    // At the back corner, pressing left should continue along the wall to the desk.
    const atDeskEdge = pressed.size > 0 && dx <= 0 && dy <= 0 &&
      requestedX < next.x - 0.05 && next.x >= 365 && (next.x <= 610 || dx < 0);
    if (Math.abs(next.x - x) > 0.1) actor.classList.toggle("face-right", next.x > x);
    actor.classList.toggle("walking", Math.abs(next.x - x) + Math.abs(next.y - y) > 0.1);
    const towardChair = (next.x - x) * (besideStool.x - x) + (next.y - y) * (besideStool.y - y);
    place(next);
    const nearStool = ((x - 454) / 48) ** 2 + ((y - 530) / 45) ** 2 <= 1;
    if (atDeskEdge || (nearStool && (towardChair > 0 || destination === deskApproach))) sitAtDesk();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    destination = null;
    pressed.clear();
    actor.classList.remove("walking");
  }

  async function sitAtDesk() {
    stop();
    const visit = {entry: {x, y}, cancelStep: null, opened: false};
    deskVisit = visit;
    document.getElementById("room-speech").textContent = "";
    const animate = !reducedMotion.matches && typeof actor.animate === "function";

    function play(element, keyframes, duration, easing = "ease-in-out") {
      if (animate) {
        const effect = element.animate(keyframes, {duration, easing});
        visit.cancelStep = () => effect.cancel();
        return effect.finished;
      }
      // Each pose still needs reading time when continuous movement is disabled.
      return new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, duration);
        visit.cancelStep = () => {
          clearTimeout(timer);
          reject(new DOMException("Desk visit cancelled", "AbortError"));
        };
      });
    }

    try {
      if (animate) {
        actor.classList.toggle("face-right", besideStool.x > x);
        actor.classList.add("walking");
        const distance = Math.hypot(besideStool.x - x, besideStool.y - y);
        const route = [roomPosition(visit.entry)];
        if (distance > 96) route.push(roomPosition(deskApproach));
        route.push(roomPosition(besideStool));
        await play(actor, route, Math.min(1200, Math.max(340, distance * 9)), "ease-out");
      }
      place(besideStool);
      actor.classList.remove("walking", "face-right");
      actor.dataset.pose = "side";
      await play(friend, [{rotate: "0deg"}, {rotate: "-5deg", offset: .45}, {rotate: "0deg"}], 360);
      actor.dataset.pose = "back";
      // Rise onto the cushion, then settle down onto it.
      await play(actor, [roomPosition(besideStool), {...roomPosition({x: 435, y: 477}), offset: .68}, roomPosition(stool)], 480);
      place(stool);
      actor.dataset.pose = "seated";
      await play(friend, [{rotate: "0deg"}, {rotate: "-5deg", offset: .6}, {rotate: "-2deg"}], 400);
      scene.classList.add("screen-on");
      await play(screen, [
        {opacity: .15, scale: ".8 .08"}, {opacity: 1, scale: "1 .2", offset: .3},
        {opacity: 1, scale: "1 1", offset: .65}, {opacity: 1, scale: "1 1"}
      ], 520);
      if (deskVisit !== visit || home.hidden || document.hidden) return;
      browser.showModal();
      visit.opened = true;
    } catch (error) {
      if (error.name !== "AbortError") {
        leaveDesk();
        throw error;
      }
    }
  }

  function leaveDesk() {
    if (!deskVisit) return;
    const visit = deskVisit;
    deskVisit = null;
    visit.cancelStep?.();
    actor.classList.remove("walking", "face-right");
    delete actor.dataset.pose;
    scene.classList.remove("screen-on");
    place(visit.opened ? {x: 565, y: 555} : visit.entry);
  }

  function positionWindow(left, top) {
    const rect = browser.getBoundingClientRect();
    const viewport = document.documentElement;
    // Leave the controls and a piece of the title available to drag back into view.
    const visibleTitle = Math.min(rect.width, maximize.parentElement.offsetWidth + 64);
    const minLeft = visibleTitle - rect.width;
    const maxLeft = Math.max(0, viewport.clientWidth - rect.width);
    const maxTop = Math.max(0, viewport.clientHeight - titlebar.offsetHeight - 8);
    browser.style.setProperty("--window-left", Math.max(minLeft, Math.min(left, maxLeft)) + "px");
    browser.style.setProperty("--window-top", Math.max(0, Math.min(top, maxTop)) + "px");
    browser.classList.add("moved");
  }

  function fitMovedWindow() {
    if (!browser.open || !browser.classList.contains("moved") || browser.classList.contains("maximized")) return;
    const rect = browser.getBoundingClientRect();
    positionWindow(rect.left, rect.top);
  }

  function finishDrag() {
    if (!drag) return;
    const id = drag.id;
    drag = null;
    if (titlebar.hasPointerCapture(id)) titlebar.releasePointerCapture(id);
    titlebar.classList.remove("dragging");
  }

  titlebar.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || drag ||
        event.target.closest(".ie-controls") || browser.classList.contains("maximized")) return;
    const rect = browser.getBoundingClientRect();
    drag = {id: event.pointerId, x: event.clientX - rect.left, y: event.clientY - rect.top};
    titlebar.setPointerCapture(event.pointerId);
    titlebar.classList.add("dragging");
  });
  titlebar.addEventListener("pointermove", event => {
    if (event.pointerId === drag?.id) positionWindow(event.clientX - drag.x, event.clientY - drag.y);
  });
  titlebar.addEventListener("lostpointercapture", event => {
    if (event.pointerId === drag?.id) finishDrag();
  });
  titlebar.querySelector("h2").addEventListener("keydown", event => {
    const direction = directions.get(event.key);
    if (!direction || browser.classList.contains("maximized") || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const rect = browser.getBoundingClientRect();
    positionWindow(rect.left + direction[0] * 16, rect.top + direction[1] * 16);
  });
  window.addEventListener("resize", fitMovedWindow);
  window.addEventListener("blur", finishDrag);

  function setMaximized(value) {
    finishDrag();
    browser.classList.toggle("maximized", value);
    if (!value) fitMovedWindow();
    const label = value ? "이전 크기로" : "창 최대화";
    maximize.setAttribute("aria-label", label);
    maximize.title = label;
  }
  maximize.addEventListener("click", () => setMaximized(!browser.classList.contains("maximized")));
  browser.addEventListener("close", () => {
    leaveDesk();
    browser.classList.remove("moved");
    browser.style.removeProperty("--window-left");
    browser.style.removeProperty("--window-top");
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
        if (!deskVisit) stop();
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
    if (!deskVisit) frame = requestAnimationFrame(walk);
  }

  function start() {
    if (frame || deskVisit) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(walk);
  }

  function acceptsArrows(target) {
    return target === document.body || target === document.documentElement ||
      target === home || target === home.parentElement || scene.contains(target) ||
      target.matches?.('a[href="#home"]');
  }

  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && deskVisit && !browser.open) leaveDesk();
    if (home.hidden || browser.open || !directions.has(event.key) || !acceptsArrows(event.target) ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (deskVisit || pressed.has(event.key)) return;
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
    if (deskVisit) return;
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
  function pauseRoom() {
    stop();
    if (!browser.open) leaveDesk();
  }
  document.addEventListener("focusin", event => { if (!acceptsArrows(event.target)) pauseRoom(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseRoom();
  });
  window.addEventListener("blur", pauseRoom);
  function exitRoom() {
    stop();
    leaveDesk();
    if (browser.open) browser.close();
  }
  window.addEventListener("pagehide", exitRoom);
  window.addEventListener("hashchange", exitRoom);
})();
