import {Line} from '@/domain/models/opening.model';

export interface TrainingSession {
  id?: number;
  userId: string;
  lineId: number;
  mode: TrainingMode;
  correctMoves: number;
  totalMoves: number;
  durationMs: number;
  completedAt?: Date;
  createdAt: Date;
}

export enum TrainingMode {
  LEARN = 'LEARN',
  PRACTICE = 'PRACTICE',
  DRILL = 'DRILL',
  TIME = 'TIME',
  PUZZLE = 'PUZZLE',
  ARENA = 'ARENA'
}

export interface LineProgress {
  id: number;
  userId: string;
  line: Line;
  strength: number;
  reviewCount: number;
  nextReview: Date;
  lastTrained?: Date;
}

export enum StrictnessLevel {
  EXACT = 'EXACT',
  TRANSPOSITION = 'TRANSPOSITION',
  ENGINE_EQUIVALENT = 'ENGINE_EQUIVALENT'
}

export interface MoveValidationResult {
  valid: boolean;
  isCorrect: boolean;
  expectedMove?: string;
  expectedMoves?: string[];
  alternativeMoves?: string[];
  feedback: string;
  strictnessLevel?: StrictnessLevel;
  evaluationDifference?: number;
}

export interface TrainingStats {
  totalSessions: number;
  averageAccuracy: number;
  totalMoves: number;
  totalTimeMs: number;
  linesMastered: number;
  linesLearning: number;
  currentStreak: number;
  longestStreak: number;
}

export interface SessionResult {
  accuracy: number;
  correctMoves: number;
  totalMoves: number;
  durationMs: number;
  mode: TrainingMode;
  strengthGain: number;
  newStrength: number;
  nextReview: Date;
}
