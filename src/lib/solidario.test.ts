import { describe, expect, it } from "vitest";
import { deliveryGroups, deliveryMatches, eventMethods, formatTickets, boxClash, boxLabel, boxOf, deliveryRows, freeBoxStart, lookupNumbers, lookupPerson, nextUnit, numberInOrder, parseAmount, paymentMethod, PAYMENT_METHODS, pickIndex, sortAZ, ticketsFor, totalUnits } from "./solidario";

const base = { euros_per_ticket: 3, bonus_enabled: false, bonus_every: 10, bonus_tickets: 1 };

describe("ticketsFor", () => {
  it("da un número por cada X euros y el resto no cuenta", () => {
    expect(ticketsFor(3, base)).toBe(1);
    expect(ticketsFor(7, base)).toBe(2);
    expect(ticketsFor(2.99, base)).toBe(0);
  });
  it("suma los extras por tramo solo si están habilitados", () => {
    expect(ticketsFor(10, base)).toBe(3);
    expect(ticketsFor(10, { ...base, bonus_enabled: true })).toBe(4);
    expect(ticketsFor(20, { ...base, bonus_enabled: true, bonus_tickets: 2 })).toBe(6 + 4);
  });
  it("calcula sobre el total acumulado de la persona", () => {
    const r = { ...base, bonus_enabled: true };
    expect(ticketsFor(15, r) * 2).toBe(12);
    expect(ticketsFor(30, r)).toBe(13);
  });
  it("no pierde números por decimales", () => {
    expect(ticketsFor(0.3, { ...base, euros_per_ticket: 0.1 })).toBe(3);
  });
});

describe("pickIndex", () => {
  it("un premio por número: cada número tiene el mismo peso", () => {
    const seq = [0xffffffff, 5];
    expect(pickIndex(3, () => seq.shift()!)).toBe(2);
    expect(pickIndex(0)).toBe(-1);
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i++) counts[pickIndex(4)]!++;
    for (const c of counts) expect(c).toBeGreaterThan(800);
  });
});

