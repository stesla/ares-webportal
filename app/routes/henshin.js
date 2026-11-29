import Route from '@ember/routing/route';
import { inject as service } from '@ember/service';
import AuthenticatedRoute from 'ares-webportal/mixins/authenticated-route';

export default Route.extend(AuthenticatedRoute, {
  gameApi: service(),

  model: function() {
    return this.get('gameApi').requestOne('henshinForms');
  },

  setupController: function(controller, model) {
    this._super(controller, model);
    controller.setup();
  }
});
