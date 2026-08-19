(function () {
  "use strict";

  var DRAFT_KEY = "kopi434-packaging-survey-draft-v1";
  var API_URL = String(window.KOPI434_API_URL || "").trim();
  var TOTAL_SECTIONS = 5;
  var currentStep = 0;
  var maxVisited = 0;
  var saveTimer = null;

  var landingView = document.getElementById("landingView");
  var surveyView = document.getElementById("surveyView");
  var form = document.getElementById("surveyForm");
  var startButton = document.getElementById("startButton");
  var resumeButton = document.getElementById("resumeButton");
  var backButton = document.getElementById("backButton");
  var nextButton = document.getElementById("nextButton");
  var progressBar = document.getElementById("progressBar");
  var progressPercent = document.getElementById("progressPercent");
  var progressLabel = document.getElementById("progressLabel");
  var saveIndicator = document.getElementById("saveIndicator");
  var navButtons = Array.prototype.slice.call(document.querySelectorAll("[data-nav-step]"));
  var formSections = Array.prototype.slice.call(document.querySelectorAll(".form-section"));

  var requiredByStep = [
    ["gender", "age", "coffee_habit"],
    ["first_choice"],
    ["self_choice", "gift_choice"],
    [],
    []
  ];

  var questionLabels = {
    gender: "性别",
    age: "年龄段",
    occupation: "职业 / 背景",
    occupation_other: "其他职业",
    coffee_habit: "咖啡消费习惯",
    first_choice: "第一眼偏好",
    first_reason: "第一印象原因",
    first_reason_other: "其他第一印象原因",
    a_impression: "A 款风格联想",
    a_impression_other: "A 款其他感觉",
    b_impression: "B 款风格联想",
    b_impression_other: "B 款其他感觉",
    a_association: "A 款年代 / 事物联想",
    a_outdated: "A 款是否过时",
    self_choice: "自用选择",
    self_reason: "自用选择原因",
    gift_choice: "送礼选择",
    gift_reason: "送礼选择原因",
    purchase_barrier: "购买阻碍",
    purchase_barrier_other: "其他购买阻碍",
    priority: "精致感与性价比取向",
    gift_budget: "送礼咖啡预算",
    gift_style: "送礼包装偏好",
    tin_gift_scenario: "A 款铁盒适合的送礼对象 / 场景",
    box_gift_scenario: "B 款纸盒适合的送礼对象 / 场景",
    improvement: "包装改进建议",
    other_comment: "其他意见"
  };

  function safeStorageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  function safeStorageRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      return;
    }
  }

  function getValue(name) {
    var elements = Array.prototype.slice.call(form.querySelectorAll('[name="' + name + '"]'));
    if (!elements.length) return "";
    if (elements[0].type === "radio") {
      var checkedRadio = elements.find(function (element) { return element.checked; });
      return checkedRadio ? checkedRadio.value : "";
    }
    if (elements[0].type === "checkbox") {
      return elements.filter(function (element) { return element.checked; }).map(function (element) { return element.value; });
    }
    return elements[0].value.trim();
  }

  function collectValues() {
    var values = {};
    Object.keys(questionLabels).forEach(function (name) {
      values[name] = getValue(name);
    });
    return values;
  }

  function applyValues(values) {
    Object.keys(values || {}).forEach(function (name) {
      var elements = Array.prototype.slice.call(form.querySelectorAll('[name="' + name + '"]'));
      if (!elements.length) return;
      if (elements[0].type === "radio") {
        elements.forEach(function (element) { element.checked = element.value === values[name]; });
      } else if (elements[0].type === "checkbox") {
        var selected = Array.isArray(values[name]) ? values[name] : [];
        elements.forEach(function (element) { element.checked = selected.indexOf(element.value) !== -1; });
      } else {
        elements[0].value = values[name] || "";
      }
    });
  }

  function hasMeaningfulDraft() {
    var raw = safeStorageGet(DRAFT_KEY);
    if (!raw) return false;
    try {
      var draft = JSON.parse(raw);
      return draft && draft.values && Object.keys(draft.values).some(function (key) {
        var value = draft.values[key];
        return Array.isArray(value) ? value.length > 0 : String(value || "").trim().length > 0;
      });
    } catch (error) {
      return false;
    }
  }

  function updateResumeButton() {
    resumeButton.hidden = !hasMeaningfulDraft();
  }

  function saveDraft() {
    var payload = {
      values: collectValues(),
      step: Math.min(currentStep, TOTAL_SECTIONS - 1),
      maxVisited: maxVisited,
      updatedAt: new Date().toISOString()
    };
    var saved = safeStorageSet(DRAFT_KEY, JSON.stringify(payload));
    if (saved) {
      saveIndicator.innerHTML = "<i></i> 已自动保存";
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(function () {
        saveIndicator.innerHTML = "<i></i> 草稿自动保存";
      }, 1800);
    }
  }

  function loadDraft() {
    var raw = safeStorageGet(DRAFT_KEY);
    if (!raw) return false;
    try {
      var draft = JSON.parse(raw);
      applyValues(draft.values || {});
      currentStep = Math.max(0, Math.min(Number(draft.step) || 0, TOTAL_SECTIONS - 1));
      maxVisited = Math.max(currentStep, Math.min(Number(draft.maxVisited) || 0, TOTAL_SECTIONS - 1));
      return true;
    } catch (error) {
      return false;
    }
  }

  function resetForm() {
    form.reset();
    form.querySelectorAll(".invalid").forEach(function (element) { element.classList.remove("invalid"); });
    safeStorageRemove(DRAFT_KEY);
    currentStep = 0;
    maxVisited = 0;
    nextButton.disabled = false;
    nextButton.removeAttribute("aria-busy");
    updateResumeButton();
  }

  function showView(view) {
    landingView.hidden = view !== "landing";
    surveyView.hidden = view !== "survey";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startSurvey(resume) {
    if (resume) {
      loadDraft();
    } else {
      resetForm();
    }
    showView("survey");
    showStep(currentStep);
  }

  function showStep(step) {
    currentStep = Math.max(0, Math.min(step, TOTAL_SECTIONS - 1));
    formSections.forEach(function (section) {
      var sectionStep = Number(section.getAttribute("data-step"));
      var active = sectionStep === currentStep;
      section.hidden = !active;
      section.classList.toggle("active", active);
    });

    navButtons.forEach(function (button) {
      var buttonStep = Number(button.getAttribute("data-nav-step"));
      button.classList.toggle("active", buttonStep === currentStep);
      button.classList.toggle("visited", buttonStep <= maxVisited);
      button.disabled = buttonStep > maxVisited;
    });

    var visibleProgress = Math.round(((currentStep + 1) / TOTAL_SECTIONS) * 100);
    progressBar.style.width = visibleProgress + "%";
    progressPercent.textContent = visibleProgress + "%";
    progressLabel.textContent = "第 " + (currentStep + 1) + " 部分，共 " + TOTAL_SECTIONS + " 部分";

    backButton.disabled = currentStep === 0;
    if (currentStep === TOTAL_SECTIONS - 1) {
      nextButton.innerHTML = "提交问卷 <span aria-hidden=\"true\">✓</span>";
    } else {
      nextButton.innerHTML = "下一步 <span aria-hidden=\"true\">→</span>";
    }

    saveDraft();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function isEmpty(value) {
    return Array.isArray(value) ? value.length === 0 : String(value || "").trim() === "";
  }

  function validateStep(step) {
    var valid = true;
    var firstInvalid = null;
    var names = requiredByStep[step] || [];
    names.forEach(function (name) {
      var container = form.querySelector('[data-required-question="' + name + '"]');
      var empty = isEmpty(getValue(name));
      if (container) container.classList.toggle("invalid", empty);
      if (empty && !firstInvalid) firstInvalid = container;
      if (empty) valid = false;
    });
    if (!valid && firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      showToast("请先完成标示为必填的问题");
    }
    return valid;
  }

  function handleNext() {
    if (!validateStep(currentStep)) return;
    if (currentStep === TOTAL_SECTIONS - 1) {
      submitResponse();
      return;
    }
    maxVisited = Math.max(maxVisited, currentStep + 1);
    showStep(currentStep + 1);
  }

  function handleBack() {
    if (currentStep > 0) showStep(currentStep - 1);
  }

  async function submitResponse() {
    var originalButtonContent = nextButton.innerHTML;
    nextButton.disabled = true;
    nextButton.setAttribute("aria-busy", "true");
    nextButton.textContent = "正在提交……";

    try {
      if (!API_URL || API_URL.indexOf("PASTE_YOUR") !== -1) {
        throw new Error("问卷尚未连接资料表，请联系网页主人");
      }
      var values = collectValues();
      var response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "submit", values: values })
      });
      var result = await response.json();
      if (!response.ok || result.error) throw new Error(result.error || "提交失败");

      safeStorageRemove(DRAFT_KEY);
      document.getElementById("submitSuccessModal").hidden = false;
      document.body.style.overflow = "hidden";
      document.getElementById("submitSuccessButton").focus();
    } catch (error) {
      nextButton.disabled = false;
      nextButton.removeAttribute("aria-busy");
      nextButton.innerHTML = originalButtonContent;
      showToast(error instanceof Error ? error.message : "暂时无法提交，请稍后再试");
    }
  }

  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove("show"); }, 2500);
  }

  function openImageModal(version) {
    var isA = version === "a";
    var modal = document.getElementById("imageModal");
    var image = document.getElementById("modalImage");
    document.getElementById("modalTitle").textContent = isA ? "A 款" : "B 款";
    document.getElementById("modalSubtitle").textContent = isA ? "精致焕新 · 铁盒方案" : "经典怀旧 · 纸盒方案";
    image.src = isA ? "./design-b.webp" : "./design-a.webp";
    image.alt = isA ? "A 款精致铁盒包装大图" : "B 款经典纸盒包装大图";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".modal-close").focus();
  }

  function closeModal(id) {
    document.getElementById(id).hidden = true;
    document.body.style.overflow = "";
  }

  form.addEventListener("input", function (event) {
    var question = event.target.closest(".question");
    if (question) question.classList.remove("invalid");
    saveDraft();
  });

  form.addEventListener("change", function (event) {
    var question = event.target.closest(".question");
    if (question) question.classList.remove("invalid");
    saveDraft();
  });

  startButton.addEventListener("click", function () { startSurvey(false); });
  resumeButton.addEventListener("click", function () { startSurvey(true); });
  nextButton.addEventListener("click", handleNext);
  backButton.addEventListener("click", handleBack);

  navButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var step = Number(button.getAttribute("data-nav-step"));
      if (step <= maxVisited) showStep(step);
    });
  });

  document.getElementById("homeLink").addEventListener("click", function (event) {
    event.preventDefault();
    if (!surveyView.hidden) saveDraft();
    showView("landing");
    updateResumeButton();
  });

  document.querySelectorAll("[data-image]").forEach(function (button) {
    button.addEventListener("click", function () { openImageModal(button.getAttribute("data-image")); });
  });

  document.querySelectorAll("[data-close-modal]").forEach(function (button) {
    button.addEventListener("click", function () { closeModal("imageModal"); });
  });

  document.getElementById("tipsButton").addEventListener("click", function () {
    document.getElementById("tipsModal").hidden = false;
    document.body.style.overflow = "hidden";
    document.querySelector("#tipsModal .modal-close").focus();
  });

  document.querySelectorAll("[data-close-tips]").forEach(function (button) {
    button.addEventListener("click", function () { closeModal("tipsModal"); });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (!document.getElementById("imageModal").hidden) closeModal("imageModal");
      if (!document.getElementById("tipsModal").hidden) closeModal("tipsModal");
    }
  });

  document.getElementById("submitSuccessButton").addEventListener("click", function () {
    closeModal("submitSuccessModal");
    resetForm();
    showView("landing");
  });

  updateResumeButton();
})();
