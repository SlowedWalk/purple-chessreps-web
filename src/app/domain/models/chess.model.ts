export interface Square {
  file: number; // 0-7 (a-h)
  rank: number; // 0-7 (1-8)
}

export interface ChessMove {
  from: Square;
  to: Square;
  promotion?: PieceType;
}

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PieceColor = 'w' | 'b';

export interface Piece {
  type: PieceType;
  color: PieceColor;
}

export interface BoardState {
  fen: string;
  turn: PieceColor;
  inCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  legalMoves: string[];
}

export interface MoveValidationResult {
  valid: boolean;
  isCorrect: boolean;
  expectedMove?: string;
  alternativeMoves?: string[];
  feedback: string;
}
