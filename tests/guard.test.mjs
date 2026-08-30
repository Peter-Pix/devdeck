// Testy pro lib/guard.ts — assertLocalhost guard pro API routes.
// Ověřuje, že localhost host/remoteAddr projde (null) a non-localhost → 403.
// Spustí se: node --test tests/guard.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// lib/guard.ts importuje 'next/server', který pod node:test nelze resolvnout
// (Next.js runtime resolver). Nahradíme ho stubem přes module hooks,
// ať se guard.ts dá naimportovat i mimo Next.js runtime.
register(new URL('./_next-server-loader.mjs', import.meta.url), import.meta.url);

const mod = await import('../lib/guard.ts?v=' + Date.now()).catch(
  () => import('../lib/guard.ts')
);
const { assertLocalhost } = mod;

/**
 * Vytvoří mock Request objekt.
 * Standardní Request nemá `socket` — simulujeme ho vlastní vlastností,
 * ať guard může číst remoteAddress (Next.js Request na Node internals ho má).
 */
function makeRequest({ host, remoteAddr } = {}) {
  const headers = new Headers();
  if (host) headers.set('host', host);

  const req = new Request('http://launchpad.test', { headers });
  if (remoteAddr !== undefined) {
    Object.defineProperty(req, 'socket', {
      value: { remoteAddress: remoteAddr },
      configurable: true,
    });
  }
  return req;
}

test('assertLocalhost: localhost host → null (povoleno)', () => {
  assert.equal(assertLocalhost(makeRequest({ host: 'localhost:3005' })), null);
});

test('assertLocalhost: 127.0.0.1 host → null (povoleno)', () => {
  assert.equal(assertLocalhost(makeRequest({ host: '127.0.0.1:3005' })), null);
});

test('assertLocalhost: [::1] host → null (povoleno)', () => {
  assert.equal(assertLocalhost(makeRequest({ host: '[::1]:3005' })), null);
});

test('assertLocalhost: remoteAddr 127.0.0.1 → null (povoleno)', () => {
  assert.equal(
    assertLocalhost(makeRequest({ remoteAddr: '127.0.0.1' })),
    null
  );
});

test('assertLocalhost: remoteAddr ::1 → null (povoleno)', () => {
  assert.equal(assertLocalhost(makeRequest({ remoteAddr: '::1' })), null);
});

test('assertLocalhost: remoteAddr ::ffff:127.0.0.1 → null (povoleno)', () => {
  assert.equal(
    assertLocalhost(makeRequest({ remoteAddr: '::ffff:127.0.0.1' })),
    null
  );
});

test('assertLocalhost: non-localhost host → 403', () => {
  const res = assertLocalhost(makeRequest({ host: 'evil.example.com' }));
  assert.ok(res, 'guard měl vrátit NextResponse');
  assert.equal(res.status, 403);
});

test('assertLocalhost: non-localhost remoteAddr → 403', () => {
  const res = assertLocalhost(
    makeRequest({ host: null, remoteAddr: '203.0.113.10' })
  );
  assert.ok(res, 'guard měl vrátit NextResponse');
  assert.equal(res.status, 403);
});

test('assertLocalhost: chybějící host i remoteAddr → 403', () => {
  // Žádné socket, žádný host header — nelze ověřit localhost, takže 403.
  const res = assertLocalhost(makeRequest({}));
  assert.ok(res, 'guard měl vrátit NextResponse');
  assert.equal(res.status, 403);
});
