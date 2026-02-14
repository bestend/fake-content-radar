# Fake Content Radar

한국어 AI 생성 텍스트를 탐지하는 Chrome Extension입니다.

## 특징

- **하이브리드 AI 탐지**: DeBERTa 모델 + KatFishNet 언어학적 특징 분석
- **높은 정확도**: KatFishNet 데이터셋 기준 AUROC 97.82%
- **실시간 분석**: 블로그, 뉴스 등 웹페이지에서 바로 AI 콘텐츠 탐지
- **지원 사이트**: 네이버 블로그/카페, 티스토리, 브런치, 벨로그, 미디엄, 워드프레스
- **커스텀 사이트 추가**: 팝업에서 사이트 패턴 추가 + 권한 승인 후 사용자 사이트도 분석

## 기술 스택

- **ML 모델**: [bestend/deberta-korean-ai-detect-onnx](https://huggingface.co/bestend/deberta-korean-ai-detect-onnx)
- **형태소 분석**: [oktjs](https://github.com/71/oktjs) (Open Korean Text)
- **언어학적 특징**: KatFishNet (ACL 2025) 기반 쉼표 패턴 분석
- **런타임**: Transformers.js + ONNX Runtime (WASM)

## 설치

```bash
bun install
```

## 빌드

```bash
bun run build
```

## 개발

```bash
bun run build:watch
```

## 테스트

```bash
bun test
# 또는 npm test
```

### 벤치마크 실행

```bash
npm run test:benchmark
# 또는 bunx vitest run src/__tests__/benchmark
```

## 참고 (모델 파일 다운로드)

최초 실행 시(또는 모델 업데이트 시) Hugging Face / jsDelivr에서 모델 및 런타임 파일을 내려받을 수 있습니다.
분석 대상 본문 텍스트는 서버로 전송하지 않고 브라우저에서 로컬 분석합니다.

## Chrome Extension 설치

### 방법 1: 릴리즈 다운로드 (권장)

1. [Releases](https://github.com/bestend/fake-content-radar/releases) 페이지에서 최신 `fake-content-radar-vX.X.X.zip` 다운로드
2. ZIP 파일 압축 해제
3. Chrome에서 `chrome://extensions/` 열기
4. 우측 상단 **"개발자 모드"** 토글 활성화
5. **"압축해제된 확장 프로그램을 로드합니다"** 클릭
6. 압축 해제한 폴더 선택

### 방법 2: 소스에서 빌드

```bash
# 저장소 클론
git clone https://github.com/bestend/fake-content-radar.git
cd fake-content-radar

# 의존성 설치
bun install

# 빌드
bun run build
```

그 다음:
1. Chrome에서 `chrome://extensions/` 열기
2. **"개발자 모드"** 활성화
3. **"압축해제된 확장 프로그램을 로드합니다"** 클릭
4. 프로젝트 폴더 선택 (manifest.json이 있는 폴더)

### 사용법

설치 후 지원 사이트(네이버 블로그, 티스토리 등) 방문 시 자동으로 AI 생성 콘텐츠를 분석합니다.
화면 우측 하단에 분석 결과 배지가 표시됩니다.

- 🟢 **녹색**: 사람이 작성한 것으로 추정
- 🟡 **노란색**: 불확실
- 🟠 **주황색**: AI 작성 의심
- 🔴 **빨간색**: AI 작성 확신

## 아키텍처

```
src/
├── background/          # Service Worker (하이브리드 점수 계산)
├── content/             # Content Script (텍스트 추출, UI 배지)
├── offscreen/           # Offscreen Document (ML 모델 추론)
├── lib/
│   ├── linguistic-features.ts  # KatFishNet 언어학적 특징 추출
│   └── errors.ts
└── popup/               # Extension Popup UI
```

## 하이브리드 점수 계산

최종 점수 = DeBERTa 모델 점수 × 0.7 + 언어학적 점수 × 0.3

### 언어학적 특징 (KatFishNet 기반)

| 특징 | Human 평균 | AI 평균 | 의미 |
|------|-----------|---------|------|
| 쉼표 포함 문장 비율 | 0.21 | 0.61 | AI가 쉼표를 더 자주 사용 |
| 문장 길이 std | 11.4 | 7.4 | AI가 더 균일한 문장 길이 |
| 분절 길이 | 22.8 | 14.2 | AI가 더 짧은 분절 |
| 단어 다양성 | 0.57 | 0.48 | AI가 더 반복적인 어휘 |

## 벤치마크 결과

KatFishNet essay 데이터셋 (n=771) 기준:

| 지표 | 값 |
|------|-----|
| AUROC | 97.82% |
| Accuracy | 80.00% |
| Recall | 100% |

## 참고 자료

- [KatFishNet: Detecting Korean AI-Generated Text](https://github.com/Shinwoo-Park/katfishnet) (ACL 2025)
- [Open Korean Text](https://github.com/open-korean-text/open-korean-text)
- [Transformers.js](https://huggingface.co/docs/transformers.js)

## 라이선스

MIT
