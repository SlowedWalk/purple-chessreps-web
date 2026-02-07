export interface Position {
  id: number;
  fen: string;
  evaluation?: number;
  comment?: string;
  moveNumber?: number;
  sideToMove: 'WHITE' | 'BLACK';
  outgoingMoves: Move[];
  incomingMoves: Move[];
}

export interface Move {
  id: number;
  fromPositionId: number;
  toPositionId: number;
  san: string;
  uci: string;
  isMainMove: boolean;
  comment?: string;
  nagCode?: number;
}

export interface MoveWithPosition extends Move {
  toPosition: Position;
}
