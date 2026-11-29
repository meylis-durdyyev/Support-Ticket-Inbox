import assert from "node:assert/strict"
import { once } from "node:events"
import { test } from "node:test"
import { makeServer } from "./server.mjs"

test("HTTP ticket edits fail safely and succeed on retry", async () => {
  const server = makeServer().listen(0, "127.0.0.1")
  await once(server, "listening")
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const read = async () => (await (await fetch(`${base}/api/tickets`)).json())[0]
    const update = (body) => fetch(`${base}/api/tickets/1042`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const initial = await read()
    assert.equal(initial.status, "Open")
    assert.equal((await update({ status: "bad", priority: "High" })).status, 400)
    assert.equal((await update({ status: "Resolved", priority: "High", simulate: true })).status, 503)
    assert.deepEqual(await read(), initial)
    assert.equal((await update({ status: "Resolved", priority: "High" })).status, 200)
    assert.equal((await read()).status, "Resolved")
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})
