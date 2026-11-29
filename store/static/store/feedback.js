document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  const form = document.getElementById("feedback-form");
  if (!form) {
    return;
  }

  const button = document.getElementById("feedback-submit");
  const message = document.getElementById("feedback-message");
  const pageId = document.body.dataset.pageId || "unknown";
  let sending = false;

  function csrfToken() {
    const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
    if (match) {
      return decodeURIComponent(match[1]);
    }
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.content : "";
  }

  function showMessage(text, isError) {
    message.textContent = text;
    message.classList.toggle("feedback-error", Boolean(isError));
    message.classList.toggle("feedback-ok", !isError);
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (sending) {
      return;
    }

    const rating = form.querySelector('input[name="rating"]:checked');
    const comment = form.elements.comment.value.trim();

    if (!rating && !comment) {
      showMessage("請選擇 👍 或 👎，並填寫意見。", true);
      return;
    }
    if (!rating) {
      showMessage("請選擇 👍 或 👎。", true);
      return;
    }
    if (!comment) {
      showMessage("請填寫意見。", true);
      form.elements.comment.focus();
      return;
    }

    sending = true;
    button.disabled = true;
    button.textContent = "送出中…";
    showMessage("", false);

    try {
      const response = await fetch(form.dataset.apiUrl, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrfToken()
        },
        body: JSON.stringify({
          page_id: pageId,
          rating: rating.value,
          comment: comment
        })
      });

      if (response.status === 403) {
        throw new Error("驗證失敗，請重新整理頁面再試。");
      }

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "送出失敗，請稍後再試。");
      }

      if (window.UITracker) {
        window.UITracker.track("feedback_submit", "feedback_form", { rating: rating.value });
      }
      showMessage(result.message + "（回饋編號：" + result.id + "）", false);
      form.reset();
    } catch (error) {
      showMessage(error.message || "網路連線失敗，請稍後再試。", true);
    } finally {
      sending = false;
      button.disabled = false;
      button.textContent = "送出回饋";
    }
  });
});
