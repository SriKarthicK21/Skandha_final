// ============================================================================
// SKANDA TENANT ONBOARDING: TEST HARNESS HELPER (ONB-2)
// Path: tests/onboarding/test-helper.ts
//
// Self-contained test runner and assertion library compatible with tsx execution
// and standard describe/it/expect syntax.
// ============================================================================

import assert from 'node:assert';

export type TestFn = () => void | Promise<void>;
export type HookFn = () => void | Promise<void>;

interface TestSuite {
  name: string;
  tests: { name: string; fn: TestFn }[];
  beforeEachHooks: HookFn[];
  afterEachHooks: HookFn[];
}

let currentSuite: TestSuite | null = null;
const allSuites: TestSuite[] = [];

export function describe(name: string, fn: () => void): void {
  const suite: TestSuite = {
    name,
    tests: [],
    beforeEachHooks: [],
    afterEachHooks: [],
  };
  const prevSuite = currentSuite;
  currentSuite = suite;
  allSuites.push(suite);
  fn();
  currentSuite = prevSuite;
}

export function it(name: string, fn: TestFn): void {
  if (!currentSuite) {
    describe('Default Suite', () => {
      currentSuite!.tests.push({ name, fn });
    });
    return;
  }
  currentSuite.tests.push({ name, fn });
}

export function beforeEach(fn: HookFn): void {
  if (currentSuite) {
    currentSuite.beforeEachHooks.push(fn);
  }
}

export function afterEach(fn: HookFn): void {
  if (currentSuite) {
    currentSuite.afterEachHooks.push(fn);
  }
}

class Expectation<T> {
  private actual: T;
  private isNot: boolean;

  constructor(actual: T, isNot = false) {
    this.actual = actual;
    this.isNot = isNot;
  }

  get not(): Expectation<T> {
    return new Expectation(this.actual, !this.isNot);
  }

  toBe(expected: any): void {
    if (this.isNot) {
      assert.notStrictEqual(this.actual, expected);
    } else {
      assert.strictEqual(this.actual, expected);
    }
  }

  toEqual(expected: any): void {
    if (this.isNot) {
      assert.notDeepStrictEqual(this.actual, expected);
    } else {
      assert.deepStrictEqual(this.actual, expected);
    }
  }

  toBeDefined(): void {
    if (this.isNot) {
      assert.strictEqual(this.actual, undefined);
    } else {
      assert.notStrictEqual(this.actual, undefined);
    }
  }

  toBeNull(): void {
    if (this.isNot) {
      assert.notStrictEqual(this.actual, null);
    } else {
      assert.strictEqual(this.actual, null);
    }
  }

  toContain(expected: any): void {
    if (typeof this.actual === 'string') {
      const contains = this.actual.includes(expected);
      if (this.isNot && contains) {
        throw new Error(`Expected "${this.actual}" not to contain "${expected}"`);
      }
      if (!this.isNot && !contains) {
        throw new Error(`Expected "${this.actual}" to contain "${expected}"`);
      }
    } else if (Array.isArray(this.actual)) {
      const contains = this.actual.includes(expected);
      if (this.isNot && contains) {
        throw new Error(`Expected array not to contain ${JSON.stringify(expected)}`);
      }
      if (!this.isNot && !contains) {
        throw new Error(`Expected array to contain ${JSON.stringify(expected)}`);
      }
    } else {
      throw new Error(`toContain received non-string non-array: ${typeof this.actual}`);
    }
  }

  toBeGreaterThan(expected: number): void {
    const val = Number(this.actual);
    if (this.isNot) {
      assert.ok(val <= expected, `Expected ${val} to not be greater than ${expected}`);
    } else {
      assert.ok(val > expected, `Expected ${val} to be greater than ${expected}`);
    }
  }

  toThrow(expected?: string | RegExp | Function): void {
    if (typeof this.actual !== 'function') {
      throw new Error(`toThrow requires a function, got ${typeof this.actual}`);
    }
    let threw = false;
    let thrownError: any = null;
    try {
      (this.actual as Function)();
    } catch (err) {
      threw = true;
      thrownError = err;
    }

    if (this.isNot) {
      if (threw) {
        throw new Error(`Expected function not to throw, but it threw: ${thrownError?.message || thrownError}`);
      }
      return;
    }

    if (!threw) {
      throw new Error('Expected function to throw, but it did not throw');
    }

    if (expected) {
      const msg = thrownError?.message || String(thrownError);
      if (typeof expected === 'string') {
        assert.ok(msg.includes(expected), `Expected error message "${msg}" to contain "${expected}"`);
      } else if (expected instanceof RegExp) {
        assert.ok(expected.test(msg), `Expected error message "${msg}" to match ${expected}`);
      } else if (typeof expected === 'function') {
        assert.ok(thrownError instanceof expected, `Expected error to be instance of ${expected.name}`);
      }
    }
  }

  get rejects(): {
    toThrow: (expected?: string | RegExp | Function) => Promise<void>;
  } {
    const promise = Promise.resolve(this.actual);
    return {
      toThrow: async (expected?: string | RegExp | Function) => {
        let threw = false;
        let thrownError: any = null;
        try {
          await promise;
        } catch (err) {
          threw = true;
          thrownError = err;
        }

        if (!threw) {
          throw new Error('Expected promise to reject, but it resolved');
        }

        if (expected) {
          const msg = thrownError?.message || String(thrownError);
          if (typeof expected === 'string') {
            assert.ok(msg.includes(expected), `Expected error message "${msg}" to contain "${expected}"`);
          } else if (expected instanceof RegExp) {
            assert.ok(expected.test(msg), `Expected error message "${msg}" to match ${expected}`);
          } else if (typeof expected === 'function') {
            assert.ok(thrownError instanceof expected, `Expected error to be instance of ${expected.name}`);
          }
        }
      },
    };
  }
}

export function expect<T>(actual: T): Expectation<T> {
  return new Expectation(actual);
}

export async function runAllSuites(): Promise<{ passed: number; failed: number }> {
  let passed = 0;
  let failed = 0;

  for (const suite of allSuites) {
    console.log(`\n--- SUITE: ${suite.name} ---`);
    for (const test of suite.tests) {
      try {
        for (const hook of suite.beforeEachHooks) {
          await hook();
        }
        await test.fn();
        for (const hook of suite.afterEachHooks) {
          await hook();
        }
        passed++;
        console.log(`  ✓ PASS [TEST ${String(passed + failed).padStart(2, '0')}] ${test.name}`);
      } catch (err: any) {
        failed++;
        console.error(`  ✗ FAIL [TEST ${String(passed + failed).padStart(2, '0')}] ${test.name}`);
        console.error(`         Error: ${err?.message || err}`);
      }
    }
  }

  console.log(`\n============================================================`);
  console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log(`============================================================\n`);

  if (failed > 0) {
    process.exitCode = 1;
  }
  return { passed, failed };
}
