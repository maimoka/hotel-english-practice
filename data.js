// ==== 設定 ====
// 同じフォルダに置いた data.csv を読み込みます（Googleスプレッドシート不要）
const PRACTICE_CSV_URL = "data.csv";

// ==== グローバルなデータ置き場 ====
let PHRASES = [];       // CSVの全データ
let MISTAKES = loadSet("hotelEnglishMistakes");   // 復習リスト
let FAVORITES = loadSet("hotelEnglishFavorites"); // お気に入り

// ---- 優先度（★の数）を読み取る ----
function parsePriority(raw){
  if (!raw) return 1;
  const starCount = (raw.match(/★/g) || []).length;
  if (starCount > 0) return starCount;
  const n = parseInt(raw, 10);
  return isNaN(n) ? 1 : Math.max(1, n);
}

// ---- タグ列を配列にする（読点・カンマ区切りに対応） ----
function parseTags(raw){
  return (raw || "").split(/[、,]/).map(s => s.trim()).filter(Boolean);
}

// ---- 「あなた」列を複数の正解例に分割する（「/」区切り） ----
function parseAnswers(raw){
  return (raw || "").split("/").map(s => s.trim()).filter(Boolean);
}

// ==== CSVを読み込む ====
async function loadData(){
  const statusEl = document.getElementById("status");
  const errorBox = document.getElementById("errorBox");
  const content = document.getElementById("content");

  statusEl.style.display = "block";
  statusEl.innerHTML = '<span class="dot"></span>データを読み込み中…';
  errorBox.style.display = "none";
  content.style.display = "none";

  try{
    const res = await fetch(PRACTICE_CSV_URL + "?_=" + Date.now());
    if (!res.ok) throw new Error("HTTP " + res.status);
    const text = await res.text();
    const parsed = Papa.parse(text.trim(), { skipEmptyLines: true });
    const rows = parsed.data;

    // 1行目はヘッダー（ID, 場面, お客様, あなた, 日本語, タグ, 優先）なので飛ばす
    const list = [];
    for (let i = 1; i < rows.length; i++){
      const row = rows[i];
      const customer = (row[2] || "").trim();
      const staffRaw = (row[3] || "").trim();
      if (!customer || !staffRaw) continue;
      list.push({
        id: parseInt(row[0], 10) || i,
        scene: (row[1] || "").trim(),
        customer,
        answers: parseAnswers(staffRaw),
        japanese: (row[4] || "").trim(),
        tags: parseTags(row[5]),
        priority: parsePriority(row[6]),
      });
    }
    if (list.length === 0) throw new Error("no data");

    PHRASES = list;
    document.getElementById("countInfo").textContent = `${PHRASES.length}件の例文を読み込みました`;
    updateMistakeInfo();
    statusEl.style.display = "none";
    content.style.display = "block";

    if (typeof populateTagFilter === "function") populateTagFilter();
    if (typeof onDataLoaded === "function") onDataLoaded();

  } catch(err){
    statusEl.style.display = "none";
    errorBox.style.display = "block";
    errorBox.innerHTML = `
      <strong>データを読み込めませんでした。</strong><br>
      data.csv が index.html と同じフォルダにあるか、ローカルサーバー経由で開いているかご確認ください。
      <br><button class="reveal-btn" style="margin-top:12px;" onclick="loadData()">もう一度試す</button>
    `;
  }
}

// ==== 重み付きランダム抽選 ====
function pickWeighted(pool, excludeId){
  const candidates = pool.filter(p => p.id !== excludeId);
  const usable = candidates.length ? candidates : pool;
  const totalWeight = usable.reduce((sum, p) => sum + p.priority, 0);
  let r = Math.random() * totalWeight;
  for (const p of usable){
    r -= p.priority;
    if (r <= 0) return p;
  }
  return usable[usable.length - 1];
}

// ==== 間違えた問題（復習用）・お気に入りの管理 ====
function loadSet(key){
  try{
    const raw = localStorage.getItem(key);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  }catch(e){
    return new Set();
  }
}
function saveSet(key, set){
  try{
    localStorage.setItem(key, JSON.stringify([...set]));
  }catch(e){ /* localStorageが使えない環境では無視 */ }
  updateMistakeInfo();
}
function markMistake(id){ MISTAKES.add(id); saveSet("hotelEnglishMistakes", MISTAKES); }
function clearMistake(id){ MISTAKES.delete(id); saveSet("hotelEnglishMistakes", MISTAKES); }
function isMistake(id){ return MISTAKES.has(id); }

function toggleFavorite(id){
  if (FAVORITES.has(id)) FAVORITES.delete(id); else FAVORITES.add(id);
  saveSet("hotelEnglishFavorites", FAVORITES);
}
function isFavorite(id){ return FAVORITES.has(id); }

function updateMistakeInfo(){
  const el = document.getElementById("mistakeInfo");
  if (el) el.textContent = `復習リスト：${MISTAKES.size}件 ・ お気に入り：${FAVORITES.size}件`;
}

// ==== 各モード共通のコントロールUI（お気に入り／復習追加／もう一度／次へ） ====
function renderCommonControls(item){
  return `
    <div class="controls-row">
      <button class="pill-btn" id="favBtn">${isFavorite(item.id) ? '★ お気に入り済み' : '☆ お気に入り'}</button>
      <button class="pill-btn" id="reviewBtn">${isMistake(item.id) ? '✓ 復習リスト内' : '🔁 復習リストに追加'}</button>
    </div>
    <div class="controls">
      <button class="icon-btn wide" id="retryBtn" title="もう一度">↺ もう一度</button>
      <button class="icon-btn wide primary" id="nextBtn" title="次へ">次へ →</button>
    </div>
  `;
}
function wireCommonControls(item, handlers){
  document.getElementById("favBtn").addEventListener("click", () => {
    toggleFavorite(item.id);
    document.getElementById("favBtn").textContent = isFavorite(item.id) ? '★ お気に入り済み' : '☆ お気に入り';
  });
  document.getElementById("reviewBtn").addEventListener("click", () => {
    markMistake(item.id);
    document.getElementById("reviewBtn").textContent = '✓ 復習リスト内';
  });
  document.getElementById("retryBtn").addEventListener("click", handlers.onRetry);
  document.getElementById("nextBtn").addEventListener("click", handlers.onNext);
}

// ==== 発音（TTS） ====
let ENGLISH_VOICE = null;
function pickVoice(){
  const voices = speechSynthesis.getVoices();
  ENGLISH_VOICE = voices.find(v => v.lang === 'en-US') || voices.find(v => v.lang && v.lang.startsWith('en')) || null;
}
if ('speechSynthesis' in window){
  speechSynthesis.onvoiceschanged = pickVoice;
  pickVoice();
}
function speak(text){
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = (typeof SPEECH_RATE !== "undefined") ? SPEECH_RATE : 0.9;
  if (ENGLISH_VOICE) u.voice = ENGLISH_VOICE;
  speechSynthesis.speak(u);
}

function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
}
