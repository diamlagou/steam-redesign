(function () {
  "use strict";

  const modal = document.getElementById("minigame");
  const canvas = document.getElementById("minigame-canvas");
  if (!modal || !canvas) {
    return;
  }

  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const ROUND = 30;
  const titleEl = document.getElementById("minigame-title");
  const goalEl = document.getElementById("minigame-goal");
  const helpEl = document.getElementById("minigame-help");
  const scoreEl = document.getElementById("minigame-score");
  const timeEl = document.getElementById("minigame-time");
  const overlay = document.getElementById("minigame-overlay");
  const messageEl = document.getElementById("minigame-message");
  const startBtn = document.getElementById("minigame-start");
  const closeBtn = document.getElementById("minigame-close");

  const THEMES = {
    "星港快遞": { goal: "駕駛快遞飛船閃過隕石，沿路收集包裹。", player: "🚀", bad: ["☄️", "🪨"], good: ["📦"], sky: ["#0B1026", "#2B3A67"] },
    "麵包工坊大亂鬥": { goal: "用籃子接住剛出爐的麵包，小心燒焦的！", player: "🧺", good: ["🥐", "🍞", "🥖", "🥯"], bad: ["🔥", "💩"], sky: ["#FFE8C2", "#F7B267"] },
    "深淵燈塔": { goal: "在昏暗的燈塔裡找出所有指定的線索。", target: "🗝️", decoys: ["🐚", "🪸", "🦀", "🐟", "⚓", "🕯️", "📜", "🪝"], sky: ["#12062E", "#3B1C6E"] },
    "星際農場物語": { goal: "接住從天上掉下來的外星作物，躲開害蟲。", player: "🧺", good: ["🥕", "🌽", "🍅", "🥔"], bad: ["🐛", "👾"], sky: ["#0D2B2B", "#11998E"] },
    "雲端划船社": { goal: "在雲端河道上划船，閃過暴風雲、收集彩虹。", player: "🚣", bad: ["⛈️", "🌪️"], good: ["🌈"], sky: ["#9AD0EC", "#355C7D"] },
    "小鎮偵探團": { goal: "在小鎮裡找出犯人留下的腳印！", target: "👣", decoys: ["🏠", "🌳", "🚲", "📮", "🐈", "🧢", "🍩", "🚗"], sky: ["#3A0D24", "#EE0979"] },
    "霧港謎案": { goal: "濃霧中找出失蹤者留下的懷錶。", target: "⌚", decoys: ["⚓", "🪝", "🧭", "🕯️", "📦", "🐈‍⬛", "🎩", "🗞️"], sky: ["#1C2433", "#5B6C8F"] },
    "方塊工地": { goal: "把方塊疊得越高越好，對準了才不會變小。", block: "#F2C94C", sky: ["#BFE3FF", "#7FB8E6"] },
    "極速貓咪賽車": { goal: "貓咪賽車手衝刺中！閃過路障、吃到小魚加分。", player: "🐱", bad: ["🚧", "🛢️"], good: ["🐟"], sky: ["#2E1A12", "#FF7A59"] },
    "森林小屋日記": { goal: "接住樹上掉下來的果實，躲開毛毛蟲。", player: "🧺", good: ["🍎", "🍐", "🍄", "🌰"], bad: ["🐛", "🪨"], sky: ["#CFF2D9", "#6FCF97"] },
    "末日地鐵站": { goal: "在廢棄地鐵隧道裡奔跑，閃過障礙、撿拾物資。", player: "🏃", bad: ["🧟", "🚧"], good: ["🥫", "🔋"], sky: ["#111111", "#4F4F4F"] },
    "太空料理長": { goal: "接住飄過來的食材出餐，別接到太空垃圾！", player: "🍳", good: ["🥚", "🥓", "🧀", "🍅"], bad: ["🗑️", "🛰️"], sky: ["#1A0B33", "#9B51E0"] },
    "夜行古城": { goal: "在古城遺跡中找出散落的古文物。", target: "🏺", decoys: ["🗿", "🕸️", "🦇", "🪨", "🕯️", "🪙", "📜", "🗡️"], sky: ["#0F1626", "#2F3E5C"] },
    "像素釣魚趣": { goal: "指針走到綠色區域時按下去收線，釣越多越好！", fish: ["🐟", "🐠", "🐡", "🦐", "🦑", "🐙"], sky: ["#7FD8F7", "#1E6F9F"] },
    "機甲工坊": { goal: "操作機甲守住基地，擊落飛來的無人機。", base: "🤖", enemy: ["🛸", "🚁"], sky: ["#1A1A1A", "#828282"] },
    "派對問答王": { goal: "30 秒內答對越多題越好！", sky: ["#3D1E0A", "#F2994A"] },
    "雪山救援隊": { goal: "滑雪下山救援，閃過岩石、接到受困的登山客。", player: "⛷️", bad: ["🪨", "🌲"], good: ["🙋"], sky: ["#E8F4FF", "#9FC6E7"] },
    "筆記本塔防": { goal: "點掉爬向筆記本的塗鴉怪，別讓牠們碰到鉛筆！", base: "✏️", enemy: ["👾", "🐞", "🦠"], sky: ["#FFFDF2", "#E9E3C9"], paper: true },
    "深海研究站": { goal: "在深海中把握時機採集珍貴生物樣本。", fish: ["🐙", "🦑", "🪼", "🦀", "🐚", "🐡"], sky: ["#08263A", "#1B4F72"] },
    "熊熊樂團": { goal: "音符落到線上時按下對應的鍵，跟著熊熊一起演奏！", player: "🐻", sky: ["#2A160B", "#C97B4A"] }
  };

  const MODE_DEFAULT = {
    catch: { goal: "接住好東西、躲開壞東西。", player: "🧺", good: ["⭐", "💎"], bad: ["💣"] },
    dodge: { goal: "閃過障礙物，收集寶物。", player: "🏃", bad: ["🪨"], good: ["⭐"] },
    fishing: { goal: "指針在綠色區域時按下去！", fish: ["🐟", "🐠"] },
    find: { goal: "找出指定的東西。", target: "⭐", decoys: ["🍀", "🌙", "☁️", "🎈", "🎁", "🔔"] },
    rhythm: { goal: "音符到線上時按鍵。", player: "🎵" },
    quiz: { goal: "答對越多越好。" },
    defense: { goal: "點掉來襲的敵人。", base: "🏰", enemy: ["👾"] },
    stack: { goal: "把方塊疊高。", block: "#4CC2FF" }
  };

  const HELP = {
    catch: "操作：滑鼠移動或手指拖曳，鍵盤 ← → 也可以。",
    dodge: "操作：點畫面上半／下半切換跑道，或用鍵盤 ↑ ↓。",
    fishing: "操作：點畫面或按空白鍵收線。",
    find: "操作：直接點選目標。",
    rhythm: "操作：鍵盤 D F J K，或直接點音符所在的軌道。",
    quiz: "操作：點選答案，或按 1～4。",
    defense: "操作：點擊敵人把它擊落。",
    stack: "操作：點畫面或按空白鍵放下方塊。"
  };

  const QUIZ = [
    ["Steam 退款規則是購買幾天內？", ["7 天", "14 天", "30 天", "60 天"], 1],
    ["「多人合作」是什麼意思？", ["一起完成目標", "互相對戰", "只能一個人玩", "要付月費"], 0],
    ["分級「普遍級」適合誰？", ["只有成人", "18 歲以上", "所有年齡", "12 歲以上"], 2],
    ["電腦需求中的 GB 通常指？", ["螢幕大小", "記憶體或容量", "網路速度", "滑鼠靈敏度"], 1],
    ["顯示卡主要負責什麼？", ["處理畫面", "儲存檔案", "連上網路", "播放音效"], 0],
    ["遊戲打折 -50% 原價 400 元要付多少？", ["100 元", "150 元", "200 元", "350 元"], 2],
    ["「單人」遊戲需要幾個人玩？", ["1 人", "2 人", "4 人", "8 人"], 0],
    ["下列哪個是輸入裝置？", ["喇叭", "螢幕", "鍵盤", "印表機"], 2],
    ["遊戲存檔通常放在？", ["硬碟", "顯示卡", "電源線", "滑鼠墊"], 0],
    ["FPS 越高代表？", ["畫面越順", "越耗電費", "音量越大", "價格越高"], 0],
    ["派對遊戲最適合什麼場合？", ["朋友聚會", "考試", "開會", "睡覺"], 0],
    ["「免費遊玩」代表？", ["不用付錢下載", "要先付 100 元", "只能玩 1 天", "需要信用卡"], 0]
  ];

  let theme = null;
  let mode = "catch";
  let gameId = null;
  let gameName = "";
  let state = null;
  let running = false;
  let lastTime = 0;
  let rafId = null;
  let pointer = { x: W / 2, y: H / 2, down: false };
  const keys = {};

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function track(type, target, data) {
    if (window.UITracker) {
      window.UITracker.track(type, target, data);
    }
  }

  function bestKey() {
    return "steam16_best_" + gameId;
  }

  function getBest() {
    try {
      return parseInt(localStorage.getItem(bestKey()), 10) || 0;
    } catch (error) {
      return 0;
    }
  }

  function setBest(value) {
    try {
      localStorage.setItem(bestKey(), String(value));
    } catch (error) {
      return;
    }
  }

  function emoji(char, x, y, size) {
    ctx.font = size + "px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.fillText(char, x, y);
  }

  function text(str, x, y, size, color, align) {
    ctx.font = "700 " + size + "px 'Microsoft JhengHei','Noto Sans TC',sans-serif";
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color || "#fff";
    ctx.fillText(str, x, y);
  }

  function background() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, theme.sky[0]);
    g.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (theme.paper) {
      ctx.strokeStyle = "rgba(80,120,200,.25)";
      ctx.lineWidth = 1;
      for (let y = 30; y < H; y += 26) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(220,80,80,.4)";
      ctx.beginPath();
      ctx.moveTo(70, 0);
      ctx.lineTo(70, H);
      ctx.stroke();
    }
  }

  function addScore(n, x, y) {
    state.score = Math.max(0, state.score + n);
    state.pops.push({ x: x, y: y, text: (n > 0 ? "+" : "") + n, life: 0.8, color: n > 0 ? "#7CFFB2" : "#FF7B7B" });
  }

  function drawPops(dt) {
    state.pops = state.pops.filter(function (p) {
      p.life -= dt;
      p.y -= 40 * dt;
      ctx.globalAlpha = Math.max(0, p.life / 0.8);
      text(p.text, p.x, p.y, 22, p.color);
      ctx.globalAlpha = 1;
      return p.life > 0;
    });
  }

  function hearts() {
    if (state.lives === undefined) {
      return;
    }
    let s = "";
    for (let i = 0; i < 3; i += 1) {
      s += i < state.lives ? "❤️" : "🤍";
    }
    emoji(s, W / 2, 22, 20);
  }

  const MODES = {};

  MODES.catch = {
    init: function () {
      state.px = W / 2;
      state.items = [];
      state.spawn = 0;
    },
    update: function (dt) {
      if (keys.ArrowLeft) {
        pointer.x -= 420 * dt;
      }
      if (keys.ArrowRight) {
        pointer.x += 420 * dt;
      }
      pointer.x = Math.max(30, Math.min(W - 30, pointer.x));
      state.px += (pointer.x - state.px) * Math.min(1, dt * 14);
      state.spawn -= dt;
      const speedUp = 1 + state.elapsed / 20;
      if (state.spawn <= 0) {
        const bad = Math.random() < 0.28;
        state.items.push({ x: rand(30, W - 30), y: -20, vy: rand(120, 190) * speedUp, char: pick(bad ? theme.bad : theme.good), bad: bad });
        state.spawn = rand(0.35, 0.7) / speedUp;
      }
      state.items = state.items.filter(function (it) {
        it.y += it.vy * dt;
        if (it.y > H - 70 && it.y < H - 30 && Math.abs(it.x - state.px) < 42) {
          addScore(it.bad ? -15 : 10, it.x, it.y);
          state.shake = it.bad ? 0.25 : 0;
          return false;
        }
        return it.y < H + 30;
      });
    },
    draw: function () {
      state.items.forEach(function (it) {
        emoji(it.char, it.x, it.y, 34);
      });
      const sx = state.shake > 0 ? rand(-5, 5) : 0;
      emoji(theme.player, state.px + sx, H - 45, 52);
    }
  };

  MODES.dodge = {
    init: function () {
      state.lane = 1;
      state.py = 0;
      state.lives = 3;
      state.things = [];
      state.spawn = 0.6;
      state.hurt = 0;
      state.stripes = 0;
    },
    laneY: function (lane) {
      return 120 + lane * 100;
    },
    update: function (dt) {
      const speed = 260 + state.elapsed * 9;
      state.stripes = (state.stripes + speed * dt) % 80;
      state.py += (MODES.dodge.laneY(state.lane) - state.py) * Math.min(1, dt * 16);
      if (!state.py) {
        state.py = MODES.dodge.laneY(state.lane);
      }
      state.spawn -= dt;
      if (state.spawn <= 0) {
        const good = Math.random() < 0.3;
        state.things.push({ x: W + 30, lane: Math.floor(Math.random() * 3), char: pick(good ? theme.good : theme.bad), good: good });
        state.spawn = rand(0.45, 0.9) * 260 / speed;
      }
      state.hurt = Math.max(0, state.hurt - dt);
      state.things = state.things.filter(function (t) {
        t.x -= speed * dt;
        const ty = MODES.dodge.laneY(t.lane);
        if (Math.abs(t.x - 100) < 36 && Math.abs(ty - state.py) < 40) {
          if (t.good) {
            addScore(10, t.x, ty);
          } else if (state.hurt <= 0) {
            state.lives -= 1;
            state.hurt = 1;
            addScore(-10, t.x, ty);
            if (state.lives <= 0) {
              finish("撞到太多次了！");
            }
          }
          return false;
        }
        return t.x > -40;
      });
      state.tick = (state.tick || 0) + dt;
      if (state.tick >= 1) {
        state.tick -= 1;
        state.score += 2;
      }
    },
    draw: function () {
      ctx.strokeStyle = "rgba(255,255,255,.18)";
      ctx.lineWidth = 3;
      ctx.setLineDash([40, 40]);
      ctx.lineDashOffset = state.stripes;
      [170, 270].forEach(function (y) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      state.things.forEach(function (t) {
        emoji(t.char, t.x, MODES.dodge.laneY(t.lane), 44);
      });
      if (state.hurt <= 0 || Math.floor(state.hurt * 10) % 2 === 0) {
        ctx.save();
        ctx.translate(100, state.py);
        if (["🏃", "⛷️", "🚣"].indexOf(theme.player) !== -1) {
          ctx.scale(-1, 1);
        }
        emoji(theme.player, 0, 0, 52);
        ctx.restore();
      }
      hearts();
    },
    key: function (k) {
      if (k === "ArrowUp" || k === "w") {
        state.lane = Math.max(0, state.lane - 1);
      }
      if (k === "ArrowDown" || k === "s") {
        state.lane = Math.min(2, state.lane + 1);
      }
    },
    tap: function (x, y) {
      if (y < state.py - 20) {
        state.lane = Math.max(0, state.lane - 1);
      } else if (y > state.py + 20) {
        state.lane = Math.min(2, state.lane + 1);
      }
    }
  };

  MODES.fishing = {
    init: function () {
      state.pos = 0;
      state.dir = 1;
      state.speed = 0.9;
      state.zoneW = 0.24;
      state.zoneX = rand(0.1, 0.66);
      state.caught = [];
      state.cool = 0;
      state.result = "";
    },
    update: function (dt) {
      state.cool = Math.max(0, state.cool - dt);
      state.pos += state.dir * state.speed * dt;
      if (state.pos > 1) {
        state.pos = 1;
        state.dir = -1;
      }
      if (state.pos < 0) {
        state.pos = 0;
        state.dir = 1;
      }
    },
    draw: function () {
      ctx.fillStyle = "rgba(255,255,255,.12)";
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.arc(80 + i * 100, 360 - (i % 2) * 20, 30, 0, Math.PI * 2);
        ctx.fill();
      }
      emoji("🎣", W / 2, 90, 60);
      ctx.strokeStyle = "rgba(255,255,255,.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 + 22, 70);
      ctx.lineTo(W / 2 + 22, 200);
      ctx.stroke();
      emoji(state.cool > 0 && state.result === "hit" ? state.lastFish : "🪝", W / 2 + 22, 210, 34);
      const bx = 70;
      const bw = W - 140;
      const by = 290;
      ctx.fillStyle = "rgba(0,0,0,.45)";
      ctx.fillRect(bx, by, bw, 30);
      ctx.fillStyle = "#3FB36B";
      ctx.fillRect(bx + state.zoneX * bw, by, state.zoneW * bw, 30);
      ctx.fillStyle = "#fff";
      ctx.fillRect(bx + state.pos * bw - 3, by - 8, 6, 46);
      if (state.cool > 0) {
        text(state.result === "hit" ? "釣到了！" : "跑掉了…", W / 2, 260, 26, state.result === "hit" ? "#7CFFB2" : "#FF9B9B");
      }
      emoji(state.caught.slice(-12).join(""), W / 2, 360, 24);
    },
    press: function () {
      if (state.cool > 0) {
        return;
      }
      const hit = state.pos >= state.zoneX && state.pos <= state.zoneX + state.zoneW;
      if (hit) {
        state.lastFish = pick(theme.fish);
        state.caught.push(state.lastFish);
        addScore(Math.round(10 + (0.24 - state.zoneW) * 100), W / 2, 240);
        state.zoneW = Math.max(0.08, state.zoneW - 0.02);
        state.speed = Math.min(2.2, state.speed + 0.12);
        state.result = "hit";
      } else {
        state.result = "miss";
        state.zoneW = Math.min(0.24, state.zoneW + 0.01);
      }
      state.zoneX = rand(0.05, 0.95 - state.zoneW);
      state.cool = 0.6;
    }
  };

  MODES.find = {
    init: function () {
      MODES.find.newRound();
    },
    newRound: function () {
      const cols = 8;
      const rows = 4;
      const cells = [];
      const targets = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < cols * rows; i += 1) {
        cells.push({ char: pick(theme.decoys), target: false, found: false });
      }
      const slots = cells.map(function (c, i) {
        return i;
      }).sort(function () {
        return Math.random() - 0.5;
      });
      for (let i = 0; i < targets; i += 1) {
        cells[slots[i]].char = theme.target;
        cells[slots[i]].target = true;
      }
      state.cells = cells;
      state.cols = cols;
      state.left = targets;
      state.wrong = -1;
      state.wrongT = 0;
    },
    cellRect: function (i) {
      const cw = 70;
      const ch = 66;
      const ox = (W - state.cols * cw) / 2;
      return { x: ox + (i % state.cols) * cw, y: 110 + Math.floor(i / state.cols) * ch, w: cw, h: ch };
    },
    update: function (dt) {
      state.wrongT = Math.max(0, state.wrongT - dt);
    },
    draw: function () {
      text("找出：", W / 2 - 60, 70, 24);
      emoji(theme.target, W / 2 + 10, 70, 40);
      text("還有 " + state.left + " 個", W / 2 + 100, 70, 18, "#FFE08A");
      state.cells.forEach(function (c, i) {
        const r = MODES.find.cellRect(i);
        ctx.fillStyle = c.found ? "rgba(63,179,107,.45)" : (state.wrong === i && state.wrongT > 0 ? "rgba(255,90,90,.45)" : "rgba(255,255,255,.08)");
        ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
        ctx.globalAlpha = 0.92;
        emoji(c.char, r.x + r.w / 2, r.y + r.h / 2, 36);
        ctx.globalAlpha = 1;
      });
    },
    tap: function (x, y) {
      state.cells.forEach(function (c, i) {
        const r = MODES.find.cellRect(i);
        if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h || c.found) {
          return;
        }
        if (c.target) {
          c.found = true;
          state.left -= 1;
          addScore(10, r.x + r.w / 2, r.y);
          if (state.left === 0) {
            addScore(5, W / 2, 100);
            setTimeout(function () {
              if (running) {
                MODES.find.newRound();
              }
            }, 300);
          }
        } else {
          state.wrong = i;
          state.wrongT = 0.4;
          addScore(-5, r.x + r.w / 2, r.y);
        }
      });
    }
  };

  MODES.rhythm = {
    lanes: ["D", "F", "J", "K"],
    colors: ["#FF7A59", "#F2C94C", "#6FCF97", "#56CCF2"],
    init: function () {
      state.notes = [];
      state.spawn = 0.5;
      state.flash = [0, 0, 0, 0];
      state.combo = 0;
      state.judge = "";
      state.judgeT = 0;
    },
    laneX: function (i) {
      return 170 + i * 100;
    },
    update: function (dt) {
      const speed = 220 + state.elapsed * 4;
      state.spawn -= dt;
      if (state.spawn <= 0) {
        state.notes.push({ lane: Math.floor(Math.random() * 4), y: -20 });
        state.spawn = [0.4, 0.55, 0.7][Math.floor(Math.random() * 3)];
      }
      state.flash = state.flash.map(function (f) {
        return Math.max(0, f - dt);
      });
      state.judgeT = Math.max(0, state.judgeT - dt);
      state.notes = state.notes.filter(function (n) {
        n.y += speed * dt;
        if (n.y > 360) {
          state.combo = 0;
          state.judge = "Miss";
          state.judgeT = 0.4;
          return false;
        }
        return true;
      });
    },
    draw: function () {
      MODES.rhythm.lanes.forEach(function (k, i) {
        const x = MODES.rhythm.laneX(i);
        ctx.fillStyle = "rgba(255,255,255," + (0.06 + state.flash[i]) + ")";
        ctx.fillRect(x - 40, 0, 80, H);
        text(k, x, 372, 20, "rgba(255,255,255,.7)");
      });
      ctx.fillStyle = "rgba(255,255,255,.7)";
      ctx.fillRect(110, 318, 420, 4);
      state.notes.forEach(function (n) {
        ctx.fillStyle = MODES.rhythm.colors[n.lane];
        ctx.beginPath();
        ctx.arc(MODES.rhythm.laneX(n.lane), n.y, 20, 0, Math.PI * 2);
        ctx.fill();
        emoji("🎵", MODES.rhythm.laneX(n.lane), n.y, 20);
      });
      emoji(theme.player, 70, 300, 70);
      if (state.judgeT > 0) {
        text(state.judge, W / 2, 200, 30, state.judge === "Miss" ? "#FF9B9B" : "#7CFFB2");
      }
      if (state.combo > 2) {
        text(state.combo + " 連擊", 580, 60, 20, "#FFE08A");
      }
    },
    hit: function (lane) {
      state.flash[lane] = 0.25;
      let best = null;
      state.notes.forEach(function (n) {
        if (n.lane === lane && Math.abs(n.y - 320) < 55 && (!best || Math.abs(n.y - 320) < Math.abs(best.y - 320))) {
          best = n;
        }
      });
      if (!best) {
        return;
      }
      const diff = Math.abs(best.y - 320);
      state.notes.splice(state.notes.indexOf(best), 1);
      state.combo += 1;
      const perfect = diff < 20;
      state.judge = perfect ? "Perfect!" : "Good";
      state.judgeT = 0.4;
      addScore((perfect ? 10 : 6) + Math.min(10, Math.floor(state.combo / 5) * 2), MODES.rhythm.laneX(lane), 290);
    },
    key: function (k) {
      const i = MODES.rhythm.lanes.indexOf(k.toUpperCase());
      if (i !== -1) {
        MODES.rhythm.hit(i);
      }
    },
    tap: function (x) {
      for (let i = 0; i < 4; i += 1) {
        if (Math.abs(x - MODES.rhythm.laneX(i)) < 50) {
          MODES.rhythm.hit(i);
        }
      }
    }
  };

  MODES.quiz = {
    init: function () {
      state.order = QUIZ.map(function (q, i) {
        return i;
      }).sort(function () {
        return Math.random() - 0.5;
      });
      state.qi = 0;
      state.feedback = -1;
      state.feedT = 0;
      state.combo = 0;
    },
    current: function () {
      return QUIZ[state.order[state.qi % state.order.length]];
    },
    boxRect: function (i) {
      return { x: 50 + (i % 2) * 280, y: 170 + Math.floor(i / 2) * 100, w: 260, h: 80 };
    },
    update: function (dt) {
      if (state.feedT > 0) {
        state.feedT -= dt;
        if (state.feedT <= 0) {
          state.qi += 1;
          state.feedback = -1;
        }
      }
    },
    draw: function () {
      const q = MODES.quiz.current();
      emoji("🎤", 60, 90, 44);
      text("第 " + (state.qi + 1) + " 題", 110, 70, 16, "#FFE08A", "left");
      text(q[0], 110, 105, 22, "#fff", "left");
      q[1].forEach(function (opt, i) {
        const r = MODES.quiz.boxRect(i);
        let color = "rgba(255,255,255,.12)";
        if (state.feedT > 0 && i === q[2]) {
          color = "rgba(63,179,107,.7)";
        } else if (state.feedT > 0 && i === state.feedback) {
          color = "rgba(255,90,90,.6)";
        }
        ctx.fillStyle = color;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        text((i + 1) + ". " + opt, r.x + r.w / 2, r.y + r.h / 2, 20);
      });
    },
    answer: function (i) {
      if (state.feedT > 0) {
        return;
      }
      const q = MODES.quiz.current();
      state.feedback = i;
      state.feedT = 0.7;
      const r = MODES.quiz.boxRect(i);
      if (i === q[2]) {
        state.combo += 1;
        addScore(10 + Math.min(10, state.combo * 2), r.x + r.w / 2, r.y);
      } else {
        state.combo = 0;
        addScore(-5, r.x + r.w / 2, r.y);
      }
    },
    tap: function (x, y) {
      for (let i = 0; i < 4; i += 1) {
        const r = MODES.quiz.boxRect(i);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          MODES.quiz.answer(i);
        }
      }
    },
    key: function (k) {
      const n = parseInt(k, 10);
      if (n >= 1 && n <= 4) {
        MODES.quiz.answer(n - 1);
      }
    }
  };

  MODES.defense = {
    init: function () {
      state.enemies = [];
      state.spawn = 0.4;
      state.lives = 3;
      state.booms = [];
    },
    update: function (dt) {
      state.spawn -= dt;
      const speedUp = 1 + state.elapsed / 18;
      if (state.spawn <= 0) {
        state.enemies.push({ x: W + 20, y: rand(80, H - 40), vx: rand(70, 120) * speedUp, wob: rand(0, 6), char: pick(theme.enemy) });
        state.spawn = rand(0.5, 1) / speedUp;
      }
      state.enemies = state.enemies.filter(function (e) {
        e.x -= e.vx * dt;
        e.wob += dt * 3;
        if (e.x < 110) {
          state.lives -= 1;
          state.shake = 0.3;
          if (state.lives <= 0) {
            finish("基地被攻破了！");
          }
          return false;
        }
        return true;
      });
      state.booms = state.booms.filter(function (b) {
        b.t -= dt;
        return b.t > 0;
      });
    },
    draw: function () {
      ctx.fillStyle = "rgba(255,255,255,.12)";
      ctx.fillRect(0, 0, 110, H);
      const sx = state.shake > 0 ? rand(-4, 4) : 0;
      emoji(theme.base, 55 + sx, H / 2, 70);
      state.enemies.forEach(function (e) {
        emoji(e.char, e.x, e.y + Math.sin(e.wob) * 8, 40);
      });
      state.booms.forEach(function (b) {
        ctx.globalAlpha = b.t / 0.3;
        emoji("💥", b.x, b.y, 46);
        ctx.globalAlpha = 1;
      });
      hearts();
    },
    tap: function (x, y) {
      for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
        const e = state.enemies[i];
        if (Math.hypot(e.x - x, e.y + Math.sin(e.wob) * 8 - y) < 34) {
          state.enemies.splice(i, 1);
          state.booms.push({ x: e.x, y: e.y, t: 0.3 });
          addScore(10, e.x, e.y - 20);
          return;
        }
      }
    }
  };

  MODES.stack = {
    init: function () {
      state.blocks = [{ x: W / 2 - 110, w: 220 }];
      state.moving = { x: 0, w: 220, dir: 1 };
      state.speed = 200;
      state.camera = 0;
      state.fall = [];
    },
    update: function (dt) {
      const m = state.moving;
      m.x += m.dir * state.speed * dt;
      if (m.x + m.w > W - 20) {
        m.x = W - 20 - m.w;
        m.dir = -1;
      }
      if (m.x < 20) {
        m.x = 20;
        m.dir = 1;
      }
      const target = Math.max(0, (state.blocks.length - 6) * 32);
      state.camera += (target - state.camera) * Math.min(1, dt * 6);
      state.fall = state.fall.filter(function (f) {
        f.y += 300 * dt;
        return f.y < H + 40;
      });
    },
    blockY: function (i) {
      return H - 40 - i * 32 + state.camera;
    },
    draw: function () {
      const color = theme.block;
      state.blocks.forEach(function (b, i) {
        const y = MODES.stack.blockY(i);
        ctx.fillStyle = color;
        ctx.fillRect(b.x, y, b.w, 30);
        ctx.fillStyle = "rgba(0,0,0,.18)";
        ctx.fillRect(b.x, y + 22, b.w, 8);
      });
      const my = MODES.stack.blockY(state.blocks.length);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(state.moving.x, my, state.moving.w, 30);
      ctx.globalAlpha = 1;
      state.fall.forEach(function (f) {
        ctx.fillStyle = "rgba(255,255,255,.4)";
        ctx.fillRect(f.x, f.y, f.w, 30);
      });
      emoji("🏗️", 590, 60, 40);
      text("高度 " + (state.blocks.length - 1), 80, 60, 20, "#1B2A3A");
    },
    press: function () {
      const top = state.blocks[state.blocks.length - 1];
      const m = state.moving;
      const left = Math.max(top.x, m.x);
      const right = Math.min(top.x + top.w, m.x + m.w);
      const overlap = right - left;
      const y = MODES.stack.blockY(state.blocks.length);
      if (overlap <= 0) {
        state.fall.push({ x: m.x, w: m.w, y: y });
        finish("方塊掉下去了！");
        return;
      }
      let w = overlap;
      let x = left;
      if (Math.abs(m.x - top.x) < 6) {
        w = top.w;
        x = top.x;
        addScore(20, x + w / 2, y);
      } else {
        if (m.x < top.x) {
          state.fall.push({ x: m.x, w: top.x - m.x, y: y });
        } else {
          state.fall.push({ x: right, w: m.x + m.w - right, y: y });
        }
        addScore(10, x + w / 2, y);
      }
      state.blocks.push({ x: x, w: w });
      state.moving = { x: m.dir > 0 ? 20 : W - 20 - w, w: w, dir: m.dir };
      state.speed = Math.min(520, state.speed + 18);
    }
  };

  function frame(now) {
    if (!running) {
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    state.elapsed += dt;
    state.shake = Math.max(0, (state.shake || 0) - dt);
    const left = Math.max(0, ROUND - state.elapsed);
    MODES[mode].update(dt);
    if (!running) {
      return;
    }
    background();
    MODES[mode].draw();
    drawPops(dt);
    scoreEl.textContent = "分數 " + state.score;
    timeEl.textContent = Math.ceil(left) + " 秒";
    if (left <= 0) {
      finish("時間到！");
      return;
    }
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    state = { score: 0, elapsed: 0, pops: [], shake: 0 };
    pointer.x = W / 2;
    MODES[mode].init();
    overlay.hidden = true;
    running = true;
    lastTime = performance.now();
    track("minigame_start", "minigame", { game_id: gameId, mode: mode });
    rafId = requestAnimationFrame(frame);
    canvas.focus();
  }

  function finish(reason) {
    if (!running) {
      return;
    }
    running = false;
    cancelAnimationFrame(rafId);
    background();
    MODES[mode].draw();
    const best = getBest();
    const isBest = state.score > best;
    if (isBest) {
      setBest(state.score);
    }
    messageEl.textContent = reason + "\n得分 " + state.score + (isBest ? "　🏆 新紀錄！" : "　最佳紀錄 " + best);
    startBtn.textContent = "再玩一次";
    overlay.hidden = false;
    track("minigame_end", "minigame", { game_id: gameId, mode: mode, score: state.score, reason: reason.replace(/[！!]/g, "") });
  }

  function stopSilently() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  function open(button) {
    gameId = parseInt(button.dataset.gameId, 10);
    gameName = button.dataset.gameName || "遊戲";
    mode = MODES[button.dataset.playMode] ? button.dataset.playMode : "catch";
    const base = MODE_DEFAULT[mode];
    const custom = THEMES[gameName] || {};
    const cover = button.dataset.cover || "#3A7BD5";
    theme = Object.assign({ sky: ["#0E1621", cover] }, base, custom);
    if (!custom.player && button.dataset.icon && (mode === "catch" || mode === "dodge")) {
      theme.player = button.dataset.icon;
    }
    titleEl.textContent = "▶ " + gameName + "｜試玩";
    goalEl.textContent = theme.goal;
    helpEl.textContent = HELP[mode] + "　一局 30 秒。";
    const best = getBest();
    messageEl.textContent = gameName + "\n" + theme.goal + (best ? "\n最佳紀錄 " + best : "");
    startBtn.textContent = "開始";
    overlay.hidden = false;
    state = { score: 0, elapsed: 0, pops: [], shake: 0 };
    MODES[mode].init();
    background();
    MODES[mode].draw();
    scoreEl.textContent = "分數 0";
    timeEl.textContent = ROUND + " 秒";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    startBtn.focus();
  }

  function close() {
    stopSilently();
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height)
    };
  }

  canvas.setAttribute("tabindex", "0");

  canvas.addEventListener("pointermove", function (event) {
    const p = canvasPoint(event);
    pointer.x = p.x;
    pointer.y = p.y;
  });

  canvas.addEventListener("pointerdown", function (event) {
    if (!running) {
      return;
    }
    event.preventDefault();
    const p = canvasPoint(event);
    pointer.x = p.x;
    pointer.y = p.y;
    const m = MODES[mode];
    if (m.tap) {
      m.tap(p.x, p.y);
    } else if (m.press) {
      m.press();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (modal.hidden) {
      return;
    }
    if (event.key === "Escape") {
      close();
      return;
    }
    if (!running) {
      return;
    }
    keys[event.key] = true;
    const m = MODES[mode];
    if ((event.key === " " || event.key === "Enter") && m.press) {
      event.preventDefault();
      m.press();
    } else if (m.key) {
      if (event.key.indexOf("Arrow") === 0) {
        event.preventDefault();
      }
      m.key(event.key);
    } else if (event.key.indexOf("Arrow") === 0) {
      event.preventDefault();
    }
  });

  document.addEventListener("keyup", function (event) {
    keys[event.key] = false;
  });

  startBtn.addEventListener("click", start);
  closeBtn.addEventListener("click", close);
  modal.addEventListener("click", function (event) {
    if (event.target === modal) {
      close();
    }
  });

  document.querySelectorAll('[data-track="start_game"]').forEach(function (button) {
    button.addEventListener("click", function () {
      open(button);
    });
  });
})();
