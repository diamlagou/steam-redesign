(function () {
  "use strict";

  const OFF_KEY = "steam16_tracking_off";
  const SESSION_KEY = "steam16_session_id";
  const SEQ_KEY = "steam16_seq";
  const PHASE_KEY = "steam16_test_phase";
  const LOG_KEY = "steam16_event_log";
  const UI_VERSION = "final-v1";
  const MIN_VISIBLE_MS = 300;
  const ALLOWED_FIELDS = [
    "result_count", "keyword_length", "filter_count", "zh", "tag_count",
    "players", "price", "sale", "game_id", "visible_ms", "reason",
    "logged_in", "rating", "field", "score", "mode", "result",
    "gpu_level", "pass_count", "warn_count", "unknown_count"
  ];

  const body = document.body;
  const pageId = (body && body.dataset.pageId) || "unknown";
  const apiUrl = (body && body.dataset.eventUrl) || "/api/events/";

  let memorySession = null;
  let memorySeq = 0;
  let visibleStartedAt = null;

  function storageGet(storage, key) {
    try {
      return storage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function storageSet(storage, key, value) {
    try {
      storage.setItem(key, value);
    } catch (error) {
      return;
    }
  }

  function storageRemove(storage, key) {
    try {
      storage.removeItem(key);
    } catch (error) {
      return;
    }
  }

  function newId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  }

  function sessionId() {
    let id = storageGet(sessionStorage, SESSION_KEY) || memorySession;
    if (!id) {
      id = newId();
    }
    memorySession = id;
    storageSet(sessionStorage, SESSION_KEY, id);
    return id;
  }

  function nextSeq() {
    const stored = parseInt(storageGet(sessionStorage, SEQ_KEY), 10);
    const current = Number.isNaN(stored) ? memorySeq : Math.max(stored, memorySeq);
    memorySeq = current + 1;
    storageSet(sessionStorage, SEQ_KEY, String(memorySeq));
    return memorySeq;
  }

  function applyTestParam() {
    const value = new URLSearchParams(window.location.search).get("test");
    if (value === "1") {
      storageSet(sessionStorage, PHASE_KEY, "self_test");
    } else if (value === "0") {
      storageRemove(sessionStorage, PHASE_KEY);
    }
  }

  function testPhase() {
    return storageGet(sessionStorage, PHASE_KEY) || "visit";
  }

  function isEnabled() {
    return storageGet(localStorage, OFF_KEY) !== "1";
  }

  function csrfToken() {
    const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
    if (match) {
      return decodeURIComponent(match[1]);
    }
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.content : "";
  }

  function cleanData(data) {
    const cleaned = {};
    if (!data || typeof data !== "object") {
      return cleaned;
    }
    ALLOWED_FIELDS.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(data, key) && data[key] !== undefined) {
        cleaned[key] = data[key];
      }
    });
    return cleaned;
  }

  function remember(event) {
    let log = [];
    try {
      log = JSON.parse(storageGet(sessionStorage, LOG_KEY) || "[]");
    } catch (error) {
      log = [];
    }
    log.push(event);
    storageSet(sessionStorage, LOG_KEY, JSON.stringify(log.slice(-200)));
  }

  function send(event) {
    const token = csrfToken();
    if (!token) {
      return;
    }
    try {
      fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": token
        },
        body: JSON.stringify(event),
        credentials: "same-origin",
        keepalive: true
      }).catch(function () {
        return null;
      });
    } catch (error) {
      return;
    }
  }

  function track(eventType, targetId, data) {
    if (!isEnabled()) {
      return null;
    }
    const event = {
      event_id: newId(),
      session_id: sessionId(),
      seq: nextSeq(),
      event_type: eventType,
      page_id: pageId,
      target_id: targetId || "",
      occurred_at: new Date().toISOString(),
      ui_version: UI_VERSION,
      test_phase: testPhase(),
      data: cleanData(data)
    };
    remember(event);
    send(event);
    return event;
  }

  function startVisibleTimer() {
    if (!isEnabled() || document.visibilityState !== "visible" || visibleStartedAt !== null) {
      return;
    }
    visibleStartedAt = performance.now();
  }

  function flushVisibleTime(reason) {
    if (visibleStartedAt === null) {
      return;
    }
    const visibleMs = Math.round(performance.now() - visibleStartedAt);
    visibleStartedAt = null;
    if (visibleMs >= MIN_VISIBLE_MS) {
      track("page_duration", "page", { visible_ms: visibleMs, reason: reason });
    }
  }

  function countSelected(form) {
    if (!form) {
      return 0;
    }
    return Array.prototype.filter.call(
      form.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked'),
      function (input) {
        return input.value !== "";
      }
    ).length;
  }

  function onClick(event) {
    const element = event.target.closest("[data-track]");
    if (!element) {
      return;
    }
    const data = {};
    if (element.dataset.gameId) {
      data.game_id = parseInt(element.dataset.gameId, 10);
    }
    if (element.form && (element.dataset.track === "quick_search_submit" || element.dataset.track === "filter_apply")) {
      data.filter_count = countSelected(element.form);
    }
    track(element.dataset.trackType || "nav_click", element.dataset.track, data);
  }

  function trackSearchResults() {
    const results = document.getElementById("search-results");
    if (!results) {
      return;
    }
    const d = results.dataset;
    const resultCount = parseInt(d.resultCount, 10) || 0;
    const keywordLength = parseInt(d.keywordLength, 10) || 0;
    const tagCount = parseInt(d.tagCount, 10) || 0;
    const filterCount = (d.zh === "1" ? 1 : 0) + tagCount + (d.players ? 1 : 0) + (d.price ? 1 : 0) + (d.sale === "1" ? 1 : 0);

    if (keywordLength > 0) {
      track("search", "keyword", { keyword_length: keywordLength, result_count: resultCount });
    }
    if (filterCount > 0) {
      track("filter_change", "filters", {
        filter_count: filterCount,
        zh: d.zh === "1",
        tag_count: tagCount,
        players: d.players || "any",
        price: d.price || "any",
        sale: d.sale === "1",
        result_count: resultCount
      });
    }
  }

  function trackInvalidForm() {
    const invalid = document.querySelector("[data-form-invalid]");
    if (invalid) {
      track("form_invalid", invalid.dataset.formInvalid, { reason: "server_validation" });
    }
  }

  function updateToggle() {
    const button = document.getElementById("tracking-toggle");
    if (button) {
      button.textContent = isEnabled() ? "停止記錄" : "恢復記錄";
    }
  }

  function start() {
    if (isEnabled()) {
      return;
    }
    storageRemove(localStorage, OFF_KEY);
    track("page_view", "page", { logged_in: body.dataset.loggedIn === "1", reason: "resume" });
    startVisibleTimer();
    updateToggle();
  }

  function stop() {
    if (!isEnabled()) {
      return;
    }
    flushVisibleTime("stop");
    storageSet(localStorage, OFF_KEY, "1");
    updateToggle();
  }

  function read() {
    try {
      return JSON.parse(storageGet(sessionStorage, LOG_KEY) || "[]");
    } catch (error) {
      return [];
    }
  }

  function init() {
    applyTestParam();
    updateToggle();

    const toggle = document.getElementById("tracking-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        if (isEnabled()) {
          stop();
        } else {
          start();
        }
      });
    }

    document.addEventListener("click", onClick, true);

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") {
        flushVisibleTime("hidden");
      } else {
        startVisibleTimer();
      }
    });

    window.addEventListener("pagehide", function () {
      flushVisibleTime("pagehide");
    });

    window.addEventListener("pageshow", function (event) {
      if (event.persisted) {
        track("page_view", "page", { logged_in: body.dataset.loggedIn === "1", reason: "back_forward" });
        startVisibleTimer();
      }
    });

    track("page_view", "page", { logged_in: body.dataset.loggedIn === "1" });
    trackSearchResults();
    trackInvalidForm();
    startVisibleTimer();
  }

  window.UITracker = {
    track: track,
    start: start,
    stop: stop,
    isEnabled: isEnabled,
    read: read
  };

  init();
})();
