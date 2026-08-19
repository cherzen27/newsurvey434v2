(function () {
  "use strict";

  var API_URL = String(window.KOPI434_API_URL || "").trim();
  var ownerPassword = "";
  var allResponses = [];
  var filteredResponses = [];
  var loginView = document.getElementById("loginView");
  var dashboardView = document.getElementById("dashboardView");
  var loginForm = document.getElementById("loginForm");
  var loginButton = document.getElementById("loginButton");
  var loginError = document.getElementById("loginError");
  var resultsContent = document.getElementById("resultsContent");
  var responseList = document.getElementById("responseList");

  var sections = [
    {
      name: "受访者基础信息",
      description: "性别、年龄、职业与喝咖啡频率的分布。",
      questions: [
        { key: "gender", label: "性别", type: "choice" },
        { key: "age", label: "年龄段", type: "choice" },
        { key: "occupation", label: "职业 / 背景", type: "choice" },
        { key: "occupation_other", label: "其他职业", type: "text" },
        { key: "coffee_habit", label: "平时喝咖啡的频率", type: "choice" }
      ]
    },
    {
      name: "包装设计偏好",
      description: "第一眼选择与 A 铁盒、B 纸盒的风格联想。",
      questions: [
        { key: "first_choice", label: "第一眼更倾向哪一款？", type: "choice" },
        { key: "first_reason", label: "第一印象原因", type: "multi" },
        { key: "first_reason_other", label: "其他第一印象原因", type: "text" },
        { key: "a_impression", label: "A 款铁盒带来的感觉", type: "multi" },
        { key: "a_impression_other", label: "A 款其他感觉", type: "text" },
        { key: "b_impression", label: "B 款纸盒带来的感觉", type: "multi" },
        { key: "b_impression_other", label: "B 款其他感觉", type: "text" },
        { key: "a_association", label: "A 款联想到的年代、品牌或事物", type: "text" },
        { key: "a_outdated", label: "A 款是否过时", type: "choice" }
      ]
    },
    {
      name: "购买场景",
      description: "比较受访者在自用与送礼时的实际选择。",
      questions: [
        { key: "self_choice", label: "自己日常饮用会选哪一款？", type: "choice" },
        { key: "self_reason", label: "自用选择原因", type: "text" },
        { key: "gift_choice", label: "买来送礼会选哪一款？", type: "choice" },
        { key: "gift_reason", label: "送礼选择原因", type: "text" },
        { key: "purchase_barrier", label: "两款都不想买的阻碍", type: "multi" },
        { key: "purchase_barrier_other", label: "其他购买阻碍", type: "text" }
      ]
    },
    {
      name: "面子、价格与送礼习惯",
      description: "了解包装价值、送礼预算以及不同包装适合的情境。",
      questions: [
        { key: "priority", label: "买咖啡时更看重哪一边？", type: "choice" },
        { key: "gift_budget", label: "会花多少钱买咖啡送礼？", type: "choice" },
        { key: "gift_style", label: "送礼时偏好的包装类型", type: "choice" },
        { key: "tin_gift_scenario", label: "A 铁盒最适合的对象 / 场合", type: "multi" },
        { key: "box_gift_scenario", label: "B 纸盒最适合的对象 / 场合", type: "multi" }
      ]
    },
    {
      name: "开放性建议",
      description: "受访者对包装元素与整体方向的自由建议。",
      questions: [
        { key: "improvement", label: "希望增加或减少的包装元素", type: "text" },
        { key: "other_comment", label: "其他意见", type: "text" }
      ]
    }
  ];

  var questionLabels = {};
  sections.forEach(function (section) {
    section.questions.forEach(function (question) { questionLabels[question.key] = question.label; });
  });

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function displayValue(value) {
    if (Array.isArray(value)) return value.length ? value.join("、") : "—";
    return String(value || "").trim() || "—";
  }

  function choiceLabel(value) {
    var mapping = {
      "A款": "A 款（铁盒）",
      "B款": "B 款（纸盒）",
      "都不会选择": "两款都不会选择"
    };
    return mapping[value] || value;
  }

  async function loadResults(password) {
    loginButton.disabled = true;
    loginButton.firstChild.textContent = "正在验证…… ";
    loginError.textContent = "";

    try {
      if (!API_URL || API_URL.indexOf("PASTE_YOUR") !== -1) {
        throw new Error("结果后台尚未连接 Google Sheets");
      }
      var response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "results", password: password }),
        cache: "no-store"
      });
      var payload = await response.json();
      if (!response.ok || payload.error) throw new Error(payload.error || "无法读取结果");

      ownerPassword = password;
      allResponses = Array.isArray(payload.responses) ? payload.responses : [];
      loginView.hidden = true;
      dashboardView.hidden = false;
      populateFilters();
      applyFilters();
      document.getElementById("lastUpdated").textContent = "最后更新：" + new Date().toLocaleString("zh-CN") + " · 共 " + allResponses.length + " 份问卷";
    } catch (error) {
      loginError.textContent = error instanceof Error ? error.message : "密码不正确";
      document.getElementById("passwordInput").select();
    } finally {
      loginButton.disabled = false;
      loginButton.innerHTML = '进入结果后台 <span>→</span>';
    }
  }

  function uniqueValues(key) {
    return Array.from(new Set(allResponses.map(function (response) {
      return String((response.values || {})[key] || "").trim();
    }).filter(Boolean)));
  }

  function fillSelect(selectId, values, defaultLabel) {
    var select = document.getElementById(selectId);
    var current = select.value;
    select.innerHTML = '<option value="">' + escapeHtml(defaultLabel) + "</option>" + values.map(function (value) {
      return '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + "</option>";
    }).join("");
    select.value = current;
  }

  function populateFilters() {
    fillSelect("genderFilter", uniqueValues("gender"), "全部性别");
    fillSelect("ageFilter", uniqueValues("age"), "全部年龄");
    fillSelect("coffeeFilter", uniqueValues("coffee_habit"), "全部频率");
  }

  function applyFilters() {
    var gender = document.getElementById("genderFilter").value;
    var age = document.getElementById("ageFilter").value;
    var coffee = document.getElementById("coffeeFilter").value;
    filteredResponses = allResponses.filter(function (response) {
      var values = response.values || {};
      return (!gender || values.gender === gender) &&
        (!age || values.age === age) &&
        (!coffee || values.coffee_habit === coffee);
    });
    renderDashboard();
  }

  function getCounts(key, responses) {
    var counts = {};
    responses.forEach(function (response) {
      var value = (response.values || {})[key];
      var values = Array.isArray(value) ? value : [value];
      values.forEach(function (item) {
        var normalized = String(item || "").trim();
        if (normalized) counts[normalized] = (counts[normalized] || 0) + 1;
      });
    });
    return Object.keys(counts).map(function (label) {
      return { label: label, count: counts[label] };
    }).sort(function (left, right) { return right.count - left.count || left.label.localeCompare(right.label, "zh"); });
  }

  function getTextAnswers(key, responses) {
    return responses.map(function (response) {
      var value = (response.values || {})[key];
      if (Array.isArray(value)) return value.join("、");
      return String(value || "").trim();
    }).filter(Boolean);
  }

  function renderBars(question, responses) {
    var counts = getCounts(question.key, responses);
    if (!counts.length) return '<p class="no-answer">此题暂时没有答案。</p>';
    return counts.map(function (item) {
      var percent = responses.length ? Math.round((item.count / responses.length) * 100) : 0;
      return '<div class="bar-row"><span title="' + escapeHtml(choiceLabel(item.label)) + '">' + escapeHtml(choiceLabel(item.label)) + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + Math.min(percent, 100) + '%"></div></div>' +
        '<b>' + item.count + ' · ' + percent + '%</b></div>';
    }).join("");
  }

  function renderTextAnswers(question, responses) {
    var answers = getTextAnswers(question.key, responses);
    if (!answers.length) return '<p class="no-answer">此题暂时没有文字答案。</p>';
    return '<div class="text-answers">' + answers.map(function (answer) {
      return '<div class="text-answer">' + escapeHtml(answer) + '</div>';
    }).join("") + '</div>';
  }

  function renderSections() {
    resultsContent.innerHTML = sections.map(function (section, sectionIndex) {
      var cards = section.questions.map(function (question) {
        var isText = question.type === "text";
        return '<article class="result-card ' + (isText ? "full" : "") + '">' +
          '<h3>' + escapeHtml(question.label) + '</h3>' +
          '<small>' + (isText ? "逐条意见" : "选择人数与占比") + '</small>' +
          (isText ? renderTextAnswers(question, filteredResponses) : renderBars(question, filteredResponses)) +
          '</article>';
      }).join("");
      return '<section class="result-section"><div class="section-title"><div><span>PART 0' + (sectionIndex + 1) + '</span><h2>' + escapeHtml(section.name) + '</h2></div><p>' + escapeHtml(section.description) + '</p></div><div class="question-results">' + cards + '</div></section>';
    }).join("");
  }

  function topChoice(key) {
    var counts = getCounts(key, filteredResponses);
    return counts.length ? counts[0] : null;
  }

  function renderSummary() {
    document.getElementById("totalResponses").textContent = String(filteredResponses.length);
    var firstCounts = getCounts("first_choice", filteredResponses);
    var aCount = (firstCounts.find(function (item) { return item.label === "A款"; }) || { count: 0 }).count;
    var aPercent = filteredResponses.length ? Math.round((aCount / filteredResponses.length) * 100) : 0;
    document.getElementById("firstChoiceA").textContent = filteredResponses.length ? aPercent + "%" : "—";
    document.getElementById("firstChoiceACount").textContent = aCount + " 人选择";

    var self = topChoice("self_choice");
    document.getElementById("topSelfChoice").textContent = self ? choiceLabel(self.label) : "—";
    document.getElementById("topSelfChoiceCount").textContent = self ? self.count + " 人选择" : "暂无资料";

    var gift = topChoice("gift_choice");
    document.getElementById("topGiftChoice").textContent = gift ? choiceLabel(gift.label) : "—";
    document.getElementById("topGiftChoiceCount").textContent = gift ? gift.count + " 人选择" : "暂无资料";
  }

  function renderResponseList() {
    if (!filteredResponses.length) {
      responseList.innerHTML = '<p class="no-answer">暂无逐份问卷记录。</p>';
      return;
    }
    responseList.innerHTML = filteredResponses.map(function (response) {
      var values = response.values || {};
      var rows = sections.map(function (section) {
        return section.questions.map(function (question) {
          return '<div class="response-row"><span>' + escapeHtml(question.label) + '</span><b>' + escapeHtml(displayValue(values[question.key])) + '</b></div>';
        }).join("");
      }).join("");
      return '<details class="response-item"><summary><strong>' + escapeHtml(response.response_id) + '</strong>' +
        '<span>' + escapeHtml(new Date(response.submitted_at).toLocaleString("zh-CN")) + '</span>' +
        '<span>' + escapeHtml(displayValue(values.age)) + ' · ' + escapeHtml(displayValue(values.gender)) + '</span>' +
        '<span>第一眼：' + escapeHtml(choiceLabel(displayValue(values.first_choice))) + '</span><i>＋</i></summary>' +
        '<div class="response-details">' + rows + '</div></details>';
    }).join("");
  }

  function renderDashboard() {
    var empty = filteredResponses.length === 0;
    document.getElementById("emptyState").hidden = !empty;
    resultsContent.hidden = empty;
    document.querySelector(".responses-section").hidden = empty;
    renderSummary();
    if (!empty) {
      renderSections();
      renderResponseList();
    }
  }

  function csvEscape(value) {
    var text = Array.isArray(value) ? value.join(" | ") : String(value || "");
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    var keys = Object.keys(questionLabels);
    var header = ["记录编号", "提交时间"].concat(keys.map(function (key) { return questionLabels[key]; }));
    var rows = filteredResponses.map(function (response) {
      return [response.response_id, response.submitted_at].concat(keys.map(function (key) {
        return (response.values || {})[key];
      }));
    });
    var csv = "\uFEFF" + [header].concat(rows).map(function (row) { return row.map(csvEscape).join(","); }).join("\r\n") + "\r\n";
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "KOPI434-survey-results-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 500);
    showToast("CSV 已导出");
  }

  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById("adminToast");
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove("show"); }, 2300);
  }

  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var password = document.getElementById("passwordInput").value;
    if (password) loadResults(password);
  });

  ["genderFilter", "ageFilter", "coffeeFilter"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", applyFilters);
  });

  document.getElementById("clearFilters").addEventListener("click", function () {
    document.getElementById("genderFilter").value = "";
    document.getElementById("ageFilter").value = "";
    document.getElementById("coffeeFilter").value = "";
    applyFilters();
  });

  document.getElementById("refreshButton").addEventListener("click", async function () {
    await loadResults(ownerPassword);
    showToast("已载入最新结果");
  });

  document.getElementById("exportButton").addEventListener("click", exportCsv);
  document.getElementById("lockButton").addEventListener("click", function () {
    ownerPassword = "";
    allResponses = [];
    filteredResponses = [];
    document.getElementById("passwordInput").value = "";
    dashboardView.hidden = true;
    loginView.hidden = false;
    document.getElementById("passwordInput").focus();
  });
})();
