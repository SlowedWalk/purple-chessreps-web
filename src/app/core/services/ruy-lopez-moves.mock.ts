import { Position, MoveWithPosition } from '@/domain/models/position.model';

export class RuyLopezMovesMock {

  private static readonly positions: Map<string, Position> = new Map([
    // Starting position
    ['start', {
      id: 1,
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      sideToMove: 'WHITE',
      comment: 'Starting position',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 1.e4
    ['e4', {
      id: 2,
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
      sideToMove: 'BLACK',
      comment: 'King\'s pawn opening',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 1...e5
    ['e4e5', {
      id: 3,
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2',
      sideToMove: 'WHITE',
      comment: 'Symmetrical center',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 2.Nf3
    ['e4e5Nf3', {
      id: 4,
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
      sideToMove: 'BLACK',
      comment: 'Developing the knight and attacking e5',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 2...Nc6
    ['e4e5Nf3Nc6', {
      id: 5,
      fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
      sideToMove: 'WHITE',
      comment: 'Black defends e5',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 3.Bb5 (Ruy Lopez!)
    ['bb5', {
      id: 6,
      fen: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
      sideToMove: 'BLACK',
      comment: 'The Ruy Lopez! White attacks the defender of e5',
      evaluation: 0.3,
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 3...a6
    ['bb5a6', {
      id: 7,
      fen: 'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4',
      sideToMove: 'WHITE',
      comment: 'The Morphy Defense, asking the bishop where it wants to go',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 4.Ba4
    ['ba4', {
      id: 8,
      fen: 'r1bqkbnr/1ppp1ppp/p1n5/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 1 4',
      sideToMove: 'BLACK',
      comment: 'Maintaining the pin on the knight',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 4...Nf6
    ['ba4nf6', {
      id: 9,
      fen: 'r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 5',
      sideToMove: 'WHITE',
      comment: 'Black develops and attacks e4',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 5.O-O
    ['castle', {
      id: 10,
      fen: 'r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 3 5',
      sideToMove: 'BLACK',
      comment: 'White castles kingside for safety',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 5...Be7
    ['be7', {
      id: 11,
      fen: 'r1bqk2r/1pppbppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 4 6',
      sideToMove: 'WHITE',
      comment: 'Black develops the bishop',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 6.Re1
    ['re1', {
      id: 12,
      fen: 'r1bqk2r/1pppbppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQR1K1 b kq - 5 6',
      sideToMove: 'BLACK',
      comment: 'Supporting e4 and preparing d4',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 6...b5
    ['b5', {
      id: 13,
      fen: 'r1bqk2r/2ppbppp/p1n2n2/1p2p3/B3P3/5N2/PPPP1PPP/RNBQR1K1 w kq b6 0 7',
      sideToMove: 'WHITE',
      comment: 'Black gains space on the queenside',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 7.Bb3
    ['bb3', {
      id: 14,
      fen: 'r1bqk2r/2ppbppp/p1n2n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 b kq - 1 7',
      sideToMove: 'BLACK',
      comment: 'Bishop retreats to a safe square',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 7...O-O
    ['blackcastle', {
      id: 15,
      fen: 'r1bq1rk1/2ppbppp/p1n2n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 w - - 2 8',
      sideToMove: 'WHITE',
      comment: 'Black castles kingside',
      outgoingMoves: [],
      incomingMoves: []
    }],

    // After 8.d3
    ['d3', {
      id: 16,
      fen: 'r1bq1rk1/2ppbppp/p1n2n2/1p2p3/4P3/1B1P1N2/PPP2PPP/RNBQR1K1 b - - 0 8',
      sideToMove: 'BLACK',
      comment: 'Solid center, preparing c3 and d4. This is the Closed Ruy Lopez',
      evaluation: 0.4,
      outgoingMoves: [],
      incomingMoves: []
    }]
  ]);

  static getMoves(positionKey: string): MoveWithPosition[] {
    const moves: Record<string, MoveWithPosition[]> = {
      'start': [
        {
          id: 1,
          fromPositionId: 1,
          toPositionId: 2,
          san: 'e4',
          uci: 'e2e4',
          isMainMove: true,
          comment: 'Best by test. Opens lines for pieces.',
          toPosition: this.positions.get('e4')!
        }
      ],

      'e4': [
        {
          id: 2,
          fromPositionId: 2,
          toPositionId: 3,
          san: 'e5',
          uci: 'e7e5',
          isMainMove: true,
          comment: 'Symmetrical and principled',
          toPosition: this.positions.get('e4e5')!
        }
      ],

      'e4e5': [
        {
          id: 3,
          fromPositionId: 3,
          toPositionId: 4,
          san: 'Nf3',
          uci: 'g1f3',
          isMainMove: true,
          comment: 'Develops and attacks e5',
          toPosition: this.positions.get('e4e5Nf3')!
        }
      ],

      'e4e5Nf3': [
        {
          id: 4,
          fromPositionId: 4,
          toPositionId: 5,
          san: 'Nc6',
          uci: 'b8c6',
          isMainMove: true,
          comment: 'Defends e5 and develops',
          toPosition: this.positions.get('e4e5Nf3Nc6')!
        }
      ],

      'e4e5Nf3Nc6': [
        {
          id: 5,
          fromPositionId: 5,
          toPositionId: 6,
          san: 'Bb5',
          uci: 'f1b5',
          isMainMove: true,
          comment: 'The Ruy Lopez! Attacks the defender of e5',
          toPosition: this.positions.get('bb5')!
        }
      ],

      'bb5': [
        {
          id: 6,
          fromPositionId: 6,
          toPositionId: 7,
          san: 'a6',
          uci: 'a7a6',
          isMainMove: true,
          comment: 'The Morphy Defense',
          toPosition: this.positions.get('bb5a6')!
        }
      ],

      'bb5a6': [
        {
          id: 7,
          fromPositionId: 7,
          toPositionId: 8,
          san: 'Ba4',
          uci: 'b5a4',
          isMainMove: true,
          comment: 'Maintaining pressure',
          toPosition: this.positions.get('ba4')!
        }
      ],

      'ba4': [
        {
          id: 8,
          fromPositionId: 8,
          toPositionId: 9,
          san: 'Nf6',
          uci: 'g8f6',
          isMainMove: true,
          comment: 'Attacking e4',
          toPosition: this.positions.get('ba4nf6')!
        }
      ],

      'ba4nf6': [
        {
          id: 9,
          fromPositionId: 9,
          toPositionId: 10,
          san: 'O-O',
          uci: 'e1g1',
          isMainMove: true,
          comment: 'King safety first',
          toPosition: this.positions.get('castle')!
        }
      ],

      'castle': [
        {
          id: 10,
          fromPositionId: 10,
          toPositionId: 11,
          san: 'Be7',
          uci: 'f8e7',
          isMainMove: true,
          comment: 'Solid development',
          toPosition: this.positions.get('be7')!
        }
      ],

      'be7': [
        {
          id: 11,
          fromPositionId: 11,
          toPositionId: 12,
          san: 'Re1',
          uci: 'f1e1',
          isMainMove: true,
          comment: 'Supporting e4, preparing d4',
          toPosition: this.positions.get('re1')!
        }
      ],

      're1': [
        {
          id: 12,
          fromPositionId: 12,
          toPositionId: 13,
          san: 'b5',
          uci: 'b7b5',
          isMainMove: true,
          comment: 'Gaining space',
          toPosition: this.positions.get('b5')!
        }
      ],

      'b5': [
        {
          id: 13,
          fromPositionId: 13,
          toPositionId: 14,
          san: 'Bb3',
          uci: 'a4b3',
          isMainMove: true,
          comment: 'Safe square for the bishop',
          toPosition: this.positions.get('bb3')!
        }
      ],

      'bb3': [
        {
          id: 14,
          fromPositionId: 14,
          toPositionId: 15,
          san: 'O-O',
          uci: 'e8g8',
          isMainMove: true,
          comment: 'Black castles',
          toPosition: this.positions.get('blackcastle')!
        }
      ],

      'blackcastle': [
        {
          id: 15,
          fromPositionId: 15,
          toPositionId: 16,
          san: 'd3',
          uci: 'd2d3',
          isMainMove: true,
          comment: 'Closed Ruy Lopez. Solid and strategic.',
          toPosition: this.positions.get('d3')!
        }
      ],

      'd3': []
    };

    return moves[positionKey] || [];
  }

  static getPosition(key: string): Position | undefined {
    return this.positions.get(key);
  }

  static getPositionByFen(fen: string): Position | undefined {
    for (const [key, position] of this.positions) {
      if (position.fen === fen) {
        return position;
      }
    }
    return undefined;
  }
}
