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


---

## Task 3: Manifest V3 Project Structure Setup

### Key Findings

1. **Manifest V3 Configuration**
   - `manifest_version: 3` is required (V2 is deprecated)
   - Service worker replaces background pages: `background.service_worker` with `type: "module"`
   - Permissions split into `permissions` and `host_permissions` arrays
   - Action API replaces browser_action/page_action for popup
   - Icons referenced from `icons/` directory (can be added later)

2. **Required Permissions for AI Content Detection**
   - `activeTab`: Access current tab content
   - `storage`: Save user settings (enabled state, threshold)
   - `offscreen`: Create offscreen document for ML inference
   - `scripting`: Dynamic script injection if needed
   - `host_permissions`: Explicit URLs for 7 target sites (Medium, Tistory, Naver Blog/Cafe, Velog, Brunch, WordPress)

3. **Project Structure**
   ```
   src/
   ├── background/
   │   └── service-worker.ts      # Background service worker
   ├── content/
   │   └── content-script.ts      # Content script for target sites
   ├── popup/
   │   ├── popup.html             # Popup UI
   │   ├── popup.css              # Popup styles
   │   └── popup.ts               # Popup logic
   └── __tests__/
       └── manifest.test.ts       # TDD test for manifest validation
   ```

4. **esbuild Configuration**
   - Build script: `build.ts` using esbuild API
   - Three entry points: service-worker.ts, content-script.ts, popup.ts
   - Output format: ESM (`format: 'esm'`)
   - Target: ES2020 for modern Chrome
   - Static files (HTML, CSS) copied to dist/ after bundling
   - Scripts added to package.json: `build`, `build:dev`, `build:watch`

5. **TypeScript Configuration Updates**
   - Added `"DOM"` to lib array for DOM APIs
   - Added `"types": ["chrome", "@types/bun"]` for Chrome extension types
   - Installed `@types/chrome` for chrome.* API types
   - Installed `esbuild` for bundling

6. **Content Script Architecture**
   - Runs on target sites via `content_scripts` in manifest
   - Extracts main content using site-specific selectors
   - Sends content to service worker for analysis
   - Displays analysis result as floating badge on page
   - Listens for messages from popup/service worker

7. **Service Worker Architecture**
   - Handles extension lifecycle (installation, updates)
   - Manages settings via chrome.storage.sync
   - Routes messages between content scripts and popup
   - Will create offscreen document for ML inference (TODO)
   - Monitors tab updates for target sites

8. **Popup UI**
   - Simple toggle for enable/disable
   - Lists 7 supported sites
   - Shows current status
   - Communicates with service worker for settings

### Successful Patterns

- **TDD Approach**: Write manifest.test.ts first, then create manifest.json
- **Build Verification**: Run `bun run build` to verify bundling works
- **Test Verification**: Run `npx vitest` to verify manifest schema
- **Modular Structure**: Separate directories for background, content, popup
- **Type Safety**: Use @types/chrome for full Chrome API typing

### Build Commands

```bash
bun run build          # Production build (minified)
bun run build:dev      # Development build (with sourcemaps)
bun run build:watch    # Watch mode for development
```

### Testing Commands

```bash
npx vitest run src/__tests__/manifest.test.ts  # Run manifest tests
bun test                                        # Run all tests
```

### Chrome Extension Loading

