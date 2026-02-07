import {
  Component,
  Input,
  Output,
  EventEmitter,
  HostListener,
  HostBinding
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Piece, Square } from '@/domain/models/chess.model';

@Component({
  selector: 'app-chess-piece',
  imports: [CommonModule],
  templateUrl: './chess-piece.component.html',
  styleUrl: './chess-piece.component.css'
})
export class ChessPieceComponent {
  @Input() piece!: Piece;
  @Input() square!: Square;
  @Input() draggable = true;

  @Output() dragStart = new EventEmitter<Square>();
  @Output() drop = new EventEmitter<{ from: Square; to: Square }>();

  @HostBinding('class.dragging') isDragging = false;

  private dragStartSquare?: Square;

  @HostListener('dragstart', ['$event'])
  onDragStart(event: DragEvent): void {
    if (!this.draggable) {
      event.preventDefault();
      return;
    }

    this.isDragging = true;
    this.dragStartSquare = this.square;
    this.dragStart.emit(this.square);

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', JSON.stringify(this.square));
    }
  }

  @HostListener('dragend')
  onDragEnd(): void {
    this.isDragging = false;
  }

  getPieceSvg(): string {
    const color = this.piece.color === 'w' ? 'white' : 'black';
    const type = this.piece.type;
    return `/assets/pieces/${color}-${type}.png`;
  }

  getPieceSymbol(): string {
    const symbols: Record<string, string> = {
      'wp': '♙', 'wn': '♘', 'wb': '♗', 'wr': '♖', 'wq': '♕', 'wk': '♔',
      'bp': '♟', 'bn': '♞', 'bb': '♝', 'br': '♜', 'bq': '♛', 'bk': '♚'
    };
    return symbols[this.piece.color + this.piece.type] || '';
  }
}
