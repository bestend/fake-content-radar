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


---

## Task 7: Site-Specific Content Scripts

### Key Findings

1. **Site Detection Architecture**
   - Created `src/config/selectors.json` with site-specific DOM selectors
   - Implemented `src/content/site-detector.ts` for hostname-based detection
   - Pattern matching supports subdomains (e.g., `myblog.tistory.com`)
   - Each site config includes: article, title, content, and exclude selectors

2. **Supported Sites (7 platforms)**
   - Medium: `article`, `h1`, `article section`
   - Tistory: `.article-view`, `.title_area`, `.contents_style`
   - Naver Blog: `#postViewArea`, `.se-title-text`, `.se-main-container`
   - Naver Cafe: `.ArticleContentBox`, `.title_text`, `.article_viewer`
   - Velog: `.atom-one`, `h1`, `.atom-one`
   - Brunch: `.wrap_body`, `.cover_title`, `.wrap_body`
   - WordPress: `.entry-content`, `.entry-title`, `.entry-content`

3. **Content Extraction Strategy**
   - Clone DOM element to avoid modifying page
   - Remove excluded elements (comments, ads, tags, etc.)
   - Extract text content with minimum 100 character validation
   - Limit to first 5000 characters for analysis

4. **SPA Navigation Handling**
   - MutationObserver watches for DOM changes
   - Debounced URL checking (500ms delay) to avoid excessive re-analysis
   - History API interception (pushState, replaceState)
   - popstate event listener for back/forward navigation
   - Track last analyzed URL to prevent duplicate analysis

5. **Content Script Lifecycle**
   - Initialize only on supported sites (early exit if not supported)
   - Check if page is article page before analysis
   - Setup MutationObserver and URL change detection after initial analysis
   - Listen for REANALYZE messages from popup/service worker

6. **TypeScript Configuration**
   - Added `resolveJsonModule: true` to tsconfig.json
   - Enables importing JSON files as typed modules
   - JSON config provides type safety for site selectors

7. **TDD Approach**
   - Created 7 test files in `src/__tests__/sites/`
   - Each test file covers: detection, config retrieval, article page detection, content extraction
   - Total 31 tests for site-specific functionality
   - All tests pass (54 total tests including existing ones)

### Successful Patterns

- **JSON Configuration**: Separating selectors from code makes it easy to update
- **Pattern Matching**: Using hostname patterns allows flexible site detection
- **Content Cloning**: Prevents DOM manipulation side effects
- **Debounced URL Checking**: Reduces unnecessary re-analysis in SPAs
- **Early Exit**: Check site support and article page status before processing
- **Type Safety**: TypeScript interfaces for site config ensure correctness

### File Structure

```
src/
├── config/
│   └── selectors.json              # Site-specific DOM selectors
├── content/
│   ├── site-detector.ts            # Site detection and content extraction
│   └── content-script.ts           # Main content script with SPA support
└── __tests__/
    └── sites/
        ├── medium.test.ts          # 6 tests
        ├── tistory.test.ts         # 4 tests
        ├── naver-blog.test.ts      # 4 tests
        ├── naver-cafe.test.ts      # 4 tests
        ├── velog.test.ts           # 4 tests
        ├── brunch.test.ts          # 4 tests
        └── wordpress.test.ts       # 5 tests
```

### Build Output

```
dist/
├── content-script.js               # 4.0kb (includes site-detector)
├── service-worker.js               # 2.0kb
├── popup.js                        # 579b
└── offscreen.js                    # 609b
```

### Test Results

- **Site tests**: 31 pass, 0 fail
- **All tests**: 54 pass, 0 fail
- **Build**: Success, all files generated correctly

### Known Limitations

- Selectors based on common patterns, may need refinement for specific sites
- Some sites may have multiple layouts (old vs new design)
- WordPress detection relies on `.wordpress.com` or `wp-content` in hostname
- Content extraction limited to 5000 characters (can be adjusted)
- MutationObserver may trigger on non-navigation DOM changes

### Site-Specific Gotchas

1. **Medium**: Uses `article` tag, clean semantic HTML
2. **Tistory**: Multiple themes with different selectors, `.contents_style` is most common
3. **Naver Blog**: Two versions (old: `#postViewArea`, new: `.se-main-container`)
4. **Naver Cafe**: Similar to blog but uses `.ArticleContentBox`
5. **Velog**: SPA with `.atom-one` container for everything
6. **Brunch**: Kakao platform, uses `.wrap_body` for main content
7. **WordPress**: Highly variable, `.entry-content` is most common

