async ({ log, sec }) => {
  const ctx = new OfflineAudioContext(2, Math.ceil(sec * 44100), 44100);
  // Sound は自分で AudioContext を作るので、録音用の物とすり替える
  const Real = window.AudioContext;
  window.AudioContext = function () { return ctx; };
  sound.ctx = null; sound.echo = sound.room = null;
  for (const k of ['bufs', 'loops', 'last']) for (const i of Object.keys(sound[k])) delete sound[k][i];
  sound.voices = 0;
  sound.start();
  window.AudioContext = Real;
  const at = new Map();
  for (const e of log) (at.get(e.t) ?? at.set(e.t, []).get(e.t)).push(e);
  for (const [t, list] of at) {
    const run = () => list.forEach((e) => sound[e.f](...e.a));
    if (t <= 0) run();
    else if (t < sec) ctx.suspend(t).then(() => { run(); ctx.resume(); });
  }
  const b = await ctx.startRendering();
  const l = b.getChannelData(0), r = b.getChannelData(1);
  const o = new Float32Array(l.length * 2);
  for (let i = 0; i < l.length; i++) { o[i * 2] = l[i]; o[i * 2 + 1] = r[i]; }
  const u = new Uint8Array(o.buffer);
  let s = '';
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
}
