/* Walking on the ground: how high the ground is, what stops you, and where you may go. No drawing happens here. Sizes in feet. */
export const AREA = { x0: -83.5, z0: -62.5, x1: 150.5, z1: 109.5 };   // from walk-area.png: nobody can leave this rectangle
export const EYE = 5.3;                  // a person of 5 ft 8 in: the eyes are about 4.5 inches below the top of the head
export const JUMP = 15.8;                // feet per second upwards
const STEP = 1.6, BODY = .9, TALL = 6, WALK = 12, RUN = 30, GRAVITY = 34;

/* solids: [{ x0, x1, y0, y1, z0, z1, on() }] */
export function makeWalker(solids, water) {
  const me = { x: 0, z: 0, feet: 0, up: 0, vx: 0, vz: 0, phase: 0, sway: 0, dip: 0 };      // phase, sway and dip are for the small head movement
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const away = (s, x, z) => Math.hypot(x - clamp(x, s.x0, s.x1), z - clamp(z, s.z0, s.z1));

  /* land and roads are level; past the road edge the bank slopes down into the fields, which have low ridges between them */
  function ground(x, z) {
    const into = z < 0 ? -12.3 - z : Math.min(x - 100.6, z - 3); if (into <= .4) return 0;
    const lines = z < 0 ? [z + 62, x + 66, x - 48, x - 128] : [z - 40, z - 104, z < 40 ? x - 128 : 9];
    const ridge = .5 * Math.max(0, 1 - Math.max(0, Math.min(...lines.map(Math.abs)) - .6) / .9);
    return Math.max(water + ridge, (into - .4) * (water / 2.6));
  }
  function floor() {
    let y = ground(me.x, me.z);
    for (const s of solids) if (s.y1 > y && s.y1 <= me.feet + STEP && me.x >= s.x0 && me.x <= s.x1 && me.z >= s.z0 && me.z <= s.z1 && s.on()) y = s.y1;
    return y;
  }
  /* blocked only when moving closer, so you can always step back out of anything */
  const blocked = (x, z) => solids.some(s => s.y1 > me.feet + STEP && s.y0 < me.feet + TALL && away(s, x, z) < BODY && away(s, x, z) < away(s, me.x, me.z) && s.on());
  function move(dx, dz) {
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .3); 
    for (let i = 0; i < n; i++) {
      const x = clamp(me.x + dx / n, AREA.x0, AREA.x1), z = clamp(me.z + dz / n, AREA.z0, AREA.z1);
      if (!blocked(x, me.z)) me.x = x;      // each direction on its own, so you slide along walls
      if (!blocked(me.x, z)) me.z = z;
      if (!me.up) { const f = floor(); if (f > me.feet) me.feet = Math.min(f, me.feet + .25); }
    }
  }
  return Object.assign(me, {
    place(x, z) { Object.assign(me, { x, z, feet: 0, up: 0, vx: 0, vz: 0, phase: 0, sway: 0, dip: 0 }); me.feet = floor(); },
    under: () => floor(),
    push(forward, yaw) { move(Math.sin(yaw) * forward, Math.cos(yaw) * forward); },
    /* one moment of walking; returns true while something is still moving */
    tick(dt, yaw, { ahead = 0, side = 0, run = false, jump = false, gait = [WALK, RUN] }) {
      const L = Math.hypot(ahead, side), k = L > 1 ? 1 / L : 1, v = gait[run ? 1 : 0] * k, ease = 1 - Math.exp(-12 * dt);
      me.vx += ((Math.sin(yaw) * ahead - Math.cos(yaw) * side) * v - me.vx) * ease;
      me.vz += ((Math.cos(yaw) * ahead + Math.sin(yaw) * side) * v - me.vz) * ease;
      if (!L && Math.hypot(me.vx, me.vz) < .05) me.vx = me.vz = 0;
      const ox = me.x, oz = me.z; move(me.vx * dt, me.vz * dt);
      const f = floor(), drop = me.feet - f;
      if (jump && !me.up && drop < .3) me.up = JUMP;
      if (me.up || drop > .7) { me.up -= GRAVITY * dt; me.feet += me.up * dt; if (me.feet <= f) { me.dip = Math.min(.45, -me.up * .03); me.feet = f; me.up = 0; } }
      else me.feet = Math.abs(drop) < .005 ? f : me.feet - drop * ease;
      /* head movement follows the steps really taken, so it stops against a wall and in the air */
      const speed = dt ? Math.hypot(me.x - ox, me.z - oz) / dt : 0; me.phase += dt * Math.PI * (1 + speed * .065);
      me.sway += ((me.up ? 0 : Math.min(1, speed / RUN) ** .6) - me.sway) * (1 - Math.exp(-7 * dt)); me.dip *= Math.exp(-8 * dt);
      if (me.sway < .004) me.sway = 0; if (me.dip < .004) me.dip = 0;
      return !!(me.sway || me.dip || L || me.vx || me.vz || me.up || me.feet !== f);
    }
  });
}
