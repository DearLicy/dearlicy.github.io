// Delegated so opening still works after a PJAX navigation.
function placeArticleReward(dialog, button) {
  const a = button.getBoundingClientRect(), margin = 12;
  const w = dialog.offsetWidth, h = dialog.offsetHeight;
  const x = Math.max(margin, Math.min(a.right - w, innerWidth - w - margin));
  const y = a.top >= h + 10 ? a.top - h - 10 : Math.max(margin, Math.min(a.bottom + 10, innerHeight - h - margin));
  Object.assign(dialog.style, { left: x + 'px', top: y + 'px' });
}
document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-reward-dialog]');
  const dialog = trigger && document.getElementById(trigger.dataset.rewardDialog);
  if (dialog && !dialog.open) {
    dialog.showModal();
    if (dialog.classList.contains('site-article-reward')) placeArticleReward(dialog, trigger);
  } else if (event.target.matches('dialog.site-reward-dialog')) {
    const r = event.target.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) event.target.close();
  }
});
addEventListener('resize', () => {
  const dialog = document.querySelector('.site-article-reward[open]');
  const trigger = document.querySelector('.ed-reward-trigger');
  if (dialog && trigger) placeArticleReward(dialog, trigger);
});
document.addEventListener('pjax:send', () => document.querySelector('dialog.site-reward-dialog[open]')?.close());
