import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

const fixtures = JSON.parse(await readFile(new URL("./inbox/fixtures.json", import.meta.url), "utf8"))

export function makeServer() {
  const tickets = new Map(fixtures.map((ticket) => [ticket.id, { ...ticket }]))
  return createServer(async (request, response) => {
    const json = (status, payload) => {
      response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" })
      response.end(JSON.stringify(payload))
    }
    const path = new URL(request.url, "http://localhost").pathname
    if (request.method === "GET" && path === "/api/tickets") return json(200, [...tickets.values()])

    const ticketMatch = path.match(/^\/api\/tickets\/(\d+)$/)
    if (request.method === "PATCH" && ticketMatch) {
      const id = Number(ticketMatch[1])
      const ticket = tickets.get(id)
      if (!ticket) return json(404, { error: "Ticket not found." })
      try {
        const chunks = []
        let size = 0
        for await (const chunk of request) {
          size += chunk.length
          if (size <= 4096) chunks.push(chunk)
        }
        if (size > 4096) return json(413, { error: "Request is too large." })
        const { status, priority, simulate } = JSON.parse(Buffer.concat(chunks).toString())
        if (!["Open", "In progress", "Resolved"].includes(status) || !["High", "Normal", "Low"].includes(priority)) {
          return json(400, { error: "Choose a valid status and priority." })
        }
        if (simulate === true) return json(503, { error: "Simulated service outage (503). Your changes are ready to retry." })
        const saved = { ...ticket, status, priority }
        tickets.set(id, saved)
        return json(200, { ticket: saved, persisted: false })
      } catch {
        return json(400, { error: "Expected a JSON ticket update." })
      }
    }

    // Only serve the app and Vite's generated assets.
    if (request.method === "GET" && (path === "/" || /^\/assets\/[\w.-]+\.(?:js|css)$/.test(path))) {
      const file = path === "/" ? "index.html" : path.slice(1)
      try {
        const content = await readFile(new URL(`./inbox/dist-http/${file}`, import.meta.url))
        const type = file.endsWith(".js") ? "text/javascript" : file.endsWith(".css") ? "text/css" : "text/html"
        response.writeHead(200, { "Content-Type": type + "; charset=utf-8" })
        return response.end(content)
      } catch {
        return json(404, { error: "Run pnpm build:api before opening the server." })
      }
    }
    return json(404, { error: "Route not found." })
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  makeServer().listen(Number(process.env.PORT ?? 4175), "127.0.0.1", () => {
    console.log(`Support Ticket Inbox at http://127.0.0.1:${process.env.PORT ?? 4175}`)
  })
}
