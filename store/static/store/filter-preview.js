(function () {
  "use strict";

  const source = document.getElementById("preview-games");
  const form = document.querySelector("[data-filter-preview]");
  if (!source || !form) {
    return;
  }

  let games = [];
  try {
    games = JSON.parse(source.textContent);
  } catch (error) {
    return;
  }

  const submit = form.querySelector("[data-preview-submit]");
  const submitLabel = form.dataset.submitLabel || "套用篩選";
  const inputs = Array.prototype.slice.call(
    form.querySelectorAll('input[type="checkbox"], input[type="radio"]')
  );

  function readState(override) {
    const state = { zh: false, tags: [], players: "", price: "", sale: false };
    inputs.forEach(function (input) {
      let checked = input.checked;
      if (override) {
        if (input === override) {
          checked = input.type === "radio" ? true : !input.checked;
        } else if (override.type === "radio" && input.name === override.name) {
          checked = false;
        }
      }
      if (!checked) {
        return;
      }
      if (input.name === "zh") {
        state.zh = true;
      } else if (input.name === "tag") {
        state.tags.push(parseInt(input.value, 10));
      } else if (input.name === "players") {
        state.players = input.value;
      } else if (input.name === "price") {
        state.price = input.value;
      } else if (input.name === "sale") {
        state.sale = true;
      }
    });
    return state;
  }

  function matches(game, state) {
    if (state.zh && !game.zh) {
      return false;
    }
    for (let i = 0; i < state.tags.length; i += 1) {
      if (game.tags.indexOf(state.tags[i]) === -1) {
        return false;
      }
    }
    if (state.players === "solo" && game.min > 1) {
      return false;
    }
    if (state.players === "2" && !(game.min <= 2 && game.max >= 2)) {
      return false;
    }
    if (state.players === "4plus" && game.max < 4) {
      return false;
    }
    if (state.price === "free" && game.final !== 0) {
      return false;
    }
    if (state.price === "u500" && game.final > 500) {
      return false;
    }
    if (state.price === "500to1000" && !(game.final >= 500 && game.final <= 1000)) {
      return false;
    }
    if (state.sale && !game.sale) {
      return false;
    }
    return true;
  }

  function count(state) {
    return games.filter(function (game) {
      return matches(game, state);
    }).length;
  }

  function badgeFor(input) {
    const label = input.closest("label");
    if (!label) {
      return null;
    }
    let badge = label.querySelector(".opt-count");
    if (badge) {
      return badge;
    }
    const holder = label.querySelector("span:not(.opt-count)") || label;
    badge = document.createElement("span");
    badge.className = "opt-count";
    holder.appendChild(badge);
    return badge;
  }

  function update() {
    const current = count(readState(null));
    inputs.forEach(function (input) {
      const badge = badgeFor(input);
      if (!badge) {
        return;
      }
      const label = input.closest("label");
      const isNoneOption = input.type === "radio" && input.value === "";
      const result = input.checked ? current : count(readState(input));
      if (isNoneOption) {
        badge.textContent = "";
      } else if (input.checked && input.type === "checkbox") {
        badge.textContent = "";
      } else {
        badge.textContent = "（" + result + "）";
      }
      const empty = result === 0 && !input.checked;
      label.classList.toggle("opt-empty", empty);
      input.disabled = empty;
      label.title = empty ? "選了這個會沒有符合的遊戲" : "";
    });
    if (submit) {
      submit.textContent = submitLabel + "（" + current + " 款）";
      submit.disabled = current === 0;
    }
  }

  form.addEventListener("change", update);
  update();
})();
