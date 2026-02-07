import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TrainingService } from '@/core/services/training.service';

@Component({
  selector: 'app-session-summary',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="summary-container min-h-screen bg-linear-to-br from-gray-50 to-gray-100 p-6 flex items-center justify-center">
      <div class="card max-w-2xl w-full text-center">

        <!-- Success Icon -->
        <div class="mb-6">
          <svg class="w-24 h-24 mx-auto text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>

        <h1 class="text-3xl font-bold text-gray-900 mb-2">Session Complete!</h1>
        <p class="text-gray-600 mb-8">Great job on your training session</p>

        <!-- Stats -->
        <div class="grid grid-cols-3 gap-6 mb-8">
          <div class="p-4 bg-gray-50 rounded-lg">
            <div class="text-3xl font-bold text-primary-600 mb-1">
              {{ trainingService.accuracy() | number:'1.0-0' }}%
            </div>
            <div class="text-sm text-gray-600">Accuracy</div>
          </div>

          <div class="p-4 bg-gray-50 rounded-lg">
            <div class="text-3xl font-bold text-green-600 mb-1">
              {{ trainingService.correctMoves() }}
            </div>
            <div class="text-sm text-gray-600">Correct Moves</div>
          </div>

          <div class="p-4 bg-gray-50 rounded-lg">
            <div class="text-3xl font-bold text-blue-600 mb-1">
              {{ formatDuration() }}
            </div>
            <div class="text-sm text-gray-600">Duration</div>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex flex-col sm:flex-row gap-3">
          <button
            (click)="reviewAgain()"
            class="flex-1 btn-primary">
            Review Again
          </button>
          <button
            (click)="backToDashboard()"
            class="flex-1 btn-secondary">
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .summary-container {
      animation: fadeIn 0.5s ease-out;
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `]
})
export class SessionSummaryComponent implements OnInit {

  constructor(
    public trainingService: TrainingService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Ensure there's a completed session
    if (!this.trainingService.currentSession()) {
      this.router.navigate(['/dashboard']);
    }
  }

  formatDuration(): string {
    const ms = Date.now() - this.trainingService.startTime();
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes === 0) {
      return `${remainingSeconds}s`;
    }
    return `${minutes}m ${remainingSeconds}s`;
  }

  reviewAgain(): void {
    const session = this.trainingService.currentSession();
    if (session) {
      this.trainingService.resetSession();
      this.router.navigate(['/training', session.lineId], {
        queryParams: { mode: session.mode }
      });
    }
  }

  backToDashboard(): void {
    this.trainingService.resetSession();
    this.router.navigate(['/dashboard']);
  }
}
