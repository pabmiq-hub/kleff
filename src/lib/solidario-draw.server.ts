import { pickIndex } from "./solidario";

type Prize = { id: string; units: number };
type Win = { prize_id: string; ticket_id: string; unit: number };
type Ticket = { id: string };

/** Read every page, including when the service caps responses below our page size. */
async function all<T>(query: () => any): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const r = await query().range(rows.length, rows.length + 499);
    if (r.error) throw new Error(r.error.message);
    const page = (r.data ?? []) as T[];
    if (!page.length) return rows;
    rows.push(...page);
    if (rows.length > 20000) throw new Error("Esta edición es demasiado grande para un sorteo completo. Usa el sorteo individual.");
  }
}

/** One atomic insert: a conflicting concurrent draw aborts the whole batch, then we reread. */
export async function drawAll(db: any, eventId: string, choose = pickIndex) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const [prizes, tickets, wins] = await Promise.all([
      all<Prize>(() => db.from("solidario_prizes").select("id,units").eq("event_id", eventId).order("sort_order").order("id")),
      all<Ticket>(() => db.from("solidario_tickets").select("id").eq("event_id", eventId).order("id")),
      all<Win>(() => db.from("solidario_prize_wins").select("prize_id,ticket_id,unit,solidario_prizes!inner(event_id)").eq("solidario_prizes.event_id", eventId).order("id")),
    ]);
    const taken = new Set(wins.map((w) => w.ticket_id));
    const filled = new Set(wins.map((w) => `${w.prize_id}:${w.unit}`));
    const pool = tickets.filter((t) => !taken.has(t.id));
    const pending: Array<{ prize_id: string; unit: number }> = [];
    for (const p of prizes) for (let unit = 1; unit <= p.units; unit++) {
      if (!filled.has(`${p.id}:${unit}`)) pending.push({ prize_id: p.id, unit });
    }
    if (!pending.length) return { drawn: 0 };
    if (pool.length < pending.length) throw new Error(`Faltan números en el bombo: hay ${pool.length} para ${pending.length} premios pendientes. No se ha sorteado ninguno.`);
    const rows = pending.map((p) => {
      const index = choose(pool.length);
      const ticket = pool[index];
      if (!ticket) throw new Error("No se ha podido seleccionar un número.");
      pool.splice(index, 1);
      return { ...p, ticket_id: ticket.id };
    });
    const result = await db.from("solidario_prize_wins").insert(rows);
    if (result.error?.code === "23505") continue;
    if (result.error) throw new Error(result.error.message);
    return { drawn: rows.length };
  }
  throw new Error("Otro sorteo está modificando los resultados. Actualiza el panel e inténtalo de nuevo.");
}