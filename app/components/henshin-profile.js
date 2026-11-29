import Component from '@ember/component';
import { inject as service } from '@ember/service';

export default Component.extend({
  tagName: '',
  gameApi: service(),

  loading: true,
  baseForm: null,
  forms: null,
  error: null,

  didInsertElement() {
    this._super(...arguments);

    let char = this.get('char');
    if (!char) {
      this.set('loading', false);
      return;
    }

    this.get('gameApi').requestOne('henshinProfile', { id: char.name }, null).then(
      (response) => {
        if (response.error) {
          this.set('error', response.error);
        } else {
          this.set('baseForm', response.base_form || null);
          this.set('forms', response.forms || []);
        }
        this.set('loading', false);
      },
      () => {
        this.set('error', 'Unable to load henshins.');
        this.set('loading', false);
      }
    );
  }
});
