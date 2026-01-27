# Learnings: Fake Content Radar

## Conventions & Patterns

(Subagents will append findings here)

---

## Task 2: Vitest Test Infrastructure Setup

### Key Findings

1. **Bun vs Vitest Integration**
   - Bun has built-in test runner (`bun test`) that's different from Vitest
   - For Vitest features (coverage, config), must use `npx vitest` directly
   - Bun's test runner doesn't generate coverage reports by default
   - Solution: Use `npx vitest --coverage` for full Vitest functionality

2. **Configuration Gotchas**
   - `vitest.config.ts` requires `happy-dom` environment for DOM testing
   - Coverage reporter needs explicit `include` patterns to work properly
   - Bun's `bun test` command doesn't respect vitest.config.ts settings
   - Must use `npx vitest` to leverage Vitest configuration

3. **Package.json Scripts**
   - Added `"test": "vitest"` for standard test execution
   - Added `"test:coverage": "vitest --coverage"` for coverage reports
   - Both scripts use Vitest directly, not Bun's test runner

4. **Project Structure**
   - Created `src/__tests__/` directory for test files
   - Test files follow pattern: `*.test.ts`
   - Source files in `src/` directory
   - TypeScript configuration already initialized by `bun init`

5. **Coverage Report Generation**
   - Vitest v4.0.18 with @vitest/coverage-v8 works correctly
   - Coverage reports show uncovered lines and branch coverage
   - Example output shows 0% statement coverage for utils.ts (not tested yet)
   - HTML reports can be generated with proper configuration

### Successful Patterns

- Use `npx vitest` for full test framework features
- Configure `vitest.config.ts` with `happy-dom` environment
- Test files in `src/__tests__/` with `.test.ts` extension
- Keep package.json scripts pointing to Vitest, not Bun test runner

### Next Steps for Future Tasks

- When writing tests, use Vitest's `describe()`, `it()`, `expect()` API
- For Chrome extension testing, happy-dom provides DOM APIs
- Coverage reports will be generated in `coverage/` directory
- All tests must pass before committing (pre-commit hook requirement)