### Next Steps for Task 8

- Add text processing (cleaning, normalization)
- Implement length validation (min/max)
- Remove HTML entities and special characters
- Handle multi-language content (Korean + English)
- Add content quality checks before sending to ML model

### Manual Testing Checklist

To verify in Chrome:
1. Load extension in chrome://extensions/
2. Visit each supported site's article page
3. Check console for "Site detected: [hostname]"
4. Verify "Content extracted, length: [number]" message
5. Confirm badge appears with analysis result
6. Test SPA navigation (if applicable)
7. Verify no analysis on home/list pages


---

## Task 8: Text Extraction and Analysis Pipeline

### Key Findings

1. **Text Extraction Strategy**
   - Extract text from DOM elements using `textContent`
   - Clone elements before processing to avoid DOM side effects
   - Remove `<pre>` and `<code>` tags during extraction (not just cleaning)
   - This prevents code blocks from appearing in extracted text at all

2. **Text Cleaning Pipeline**
   - Remove markdown code blocks (triple backticks): `\`\`\`[\s\S]*?\`\`\``
   - Remove inline code (single backticks): `` `([^`]+)` ``
   - Decode HTML entities: `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`, `&nbsp;`
   - Normalize line breaks: Convert `\r\n`, `\r`, `\n` to single space
   - Collapse multiple spaces to single space
   - Trim leading/trailing whitespace

3. **Length Validation**
   - Minimum: 100 characters (as specified in plan)
   - Validation happens AFTER cleaning
   - Character count, not byte count (important for Korean text)
   - Reject analysis for text < 100 chars to avoid false positives

4. **Text Truncation**
   - Maximum: 2000 characters (≈ 512 tokens for DeBERTa)
   - Smart truncation strategy:
     1. Try sentence boundary (`. `) if found in last 30% (0.7 threshold)
     2. Try word boundary (space) if found anywhere
     3. Hard truncate if no boundaries found
   - Always trim result after truncation

5. **Analysis Coordination**
   - `analyzer.ts` coordinates the full pipeline:
     1. Clean text
     2. Validate length (throw error if < 100 chars)
     3. Truncate to max length
     4. Send to service worker via `chrome.runtime.sendMessage`
   - Returns `Promise<AnalysisResult>` with `score` and `isAI` fields
   - Handles errors from service worker gracefully

6. **Content Script Integration**
   - Import `extractText`, `cleanText`, `validateLength` from extractor
   - Import `analyzeContent` and `AnalysisResult` from analyzer
   - Use analyzer's `analyzeContent()` instead of manual message sending
   - Early exit if content < 100 chars after cleaning
   - Display result using existing `displayAnalysisResult()` function

7. **TDD Approach**
   - Created 34 tests covering all edge cases:
     - Text extraction (4 tests)
     - Text cleaning (10 tests)
     - Length validation (5 tests)
     - Text truncation (6 tests)
     - Analysis coordination (7 tests)
     - Integration tests (2 tests)
   - All tests pass before implementation complete
   - Tests cover Korean text, code blocks, HTML entities, edge cases

### Successful Patterns

- **DOM Cloning**: Clone elements before removing code blocks to avoid page modification
- **Early Code Removal**: Remove `<pre>` and `<code>` during extraction, not just cleaning
- **Smart Truncation**: Prefer sentence boundaries, fall back to word boundaries
- **Separation of Concerns**: 
  - `extractor.ts`: Pure text processing functions
  - `analyzer.ts`: Coordination and Chrome API interaction
  - `content-script.ts`: High-level orchestration
- **Type Safety**: Export `AnalysisResult` interface for consistent typing

### File Structure

```
src/
├── content/
│   ├── extractor.ts            # Text processing (extract, clean, validate, truncate)
│   ├── analyzer.ts             # Analysis coordination (send to service worker)
│   ├── site-detector.ts        # Site detection and content extraction
│   └── content-script.ts       # Main content script (uses all above)
└── __tests__/
    └── text-extraction.test.ts # 34 tests for extraction and analysis
