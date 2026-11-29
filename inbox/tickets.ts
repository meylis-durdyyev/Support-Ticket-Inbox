import fixtures from "./fixtures.json"
import { isRecord, readStored, store } from "../shared/storage"

export const statuses = ["Open", "In progress", "Resolved"] as const
export const priorities = ["High", "Normal", "Low"] as const
export type TicketUpdate = {
  status: typeof statuses[number]
  priority: typeof priorities[number]
}
export type Ticket = TicketUpdate & {
  id: number
  subject: string
  customer: string
  received: string
  message: string
}

const seed = fixtures as Ticket[]

const key = "portfolio.support-tickets.v1"

function isUpdate(value: unknown): value is TicketUpdate {
  return isRecord(value)
    && statuses.some((status) => status === value.status)
    && priorities.some((priority) => priority === value.priority)
}

function isUpdates(value: unknown): value is Record<string, TicketUpdate> {
  return isRecord(value) && Object.values(value).every(isUpdate)
}

export type TicketApi = {
  list(): Promise<Ticket[]>
  update(id: number, values: TicketUpdate, simulate?: boolean): Promise<{ ticket: Ticket; persisted: boolean }>
}

export function createHttpTicketApi(): TicketApi {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(path, options)
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}))
      throw new Error(payload.error || `Request failed (${response.status}).`)
    }
    return response.json()
  }
  return {
    list: () => request("/api/tickets"),
    update: (id, values, simulate) => request(`/api/tickets/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, simulate }),
    }),
  }
}

export function createTicketApi(delay = 220) {
  let updates = readStored(key, isUpdates) ?? {}
  const tickets = () => seed.map((ticket) => ({ ...ticket, ...updates[ticket.id] }))
  const respond = async (method: "GET" | "PATCH", path: string, body?: TicketUpdate, simulate = false) => {
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay))
    if (method === "GET" && path === "/api/tickets") return Response.json(tickets())
    const id = Number(path.match(/^\/api\/tickets\/(\d+)$/)?.[1])
    const ticket = tickets().find((item) => item.id === id)
    if (!ticket) return Response.json({ error: "Ticket not found." }, { status: 404 })
    if (!isUpdate(body)) return Response.json({ error: "Choose a valid status and priority." }, { status: 400 })
    if (simulate) {
      return Response.json({ error: "Simulated service outage (503). Your changes are ready to retry." }, { status: 503 })
    }
    updates = { ...updates, [id]: body }
    const persisted = store(key, updates)
    return Response.json({ ticket: { ...ticket, ...body }, persisted })
  }
  return {
    async list(): Promise<Ticket[]> {
      const response = await respond("GET", "/api/tickets")
      if (!response.ok) throw new Error("Tickets could not be loaded.")
      return response.json()
    },
    async update(id: number, values: TicketUpdate, simulate = false): Promise<{ ticket: Ticket; persisted: boolean }> {
      const response = await respond("PATCH", `/api/tickets/${id}`, values, simulate)
      if (!response.ok) {
        const payload: { error: string } = await response.json()
        throw new Error(payload.error)
      }
      return response.json()
    },
  }
}
