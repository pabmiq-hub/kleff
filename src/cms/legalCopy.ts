// Single source for the four legal pages in ES / CA / EN.
// Schema defaults (legalSchemas.ts), the page fallbacks (LegalPage.tsx) and the
// stored rows (scripts/seed-legal.ts) are all built from here.
// Body format: `## ` h2, `### ` h3, `- ` bullets, blank line = paragraph,
// `**bold**` and `[text](https://…)` inline.

export type LegalLocale = "es" | "ca" | "en";
export type LegalKind = "legal-notice" | "privacy" | "cookies" | "terms";

export const LEGAL_COMPANY = {
  companyName: "Associació Lúdica KLEFF",
  companyId: "G93852655",
  companyAddress: "Carrer de Santa Madrona 23, 2-2, 08001 Barcelona",
  companyEmail: "hola@kleff.es",
  companyRegistry: "",
} as const;

const C = LEGAL_COMPANY;

export type LegalInventoryItem = {
  name: string;
  provider: string;
  category: string;
  purpose: string;
  duration: string;
};

export type LegalLocaleCopy = {
  lastUpdated: string;
  ui: {
    lastUpdatedLabel: string;
    owner: string;
    taxId: string;
    address: string;
    email: string;
    cookieButton: string;
    thName: string;
    thProvider: string;
    thCategory: string;
    thPurpose: string;
    thDuration: string;
  };
  pages: Record<LegalKind, { eyebrow: string; title: string; body: string }>;
  inventoryTitle: string;
  inventory: LegalInventoryItem[];
};

