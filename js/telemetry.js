// Lightweight local usability testing session logger (zero external tracking)

export class SessionTelemetry {
  constructor() {
    this.reset();
  }

  reset(preset = 'fresh') {
    this.sessionId = `sess-${Date.now().toString(36)}`;
    this.startedAt = Date.now();
    this.preset = preset;
    this.distanceM = 0;
    this.events = [];
    this.log('session_start', { preset });
  }

  setDistanceM(meters) {
    this.distanceM = Math.round(meters * 10) / 10;
  }

  log(type, payload = {}) {
    const now = Date.now();
    this.events.push({
      t_ms: now - this.startedAt,
      timestamp: new Date(now).toISOString(),
      type,
      ...payload,
    });
  }

  getSummary() {
    const elapsedSec = Math.round((Date.now() - this.startedAt) / 1000);
    const selects = this.events.filter((e) => e.type === 'item_selected').length;
    const packs = this.events.filter((e) => e.type === 'item_packed').length;
    const unpacks = this.events.filter((e) => e.type === 'item_unpacked').length;
    const shelvesOpened = this.events.filter((e) => e.type === 'shelf_opened').length;
    const basketAdds = this.events.filter((e) => e.type === 'basket_item_added').length;
    const wrongPicks = this.events.filter(
      (e) => e.type === 'basket_item_added' && e.onList === false
    ).length;

    return {
      sessionId: this.sessionId,
      preset: this.preset,
      elapsedSec,
      distanceM: this.distanceM,
      totalEvents: this.events.length,
      selects,
      packs,
      unpacks,
      shelvesOpened,
      basketAdds,
      wrongPicks,
    };
  }

  toJSON() {
    return JSON.stringify(
      {
        summary: this.getSummary(),
        events: this.events,
      },
      null,
      2
    );
  }

  toCSV() {
    const header = 't_ms,timestamp,type,detail';
    const rows = this.events.map((e) => {
      const { t_ms, timestamp, type, ...rest } = e;
      const detail = JSON.stringify(rest).replace(/"/g, '""');
      return `${t_ms},${timestamp},${type},"${detail}"`;
    });
    return [header, ...rows].join('\n');
  }
}
