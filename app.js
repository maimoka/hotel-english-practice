// ==== タブ切り替え ====
function switchTab(mode){
  document.querySelectorAll('nav.tabs button').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  ["conversation", "shadowing", "random"].forEach(m => {
    const section = document.getElementById(m + "-mode");
    if (section) section.hidden = (m !== mode);
  });

  if (mode === "conversation" && !convCurrent) nextConversationCard();
  if (mode === "shadowing" && !shadowCurrent) nextShadowingCard();
  if (mode === "random") nextRandomCard();
}

document.querySelectorAll('nav.tabs button').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    switchTab(btn.dataset.mode);
  });
});

// ==== データ読み込み完了後の初期化 ====
function onDataLoaded(){
  nextConversationCard();
}

document.getElementById("refreshBtn").addEventListener("click", loadData);

// ==== 起動 ====
loadData();
