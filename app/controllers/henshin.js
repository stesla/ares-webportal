import Controller from '@ember/controller';
import AuthenticatedController from 'ares-webportal/mixins/authenticated-controller';
import { inject as service } from '@ember/service';
import { action, computed } from '@ember/object';

const ANSI_COLORS = {
  r: '#d9534f', g: '#5cb85c', y: '#e0b33c', b: '#6c8fe0',
  m: '#d06cd0', c: '#56b8c4', w: '#f0f0f0', x: '#9aa0a6'
};
const BRIGHT_ANSI_COLORS = {
  r: '#ff7a76', g: '#86e08a', y: '#ffe07a', b: '#9fb8ff',
  m: '#ff9be8', c: '#8ef0ff', w: '#ffffff', x: '#c3c8cf'
};

function colorHex(code) {
  if (!code) {
    return '#c3c8cf';
  }

  let letters = (code.toLowerCase().match(/%x[a-z]/g) || [])
    .map(c => c.substring(2))
    .filter(l => l !== 'h' && l !== 'n');
  let letter = letters.length ? letters[letters.length - 1] : 'w';
  let map = code.toLowerCase().includes('%xh') ? BRIGHT_ANSI_COLORS : ANSI_COLORS;
  return map[letter] || '#c3c8cf';
}

export default Controller.extend(AuthenticatedController, {
  gameApi: service(),
  flashMessages: service(),

  editingForm: null,
  editingTrueForm: false,
  originalName: null,

  blankForm() {
    return {
      name: '',
      color: this.get('model.default_color') || '',
      shortdesc: '',
      description: ''
    };
  },

  setup() {
    this.set('editingTrueForm', false);
    this.set('originalName', null);
    this.set('editingForm', this.blankForm());
  },

  previewName: computed('editingForm.name', function() {
    let form = this.get('editingForm') || {};
    return form.name || 'Your Form Name';
  }),

  colorPreview: computed('editingForm.color', 'model.colors.[]', function() {
    let color = this.get('editingForm.color');
    let match = (this.get('model.colors') || []).find(c => c.code === color);
    return match && match.preview ? match.preview : colorHex(color);
  }),

  @action
  newForm() {
    this.set('editingTrueForm', false);
    this.set('originalName', null);
    this.set('editingForm', this.blankForm());
  },

  @action
  edit(form) {
    this.set('editingTrueForm', false);
    this.set('originalName', form.name);
    this.set('editingForm', {
      name: form.name,
      color: form.color || '',
      shortdesc: form.shortdesc || '',
      description: form.description || ''
    });
  },

  @action
  editTrueForm() {
    this.set('editingTrueForm', true);
    this.set('originalName', null);
    this.set('editingForm', {
      name: this.get('model.character.name'),
      color: this.get('model.true_form_color') || '',
      shortdesc: this.get('model.true_form_shortdesc') || '',
      description: this.get('model.true_form_description') || ''
    });
  },

  @action
  chooseColor(code) {
    this.set('editingForm.color', code);
  },

  @action
  save() {
    let form = this.get('editingForm');
    if (!form || !form.name || form.name.trim().length === 0) {
      this.flashMessages.danger('Your form needs a name.');
      return;
    }

    if (this.get('editingTrueForm')) {
      this.get('gameApi').requestOne('henshinSaveTrueForm', {
        color: form.color || '',
        shortdesc: form.shortdesc || '',
        description: form.description || ''
      }, null).then((response) => {
        if (response.error) {
          return;
        }
        this.set('model', response);
        this.setup();
        this.flashMessages.success('Saved your base form.');
      });
      return;
    }

    this.get('gameApi').requestOne('henshinSaveForm', {
      form: form,
      original_name: this.get('originalName')
    }, null).then((response) => {
      if (response.error) {
        return;
      }
      this.set('model', response);
      this.setup();
      this.flashMessages.success(`Saved ${form.name}.`);
    });
  },

  @action
  activate(form) {
    this.get('gameApi').requestOne('henshinActivateForm', { name: form.name }, null).then((response) => {
      if (response.error) {
        return;
      }
      this.set('model', response);
      this.setup();
      this.flashMessages.success(`You shift into ${form.name}.`);
    });
  },

  @action
  revert() {
    this.get('gameApi').requestOne('henshinActivateForm', { name: null }, null).then((response) => {
      if (response.error) {
        return;
      }
      this.set('model', response);
      this.setup();
      this.flashMessages.success('You return to your true form.');
    });
  },

  @action
  remove(form) {
    if (!window.confirm(`Delete the ${form.name} form? This cannot be undone.`)) {
      return;
    }

    this.get('gameApi').requestOne('henshinDeleteForm', { name: form.name }, null).then((response) => {
      if (response.error) {
        return;
      }
      this.set('model', response);
      this.setup();
      this.flashMessages.success(`Deleted ${form.name}.`);
    });
  }
});
