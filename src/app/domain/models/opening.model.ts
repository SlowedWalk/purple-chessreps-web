import {Position} from './position.model';

export interface Opening {
  id: number;
  name: string;
  ecoCode?: string;
  color: 'WHITE' | 'BLACK';
  description?: string;
  variations: Variation[];
}

export interface Variation {
  id: number;
  opening: Opening;
  name: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  lines: Line[];
}

export interface LineMove {
  san: string;
  idea?: string;
  emphasis?: string;
}

export interface Line {
  id: number;
  variationId: number;
  variation: Variation;
  name: string;
  sideToTrain: 'WHITE' | 'BLACK';
  startingPositionId: number;
  startingPosition: Position;
  priority: number;
  positions: LinePosition[];
  moves?: LineMove[];
}

export interface LinePosition {
  id: number;
  lineId: number;
  positionId: number;
  depth: number;
  position: Position;
}
