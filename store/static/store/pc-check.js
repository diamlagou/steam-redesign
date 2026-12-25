(function () {
  "use strict";

  const section = document.getElementById("requirements");
  if (!section) {
    return;
  }

  const req = {
    threads: parseInt(section.dataset.reqThreads, 10) || 2,
    gpu: parseInt(section.dataset.reqGpu, 10) || 1,
    memory: parseInt(section.dataset.reqMemory, 10) || 4,
    storage: parseInt(section.dataset.reqStorage, 10) || 10
  };
  const summary = document.getElementById("pc-summary");
  const page = document.getElementById("game-page");
  const gameId = page ? parseInt(page.dataset.gameId, 10) : null;
  const MANUAL_KEY = "steam16_pc_manual";

  const GPU_LABELS = {
    1: "內建顯示晶片（Intel UHD、Iris 等）",
    2: "入門獨立顯卡（GTX 1050、GTX 750 Ti 等）",
    3: "中階獨立顯卡（GTX 1060、GTX 1660 等）",
    4: "高階獨立顯卡（RTX 2060、RTX 3060 以上）"
  };

  const MANUAL_OPTIONS = {
    gpu: [[1, GPU_LABELS[1]], [2, GPU_LABELS[2]], [3, GPU_LABELS[3]], [4, GPU_LABELS[4]]],
    memory: [[4, "4 GB"], [8, "8 GB"], [16, "16 GB"], [32, "32 GB 以上"]],
    storage: [[10, "10 GB 以下"], [50, "約 50 GB"], [100, "約 100 GB"], [500, "500 GB 以上"]]
  };

  function loadManual() {
    try {
      return JSON.parse(localStorage.getItem(MANUAL_KEY) || "{}") || {};
    } catch (error) {
      return {};
    }
  }

  function saveManual(key, value) {
    const data = loadManual();
    data[key] = value;
    try {
      localStorage.setItem(MANUAL_KEY, JSON.stringify(data));
    } catch (error) {
      return;
    }
  }

  function detectOs() {
    const ua = navigator.userAgent || "";
    if (/Android/i.test(ua)) {
      return { name: "Android 手機／平板", windows: false, mobile: true };
    }
    if (/iPhone|iPad|iPod/i.test(ua)) {
      return { name: "iPhone／iPad", windows: false, mobile: true };
    }
    if (/Windows NT 10/i.test(ua)) {
      return { name: "Windows 10 或 11", windows: true };
    }
    if (/Windows/i.test(ua)) {
      return { name: "較舊的 Windows", windows: false };
    }
    if (/Mac OS X|Macintosh/i.test(ua)) {
      return { name: "macOS", windows: false };
    }
    if (/CrOS/i.test(ua)) {
      return { name: "ChromeOS", windows: false };
    }
    if (/Linux/i.test(ua)) {
      return { name: "Linux", windows: false };
    }
    return { name: "無法判斷", windows: null };
  }

  function detectGpuName() {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) {
        return "";
      }
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      return String(name || "");
    } catch (error) {
      return "";
    }
  }

  function cleanGpuName(name) {
    const angle = name.match(/ANGLE \([^,]*,\s*([^,]+?)(?:\s+\(0x[0-9a-f]+\))?\s*(?:Direct3D|,|\))/i);
    let result = angle ? angle[1] : name;
    result = result.replace(/\s*\(0x[0-9a-f]+\)/ig, "").replace(/Direct3D.*$/i, "").trim();
    return result.slice(0, 60);
  }

  function gpuLevel(name) {
    const n = name.toUpperCase();
    if (!n || /SWIFTSHADER|LLVMPIPE|SOFTWARE|MICROSOFT BASIC/.test(n)) {
      return 0;
    }
    if (/APPLE M\d+ (PRO|MAX|ULTRA)/.test(n)) {
      return 4;
    }
    if (/APPLE M\d+/.test(n)) {
      return 3;
    }
    let m = n.match(/RTX\s*A?(\d{4})/);
    if (m) {
      return /50$/.test(m[1]) ? 3 : 4;
    }
    m = n.match(/GTX\s*(\d{3,4})/);
    if (m) {
      const num = parseInt(m[1], 10);
      if (num >= 1600 || (num >= 1060 && num < 1100)) {
        return 3;
      }
      return 2;
    }
    m = n.match(/RX\s*(\d{3,4})/);
    if (m) {
      const num = parseInt(m[1], 10);
      if (num >= 5600) {
        return 4;
      }
      if (num >= 470) {
        return 3;
      }
      return 2;
    }
    if (/ARC/.test(n) && /INTEL/.test(n)) {
      return 3;
    }
    if (/MX\s*\d{3}/.test(n)) {
      return 2;
    }
    if (/INTEL|UHD|IRIS|HD GRAPHICS|RADEON\(TM\) GRAPHICS|RADEON GRAPHICS|VEGA|ADRENO|MALI|POWERVR/.test(n)) {
      return 1;
    }
    return 0;
  }

  function row(key) {
    return section.querySelector('tr[data-req="' + key + '"]');
  }

  function setRow(key, valueHtml, state) {
    const tr = row(key);
    if (!tr) {
      return;
    }
    tr.querySelector(".pc-value").innerHTML = valueHtml;
    const cell = tr.querySelector(".pc-result");
    const text = { ok: "✓ 符合", warn: "⚠ 可能不足", unknown: "？ 請選擇" }[state];
    cell.textContent = text;
    cell.className = "pc-result res-" + state;
    tr.dataset.state = state;
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function manualSelect(key, prefix) {
    const manual = loadManual();
    const options = MANUAL_OPTIONS[key].map(function (opt) {
      const selected = String(manual[key]) === String(opt[0]) ? " selected" : "";
      return '<option value="' + opt[0] + '"' + selected + ">" + escapeHtml(opt[1]) + "</option>";
    }).join("");
    return (prefix ? escapeHtml(prefix) + "<br>" : "") +
      '<select data-manual="' + key + '" aria-label="自己選擇">' +
      '<option value="">自己選擇…</option>' + options + "</select>";
  }

  function manualState(key, need) {
    const value = parseInt(loadManual()[key], 10);
    if (!value) {
      return "unknown";
    }
    return value >= need ? "ok" : "warn";
  }

  let lastDetected = null;

  function render() {
    const d = lastDetected;

    if (d.os.windows === true) {
      setRow("os", escapeHtml(d.os.name), "ok");
    } else if (d.os.windows === false) {
      setRow("os", escapeHtml(d.os.name), "warn");
    } else {
      setRow("os", "無法判斷", "unknown");
    }

    if (d.threads) {
      setRow("cpu", d.threads + " 執行緒<br><small class=\"muted\">讀不到型號</small>", d.threads >= req.threads ? "ok" : "warn");
    } else {
      setRow("cpu", "無法偵測", "unknown");
    }

    if (d.gpuLevel) {
      setRow("gpu", escapeHtml(d.gpuName) + "<br><small class=\"muted\">估計：" + escapeHtml(GPU_LABELS[d.gpuLevel]) + "</small>", d.gpuLevel >= req.gpu ? "ok" : "warn");
    } else if (req.gpu === 1) {
      setRow("gpu", escapeHtml(d.gpuName || "無法偵測型號") + "<br><small class=\"muted\">這款遊戲用內建顯示晶片就能玩</small>", "ok");
    } else {
      const prefix = d.gpuName ? d.gpuName + "（無法判斷等級）" : "無法偵測";
      setRow("gpu", manualSelect("gpu", prefix), manualState("gpu", req.gpu));
    }

    if (d.memory && d.memory < 8) {
      setRow("memory", "約 " + d.memory + " GB", d.memory >= req.memory ? "ok" : "warn");
    } else if (d.memory && req.memory <= 8) {
      setRow("memory", "8 GB 以上", "ok");
    } else if (d.memory) {
      setRow("memory", manualSelect("memory", "8 GB 以上（瀏覽器最多只回報到 8 GB）"), manualState("memory", req.memory));
    } else {
      setRow("memory", manualSelect("memory", "這個瀏覽器不提供"), manualState("memory", req.memory));
    }

    setRow("storage", manualSelect("storage", "瀏覽器無法讀取"), manualState("storage", req.storage));

    let ok = 0;
    let warn = 0;
    let unknown = 0;
    section.querySelectorAll("tr[data-req]").forEach(function (tr) {
      if (tr.dataset.state === "ok") {
        ok += 1;
      } else if (tr.dataset.state === "warn") {
        warn += 1;
      } else {
        unknown += 1;
      }
    });

    let message;
    summary.classList.remove("is-ok", "is-warn");
    if (warn) {
      message = "⚠ 有 " + warn + " 項可能不足，這款遊戲在你的電腦上可能會卡頓或無法執行。";
      summary.classList.add("is-warn");
    } else if (unknown) {
      message = "✓ 偵測到的 " + ok + " 項都符合；還有 " + unknown + " 項瀏覽器讀不到，請在表格裡自己選擇。";
      summary.classList.add("is-ok");
    } else {
      message = "✓ 全部 " + ok + " 項都符合，你的電腦可以玩這款遊戲！";
      summary.classList.add("is-ok");
    }
    summary.textContent = message;
    return { ok: ok, warn: warn, unknown: unknown };
  }

  function run(scroll) {
    lastDetected = {
      os: detectOs(),
      threads: navigator.hardwareConcurrency || 0,
      memory: navigator.deviceMemory || 0,
      gpuName: "",
      gpuLevel: 0
    };
    const raw = detectGpuName();
    lastDetected.gpuName = raw ? cleanGpuName(raw) : "";
    lastDetected.gpuLevel = gpuLevel(raw);

    const counts = render();
    if (scroll) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    section.classList.remove("pc-flash");
    void section.offsetWidth;
    section.classList.add("pc-flash");

    if (window.UITracker) {
      window.UITracker.track("pc_check", "pc_check", {
        game_id: gameId,
        pass_count: counts.ok,
        warn_count: counts.warn,
        unknown_count: counts.unknown,
        gpu_level: lastDetected.gpuLevel,
        result: counts.warn ? "warn" : (counts.unknown ? "partial" : "pass")
      });
    }
  }

  section.addEventListener("change", function (event) {
    const select = event.target.closest("select[data-manual]");
    if (!select || !lastDetected) {
      return;
    }
    saveManual(select.dataset.manual, select.value);
    render();
  });

  document.querySelectorAll("[data-pc-check]").forEach(function (button) {
    button.addEventListener("click", function (event) {
      event.preventDefault();
      run(true);
    });
  });
})();
