import {Component, inject, signal, viewChild} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ActivatedRoute} from '@angular/router';
import {ChessBoardComponent, MoveInput} from '@/features/board/components/chess-board/chess-board.component';
import {TrainingService} from '@/core/services/training.service';
import {OpeningService} from '@/core/services/opening.service';
import {EvaluationBarComponent} from '@/features/training/components/evaluation-bar/evaluation-bar.component';
import {Line, LineMove} from '@/domain/models/opening.model';
import {Chess} from 'chess.js';

export interface ChatMessage {
  moveNumber: number;
  san: string;
  idea: string;
  side: 'white' | 'black';
  emphasis?: string;
}

@Component({
  selector: 'app-training-session',
  imports: [CommonModule, ChessBoardComponent, EvaluationBarComponent],
  templateUrl: './training-session.component.html',
  styleUrl: './training-session.component.css'
})
export class TrainingSessionComponent {
  chessBoardComponent = viewChild<ChessBoardComponent>(ChessBoardComponent);

  private route = inject(ActivatedRoute);
  private openingService = inject(OpeningService);

  currentFen = signal<string>('start');
  orientation = signal<'white' | 'black'>('white');
  interactive = signal<boolean>(true);
  playerSide = signal<'white' | 'black'>('white');

  currentMoveIndex = signal<number>(0);
  mistakes = signal<number>(0);
  lineComplete = signal<boolean>(false);

  feedback = signal<string>('');
  feedbackType = signal<'correct' | 'incorrect'>('correct');

  chatMessages = signal<ChatMessage[]>([]);

  private chess = new Chess();
  private currentLine: Line | null = null;

  constructor(public trainingService: TrainingService) {
    this.loadLineFromRoute();
  }

  private loadLineFromRoute(): void {
    const lineId = Number(this.route.snapshot.paramMap.get('lineId'));
    if (!lineId) return;

    // If openings are already loaded, find the line
    const openings = this.openingService.openings();
    if (openings.length > 0) {
      this.initializeFromOpenings(lineId);
    } else {
      // Load openings first, then find the line
      this.openingService.loadOpenings();
      // Watch for openings to load (simple polling since loadOpenings uses subscribe internally)
      const interval = setInterval(() => {
        const loaded = this.openingService.openings();
        if (loaded.length > 0) {
          clearInterval(interval);
          this.initializeFromOpenings(lineId);
        }
      }, 100);
    }
  }

  private initializeFromOpenings(lineId: number): void {
    const openings = this.openingService.openings();
    let foundLine: Line | null = null;

    for (const opening of openings) {
      for (const variation of opening.variations) {
        for (const line of variation.lines) {
          if (line.id === lineId) {
            // Attach variation/opening info for display
            foundLine = {
              ...line,
              variation: {...variation, opening, lines: []},
            } as any;
            break;
          }
        }
        if (foundLine) break;
      }
      if (foundLine) break;
    }

    if (!foundLine) return;

    this.currentLine = foundLine;
    this.trainingService.currentLine.set(foundLine);

    const side = foundLine.sideToTrain === 'WHITE' ? 'white' : 'black';
    this.playerSide.set(side);
    this.orientation.set(side);

    this.chess.reset();
    this.currentFen.set(this.chess.fen());
    this.currentMoveIndex.set(0);
    this.chatMessages.set([]);

    // If it's not the player's turn first, auto-play opponent's opening move
    if (!this.isPlayerTurn()) {
      setTimeout(() => this.playNextOpponentMove(), 500);
    }
  }

  // Template helpers
  line() { return this.currentLine; }
  mode(): string {
    return this.trainingService.currentSession()?.mode || 'LEARN';
  }
  moveHistory() { return this.trainingService.moveHistory(); }

  moves(): LineMove[] {
    return this.currentLine?.moves || [];
  }

  isPlayerTurn(): boolean {
    const turn = this.chess.turn(); // 'w' | 'b'
    return (turn === 'w' && this.playerSide() === 'white') || (turn === 'b' && this.playerSide() === 'black');
  }

  exitSession(): void {
    this.trainingService.resetSession();
    this.resetLine();
  }

  requestHint(): void {
    const moves = this.moves();
    const idx = this.currentMoveIndex();
    if (idx < moves.length) {
      this.showFeedback(`Hint: Try ${moves[idx].san}`, 'correct');
    } else {
      this.showFeedback('No more moves in this line', 'correct');
    }
  }

  showNextMove(): void {
    const moves = this.moves();
    const idx = this.currentMoveIndex();
    if (idx >= moves.length) return;

    const expectedMove = moves[idx];
    try {
      const result = this.chess.move(expectedMove.san);
      if (result) {
        this.addChatMessage(idx, expectedMove);
        this.currentMoveIndex.set(idx + 1);
        this.currentFen.set(this.chess.fen());
        this.trainingService.moveHistory.update(v => [...v, result.san]);

        // Continue auto-playing if still not player's turn
        if (!this.isPlayerTurn() && this.currentMoveIndex() < moves.length) {
          setTimeout(() => this.playNextOpponentMove(), 500);
        }
      }
    } catch (_) { /* ignore */ }
  }