const es: LegalLocaleCopy = {
  lastUpdated: "17 de diciembre de 2026",
  ui: {
    lastUpdatedLabel: "Última actualización",
    owner: "Titular",
    taxId: "NIF",
    address: "Domicilio",
    email: "Email",
    cookieButton: "Configurar mis cookies",
    thName: "Nombre",
    thProvider: "Proveedor",
    thCategory: "Categoría",
    thPurpose: "Finalidad",
    thDuration: "Duración",
  },
  pages: {
    "legal-notice": {
      eyebrow: "Información legal",
      title: "Aviso Legal",
      body: `## 1. Datos identificativos del titular

En cumplimiento del artículo 10 de la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), se informa de que el sitio web https://kleff.es es titularidad de:

- **Denominación social:** ${C.companyName} (en adelante, «KLEFF»).
- **NIF:** ${C.companyId}.
- **Domicilio:** ${C.companyAddress}.
- **Correo electrónico de contacto:** ${C.companyEmail}.
- **Sitio web:** https://kleff.es

KLEFF es una asociación sin ánimo de lucro dedicada a los juegos de mesa.

## 2. Objeto del sitio web

A través de https://kleff.es (en adelante, «el Sitio Web») KLEFF da a conocer su actividad y ofrece, entre otros, los siguientes servicios:

- Información sobre el club, su agenda de actividades, la ludoteca y el blog.
- Formularios de inscripción a eventos y actividades, y formulario de contacto.
- Solicitud de alta como socio o socia y área privada de socios (carnet digital, alquiler de juegos y ventajas).
- Eventos de Slow Friending: inscripción, panel del evento y cuenta personal en «Mi cuenta».
- Herramientas para actividades presenciales: partidas de misterio («Juegos»), misiones y retos, bingo musical (Hitster) y concursos con votación.
- Iniciativas solidarias con aportaciones y sorteos benéficos.

El acceso al Sitio Web atribuye la condición de usuario e implica la aceptación de este Aviso Legal. El uso de determinados servicios se rige además por los [Términos y Condiciones](/terminos), la [Política de Privacidad](/privacidad) y la [Política de Cookies](/cookies).

## 3. Condiciones de uso

El usuario se compromete a hacer un uso adecuado del Sitio Web y, en particular, a no:

- Utilizarlo para actividades ilícitas, contrarias a la buena fe o lesivas para los derechos de terceros.
- Facilitar datos falsos o suplantar la identidad de otra persona en formularios, inscripciones o votaciones.
- Introducir programas maliciosos, intentar acceder a áreas restringidas o a datos de otras personas, o sobrecargar o dañar el Sitio Web.
- Extraer de forma masiva o automatizada los contenidos del Sitio Web sin autorización.

KLEFF puede retirar el acceso a quien incumpla estas condiciones.

## 4. Propiedad intelectual e industrial

Los textos, fotografías, ilustraciones, diseño gráfico, código fuente, logotipos y la marca KLEFF son titularidad de KLEFF o de terceros que han autorizado su uso. No se permite su reproducción, distribución, comunicación pública o transformación sin autorización expresa, salvo para uso personal y privado.

Los nombres, portadas e imágenes de juegos de mesa pertenecen a sus respectivas editoriales y autores, y se muestran con fines informativos a partir de catálogos como BoardGameGeek y Ludoya.

## 5. Responsabilidad

KLEFF trabaja para que la información del Sitio Web sea correcta y esté actualizada, pero no garantiza la ausencia de errores ni la disponibilidad ininterrumpida del servicio. En la medida permitida por la ley, KLEFF no responde de los daños derivados de interrupciones, fallos técnicos, uso indebido del Sitio Web o actuaciones de terceros.

## 6. Enlaces a sitios de terceros

El Sitio Web contiene enlaces a servicios ajenos (por ejemplo, WhatsApp, Instagram, Meetup, plataformas de venta de entradas, tiendas colaboradoras o Google Maps). KLEFF no controla esos sitios ni se hace responsable de sus contenidos ni de sus políticas de privacidad.

## 7. Protección de datos y cookies

El tratamiento de los datos personales se describe en la [Política de Privacidad](/privacidad), y el uso de cookies y almacenamiento en el navegador, en la [Política de Cookies](/cookies).

## 8. Modificaciones

KLEFF puede modificar el Sitio Web y este Aviso Legal para adaptarlos a cambios legales o de su actividad. La fecha de la última actualización figura en la cabecera.

## 9. Legislación aplicable y jurisdicción

Este Aviso Legal se rige por la legislación española. Para cualquier controversia, las partes se someten a los Juzgados y Tribunales de Barcelona, salvo que la normativa de consumidores y usuarios establezca otro fuero.`,
    },
    privacy: {
      eyebrow: "Tus datos",
      title: "Política de Privacidad",
      body: `## 1. Responsable del tratamiento

- **Responsable:** ${C.companyName} (en adelante, «KLEFF»).
- **NIF:** ${C.companyId}.
- **Domicilio:** ${C.companyAddress}.
- **Contacto para privacidad:** ${C.companyEmail}.

Esta política se aplica al sitio web https://kleff.es y a las actividades de KLEFF gestionadas a través de él, conforme al Reglamento (UE) 2016/679 (RGPD) y a la Ley Orgánica 3/2018 (LOPDGDD).

## 2. Qué datos tratamos y para qué

### Contacto

Si nos escribes por el formulario de contacto o por correo, tratamos tu nombre, tu correo y el contenido del mensaje para responderte.

### Inscripciones a eventos y actividades

En los formularios de inscripción tratamos los datos que pide cada formulario (habitualmente nombre, correo, teléfono y, cuando la actividad lo requiere, fecha de nacimiento, género u otras respuestas), así como el estado de pago, la asistencia y las bajas. Los usamos para gestionar tu plaza, las plazas por franja de edad o género cuando existen, enviarte la confirmación y los recordatorios, y organizar la actividad.

### Slow Friending

En los eventos de Slow Friending tratamos, además de los datos de inscripción, la mesa asignada en cada ronda y las selecciones que hagas en el panel del evento (amistad, citas, repetir, super like o flechazo).

- Tus datos de contacto **solo se comunican a otra persona participante cuando la selección es mutua**.
- Puedes pedirnos en cualquier momento que no se compartan tus datos aunque haya coincidencia.
- En las mesas y listados para otras personas participantes se muestra tu nombre con el apellido abreviado.
- Con tu correo mantenemos una ficha única de participante que reúne tu historial de eventos. Puedes consultarla en «Mi cuenta», a la que se accede con un código de un solo uso enviado a tu correo.

### Socios y socias

Para solicitar el alta solo pedimos tu correo. Si la solicitud se aprueba, al aceptar la invitación tratamos tu nombre, nombre de usuario, contraseña (guardada cifrada), DNI o documento equivalente, fecha de nacimiento y, de forma opcional, foto o avatar, género y usuario de Ludoya. También tratamos tu número de socio, el estado de la cuota, los alquileres de juegos y tu participación en las ventajas del club. Los usamos para gestionar tu condición de socio, emitir tu carnet digital y cumplir las obligaciones de la asociación.

### Juegos, misiones, Hitster y concursos

Estas herramientas están pensadas para participar sin dar datos personales: eliges un pseudónimo y, si quieres, un avatar o una imagen. Guardamos tus respuestas, puntuaciones, votos y números de sorteo para que la actividad funcione. En las partidas de misterio a las que se invita por correo tratamos ese correo para enviarte tu personaje. En los concursos, las fotografías de las personas participantes se muestran a quienes votan.

### Iniciativas solidarias

En los eventos benéficos tratamos tu pseudónimo, tu correo, el importe y la forma de aportación (transferencia, Bizum o efectivo), la validación del pago y los números de sorteo asignados. Si resultas premiado o premiada, te avisamos por correo. Los resultados solo se publican si la organización lo decide y, en ese caso, con tu pseudónimo y tu número.

### Comunicaciones por correo

Te enviamos correos necesarios para el servicio (confirmaciones, recordatorios, códigos de acceso, resultados y avisos de la actividad). También podemos enviarte invitaciones a próximas actividades de KLEFF similares a aquellas en las que has participado; cada invitación incluye un enlace para darte de baja y, si lo usas, no volveremos a invitarte.

### Navegación y estadísticas

Usamos la analítica de Lovable, que no utiliza cookies, no guarda nada en tu dispositivo, no conserva direcciones IP y no identifica a quien visita la web. Lovable recoge estos datos para nosotros. [La política de privacidad de Lovable](https://lovable.dev/privacy) explica cómo los trata.

Registra las páginas visitadas, de dónde llega la visita, el país, el navegador, el sistema operativo y el tipo de dispositivo, el tiempo de permanencia, la velocidad de carga, los errores y los clics en botones y enlaces. Los datos detallados se conservan 90 días y los resúmenes diarios, un año.

Donde preguntamos primero, solo registramos los clics después de que aceptes. En el resto de lugares, los registramos hasta que digas que no. Si tu navegador envía una señal de Control Global de Privacidad (GPC), nunca los registramos. Tu elección se guarda en tu navegador durante 6 meses si rechazas y 12 meses si aceptas. Contamos estadísticas básicas de visita para todas las personas, con independencia de lo que elijas en el aviso de cookies: páginas visitadas, tiempo en página, velocidad de carga y errores. Esto no usa cookies ni te identifica.

## 3. Base jurídica

- **Ejecución de la relación** que mantienes con KLEFF (inscripción, participación, condición de socio): gestión de plazas, cuotas, alquileres, envío de confirmaciones y recordatorios.
- **Consentimiento:** selecciones y coincidencias en Slow Friending, publicación de fotografías en concursos, foto de perfil y demás datos opcionales. Puedes retirarlo cuando quieras.
- **Interés legítimo:** responder consultas, invitarte a actividades similares, mantener la seguridad del Sitio Web, evitar inscripciones duplicadas y elaborar estadísticas agregadas.
- **Obligación legal:** libro de socios, contabilidad y obligaciones fiscales de la asociación.

## 4. Conservación

- Datos de socios: mientras dure la condición de socio y, después, durante los plazos legales aplicables a la asociación.
- Inscripciones e historial de participación: mientras mantengas tu ficha de participante o hasta que pidas su supresión.
- Datos de aportaciones, pagos y facturación: durante los plazos exigidos por la normativa contable y fiscal.
- Perfiles con pseudónimo de juegos, misiones y concursos: mientras la actividad esté disponible.
- Consultas de contacto: el tiempo necesario para atenderlas.
- Lista de bajas de comunicaciones: mientras sea necesaria para no volver a escribirte.

## 5. Destinatarios y proveedores

No vendemos tus datos ni los cedemos a terceros, salvo obligación legal y los casos descritos en esta política (coincidencia mutua en Slow Friending y publicación de resultados con pseudónimo). Trabajamos con proveedores que tratan datos por nuestra cuenta:

- **Lovable:** alojamiento del sitio web y estadísticas de visita sin cookies.
- **Supabase:** base de datos, cuentas de acceso y almacenamiento de archivos (fotos y avatares).
- **Resend:** envío de correos electrónicos desde ${C.companyEmail}.
- **Google:** tipografías de la web (Google Fonts) e inteligencia artificial (Gemini) para traducir contenidos y generar material de las actividades.
- **BoardGameGeek y Ludoya:** catálogo e imágenes de juegos.

Cuando un pago se realiza en una plataforma externa de venta de entradas, por transferencia o por Bizum, los datos de pago los trata esa entidad; KLEFF solo registra si el pago se ha realizado. Los vídeos incrustados (YouTube o Vimeo) y los enlaces a WhatsApp, Instagram o Meetup están sujetos a las políticas de esos servicios.

Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo. En ese caso, las transferencias se amparan en las garantías previstas en el RGPD, como las decisiones de adecuación o las cláusulas contractuales tipo.

## 6. Tus derechos

Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, así como retirar tu consentimiento, escribiendo a ${C.companyEmail} desde el correo con el que te registraste o indicando los datos necesarios para identificarte. Te responderemos en el plazo máximo de un mes.

Si consideras que no hemos atendido correctamente tu solicitud, puedes reclamar ante la Agencia Española de Protección de Datos ([www.aepd.es](https://www.aepd.es)) o ante la Autoritat Catalana de Protecció de Dades cuando corresponda.

## 7. Menores de edad

En las actividades de KLEFF pueden participar menores de edad acompañados de una persona adulta, salvo en las actividades que indiquen una edad mínima. Los datos de menores de 14 años solo se tratan con el consentimiento de sus padres, madres o tutores legales. No tomamos fotografías ni vídeos de menores salvo autorización expresa de sus tutores legales.

## 8. Seguridad

Aplicamos medidas técnicas y organizativas para proteger tus datos: acceso restringido a la administración, contraseñas cifradas, códigos de acceso de un solo uso y separación entre la información visible para las personas participantes y la reservada a la organización.

## 9. Cambios en esta política

Podemos actualizar esta política para reflejar cambios legales o nuevas funciones de la plataforma. La fecha de la última actualización figura en la cabecera.`,
    },
    cookies: {
      eyebrow: "Cookies",
      title: "Política de Cookies",
      body: `## 1. Qué son las cookies y tecnologías similares

Las cookies son pequeños archivos que un sitio web guarda en tu navegador. Existen tecnologías similares, como el almacenamiento local del navegador, que sirven para lo mismo: recordar información entre una página y otra o entre visitas. Esta política cubre ambas.

Responsable: ${C.companyName}, NIF ${C.companyId}, ${C.companyAddress}. Contacto: ${C.companyEmail}.

## 2. Qué utilizamos en kleff.es

En kleff.es solo utilizamos cookies y almacenamiento **estrictamente necesarios** para que la web y sus herramientas funcionen. Actualmente no instalamos cookies analíticas ni de marketing.

- **Alojamiento:** nuestro proveedor de alojamiento instala una cookie estrictamente necesaria. Garantiza que todas las páginas que cargas pertenecen a la misma versión del sitio. No contiene información sobre ti y caduca en un máximo de 7 días.
- **Sesión:** si eres socio o administras el club, el navegador guarda tu sesión para que no tengas que identificarte en cada página. Lo mismo ocurre con «Mi cuenta» de Slow Friending.
- **Participación en actividades:** en las partidas, misiones, Hitster, concursos y paneles de evento, el navegador guarda un identificador para reconocer tu perfil con pseudónimo en ese dispositivo y que puedas retomar la actividad.
- **Preferencias:** idioma elegido y tu respuesta al aviso de cookies.

## 3. Estadísticas de visita sin cookies

Medimos el uso de la web con la analítica de Lovable, que no utiliza cookies, no guarda nada en tu dispositivo, no conserva direcciones IP y no identifica a quien visita la web. Lovable recoge estos datos para nosotros. [La política de privacidad de Lovable](https://lovable.dev/privacy) explica cómo los trata.

Registra las páginas visitadas, de dónde llega la visita, el país, el navegador, el sistema operativo y el tipo de dispositivo, el tiempo de permanencia, la velocidad de carga, los errores y los clics en botones y enlaces. Los datos detallados se conservan 90 días y los resúmenes diarios, un año.

Donde preguntamos primero, solo registramos los clics después de que aceptes. En el resto de lugares, los registramos hasta que digas que no. Si tu navegador envía una señal de Control Global de Privacidad (GPC), nunca los registramos. Tu elección se guarda en tu navegador durante 6 meses si rechazas y 12 meses si aceptas. Contamos estadísticas básicas de visita para todas las personas, con independencia de lo que elijas en el aviso de cookies: páginas visitadas, tiempo en página, velocidad de carga y errores. Esto no usa cookies ni te identifica.

## 4. Contenidos de terceros

Algunas páginas pueden mostrar vídeos de YouTube o Vimeo, y la web carga tipografías de Google Fonts e imágenes de juegos desde BoardGameGeek. Al cargar esos contenidos, tu navegador se conecta con esos servicios, que pueden usar sus propias cookies conforme a sus políticas.

## 5. Cómo gestionar tu elección

Puedes abrir de nuevo el panel de preferencias con el botón de esta página o con el enlace «Preferencias de cookies» del pie. Si rechazas, dejamos de registrar tus clics. Tu elección se guarda en tu navegador durante 6 meses si rechazas y 12 meses si aceptas, o hasta que la cambies o borres los datos de navegación. Si en el futuro incorporamos cookies analíticas o de marketing, solo se activarán si las has aceptado.

También puedes borrar o bloquear las cookies y el almacenamiento local desde la configuración de tu navegador. Si lo haces, se cerrará tu sesión y la web dejará de reconocer tu perfil en las actividades en curso.

## 6. Actualizaciones

Actualizaremos esta política cuando cambien las cookies o herramientas que utilizamos. La fecha de la última actualización figura en la cabecera.`,
    },
    terms: {
      eyebrow: "Condiciones",
      title: "Términos y Condiciones",
      body: `## 1. Quiénes somos y aceptación

Estos Términos regulan el uso del sitio web https://kleff.es y la participación en las actividades de ${C.companyName} (en adelante, «KLEFF»), con NIF ${C.companyId} y domicilio en ${C.companyAddress}. Al inscribirte en una actividad, solicitar el alta como socio o usar las herramientas de la web aceptas estos Términos, el [Aviso Legal](/aviso-legal) y la [Política de Privacidad](/privacidad).

## 2. Actividades de KLEFF

KLEFF organiza noches de juegos, torneos, eventos de Slow Friending, partidas de misterio, misiones, bingo musical, concursos e iniciativas solidarias, en sus sedes habituales y en locales colaboradores. Las fechas, el lugar, el precio y las condiciones de cada actividad son los publicados en su página o formulario. KLEFF puede modificar o cancelar una actividad por causas organizativas o de fuerza mayor, avisando a las personas inscritas.

## 3. Inscripciones y plazas

- Los datos de la inscripción deben ser reales y propios. No se admite más de una inscripción por persona y actividad.
- Algunas actividades tienen plazas limitadas o repartidas por franja de edad o género. La plaza queda confirmada cuando se cumplen las condiciones indicadas en el formulario (por ejemplo, el pago).
- Si no puedes asistir, avísanos con la mayor antelación posible para liberar tu plaza.
- Los menores de edad pueden participar acompañados de una persona adulta, salvo en las actividades que indiquen una edad mínima.

## 4. Precios, pagos y devoluciones

Algunas actividades solo requieren hacer una consumición al inicio: se gestiona en el momento de acceder al espacio y no hay pago por adelantado.

Otras actividades requieren un abono previo, cuyo importe se indica antes de inscribirte y que se realiza por el medio señalado en cada actividad (plataforma de venta de entradas, transferencia, Bizum o efectivo). En estas actividades **no es posible obtener un reembolso**, salvo que KLEFF cancele la actividad por causas de fuerza mayor, como la indisponibilidad del espacio, un número insuficiente de participantes para el desarrollo adecuado de la actividad, causas meteorológicas u otras similares. En ese caso se devolverá el importe abonado.

## 5. Socios y socias

- El alta se solicita con el correo electrónico y requiere la aprobación de la administración del club. Una vez aprobada, recibirás una invitación para completar tus datos.
- La cuota es de **25 € al año**, de fecha a fecha y sin renovaciones automáticas.
- La condición de socio da acceso al carnet digital y a las ventajas vigentes en cada momento, publicadas en la página «Hazte socio» (por ejemplo, descuentos en tiendas colaboradoras, alquiler de juegos, sorteos y acceso prioritario a actividades). Las ventajas que dependen de terceros pueden cambiar.
- La cuenta es personal e intransferible. Debes custodiar tu contraseña y avisarnos si detectas un uso no autorizado.
- Puedes darte de baja en cualquier momento escribiendo a ${C.companyEmail}. La baja no da derecho a la devolución de la cuota del periodo en curso, salvo que la ley disponga otra cosa.

## 6. Ludoteca y alquiler de juegos

Los juegos de la ludoteca son para uso en las actividades del club. En el alquiler de juegos, la persona socia se compromete a devolver el juego completo, en buen estado y en el plazo acordado, y responde de las pérdidas o daños que no se deban al uso normal.

## 7. Slow Friending

- Las mesas de cada ronda las asigna la organización.
- Las selecciones (amistad, citas, repetir, super like y flechazo) son voluntarias. Los datos de contacto solo se comparten cuando la selección es mutua.
- Los datos de contacto recibidos deben usarse únicamente para el fin con el que se compartieron y con respeto. No está permitido usarlos con fines comerciales ni cederlos a terceros.

## 8. Juegos, misiones, Hitster y concursos

Estas actividades se juegan con pseudónimo. No se permiten pseudónimos, imágenes o mensajes ofensivos, ni manipular votos, respuestas o puntuaciones. La organización puede corregir resultados o retirar a quien haga trampas. Si subes una imagen, declaras que tienes derecho a usarla y autorizas que se muestre a las demás personas participantes durante la actividad.

## 9. Iniciativas solidarias y sorteos

- Las aportaciones a los eventos solidarios son voluntarias y se destinan al fin benéfico indicado en cada edición.
- Los números de sorteo se asignan cuando la organización valida el pago, según la equivalencia publicada en cada edición.
- El sorteo se realiza de forma aleatoria, premio a premio. Cada número puede obtener un único premio; una misma persona puede ganar más de un premio con números distintos.
- Las personas premiadas reciben un aviso por correo. Los resultados pueden publicarse con el pseudónimo y el número premiado.
- Los sorteos exclusivos para socios se rigen por las condiciones que se comuniquen en cada caso.

## 10. Normas de convivencia

KLEFF es una comunidad inclusiva, multilingüe y respetuosa. No se toleran conductas discriminatorias, de acoso, violentas o que incomoden a otras personas, ni en las actividades ni en los canales del club. La organización puede pedir a una persona que abandone la actividad, cancelar sus inscripciones o retirarle la condición de socio si incumple estas normas.

## 11. Imágenes de las actividades

En las actividades pueden tomarse fotografías o vídeos para difundir la actividad del club. Si no quieres aparecer, díselo a la organización en el evento o escríbenos a ${C.companyEmail}. No se toman fotografías ni vídeos de menores salvo autorización expresa de sus tutores legales.

## 12. Responsabilidad

Cada persona participa en las actividades bajo su propia responsabilidad y debe cuidar de sus pertenencias. KLEFF no responde de los servicios prestados por los locales y plataformas colaboradoras, ni de los daños causados por el incumplimiento de estos Términos por parte de otras personas, sin perjuicio de los derechos que la ley reconoce a consumidores y usuarios.

## 13. Modificaciones

KLEFF puede actualizar estos Términos para adaptarlos a cambios legales o de su actividad. La versión vigente es la publicada en esta página, con su fecha de actualización.

## 14. Legislación y jurisdicción

Estos Términos se rigen por la legislación española. Las partes se someten a los Juzgados y Tribunales de Barcelona, salvo que la normativa de consumidores y usuarios establezca otro fuero.`,
    },
  },
  inventoryTitle: "Cookies y almacenamiento que utilizamos",
  inventory: [
    { name: "Cookie técnica de alojamiento", provider: "Lovable (alojamiento)", category: "necesaria", purpose: "Garantiza que todas las páginas que cargas pertenecen a la misma versión del sitio. No contiene información sobre ti.", duration: "Hasta 7 días" },
    { name: "cookie_consent_analytics / cookie_consent_advertising", provider: "kleff.es (almacenamiento local)", category: "necesaria", purpose: "Guarda tu respuesta al aviso de cookies para no volver a preguntarte.", duration: "6 meses si rechazas, 12 meses si aceptas" },
    { name: "Sesión de socios y administración", provider: "kleff.es (almacenamiento local)", category: "necesaria", purpose: "Mantiene iniciada tu sesión en el área de socios o de administración.", duration: "Hasta que cierres sesión o caduque" },
    { name: "kon_account_session", provider: "kleff.es (almacenamiento local)", category: "necesaria", purpose: "Mantiene tu acceso a «Mi cuenta» tras introducir el código enviado a tu correo.", duration: "30 días" },
    { name: "Identificadores de participación", provider: "kleff.es (almacenamiento local)", category: "necesaria", purpose: "Reconocen tu perfil con pseudónimo en partidas, misiones, Hitster, concursos y paneles de evento para que puedas retomar la actividad en ese dispositivo.", duration: "Hasta que borres los datos del navegador" },
    { name: "Preferencias de idioma", provider: "kleff.es (almacenamiento local)", category: "necesaria", purpose: "Recuerdan el idioma que has elegido.", duration: "Hasta que borres los datos del navegador" },
    { name: "sidebar_state / sidebar:state", provider: "kleff.es (cookie)", category: "necesaria", purpose: "Recuerda si el menú lateral de los paneles internos está abierto o cerrado.", duration: "7 días" },
  ],
};

