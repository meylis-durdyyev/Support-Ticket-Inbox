import { createRoot } from "react-dom/client"
import { createHttpTicketApi } from "./tickets"
import { App } from "./App"
import "../shared/style.css"

createRoot(document.getElementById("root")!).render(<App api={import.meta.env.VITE_TICKET_API === "http" ? createHttpTicketApi() : undefined} />)
