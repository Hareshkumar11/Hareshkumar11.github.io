/* Small shared controls for the three games. */
(() => {
  'use strict';
  const rules = document.getElementById('guide');
  document.getElementById('how').addEventListener('click', () => rules.showModal());
  document.querySelectorAll('[data-close]').forEach(button => {
    button.addEventListener('click', () => button.closest('dialog').close());
  });
})();
