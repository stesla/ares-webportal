import Controller from '@ember/controller';
import { inject as service } from '@ember/service';
import AuthenticatedController from 'ares-webportal/mixins/authenticated-controller';

export default Controller.extend(AuthenticatedController, {
  gameApi: service(),
  flashMessages: service(),

  newName: '',
  newDescription: '',
  assignItemName: '',
  assignCharName: '',
  editItemName: '',
  editDescription: '',

  actions: {
    claim(item) {
      return this.gameApi.requestOne('collectibleClaim', { id: item.id }, null).then((response) => {
        if (response.error) {
          return;
        }
        this.flashMessages.success(`You claim ${item.name}.`);
        this.send('reloadModel');
      });
    },

    release(item) {
      return this.gameApi.requestOne('collectibleRelease', { id: item.id }, null).then((response) => {
        if (response.error) {
          return;
        }
        this.flashMessages.success(`You give up ${item.name}.`);
        this.send('reloadModel');
      });
    },

    deleteItem(item) {
      if (!confirm(`Delete ${item.name}? This cannot be undone.`)) {
        return;
      }
      return this.gameApi.requestOne('collectibleDelete', { id: item.id }, null).then((response) => {
        if (response.error) {
          return;
        }
        this.flashMessages.success(`${item.name} deleted.`);
        this.send('reloadModel');
      });
    },

    createItem() {
      let name = this.newName;
      return this.gameApi.requestOne('collectibleCreate', {
        name: name,
        description: this.newDescription
      }, null).then((response) => {
        if (response.error) {
          return;
        }
        this.flashMessages.success(`${name} created.`);
        this.set('newName', '');
        this.set('newDescription', '');
        this.send('reloadModel');
      });
    },

    assignItem() {
      let name = this.assignItemName;
      return this.gameApi.requestOne('collectibleAssign', {
        name: name,
        character: this.assignCharName
      }, null).then((response) => {
        if (response.error) {
          return;
        }
        this.flashMessages.success(`${name} assigned.`);
        this.set('assignItemName', '');
        this.set('assignCharName', '');
        this.send('reloadModel');
      });
    },

    updateDescription() {
      let name = this.editItemName;
      return this.gameApi.requestOne('collectibleUpdate', {
        name: name,
        description: this.editDescription
      }, null).then((response) => {
        if (response.error) {
          return;
        }
        this.flashMessages.success(`${name} updated.`);
        this.set('editItemName', '');
        this.set('editDescription', '');
        this.send('reloadModel');
      });
    }
  }
});
