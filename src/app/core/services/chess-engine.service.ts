import { Injectable } from '@angular/core';
import { Chess, Square as ChessSquare } from 'chess.js';
import { BoardState, ChessMove, Piece, Square } from '../../domain/models/chess.model';

@Injectable({
  providedIn: 'root'
})
export class ChessEngineService {

  constructor() {

  }

  createGame(fen?: string): Chess {
    return fen ? new Chess(fen) : new Chess();
  }

  isLegalMove(game: Chess, from: Square, to: Square, promotion?: string): boolean {
    const fromSquare = this.squareToAlgebraic(from);
    const toSquare = this.squareToAlgebraic(to);

    try {
      const move = game.move({
        from: fromSquare,
        to: toSquare,
        promotion: promotion as any
      });

      if (move) {
        game.undo();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  makeMove(game: Chess, from: Square, to: Square, promotion?: string): boolean {
    const fromSquare = this.squareToAlgebraic(from);
    const toSquare = this.squareToAlgebraic(to);

    try {
      const move = game.move({
        from: fromSquare,
        to: toSquare,
        promotion: promotion as any
      });
      return !!move;
    } catch {
      return false;
    }
  }

  makeMoveSan(game: Chess, san: string): boolean {
    try {
      const move = game.move(san);
      return !!move;
    } catch {
      return false;
    }
  }

  getLegalMoves(game: Chess, square?: Square): string[] {
    if (square) {
      const algebraic = this.squareToAlgebraic(square);
      return game.moves({ square: algebraic as ChessSquare, verbose: false });
    }
    return game.moves({ verbose: false });
  }

  getBoardState(game: Chess): BoardState {
    return {
      fen: game.fen(),
      turn: game.turn(),
      inCheck: game.inCheck(),
      isCheckmate: game.isCheckmate(),
      isStalemate: game.isStalemate(),
      isDraw: game.isDraw(),
      legalMoves: game.moves({ verbose: false })
    };
  }

  getPieceAt(game: Chess, square: Square): Piece | null {
    const algebraic = this.squareToAlgebraic(square);
    const piece = game.get(algebraic as ChessSquare);
    return piece ? { type: piece.type, color: piece.color } : null;
  }

  squareToAlgebraic(square: Square): string {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    return `${files[square.file]}${square.rank + 1}`;
  }

  algebraicToSquare(algebraic: string): Square {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const file = files.indexOf(algebraic[0]);
    const rank = parseInt(algebraic[1]) - 1;
    return { file, rank };
  }

  sanToUci(game: Chess, san: string): string | null {
    try {
      const move = game.move(san);
      if (move) {
        const uci = move.from + move.to + (move.promotion || '');
        game.undo();
        return uci;
      }
      return null;
    } catch {
      return null;
    }
  }

  parsePgn(pgn: string): Chess {
    const game = new Chess();
    game.loadPgn(pgn);
    return game;
  }

  getFenAfterMoves(startingFen: string, moves: string[]): string {
    const game = new Chess(startingFen);
    moves.forEach(move => {
      try {
        game.move(move);
      } catch (e) {
        console.error(`Invalid move: ${move}`, e);
      }
    });
    return game.fen();
  }
}
