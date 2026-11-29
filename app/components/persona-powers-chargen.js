import Component from '@ember/component';

const SHEET_TAB_LABEL = 'Sheet';

export default Component.extend({
  tagName: '',

  init() {
    this._super(...arguments);
    setTimeout(() => {
      if (this.isDestroyed || this.isDestroying) { return; }
      this.renameBackgroundTab();
    }, 0);
  },

  didRender() {
    this._super(...arguments);
    this.renameBackgroundTab();
  },

  renameBackgroundTab() {
    if (this.isDestroyed || this.isDestroying) { return; }

    const navLink = document.querySelector('a.nav-link[href="#bg"]');
    if (!navLink || navLink.textContent.trim() === SHEET_TAB_LABEL) { return; }

    navLink.textContent = SHEET_TAB_LABEL;
  }
});
