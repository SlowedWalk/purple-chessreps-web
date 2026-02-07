import { Component, Input, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-evaluation-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="evaluation-bar-container">
      <div class="flex items-center justify-between mb-2">
        <span class="text-sm font-medium text-gray-700">Evaluation</span>
        <span class="text-sm font-mono font-bold" [ngClass]="evaluationColorClass()">
          {{ formattedEvaluation() }}
        </span>
      </div>

      <div class="relative h-6 bg-gray-800 rounded-lg overflow-hidden shadow-inner">
        <div
          class="absolute top-0 left-0 h-full bg-white transition-all duration-500 ease-out"
          [style.width.%]="whitePercentage()">
        </div>

        <div class="absolute inset-0 flex items-center justify-center">
          <div class="w-0.5 h-full bg-gray-900 opacity-50"></div>
        </div>
      </div>

      <div class="flex justify-between mt-1 text-xs text-gray-500">
        <span>Black</span>
        <span>White</span>
      </div>
    </div>
  `,
  styles: [`
    .evaluation-bar-container {
      width: 100%;
    }
  `]
})
export class EvaluationBarComponent {
  @Input() set evaluation(value: number) {
    this._evaluation.set(value);
  }

  private _evaluation = signal(0);

  whitePercentage = computed(() => {
    const eval_ = this._evaluation();
    // Convert centipawn evaluation to percentage
    // +3.0 = 75%, 0.0 = 50%, -3.0 = 25%
    const normalized = Math.max(-10, Math.min(10, eval_));
    return 50 + (normalized / 10) * 40;
  });

  formattedEvaluation = computed(() => {
    const eval_ = this._evaluation();
    if (eval_ > 900) return 'M+';
    if (eval_ < -900) return 'M-';
    return eval_ >= 0 ? `+${eval_.toFixed(2)}` : eval_.toFixed(2);
  });

  evaluationColorClass = computed(() => {
    const eval_ = this._evaluation();
    if (eval_ > 1) return 'text-white';
    if (eval_ < -1) return 'text-gray-900';
    return 'text-gray-600';
  });
}
