// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, expect, test } from "vitest"
import { App as Inbox } from "../inbox/App"
import { createTicketApi } from "../inbox/tickets"

beforeEach(() => localStorage.clear())
afterEach(cleanup)

test("inbox filters by status and by customer", async () => {
  render(<Inbox api={createTicketApi(0)} />)
  await screen.findByText("Charged twice for one order", { selector: "strong" })
  fireEvent.click(within(screen.getByRole("group", { name: "Filter by status" })).getByRole("button", { name: "Resolved" }))
  expect(screen.queryByText("Charged twice for one order", { selector: "strong" })).toBeNull()
  expect(screen.getByText("Replacement arrived safely", { selector: "strong" })).toBeTruthy()
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "no customer" } })
  expect(screen.getByText("No tickets match your filters.")).toBeTruthy()
})

test("failed ticket save preserves the draft without changing the queue; retry persists", async () => {
  const { unmount } = render(<Inbox api={createTicketApi(0)} />)
  await screen.findByRole("heading", { name: "Charged twice for one order" })
  const status = screen.getByRole("combobox", { name: "Status" }) as HTMLSelectElement
  fireEvent.change(status, { target: { value: "Resolved" } })
  fireEvent.click(screen.getByRole("checkbox", { name: "Simulate a failed save" }))
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }))
  expect((await screen.findByRole("alert")).textContent).toContain("503")
  expect(status.value).toBe("Resolved")
  expect(screen.getByText("#1042 · Mira Chen · Open")).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: "Retry save" }))
  await screen.findByText("Ticket updated.")
  unmount()
  render(<Inbox api={createTicketApi(0)} />)
  expect(await screen.findByText("#1042 · Mira Chen · Resolved")).toBeTruthy()
})
