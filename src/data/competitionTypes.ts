import { CompetitionType } from '../types/cycling';

export interface CompetitionTypeDefinition {
  id: CompetitionType;
  label: string;
  shortLabel: string;
  description: string;
  massStart: boolean;
  teamEvent: boolean;
}

export const COMPETITION_TYPES: CompetitionTypeDefinition[] = [
  {
    id: 'itt',
    label: 'Contrarreloj Individual (CRI)',
    shortLabel: 'CRI',
    description: 'Salidas escalonadas y tiempo individual contra el reloj.',
    massStart: false,
    teamEvent: false,
  },
  {
    id: 'ttt',
    label: 'Contrarreloj por Equipos (CRE)',
    shortLabel: 'CRE',
    description: 'Equipos completos contra el reloj; cuenta el tiempo del corredor de referencia.',
    massStart: false,
    teamEvent: true,
  },
  {
    id: 'road_race',
    label: 'Ruta en Línea',
    shortLabel: 'RUTA',
    description: 'Salida masiva, orden de llegada y bonificaciones de etapa.',
    massStart: true,
    teamEvent: false,
  },
  {
    id: 'criterium',
    label: 'Criterium / Circuito',
    shortLabel: 'CRIT',
    description: 'Salida masiva por vueltas, con control de giros y bonificaciones.',
    massStart: true,
    teamEvent: false,
  },
];

export function getCompetitionMeta(type: CompetitionType | undefined): CompetitionTypeDefinition {
  return COMPETITION_TYPES.find((item) => item.id === type) || COMPETITION_TYPES[0];
}

export function isMassStart(type: CompetitionType | undefined): boolean {
  return getCompetitionMeta(type).massStart;
}

export function isTeamEvent(type: CompetitionType | undefined): boolean {
  return getCompetitionMeta(type).teamEvent;
}
