// Node.js module hooks: nahrazuje 'next/server' stubem.
// Registrace: `import { register } from 'node:module'; register('./_next-server-loader.mjs', import.meta.url);`
export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'next/server') {
    return {
      url: new URL('_next-server-mock.mjs', import.meta.url).href,
      shortCircuit: true,
    };
  }
  return nextResolve(specifier, context);
}
