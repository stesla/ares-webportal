import Component from '@ember/component';
import { inject as service } from '@ember/service';
import { action, observer } from '@ember/object';

export default Component.extend({
  tagName: '',
  gameApi: service(),
  flashMessages: service(),

  forms: null,
  activeForm: null,
  characterName: null,
  loading: true,
  error: null,
  requestToken: 0,

  didInsertElement() {
    this._super(...arguments);
    if (this.get('scene.poseChar.id')) {
      this.loadForms();
    }
  },

  poseCharObserver: observer('scene.poseChar.id', function() {
    this.loadForms();
  }),

  isCurrent(charId) {
    return !this.isDestroyed && this.get('scene.poseChar.id') === charId;
  },

  applyResponse(response) {
    this.set('forms', response.forms || []);
    this.set('activeForm', response.active_form || null);
    this.set('characterName', response.character ? response.character.name : null);
    this.set('error', null);
  },

  loadForms() {
    let charId = this.get('scene.poseChar.id');
    let token = this.get('requestToken') + 1;
    this.set('requestToken', token);
    this.set('forms', []);
    this.set('activeForm', null);
    this.set('characterName', this.get('scene.poseChar.name'));
    this.set('error', null);

    if (!charId) {
      this.set('loading', false);
      return;
    }

    this.set('loading', true);
    this.get('gameApi').request('henshinForms', { char_id: charId }).then(
      (response) => {
        if (this.isDestroyed || this.get('requestToken') !== token) {
          return;
        }
        if (response.error) {
          this.set('error', response.error);
        } else {
          this.applyResponse(response);
        }
        this.set('loading', false);
      },
      () => {
        if (this.isDestroyed || this.get('requestToken') !== token) {
          return;
        }
        this.set('error', 'Unable to load Henshin forms.');
        this.set('loading', false);
      }
    );
  },

  @action
  activate(form) {
    let charId = this.get('scene.poseChar.id');
    this.get('gameApi').request('henshinActivateForm', { name: form.name, char_id: charId }).then(
      (response) => {
        if (!this.isCurrent(charId)) {
          return;
        }
        if (response.error) {
          this.get('flashMessages').danger(response.error);
          return;
        }
        this.applyResponse(response);
        this.get('flashMessages').success(`Shifted ${this.get('characterName')} into ${form.name}.`);
      },
      () => {
        if (this.isCurrent(charId)) {
          this.get('flashMessages').danger('Unable to change forms.');
        }
      }
    );
  },

  @action
  revert() {
    let charId = this.get('scene.poseChar.id');
    this.get('gameApi').request('henshinActivateForm', { name: null, char_id: charId }).then(
      (response) => {
        if (!this.isCurrent(charId)) {
          return;
        }
        if (response.error) {
          this.get('flashMessages').danger(response.error);
          return;
        }
        this.applyResponse(response);
        this.get('flashMessages').success(`Returned ${this.get('characterName')} to true form.`);
      },
      () => {
        if (this.isCurrent(charId)) {
          this.get('flashMessages').danger('Unable to return to true form.');
        }
      }
    );
  }
});
