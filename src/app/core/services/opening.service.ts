import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import {Opening, Line} from '@/domain/models/opening.model';
import { Position, MoveWithPosition } from '@/domain/models/position.model';

@Injectable({
  providedIn: 'root'
})
export class OpeningService {

  private readonly apiUrl = 'http://localhost:5000/api/openings';

  openings = signal<Opening[]>([]);
  selectedOpening = signal<Opening | null>(null);

  constructor(private http: HttpClient) {}

  loadOpenings() {
    return this.http.get<Opening[]>(this.apiUrl).pipe(
      tap(openings => this.openings.set(openings))
    );
  }

  getOpening(id: number): Observable<Opening> {
    return this.http.get<Opening>(`${this.apiUrl}/${id}`).pipe(
      tap(opening => this.selectedOpening.set(opening))
    );
  }

  getLine(lineId: number): Observable<Line> {
    return this.http.get<Line>(`${this.apiUrl}/lines/${lineId}`);
  }

  getLinePositions(lineId: number): Observable<Position[]> {
    return this.http.get<Position[]>(`${this.apiUrl}/lines/${lineId}/positions`);
  }

  getMovesFromPosition(positionId: number): Observable<MoveWithPosition[]> {
    return this.http.get<MoveWithPosition[]>(`${this.apiUrl}/positions/${positionId}/moves`);
  }

  importOpening(file: File): Observable<Opening> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Opening>(`${this.apiUrl}/import`, formData);
  }
}
