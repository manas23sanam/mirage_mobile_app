// src/ai/logic/repCounter.ts
import { Phase, ExerciseRule } from '../analytics/exerciseRules';

export class RepCounter {
  private currentState: Phase = 'START';
  private repCount = 0;

  public processAngles(rule: ExerciseRule, angles: Record<string, number>) {
    // Finite State Machine for tracking rep phases
    if (this.currentState === 'START' && !rule.stages.isStart(angles) && !rule.stages.isBottom(angles)) {
      this.currentState = 'ECCENTRIC';
    } 
    else if (this.currentState === 'ECCENTRIC' && rule.stages.isBottom(angles)) {
      this.currentState = 'BOTTOM';
    } 
    else if (this.currentState === 'BOTTOM' && !rule.stages.isBottom(angles) && !rule.stages.isStart(angles)) {
      this.currentState = 'CONCENTRIC';
    } 
    else if (this.currentState === 'CONCENTRIC' && rule.stages.isStart(angles)) {
      this.currentState = 'START';
      // Only increment when a full valid cycle has completed
      this.repCount++;
    }
    
    // Safety reset if form completely breaks or user stands up early
    if (this.currentState !== 'START' && rule.stages.isStart(angles)) {
      this.currentState = 'START';
    }

    return {
      phase: this.currentState,
      reps: this.repCount
    };
  }

  public getReps() {
    return this.repCount;
  }

  public reset() {
    this.repCount = 0;
    this.currentState = 'START';
  }
}
