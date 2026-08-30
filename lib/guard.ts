import { NextResponse } from 'next/server';

function isLocalAddress(host: string | null, remoteAddr: string | null): boolean {
  // Trust loopback only
  const safeHosts = ['localhost', '127.0.0.1', '[::1]', '::1'];
  if (host) {
    let h = host;
    if (h.startsWith('[')) {
      // IPv6 v závorkách: [::1]:3005 → [::1]. indexOf(']') je nejdelší —
      // uvnitř závorek je víc dvojteček, takže split(':')[0] by vrátil '['.
      const bracketEnd = h.indexOf(']');
      if (bracketEnd !== -1) h = h.slice(0, bracketEnd + 1);
    } else {
      // Host bez závorek: localhost:3005 → localhost
      h = h.split(':')[0];
    }
    h = h.toLowerCase();
    if (safeHosts.includes(h)) return true;
  }
  if (remoteAddr) {
    const a = remoteAddr;
    if (a === '127.0.0.1' || a === '::1' || a.startsWith('::ffff:127.0.0.1')) return true;
  }
  return false;
}

export function assertLocalhost(req: Request) {
  const host = req.headers.get('host');
  // @ts-ignore — Next.js Request extends standard Request; socket is available on Node internals
  const remoteAddr = req.socket?.remoteAddress ?? null;
  if (!isLocalAddress(host, remoteAddr)) {
    return NextResponse.json(
      { error: 'Pouze localhost přístup' },
      { status: 403 }
    );
  }
  return null;
}
