import Component from '@ember/component';
import { computed } from '@ember/object';

export default Component.extend({
  tagName: '',

  showTab: computed('char.background', 'char.custom.daily_footprint', 'char.custom.civilian_life', 'char.custom.magical_kit', 'char.custom.ooc_notes', function() {
    return !!(this.get('char.background') ||
              this.get('char.custom.daily_footprint') ||
              this.get('char.custom.civilian_life') ||
              this.get('char.custom.magical_kit') ||
              this.get('char.custom.ooc_notes'));
  })
});
