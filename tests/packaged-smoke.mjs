// Run after a successful build. Exercise the installed tarball, not source imports.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const temp = mkdtempSync(join(tmpdir(), 'devdeck-package-'));
const root = join(temp, 'projects');
const app = join(root, 'fixture-app');
const installation = join(temp, 'install');
let child;
let fixturePid;
let logs = '';
let listener;
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const wait = async (probe, label, timeout = 30000) => {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try { const result = await probe(); if (result) return result; } catch {}
    if (child?.exitCode !== null && child?.exitCode !== undefined) throw new Error(`DevDeck exited: ${child.exitCode}\n${logs}`);
    await sleep(100);
  }
  throw new Error(`Timed out: ${label}\n${logs}`);
};
const openPort = async () => {
  const server = createServer();
  await new Promise((ok, reject) => server.once('error', reject).listen(0, '127.0.0.1', ok));
  const { port } = server.address();
  await new Promise((ok) => server.close(ok));
  return port;
};
try {
  mkdirSync(app, { recursive: true });
  mkdirSync(installation);
  const port = await openPort();
  let demoPort = await openPort();
  while (demoPort === port) demoPort = await openPort();
  const demo = join(app, 'demo.mjs');
  writeFileSync(demo, `import http from 'node:http';\nhttp.createServer((q,s)=>s.end('fixture')).listen(${demoPort}, '127.0.0.1');\n`);
  writeFileSync(join(app, 'package.json'), JSON.stringify({name:'devdeck-smoke-fixture', scripts:{dev:`node ${JSON.stringify(demo)} --port ${demoPort}`}}));
  const observer = join(temp, 'observe.cjs');
  // Observe the actual OS socket address, not the advertised URL or arguments.
  // Does not substitute, mock, or alter the listener.
  writeFileSync(observer, `const net = require('node:net');\nconst listen = net.Server.prototype.listen;\nnet.Server.prototype.listen = function (...args) { this.once('listening', () => { const a = this.address(); if (a && typeof a === 'object') console.log('DEVDECK_TEST_LISTEN ' + JSON.stringify(a)); }); return listen.apply(this, args); };\n`);
  const packed = JSON.parse(execFileSync(npm, ['pack','--json','--ignore-scripts','--pack-destination',temp], {encoding:'utf8'}));
  assert.equal(packed.length, 1);
  execFileSync(npm, ['install','--ignore-scripts','--no-audit','--no-fund',join(temp, packed[0].filename)], {cwd:installation, stdio:'inherit'});
  const launcher = join(installation, 'node_modules','@peterpix','devdeck','bin','devdeck.mjs');
  const base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath,[launcher,'--port',String(port),'--root',root,'--no-open'], {cwd:installation,env:{...process.env,DEVDECK_WORKSPACES_FILE:join(temp,'workspaces.json'),NEXT_TELEMETRY_DISABLED:'1',NODE_OPTIONS:`${process.env.NODE_OPTIONS || ''} --require=${JSON.stringify(observer)}`.trim()},stdio:['ignore','pipe','pipe']});
  const onData = (chunk) => {
    logs += chunk.toString();
    const found = [...logs.matchAll(/DEVDECK_TEST_LISTEN (\{[^\n]+\})/g)].map((m)=>JSON.parse(m[1]));
    listener = found.find((a)=>a.port === port);
  };
  child.stdout.on('data',onData); child.stderr.on('data',onData);
  const data = await wait(async()=> {const r = await fetch(`${base}/api/apps`,{signal:AbortSignal.timeout(1000)}); if(r.ok) return r.json();},'api/apps');
  assert.equal(data.count,1);
  assert.equal(data.apps[0].name,'devdeck-smoke-fixture');
  await wait(()=>listener,'actual server socket');
  assert.equal(listener.address,'127.0.0.1','dashboard must bind IPv4 loopback, not a wildcard/LAN interface');
  console.log('PASS packaged discovery and actual socket',listener.address);
  const start = await fetch(`${base}/api/apps/start`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({dir:'fixture-app'}),signal:AbortSignal.timeout(10000)});
  const started = await start.json();
  assert.ok(start.ok && started.started,JSON.stringify(started)); fixturePid = started.pid;
  await wait(async()=>{const r=await fetch(`http://127.0.0.1:${demoPort}`,{signal:AbortSignal.timeout(1000)}); return r.ok && await r.text() === 'fixture';},'fixture start');
  const stop = await fetch(`${base}/api/apps/kill`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({dir:'fixture-app'}),signal:AbortSignal.timeout(15000)});
  assert.ok(stop.ok,await stop.text());
  await wait(async()=>{try {await fetch(`http://127.0.0.1:${demoPort}`,{signal:AbortSignal.timeout(1000)});return false;}catch{return true;}},'fixture stop');
  fixturePid = undefined;
  console.log('PASS packaged fixture start and stop');
  const exited = new Promise((ok)=>child.once('exit',ok));
  child.kill('SIGTERM');
  await Promise.race([exited,sleep(10000, undefined, {ref:false}).then(()=>{throw new Error('CLI did not exit');})]);
  await wait(async()=>{try{await fetch(`${base}/api/apps`,{signal:AbortSignal.timeout(1000)});return false;}catch{return true;}},'closed listener');
  console.log('PASS packaged shutdown');
} finally {
  if (child && child.exitCode === null && !child.signalCode) child.kill('SIGKILL');
  if (fixturePid) {try { process.kill(-fixturePid,'SIGTERM'); } catch {}}
  rmSync(temp,{recursive:true,force:true});
}