```

### Build Output

```
dist/
├── content-script.js           # 4.9kb (includes extractor + analyzer)
├── service-worker.js           # 2.0kb
├── popup.js                    # 579b
└── offscreen.js                # 609b
```

### Test Results

- **Text extraction tests**: 34 pass, 0 fail
- **All tests**: 88 pass, 0 fail (11 test files)
- **Build**: Success, all files generated correctly

### Edge Cases Handled

1. **Empty content**: Returns empty string, fails validation
2. **Very short articles**: Rejected at validation step (< 100 chars)
3. **Code blocks**: Removed during extraction and cleaning
4. **HTML entities**: Decoded to actual characters
5. **Korean text**: Handled correctly (character count, not bytes)
6. **Long text**: Truncated at smart boundaries (sentence > word > hard)
7. **Multiple code blocks**: All removed via regex
8. **Inline code**: Backticks removed, content preserved

### Known Limitations

- Truncation at 2000 chars may cut mid-sentence if no good boundary found
- Code block removal is regex-based, may miss unusual formats
- HTML entity decoding only covers common entities
- No handling of special markdown syntax (tables, lists, etc.)

### Next Steps for Task 5 (ML Model Integration)

- Replace offscreen document's placeholder (0.5) with real DeBERTa model
- Install `@xenova/transformers` for browser-based ML inference
- Load model: `microsoft/deberta-v3-base-tasksource-nli` or similar
- Handle model loading time (show loading state)
- Cache model after first load for performance

### Pipeline Flow

```
Content Script:
  1. extractArticleContent() from site-detector
  2. cleanText() from extractor
  3. validateLength() from extractor (min 100 chars)
  4. analyzeContent() from analyzer
     ↓
Service Worker:
  5. Receive ANALYZE_TEXT message
  6. Forward to offscreen document
     ↓
Offscreen Document:
  7. Run ML inference (currently placeholder 0.5)
  8. Return probability
     ↓
Service Worker:
  9. Apply threshold (0.7)
  10. Return {score, isAI}
     ↓
Content Script:
  11. displayAnalysisResult()
  12. Show badge on page