const ca: LegalLocaleCopy = {
  lastUpdated: "17 de desembre de 2026",
  ui: {
    lastUpdatedLabel: "Darrera actualització",
    owner: "Titular",
    taxId: "NIF",
    address: "Domicili",
    email: "Correu",
    cookieButton: "Configurar les meves galetes",
    thName: "Nom",
    thProvider: "Proveïdor",
    thCategory: "Categoria",
    thPurpose: "Finalitat",
    thDuration: "Durada",
  },
  pages: {
    "legal-notice": {
      eyebrow: "Informació legal",
      title: "Avís Legal",
      body: `## 1. Dades identificatives del titular

En compliment de l'article 10 de la Llei 34/2002, d'11 de juliol, de Serveis de la Societat de la Informació i de Comerç Electrònic (LSSI-CE), s'informa que el lloc web https://kleff.es és titularitat de:

- **Denominació social:** ${C.companyName} (d'ara endavant, «KLEFF»).
- **NIF:** ${C.companyId}.
- **Domicili:** ${C.companyAddress}.
- **Correu electrònic de contacte:** ${C.companyEmail}.
- **Lloc web:** https://kleff.es

KLEFF és una associació sense ànim de lucre dedicada als jocs de taula.

## 2. Objecte del lloc web

A través de https://kleff.es (d'ara endavant, «el Lloc Web») KLEFF dona a conèixer la seva activitat i ofereix, entre d'altres, els serveis següents:

- Informació sobre el club, l'agenda d'activitats, la ludoteca i el blog.
- Formularis d'inscripció a esdeveniments i activitats, i formulari de contacte.
- Sol·licitud d'alta com a soci o sòcia i àrea privada de socis (carnet digital, lloguer de jocs i avantatges).
- Esdeveniments de Slow Friending: inscripció, panell de l'esdeveniment i compte personal a «El meu compte».
- Eines per a activitats presencials: partides de misteri («Jocs»), missions i reptes, bingo musical (Hitster) i concursos amb votació.
- Iniciatives solidàries amb aportacions i sortejos benèfics.

L'accés al Lloc Web atribueix la condició d'usuari i implica l'acceptació d'aquest Avís Legal. L'ús de determinats serveis es regeix, a més, pels [Termes i Condicions](/ca/termes), la [Política de Privacitat](/ca/privacitat) i la [Política de Galetes](/ca/cookies).

## 3. Condicions d'ús

L'usuari es compromet a fer un ús adequat del Lloc Web i, en particular, a no:

- Utilitzar-lo per a activitats il·lícites, contràries a la bona fe o lesives per als drets de tercers.
- Facilitar dades falses o suplantar la identitat d'una altra persona en formularis, inscripcions o votacions.
- Introduir programes maliciosos, intentar accedir a àrees restringides o a dades d'altres persones, o sobrecarregar o malmetre el Lloc Web.
- Extreure de manera massiva o automatitzada els continguts del Lloc Web sense autorització.

KLEFF pot retirar l'accés a qui incompleixi aquestes condicions.

## 4. Propietat intel·lectual i industrial

Els textos, fotografies, il·lustracions, disseny gràfic, codi font, logotips i la marca KLEFF són titularitat de KLEFF o de tercers que n'han autoritzat l'ús. No se'n permet la reproducció, distribució, comunicació pública o transformació sense autorització expressa, llevat de l'ús personal i privat.

Els noms, portades i imatges de jocs de taula pertanyen a les seves editorials i autors, i es mostren amb finalitat informativa a partir de catàlegs com BoardGameGeek i Ludoya.

## 5. Responsabilitat

KLEFF treballa perquè la informació del Lloc Web sigui correcta i estigui actualitzada, però no garanteix l'absència d'errors ni la disponibilitat ininterrompuda del servei. En la mesura que la llei ho permeti, KLEFF no respon dels danys derivats d'interrupcions, errors tècnics, ús indegut del Lloc Web o actuacions de tercers.

## 6. Enllaços a llocs de tercers

El Lloc Web conté enllaços a serveis aliens (per exemple, WhatsApp, Instagram, Meetup, plataformes de venda d'entrades, botigues col·laboradores o Google Maps). KLEFF no controla aquests llocs ni es fa responsable dels seus continguts ni de les seves polítiques de privacitat.

## 7. Protecció de dades i galetes

El tractament de les dades personals es descriu a la [Política de Privacitat](/ca/privacitat), i l'ús de galetes i d'emmagatzematge al navegador, a la [Política de Galetes](/ca/cookies).

## 8. Modificacions

KLEFF pot modificar el Lloc Web i aquest Avís Legal per adaptar-los a canvis legals o de la seva activitat. La data de la darrera actualització figura a la capçalera.

## 9. Legislació aplicable i jurisdicció

Aquest Avís Legal es regeix per la legislació espanyola. Per a qualsevol controvèrsia, les parts se sotmeten als Jutjats i Tribunals de Barcelona, llevat que la normativa de consumidors i usuaris estableixi un altre fur.`,
    },
    privacy: {
      eyebrow: "Les teves dades",
      title: "Política de Privacitat",
      body: `## 1. Responsable del tractament

- **Responsable:** ${C.companyName} (d'ara endavant, «KLEFF»).
- **NIF:** ${C.companyId}.
- **Domicili:** ${C.companyAddress}.
- **Contacte per a privacitat:** ${C.companyEmail}.

Aquesta política s'aplica al lloc web https://kleff.es i a les activitats de KLEFF que s'hi gestionen, d'acord amb el Reglament (UE) 2016/679 (RGPD) i la Llei orgànica 3/2018 (LOPDGDD).

## 2. Quines dades tractem i per a què

### Contacte

Si ens escrius pel formulari de contacte o per correu, tractem el teu nom, el teu correu i el contingut del missatge per respondre't.

### Inscripcions a esdeveniments i activitats

Als formularis d'inscripció tractem les dades que demana cada formulari (habitualment nom, correu, telèfon i, quan l'activitat ho requereix, data de naixement, gènere o altres respostes), així com l'estat de pagament, l'assistència i les baixes. Les fem servir per gestionar la teva plaça, les places per franja d'edat o gènere quan n'hi ha, enviar-te la confirmació i els recordatoris, i organitzar l'activitat.

### Slow Friending

Als esdeveniments de Slow Friending tractem, a més de les dades d'inscripció, la taula assignada a cada ronda i les seleccions que facis al panell de l'esdeveniment (amistat, cites, repetir, super like o fletxada).

- Les teves dades de contacte **només es comuniquen a una altra persona participant quan la selecció és mútua**.
- Pots demanar-nos en qualsevol moment que no es comparteixin les teves dades encara que hi hagi coincidència.
- A les taules i llistats per a altres participants es mostra el teu nom amb el cognom abreujat.
- Amb el teu correu mantenim una fitxa única de participant que reuneix el teu historial d'esdeveniments. La pots consultar a «El meu compte», on s'accedeix amb un codi d'un sol ús enviat al teu correu.

### Socis i sòcies

Per sol·licitar l'alta només demanem el teu correu. Si la sol·licitud s'aprova, en acceptar la invitació tractem el teu nom, nom d'usuari, contrasenya (desada xifrada), DNI o document equivalent, data de naixement i, de manera opcional, foto o avatar, gènere i usuari de Ludoya. També tractem el teu número de soci, l'estat de la quota, els lloguers de jocs i la teva participació en els avantatges del club. Les fem servir per gestionar la teva condició de soci, emetre el teu carnet digital i complir les obligacions de l'associació.

### Jocs, missions, Hitster i concursos

Aquestes eines estan pensades per participar-hi sense donar dades personals: tries un pseudònim i, si vols, un avatar o una imatge. Desem les teves respostes, puntuacions, vots i números de sorteig perquè l'activitat funcioni. A les partides de misteri a les quals es convida per correu tractem aquest correu per enviar-te el teu personatge. Als concursos, les fotografies de les persones participants es mostren a qui vota.

### Iniciatives solidàries

Als esdeveniments benèfics tractem el teu pseudònim, el teu correu, l'import i la forma d'aportació (transferència, Bizum o efectiu), la validació del pagament i els números de sorteig assignats. Si et toca un premi, t'avisem per correu. Els resultats només es publiquen si l'organització ho decideix i, en aquest cas, amb el teu pseudònim i el teu número.

### Comunicacions per correu

T'enviem correus necessaris per al servei (confirmacions, recordatoris, codis d'accés, resultats i avisos de l'activitat). També et podem enviar invitacions a properes activitats de KLEFF semblants a aquelles en què has participat; cada invitació inclou un enllaç per donar-te de baixa i, si el fas servir, no et tornarem a convidar.

### Navegació i estadístiques

Fem servir l'analítica de Lovable, que no utilitza galetes, no desa res al teu dispositiu, no conserva adreces IP i no identifica qui visita la web. Lovable recull aquestes dades per a nosaltres. [La política de privacitat de Lovable](https://lovable.dev/privacy) explica com les tracta.

Registra les pàgines visitades, d'on arriba la visita, el país, el navegador, el sistema operatiu i el tipus de dispositiu, el temps de permanència, la velocitat de càrrega, els errors i els clics en botons i enllaços. Les dades detallades es conserven 90 dies i els resums diaris, un any.

On preguntem primer, només registrem els clics després que acceptis. A la resta de llocs, els registrem fins que diguis que no. Si el teu navegador envia un senyal de Control Global de Privacitat (GPC), no els registrem mai. La teva elecció es desa al teu navegador durant 6 mesos si rebutges i 12 mesos si acceptes. Comptem estadístiques bàsiques de visita per a tothom, independentment del que triïs a l'avís de galetes: pàgines visitades, temps a la pàgina, velocitat de càrrega i errors. Això no fa servir galetes ni t'identifica.

## 3. Base jurídica

- **Execució de la relació** que mantens amb KLEFF (inscripció, participació, condició de soci): gestió de places, quotes, lloguers, enviament de confirmacions i recordatoris.
- **Consentiment:** seleccions i coincidències a Slow Friending, publicació de fotografies en concursos, foto de perfil i altres dades opcionals. El pots retirar quan vulguis.
- **Interès legítim:** respondre consultes, convidar-te a activitats semblants, mantenir la seguretat del Lloc Web, evitar inscripcions duplicades i elaborar estadístiques agregades.
- **Obligació legal:** llibre de socis, comptabilitat i obligacions fiscals de l'associació.

## 4. Conservació

- Dades de socis: mentre duri la condició de soci i, després, durant els terminis legals aplicables a l'associació.
- Inscripcions i historial de participació: mentre mantinguis la teva fitxa de participant o fins que en demanis la supressió.
- Dades d'aportacions, pagaments i facturació: durant els terminis exigits per la normativa comptable i fiscal.
- Perfils amb pseudònim de jocs, missions i concursos: mentre l'activitat estigui disponible.
- Consultes de contacte: el temps necessari per atendre-les.
- Llista de baixes de comunicacions: mentre sigui necessària per no tornar-te a escriure.

## 5. Destinataris i proveïdors

No venem les teves dades ni les cedim a tercers, llevat d'obligació legal i dels casos descrits en aquesta política (coincidència mútua a Slow Friending i publicació de resultats amb pseudònim). Treballem amb proveïdors que tracten dades per compte nostre:

- **Lovable:** allotjament del lloc web i estadístiques de visita sense galetes.
- **Supabase:** base de dades, comptes d'accés i emmagatzematge de fitxers (fotos i avatars).
- **Resend:** enviament de correus electrònics des de ${C.companyEmail}.
- **Google:** tipografies de la web (Google Fonts) i intel·ligència artificial (Gemini) per traduir continguts i generar material de les activitats.
- **BoardGameGeek i Ludoya:** catàleg i imatges de jocs.

Quan un pagament es fa en una plataforma externa de venda d'entrades, per transferència o per Bizum, les dades de pagament les tracta aquesta entitat; KLEFF només registra si el pagament s'ha fet. Els vídeos incrustats (YouTube o Vimeo) i els enllaços a WhatsApp, Instagram o Meetup estan subjectes a les polítiques d'aquests serveis.

Alguns d'aquests proveïdors poden tractar dades fora de l'Espai Econòmic Europeu. En aquest cas, les transferències s'emparen en les garanties previstes al RGPD, com ara les decisions d'adequació o les clàusules contractuals tipus.

## 6. Els teus drets

Pots exercir els drets d'accés, rectificació, supressió, oposició, limitació del tractament i portabilitat, així com retirar el teu consentiment, escrivint a ${C.companyEmail} des del correu amb què et vas registrar o indicant les dades necessàries per identificar-te. Et respondrem en el termini màxim d'un mes.

Si consideres que no hem atès correctament la teva sol·licitud, pots reclamar davant l'Agència Espanyola de Protecció de Dades ([www.aepd.es](https://www.aepd.es)) o davant l'Autoritat Catalana de Protecció de Dades quan correspongui.

## 7. Menors d'edat

A les activitats de KLEFF hi poden participar menors d'edat acompanyats d'una persona adulta, llevat de les activitats que indiquin una edat mínima. Les dades de menors de 14 anys només es tracten amb el consentiment dels seus pares, mares o tutors legals. No fem fotografies ni vídeos de menors llevat d'autorització expressa dels seus tutors legals.

## 8. Seguretat

Apliquem mesures tècniques i organitzatives per protegir les teves dades: accés restringit a l'administració, contrasenyes xifrades, codis d'accés d'un sol ús i separació entre la informació visible per a les persones participants i la reservada a l'organització.

## 9. Canvis en aquesta política

Podem actualitzar aquesta política per reflectir canvis legals o noves funcions de la plataforma. La data de la darrera actualització figura a la capçalera.`,
    },
    cookies: {
      eyebrow: "Galetes",
      title: "Política de Galetes",
      body: `## 1. Què són les galetes i tecnologies similars

Les galetes (cookies) són petits fitxers que un lloc web desa al teu navegador. Hi ha tecnologies similars, com l'emmagatzematge local del navegador, que serveixen per al mateix: recordar informació entre una pàgina i una altra o entre visites. Aquesta política les cobreix totes dues.

Responsable: ${C.companyName}, NIF ${C.companyId}, ${C.companyAddress}. Contacte: ${C.companyEmail}.

## 2. Què fem servir a kleff.es

A kleff.es només fem servir galetes i emmagatzematge **estrictament necessaris** perquè la web i les seves eines funcionin. Actualment no instal·lem galetes analítiques ni de màrqueting.

- **Allotjament:** el nostre proveïdor d'allotjament instal·la una galeta estrictament necessària. Garanteix que totes les pàgines que carregues pertanyen a la mateixa versió del lloc. No conté informació sobre tu i caduca en un màxim de 7 dies.
- **Sessió:** si ets soci o administres el club, el navegador desa la teva sessió perquè no t'hagis d'identificar a cada pàgina. Passa el mateix amb «El meu compte» de Slow Friending.
- **Participació en activitats:** a les partides, missions, Hitster, concursos i panells d'esdeveniment, el navegador desa un identificador per reconèixer el teu perfil amb pseudònim en aquell dispositiu i que puguis reprendre l'activitat.
- **Preferències:** idioma triat i la teva resposta a l'avís de galetes.

## 3. Estadístiques de visita sense galetes

Mesurem l'ús de la web amb l'analítica de Lovable, que no utilitza galetes, no desa res al teu dispositiu, no conserva adreces IP i no identifica qui visita la web. Lovable recull aquestes dades per a nosaltres. [La política de privacitat de Lovable](https://lovable.dev/privacy) explica com les tracta.

Registra les pàgines visitades, d'on arriba la visita, el país, el navegador, el sistema operatiu i el tipus de dispositiu, el temps de permanència, la velocitat de càrrega, els errors i els clics en botons i enllaços. Les dades detallades es conserven 90 dies i els resums diaris, un any.

On preguntem primer, només registrem els clics després que acceptis. A la resta de llocs, els registrem fins que diguis que no. Si el teu navegador envia un senyal de Control Global de Privacitat (GPC), no els registrem mai. La teva elecció es desa al teu navegador durant 6 mesos si rebutges i 12 mesos si acceptes. Comptem estadístiques bàsiques de visita per a tothom, independentment del que triïs a l'avís de galetes: pàgines visitades, temps a la pàgina, velocitat de càrrega i errors. Això no fa servir galetes ni t'identifica.

## 4. Continguts de tercers

Algunes pàgines poden mostrar vídeos de YouTube o Vimeo, i la web carrega tipografies de Google Fonts i imatges de jocs des de BoardGameGeek. En carregar aquests continguts, el teu navegador es connecta amb aquests serveis, que poden fer servir les seves pròpies galetes d'acord amb les seves polítiques.

## 5. Com gestionar la teva elecció

Pots tornar a obrir el panell de preferències amb el botó d'aquesta pàgina o amb l'enllaç «Preferències de galetes» del peu. Si rebutges, deixem de registrar els teus clics. La teva elecció es desa al teu navegador durant 6 mesos si rebutges i 12 mesos si acceptes, o fins que la canviïs o esborris les dades de navegació. Si en el futur incorporem galetes analítiques o de màrqueting, només s'activaran si les has acceptades.

També pots esborrar o bloquejar les galetes i l'emmagatzematge local des de la configuració del teu navegador. Si ho fas, es tancarà la teva sessió i la web deixarà de reconèixer el teu perfil a les activitats en curs.

## 6. Actualitzacions

Actualitzarem aquesta política quan canviïn les galetes o eines que fem servir. La data de la darrera actualització figura a la capçalera.`,
    },
    terms: {
      eyebrow: "Condicions",
      title: "Termes i Condicions",
      body: `## 1. Qui som i acceptació

Aquests Termes regulen l'ús del lloc web https://kleff.es i la participació en les activitats de ${C.companyName} (d'ara endavant, «KLEFF»), amb NIF ${C.companyId} i domicili a ${C.companyAddress}. En inscriure't en una activitat, sol·licitar l'alta com a soci o fer servir les eines de la web acceptes aquests Termes, l'[Avís Legal](/ca/avis-legal) i la [Política de Privacitat](/ca/privacitat).

## 2. Activitats de KLEFF

KLEFF organitza nits de jocs, torneigs, esdeveniments de Slow Friending, partides de misteri, missions, bingo musical, concursos i iniciatives solidàries, a les seves seus habituals i en locals col·laboradors. Les dates, el lloc, el preu i les condicions de cada activitat són els publicats a la seva pàgina o formulari. KLEFF pot modificar o cancel·lar una activitat per causes organitzatives o de força major, avisant les persones inscrites.

## 3. Inscripcions i places

- Les dades de la inscripció han de ser reals i pròpies. No s'admet més d'una inscripció per persona i activitat.
- Algunes activitats tenen places limitades o repartides per franja d'edat o gènere. La plaça queda confirmada quan es compleixen les condicions indicades al formulari (per exemple, el pagament).
- Si no pots assistir-hi, avisa'ns amb la màxima antelació possible per alliberar la teva plaça.
- Els menors d'edat hi poden participar acompanyats d'una persona adulta, llevat de les activitats que indiquin una edat mínima.

## 4. Preus, pagaments i devolucions

Algunes activitats només requereixen fer una consumició a l'inici: es gestiona en el moment d'accedir a l'espai i no hi ha pagament per avançat.

Altres activitats requereixen un abonament previ, l'import del qual s'indica abans d'inscriure't i que es fa pel mitjà assenyalat a cada activitat (plataforma de venda d'entrades, transferència, Bizum o efectiu). En aquestes activitats **no és possible obtenir un reemborsament**, llevat que KLEFF cancel·li l'activitat per causes de força major, com ara la indisponibilitat de l'espai, un nombre insuficient de participants per al desenvolupament adequat de l'activitat, causes meteorològiques o altres de similars. En aquest cas es retornarà l'import abonat.

## 5. Socis i sòcies

- L'alta se sol·licita amb el correu electrònic i requereix l'aprovació de l'administració del club. Un cop aprovada, rebràs una invitació per completar les teves dades.
- La quota és de **25 € l'any**, de data a data i sense renovacions automàtiques.
- La condició de soci dona accés al carnet digital i als avantatges vigents en cada moment, publicats a la pàgina «Fes-te soci» (per exemple, descomptes en botigues col·laboradores, lloguer de jocs, sortejos i accés prioritari a activitats). Els avantatges que depenen de tercers poden canviar.
- El compte és personal i intransferible. Has de custodiar la teva contrasenya i avisar-nos si detectes un ús no autoritzat.
- Et pots donar de baixa en qualsevol moment escrivint a ${C.companyEmail}. La baixa no dona dret a la devolució de la quota del període en curs, llevat que la llei disposi una altra cosa.

## 6. Ludoteca i lloguer de jocs

Els jocs de la ludoteca són per fer-los servir a les activitats del club. En el lloguer de jocs, la persona sòcia es compromet a retornar el joc complet, en bon estat i en el termini acordat, i respon de les pèrdues o danys que no es deguin a l'ús normal.

## 7. Slow Friending

- Les taules de cada ronda les assigna l'organització.
- Les seleccions (amistat, cites, repetir, super like i fletxada) són voluntàries. Les dades de contacte només es comparteixen quan la selecció és mútua.
- Les dades de contacte rebudes s'han de fer servir únicament per a la finalitat amb què es van compartir i amb respecte. No és permès fer-les servir amb finalitats comercials ni cedir-les a tercers.

## 8. Jocs, missions, Hitster i concursos

Aquestes activitats es juguen amb pseudònim. No es permeten pseudònims, imatges o missatges ofensius, ni manipular vots, respostes o puntuacions. L'organització pot corregir resultats o retirar qui faci trampes. Si puges una imatge, declares que tens dret a fer-la servir i autoritzes que es mostri a la resta de participants durant l'activitat.

## 9. Iniciatives solidàries i sortejos

- Les aportacions als esdeveniments solidaris són voluntàries i es destinen a la finalitat benèfica indicada a cada edició.
- Els números de sorteig s'assignen quan l'organització valida el pagament, segons l'equivalència publicada a cada edició.
- El sorteig es fa de manera aleatòria, premi a premi. Cada número pot obtenir un únic premi; una mateixa persona pot guanyar més d'un premi amb números diferents.
- Les persones premiades reben un avís per correu. Els resultats es poden publicar amb el pseudònim i el número premiat.
- Els sortejos exclusius per a socis es regeixen per les condicions que es comuniquin en cada cas.

## 10. Normes de convivència

KLEFF és una comunitat inclusiva, multilingüe i respectuosa. No es toleren conductes discriminatòries, d'assetjament, violentes o que incomodin altres persones, ni a les activitats ni als canals del club. L'organització pot demanar a una persona que abandoni l'activitat, cancel·lar les seves inscripcions o retirar-li la condició de soci si incompleix aquestes normes.

## 11. Imatges de les activitats

A les activitats es poden fer fotografies o vídeos per difondre l'activitat del club. Si no hi vols aparèixer, digues-ho a l'organització a l'esdeveniment o escriu-nos a ${C.companyEmail}. No es fan fotografies ni vídeos de menors llevat d'autorització expressa dels seus tutors legals.

## 12. Responsabilitat

Cada persona participa en les activitats sota la seva responsabilitat i ha de tenir cura de les seves pertinences. KLEFF no respon dels serveis prestats pels locals i plataformes col·laboradores, ni dels danys causats per l'incompliment d'aquests Termes per part d'altres persones, sens perjudici dels drets que la llei reconeix a consumidors i usuaris.

## 13. Modificacions

KLEFF pot actualitzar aquests Termes per adaptar-los a canvis legals o de la seva activitat. La versió vigent és la publicada en aquesta pàgina, amb la seva data d'actualització.

## 14. Legislació i jurisdicció

Aquests Termes es regeixen per la legislació espanyola. Les parts se sotmeten als Jutjats i Tribunals de Barcelona, llevat que la normativa de consumidors i usuaris estableixi un altre fur.`,
    },
  },
  inventoryTitle: "Galetes i emmagatzematge que fem servir",
  inventory: [
    { name: "Galeta tècnica d'allotjament", provider: "Lovable (allotjament)", category: "necessària", purpose: "Garanteix que totes les pàgines que carregues pertanyen a la mateixa versió del lloc. No conté informació sobre tu.", duration: "Fins a 7 dies" },
    { name: "cookie_consent_analytics / cookie_consent_advertising", provider: "kleff.es (emmagatzematge local)", category: "necessària", purpose: "Desa la teva resposta a l'avís de galetes per no tornar-te a preguntar.", duration: "6 mesos si rebutges, 12 mesos si acceptes" },
    { name: "Sessió de socis i administració", provider: "kleff.es (emmagatzematge local)", category: "necessària", purpose: "Manté iniciada la teva sessió a l'àrea de socis o d'administració.", duration: "Fins que tanquis la sessió o caduqui" },
    { name: "kon_account_session", provider: "kleff.es (emmagatzematge local)", category: "necessària", purpose: "Manté el teu accés a «El meu compte» després d'introduir el codi enviat al teu correu.", duration: "30 dies" },
    { name: "Identificadors de participació", provider: "kleff.es (emmagatzematge local)", category: "necessària", purpose: "Reconeixen el teu perfil amb pseudònim en partides, missions, Hitster, concursos i panells d'esdeveniment perquè puguis reprendre l'activitat en aquell dispositiu.", duration: "Fins que esborris les dades del navegador" },
    { name: "Preferències d'idioma", provider: "kleff.es (emmagatzematge local)", category: "necessària", purpose: "Recorden l'idioma que has triat.", duration: "Fins que esborris les dades del navegador" },
    { name: "sidebar_state / sidebar:state", provider: "kleff.es (galeta)", category: "necessària", purpose: "Recorda si el menú lateral dels panells interns és obert o tancat.", duration: "7 dies" },
  ],
};

