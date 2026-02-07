import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TrainingService } from '@/core/services/training.service';
import { OpeningService } from '@/core/services/opening.service';
import { LineProgress } from '@/domain/models/training.model';
import {OpeningService2} from '@/service/opening.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {

  dueLines = signal<LineProgress[]>([]);
  recentSessions = signal<any[]>([]);
  stats = signal({
    totalLines: 0,
    mastered: 0,
    learning: 0,
    dueToday: 0
  });

  constructor(
    private trainingService: TrainingService,
    private openingService: OpeningService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.trainingService.getDueLines().subscribe({
      next: (lines) => {
        this.dueLines.set(lines);
        this.updateStats(lines);
      },
      error: (error) => {
        console.error('Failed to load due lines:', error);
      }
    });
  }

  private updateStats(lines: LineProgress[]): void {
    this.stats.set({
      totalLines: lines.length,
      mastered: lines.filter(l => l.strength >= 0.9).length,
      learning: lines.filter(l => l.strength < 0.9 && l.strength > 0).length,
      dueToday: lines.filter(l => new Date(l.nextReview) <= new Date()).length
    });
  }

  startReview(lineId: number): void {
    this.router.navigate(['/training', lineId], {
      queryParams: { mode: 'PRACTICE' }
    });
  }

  navigateToOpenings(): void {
    this.router.navigate(['/openings']);
  }

  getStrengthPercentage(strength: number): number {
    return Math.round(strength * 100);
  }

  getStrengthColor(strength: number): string {
    if (strength >= 0.9) return 'bg-green-500';
    if (strength >= 0.7) return 'bg-blue-500';
    if (strength >= 0.5) return 'bg-yellow-500';
    return 'bg-red-500';
  }

  formatDate(date: Date): string {
    const now = new Date();
    const reviewDate = new Date(date);
    const diffTime = reviewDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'Overdue';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `In ${diffDays} days`;
  }
}
