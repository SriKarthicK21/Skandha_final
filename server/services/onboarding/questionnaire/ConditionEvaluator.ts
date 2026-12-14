// ============================================================================
// SKANDA TENANT ONBOARDING: CONDITION EVALUATOR & GRAPH VALIDATOR (ONB-3 / ONB-4)
// Path: server/services/onboarding/questionnaire/ConditionEvaluator.ts
//
// Pure deterministic condition evaluator implementing Kleene Three-Valued Logic
// (TRUE, FALSE, UNKNOWN), onUnknown directives, branch retention/restoration,
// and cycle/depth/budget guards.
// ============================================================================

import type {
  QuestionCondition,
  SimpleCondition,
  CompoundCondition,
  UnaryCondition,
  QuestionDefinition,
  TriLogicValue,
  ApplicabilityState,
  StoredAnswer,
} from './types.js';

export class ConditionGraphError extends Error {
  constructor(message: string) {
    super(`[ConditionGraphError] ${message}`);
    this.name = 'ConditionGraphError';
  }
}

export class ConditionEvaluationBudgetExceededError extends Error {
  constructor(message: string) {
    super(`[ConditionEvaluationBudgetExceededError] ${message}`);
    this.name = 'ConditionEvaluationBudgetExceededError';
  }
}

export const EVALUATION_LIMITS = {
  MAX_DEPTH: 15,
  MAX_STEPS: 1000,
} as const;

export class ConditionEvaluator {
  /**
   * Deterministically evaluates whether a condition evaluates to true given responses.
   * Backward compatible with ONB-3 callers: returns boolean (true/false).
   */
  public static evaluate(
    condition: QuestionCondition | undefined,
    responses: Record<string, any>
  ): boolean {
    if (!condition) {
      return true;
    }

    const triResult = this.evaluateTriLogic(condition, responses);

    if (triResult === 'TRUE') {
      return true;
    }
    if (triResult === 'FALSE') {
      return false;
    }

    // triResult is UNKNOWN
    const onUnknown = condition.onUnknown || 'PENDING_DEPENDENCY';
    return onUnknown === 'SHOW';
  }

  /**
   * Evaluates condition in Kleene Three-Valued Logic: 'TRUE' | 'FALSE' | 'UNKNOWN'.
   */
  public static evaluateTriLogic(
    condition: QuestionCondition,
    responses: Record<string, any>,
    depth: number = 0,
    stepsTracker: { steps: number } = { steps: 0 }
  ): TriLogicValue {
    if (depth > EVALUATION_LIMITS.MAX_DEPTH) {
      throw new ConditionEvaluationBudgetExceededError(
        `Condition evaluation exceeded max recursion depth of ${EVALUATION_LIMITS.MAX_DEPTH}`
      );
    }

    stepsTracker.steps += 1;
    if (stepsTracker.steps > EVALUATION_LIMITS.MAX_STEPS) {
      throw new ConditionEvaluationBudgetExceededError(
        `Condition evaluation exceeded step budget of ${EVALUATION_LIMITS.MAX_STEPS}`
      );
    }

    if (this.isUnary(condition)) {
      const sub = this.evaluateTriLogic(condition.condition, responses, depth + 1, stepsTracker);
      if (sub === 'TRUE') return 'FALSE';
      if (sub === 'FALSE') return 'TRUE';
      return 'UNKNOWN';
    }

    if (this.isCompound(condition)) {
      if (condition.operator === 'AND') {
        let hasUnknown = false;
        for (const sub of condition.conditions) {
          const res = this.evaluateTriLogic(sub, responses, depth + 1, stepsTracker);
          if (res === 'FALSE') {
            return 'FALSE'; // Short-circuit: false and anything is false
          }
          if (res === 'UNKNOWN') {
            hasUnknown = true;
          }
        }
        return hasUnknown ? 'UNKNOWN' : 'TRUE';
      }

      if (condition.operator === 'OR') {
        let hasUnknown = false;
        for (const sub of condition.conditions) {
          const res = this.evaluateTriLogic(sub, responses, depth + 1, stepsTracker);
          if (res === 'TRUE') {
            return 'TRUE'; // Short-circuit: true or anything is true
          }
          if (res === 'UNKNOWN') {
            hasUnknown = true;
          }
        }
        return hasUnknown ? 'UNKNOWN' : 'FALSE';
      }

      return 'FALSE';
    }

    return this.evaluateSimpleTriLogic(condition, responses);
  }

