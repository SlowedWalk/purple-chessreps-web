import { Injectable, signal } from '@angular/core';
import { Observable, of, delay } from 'rxjs';
import { Opening, Line, Variation } from '@/domain/models/opening.model';
import { Position, MoveWithPosition } from '@/domain/models/position.model';
import sampleData from '../../../assets/data/openings.json';
import { RuyLopezMovesMock } from './ruy-lopez-moves.mock';

@Injectable({
  providedIn: 'root'
})
export class MockOpeningService {

  openings = signal<Opening[]>(sampleData as unknown as Opening[]);
  selectedOpening = signal<Opening | null>(null);

  loadOpenings(): Observable<Opening[]> {
    // Simulate API delay
    return of(sampleData as unknown as Opening[]).pipe(
      delay(500)
    );
  }

  getOpening(id: number): Observable<Opening> {
    const opening = sampleData.find(o => o.id === id);
    if (!opening) {
      throw new Error(`Opening not found: ${id}`);
    }
    return of(opening as unknown as Opening).pipe(delay(300));
  }

  getLine(lineId: number): Observable<Line> {
    for (const opening of sampleData) {
      for (const variation of opening.variations) {
        const line = variation.lines.find(l => l.id === lineId);
        if (line) {
          return of({
            ...line,
            variation: {
              ...variation,
              opening: opening
            }
          } as any).pipe(delay(300));
        }
      }
    }
    throw new Error(`Line not found: ${lineId}`);
  }

/*
  getLinePositions(lineId: number): Observable<Position[]> {
    // Return sample starting position for demo
    const startingPosition: Position = {
      id: 1,
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      sideToMove: 'WHITE',
      outgoingMoves: [],
      incomingMoves: []
    };

    return of([startingPosition]).pipe(delay(200));
  }

  getMovesFromPosition(positionId: number): Observable<MoveWithPosition[]> {
    // Return sample moves for demo
    const sampleMoves: MoveWithPosition[] = [
      {
        id: 1,
        fromPositionId: 1,
        toPositionId: 2,
        san: 'e4',
        uci: 'e2e4',
        isMainMove: true,
        comment: 'King\'s pawn opening',
        toPosition: {
          id: 2,
          fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
          sideToMove: 'BLACK',
          outgoingMoves: [],
          incomingMoves: []
        }
      }
    ];

    return of(sampleMoves).pipe(delay(200));
  }
*/

  importOpening(file: File): Observable<Opening> {
    // Not implemented for mock
    throw new Error('Import not available in mock mode');
  }

  getMovesFromPosition(positionId: number): Observable<MoveWithPosition[]> {
    // Map position IDs to move sequences
    const positionKeyMap: Record<number, string> = {
      1: 'start',
      2: 'e4',
      3: 'e4e5',
      4: 'e4e5Nf3',
      5: 'e4e5Nf3Nc6',
      6: 'bb5',
      7: 'bb5a6',
      8: 'ba4',
      9: 'ba4nf6',
      10: 'castle',
      11: 'be7',
      12: 're1',
      13: 'b5',
      14: 'bb3',
      15: 'blackcastle',
      16: 'd3'
    };

    const key = positionKeyMap[positionId] || 'start';
    const moves = RuyLopezMovesMock.getMoves(key);

    return of(moves).pipe(delay(200));
  }

  getLinePositions(lineId: number): Observable<Position[]> {
    // Return the full line of positions for Ruy Lopez
    const positions: Position[] = [
      RuyLopezMovesMock.getPosition('start')!,
      RuyLopezMovesMock.getPosition('e4')!,
      RuyLopezMovesMock.getPosition('e4e5')!,
      RuyLopezMovesMock.getPosition('e4e5Nf3')!,
      RuyLopezMovesMock.getPosition('e4e5Nf3Nc6')!,
      RuyLopezMovesMock.getPosition('bb5')!,
      RuyLopezMovesMock.getPosition('bb5a6')!,
      RuyLopezMovesMock.getPosition('ba4')!,
      RuyLopezMovesMock.getPosition('ba4nf6')!,
      RuyLopezMovesMock.getPosition('castle')!,
      RuyLopezMovesMock.getPosition('be7')!,
      RuyLopezMovesMock.getPosition('re1')!,
      RuyLopezMovesMock.getPosition('b5')!,
      RuyLopezMovesMock.getPosition('bb3')!,
      RuyLopezMovesMock.getPosition('blackcastle')!,
      RuyLopezMovesMock.getPosition('d3')!
    ];

    return of(positions.filter(p => p !== undefined)).pipe(delay(200));
  }
}
