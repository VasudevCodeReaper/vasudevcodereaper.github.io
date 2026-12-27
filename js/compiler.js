// Runs hellc (HELL++ v0.3), compiled from its C++ sources to WebAssembly, away from the page.
importScripts('hellc.js');
let out = [], hellc;
const boot = async () => { hellc = await createHellc({ print: s => out.push(['', s]), printErr: s => out.push(['x', s]) }); hellc.FS.mkdir('/work'); hellc.FS.chdir('/work'); };
let ready = boot(); ready.catch(() => {});
onmessage = async ({ data: { id, file, source } }) => {
  try { await ready; } catch { return postMessage({ id, out: [['x', 'The compiler could not start in this browser.']] }); }
  out = [];
  hellc.FS.writeFile(file, source);
  try { hellc.callMain(['run', file]); } catch (e) { out.push(['x', `hellc stopped: ${e.message || e}`]); ready = boot(); }
  postMessage({ id, out });
};