  private static isUnary(cond: QuestionCondition): cond is UnaryCondition {
    return cond.operator === 'NOT' && 'condition' in cond;
  }

  private static isCompound(cond: QuestionCondition): cond is CompoundCondition {
    return (
      (cond.operator === 'AND' || cond.operator === 'OR') &&
      'conditions' in cond &&
      Array.isArray((cond as any).conditions)
    );
  }

  private static evaluateSimpleTriLogic(
    cond: SimpleCondition,
    responses: Record<string, any>
  ): TriLogicValue {
    const rawValue = responses[cond.questionId];

    // Check for UNKNOWN state: unanswered, undefined, null, or explicit 'NOT_SURE'
    if (
      rawValue === undefined ||
      rawValue === null ||
      rawValue === 'NOT_SURE' ||
      rawValue === ''
    ) {
      if (cond.operator === 'EXISTS' || cond.operator === 'IS_NOT_EMPTY') {
        if (rawValue === 'NOT_SURE') return 'UNKNOWN';
        return 'FALSE';
      }
      return 'UNKNOWN';
    }

    switch (cond.operator) {
      case 'EQUALS':
        return rawValue === cond.value ? 'TRUE' : 'FALSE';

      case 'NOT_EQUALS':
        return rawValue !== cond.value ? 'TRUE' : 'FALSE';

      case 'IN':
        if (Array.isArray(cond.value)) {
          return cond.value.includes(rawValue) ? 'TRUE' : 'FALSE';
        }
        return 'FALSE';

      case 'NOT_IN':
        if (Array.isArray(cond.value)) {
          return !cond.value.includes(rawValue) ? 'TRUE' : 'FALSE';
        }
        return 'TRUE';

      case 'CONTAINS':
        if (Array.isArray(rawValue)) {
          return rawValue.includes(cond.value) ? 'TRUE' : 'FALSE';
        }
        if (typeof rawValue === 'string') {
          return rawValue.includes(String(cond.value)) ? 'TRUE' : 'FALSE';
        }
        return 'FALSE';

      case 'IS_NOT_EMPTY':
      case 'EXISTS':
        if (Array.isArray(rawValue)) {
          return rawValue.length > 0 ? 'TRUE' : 'FALSE';
        }
        return 'TRUE';

      case 'GREATER_THAN': {
        const check = this.compareOrdered(rawValue, cond.value);
        if (check === null) {
          throw new ConditionGraphError(
            `GREATER_THAN operator is only valid for numbers, percentages and ISO dates`
          );
        }
        return check > 0 ? 'TRUE' : 'FALSE';
      }

      case 'LESS_THAN': {
        const check = this.compareOrdered(rawValue, cond.value);
        if (check === null) {
          throw new ConditionGraphError(
            `LESS_THAN operator is only valid for numbers, percentages and ISO dates`
          );
        }
        return check < 0 ? 'TRUE' : 'FALSE';
      }

      default:
        return 'FALSE';
    }
  }

  private static compareOrdered(a: any, b: any): number | null {
    if (typeof a === 'number' && typeof b === 'number') {
      return a - b;
    }
    if (typeof a === 'string' && typeof b === 'string') {
      // Check if both are ISO dates (YYYY-MM-DD)
      const isoRegex = /^\d{4}-\d{2}-\d{2}/;
      if (isoRegex.test(a) && isoRegex.test(b)) {
        return a.localeCompare(b);
      }
    }
    return null;
  }

