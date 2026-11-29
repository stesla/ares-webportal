import Component from '@ember/component';

export default Component.extend({
  tagName: '',
  
  didInsertElement: function() {
    this._super(...arguments);
    let self = this;
    this.set('updateCallback', function() { return self.onUpdate(); } );
  },
  
onUpdate: function() {
  return {
    daily_footprint: this.get('char.custom.daily_footprint'),
    civilian_life: this.get('char.custom.civilian_life'),
    magical_kit: this.get('char.custom.magical_kit'),
    ooc_notes: this.get('char.custom.ooc_notes')
  };
}
});