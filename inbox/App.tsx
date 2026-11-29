import { useEffect, useRef, useState, type FormEvent } from "react"
import { createTicketApi, priorities, statuses, type Ticket, type TicketApi, type TicketUpdate } from "./tickets"

type Filter = "All" | Ticket["status"]
const filters: Filter[] = ["All", ...statuses]

function TicketDetail({ ticket, api, onSave }: {
  ticket: Ticket
  api: TicketApi
  onSave: (ticket: Ticket) => void
}) {
  const [draft, setDraft] = useState<TicketUpdate>({ status: ticket.status, priority: ticket.priority })
  const [simulate, setSimulate] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const dirty = draft.status !== ticket.status || draft.priority !== ticket.priority

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!dirty || busy) return
    setError("")
    setNotice("")
    setBusy(true)
    setSimulate(false)
    try {
      const result = await api.update(ticket.id, draft, simulate)
      onSave(result.ticket)
      setNotice(result.persisted ? "Ticket updated." : "Ticket updated for this session.")
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The ticket could not be saved.")
    } finally {
      setBusy(false)
    }
  }

  return <article className="detail" aria-labelledby="ticket-title">
    <div className="detail-heading">
      <p className="eyebrow">TICKET #{ticket.id}</p>
      <h2 id="ticket-title">{ticket.subject}</h2>
      <p className="muted">{ticket.customer} <span aria-hidden="true">·</span> {ticket.received} UTC</p>
    </div>
    <blockquote>{ticket.message}</blockquote>
    <form onSubmit={save}>
      <fieldset disabled={busy}>
        <legend>Update ticket</legend>
        <div className="fields">
          <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as Ticket["status"] })}>
            {statuses.map((status) => <option key={status}>{status}</option>)}
          </select></label>
          <label>Priority<select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value as Ticket["priority"] })}>
            {priorities.map((priority) => <option key={priority}>{priority}</option>)}
          </select></label>
        </div>
        <label className="check"><input type="checkbox" checked={simulate} onChange={(event) => setSimulate(event.target.checked)} /> Simulate a failed save</label>
        <button type="submit" className="primary" disabled={!dirty || busy}>{busy ? "Saving…" : error ? "Retry save" : "Save changes"}</button>
      </fieldset>
      {error && <p className="alert" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
    </form>
  </article>
}

export function App({ api: suppliedApi }: { api?: TicketApi }) {
  const [api] = useState(() => suppliedApi ?? createTicketApi())
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [load, setLoad] = useState<"loading" | "ready" | "error">("loading")
  const [request, setRequest] = useState(0)
  const [filter, setFilter] = useState<Filter>("All")
  const [query, setQuery] = useState("")
  const detail = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [selected, setSelected] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    api.list().then((rows) => {
      if (!active) return
      setTickets(rows)
      setSelected(rows[0]?.id ?? null)
      setLoad("ready")
    }).catch(() => { if (active) setLoad("error") })
    return () => { active = false }
  }, [api, request])

  const needle = query.trim().toLowerCase()
  const shown = tickets.filter((ticket) =>
    (filter === "All" || ticket.status === filter)
    && `${ticket.id} ${ticket.subject} ${ticket.customer}`.toLowerCase().includes(needle))
  const ticket = tickets.find((row) => row.id === selected)

  return <main className="shell">
    <header className="mast"><div><p className="eyebrow">X MARKET SUPPORT</p><h1>Ticket inbox</h1></div><span className="sample">Fictional tickets</span></header>
    {load === "loading" && <p role="status">Loading tickets…</p>}
    {load === "error" && <div role="alert"><p>Tickets could not be loaded.</p><button onClick={() => { setLoad("loading"); setRequest(request + 1) }}>Retry loading</button></div>}
    {load === "ready" && <div className="workspace">
      <section className="queue" aria-labelledby="queue-title">
        <h2 id="queue-title">Queue</h2>
        <label className="search">Search tickets<input type="search" ref={search} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Subject, customer, or ticket ID" /></label>
        <div className="filters" role="group" aria-label="Filter by status">
          {filters.map((value) => <button aria-pressed={filter === value} key={value} onClick={() => setFilter(value)}>{value}</button>)}
        </div>
        <p className="count" role="status">{shown.length} {shown.length === 1 ? "ticket" : "tickets"}</p>
        <ul className="rows">
          {shown.map((row) => <li key={row.id}><button className="row" aria-pressed={selected === row.id} onClick={() => { setSelected(row.id); detail.current?.focus() }}>
            <span className="row-top"><strong>{row.subject}</strong><span>{row.received}</span></span>
            <span className="row-meta">#{row.id} · {row.customer} · {row.status}</span>
          </button></li>)}
        </ul>
        {!shown.length && <p>No tickets match your filters.</p>}
      </section>
      {ticket && <div className="detail-region" ref={detail} tabIndex={-1}>
        <button className="back" type="button" onClick={() => search.current?.focus()}>Back to queue</button>
        <TicketDetail key={ticket.id} ticket={ticket} api={api} onSave={(updated) => setTickets((rows) => rows.map((row) => row.id === updated.id ? updated : row))} />
      </div>}
    </div>}
  </main>
}
