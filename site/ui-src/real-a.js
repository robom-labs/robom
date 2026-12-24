const REAL = { hooks: [], start() { Plan.init(); tabgo("today"); for (const f of REAL.hooks) f(); } };
