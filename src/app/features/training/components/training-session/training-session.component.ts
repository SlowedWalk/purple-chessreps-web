import {Component, inject, signal, viewChild} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ActivatedRoute, Router} from '@angular/router';
import {ChessBoardComponent, MoveInput} from '@/features/board/components/chess-board/chess-board.component';
import {TrainingService} from '@/core/services/training.service';
import {OpeningService} from '@/core/services/opening.service';
import {EvaluationBarComponent} from '@/features/training/components/evaluation-bar/evaluation-bar.component';
import {Line, LineMove, Opening } from '@/domain/models/opening.model';
import {TrainingMode} from '@/domain/models/training.model';
import {Chess} from 'chess.js';

export interface IdeaMessage {
  text: string;
  type: 'description' | 'idea' | 'error';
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
  private router = inject(Router);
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

  // Single idea message that replaces previous
  currentIdea = signal<IdeaMessage | null>(null);

  // Move navigation
  fenHistory = signal<string[]>([]);  // FEN after each move (index 0 = starting position)
  sanHistory = signal<string[]>([]);  // SAN for each move played
  viewIndex = signal<number>(0);      // Which position we're viewing (0 = start, max = fenHistory.length)

  // Hint/Solve toggle
  hintActive = signal<boolean>(false);

  // Dropdown visibility
  showModeDropdown = signal<boolean>(false);
  showOpeningDropdown = signal<boolean>(false);
  showLineDropdown = signal<boolean>(false);

  // Available training modes
  trainingModes: TrainingMode[] = Object.values(TrainingMode);
  currentMode = signal<TrainingMode>(TrainingMode.LEARN);

  private chess = new Chess();
  private currentLine: Line | null = null;

  constructor(public trainingService: TrainingService) {
    this.loadLineFromRoute();
  }

