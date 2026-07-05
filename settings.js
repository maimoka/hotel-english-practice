// ==== 設定（音声速度・優先度フィルタ・タグフィルタ） ====
// すべてlocalStorageに保存されるので、ブラウザを閉じても設定が残ります

let SPEECH_RATE = parseFloat(localStorage.getItem("hotelEnglishRate")) || 0.9;
let PRIORITY_FILTER = localStorage.getItem("hotelEnglishPriorityFilter") || "all"; // all | top2(★4+) | top1(★5のみ)
let TAG_FILTER = localStorage.getItem("hotelEnglishTagFilter") || "all";

// 優先度・タグの条件で問題リストを絞り込む共通関数
function applyFilters(list){
  return list.filter(p => {
    if (PRIORITY_FILTER === "top1" && p.priority < 5) return false;
    if (PRIORITY_FILTER === "top2" && p.priority < 4) return false;
    if (TAG_FILTER !== "all" && !p.tags.includes(TAG_FILTER)) return false;
    return true;
  });
}

// 現在表示中のタブを、新しい設定で出題し直す
function refreshCurrentMode(){
  const activeBtn = document.querySelector('nav.tabs button.active');
  if (!activeBtn) return;
  const mode = activeBtn.dataset.mode;
  if (mode === "conversation"){ convCurrent = null; nextConversationCard(); }
  if (mode === "shadowing"){ shadowCurrent = null; nextShadowingCard(); }
  if (mode === "random"){ nextRandomCard(); }
}

function initSettingsPanel(){
  // 設定パネルの開閉
  document.getElementById("settingsToggle").addEventListener("click", () => {
    document.getElementById("settingsPanel").classList.toggle("open");
  });

  // 音声速度ボタン
  document.querySelectorAll("#speedButtons button").forEach(btn => {
    if (parseFloat(btn.dataset.rate) === SPEECH_RATE) btn.classList.add("active");
    btn.addEventListener("click", () => {
      SPEECH_RATE = parseFloat(btn.dataset.rate);
      localStorage.setItem("hotelEnglishRate", SPEECH_RATE);
      document.querySelectorAll("#speedButtons button").forEach(b => b.classList.toggle("active", b === btn));
    });
  });

  // 優先度フィルタボタン
  document.querySelectorAll("#priorityButtons button").forEach(btn => {
    if (btn.dataset.priority === PRIORITY_FILTER) btn.classList.add("active");
    btn.addEventListener("click", () => {
      PRIORITY_FILTER = btn.dataset.priority;
      localStorage.setItem("hotelEnglishPriorityFilter", PRIORITY_FILTER);
      document.querySelectorAll("#priorityButtons button").forEach(b => b.classList.toggle("active", b === btn));
      refreshCurrentMode();
    });
  });

  // タグフィルタ（プルダウン）
  document.getElementById("tagFilterSelect").addEventListener("change", (e) => {
    TAG_FILTER = e.target.value;
    localStorage.setItem("hotelEnglishTagFilter", TAG_FILTER);
    refreshCurrentMode();
  });
}

// スプレッドシート読み込み後に呼ばれる：タグ一覧をプルダウンに反映
function populateTagFilter(){
  const select = document.getElementById("tagFilterSelect");
  const allTags = new Set();
  PHRASES.forEach(p => p.tags.forEach(t => allTags.add(t)));
  const sorted = [...allTags].sort();
  select.innerHTML = `<option value="all">すべてのタグ</option>` +
    sorted.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
  select.value = sorted.includes(TAG_FILTER) ? TAG_FILTER : "all";
}

initSettingsPanel();