  /**
   * Resolves the full applicability state of a question.
   */
  public static resolveApplicability(
    q: QuestionDefinition,
    responses: Record<string, any>
  ): {
    state: ApplicabilityState;
    triResult: TriLogicValue;
    reason?: string;
  } {
    if (!q.condition) {
      return { state: 'APPLICABLE', triResult: 'TRUE' };
    }

    const triResult = this.evaluateTriLogic(q.condition, responses);

    if (triResult === 'TRUE') {
      return { state: 'APPLICABLE', triResult: 'TRUE' };
    }

    if (triResult === 'FALSE') {
      return {
        state: 'NOT_APPLICABLE',
        triResult: 'FALSE',
        reason: "Not applicable based on the organization's confirmed response.",
      };
    }

    // Result is UNKNOWN
    const onUnknown = q.condition.onUnknown || 'PENDING_DEPENDENCY';
    if (onUnknown === 'SHOW') {
      return { state: 'APPLICABLE', triResult: 'UNKNOWN' };
    }

    return {
      state: 'PENDING_DEPENDENCY',
      triResult: 'UNKNOWN',
      reason: 'Awaiting answer to controlling question.',
    };
  }

  /**
   * Branch state management:
   * When responses change, updates existing StoredAnswers:
   * - Deactivated questions become INACTIVE (retaining value, reason, timestamp)
   * - Reactivated questions are restored from INACTIVE to ANSWERED
   */
  public static updateBranchState(
    questions: QuestionDefinition[],
    currentAnswers: Record<string, StoredAnswer>,
    newResponses: Record<string, any>,
    nowIso: string = new Date().toISOString()
  ): {
    updatedAnswers: Record<string, StoredAnswer>;
    inactivatedQuestionIds: string[];
    restoredQuestionIds: string[];
  } {
    const updatedAnswers = { ...currentAnswers };
    const inactivatedQuestionIds: string[] = [];
    const restoredQuestionIds: string[] = [];

    for (const q of questions) {
      const app = this.resolveApplicability(q, newResponses);
      const existing = updatedAnswers[q.id];

      if (app.state === 'NOT_APPLICABLE' || app.state === 'PENDING_DEPENDENCY') {
        if (existing && existing.state !== 'INACTIVE') {
          // Transition to INACTIVE
          updatedAnswers[q.id] = {
            ...existing,
            state: 'INACTIVE',
            inactivatedAt: nowIso,
            inactivatedReason: app.reason || 'Controlling condition changed',
          };
          inactivatedQuestionIds.push(q.id);
        }
      } else if (app.state === 'APPLICABLE') {
        if (existing && existing.state === 'INACTIVE') {
          // Reactivate: restore previous value
          updatedAnswers[q.id] = {
            ...existing,
            state: 'ANSWERED',
            inactivatedAt: undefined,
            inactivatedReason: undefined,
            updatedAt: nowIso,
          };
          restoredQuestionIds.push(q.id);
        }
      }
    }

    return {
      updatedAnswers,
      inactivatedQuestionIds,
      restoredQuestionIds,
    };
  }

  /**
   * Validates the condition graph of a question collection:
   * 1. Proves no cycles in dependencies.
   * 2. Proves no references to non-existent question IDs.
   * 3. Proves referenced option values exist in the parent question definition.
   * 4. Proves forward references are rejected (questions must only reference earlier questions).
   */
  public static validateGraph(questions: QuestionDefinition[]): void {
    const questionMap = new Map<string, QuestionDefinition>();
    const orderIndex = new Map<string, number>();

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (questionMap.has(q.id)) {
        throw new ConditionGraphError(`Duplicate question ID detected: '${q.id}'`);
      }
      questionMap.set(q.id, q);
      orderIndex.set(q.id, i);
    }

