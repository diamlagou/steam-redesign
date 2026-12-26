(function () {
  "use strict";

  const form = document.getElementById("signup-form");
  if (!form) {
    return;
  }

  const username = document.getElementById("id_username");
  const password = document.getElementById("id_password1");
  const confirm = document.getElementById("id_password2");
  if (!username || !password || !confirm) {
    return;
  }

  const checkUrl = form.dataset.checkUrl;
  const COMMON = ["12345678", "123456789", "password", "qwerty123", "11111111", "abc12345", "00000000", "1234qwer"];
  const touched = { username: false, password: false, confirm: false };
  let nameTaken = false;
  let nameTimer = null;

  function liveLine(input) {
    let line = input.parentElement.querySelector(".field-live");
    if (!line) {
      line = document.createElement("span");
      line.className = "field-live";
      line.setAttribute("aria-live", "polite");
      input.insertAdjacentElement("afterend", line);
    }
    return line;
  }

  function setState(input, ok, message) {
    const line = liveLine(input);
    line.textContent = message;
    line.className = "field-live " + (ok ? "ok" : "bad");
    input.classList.toggle("is-ok", ok);
    input.classList.toggle("is-bad", !ok);
    input.setAttribute("aria-invalid", ok ? "false" : "true");
  }

  function clearState(input) {
    const line = liveLine(input);
    line.textContent = "";
    input.classList.remove("is-ok", "is-bad");
  }

  Array.prototype.forEach.call(form.querySelectorAll("ul"), function (list) {
    list.style.display = "none";
  });
  const help = password.parentElement.querySelector(".helptext");
  if (help) {
    help.style.display = "none";
  }
  const nameHelp = username.parentElement.querySelector(".helptext");
  if (nameHelp) {
    nameHelp.textContent = "最多 150 個字，可用英文字母、數字和 @ . + - _";
  }
  const rules = document.createElement("ul");
  rules.className = "pw-rules";
  const RULES = [
    ["length", "至少 8 個字"],
    ["digits", "不能全部都是數字"],
    ["common", "不能是常見密碼（例如 12345678）"],
    ["name", "不能和帳號太像"]
  ];
  RULES.forEach(function (rule) {
    const li = document.createElement("li");
    li.dataset.rule = rule[0];
    li.textContent = rule[1];
    rules.appendChild(li);
  });
  password.insertAdjacentElement("afterend", rules);

  function usernameError() {
    const value = username.value.trim();
    if (!value) {
      return "請輸入帳號";
    }
    if (value.length > 150) {
      return "帳號最多 150 個字";
    }
    if (!/^[\w.@+-]+$/.test(value)) {
      return "只能用英文字母、數字和 @ . + - _，不能有空格或中文";
    }
    if (nameTaken) {
      return "這個帳號已經有人使用，換一個吧";
    }
    return "";
  }

  function passwordChecks() {
    const value = password.value;
    const name = username.value.trim().toLowerCase();
    const lower = value.toLowerCase();
    return {
      length: value.length >= 8,
      digits: value.length > 0 && !/^\d+$/.test(value),
      common: value.length > 0 && COMMON.indexOf(lower) === -1,
      name: value.length > 0 && !(name.length >= 3 && (lower.indexOf(name) !== -1 || name.indexOf(lower) !== -1))
    };
  }

  function checkUsername() {
    const error = usernameError();
    if (!touched.username && !username.value) {
      clearState(username);
      return !error;
    }
    if (error) {
      setState(username, false, "✕ " + error);
    } else {
      setState(username, true, "✓ 這個帳號可以使用");
    }
    return !error;
  }

  function checkPassword() {
    const checks = passwordChecks();
    let ok = true;
    Array.prototype.forEach.call(rules.children, function (li) {
      const passed = checks[li.dataset.rule];
      li.classList.toggle("ok", passed);
      li.classList.toggle("bad", !passed && password.value.length > 0);
      ok = ok && passed;
    });
    if (password.value || touched.password) {
      password.classList.toggle("is-ok", ok);
      password.classList.toggle("is-bad", !ok);
    }
    return ok;
  }

  function checkConfirm() {
    if (!confirm.value && !touched.confirm) {
      clearState(confirm);
      return false;
    }
    if (!confirm.value) {
      setState(confirm, false, "✕ 請再輸入一次密碼");
      return false;
    }
    if (confirm.value !== password.value) {
      setState(confirm, false, "✕ 兩次輸入的密碼不一樣");
      return false;
    }
    setState(confirm, true, "✓ 兩次密碼一致");
    return true;
  }

  function lookupName() {
    const value = username.value.trim();
    nameTaken = false;
    if (!checkUrl || usernameError()) {
      return;
    }
    fetch(checkUrl + "?username=" + encodeURIComponent(value), { credentials: "same-origin" })
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        if (username.value.trim() !== value) {
          return;
        }
        nameTaken = data.available === false;
        checkUsername();
      })
      .catch(function () {
        return null;
      });
  }

  username.addEventListener("input", function () {
    touched.username = true;
    nameTaken = false;
    checkUsername();
    clearTimeout(nameTimer);
    nameTimer = setTimeout(lookupName, 400);
    if (password.value) {
      checkPassword();
    }
  });

  password.addEventListener("input", function () {
    touched.password = true;
    checkPassword();
    if (confirm.value) {
      checkConfirm();
    }
  });

  confirm.addEventListener("input", function () {
    touched.confirm = true;
    checkConfirm();
  });

  form.addEventListener("submit", function (event) {
    touched.username = true;
    touched.password = true;
    touched.confirm = true;
    const results = [
      ["username", username, checkUsername()],
      ["password1", password, checkPassword()],
      ["password2", confirm, checkConfirm()]
    ];
    const firstBad = results.find(function (item) {
      return !item[2];
    });
    if (firstBad) {
      event.preventDefault();
      firstBad[1].focus();
      if (window.UITracker) {
        window.UITracker.track("form_invalid", "signup", { reason: "client_validation", field: firstBad[0] });
      }
    }
  });
})();
