import {Component, OnInit, signal, computed, inject} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { OpeningService } from '@/core/services/opening.service';
import {Opening, Variation, Line } from '@/domain/models/opening.model';
import {MessageService} from 'primeng/api';
import {Toast} from 'primeng/toast';

@Component({
  selector: 'app-opening-selector',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, Toast],
  templateUrl: './opening-selector.component.html',
  styleUrls: ['./opening-selector.component.css'],
  providers: [MessageService]
})
export class OpeningSelectorComponent implements OnInit {
  private openingService = inject(OpeningService);

  openings = this.openingService.openings;
  selectedOpening = signal<Opening | null>(null);
  selectedVariation = signal<Variation | null>(null);

  searchQuery = signal('');
  colorFilter = signal<'ALL' | 'WHITE' | 'BLACK'>('ALL');

  filteredOpenings = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const color = this.colorFilter();

    return this.openings().filter(opening => {
      const matchesSearch = opening.name.toLowerCase().includes(query) ||
        opening.ecoCode?.toLowerCase().includes(query);
      const matchesColor = color === 'ALL' || opening.color === color;
      return matchesSearch && matchesColor;
    });
  });

  constructor(
    private router: Router,
    private messageService: MessageService,
  ) {}

  ngOnInit(): void {
    this.loadOpenings();
  }

  loadOpenings(): void {
    this.openingService.loadOpenings().subscribe();
  }

  selectOpening(opening: Opening): void {
    this.openingService.getOpening(opening.id).subscribe({
      next: result => {
        this.selectedOpening.set(result);
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error',
          summary: 'Oops...',
          detail: 'Something went wrong.' + ' ' + err
        });
      },
      complete: () => {
        this.selectedVariation.set(null);
      }
    });
  }

  selectVariation(variation: Variation): void {
    this.selectedVariation.set(variation);
  }

  startTraining(line: Line, mode: string): void {
    this.router.navigate(['/training', line.id], {
      queryParams: { mode }
    });
  }

  getColorIcon(color: 'WHITE' | 'BLACK'): string {
    return color === 'WHITE' ? '♔' : '♚';
  }

  getDifficultyColor(difficulty: string): string {
    const colors: Record<string, string> = {
      'BEGINNER': 'bg-green-100 text-green-800',
      'INTERMEDIATE': 'bg-blue-100 text-blue-800',
      'ADVANCED': 'bg-purple-100 text-purple-800',
      'EXPERT': 'bg-red-100 text-red-800'
    };
    return colors[difficulty] || 'bg-gray-100 text-gray-800';
  }
}