    // Dependency adjacency list: parent -> children that depend on it
    const adj = new Map<string, Set<string>>();
    for (const q of questions) {
      adj.set(q.id, new Set<string>());
    }

    for (const q of questions) {
      if (!q.condition) continue;

      const referencedIds = this.extractReferencedQuestionIds(q.condition);
      const currentIndex = orderIndex.get(q.id)!;

      for (const refId of referencedIds) {
        if (!questionMap.has(refId)) {
          throw new ConditionGraphError(
            `Question '${q.id}' references non-existent question '${refId}' in condition`
          );
        }

        const parentIndex = orderIndex.get(refId)!;
        if (parentIndex >= currentIndex) {
          throw new ConditionGraphError(
            `Forward reference violation: Question '${q.id}' (index ${currentIndex}) references '${refId}' (index ${parentIndex}) which does not appear earlier in evaluation order`
          );
        }

        adj.get(refId)!.add(q.id);

        // Verify option values if parent is choice-based
        const parentQ = questionMap.get(refId)!;
        if (parentQ.options && parentQ.options.length > 0) {
          const expectedOptions = new Set(parentQ.options.map((o) => o.value));
          const checkedValues = this.extractCheckedOptionValues(q.condition, refId);
          for (const val of checkedValues) {
            if (!expectedOptions.has(val)) {
              throw new ConditionGraphError(
                `Question '${q.id}' checks option value '${val}' which does not exist in parent '${refId}' options`
              );
            }
          }
        }
      }
    }

    // Cycle detection via DFS topological sort
    const visited = new Map<string, 'UNVISITED' | 'VISITING' | 'VISITED'>();
    for (const q of questions) {
      visited.set(q.id, 'UNVISITED');
    }

    function checkCycle(node: string, path: string[]): void {
      visited.set(node, 'VISITING');
      const neighbors = adj.get(node) || new Set<string>();

      for (const neighbor of neighbors) {
        const state = visited.get(neighbor);
        if (state === 'VISITING') {
          throw new ConditionGraphError(
            `Cycle detected in condition dependency graph: ${[...path, neighbor].join(' -> ')}`
          );
        }
        if (state === 'UNVISITED') {
          checkCycle(neighbor, [...path, neighbor]);
        }
      }

      visited.set(node, 'VISITED');
    }

    for (const q of questions) {
      if (visited.get(q.id) === 'UNVISITED') {
        checkCycle(q.id, [q.id]);
      }
    }
  }

  public static extractReferencedQuestionIds(condition: QuestionCondition): string[] {
    const ids: string[] = [];

    function traverse(cond: QuestionCondition) {
      if ('operator' in cond && cond.operator === 'NOT' && 'condition' in cond) {
        traverse((cond as UnaryCondition).condition);
      } else if ('conditions' in cond && Array.isArray((cond as any).conditions)) {
        for (const sub of (cond as CompoundCondition).conditions) {
          traverse(sub);
        }
      } else if ('questionId' in cond) {
        ids.push((cond as SimpleCondition).questionId);
      }
    }

    traverse(condition);
    return [...new Set(ids)];
  }

  private static extractCheckedOptionValues(
    condition: QuestionCondition,
    targetQuestionId: string
  ): string[] {
    const values: string[] = [];

    function traverse(cond: QuestionCondition) {
      if ('operator' in cond && cond.operator === 'NOT' && 'condition' in cond) {
        traverse((cond as UnaryCondition).condition);
      } else if ('conditions' in cond && Array.isArray((cond as any).conditions)) {
        for (const sub of (cond as CompoundCondition).conditions) {
          traverse(sub);
        }
      } else if ('questionId' in cond) {
        const simple = cond as SimpleCondition;
        if (simple.questionId === targetQuestionId && simple.value !== undefined) {
          if (Array.isArray(simple.value)) {
            values.push(...simple.value.map(String));
          } else {
            values.push(String(simple.value));
          }
        }
      }
    }

    traverse(condition);
    return values;
  }
}
