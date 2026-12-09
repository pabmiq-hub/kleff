import { describe, expect, it } from "vitest";
import { applyRichFormat, normalizeRich, richBlocks, richHtml, richInline } from "./solidario-rich";

describe("formato de los textos de Solidario", () => {
  it("reconoce negrita, cursiva y enlaces sin comerse la puntuación", () => {
    expect(richInline("Paga **antes del viernes** en *efectivo* o en https://kleff.es/x.")).toEqual([
      { kind: "text", value: "Paga " }, { kind: "bold", value: "antes del viernes" }, { kind: "text", value: " en " },
      { kind: "italic", value: "efectivo" }, { kind: "text", value: " o en " }, { kind: "link", value: "https://kleff.es/x" }, { kind: "text", value: "." },
    ]);
  });

  it("separa párrafos, viñetas y listas numeradas", () => {
    const b = richBlocks("Hola\nmundo\n\n- uno\n• dos\n* tres\n1. primero\n2) segundo");
    expect(b.map((x) => x.kind)).toEqual(["p", "ul", "ol"]);
    expect(b[0]).toMatchObject({ lines: [[{ value: "Hola" }], [{ value: "mundo" }]] });
    expect(b[1]?.kind === "ul" && b[1].items.length).toBe(3);
    expect(b[2]?.kind === "ol" && b[2].items.length).toBe(2);
  });

  it("no trata un asterisco suelto ni un importe como formato", () => {
    expect(richInline("5 * 3 = 15 y 2*3")).toEqual([{ kind: "text", value: "5 * 3 = 15 y 2*3" }]);
  });

  it("escapa el HTML del organizador en los correos", () => {
    const html = richHtml("**<script>**\n- a & b");
    expect(html).toContain("<strong>&lt;script&gt;</strong>");
    expect(html).toContain("<li>a &amp; b</li>");
    expect(html).not.toContain("<script>");
  });

  it("los botones envuelven la selección y ponen o quitan viñetas", () => {
    expect(applyRichFormat("hola mundo", 5, 10, "bold")).toEqual({ text: "hola **mundo**", start: 5, end: 14 });
    const on = applyRichFormat("uno\ndos", 0, 7, "list");
    expect(on.text).toBe("- uno\n- dos");
    expect(applyRichFormat(on.text, 0, on.text.length, "list").text).toBe("uno\ndos");
  });

  it("la negrita nunca deja el cierre en la línea siguiente", () => {
    expect(applyRichFormat("Título\nTexto", 0, 7, "bold").text).toBe("**Título**\nTexto");
    expect(applyRichFormat("uno\n\ndos ", 0, 9, "bold").text).toBe("**uno**\n\n**dos** ");
    expect(applyRichFormat("hola", 2, 2, "bold").text).toBe("ho**negrita**la");
  });

  it("repara los cierres que ya se guardaron en la línea siguiente", () => {
    expect(normalizeRich("**🎁 ¿Qué tendremos?\n**\n**🎟️ SORTEO\n**\nTexto")).toBe("**🎁 ¿Qué tendremos?**\n\n**🎟️ SORTEO**\n\nTexto");
    expect(richBlocks("**Título\n**\nTexto")[0]).toEqual({ kind: "p", lines: [[{ kind: "bold", value: "Título" }]] });
    expect(normalizeRich("**a**\n**b**\n- uno\n- dos")).toBe("**a**\n**b**\n- uno\n- dos");
  });
});
