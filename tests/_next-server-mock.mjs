// Mock modulu next/server pro unit testy (tests/_next-server-stub.mjs loader).
export const NextResponse = {
  json(payload, init = {}) {
    return new Response(JSON.stringify(payload), {
      status: init.status ?? 200,
      headers: { 'content-type': 'application/json' },
    });
  },
};
