import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ChessBoardComponent } from '@/features/board/components/chess-board/chess-board.component';
import { TrainingService } from '@/core/services/training.service';
import { OpeningService } from '@/core/services/opening.service';
import { TrainingMode } from '@/domain/models/training.model';
import { Line } from '@/domain/models/opening.model';
import { Position, MoveWithPosition } from '@/domain/models/position.model';
import {EvaluationBarComponent} from '@/features/training/components/evaluation-bar/evaluation-bar.component';
import sampleData from '../../../../../assets/data/openings.json'

@Component({
  selector: 'app-training-session',
  imports: [CommonModule, ChessBoardComponent, EvaluationBarComponent],
  templateUrl: './training-session.component.html',
  styleUrl: './training-session.component.css'
})
export class TrainingSessionComponent implements OnInit {

  line = signal<Line | null>(null);
  currentPosition = signal<Position | null>(null);
  expectedMoves = signal<MoveWithPosition[]>([]);

  mode = signal<TrainingMode>(TrainingMode.PRACTICE);
  isPlayerTurn = signal(false);
  feedback = signal<string>('');

  showHint = signal(false);
  moveHistory = signal<string[]>([]);

  // Expose Math for template
  protected readonly Math = Math;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public trainingService: TrainingService,
    private openingService: OpeningService
  ) {}

  ngOnInit(): void {
    const lineId = Number(this.route.snapshot.paramMap.get('lineId'));
    const mode = this.route.snapshot.queryParamMap.get('mode') as TrainingMode || TrainingMode.PRACTICE;

    this.mode.set(mode);
    this.loadLine(lineId);
    console.log(this.line())
  }

  private loadLine(lineId: number): void {
    this.trainingService.startSession(lineId, this.mode()).subscribe({
      next: (session) => {
        /*this.openingService.getLine(lineId).subscribe(line => {
          this.line.set(line);
          this.trainingService.currentLine.set(line);
          this.startTraining();
        });*/
        sampleData.forEach(opening => {
          opening.variations.forEach(variation => {
            variation.lines.forEach(line => {
              if (line.id === lineId) {
                // @ts-ignore
                this.line.set(line);
                // @ts-ignore
                this.trainingService.currentLine.set(line);
                console.log("currentLine", this.trainingService.currentLine());
                this.startTraining();
              }
            })
          })
        })
      },
      error: (error) => {
        console.error('Failed to start session:', error);
        this.feedback.set('Failed to load training session');
      }
    });
  }

  private startTraining(): void {
    const line = this.line();
    if (!line) return;

    this.currentPosition.set(line.startingPosition);
    this.trainingService.currentPosition.set(line.startingPosition);
    this.loadExpectedMoves(line.startingPositionId);
    this.checkPlayerTurn();
  }

  private loadExpectedMoves(positionId: number): void {
    this.openingService.getMovesFromPosition(positionId).subscribe(moves => {
      this.expectedMoves.set(moves);
    });
  }

  private checkPlayerTurn(): void {
    const line = this.line();
    const position = this.currentPosition();
    if (!line || !position) return;

    const isPlayerMove = position.sideToMove === line.sideToTrain;
    this.isPlayerTurn.set(isPlayerMove);

    if (!isPlayerMove) {
      // Make opponent's move automatically
      this.makeOpponentMove();
    } else {
      this.feedback.set('Your turn!');
    }
  }

  private makeOpponentMove(): void {
    const moves = this.expectedMoves();
    if (moves.length === 0) {
      this.feedback.set('Line complete! 🎉');
      setTimeout(() => {
        this.completeSession();
      }, 2000);
      return;
    }

    // In practice mode, opponent always plays main line
    const mainMove = moves.find(m => m.isMainMove) || moves[0];

    this.feedback.set(`Opponent plays: ${mainMove.san}`);

    setTimeout(() => {
      this.executeMove(mainMove);
    }, 800);
  }

  onPlayerMove(move: { san: string; uci: string }): void {
    if (!this.isPlayerTurn()) {
      this.feedback.set('Not your turn!');
      return;
    }

    this.trainingService.validateMove(
      move.san,
      this.expectedMoves(),
      this.currentPosition()!.fen
    ).subscribe({
      next: (result) => {
        if (result.isCorrect) {
          this.handleCorrectMove(move.san);
        } else {
          this.handleIncorrectMove(result.feedback);
        }
      },
      error: (error) => {
        console.error('Move validation error:', error);
        this.feedback.set('Error validating move');
      }
    });
  }

  private handleCorrectMove(san: string): void {
    this.trainingService.recordMove(true);
    this.feedback.set('Correct! ✓');
    this.showHint.set(false);

    const nextMove = this.expectedMoves().find(m => m.san === san);
    if (nextMove) {
      setTimeout(() => {
        this.executeMove(nextMove);
      }, 500);
    }
  }

  private handleIncorrectMove(feedbackText: string): void {
    this.trainingService.recordMove(false);
    this.feedback.set(feedbackText);

    const mode = this.mode();
    if (mode === TrainingMode.DRILL) {
      // Reset on error in drill mode
      setTimeout(() => {
        this.feedback.set('Incorrect in drill mode! Resetting line...');
        setTimeout(() => {
          this.resetLine();
        }, 1000);
      }, 1500);
    }
  }

  handleIllegalMove(): void {
    this.feedback.set('❌ Illegal move! That move is not allowed in this position.');

    const mode = this.mode();

    // In drill mode, illegal moves reset the line
    if (mode === TrainingMode.DRILL) {
      this.trainingService.recordMove(false);
      setTimeout(() => {
        this.feedback.set('Illegal move in drill mode! Line reset.');
        setTimeout(() => {
          this.resetLine();
        }, 1000);
      }, 1500);
    } else {
      // In other modes, just show feedback
      setTimeout(() => {
        if (this.feedback().includes('Illegal move')) {
          this.feedback.set('');
        }
      }, 2500);
    }
  }

  private executeMove(move: MoveWithPosition): void {
    this.moveHistory.update(history => [...history, move.san]);
    this.currentPosition.set(move.toPosition);
    this.trainingService.currentPosition.set(move.toPosition);
    this.loadExpectedMoves(move.toPosition.id);
    this.checkPlayerTurn();
  }

  resetLine(): void {
    this.moveHistory.set([]);
    this.feedback.set('Line reset. Starting from the beginning...');
    this.showHint.set(false);

    setTimeout(() => {
      this.startTraining();
    }, 500);
  }

  private completeSession(): void {
    this.trainingService.completeSession().subscribe({
      next: () => {
        this.router.navigate(['/training/summary']);
      },
      error: (error) => {
        console.error('Failed to complete session:', error);
        this.feedback.set('Error completing session');
      }
    });
  }

  requestHint(): void {
    if (this.mode() === TrainingMode.DRILL) {
      this.feedback.set('No hints in drill mode!');
      setTimeout(() => {
        if (this.feedback().includes('No hints')) {
          this.feedback.set('');
        }
      }, 2000);
      return;
    }

    const mainMove = this.expectedMoves().find(m => m.isMainMove);
    if (mainMove) {
      this.showHint.set(true);
      this.feedback.set(`💡 Hint: Try ${mainMove.san}`);

      if (mainMove.comment) {
        setTimeout(() => {
          this.feedback.set(`💡 Hint: Try ${mainMove.san} - ${mainMove.comment}`);
        }, 500);
      }
    } else if (this.expectedMoves().length > 0) {
      this.feedback.set(`💡 Hint: Try ${this.expectedMoves()[0].san}`);
    } else {
      this.feedback.set('No moves available from this position.');
    }
  }

  showNextMove(): void {
    const moves = this.expectedMoves();

    if (moves.length === 0) {
      this.feedback.set('No moves available from this position.');
      return;
    }

    // Show the main line move
    const mainMove = moves.find(m => m.isMainMove) || moves[0];

    if (this.mode() === TrainingMode.LEARN) {
      // In learn mode, automatically make the move
      this.feedback.set(`📖 Next move: ${mainMove.san}`);

      if (mainMove.comment) {
        this.feedback.set(`📖 Next move: ${mainMove.san} - ${mainMove.comment}`);
      }

      setTimeout(() => {
        this.executeMove(mainMove);
      }, 1500);
    } else {
      // In other modes, just show hint
      this.feedback.set(`📖 Next move is: ${mainMove.san}`);
      this.showHint.set(true);

      if (mainMove.comment) {
        setTimeout(() => {
          this.feedback.set(`📖 Next move is: ${mainMove.san} - ${mainMove.comment}`);
        }, 500);
      }
    }
  }

  exitSession(): void {
    const mode = this.mode();
    const accuracy = this.trainingService.accuracy();

    let message = 'Are you sure you want to exit?';

    if (this.trainingService.totalMoves() > 0) {
      message = `Are you sure you want to exit? Your progress will be saved.\nAccuracy: ${accuracy.toFixed(0)}%`;
    }

    if (confirm(message)) {
      if (this.trainingService.totalMoves() > 0) {
        this.trainingService.completeSession().subscribe({
          next: () => {
            this.router.navigate(['/openings']);
          },
          error: (error) => {
            console.error('Failed to save session:', error);
            this.router.navigate(['/openings']);
          }
        });
      } else {
        this.trainingService.resetSession();
        this.router.navigate(['/openings']);
      }
    }
  }
}
