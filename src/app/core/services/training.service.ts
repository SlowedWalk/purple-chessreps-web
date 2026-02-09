import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {Observable, BehaviorSubject, tap} from 'rxjs';
import {
  TrainingSession,
  TrainingMode,
  LineProgress,
  StrictnessLevel,
  MoveValidationResult
} from '@/domain/models/training.model';
import { Line } from '@/domain/models/opening.model';
import { Position, MoveWithPosition } from '@/domain/models/position.model';

@Injectable({
  providedIn: 'root'
})
export class TrainingService {

  private readonly apiUrl = 'http://localhost:5000/api/training';

  currentSession = signal<TrainingSession | null>(null);
  currentLine = signal<Line | null>(null);
  currentPosition = signal<Position | null>(null);
  moveHistory = signal<string[]>([]);

  // Training state
  strictnessLevel = signal<StrictnessLevel>(StrictnessLevel.EXACT);
  hintsEnabled = signal(true);
  showEvaluation = signal(false);

  // Statistics
  correctMoves = signal(0);
  totalMoves = signal(0);
  startTime = signal<number>(0);

  accuracy = computed(() => {
    const total = this.totalMoves();
    return total === 0 ? 0 : (this.correctMoves() / total) * 100;
  });

  constructor(private http: HttpClient) {}

  startSession(lineId: number, mode: TrainingMode, userId: string = 'default'): Observable<TrainingSession> {
    const session: Partial<TrainingSession> = {
      userId,
      lineId,
      mode,
      correctMoves: 0,
      totalMoves: 0,
      durationMs: 0,
      createdAt: new Date()
    };

    return this.http.post<TrainingSession>(`${this.apiUrl}/sessions`, session).pipe(
      tap(session => {
        this.currentSession.set(session);
        this.correctMoves.set(0);
        this.totalMoves.set(0);
        this.startTime.set(Date.now());
        this.moveHistory.set([]);
      })
    );
  }

  validateMove(
    move: string,
    expectedMoves: MoveWithPosition[],
    currentFen: string
  ): Observable<MoveValidationResult> {
    const payload = {
      move,
      expectedMoves: expectedMoves.map(m => m.san),
      currentFen,
      strictnessLevel: this.strictnessLevel()
    };

    return this.http.post<MoveValidationResult>(`${this.apiUrl}/validate-move`, payload);
  }

  recordMove(correct: boolean): void {
    this.totalMoves.update(v => v + 1);
    if (correct) {
      this.correctMoves.update(v => v + 1);
    }

    // Update session on backend
    const session = this.currentSession();
    if (session && session.id) {
      this.http.patch(`${this.apiUrl}/sessions/${session.id}/move`, { correct })
        .subscribe();
    }
  }

  completeSession(): Observable<TrainingSession> {
    const session = this.currentSession();
    if (!session || !session.id) {
      throw new Error('No active session');
    }

    const durationMs = Date.now() - this.startTime();
    const update = {
      correctMoves: this.correctMoves(),
      totalMoves: this.totalMoves(),
      durationMs,
      completedAt: new Date()
    };

    return this.http.patch<TrainingSession>(
      `${this.apiUrl}/sessions/${session.id}/complete`,
      update
    );
  }

  getLineProgress(lineId: number, userId: string = 'default'): Observable<LineProgress> {
    return this.http.get<LineProgress>(`${this.apiUrl}/progress/${userId}/lines/${lineId}`);
  }

  getDueLines(userId: string = 'default'): Observable<LineProgress[]> {
    return this.http.get<LineProgress[]>(`${this.apiUrl}/progress/${userId}/due`);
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
