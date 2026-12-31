/** Iconos propios de KLEFF. Toman el color del texto, como los de lucide. */
import type { SVGProps } from "react";

type Props = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

const soft = { fill: "currentColor", fillOpacity: 0.25 };
const solid = { fill: "currentColor", stroke: "none" };

/** Torre del reloj: Blood on the Clocktower. */
export const ClockTowerIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M7 9l5-7 5 7z" {...soft} />
    <path d="M8 9v13M16 9v13M5 22h14" />
    <circle cx="12" cy="13" r="2.6" />
    <path d="M12 11.8V13l.9.7M10.5 22v-2.5a1.5 1.5 0 0 1 3 0V22" />
  </Icon>
);

/** Antifaz: deducción social. */
export const MaskIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M2 8c3-2 7-2 10 0 3-2 7-2 10 0 0 6-2.5 9-5.5 9-2 0-3-2.5-4.5-2.5S9.500 17 7.500 17C4.500 17 2 14 2 8z" {...soft} />
    <path d="M6 11.500c1-1 2.500-1 3.500 0M14.500 11.500c1-1 2.500-1 3.500 0" />
  </Icon>
);

/** Oveja: el recurso lana de Catan. */
export const SheepIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M7 17a3.500 3.500 0 0 1-2-6.400A3.500 3.500 0 0 1 9 6.500a3.800 3.800 0 0 1 6 0 3 3 0 0 1 2 .400M8 17c2 1.500 4 1.500 6 0" />
    <path d="M14.500 10.500c0-2 1.500-3 3.500-3s3.500 1 3.500 3c0 3-1.500 5.500-3.500 5.500s-3.500-2.500-3.500-5.500z" {...soft} />
    <path d="M8.500 17.500V21M13.500 17.500V21" />
    <circle cx="17" cy="11.500" r=".9" {...solid} />
    <circle cx="19.500" cy="11.500" r=".9" {...solid} />
  </Icon>
);

/** Dos cartas: juegos parecidos. */
export const SimilarGamesIcon = (p: Props) => (
  <Icon {...p}>
    <rect x="3" y="6" width="10" height="15" rx="2" transform="rotate(-10 8 13.500)" />
    <rect x="11" y="4" width="10" height="15" rx="2" transform="rotate(10 16 11.500)" {...soft} />
    <circle cx="16" cy="11.500" r="2" {...solid} />
  </Icon>
);

/** Meeple con estrella: juegos especiales. */
export const StarMeepleIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M10 5a3 3 0 0 1 3 3c0 .800-.300 1.400-.700 1.800C15 10.600 18 12 18 13.800c0 1.200-1.500 1.500-3.500 1.500L17 20c.300.900-.200 1.500-1 1.500h-3L10 18l-3 3.500H4c-.800 0-1.300-.600-1-1.500l2.500-4.700C3.500 15.300 2 15 2 13.800 2 12 5 10.600 7.700 9.800A2.900 2.900 0 0 1 7 8a3 3 0 0 1 3-3z" {...soft} />
    <path d="M18.500 2l1 2.400 2.500.2-1.900 1.700.6 2.500-2.200-1.400-2.200 1.400.6-2.500L15 4.600l2.500-.2z" {...solid} />
  </Icon>
);

/** Entrada con meeple: inscripción gratuita. */
export const TicketIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z" {...soft} />
    <path d="M12 8.500a1.700 1.700 0 0 1 1 3.100c1.300.400 2.500 1 2.500 1.700 0 .600-.800.700-1.600.700l1 1.800h-1.800L12 14.500l-1.100 1.300H9.100l1-1.800c-.800 0-1.600-.100-1.600-.700 0-.700 1.200-1.300 2.500-1.700a1.700 1.700 0 0 1 1-3.100z" {...solid} />
  </Icon>
);

/** Dado. */
export const DieIcon = (p: Props) => (
  <Icon {...p}>
    <rect x="4" y="4" width="16" height="16" rx="4" transform="rotate(12 12 12)" {...soft} />
    <circle cx="8.800" cy="8.500" r="1.400" {...solid} />
    <circle cx="12" cy="12" r="1.400" {...solid} />
    <circle cx="15.200" cy="15.500" r="1.400" {...solid} />
  </Icon>
);

/** Ficha con corazón: karma y nivel de socio. */
export const KarmaIcon = (p: Props) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="10" {...soft} />
    <circle cx="12" cy="12" r="10" />
    <path d="M12 17c-3-2-5-3.700-5-6.200a2.600 2.600 0 0 1 5-1.100 2.600 2.600 0 0 1 5 1.100c0 2.500-2 4.200-5 6.200z" {...solid} />
  </Icon>
);

/** Papeleta entrando en la urna: enviar respuestas de una votación. */
export const BallotIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M7 13V3h10v10M9.500 8l1.800 1.800L14.800 6" />
    <path d="M3 13h18v7a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 20z" {...soft} />
  </Icon>
);

/** Caja de juego con estrella: juego destacado. */
export const FeaturedGameIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M3 8h18v12a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 20zM3 8l2-4h14l2 4" />
    <path d="M12 10.500l1.300 2.800 3 .4-2.200 2.100.6 3-2.700-1.500-2.700 1.500.6-3-2.200-2.100 3-.4z" {...solid} />
  </Icon>
);
