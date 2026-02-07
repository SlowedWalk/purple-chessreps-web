import { Injectable, signal, computed } from '@angular/core';
import { Observable, of, delay, throwError } from 'rxjs';
import {
  TrainingSession,
  TrainingMode,
  LineProgress,
  StrictnessLevel,
  MoveValidationResult
} from '@/domain/models/training.model';
import { Line } from '@/domain/models/opening.model';
import { MoveWithPosition, Position } from '@/domain/models/position.model';

@Injectable({
  providedIn: 'root'
})
export class MockTrainingService {

  currentSession = signal<TrainingSession | null>(null);
  currentLine = signal<Line | null>(null);
  currentPosition = signal<Position | null>(null);
  moveHistory = signal<string[]>([]);

  strictnessLevel = signal<StrictnessLevel>(StrictnessLevel.EXACT);
  hintsEnabled = signal(true);
  showEvaluation = signal(false);

  correctMoves = signal(0);
  totalMoves = signal(0);
  startTime = signal<number>(0);

  accuracy = computed(() => {
    const total = this.totalMoves();
    return total === 0 ? 0 : (this.correctMoves() / total) * 100;
  });

  // Mock data storage
  private sessions: TrainingSession[] = [];
  private sessionIdCounter = 1;
  private progressData: Map<string, LineProgress> = new Map();

  constructor() {
    this.initializeMockData();
  }

  private initializeMockData(): void {
    // Initialize progress for Ruy Lopez lines
    const ruyLopezLines = [1, 2, 3, 4, 5]; // Line IDs for Ruy Lopez

    ruyLopezLines.forEach(lineId => {
      const progress: LineProgress = {
        id: lineId,
        userId: 'default',
        // lineId: lineId,
        line: this.getMockLineInfo(lineId),
        strength: Math.random() * 0.8, // Random strength 0-80%
        reviewCount: Math.floor(Math.random() * 10),
        nextReview: this.getRandomFutureDate(),
        lastTrained: this.getRandomPastDate()
      };

      this.progressData.set(`default-${lineId}`, progress);
    });
  }

  private getMockLineInfo(lineId: number): any {
    const lineData: Record<number, any> = {
      1: {
        id: 1,
        name: 'Main Line with d3',
        variation: {
          id: 1,
          name: 'Morphy Defense - Closed',
          opening: {
            id: 1,
            name: 'Ruy Lopez'
          }
        }
      },
      2: {
        id: 2,
        name: 'Breyer Defense',
        variation: {
          id: 1,
          name: 'Morphy Defense - Closed',
          opening: {
            id: 1,
            name: 'Ruy Lopez'
          }
        }
      },
      3: {
        id: 3,
        name: 'Main Exchange Line',
        variation: {
          id: 2,
          name: 'Exchange Variation',
          opening: {
            id: 1,
            name: 'Ruy Lopez'
          }
        }
      },
      4: {
        id: 4,
        name: 'Berlin Endgame',
        variation: {
          id: 3,
          name: 'Berlin Defense',
          opening: {
            id: 1,
            name: 'Ruy Lopez'
          }
        }
      },
      5: {
        id: 5,
        name: 'Marshall Gambit Main Line',
        variation: {
          id: 4,
          name: 'Marshall Attack',
          opening: {
            id: 1,
            name: 'Ruy Lopez'
          }
        }
      }
    };

    return lineData[lineId] || lineData[1];
  }

  private getRandomFutureDate(): Date {
    const now = new Date();
    const daysAhead = Math.floor(Math.random() * 7);
    now.setDate(now.getDate() + daysAhead);
    return now;
  }

  private getRandomPastDate(): Date {
    const now = new Date();
    const daysAgo = Math.floor(Math.random() * 14) + 1;
    now.setDate(now.getDate() - daysAgo);
    return now;
  }

  startSession(lineId: number, mode: TrainingMode, userId: string = 'default'): Observable<TrainingSession> {
    // Only allow Ruy Lopez lines (1-5)
    if (lineId < 1 || lineId > 5) {
      return throwError(() => new Error('Only Ruy Lopez lines are available in mock mode'));
    }

    const session: TrainingSession = {
      id: this.sessionIdCounter++,
      userId,
      lineId,
      mode,
      correctMoves: 0,
      totalMoves: 0,
      durationMs: 0,
      createdAt: new Date()
    };

    this.sessions.push(session);
    this.currentSession.set(session);
    this.correctMoves.set(0);
    this.totalMoves.set(0);
    this.startTime.set(Date.now());
    this.moveHistory.set([]);

    return of(session).pipe(delay(300));
  }

