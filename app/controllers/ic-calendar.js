import Controller from '@ember/controller';
import { action, computed } from '@ember/object';
import { inject as service } from '@ember/service';
import AuthenticatedController from 'ares-webportal/mixins/authenticated-controller';
import ConfirmAction from 'ares-webportal/mixins/confirm-action';

const CALENDAR_YEAR = 2020;

const DEFAULT_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAYS = [ 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat' ];

function pad2(value) {
  return String(value).padStart(2, '0');
}

function isoDate(year, month, day) {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year, month) {
  const lengths = [ 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31 ];
  if (month === 2 && isLeapYear(year)) {
    return 29;
  }
  return lengths[month - 1];
}

function weekdayOf(year, month, day) {
  const date = new Date(Date.UTC(2000, 0, 1));
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCDay();
}

function nthWeekdayOfMonth(year, month, weekday, nth) {
  const total = daysInMonth(year, month);
  const days = [];

  for (let day = 1; day <= total; day++) {
    if (weekdayOf(year, month, day) === weekday) {
      days.push(day);
    }
  }

  if (days.length === 0) {
    return null;
  }

  const day = nth === -1 ? days[days.length - 1] : days[nth - 1];
  return day ? isoDate(year, month, day) : null;
}

function occurrenceDates(entry, year) {
  if (!entry.start_month) {
    return [];
  }

  const start = entry.rule_month
    ? nthWeekdayOfMonth(year, entry.rule_month, entry.rule_weekday, entry.rule_nth)
    : isoDate(year, entry.start_month, entry.start_day);

  if (!start) {
    return [];
  }

  let end = start;

  if (entry.end_rule_month) {
    end = nthWeekdayOfMonth(year, entry.end_rule_month, entry.end_rule_weekday, entry.end_rule_nth) || start;
    if (end < start) {
      end = nthWeekdayOfMonth(year + 1, entry.end_rule_month, entry.end_rule_weekday, entry.end_rule_nth) || start;
    }
  } else if (entry.end_month) {
    end = isoDate(year, entry.end_month, entry.end_day);
    if (end < start) {
      end = isoDate(year + 1, entry.end_month, entry.end_day);
    }
  }

  return [ { start, end } ];
}

function rangesForYear(entry, year) {
  return [ ...occurrenceDates(entry, year - 1), ...occurrenceDates(entry, year) ];
}

function formatDate(iso, monthNames) {
  const parts = iso.split('-').map(Number);
  return `${monthNames[parts[1] - 1]} ${parts[2]}`;
}

function formatRange(range, monthNames) {
  const start = formatDate(range.start, monthNames);
  if (range.start === range.end) {
    return start;
  }
  return `${start} - ${formatDate(range.end, monthNames)}`;
}

export default Controller.extend(AuthenticatedController, ConfirmAction, {
  gameApi: service(),
  flashMessages: service(),

  queryParams: [ 'month' ],

  month: null,

  formTitle: '',
  formStart: '',
  formEnd: '',
  formCategory: null,
  formDescription: '',
  formRepeat: false,
  editingId: null,
  pendingDelete: null,

  today: computed('model.today', function() {
    const parts = (this.get('model.today') || '').split('-').map(Number);
    return { month: parts[0], day: parts[1] };
  }),

  currentMonth: computed('month', 'today', function() {
    const month = Number(this.get('month'));
    return Number.isFinite(month) && month >= 1 && month <= 12 ? month : this.get('today.month');
  }),

  monthNames: computed('model.month_names', function() {
    const names = this.get('model.month_names');
    return names && names.length === 12 ? names : DEFAULT_MONTH_NAMES;
  }),

  monthName: computed('currentMonth', 'monthNames', function() {
    return this.get('monthNames')[this.get('currentMonth') - 1];
  }),

  weekdayNames: computed(function() {
    return WEEKDAYS;
  }),

  todayIso: computed('today', function() {
    const today = this.get('today');
    return isoDate(CALENDAR_YEAR, today.month, today.day);
  }),

  weeks: computed('currentMonth', 'todayIso', 'model.entries.[]', function() {
    const year = CALENDAR_YEAR;
    const month = this.get('currentMonth');
    const todayIso = this.get('todayIso');
    const entries = this.get('model.entries') || [];
    const dated = entries.map((entry) => ({ entry, ranges: rangesForYear(entry, year) }));

    const first = new Date(Date.UTC(2000, month - 1, 1));
    first.setUTCFullYear(year);
    const leading = first.getUTCDay();
    const totalDays = daysInMonth(year, month);

    const cells = [];
    for (let i = 0; i < leading; i++) {
      cells.push({ key: `lead-${i}`, blank: true });
    }

    for (let day = 1; day <= totalDays; day++) {
      const iso = isoDate(year, month, day);
      const dayEntries = dated
        .filter((item) => item.ranges.some((range) => range.start <= iso && range.end >= iso))
        .map((item) => item.entry);
      cells.push({ key: iso, iso, day, entries: dayEntries, isToday: iso === todayIso });
    }

    while (cells.length % 7 !== 0) {
      cells.push({ key: `tail-${cells.length}`, blank: true });
    }

    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
  }),

  monthEntries: computed('currentMonth', 'model.entries.[]', function() {
    const year = CALENDAR_YEAR;
    const month = this.get('currentMonth');
    const monthNames = this.get('monthNames');
    const startOfMonth = isoDate(year, month, 1);
    const endOfMonth = isoDate(year, month, daysInMonth(year, month));
    const entries = this.get('model.entries') || [];

    return entries
      .map((entry) => {
        const ranges = rangesForYear(entry, year)
          .filter((range) => range.start <= endOfMonth && range.end >= startOfMonth);
        if (ranges.length === 0) {
          return null;
        }
        return { entry, dateRange: formatRange(ranges[0], monthNames) };
      })
      .filter(Boolean);
  }),

  @action
  previousMonth() {
    this.shiftMonth(-1);
  },

  @action
  nextMonth() {
    this.shiftMonth(1);
  },

  @action
  jumpToToday() {
    this.set('month', String(this.get('today.month')));
  },

  shiftMonth(delta) {
    let month = this.get('currentMonth') + delta;

    if (month < 1) {
      month = 12;
    } else if (month > 12) {
      month = 1;
    }

    this.set('month', String(month));
  },

  categoryObject(key) {
    const categories = this.get('model.categories') || [];
    return categories.find((category) => category.key === key) || null;
  },

  defaultCategory() {
    const categories = this.get('model.categories') || [];
    return categories.length ? categories[0] : null;
  },

  resetForm() {
    this.setProperties({
      editingId: null,
      formTitle: '',
      formStart: '',
      formEnd: '',
      formCategory: this.defaultCategory(),
      formDescription: '',
      formRepeat: false,
    });
  },

  @action
  startCreate() {
    this.resetForm();
  },

  @action
  startEdit(entry) {
    this.setProperties({
      editingId: entry.id,
      formTitle: entry.title,
      formStart: entry.start_input,
      formEnd: entry.end_input,
      formCategory: this.categoryObject(entry.category),
      formDescription: entry.description || '',
      formRepeat: !!entry.repeats_annually,
    });
  },

  @action
  cancelForm() {
    this.resetForm();
  },

  @action
  categoryChanged(category) {
    this.set('formCategory', category);
  },

  @action
  saveEntry() {
    const editingId = this.get('editingId');
    const category = this.get('formCategory');

    const payload = {
      title: this.get('formTitle'),
      start_date: this.get('formStart'),
      end_date: this.get('formEnd'),
      category: category ? category.key : '',
      description: this.get('formDescription'),
      repeats_annually: this.get('formRepeat') ? 'true' : 'false',
    };

    let cmd = 'createICCalendarEntry';
    if (editingId) {
      cmd = 'editICCalendarEntry';
      payload.entry_id = editingId;
    }

    this.gameApi.requestOne(cmd, payload, null).then((response) => {
      if (response.error) {
        return;
      }
      this.flashMessages.success(editingId ? 'Calendar entry updated.' : 'Calendar entry added.');
      this.resetForm();
      this.send('reloadModel');
    });
  },

  @action
  confirmDelete(entry) {
    this.set('pendingDelete', entry);
    this.showActionConfirmation();
  },

  @action
  deleteEntry() {
    const entry = this.get('pendingDelete');
    this.hideActionConfirmation();

    if (!entry) {
      return;
    }

    this.gameApi.requestOne('deleteICCalendarEntry', { entry_id: entry.id }, null).then((response) => {
      if (response.error) {
        return;
      }
      this.set('pendingDelete', null);
      this.flashMessages.success('Calendar entry deleted.');
      this.send('reloadModel');
    });
  },

  resetOnExit() {
    this.resetForm();
    this.hideActionConfirmation();
    this.set('pendingDelete', null);
  },
});
