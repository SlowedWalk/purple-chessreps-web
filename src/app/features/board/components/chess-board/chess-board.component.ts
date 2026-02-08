import {
  AfterViewInit,
  Component,
  effect,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  signal,
  WritableSignal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chess } from 'chess.js';
// chessground factory function is exported as a named export.
import { Chessground } from 'chessground';
import type { Square } from 'chess.js';
import {NgxChessgroundComponent} from 'ngx-chessground';

export interface MoveInput {
  from: string;
  to: string;
  promotion?: string;
}

@Component({
  standalone: true,
  selector: 'app-chess-board',
  imports: [CommonModule, NgxChessgroundComponent],
  templateUrl: './chess-board.component.html',
  styleUrl: './chess-board.component.css'
})
export class ChessBoardComponent implements AfterViewInit, OnDestroy {
  @Input() boardId = 'chessboard-' + Math.random().toString(36).substr(2, 9);
  @Input() fen = signal<string>('start');
  @Input() orientation = signal<'white' | 'black'>('white');
  @Input({transform: (value: boolean): WritableSignal<boolean> => signal(value)}) interactive = signal<boolean>(true);
  @Input({transform: (value: string): WritableSignal<string> => signal(value)}) playerSide = signal<'white' | 'black'>('white');

  // Animation inputs used by the template classes
  @Input({transform: (value: boolean): WritableSignal<boolean> => signal(value)}) correctAnimation = signal<boolean>(false);
  @Input({transform: (value: boolean): WritableSignal<boolean> => signal(value)}) errorAnimation = signal<boolean>(false);

  @Output() moveInput = new EventEmitter<MoveInput>();
  @Output() boardReady = new EventEmitter<void>();

  // chessground instance
  private board: any = null;
  private inputEnabled = false;
  private initialFen: string = 'start';
  private chess = new Chess();
  private currentFrom: string | null = null;
  private lastMove: [string, string] | undefined;

  constructor() {
    // Watch for FEN changes
    effect(() => {
      const newFen = this.fen();
      if (this.board && newFen !== this.getCurrentFen()) {
        this.setPosition(newFen);
      }
    });

    // Watch for orientation changes
    effect(() => {
      const newOrientation = this.orientation();
      if (this.board) {
        this.board.setOrientation(newOrientation);
      }
    });
  }

  ngAfterViewInit(): void {
    this.initializeBoard();
  }

  ngOnDestroy(): void {
    this.disableInput();
    if (this.board) {
      this.board.destroy();
      this.board = null;
    }
  }

  private initializeBoard(): void {
    const container = document.getElementById(this.boardId);
    if (!container) {
      console.error(`Board container not found: ${this.boardId}`);
      return;
    }

    try {
      this.initialFen = this.fen();

      // Initialize chess engine from initial FEN
      try {
        if (this.initialFen && this.initialFen !== 'start') {
          this.chess.load(this.initialFen);
        } else {
          this.chess.reset();
          this.initialFen = 'start';
        }
      } catch (_) {
        this.chess.reset();
        this.initialFen = 'start';
      }

      // Initialize chessground
      const baseConfig: any = {
        orientation: this.orientation(),
        animation: { enabled: true, duration: 300 },
        highlight: { lastMove: true, check: true },
        drawable: { enabled: true, autoShapes: [] },
        // Setup will be applied below via set() to reflect FEN
        events: {
          move: (from: string, to: string) => {
            this.onCgMove(from, to);
          }
        },
        movable: {
          free: false,
          showDests: true
        }
      };

      // Instantiate chessground
      this.board = Chessground(container as HTMLElement, baseConfig);

      // Apply initial position
      this.applyFenToBoard(this.initialFen);

      // Enable input if interactive
      if (this.interactive()) {
        this.enableInput();
      }

      this.boardReady.emit();
    } catch (error) {
      console.error('Error initializing chessboard (chessground):', error);
    }
  }

  // Public API methods

  public setPosition(fen: string, animated: boolean = true): void {
    if (!this.board) return;

    try {
      // Sync chess engine first
      if (fen && fen !== 'start') {
        this.chess.load(fen);
      } else {
        this.chess.reset();
      }
      this.applyFenToBoard(this.chess.fen(), animated);
    } catch (error) {
      console.error('Error setting position:', error);
    }
  }

  public makeMove(from: string, to: string, animated: boolean = true): void {
    if (!this.board) return;

    try {
      // Disable input during animation
      this.disableInput();

      // Update engine
      const mv = this.chess.move({ from, to, promotion: 'q' });
      if (!mv) {
        // illegal - ignore
        if (this.interactive()) this.enableInput();
        return;
      }

      this.lastMove = [from, to];
      this.applyFenToBoard(this.chess.fen(), animated);

      // Re-enable after animation
      if (this.interactive()) {
        setTimeout(() => this.enableInput(), animated ? 300 : 0);
      }
    } catch (error) {
      console.error('Error making move:', error);
      this.enableInput();
    }
  }