  onMoveInput(move: MoveInput): void {
    const moves = this.moves();
    const idx = this.currentMoveIndex();

    // Line is complete
    if (idx >= moves.length) {
      this.showFeedback('Line complete!', 'correct');
      return;
    }

    try {
      // Validate move with chess.js
      const result = this.chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion || 'q'
      });

      if (!result) {
        this.handleIllegalMove();
        return;
      }

      // Check against expected move from the line
      const expectedMove = moves[idx];
      const isCorrect = result.san === expectedMove.san;

      if (isCorrect) {
        this.handleCorrectMove(idx, expectedMove, result);
      } else {
        this.handleIncorrectMove(expectedMove);
      }

    } catch (error) {
      console.error('Error processing move:', error);
      this.handleIllegalMove();
    }
  }

  private handleCorrectMove(idx: number, lineMove: LineMove, result: any): void {
    this.addChatMessage(idx, lineMove);
    this.currentMoveIndex.set(idx + 1);
    this.showFeedback('Correct!', 'correct');

    // Update board position
    this.currentFen.set(this.chess.fen());

    // Record stats
    this.trainingService.recordMove(true);
    this.trainingService.moveHistory.update(v => [...v, result.san]);

    // Check if line is complete
    if (this.currentMoveIndex() >= this.moves().length) {
      this.lineComplete.set(true);
      setTimeout(() => this.showFeedback('Line complete! Well done!', 'correct'), 500);
      return;
    }

    // Auto-play opponent's next move(s)
    if (!this.isPlayerTurn()) {
      setTimeout(() => this.playNextOpponentMove(), 600);
    } else {
      // Still player's turn — re-enable input with updated dests
      const boardRef = this.chessBoardComponent();
      if (boardRef) {
        boardRef.setPosition(this.chess.fen());
        boardRef.enableInput();
      }
    }
  }

  private playNextOpponentMove(): void {
    const moves = this.moves();
    const idx = this.currentMoveIndex();

    if (idx >= moves.length) {
      this.lineComplete.set(true);
      return;
    }

    const opponentMove = moves[idx];
    try {
      const result = this.chess.move(opponentMove.san);
      if (result) {
        this.addChatMessage(idx, opponentMove);
        this.currentMoveIndex.set(idx + 1);
        this.currentFen.set(this.chess.fen());
        this.trainingService.moveHistory.update(v => [...v, result.san]);

        // Update board visually
        const boardRef = this.chessBoardComponent();
        if (boardRef) {
          boardRef.setPosition(this.chess.fen());
          setTimeout(() => boardRef.enableInput(), 350);
        }

        // Check if line is complete after opponent move
        if (this.currentMoveIndex() >= moves.length) {
          this.lineComplete.set(true);
          setTimeout(() => this.showFeedback('Line complete! Well done!', 'correct'), 500);
          return;
        }

        // If still opponent's turn (shouldn't happen in normal play), continue
        if (!this.isPlayerTurn() && this.currentMoveIndex() < moves.length) {
          setTimeout(() => this.playNextOpponentMove(), 600);
        }
      }
    } catch (e) {
      console.error('Error playing opponent move:', e);
    }
  }

  private handleIncorrectMove(expectedMove: LineMove): void {
    this.mistakes.update(v => v + 1);
    this.showFeedback(`Incorrect. Expected: ${expectedMove.san}`, 'incorrect');

    // Undo the move
    this.chess.undo();
    this.currentFen.set(this.chess.fen());

    // Record stats
    this.trainingService.recordMove(false);

    // Re-enable input after a delay
    setTimeout(() => {
      const boardRef = this.chessBoardComponent();
      if (boardRef) {
        boardRef.setPosition(this.chess.fen());
        boardRef.enableInput();
      }
    }, 800);
  }

  private handleIllegalMove(): void {
    this.showFeedback('Illegal move', 'incorrect');

    setTimeout(() => {
      const boardRef = this.chessBoardComponent();
      if (boardRef) {
        boardRef.enableInput();
      }
    }, 500);
  }

  private addChatMessage(moveIndex: number, lineMove: LineMove): void {
    const moveNumber = Math.floor(moveIndex / 2) + 1;
    const side: 'white' | 'black' = moveIndex % 2 === 0 ? 'white' : 'black';

    const message: ChatMessage = {
      moveNumber,
      san: lineMove.san,
      idea: lineMove.idea || '',
      side,
      emphasis: lineMove.emphasis
    };

    this.chatMessages.update(msgs => [...msgs, message]);
  }

  private showFeedback(message: string, type: 'correct' | 'incorrect'): void {
    this.feedback.set(message);
    this.feedbackType.set(type);

    setTimeout(() => {
      this.feedback.set('');
    }, 2500);
  }

  resetLine(): void {
    const boardRef = this.chessBoardComponent();

    this.chess.reset();
    this.currentFen.set(this.chess.fen());
    this.currentMoveIndex.set(0);
    this.mistakes.set(0);
    this.lineComplete.set(false);
    this.interactive.set(true);
    this.chatMessages.set([]);
    this.trainingService.moveHistory.set([]);
    this.trainingService.correctMoves.set(0);
    this.trainingService.totalMoves.set(0);

    if (boardRef) {
      boardRef.reset();
    }

    // If opponent moves first, auto-play
    if (!this.isPlayerTurn() && this.moves().length > 0) {
      setTimeout(() => this.playNextOpponentMove(), 500);
    }
  }

  protected readonly Math = Math;
}
