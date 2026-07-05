// ==== ②シャドーイングモード（録音なし） ====
let shadowCurrent = null;
let shadowAutoTimer = null;

function shadowingPool(){
  return applyFilters(PHRASES);
}

function nextShadowingCard(containerId){
  const pool = shadowingPool();
  if (pool.length === 0) return;
  clearTimeout(shadowAutoTimer);
  shadowCurrent = pickWeighted(pool, shadowCurrent ? shadowCurrent.id : null);
  renderShadowing(containerId || "shadowing-mode");
}

function retryShadowingCard(containerId){
  clearTimeout(shadowAutoTimer);
  renderShadowing(containerId || "shadowing-mode");
}

function renderShadowing(containerId){
  containerId = containerId || "shadowing-mode";
  const el = document.getElementById(containerId);
  if (!shadowCurrent){ nextShadowingCard(containerId); return; }
  const p = shadowCurrent;
  const text = p.answers[0];

  el.innerHTML = `
    <div class="mode-tag">シャドーイング — 聞いて、そのまま声に出す</div>
    <div class="practice-card">
      <div>
        <span class="cat-tag">${escapeHtml(p.scene)}</span>
        <span class="stars">${'★'.repeat(p.priority)}</span>
      </div>
      <div class="phrase-en">${escapeHtml(text)}</div>
      <div class="reveal-hint" id="shadowStatus">音声を再生しています…</div>
    </div>

    <div class="controls">
      <button class="icon-btn speak" id="playBtn" title="もう一度再生">🔊 もう一度再生</button>
    </div>

    <div id="commonControlsWrap"></div>
  `;

  document.getElementById("commonControlsWrap").innerHTML = renderCommonControls(p);
  wireCommonControls(p, {
    onRetry: () => retryShadowingCard(containerId),
    onNext: () => containerId === "random-mode" ? nextRandomCard() : nextShadowingCard(containerId),
  });

  document.getElementById("playBtn").addEventListener("click", () => {
    clearTimeout(shadowAutoTimer);
    speak(text);
  });

  // 1回目の自動再生 → 3秒待って自動でもう一度再生
  speak(text);
  const statusEl = document.getElementById("shadowStatus");
  shadowAutoTimer = setTimeout(() => {
    if (statusEl) statusEl.textContent = "もう一度再生します…";
    speak(text);
  }, 3000);
}