  private loadLineFromRoute(): void {
    const lineId = Number(this.route.snapshot.paramMap.get('lineId'));
    if (!lineId) return;

    const openings = this.openingService.openings();
    if (openings.length > 0) {
      this.initializeFromOpenings(lineId);
    } else {
      this.openingService.loadOpenings();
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
    console.log(foundLine);
    this.currentLine = foundLine;
    this.trainingService.currentLine.set(foundLine);

    const side = foundLine.sideToTrain === 'WHITE' ? 'white' : 'black';
    this.playerSide.set(side);
    this.orientation.set(side);

    this.chess.reset();
    this.currentFen.set(this.chess.fen());
    this.currentMoveIndex.set(0);

    // Initialize navigation history with starting position
    this.fenHistory.set([this.chess.fen()]);
    this.sanHistory.set([]);
    this.viewIndex.set(0);

    // Show opening description as initial idea
    const description = foundLine.variation?.opening?.description;
    if (description) {
      this.currentIdea.set({text: description, type: 'description'});
    }

    // If it's not the player's turn first, auto-play opponent's opening move
    if (!this.isPlayerTurn()) {
      setTimeout(() => this.playNextOpponentMove(), 500);
    } else {
      // Show the first move's idea if available
      this.showUpcomingMoveIdea();
    }
  }

  // Template helpers
  line() { return this.currentLine; }
  mode(): string {
    return this.currentMode();
  }
  moveHistory() { return this.trainingService.moveHistory(); }

  moves(): LineMove[] {
    return this.currentLine?.moves || [];
  }

  /** All loaded openings */
  allOpenings(): Opening[] {
    return this.openingService.openings();
  }

  /** Lines of the current opening */
  currentOpeningLines(): Line[] {
    const opening = this.currentLine?.variation?.opening;
    if (!opening) return [];
    const full = this.openingService.openings().find(o => o.id === opening.id);
    if (!full) return [];
    const lines: Line[] = [];
    for (const v of full.variations) {
      for (const l of v.lines) {
        lines.push({...l, variation: {...v, opening: full, lines: []}} as any);
      }
    }
    return lines;
  }

  selectMode(mode: TrainingMode): void {
    this.currentMode.set(mode);
    this.showModeDropdown.set(false);
  }

  selectOpening(opening: Opening): void {
    this.showOpeningDropdown.set(false);
    // Navigate to the first line of the first variation
    const firstLine = opening.variations?.[0]?.lines?.[0];
    if (firstLine) {
      this.router.navigate(['/training', firstLine.id]);
    }
  }

  selectLine(line: Line): void {
    this.showLineDropdown.set(false);
    this.router.navigate(['/training', line.id]);
  }

  toggleModeDropdown(): void {
    this.showModeDropdown.update(v => !v);
    this.showOpeningDropdown.set(false);
    this.showLineDropdown.set(false);
  }

  toggleOpeningDropdown(): void {
    this.showOpeningDropdown.update(v => !v);
    this.showModeDropdown.set(false);
    this.showLineDropdown.set(false);
  }

  toggleLineDropdown(): void {
    this.showLineDropdown.update(v => !v);
    this.showModeDropdown.set(false);
    this.showOpeningDropdown.set(false);
  }

  isPlayerTurn(): boolean {
    const turn = this.chess.turn();
    return (turn === 'w' && this.playerSide() === 'white') || (turn === 'b' && this.playerSide() === 'black');
  }

  exitSession(): void {
    this.trainingService.resetSession();
    this.router.navigate(['/openings']);
  }

  requestHint(): void {
    if (this.hintActive()) {
      // Solve mode: play the correct move
      this.solveMove();
      return;
    }

    const moves = this.moves();
    const idx = this.currentMoveIndex();
    if (idx >= moves.length) return;

    // Find the source square of the expected move
    const expectedSan = moves[idx].san;
    const possibleMoves = this.chess.moves({verbose: true});
    const match = possibleMoves.find((m: any) => m.san === expectedSan);

    if (match) {
      const boardRef = this.chessBoardComponent();
      if (boardRef) {
        boardRef.highlightSquare(match.from);
      }
      this.hintActive.set(true);
    }
  }

  private solveMove(): void {
    this.hintActive.set(false);
    const boardRef = this.chessBoardComponent();
    if (boardRef) {
      boardRef.clearHighlights();
    }
    this.showNextMove();
  }

  showNextMove(): void {
    const moves = this.moves();
    const idx = this.currentMoveIndex();
    if (idx >= moves.length) return;

    const expectedMove = moves[idx];
    try {
      const result = this.chess.move(expectedMove.san);
      if (result) {
        this.currentMoveIndex.set(idx + 1);
        this.currentFen.set(this.chess.fen());
        this.trainingService.moveHistory.update(v => [...v, result.san]);

        // Update navigation history
        this.pushToHistory(result.san);

        // Show this move's idea
        if (expectedMove.idea) {
          this.currentIdea.set({text: expectedMove.idea, type: 'idea'});
        }

        // Continue auto-playing if still not player's turn
        if (!this.isPlayerTurn() && this.currentMoveIndex() < moves.length) {
          setTimeout(() => this.playNextOpponentMove(), 500);
        } else {
          this.showUpcomingMoveIdea();
        }
      }
    } catch (_) { /* ignore */ }
  }

  onMoveInput(move: MoveInput): void {
    // If viewing a past position, resume from there
    this.resumeFromViewIfNeeded();

    const moves = this.moves();
    const idx = this.currentMoveIndex();

    if (idx >= moves.length) {
      this.showFeedback('Line complete!', 'correct');
      return;
    }

    // Clear hint state on any move attempt
    if (this.hintActive()) {
      this.hintActive.set(false);
      const boardRef = this.chessBoardComponent();
      if (boardRef) boardRef.clearHighlights();
    }

    try {
      const result = this.chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion || 'q'
      });

      if (!result) {
        this.handleIllegalMove();
        return;
      }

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
    this.currentMoveIndex.set(idx + 1);
    this.showFeedback('Correct!', 'correct');

    // Show this move's idea
    if (lineMove.idea) {
      this.currentIdea.set({text: lineMove.idea, type: 'idea'});
    }

    // Update board position
    this.currentFen.set(this.chess.fen());

    // Record stats
    this.trainingService.recordMove(true);
    this.trainingService.moveHistory.update(v => [...v, result.san]);

    // Update navigation history
    this.pushToHistory(result.san);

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
      // Still player's turn — re-enable input and show upcoming idea
      const boardRef = this.chessBoardComponent();
      if (boardRef) {
        boardRef.setPosition(this.chess.fen());
        boardRef.enableInput();
      }
      this.showUpcomingMoveIdea();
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
        this.currentMoveIndex.set(idx + 1);
        this.currentFen.set(this.chess.fen());
        this.trainingService.moveHistory.update(v => [...v, result.san]);

        // Update navigation history
        this.pushToHistory(result.san);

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

        // If still opponent's turn, continue
        if (!this.isPlayerTurn() && this.currentMoveIndex() < moves.length) {
          setTimeout(() => this.playNextOpponentMove(), 600);
        } else {
          // Now it's player's turn — show the upcoming move's idea
          this.showUpcomingMoveIdea();
        }
      }
    } catch (e) {
      console.error('Error playing opponent move:', e);
    }
  }

  private handleIncorrectMove(expectedMove: LineMove): void {
    this.mistakes.update(v => v + 1);
    this.showFeedback('Incorrect move', 'incorrect');

    // Show error in idea section
    this.currentIdea.set({text: 'You made an incorrect move.', type: 'error'});

    // Undo the move
    this.chess.undo();
    this.currentFen.set(this.chess.fen());

    // Record stats
    this.trainingService.recordMove(false);

    // Re-enable input after a delay and restore the move idea
    setTimeout(() => {
      const boardRef = this.chessBoardComponent();
      if (boardRef) {
        boardRef.setPosition(this.chess.fen());
        boardRef.enableInput();
      }
      // Restore the upcoming move's idea
      this.showUpcomingMoveIdea();
    }, 1200);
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

  /** Show the idea for the next move the player needs to make */
  private showUpcomingMoveIdea(): void {
    const moves = this.moves();
    const idx = this.currentMoveIndex();
    // if it is the first move, show the opening description
    if (idx === 0) {
      const description = this.currentLine?.variation?.opening?.description;
      if (description) {
        this.currentIdea.set({text: description, type: 'description'});
      }
    } else if (idx < moves.length && moves[idx].idea) {
      this.currentIdea.set({text: moves[idx].idea!, type: 'idea'});
    }
  }

  // --- Navigation methods ---

  private pushToHistory(san: string): void {
    this.fenHistory.update(h => [...h, this.chess.fen()]);
    this.sanHistory.update(h => [...h, san]);
    this.viewIndex.set(this.fenHistory().length - 1);
  }

  navigateBack(): void {
    const idx = this.viewIndex();
    if (idx > 0) {
      this.viewIndex.set(idx - 1);
      this.updateBoardToViewIndex();
    }
  }

  navigateForward(): void {
    const idx = this.viewIndex();
    if (idx < this.fenHistory().length - 1) {
      this.viewIndex.set(idx + 1);
      this.updateBoardToViewIndex();
    }
  }

  private updateBoardToViewIndex(): void {
    const fen = this.fenHistory()[this.viewIndex()];
    const boardRef = this.chessBoardComponent();
    if (boardRef && fen) {
      boardRef.setPosition(fen);
      // Always enable input — user can make moves from any history position
      if (this.isAtLatestPosition() && this.isPlayerTurn()) {
        boardRef.enableInput();
      } else {
        boardRef.disableInput();
      }
    }
  }

  isAtLatestPosition(): boolean {
    return this.viewIndex() === this.fenHistory().length - 1;
  }

  canNavigateBack(): boolean {
    return this.viewIndex() > 0;
  }

  canNavigateForward(): boolean {
    return this.viewIndex() < this.fenHistory().length - 1;
  }

  /** Get the display text for current navigation position */
  navDisplayText(): string {
    const idx = this.viewIndex();
    const sans = this.sanHistory();
    if (sans.length === 0) return 'Start';
    if (idx === 0) return 'Start';
    const moveIdx = idx - 1; // sanHistory is 0-indexed for moves, viewIndex 0 = start position
    const moveNum = Math.floor(moveIdx / 2) + 1;
    const side = moveIdx % 2 === 0 ? '' : '...';
    return `${moveNum}.${side} ${sans[moveIdx]}`;
  }

  private resumeFromViewIfNeeded(): void {
    if (!this.isAtLatestPosition()) {
      const vi = this.viewIndex();
      // Truncate history forward from the viewed position
      this.fenHistory.update(h => h.slice(0, vi + 1));
      this.sanHistory.update(h => h.slice(0, vi));

      // Reset chess engine to the viewed position
      const fen = this.fenHistory()[vi];
      if (fen) {
        this.chess.load(fen);
        this.currentFen.set(fen);
      }

      // Adjust currentMoveIndex to match the viewed position (vi = number of moves made)
      this.currentMoveIndex.set(vi);

      // Sync training service move history
      this.trainingService.moveHistory.set([...this.sanHistory()]);
    }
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
    this.currentIdea.set(null);
    this.hintActive.set(false);
    this.trainingService.moveHistory.set([]);
    this.trainingService.correctMoves.set(0);
    this.trainingService.totalMoves.set(0);

    // Reset navigation
    this.fenHistory.set([this.chess.fen()]);
    this.sanHistory.set([]);
    this.viewIndex.set(0);

    if (boardRef) {
      boardRef.reset();
      boardRef.clearHighlights();
    }

    // Show opening description
    const description = this.currentLine?.variation?.opening?.description;
    if (description) {
      this.currentIdea.set({text: description, type: 'description'});
    }

    // If opponent moves first, auto-play
    if (!this.isPlayerTurn() && this.moves().length > 0) {
      setTimeout(() => this.playNextOpponentMove(), 500);
    } else {
      this.showUpcomingMoveIdea();
    }
  }

  protected readonly Math = Math;
}
