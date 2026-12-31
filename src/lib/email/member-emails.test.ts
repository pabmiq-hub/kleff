import { describe, expect, it } from "vitest";
import {
  memberInvitationEmail,
  memberWelcomeEmail,
  membershipApplicationAlertEmail,
  rentalRequestAlertEmail,
} from "./member-emails.server";

const invite = { inviteUrl: "https://kleff.es/invite/abc?lang=ca", expiresAt: "2027-01-06T10:00:00Z" };

describe("correos del alta de socios", () => {
  it("la invitación sale en el idioma elegido", () => {
    expect(memberInvitationEmail({ ...invite, locale: "es" }).subject).toBe("Tu invitación a KLEFF");
    const ca = memberInvitationEmail({ ...invite, locale: "ca" });
    expect(ca.subject).toBe("La teva invitació a KLEFF");
    expect(ca.html).toContain('<html lang="ca">');
    expect(ca.html).toContain("6 de gener");
    expect(memberInvitationEmail({ ...invite, locale: "en" }).subject).toBe("Your invitation to KLEFF");
  });

  it("al aprobar una solicitud avisa de que ha sido aceptada", () => {
    const mail = memberInvitationEmail({ ...invite, locale: "es", approved: true });
    expect(mail.subject).toContain("Tu solicitud ha sido aceptada");
    expect(mail.html).toContain(invite.inviteUrl.replace("&", "&amp;"));
  });

  it("la bienvenida lleva el número de socio y el grupo de WhatsApp en su idioma", () => {
    const mail = memberWelcomeEmail({
      payment: { iban: "ES00 TEST", holder: "KLEFF", bank: "Banco", amount: 25, concept: "KLEFF prueba" },
      fullName: "Marta <b>Soler</b>",
      memberNumber: 12,
      locale: "en",
      appUrl: "https://kleff.es/app",
      whatsappUrl: "https://chat.whatsapp.com/x",
    });
    expect(mail.subject).toContain("K-0012");
    expect(mail.html).toContain("Hi Marta!");
    expect(mail.html).toContain("https://chat.whatsapp.com/x");
    expect(mail.html).not.toContain("<b>Soler</b>");
  });
});

describe("avisos al administrador", () => {
  it("la solicitud de socio indica correo e idioma", () => {
    const mail = membershipApplicationAlertEmail({
      email: "nuevo@example.com",
      locale: "ca",
      adminUrl: "https://kleff.es/admin/invitations",
    });
    expect(mail.subject).toContain("nuevo@example.com");
    expect(mail.html).toContain("Catalán");
    expect(mail.html).toContain("https://kleff.es/admin/invitations");
  });

  it("la solicitud de alquiler indica juego, socio y fechas, sin inyectar el mensaje", () => {
    const mail = rentalRequestAlertEmail({
      memberName: "Marta Soler",
      memberNumber: 7,
      memberEmail: "marta@example.com",
      gameTitle: "Catan",
      pickupDate: "2027-01-06",
      returnDate: "2027-01-13",
      waitlistPosition: null,
      message: "<script>x</script>",
      adminUrl: "https://kleff.es/admin/rentals",
    });
    expect(mail.subject).toBe("Nueva solicitud de alquiler · Catan · Marta Soler");
    expect(mail.html).toContain("K-0007");
    expect(mail.html).toContain("6 de enero de 2027");
    expect(mail.html).toContain("13 de enero de 2027");
    expect(mail.html).not.toContain("<script>");
  });

  it("avisa cuando entra en lista de espera", () => {
    const mail = rentalRequestAlertEmail({
      memberName: "Marta",
      memberNumber: null,
      memberEmail: null,
      gameTitle: "Catan",
      pickupDate: "2027-01-06",
      returnDate: "2027-01-13",
      waitlistPosition: 2,
      message: null,
      adminUrl: "https://kleff.es/admin/rentals",
    });
    expect(mail.subject).toContain("Lista de espera");
    expect(mail.html).toContain("posición 2");
  });
});
