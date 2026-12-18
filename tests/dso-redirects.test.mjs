// A token must never follow a redirect: the next origin would receive it.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { test } from 'node:test'

import { checkService } from '../skills/dso/deploiement-cpin/scripts/cpin-debug/lib.mjs'

const SCRIPTS = new URL('../skills/dso/deploiement-cpin/scripts/', import.meta.url)

const listen = handler => new Promise(resolve => {
  const server = createServer(handler).listen(0, '127.0.0.1', () => resolve(server))
})
const urlOf = server => `http://127.0.0.1:${server.address().port}`

test('debug checks do not follow a redirect', async t => {
  const received = []
  const other = await listen((request, response) => { received.push(request.headers['x-dso-token']); response.end() })
  const service = await listen((_, response) => { response.writeHead(302, { location: urlOf(other) }); response.end() })
  t.after(() => { other.close(); service.close() })
  t.mock.method(console, 'log', () => {})

  await checkService('console', urlOf(service), '/', 'fake-token', { header: 'x-dso-token', prefix: '' })

  assert.deepEqual(received, [])
})

// The two console scripts only run against a real https instance: their requests are read instead.
for (const file of ['cpin-console/console.mjs', 'cpin-console/vault.mjs', 'cpin-debug/lib.mjs']) {
  test(`${file}: every request that carries a token refuses redirects`, () => {
    const requests = readFileSync(new URL(file, SCRIPTS), 'utf8').split('fetch(').slice(1)
      .map(rest => rest.slice(0, 400)).filter(request => /Token|token/.test(request))
    assert.ok(requests.length > 0, 'no request with a token found')
    for (const request of requests) assert.match(request, /redirect: 'manual'/)
  })
}