const en: LegalLocaleCopy = {
  lastUpdated: "17 December 2026",
  ui: {
    lastUpdatedLabel: "Last updated",
    owner: "Owner",
    taxId: "Tax ID (NIF)",
    address: "Address",
    email: "Email",
    cookieButton: "Manage my cookies",
    thName: "Name",
    thProvider: "Provider",
    thCategory: "Category",
    thPurpose: "Purpose",
    thDuration: "Duration",
  },
  pages: {
    "legal-notice": {
      eyebrow: "Legal information",
      title: "Legal Notice",
      body: `## 1. Owner details

In accordance with Article 10 of Spanish Law 34/2002 of 11 July on Information Society Services and Electronic Commerce (LSSI-CE), the website https://kleff.es is owned by:

- **Registered name:** ${C.companyName} (“KLEFF”).
- **Tax ID (NIF):** ${C.companyId}.
- **Registered address:** ${C.companyAddress}, Spain.
- **Contact email:** ${C.companyEmail}.
- **Website:** https://kleff.es

KLEFF is a non-profit association dedicated to board games.

## 2. Purpose of the website

Through https://kleff.es (the “Website”) KLEFF presents its activity and offers, among others, the following services:

- Information about the club, its calendar of activities, the game library and the blog.
- Sign-up forms for events and activities, and a contact form.
- Membership applications and a private members' area (digital membership card, game rental and benefits).
- Slow Friending events: sign-up, event panel and a personal “My account” area.
- Tools for in-person activities: mystery games, missions and challenges, music bingo (Hitster) and contests with voting.
- Charity initiatives with contributions and charity raffles.

Accessing the Website makes you a user and implies acceptance of this Legal Notice. Certain services are also governed by the [Terms and Conditions](/en/terms), the [Privacy Policy](/en/privacy) and the [Cookie Policy](/en/cookies).

## 3. Conditions of use

Users agree to use the Website properly and, in particular, not to:

- Use it for unlawful purposes, in bad faith or in ways that harm the rights of others.
- Provide false information or impersonate someone else in forms, sign-ups or votes.
- Introduce malicious software, try to access restricted areas or other people's data, or overload or damage the Website.
- Extract the Website's content in bulk or by automated means without permission.

KLEFF may withdraw access from anyone who breaches these conditions.

## 4. Intellectual and industrial property

The texts, photographs, illustrations, graphic design, source code, logos and the KLEFF brand belong to KLEFF or to third parties who have authorised their use. They may not be reproduced, distributed, publicly communicated or transformed without express permission, except for personal and private use.

Board game names, covers and images belong to their respective publishers and authors and are shown for information purposes from catalogues such as BoardGameGeek and Ludoya.

## 5. Liability

KLEFF works to keep the information on the Website accurate and up to date, but does not guarantee that it is free of errors or that the service will be available without interruption. To the extent permitted by law, KLEFF is not liable for damage arising from interruptions, technical failures, misuse of the Website or the actions of third parties.

## 6. Links to third-party sites

The Website contains links to external services (for example WhatsApp, Instagram, Meetup, ticketing platforms, partner shops or Google Maps). KLEFF does not control those sites and is not responsible for their content or their privacy policies.

## 7. Data protection and cookies

The processing of personal data is described in the [Privacy Policy](/en/privacy), and the use of cookies and browser storage in the [Cookie Policy](/en/cookies).

## 8. Changes

KLEFF may change the Website and this Legal Notice to adapt them to legal changes or changes in its activity. The date of the last update is shown at the top of the page.

## 9. Governing law and jurisdiction

This Legal Notice is governed by Spanish law. Any dispute will be submitted to the Courts of Barcelona, unless consumer protection law provides for a different jurisdiction.`,
    },
    privacy: {
      eyebrow: "Your data",
      title: "Privacy Policy",
      body: `## 1. Data controller

- **Controller:** ${C.companyName} (“KLEFF”).
- **Tax ID (NIF):** ${C.companyId}.
- **Address:** ${C.companyAddress}, Spain.
- **Privacy contact:** ${C.companyEmail}.

This policy applies to the website https://kleff.es and to the KLEFF activities managed through it, in accordance with Regulation (EU) 2016/679 (GDPR) and Spanish Organic Law 3/2018 (LOPDGDD).

## 2. What data we process and why

### Contact

If you write to us through the contact form or by email, we process your name, your email address and the content of your message in order to reply.

### Sign-ups for events and activities

In sign-up forms we process the data each form asks for (usually name, email, phone and, where the activity requires it, date of birth, gender or other answers), together with payment status, attendance and cancellations. We use it to manage your place, places reserved by age range or gender where they exist, send you the confirmation and reminders, and run the activity.

### Slow Friending

At Slow Friending events we also process the table you are assigned in each round and the selections you make in the event panel (friendship, dating, repeat, super like or crush).

- Your contact details are **only shared with another participant when the selection is mutual**.
- You can ask us at any time not to share your details even if there is a match.
- At tables and in lists shown to other participants, your name appears with the surname abbreviated.
- Using your email address we keep a single participant profile that brings together your event history. You can view it in “My account”, which you access with a single-use code sent to your email.

### Members

To apply for membership we only ask for your email address. If the application is approved, when you accept the invitation we process your name, username, password (stored encrypted), national ID or equivalent document, date of birth and, optionally, a photo or avatar, gender and Ludoya username. We also process your membership number, the status of your fee, your game rentals and your use of club benefits. We use this to manage your membership, issue your digital membership card and meet the association's obligations.

### Games, missions, Hitster and contests

These tools are designed so you can take part without giving personal data: you choose a pseudonym and, if you wish, an avatar or an image. We store your answers, scores, votes and raffle numbers so the activity works. For mystery games you are invited to by email, we process that email address to send you your character. In contests, participants' photographs are shown to the people voting.

### Charity initiatives

At charity events we process your pseudonym, your email address, the amount and method of your contribution (bank transfer, Bizum or cash), the payment validation and the raffle numbers assigned to you. If you win a prize, we let you know by email. Results are only published if the organisers decide to, and in that case with your pseudonym and your number.

### Email communications

We send you emails that are necessary for the service (confirmations, reminders, access codes, results and activity notices). We may also send you invitations to upcoming KLEFF activities similar to those you have taken part in; every invitation includes an unsubscribe link and, if you use it, we will not invite you again.

### Browsing and statistics

We use Lovable's analytics, which uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify visitors. Lovable collects this data for us. [Lovable's privacy policy](https://lovable.dev/privacy) explains how it handles it.

It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and clicks on buttons and links. Detailed data is kept for 90 days and daily summaries for a year.

Where we ask first, we record clicks only after you accept. Elsewhere, we record them until you say no. If your browser sends a Global Privacy Control signal, we never record them. Your choice is saved in your browser for 6 months after you reject and 12 months after you accept. We count basic visit statistics for every visitor, whatever you choose on our cookie banner: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.

## 3. Legal basis

- **Performance of the relationship** you have with KLEFF (sign-up, participation, membership): managing places, fees and rentals, and sending confirmations and reminders.
- **Consent:** selections and matches in Slow Friending, publication of photographs in contests, profile photo and other optional data. You can withdraw it at any time.
- **Legitimate interest:** answering enquiries, inviting you to similar activities, keeping the Website secure, preventing duplicate sign-ups and producing aggregate statistics.
- **Legal obligation:** the register of members, accounting and the association's tax obligations.

## 4. Retention

- Member data: for as long as you are a member and, afterwards, for the legal periods that apply to the association.
- Sign-ups and participation history: for as long as you keep your participant profile or until you ask us to delete it.
- Contribution, payment and invoicing data: for the periods required by accounting and tax law.
- Pseudonymous profiles in games, missions and contests: for as long as the activity is available.
- Contact enquiries: for the time needed to deal with them.
- Unsubscribe list: for as long as it is needed to make sure we do not write to you again.

## 5. Recipients and providers

We do not sell your data or pass it on to third parties, except where the law requires it and in the cases described in this policy (a mutual match in Slow Friending and publication of results under a pseudonym). We work with providers that process data on our behalf:

- **Lovable:** website hosting and cookieless visit statistics.
- **Supabase:** database, login accounts and file storage (photos and avatars).
- **Resend:** sending emails from ${C.companyEmail}.
- **Google:** the website's fonts (Google Fonts) and artificial intelligence (Gemini) to translate content and generate material for activities.
- **BoardGameGeek and Ludoya:** game catalogue and images.

When a payment is made on an external ticketing platform, by bank transfer or by Bizum, the payment data is processed by that entity; KLEFF only records whether the payment has been made. Embedded videos (YouTube or Vimeo) and links to WhatsApp, Instagram or Meetup are subject to those services' own policies.

Some of these providers may process data outside the European Economic Area. In that case, transfers rely on the safeguards provided for in the GDPR, such as adequacy decisions or standard contractual clauses.

## 6. Your rights

You can exercise your rights of access, rectification, erasure, objection, restriction of processing and data portability, and withdraw your consent, by writing to ${C.companyEmail} from the email address you registered with or giving the details needed to identify you. We will reply within one month at most.

If you believe we have not dealt with your request properly, you can lodge a complaint with the Spanish Data Protection Agency ([www.aepd.es](https://www.aepd.es)) or, where applicable, the Catalan Data Protection Authority.

## 7. Minors

Minors can take part in KLEFF activities when accompanied by an adult, except in activities that state a minimum age. Data of children under 14 is only processed with the consent of their parents or legal guardians. We do not take photographs or videos of minors without the express authorisation of their legal guardians.

## 8. Security

We apply technical and organisational measures to protect your data: restricted access to administration, encrypted passwords, single-use access codes and separation between the information visible to participants and the information reserved for the organisers.

## 9. Changes to this policy

We may update this policy to reflect legal changes or new features of the platform. The date of the last update is shown at the top of the page.`,
    },
    cookies: {
      eyebrow: "Cookies",
      title: "Cookie Policy",
      body: `## 1. What cookies and similar technologies are

Cookies are small files that a website stores in your browser. There are similar technologies, such as the browser's local storage, that do the same job: remembering information from one page to the next or between visits. This policy covers both.

Controller: ${C.companyName}, Tax ID ${C.companyId}, ${C.companyAddress}, Spain. Contact: ${C.companyEmail}.

## 2. What we use on kleff.es

On kleff.es we only use cookies and storage that are **strictly necessary** for the website and its tools to work. We do not currently set analytics or marketing cookies.

- **Hosting:** our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.
- **Session:** if you are a member or run the club, the browser stores your session so you do not have to sign in on every page. The same applies to Slow Friending's “My account”.
- **Taking part in activities:** in games, missions, Hitster, contests and event panels, the browser stores an identifier that recognises your pseudonymous profile on that device so you can pick the activity up again.
- **Preferences:** your chosen language and your answer to the cookie notice.

## 3. Visit statistics without cookies

We measure use of the website with Lovable's analytics, which uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify visitors. Lovable collects this data for us. [Lovable's privacy policy](https://lovable.dev/privacy) explains how it handles it.

It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and clicks on buttons and links. Detailed data is kept for 90 days and daily summaries for a year.

Where we ask first, we record clicks only after you accept. Elsewhere, we record them until you say no. If your browser sends a Global Privacy Control signal, we never record them. Your choice is saved in your browser for 6 months after you reject and 12 months after you accept. We count basic visit statistics for every visitor, whatever you choose on our cookie banner: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.

## 4. Third-party content

Some pages may show YouTube or Vimeo videos, and the website loads fonts from Google Fonts and game images from BoardGameGeek. When that content loads, your browser connects to those services, which may use their own cookies under their own policies.

## 5. How to manage your choice

You can reopen the preferences panel with the button on this page or with the “Cookie preferences” link in the footer. If you reject, we stop recording your clicks. Your choice is saved in your browser for 6 months after you reject and 12 months after you accept, or until you change it or clear your browsing data. If we add analytics or marketing cookies in the future, they will only be switched on if you have accepted them.

You can also delete or block cookies and local storage in your browser settings. If you do, you will be signed out and the website will no longer recognise your profile in ongoing activities.

## 6. Updates

We will update this policy when the cookies or tools we use change. The date of the last update is shown at the top of the page.`,
    },
    terms: {
      eyebrow: "Terms",
      title: "Terms and Conditions",
      body: `## 1. Who we are and acceptance

These Terms govern the use of the website https://kleff.es and participation in the activities of ${C.companyName} (“KLEFF”), Tax ID ${C.companyId}, with its registered address at ${C.companyAddress}, Spain. By signing up for an activity, applying for membership or using the website's tools you accept these Terms, the [Legal Notice](/en/legal-notice) and the [Privacy Policy](/en/privacy).

## 2. KLEFF activities

KLEFF organises game nights, tournaments, Slow Friending events, mystery games, missions, music bingo, contests and charity initiatives, at its usual venues and at partner venues. The dates, place, price and conditions of each activity are those published on its page or form. KLEFF may change or cancel an activity for organisational reasons or force majeure, and will let the people signed up know.

## 3. Sign-ups and places

- The details you sign up with must be real and your own. Only one sign-up per person and activity is allowed.
- Some activities have limited places or places split by age range or gender. Your place is confirmed when the conditions stated in the form are met (for example, payment).
- If you cannot attend, please tell us as early as possible so we can free up your place.
- Minors can take part when accompanied by an adult, except in activities that state a minimum age.

## 4. Prices, payments and refunds

Some activities only require you to buy a drink or food item at the start: this is handled when you enter the venue and there is no payment in advance.

Other activities require payment in advance; the amount is shown before you sign up and is paid by the method stated for each activity (ticketing platform, bank transfer, Bizum or cash). For these activities **no refund is possible**, unless KLEFF cancels the activity for reasons of force majeure, such as the venue being unavailable, too few participants for the activity to run properly, weather conditions or similar causes. In that case the amount paid will be refunded.

## 5. Members

- You apply with your email address and the club's administration has to approve the application. Once approved, you will receive an invitation to complete your details.
- The fee is **€25 per year**, running from date to date, with no automatic renewals.
- Membership gives access to the digital membership card and to the benefits in force at any given time, published on the “Become a member” page (for example, discounts at partner shops, game rental, raffles and priority access to activities). Benefits that depend on third parties may change.
- The account is personal and non-transferable. You must keep your password safe and tell us if you notice any unauthorised use.
- You can cancel your membership at any time by writing to ${C.companyEmail}. Cancelling does not entitle you to a refund of the fee for the current period, unless the law provides otherwise.

## 6. Game library and game rental

The games in the library are for use at club activities. When renting a game, the member undertakes to return it complete, in good condition and within the agreed time, and is responsible for any loss or damage not caused by normal use.

## 7. Slow Friending

- The tables for each round are assigned by the organisers.
- Selections (friendship, dating, repeat, super like and crush) are voluntary. Contact details are only shared when the selection is mutual.
- Contact details you receive must be used only for the purpose they were shared for, and respectfully. Using them for commercial purposes or passing them on to third parties is not allowed.

## 8. Games, missions, Hitster and contests

These activities are played under a pseudonym. Offensive pseudonyms, images or messages are not allowed, nor is tampering with votes, answers or scores. The organisers may correct results or remove anyone who cheats. If you upload an image, you declare that you have the right to use it and agree to it being shown to the other participants during the activity.

## 9. Charity initiatives and raffles

- Contributions to charity events are voluntary and go to the charitable purpose stated for each edition.
- Raffle numbers are assigned once the organisers validate the payment, according to the rate published for each edition.
- The draw is random and held prize by prize. Each number can win only one prize; the same person can win more than one prize with different numbers.
- Winners are notified by email. Results may be published with the pseudonym and the winning number.
- Members-only raffles are governed by the conditions announced in each case.

## 10. Community rules

KLEFF is an inclusive, multilingual and respectful community. Discriminatory, harassing or violent behaviour, or behaviour that makes others uncomfortable, is not tolerated at activities or in the club's channels. The organisers may ask someone to leave an activity, cancel their sign-ups or withdraw their membership if they break these rules.

## 11. Photos and videos of activities

Photographs or videos may be taken at activities to publicise the club's activity. If you do not want to appear, tell the organisers at the event or write to us at ${C.companyEmail}. No photographs or videos of minors are taken without the express authorisation of their legal guardians.

## 12. Liability

Everyone takes part in activities at their own responsibility and must look after their belongings. KLEFF is not liable for the services provided by partner venues and platforms, or for damage caused by other people's breach of these Terms, without prejudice to the rights the law gives consumers and users.

## 13. Changes

KLEFF may update these Terms to adapt them to legal changes or changes in its activity. The version in force is the one published on this page, with its update date.

## 14. Governing law and jurisdiction

These Terms are governed by Spanish law. The parties submit to the Courts of Barcelona, unless consumer protection law provides for a different jurisdiction.`,
    },
  },
  inventoryTitle: "Cookies and storage we use",
  inventory: [
    { name: "Hosting technical cookie", provider: "Lovable (hosting)", category: "necessary", purpose: "Makes sure every page you load comes from the same version of the site. It holds no information about you.", duration: "Up to 7 days" },
    { name: "cookie_consent_analytics / cookie_consent_advertising", provider: "kleff.es (local storage)", category: "necessary", purpose: "Stores your answer to the cookie notice so we don't ask you again.", duration: "6 months if you reject, 12 months if you accept" },
    { name: "Member and admin session", provider: "kleff.es (local storage)", category: "necessary", purpose: "Keeps you signed in to the members' or administration area.", duration: "Until you sign out or it expires" },
    { name: "kon_account_session", provider: "kleff.es (local storage)", category: "necessary", purpose: "Keeps your access to “My account” after you enter the code sent to your email.", duration: "30 days" },
    { name: "Participation identifiers", provider: "kleff.es (local storage)", category: "necessary", purpose: "Recognise your pseudonymous profile in games, missions, Hitster, contests and event panels so you can pick the activity up again on that device.", duration: "Until you clear your browser data" },
    { name: "Language preferences", provider: "kleff.es (local storage)", category: "necessary", purpose: "Remember the language you chose.", duration: "Until you clear your browser data" },
    { name: "sidebar_state / sidebar:state", provider: "kleff.es (cookie)", category: "necessary", purpose: "Remembers whether the side menu of internal panels is open or closed.", duration: "7 days" },
  ],
};

export const LEGAL_COPY: Record<LegalLocale, LegalLocaleCopy> = { es, ca, en };

export const LEGAL_KINDS: LegalKind[] = ["legal-notice", "privacy", "cookies", "terms"];

/** Stored content for every section of a legal page in one locale. */
export function legalSections(kind: LegalKind, locale: LegalLocale): Record<string, Record<string, unknown>> {
  const copy = LEGAL_COPY[locale];
  const page = copy.pages[kind];
  const hero: Record<string, unknown> = {
    eyebrow: page.eyebrow,
    title: page.title,
    lastUpdated: copy.lastUpdated,
    ...(kind === "cookies" ? {} : LEGAL_COMPANY),
  };
  const out: Record<string, Record<string, unknown>> = {
    [`${kind}.hero`]: hero,
    [`${kind}.content`]: { body: page.body },
  };
  if (kind === "cookies") {
    out["cookies.inventory"] = { title: copy.inventoryTitle, items: copy.inventory };
  }
  return out;
}
