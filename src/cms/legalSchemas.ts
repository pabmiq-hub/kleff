import type { PageSchema } from "./schemas";
import { LEGAL_COMPANY, legalSections, type LegalKind } from "./legalCopy";

const d = (kind: LegalKind, key: string) => legalSections(kind, "es")[key] ?? {};

// Shared schema for legal pages. Each page has a hero section and a body
// section with rich text (markdown-lite: ## heading, blank-line paragraphs,
// "- " bullets). Spanish defaults adapted to LSSI-CE, GDPR/LOPDGDD and
// RGPD cookie guidelines (AEPD). Company-specific fields are placeholders
// the admin should fill in via the CMS.

const COMPANY_FIELDS = {
  companyName: { kind: "text", label: "Razón social", placeholder: LEGAL_COMPANY.companyName },
  companyId: { kind: "text", label: "NIF / CIF", placeholder: LEGAL_COMPANY.companyId },
  companyAddress: { kind: "text", label: "Domicilio social", placeholder: LEGAL_COMPANY.companyAddress },
  companyEmail: { kind: "text", label: "Email de contacto", placeholder: "hola@kleff.es" },
  companyRegistry: { kind: "text", label: "Datos registrales (opcional)", placeholder: "Inscrita en el Registro de Asociaciones de la Generalitat de Catalunya, nº ..." },
} as const;


export const legalNoticeSchema: PageSchema = {
  key: "legal-notice",
  label: "Aviso Legal",
  path: "/aviso-legal",
  description: "Aviso legal conforme a la Ley 34/2002 (LSSI-CE). Edita los datos identificativos del titular y el cuerpo del texto.",
  sections: [
    {
      key: "legal-notice.hero",
      label: "Cabecera",
      fields: {
        eyebrow: { kind: "text", label: "Etiqueta superior" },
        title: { kind: "text", label: "Título" },
        lastUpdated: { kind: "text", label: "Última actualización", placeholder: "19 de mayo de 2026" },
        ...COMPANY_FIELDS,
      },
      defaults: d("legal-notice", "legal-notice.hero"),
    },
    {
      key: "legal-notice.content",
      label: "Cuerpo del aviso legal",
      description:
        "Texto principal. Usa `## Título` para encabezados, líneas en blanco para separar párrafos y `- ` para listas.",
      fields: {
        body: { kind: "textarea", label: "Contenido", rows: 24 },
      },
      defaults: d("legal-notice", "legal-notice.content"),
    },
  ],
};

export const privacySchema: PageSchema = {
  key: "privacy",
  label: "Política de Privacidad",
  path: "/privacidad",
  description: "Política de privacidad conforme al RGPD (UE) 2016/679 y la LOPDGDD.",
  sections: [
    {
      key: "privacy.hero",
      label: "Cabecera",
      fields: {
        eyebrow: { kind: "text", label: "Etiqueta superior" },
        title: { kind: "text", label: "Título" },
        lastUpdated: { kind: "text", label: "Última actualización" },
        ...COMPANY_FIELDS,
      },
      defaults: d("privacy", "privacy.hero"),
    },
    {
      key: "privacy.content",
      label: "Cuerpo de la política de privacidad",
      fields: {
        body: { kind: "textarea", label: "Contenido", rows: 30 },
      },
      defaults: d("privacy", "privacy.content"),
    },
  ],
};

export const cookiesSchema: PageSchema = {
  key: "cookies",
  label: "Política de Cookies",
  path: "/cookies",
  description: "Política de cookies según la Guía de la AEPD. Edita la lista de cookies utilizadas y el texto explicativo.",
  sections: [
    {
      key: "cookies.hero",
      label: "Cabecera",
      fields: {
        eyebrow: { kind: "text", label: "Etiqueta superior" },
        title: { kind: "text", label: "Título" },
        lastUpdated: { kind: "text", label: "Última actualización" },
      },
      defaults: d("cookies", "cookies.hero"),
    },
    {
      key: "cookies.content",
      label: "Texto explicativo",
      fields: {
        body: { kind: "textarea", label: "Contenido", rows: 24 },
      },
      defaults: d("cookies", "cookies.content"),
    },
    {
      key: "cookies.inventory",
      label: "Listado de cookies",
      description: "Inventario que se muestra debajo del texto. Añade o quita cookies según uses.",
      fields: {
        title: { kind: "text", label: "Título de la tabla" },
        items: {
          kind: "list",
          label: "Cookies",
          itemLabel: "Cookie",
          fields: {
            name: { kind: "text", label: "Nombre" },
            provider: { kind: "text", label: "Proveedor / dominio" },
            category: { kind: "text", label: "Categoría (necesaria / analítica / marketing)" },
            purpose: { kind: "textarea", label: "Finalidad", rows: 2 },
            duration: { kind: "text", label: "Duración" },
          },
        },
      },
      defaults: d("cookies", "cookies.inventory"),
    },
  ],
};

export const termsSchema: PageSchema = {
  key: "terms",
  label: "Términos y Condiciones",
  path: "/terminos",
  description: "Términos y condiciones de uso del sitio web y de los servicios de KLEFF.",
  sections: [
    {
      key: "terms.hero",
      label: "Cabecera",
      fields: {
        eyebrow: { kind: "text", label: "Etiqueta superior" },
        title: { kind: "text", label: "Título" },
        lastUpdated: { kind: "text", label: "Última actualización" },
        ...COMPANY_FIELDS,
      },
      defaults: d("terms", "terms.hero"),
    },
    {
      key: "terms.content",
      label: "Cuerpo de los términos",
      fields: {
        body: { kind: "textarea", label: "Contenido", rows: 30 },
      },
      defaults: d("terms", "terms.content"),
    },
  ],
};

export const LEGAL_SCHEMAS: PageSchema[] = [
  legalNoticeSchema,
  privacySchema,
  cookiesSchema,
  termsSchema,
];
