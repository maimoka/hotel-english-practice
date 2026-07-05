// ==== ③ランダムモード ====
// 会話モード／シャドーイングを、優先度の重みづけをせずに完全ランダムで出題する

function nextRandomCard(){
  clearInterval(convCountdownTimer);
  clearTimeout(shadowAutoTimer);

  const pool = applyFilters(PHRASES);
  if (pool.length === 0) return;
  const item = pool[Math.floor(Math.random() * pool.length)];
  const type = Math.random() < 0.5 ? "conversation" : "shadowing";

  if (type === "conversation"){
    convCurrent = item;
    convRevealed = false;
    renderConversation("random-mode");
  } else {
    shadowCurrent = item;
    renderShadowing("random-mode");
  }
}
