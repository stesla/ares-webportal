import Component from '@ember/component';

const TAB_ID = 'personapowerssheet';
const TAB_LABEL = 'Sheet';
const SHARE_LABEL = 'Share Background';

export default Component.extend({
  tagName: '',

  init() {
    this._super(...arguments);
    setTimeout(() => {
      if (this.isDestroyed || this.isDestroying) { return; }
      this.ensureTabLink();
      this.hideShareBackground(20);
    }, 0);
  },

  didRender() {
    this._super(...arguments);
    this.ensureTabLink();
    this.hideShareBackground(20);
  },

  ensureTabLink() {
    if (typeof document === 'undefined') { return; }
    if (this.isDestroyed || this.isDestroying) { return; }

    const nav = document.querySelector('ul.nav-tabs');
    if (!nav || !document.querySelector('a[href="#general"]')) { return; }
    if (nav.querySelector(`a[href="#${TAB_ID}"]`)) { return; }

    const item = document.createElement('li');
    item.className = 'nav-item';

    const link = document.createElement('a');
    link.className = 'nav-link';
    link.setAttribute('data-bs-toggle', 'tab');
    link.setAttribute('href', `#${TAB_ID}`);
    link.textContent = TAB_LABEL;

    item.appendChild(link);
    nav.appendChild(item);
  },

  hideShareBackground(retries) {
    if (typeof document === 'undefined') { return; }
    if (this.isDestroyed || this.isDestroying) { return; }

    let hidden = false;

    document.querySelectorAll('#general .form-item-label').forEach((label) => {
      if ((label.textContent || '').trim() !== SHARE_LABEL) { return; }

      const item = label.closest('.form-item');
      if (!item) { return; }

      item.style.display = 'none';
      hidden = true;
    });

    if (!hidden && retries > 0) {
      setTimeout(() => this.hideShareBackground(retries - 1), 50);
    }
  }
});