describe("formato", () => {
  it("agrupa números consecutivos", () => {
    expect(formatTickets([12, 13, 14, 45, 47, 48])).toBe("#012–#014, #045, #047, #048");
  });
  it("lee importes con coma y rechaza los no válidos", () => {
    expect(parseAmount("12,5 €")).toBe(12.5);
    expect(parseAmount("0")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
  });
});

import { cleanTranslations, localize, solCopy, solPath } from "./solidario-i18n";

describe("Solidario en tres idiomas", () => {
  const row = { title: "Noche solidaria", description: "Texto en castellano", payment_info: "Bizum" };
  const i18n = { ca: { title: "Nit solidària", description: "  " }, en: { title: "Charity night", description: "English text" } };
  const fields = ["title", "description", "payment_info"];

  it("muestra la traducción cuando existe", () => {
    expect(localize(row, i18n, "en", fields)).toEqual({ title: "Charity night", description: "English text", payment_info: "Bizum" });
  });
  it("lo que falta o está en blanco cae al castellano", () => {
    expect(localize(row, i18n, "ca", fields)).toEqual({ title: "Nit solidària", description: "Texto en castellano", payment_info: "Bizum" });
    expect(localize(row, null, "ca", fields)).toEqual(row);
  });
  it("el castellano nunca se sustituye", () => {
    expect(localize(row, i18n, "es", fields)).toEqual(row);
  });
  it("al guardar solo quedan idiomas y campos conocidos, sin vacíos", () => {
    expect(cleanTranslations({ ca: { title: " Nit ", otro: "x", description: "" }, fr: { title: "Nuit" }, en: {} }, fields)).toEqual({ ca: { title: "Nit" } });
  });
  it("una sola edición: el enlace solo cambia de prefijo", () => {
    expect(solPath("es", "x-mas")).toBe("/solidario/x-mas");
    expect(solPath("ca", "x-mas", true)).toBe("/ca/solidario/x-mas/premios");
  });
});

describe("forma de abono", () => {
  it("las formas de abono son transferencia, Bizum, efectivo, PayPal y otros", () => {
    expect([...PAYMENT_METHODS]).toEqual(["transfer", "bizum", "cash", "paypal", "other"]);
    expect(PAYMENT_METHODS.map((m) => solCopy.es.methods[m])).toEqual(["Transferencia", "Bizum", "Efectivo", "PayPal", "Otros"]);
  });
  it("cada edición ofrece solo las formas de abono que marca el administrador", () => {
    expect(eventMethods(["paypal", "bizum"])).toEqual(["bizum", "paypal"]);
    expect(eventMethods(["cash", "tarjeta"])).toEqual(["cash"]);
  });
  it("una edición nunca se queda sin formas de abono", () => {
    expect(eventMethods([])).toEqual(["transfer", "bizum", "cash", "paypal", "other"]);
    expect(eventMethods(null)).toEqual(["transfer", "bizum", "cash", "paypal", "other"]);
  });
  it("no acepta otra forma de abono", () => {
    expect(paymentMethod("cash")).toBe("cash");
    expect(paymentMethod("tarjeta")).toBeNull();
    expect(paymentMethod(null)).toBeNull();
  });

  it("ordena los premios de la A a la Z sin distinguir mayúsculas ni acentos", () => {
    const t = (x: string) => ({ title: x });
    expect(sortAZ([t("Virus!"), t("ágora"), t("Catan"), t("azul"), t("10 Minutos"), t("7 Wonders")]).map((p) => p.title))
      .toEqual(["7 Wonders", "10 Minutos", "ágora", "azul", "Catan", "Virus!"]);
  });

  it("un juego con 3 unidades se sortea 3 veces, unidad a unidad", () => {
    expect(nextUnit(3, [])).toBe(1);
    expect(nextUnit(3, [1])).toBe(2);
    expect(nextUnit(3, [1, 3])).toBe(2); // al anular la unidad 2, vuelve a sortearse esa
    expect(nextUnit(3, [1, 2, 3])).toBeNull();
    expect(nextUnit(1, [1])).toBeNull();
  });

  it("cada unidad cuenta como un premio", () => {
    expect(totalUnits([{ units: 3 }, { units: 1 }, { units: 2 }])).toBe(6);
  });
});

describe("cajas de premios", () => {
  const prizes = [{ id: "a", units: 1, box_start: null }, { id: "b", units: 2, box_start: null }, { id: "c", units: 1, box_start: null }];
  it("numera de corrido y las unidades de un mismo juego quedan consecutivas", () => {
    const n = numberInOrder(prizes);
    expect([n.get("a"), n.get("b"), n.get("c")]).toEqual([1, 2, 4]);
    expect(boxLabel(2, 2)).toBe("Cajas 2–3");
    expect(boxLabel(4)).toBe("Caja 4");
    expect(boxOf(2, 2)).toBe(3);
    expect(boxOf(null, 1)).toBeNull();
  });
  it("dos premios nunca comparten un número de caja", () => {
    const set = [{ id: "a", units: 1, box_start: 1 }, { id: "b", units: 2, box_start: 4 }];
    expect(boxClash(set, "x", 5, 1)?.id).toBe("b");
    expect(boxClash(set, "x", 3, 2)?.id).toBe("b");
    expect(boxClash(set, "x", 2, 2)).toBeNull();
    expect(boxClash(set, "b", 4, 3)).toBeNull();
  });
  it("al numerar tocando se usa el primer hueco donde caben todas las unidades", () => {
    const set = [{ id: "a", units: 1, box_start: 1 }, { id: "b", units: 2, box_start: 4 }];
    expect(freeBoxStart(set, 1)).toBe(2);
    expect(freeBoxStart(set, 2)).toBe(2);
    expect(freeBoxStart(set, 3)).toBe(6);
    expect(freeBoxStart([], 3)).toBe(1);
  });
  it("la lista de entrega va por número de caja, una fila por unidad y las sin número al final", () => {
    const rows = deliveryRows([
      { id: "z", title: "Sin número", units: 1, box_start: null, wins: [] },
      { id: "b", title: "Dixit", units: 2, box_start: 4, wins: [{ unit: 2 }] },
      { id: "a", title: "Catan", units: 1, box_start: 1, wins: [] },
    ]);
    expect(rows.map((r) => r.box)).toEqual([1, 4, 5, null]);
    expect(rows[2]?.win).toEqual({ unit: 2 });
    expect(rows[1]?.win).toBeNull();
  });
});

describe("entrega por persona", () => {
  const rows = deliveryRows([
    { id: "a", title: "Catan", units: 2, box_start: 1, wins: [{ unit: 1, ticket_id: "t1", delivered_at: "2026-12-20" }, { unit: 2, ticket_id: "t2", delivered_at: null }] },
    { id: "b", title: "Dixit", units: 1, box_start: 8, wins: [{ unit: 1, ticket_id: "t3", delivered_at: null }] },
    { id: "c", title: "Azul", units: 1, box_start: null, wins: [] },
  ]);
  const tickets = [{ id: "t1", email_key: " Ana@example.com " }, { id: "t2", email_key: "ana@example.com" }, { id: "t3", email_key: "otra@example.com" }];
  it("une varios números del mismo correo y mantiene distintas a personas con el mismo nombre", () => {
    const groups = deliveryGroups(rows, tickets);
    expect(groups.map((g) => [g.key, g.rows.map((r) => r.box), g.delivered])).toEqual([
      ["ana@example.com", [1, 2], 1], ["otra@example.com", [8], 0],
    ]);
  });
  it("una entrega parcial deja pendientes solo los premios no entregados y excluye los no sorteados", () => {
    expect(rows.filter((r) => deliveryMatches(r, "Ana", "ana@example.com", "", true)).map((r) => r.box)).toEqual([2, 8]);
  });
  it("encuentra por pseudónimo, correo y caja, sin distinguir acentos ni mayúsculas", () => {
    const row = rows[0]!;
    expect(deliveryMatches(row, "Ána", "ana@example.com", "ANA", false)).toBe(true);
    expect(deliveryMatches(row, "Ána", "ana@example.com", "EXAMPLE.COM", false)).toBe(true);
    expect(deliveryMatches(row, "Ána", "ana@example.com", "Caja 1", false)).toBe(true);
    expect(deliveryMatches(row, "Ána", "ana@example.com", "Caja 8", false)).toBe(false);
  });
});

describe("consulta privada de números", () => {
  const dons = [
    { email_key: "ana@x.es", nickname: "Ánima" },
    { email_key: "ana@x.es", nickname: "Meeple Rojo" },
    { email_key: "luis@x.es", nickname: "Dado" },
    { email_key: "eva@x.es", nickname: "dado" },
  ];
  it("encuentra por correo sin distinguir mayúsculas ni espacios", () => {
    expect(lookupPerson("  ANA@x.es ", dons)).toEqual({ kind: "found", key: "ana@x.es" });
    expect(lookupPerson("nadie@x.es", dons)).toEqual({ kind: "none" });
  });
  it("encuentra por cualquiera de sus pseudónimos, sin acentos ni mayúsculas", () => {
    expect(lookupPerson("anima", dons)).toEqual({ kind: "found", key: "ana@x.es" });
    expect(lookupPerson("meeple  rojo", dons)).toEqual({ kind: "found", key: "ana@x.es" });
    expect(lookupPerson("anim", dons)).toEqual({ kind: "none" });
  });
  it("un pseudónimo compartido por dos correos no enseña los números de nadie", () => {
    expect(lookupPerson("Dado", dons)).toEqual({ kind: "ambiguous" });
  });
  it("une cada número con su premio y su número de premio", () => {
    expect(lookupNumbers([7, 3, 5], [{ number: 5, title: "Catan", box: 12 }, { number: 3, title: "Azul", box: null }])).toEqual([
      { number: 3, prize: { title: "Azul", box: null } },
      { number: 5, prize: { title: "Catan", box: 12 } },
      { number: 7, prize: null },
    ]);
  });
});
