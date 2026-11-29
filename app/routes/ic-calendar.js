import Route from '@ember/routing/route';
import { inject as service } from '@ember/service';
import DefaultRoute from 'ares-webportal/mixins/default-route';

export default Route.extend(DefaultRoute, {
  gameApi: service(),

  queryParams: {
    month: { refreshModel: false }
  },

  model: function() {
    return this.gameApi.requestOne('icCalendar');
  }
});
