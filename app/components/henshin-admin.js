import Component from '@ember/component';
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

export default Component.extend({
  tagName: '',
  gameApi: service(),
  flashMessages: service(),

  model: null,
  editingForm: null,
  editingTrueForm: false,
  originalName: null,
  loading: true,
  error: null,

  didInsertElement() {
    this._super(...arguments);
    this.load();
  },

  load() {
    let char = this.get('char');
    if (!char || !char.id) {
      this.set('loading', false);
      this.set('error', 'No character was provided.');
      return;
    }

    this.get('gameApi').requestOne('henshinAdminForms', { id: char.id }, null).then(
      (response) => {
        if (response.error) {
          this.set('error', response.error);
        } else {
          this.set('error', null);
          this.set('model', response);
          this.setup();
        }
        this.set('loading', false);
      },
      () => {
        this.set('error', 'Unable to load henshins.');
        this.set('loading', false);
      }
    );
  },

  setup() {
    this.set('editingTrueForm', false);
    this.set('originalName', null);
    this.set('editingForm', this.blankForm());
  },

  blankForm() {
    return {
      name: '',
      color: this.get('model.default_color') || '',
      shortdesc: '',
      description: ''
    };
  },

  previewName: computed('editingForm.name', function() {
    let form = this.get('editingForm') || {};
    return form.name || 'Form Name';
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
      this.get('flashMessages').danger('The form needs a name.');
      return;
    }

    this.set('error', null);
    if (this.get('editingTrueForm')) {
      this.get('gameApi').requestOne('henshinAdminSaveTrueForm', {
        id: this.get('char.id'),
        color: form.color || '',
        shortdesc: form.shortdesc || '',
        description: form.description || ''
      }, null).then(
        (response) => {
          if (response.error) {
            this.set('error', response.error);
            return;
          }
          this.set('model', response);
          this.setup();
          this.get('flashMessages').success('Saved the base form.');
        },
        () => {
          this.set('error', 'Unable to save the base form.');
        }
      );
      return;
    }

    this.get('gameApi').requestOne('henshinAdminSaveForm', {
      id: this.get('char.id'),
      form: form,
      original_name: this.get('originalName')
    }, null).then(
      (response) => {
        if (response.error) {
          this.set('error', response.error);
          return;
        }
        this.set('model', response);
        this.setup();
        this.get('flashMessages').success(`Saved ${form.name}.`);
      },
      () => {
        this.set('error', 'Unable to save the form.');
      }
    );
  },

  @action
  remove(form) {
    if (!window.confirm(`Delete the ${form.name} form? This cannot be undone.`)) {
      return;
    }

    this.set('error', null);
    this.get('gameApi').requestOne('henshinAdminDeleteForm', {
      id: this.get('char.id'),
      name: form.name
    }, null).then(
      (response) => {
        if (response.error) {
          this.set('error', response.error);
          return;
        }
        this.set('model', response);
        this.setup();
        this.get('flashMessages').success(`Deleted ${form.name}.`);
      },
      () => {
        this.set('error', 'Unable to delete the form.');
      }
    );
  }
});
