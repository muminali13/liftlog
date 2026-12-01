/* Merges two copies of Liftlog data. Shared by the browser and the sync server so both agree.
 *
 * Every category, exercise and set has an `id` and `u` (last-changed time, ms). Deleting something records
 * its id in `dead` with the delete time. When copies disagree, the newer change wins, record by record,
 * so sets logged on the phone and on the computer both survive a sync. Notes merge per date (`noteU`),
 * settings as a whole (`settingsU`). */
(function (root) {
  'use strict';
  const KINDS = ['categories', 'exercises', 'sets'];

  function merge(a, b) {
    a = a || {}; b = b || {};
    const dead = { ...(a.dead || {}) };
    for (const [id, t] of Object.entries(b.dead || {})) if (!(dead[id] >= t)) dead[id] = t;

    const out = { version: Math.max(a.version || 0, b.version || 0, 2), dead };
    for (const k of KINDS) {
      const m = new Map();
      for (const r of [...(a[k] || []), ...(b[k] || [])]) {
        const cur = m.get(r.id);
        if (!cur || (r.u || 0) > (cur.u || 0)) m.set(r.id, r);
      }
      out[k] = [...m.values()].filter((r) => !(dead[r.id] >= (r.u || 0)));
    }

    out.notes = {}; out.noteU = {};
    const an = a.notes || {}, bn = b.notes || {}, au = a.noteU || {}, bu = b.noteU || {};
    for (const d of new Set([...Object.keys(au), ...Object.keys(bu), ...Object.keys(an), ...Object.keys(bn)])) {
      const useB = (bu[d] || 0) > (au[d] || 0) || (!(d in au) && !(d in an));
      const text = useB ? bn[d] : an[d];
      out.noteU[d] = Math.max(au[d] || 0, bu[d] || 0);
      if (text) out.notes[d] = text;
    }

    const useB = !a.settings || ((b.settingsU || 0) > (a.settingsU || 0) && b.settings);
    out.settings = useB ? b.settings : a.settings;
    out.settingsU = useB ? b.settingsU || 0 : a.settingsU || 0;
    return out;
  }

  const api = { merge };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LiftlogMerge = api;
})(this);
