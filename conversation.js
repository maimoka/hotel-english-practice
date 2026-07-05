// ==== ①会話モード ====
let convCurrent = null;
let convRevealed = false;
let convCountdownTimer = null;

function conversationPool(){
  return applyFilters(PHRASES);
}

function nextConversationCard(containerId){
  const pool = conversationPool();
  if (pool.length === 0) return;
  clearInterval(convCountdownTimer);
  convCurrent = pickWeighted(pool, convCurrent ? convCurrent.id : null);
  convRevealed = false;
  renderConversation(containerId || "conversation-mode");
}

function retryConversationCard(containerId){
  clearInterval(convCountdownTimer);
  convRevealed = false;
  renderConversation(containerId || "conversation-mode");
}

function renderConversation(containerId){
  containerId = containerId || "conversation-mode";
  const el = document.getElementById(containerId);
  if (!convCurrent){ nextConversationCard(containerId); return; }
  const p = convCurrent;

  el.innerHTML = `
    <div class="mode-tag">会話モード — お客様の英語を聞いて返答を考える</div>
    <div class="practice-card">
      <div>
        <span class="cat-tag">${escapeHtml(p.scene)}</span>
        <span class="stars">${'★'.repeat(p.priority)}</span>
      </div>
      <div class="scene-label">お客様：</div>
      <div class="phrase-en">${escapeHtml(p.customer)}</div>
      ${convRevealed ? renderAnswerBlock(p) : `
        <div class="controls" style="margin-top:14px;">
          <button class="icon-btn wide speak" id="playQuestionBtn" title="質問をもう一度再生">🔊 質問をもう一度再生</button>
        </div>
        <div class="countdown-row">
          <span id="countdownText">考える時間：5秒</span>
          <span id="skipCountdown" style="cursor:pointer;text-decoration:underline;margin-left:10px;">スキップ</span>
        </div>
      `}
    </div>

    ${convRevealed ? "" : `<button class="reveal-btn" id="revealBtn" disabled>答えを見る（少々お待ちください）</button>`}

    <div id="commonControlsWrap"></div>
  `;

  document.getElementById("commonControlsWrap").innerHTML = renderCommonControls(p);
  wireCommonControls(p, {
    onRetry: () => retryConversationCard(containerId),
    onNext: () => containerId === "random-mode" ? nextRandomCard() : nextConversationCard(containerId),
  });

  if (!convRevealed){
    speak(p.customer);

    document.getElementById("playQuestionBtn").addEventListener("click", () => speak(p.customer));

    let remaining = 5;
    const textEl = document.getElementById("countdownText");
    const revealBtn = document.getElementById("revealBtn");
    convCountdownTimer = setInterval(() => {
      remaining--;
      if (remaining <= 0){
        clearInterval(convCountdownTimer);
        textEl.textContent = "準備できました";
        revealBtn.disabled = false;
        revealBtn.textContent = "答えを見る";
      } else {
        textEl.textContent = `考える時間：${remaining}秒`;
      }
    }, 1000);

    document.getElementById("skipCountdown").addEventListener("click", () => {
      clearInterval(convCountdownTimer);
      revealBtn.disabled = false;
      revealBtn.textContent = "答えを見る";
      textEl.textContent = "準備できました";
    });

    revealBtn.addEventListener("click", () => {
      if (revealBtn.disabled) return;
      convRevealed = true;
      renderConversation(containerId);
      speak(p.answers[0]);
    });
  }
}

// 答え（あなたの英語・複数可・日本語訳）の表示ブロック
function renderAnswerBlock(p){
  const [primary, ...alts] = p.answers;
  return `
    <div class="answer-block">
      <div class="scene-label">あなた：</div>
      <div class="phrase-en" style="font-size:19px;">${escapeHtml(primary)}</div>
      <div class="phrase-ja">${escapeHtml(p.japanese)}</div>
      <div class="controls" style="margin-top:12px;">
        <button class="icon-btn speak" id="playAnswerBtn" title="音声を再生">🔊</button>
      </div>
      ${alts.length ? `
        <div class="answer-alt-list">
          <div class="answer-alt-title">こう言っても伝わります：</div>
          ${alts.map((a, i) => `
            <div class="answer-alt-item">
              <span>${escapeHtml(a)}</span>
              <button class="alt-speak-btn" data-alt="${i}">🔊</button>
            </div>
          `).join('')}
        </div>
      ` : ""}
    </div>
  `;
}

// renderAnswerBlock 内のボタンにイベントを付ける（renderConversation内で呼ばれた後に実行）
document.addEventListener("click", (e) => {
  if (e.target && e.target.id === "playAnswerBtn" && convRevealed && convCurrent){
    speak(convCurrent.answers[0]);
  }
  if (e.target && e.target.classList.contains("alt-speak-btn") && convCurrent){
    const idx = parseInt(e.target.dataset.alt, 10) + 1;
    speak(convCurrent.answers[idx]);
  }
});