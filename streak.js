// Works out a friend streak from the days each person practiced. Days are written like 2026-12-29.
const STREAK = (() => {
  const clocks = {};
  // The date where a person is. Each person's day ends at their own midnight.
  const clock = timeZone => new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  function dateIn(zone, when = Date.now()) {
    if (!clocks[zone]) try { clocks[zone] = clock(zone); } catch { clocks[zone] = clock('UTC'); } // a zone this phone does not know
    return clocks[zone].format(when);
  }
  const myZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
  const shift = (day, by) => { const d = new Date(`${day}T12:00Z`); d.setUTCDate(d.getUTCDate() + by); return d.toISOString().slice(0, 10); };

  // Counts back from the newest date. A day counts when both practiced on it.
  // A day someone has not done yet is skipped while they still have time, and ends the streak once their midnight passes.
  function count({ mine, friends, zone, friendZone, started, now = Date.now() }) {
    const me = new Set(mine), friend = new Set(friends), today = dateIn(zone, now), friendToday = dateIn(friendZone, now);
    let total = 0;
    for (let day = today > friendToday ? today : friendToday; day >= started; day = shift(day, -1)) {
      if (me.has(day) && friend.has(day)) total++;
      else if ((!me.has(day) && today > day) || (!friend.has(day) && friendToday > day)) break;
    }
    return total;
  }

  // How long until a date ends where a person is, in words. Empty once it is over.
  function timeLeft(day, zone, now = Date.now()) {
    if (dateIn(zone, now) > day) return '';
    let minutes = 0;
    while (dateIn(zone, now + minutes * 60000) <= day) minutes += 5;
    const hours = Math.round(minutes / 60);
    return minutes < 60 ? `${minutes} minutes` : `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  const city = zone => zone.split('/').pop().replaceAll('_', ' ');
  return { dateIn, myZone, shift, count, timeLeft, city };
})();