  validateMove(
    move: string,
    expectedMoves: MoveWithPosition[],
    currentFen: string
  ): Observable<MoveValidationResult> {

    const expectedSans = expectedMoves.map(m => m.san);
    const isCorrect = expectedSans.includes(move);
    const mainMove = expectedMoves.find(m => m.isMainMove);

    let result: MoveValidationResult;

    if (isCorrect) {
      result = {
        valid: true,
        isCorrect: true,
        expectedMove: move,
        expectedMoves: expectedSans,
        alternativeMoves: [],
        feedback: 'Correct! ✓',
        strictnessLevel: this.strictnessLevel()
      };
    } else {
      const mainMoveSan = mainMove ? mainMove.san : expectedSans[0];
      result = {
        valid: true,
        isCorrect: false,
        expectedMove: mainMoveSan,
        expectedMoves: expectedSans,
        alternativeMoves: [],
        feedback: `Incorrect. The correct move is: ${mainMoveSan}`,
        strictnessLevel: this.strictnessLevel()
      };
    }

    return of(result).pipe(delay(200));
  }

  recordMove(correct: boolean): void {
    this.totalMoves.update(v => v + 1);
    if (correct) {
      this.correctMoves.update(v => v + 1);
    }

    // Update session in storage
    const session = this.currentSession();
    if (session && session.id) {
      const stored = this.sessions.find(s => s.id === session.id);
      if (stored) {
        stored.correctMoves = this.correctMoves();
        stored.totalMoves = this.totalMoves();
      }
    }
  }

  completeSession(): Observable<TrainingSession> {
    const session = this.currentSession();
    if (!session || !session.id) {
      return throwError(() => new Error('No active session'));
    }

    const durationMs = Date.now() - this.startTime();
    const stored = this.sessions.find(s => s.id === session.id);

    if (stored) {
      stored.correctMoves = this.correctMoves();
      stored.totalMoves = this.totalMoves();
      stored.durationMs = durationMs;
      stored.completedAt = new Date();

      // Update line progress
      this.updateProgress(stored);

      return of(stored).pipe(delay(300));
    }

    return throwError(() => new Error('Session not found'));
  }

  private updateProgress(session: TrainingSession): void {
    const key = `${session.userId}-${session.lineId}`;
    const progress = this.progressData.get(key);

    if (progress) {
      const accuracy = session.totalMoves > 0
        ? session.correctMoves / session.totalMoves
        : 0;

      // Update strength (simple model)
      progress.strength = Math.min(1.0, progress.strength + (accuracy * 0.1));
      progress.reviewCount++;
      progress.lastTrained = new Date();

      // Calculate next review (SM-2 simplified)
      const daysToAdd = accuracy >= 0.8 ? 3 : accuracy >= 0.6 ? 1 : 0;
      const nextReview = new Date();
      nextReview.setDate(nextReview.getDate() + daysToAdd);
      progress.nextReview = nextReview;
    }
  }

  getLineProgress(lineId: number, userId: string = 'default'): Observable<LineProgress> {
    const key = `${userId}-${lineId}`;
    const progress = this.progressData.get(key);

    if (progress) {
      return of(progress).pipe(delay(200));
    }

    // Create new progress if not found
    const newProgress: LineProgress = {
      id: lineId,
      userId,
      // lineId,
      line: this.getMockLineInfo(lineId),
      strength: 0,
      reviewCount: 0,
      nextReview: new Date(),
      lastTrained: undefined
    };

    this.progressData.set(key, newProgress);
    return of(newProgress).pipe(delay(200));
  }

  getDueLines(userId: string = 'default'): Observable<LineProgress[]> {
    const now = new Date();
    const dueLines: LineProgress[] = [];

    this.progressData.forEach((progress, key) => {
      if (key.startsWith(userId) && progress.nextReview <= now) {
        dueLines.push(progress);
      }
    });

    // Sort by next review date
    dueLines.sort((a, b) => a.nextReview.getTime() - b.nextReview.getTime());

    return of(dueLines).pipe(delay(300));
  }

  resetSession(): void {
    this.currentSession.set(null);
    this.currentLine.set(null);
    this.currentPosition.set(null);
    this.moveHistory.set([]);
    this.correctMoves.set(0);
    this.totalMoves.set(0);
    this.startTime.set(0);
  }
}