1. Navigate to `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select project root directory (not dist/)
5. Extension will load with manifest.json and dist/ files

### Known Limitations

- Icons not yet created (manifest references icons/ directory)
- ML inference not implemented (service worker returns mock data)
- Offscreen document not created yet (needed for Transformers.js)
- Content extraction selectors may need refinement per site

### Next Steps for Future Tasks

- Create placeholder icons (16x16, 48x48, 128x128)
- Implement offscreen document for ML inference
- Integrate Transformers.js for AI content detection
- Refine content extraction selectors for each target site
- Add error handling and logging
- Implement badge icon updates based on analysis results


---

## Task 4: Offscreen Document for ML Inference

### Key Findings

1. **Offscreen Document Architecture**
   - Offscreen documents run in background and can execute WASM (Transformers.js)
   - Service workers cannot run WASM directly - offscreen document is required
   - Communication via chrome.runtime.sendMessage between service worker and offscreen
   - Singleton pattern: Only one offscreen document should exist at a time

2. **Lifecycle Management**
   - Check existence: `chrome.runtime.getContexts()` (Chrome 116+)
   - Fallback: `clients.matchAll()` for older Chrome versions
   - Create: `chrome.offscreen.createDocument()` with reasons and justification
   - Close: `chrome.offscreen.closeDocument()` when no longer needed
   - Prevent concurrent creation: Use global promise to track creation state

3. **Message Passing Protocol**
   - Service Worker → Offscreen: `{type: 'ANALYZE_TEXT', text: string}`
   - Offscreen → Service Worker: `{type: 'ANALYSIS_RESULT', probability: number}`
   - Use `sendResponse()` callback for async responses
   - Return `true` from message listener to keep channel open

4. **Build Configuration**
   - Added 4th entry point: `src/offscreen/offscreen.ts` → `dist/offscreen.js`
   - Copy offscreen.html to dist/ directory
   - Watch mode includes offscreen document for hot reload
   - Total entry points: service-worker, content-script, popup, offscreen

5. **TDD Approach**
   - Test file: `src/__tests__/offscreen.test.ts`
   - Tests cover: message passing, lifecycle management, placeholder ML
   - Mock Chrome APIs: runtime, offscreen, getContexts
   - All 12 tests pass before implementation

6. **Placeholder ML Implementation**
   - Function: `handleAnalyzeText(text: string): Promise<number>`
   - Returns: 0.5 (placeholder probability)
   - TODO Task 5: Replace with actual Transformers.js model
   - Simulates async processing with setTimeout

7. **Chrome Extension Offscreen API**
   - Permission: `"offscreen"` in manifest.json (already present)
   - Reason: `chrome.offscreen.Reason.DOM_SCRAPING` (allows WASM execution)
   - Justification: "Run ML inference using Transformers.js for AI content detection"
   - Document URL: Relative path from extension root (e.g., 'offscreen.html')

### Successful Patterns

- **Singleton Pattern**: Global `creatingOffscreen` promise prevents duplicate documents
- **Version Compatibility**: Check for `getContexts` API before using, fallback to `clients.matchAll()`
- **Error Handling**: Try-catch in service worker, fallback to default values on error
- **Type Safety**: TypeScript interfaces for message types ensure type-safe communication
- **TDD Workflow**: Write tests first, implement to pass tests, verify with build

### File Structure

```
src/
├── offscreen/
│   ├── offscreen.html          # Minimal HTML with script tag
│   └── offscreen.ts            # Message handler + placeholder ML
├── background/
│   └── service-worker.ts       # Offscreen lifecycle + message routing
└── __tests__/
    └── offscreen.test.ts       # TDD tests for offscreen functionality
```

### Build Output

```
dist/
├── offscreen.html              # 413 bytes
├── offscreen.js                # 609 bytes (bundled)
├── service-worker.js           # 2.0kb (includes offscreen management)
├── content-script.js           # 1.8kb
├── popup.html                  # 1.4kb
├── popup.css                   # 2.4kb
└── popup.js                    # 579 bytes
```

### Test Results

- **Offscreen tests**: 12 pass, 0 fail, 27 expect() calls
- **All tests**: 23 pass, 0 fail, 58 expect() calls
- **Build**: Success, all files generated correctly

### Known Limitations

- ML inference is placeholder (returns 0.5)
- Offscreen document created on demand, not on install
- No cleanup strategy for long-running offscreen documents
- Threshold hardcoded (0.7) - should come from settings

### Next Steps for Task 5

- Install Transformers.js: `@xenova/transformers`
- Load AI content detection model in offscreen document
- Replace `handleAnalyzeText()` placeholder with actual model inference
- Handle model loading errors and fallbacks
- Add model caching for performance
- Consider model size and download time

### Chrome DevTools Verification

To verify offscreen document in Chrome:
1. Load extension in chrome://extensions/
2. Open service worker DevTools
3. Send test message: `chrome.runtime.sendMessage({type: 'ANALYZE_TEXT', text: 'test'})`
4. Check offscreen document in chrome://extensions/ → Inspect views
5. Verify message passing in both consoles