```

### Testing Checklist

To verify in Chrome:
1. Load extension in chrome://extensions/
2. Visit article page on supported site
3. Check console: "Content extracted, length: [number]"
4. Check console: "Content cleaned, length: [number]"
5. Check console: "Analysis result: {score: 0.5, isAI: false}"
6. Verify badge appears with result
7. Test with very short article (< 100 chars) - should skip
8. Test with article containing code blocks - should be removed


---

## Task 1: ONNX Model Conversion and Quantization

### Key Findings

1. **Model Source**
   - Source: `hyun5ooo/deberta-v3-base-korean-ai-detect`
   - Base model: `team-lucid/deberta-v3-base-korean` (DeBERTa v3 base Korean)
   - Task: Binary text classification (Human vs AI detection)
   - Original size: 541MB (safetensors)
   - Parameters: 135M

2. **Tokenizer Issue**
   - The source model lacks tokenizer files on Hugging Face Hub
   - Must download tokenizer from base model `team-lucid/deberta-v3-base-korean`
   - Required files: `tokenizer.json`, `tokenizer_config.json`, `special_tokens_map.json`
   - `spm.model` is NOT available in the base model repo

3. **Conversion Process**
   - Used `optimum-cli export onnx` for ONNX conversion
   - Command: `optimum-cli export onnx --model <model_id> --task text-classification ./onnx_model`
   - Resulted in 517MB ONNX model (same as safetensors size)
   - FP32 ONNX has same size as original model

4. **Quantization Results**
   - Dynamic int8 quantization: 186MB (65% reduction)
   - QInt8 and QUInt8 produce identical sizes
   - `optimum-cli onnxruntime quantize --avx2` works for quantization
   - Could not achieve 150MB target - 186MB is minimum for this model size
   - Int8 is the smallest practical quantization without significant accuracy loss

5. **Transformers.js Compatibility**
   - Transformers.js expects ONNX files in `onnx/` subdirectory
   - Directory structure: `model_dir/onnx/model.onnx` + `model_dir/tokenizer.json`
   - Successfully tested with `@huggingface/transformers` pipeline
   - Model correctly identifies AI-generated (LABEL_1) vs Human (LABEL_0) text
   - dtype defaults to fp32 on CPU, can specify q8/q4 for smaller versions

6. **Environment Setup**
   - Used `uv venv` and `uv pip install` for Python environment
   - Dependencies: `optimum[onnxruntime]`, `transformers`, `torch`
   - Additional: `onnxscript` may be needed for newer torch versions
   - Transformers.js conversion script (`scripts/convert.py`) has compatibility issues

### Successful Patterns

- **Tokenizer Fallback**: When model lacks tokenizer, use base model's tokenizer
- **Quantization**: `optimum-cli onnxruntime quantize --avx2` for int8 quantization
- **Directory Structure**: Place ONNX file in `onnx/` subdirectory for Transformers.js
- **Testing**: Use Node.js with `@huggingface/transformers` to verify compatibility
- **Size Expectations**: DeBERTa base (135M params) → 186MB int8 quantized is optimal

### Final Model Sizes

| Version | Size | Location |
|---------|------|----------|
| Original (safetensors) | 541MB | HuggingFace Hub |
| ONNX FP32 | 517MB | onnx_model/ |
| ONNX Int8 Quantized | 186MB | onnx_model_final/ |

### Model Labels

- **LABEL_0**: Human-written text
- **LABEL_1**: AI-generated text

### Known Limitations

1. Model size (186MB) exceeds 150MB target but is minimum achievable
2. Quantization beyond int8 (e.g., int4) may significantly degrade accuracy
3. Browser loading may take 10-30 seconds depending on network
4. For extension, model should be hosted on CDN or HuggingFace Hub

### Next Steps for Task 5 (ML Model Integration)

- Host quantized model on HuggingFace Hub or CDN
- Load model in offscreen document using Transformers.js
- Replace placeholder inference with actual model
- Consider lazy loading and caching strategies
- Show loading indicator during initial model download



---

## Task 5: Model Loading and Caching (Transformers.js Integration)

### Key Findings

1. **Transformers.js Integration**
   - Package: `@huggingface/transformers` (v3.8.1)
   - Pipeline API: `pipeline('text-classification', modelId, options)`
   - Supports `dtype: 'q8'` for quantized model loading
   - Built-in IndexedDB caching: `env.cacheDir = 'indexeddb://transformers-cache'`

2. **Singleton Pattern for Model Instance**
   - Global `modelInstance` variable holds single classifier
   - Global `loadingPromise` prevents concurrent loading
   - `getModelInstance()` returns cached instance or waits for loading
   - `resetModel()` allows clearing for testing

3. **Label Mapping**
   - LABEL_0 = Human-written text
   - LABEL_1 = AI-generated text
   - For AI probability: return score directly if LABEL_1, else return (1 - score)

4. **Error Handling**
   - Model loading errors thrown to caller
   - Classification errors caught and return 0.5 fallback
   - Offscreen document catches errors and returns default probability

5. **Build Configuration**
   - Transformers.js bundled into offscreen.js (855.9kb)
   - esbuild handles ESM bundling correctly
   - No external config needed for WASM/ONNX runtime

### File Structure

```
src/offscreen/
├── offscreen.ts       # Message handler, imports from model-loader
└── model-loader.ts    # Singleton model loading, classifyText()

src/__tests__/
└── model-loader.test.ts   # 16 tests for singleton, loading, inference
```

### Exported Functions (model-loader.ts)

| Function | Description |
|----------|-------------|
| `getModelInstance()` | Returns singleton classifier, loads on first call |
| `loadModelWithProgress(callback)` | Loads with progress tracking |
| `classifyText(text)` | Returns AI probability (0-1) |
| `isModelLoaded()` | Returns boolean loading status |
| `resetModel()` | Clears singleton for testing |
| `MODEL_ID` | Constant: 'hyun5ooo/deberta-v3-base-korean-ai-detect' |

### Test Results

- **model-loader tests**: 16 pass, 0 fail
- **All tests**: 104 pass, 0 fail (12 test files)
- **Build**: Success, offscreen.js = 855.9kb

### Known Limitations

1. First load downloads ~186MB model from Hugging Face Hub
2. Model loading may take 10-30 seconds on slow connections
3. No progress UI in current implementation (callbacks available)
4. Bundle size large (855kb) due to Transformers.js inclusion

### Successful Patterns

- **vi.mock()**: Mock entire @huggingface/transformers module for testing
- **vi.resetModules()**: Reset module state between tests for singleton
- **vi.doMock()**: Dynamic mocking for error handling tests
- **Promise chaining**: Prevent concurrent model loading with shared promise

### Next Steps

- Add loading progress UI in popup or badge
- Consider model preloading on extension install (optional)
- Monitor model loading performance in production
- Add retry logic for network failures

