import {
  Component,
  Input,
  Output,
  EventEmitter,
  signal,
  computed,
  effect,
  OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chess } from 'chess.js';
import { ChessPieceComponent } from '../chess-piece/chess-piece.component';
import {Piece, Square} from '@/domain/models/chess.model';
import {ChessEngineService} from '@/core/services/chess-engine.service';

@Component({
  selector: 'app-chess-board',
  imports: [CommonModule, ChessPieceComponent],
  templateUrl: './chess-board.component.html',
  styleUrl: './chess-board.component.css'
})
export class ChessBoardComponent implements OnInit {
  @Input() set fen(value: string) {
    if (value) {
      this._fen.set(value);
      this.loadPosition(value);
    }
  }

  @Input() flipped = false;
  @Input() interactive = true;
  @Input() showCoordinates = true;
  @Input() highlightLastMove = true;
  @Input() highlightLegalMoves = true;

  @Output() moveMade = new EventEmitter<{ san: string; uci: string }>();
  @Output() illegalMoveAttempt = new EventEmitter<void>();

  private _fen = signal('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  private game!: Chess;

  // Board state
  selectedSquare = signal<Square | null>(null);
  legalMovesFromSelected = signal<Square[]>([]);
  lastMove = signal<{ from: Square; to: Square } | null>(null);

  // Visual feedback
  showCorrectAnimation = signal(false);
  showErrorAnimation = signal(false);

  // Computed board representation
  squares = computed(() => {
    const squares: Array<{ square: Square; piece: Piece | null; isLight: boolean }> = [];

    for (let rank = 7; rank >= 0; rank--) {
      for (let file = 0; file < 8; file++) {
        const square: Square = { file, rank };
        const piece = this.getPieceAt(square);
        const isLight = (file + rank) % 2 === 1;

        squares.push({ square, piece, isLight });
      }
    }

    return this.flipped ? squares.reverse() : squares;
  });

  constructor(private chessEngine: ChessEngineService) {
    effect(() => {
      if (this.showCorrectAnimation()) {
        setTimeout(() => this.showCorrectAnimation.set(false), 500);
      }
      if (this.showErrorAnimation()) {
        setTimeout(() => this.showErrorAnimation.set(false), 300);
      }
    });
  }

  ngOnInit(): void {
    this.loadPosition(this._fen());
    console.log(this.squares());
  }

  private loadPosition(fen: string): void {
    console.log(fen)
    this.game = this.chessEngine.createGame(fen);
    this.selectedSquare.set(null);
    this.legalMovesFromSelected.set([]);
  }

  onSquareClick(square: Square): void {
    if (!this.interactive) return;

    const selected = this.selectedSquare();

    if (selected) {
      // Attempt to make move
      if (this.isLegalMoveSquare(square)) {
        this.makeMove(selected, square);
      } else if (this.getPieceAt(square)?.color === this.game.turn()) {
        // Select different piece
        this.selectSquare(square);
      } else {
        // Clear selection
        this.clearSelection();
      }
    } else {
      // Select piece
      const piece = this.getPieceAt(square);
      if (piece && piece.color === this.game.turn()) {
        this.selectSquare(square);
      }
    }
  }

  onPieceDragStart(square: Square): void {
    if (!this.interactive) return;
    this.selectSquare(square);
  }

  onPieceDrop(fromSquare: Square, toSquare: Square): void {
    if (!this.interactive) return;

    if (this.isLegalMove(fromSquare, toSquare)) {
      this.makeMove(fromSquare, toSquare);
    } else {
      this.showError();
      this.clearSelection();
    }
  }

  private selectSquare(square: Square): void {
    this.selectedSquare.set(square);

    if (this.highlightLegalMoves) {
      const legalMoves = this.chessEngine.getLegalMoves(this.game, square);
      const legalSquares = legalMoves.map(move => {
        const toSquare = move.length === 2 ? move : move.slice(2, 4);
        return this.chessEngine.algebraicToSquare(toSquare);
      });
      this.legalMovesFromSelected.set(legalSquares);
    }
  }

  private clearSelection(): void {
    this.selectedSquare.set(null);
    this.legalMovesFromSelected.set([]);
  }

  private makeMove(from: Square, to: Square): void {
    const fromAlg = this.chessEngine.squareToAlgebraic(from);
    const toAlg = this.chessEngine.squareToAlgebraic(to);

    // Check for promotion
    const piece = this.getPieceAt(from);
    const needsPromotion = piece?.type === 'p' &&
      ((to.rank === 7 && piece.color === 'w') ||
        (to.rank === 0 && piece.color === 'b'));

    if (needsPromotion) {
      // TODO: Show promotion dialog
      this.executeMoveWithPromotion(from, to, 'q');
    } else {
      this.executeMove(from, to);
    }
  }

  private executeMove(from: Square, to: Square, promotion?: string): void {
    try {
      const beforeMove = this.game.fen();
      const success = this.chessEngine.makeMove(this.game, from, to, promotion);

      if (success) {
        const history = this.game.history({ verbose: true });
        const lastMove = history[history.length - 1];

        this.lastMove.set({ from, to });
        this.clearSelection();
        this.showCorrect();

        this.moveMade.emit({
          san: lastMove.san,
          uci: lastMove.from + lastMove.to + (lastMove.promotion || '')
        });
      } else {
        this.showError();
        this.illegalMoveAttempt.emit();
      }
    } catch (error) {
      console.error('Move execution error:', error);
      this.showError();
      this.illegalMoveAttempt.emit();
    }
  }

  private executeMoveWithPromotion(from: Square, to: Square, promotion: string): void {
    this.executeMove(from, to, promotion);
  }

  private isLegalMove(from: Square, to: Square): boolean {
    return this.chessEngine.isLegalMove(this.game, from, to);
  }

  private isLegalMoveSquare(square: Square): boolean {
    return this.legalMovesFromSelected().some(
      s => s.file === square.file && s.rank === square.rank
    );
  }

  private getPieceAt(square: Square): Piece | null {
    return this.chessEngine.getPieceAt(this.game, square);
  }

  isSquareSelected(square: Square): boolean {
    const selected = this.selectedSquare();
    return selected !== null &&
      selected.file === square.file &&
      selected.rank === square.rank;
  }

  isSquareHighlighted(square: Square): boolean {
    return this.legalMovesFromSelected().some(
      s => s.file === square.file && s.rank === square.rank
    );
  }

  isLastMoveSquare(square: Square): boolean {
    if (!this.highlightLastMove) return false;
    const last = this.lastMove();
    if (!last) return false;

    return (last.from.file === square.file && last.from.rank === square.rank) ||
      (last.to.file === square.file && last.to.rank === square.rank);
  }

  getSquareClasses(square: Square, isLight: boolean): string[] {
    const classes: string[] = [
      isLight ? 'bg-board-light' : 'bg-board-dark',
      'relative',
      'aspect-square'
    ];

    if (this.isSquareSelected(square)) {
      classes.push('bg-board-selected');
    } else if (this.isSquareHighlighted(square)) {
      classes.push('bg-board-highlight');
    } else if (this.isLastMoveSquare(square)) {
      classes.push('bg-board-lastMove');
    }

    if (this.interactive) {
      classes.push('cursor-pointer', 'hover:opacity-90');
    }

    return classes;
  }

  getFileLabel(file: number): string {
    return String.fromCharCode(97 + file); // a-h
  }

  getRankLabel(rank: number): string {
    return (rank + 1).toString(); // 1-8
  }

  private showCorrect(): void {
    this.showCorrectAnimation.set(true);
  }

  private showError(): void {
    this.showErrorAnimation.set(true);
  }

  // Public API for external control
  makeMoveSan(san: string): boolean {
    return this.chessEngine.makeMoveSan(this.game, san);
  }

  reset(): void {
    this.loadPosition(this._fen());
  }

  getCurrentFen(): string {
    return this.game.fen();
  }
}