  public reset(): void {
    if (!this.board) return;

    // Disable input first
    this.disableInput();

    // Reset engine and UI
    try {
      if (this.initialFen && this.initialFen !== 'start') {
        this.chess.load(this.initialFen);
      } else {
        this.chess.reset();
      }
      this.lastMove = undefined;
      this.applyFenToBoard(this.chess.fen(), true);
    } finally {
      if (this.interactive()) {
        setTimeout(() => this.enableInput(), 50);
      }
    }
  }

  public enableInput(): void {
    if (!this.board) {
      console.warn('Cannot enable input: board not initialized');
      return;
    }

    try {
      const side = this.playerSide();
      const turnColor = this.chess.turn() === 'w' ? 'white' : 'black';
      const isPlayersTurn = side === turnColor;
      const dests = this.computeDests();
      this.board.set({
        movable: {
          color: isPlayersTurn ? side : undefined,
          dests,
          free: false,
          showDests: true
        },
        turnColor
      });
      this.inputEnabled = true;
    } catch (error) {
      console.error('Error enabling input:', error);
    }
  }

  public disableInput(): void {
    if (!this.board || !this.inputEnabled) {
      return;
    }

    try {
      this.board.set({
        movable: { color: undefined, dests: new Map<string, string[]>() }
      });
      this.inputEnabled = false;
    } catch (error) {
      console.error('Error disabling input:', error);
    }
  }

  public getCurrentFen(): string {
    return this.chess.fen();
  }

  public highlightSquare(square: string): void {
    if (!this.board) return;
    this.board.setAutoShapes([{ orig: square, brush: 'green' }]);
  }

  public clearHighlights(): void {
    if (!this.board) return;
    this.board.setAutoShapes([]);
  }

  // Template helpers for animations
  public showCorrectAnimation(): boolean { return this.correctAnimation(); }
  public showErrorAnimation(): boolean { return this.errorAnimation(); }

  // Private helper methods

  private playerColor(): 'white' | 'black' {
    return this.playerSide() === 'white' ? 'white' : 'black';
  }

  private onCgMove(from: string, to: string): void {
    const legal = (this.chess.moves({ square: from as Square, verbose: true }) as any[]).some(m => m.to === to);
    if (!legal) {
      // revert by reapplying fen
      this.applyFenToBoard(this.chess.fen(), false);
      return;
    }

    this.chess.move({ from, to, promotion: 'q' });
    const newFen = this.chess.fen();
    this.lastMove = [from, to];
    this.applyFenToBoard(newFen, true);

    // Disable input after move — parent component controls re-enabling after validation
    this.disableInput();

    this.moveInput.emit({ from, to, promotion: 'q' });
  }

  private handleMove(move: { from: string; to: string; promotion?: string }): void {
    // Disable input immediately to prevent double moves
    this.disableInput();

    try {
      // Highlight the move
      this.highlightMove(move.from, move.to);

      // Emit the move for validation by parent component
      this.moveInput.emit({
        from: move.from,
        to: move.to,
        promotion: move.promotion
      });

    } catch (error) {
      console.error('Error handling move:', error);
      // Re-enable input on error
      this.enableInput();
    }
  }

  private highlightMove(fromSquare: string, toSquare: string): void {
    if (!this.board) return;
    this.lastMove = [fromSquare, toSquare];
    try {
      this.board.set({ lastMove: [fromSquare, toSquare] });
    } catch (error) {
      // ignore highlight errors
    }
  }

  private clearMarkers(): void {
    // not needed with chessground approach; kept as no-op
  }

  private addMarker(square: string, type: string): void {
    // no-op with chessground; we rely on lastMove highlighting
  }

  private getMarkerType(type: string): any { return type; }

  private getInputEventType(): any { return {}; }

  private computeDests(): Map<string, string[]> {
    // Chessground expects Map<from, string[]> for movable.dests
    const dests = new Map<string, string[]>();
    const add = (from: string, tos: string[]) => dests.set(from, tos);
    const files = 'abcdefgh'.split('');
    for (const f of files) {
      for (let r = 1; r <= 8; r++) {
        const s = `${f}${r}`;
        const moves = (this.chess.moves({ square: s as Square, verbose: true }) as any[]).map(m => m.to);
        if (moves.length) add(s, moves);
      }
    }
    return dests;
  }

  private applyFenToBoard(fen: string, animated: boolean = true): void {
    if (!this.board) return;
    try {
      const turn = this.chess.turn() === 'w' ? 'white' : 'black';
      const cfg: any = {
        fen,
        turnColor: turn,
        orientation: this.orientation(),
        lastMove: this.lastMove
      };
      this.board.set(cfg);
    } catch (e) {
      console.error('Failed to apply FEN to chessground:', e);
    }
  }
}
