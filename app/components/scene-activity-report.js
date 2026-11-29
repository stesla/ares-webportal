import Component from '@ember/component';
import { inject as service } from '@ember/service';
import { action, computed } from '@ember/object';

export default Component.extend({
  gameApi: service(),
  flashMessages: service(),
  tagName: '',

  days: 30,
  chars: null,
  error: null,
  loading: false,

  neverCount: computed('chars.[]', function() {
    return (this.chars || []).filter(char => char.never).length;
  }),

  init() {
    this._super(...arguments);
    let model = this.model || {};
    this.set('days', model.days || 30);
    this.set('chars', model.chars || []);
    this.set('error', model.error || null);
  },

  @action
  refresh() {
    let days = parseInt(this.days, 10);
    if (isNaN(days) || days < 1) {
      this.flashMessages.danger('Please enter a number of days greater than zero.');
      return;
    }

    this.set('loading', true);
    this.gameApi.requestOne('sceneActivity', { days: days }, null).then((response) => {
      this.set('loading', false);
      if (!response) {
        return;
      }
      if (response.error) {
        this.set('error', response.error);
        this.set('chars', []);
        return;
      }
      this.set('error', null);
      this.set('chars', response.chars);
      this.set('days', response.days);
    });
  }
});
