import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of, delay } from 'rxjs';
import sampleOpenings from '../../../assets/data/openings.json';
import {RuyLopezMovesMock} from '@/core/services/ruy-lopez-moves.mock';

export const mockDataInterceptor: HttpInterceptorFn = (req, next) => {
    // Only intercept in development
    if (!req.url.includes('/api/openings')) {
      return next(req);
    }

    // Intercept GET /api/openings
    if (req.url.endsWith('/api/openings') && req.method === 'GET') {
      return of(new HttpResponse({
        status: 200,
        body: sampleOpenings
      })).pipe(delay(500));
    }

// Intercept GET /api/openings/{id}
  const openingMatch = req.url.match(/\/api\/openings\/(\d+)$/);
  if (openingMatch && req.method === 'GET') {
    const id = parseInt(openingMatch[1]);
    const opening = sampleOpenings.find(o => o.id === id);
    if (opening) {
      return of(new HttpResponse({
        status: 200,
        body: opening
      })).pipe(delay(300));
    }
    return of(new HttpResponse({
      status: 404,
      body: { error: 'Opening not found' }
    }));
  }

// Intercept GET /api/openings/lines/{lineId}
  const lineMatch = req.url.match(/\/api\/openings\/lines\/(\d+)$/);
  if (lineMatch && req.method === 'GET') {
    const lineId = parseInt(lineMatch[1]);
    for (const opening of sampleOpenings) {
      for (const variation of opening.variations) {
        const line = variation.lines.find(l => l.id === lineId);
        if (line) {
          return of(new HttpResponse({
            status: 200,
            body: {
              ...line,
              variation: {
                ...variation,
                opening: opening
              }
            }
          })).pipe(delay(300));
        }
      }
    }
    return of(new HttpResponse({
      status: 404,
      body: { error: 'Line not found' }
    }));
  }

  // Intercept GET /api/openings/lines/{lineId}/positions
  const linePositionsMatch = req.url.match(/\/api\/openings\/lines\/(\d+)\/positions$/);
  if (linePositionsMatch && req.method === 'GET') {
    // Import the mock moves data
    const positions = [
      RuyLopezMovesMock.getPosition('start'),
      RuyLopezMovesMock.getPosition('e4'),
      RuyLopezMovesMock.getPosition('e4e5'),
      RuyLopezMovesMock.getPosition('e4e5Nf3'),
      RuyLopezMovesMock.getPosition('e4e5Nf3Nc6'),
      RuyLopezMovesMock.getPosition('bb5'),
      RuyLopezMovesMock.getPosition('bb5a6'),
      RuyLopezMovesMock.getPosition('ba4'),
      RuyLopezMovesMock.getPosition('ba4nf6'),
      RuyLopezMovesMock.getPosition('castle'),
      RuyLopezMovesMock.getPosition('be7'),
      RuyLopezMovesMock.getPosition('re1'),
      RuyLopezMovesMock.getPosition('b5'),
      RuyLopezMovesMock.getPosition('bb3'),
      RuyLopezMovesMock.getPosition('blackcastle'),
      RuyLopezMovesMock.getPosition('d3')
    ].filter(p => p !== undefined);

    return of(new HttpResponse({
      status: 200,
      body: positions
    })).pipe(delay(200));
  }

  // Intercept GET /api/openings/positions/{positionId}/moves
  const movesMatch = req.url.match(/\/api\/openings\/positions\/(\d+)\/moves$/);
  if (movesMatch && req.method === 'GET') {
    const positionId = parseInt(movesMatch[1]);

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

    return of(new HttpResponse({
      status: 200,
      body: moves
    })).pipe(delay(200));
  }

  // Pass through other requests
  return next(req);
};
