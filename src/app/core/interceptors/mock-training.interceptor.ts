import { HttpInterceptorFn, HttpResponse, HttpEvent } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, of, delay, switchMap } from 'rxjs';
import { MockTrainingService } from '../services/training.service.mock';

export const mockTrainingInterceptor: HttpInterceptorFn = (req, next): Observable<HttpEvent<unknown>> => {

  if (!req.url.includes('/api/training')) {
    return next(req);
  }

  const mockTrainingService = inject(MockTrainingService);

  // POST /api/training/sessions
  if (req.url.endsWith('/api/training/sessions') && req.method === 'POST') {
    const body = req.body as any;
    return mockTrainingService.startSession(body.lineId, body.mode, body.userId).pipe(
      switchMap(session => of(new HttpResponse({
        status: 201,
        body: session
      })))
    );
  }

  // PATCH /api/training/sessions/{id}/move
  const moveMatch = req.url.match(/\/api\/training\/sessions\/(\d+)\/move$/);
  if (moveMatch && req.method === 'PATCH') {
    const body = req.body as any;
    mockTrainingService.recordMove(body.correct);
    return of(new HttpResponse({ status: 200 })).pipe(delay(100));
  }

  // PATCH /api/training/sessions/{id}/complete
  const completeMatch = req.url.match(/\/api\/training\/sessions\/(\d+)\/complete$/);
  if (completeMatch && req.method === 'PATCH') {
    return mockTrainingService.completeSession().pipe(
      switchMap(session => of(new HttpResponse({
        status: 200,
        body: session
      })))
    );
  }

  // POST /api/training/validate-move
  if (req.url.endsWith('/api/training/validate-move') && req.method === 'POST') {
    const body = req.body as any;
    return mockTrainingService.validateMove(body.move, body.expectedMoves, body.currentFen).pipe(
      switchMap(result => of(new HttpResponse({
        status: 200,
        body: result
      })))
    );
  }

  // GET /api/training/progress/{userId}/lines/{lineId}
  const progressMatch = req.url.match(/\/api\/training\/progress\/([^/]+)\/lines\/(\d+)$/);
  if (progressMatch && req.method === 'GET') {
    const lineId = parseInt(progressMatch[2]);
    const userId = progressMatch[1];
    return mockTrainingService.getLineProgress(lineId, userId).pipe(
      switchMap(progress => of(new HttpResponse({
        status: 200,
        body: progress
      })))
    );
  }

  // GET /api/training/progress/{userId}/due
  const dueMatch = req.url.match(/\/api\/training\/progress\/([^/]+)\/due$/);
  if (dueMatch && req.method === 'GET') {
    const userId = dueMatch[1];
    return mockTrainingService.getDueLines(userId).pipe(
      switchMap(lines => of(new HttpResponse({
        status: 200,
        body: lines
      })))
    );
  }

  return next(req);
};
