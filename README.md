# Fake Content Radar

한국어 AI 생성 텍스트를 탐지하는 Chrome Extension입니다.

## 특징

- **하이브리드 AI 탐지**: DeBERTa 모델 + KatFishNet 언어학적 특징 분석
- **높은 정확도**: KatFishNet 데이터셋 기준 AUROC 97.82%
- **실시간 분석**: 블로그, 뉴스 등 웹페이지에서 바로 AI 콘텐츠 탐지
- **지원 사이트**: 네이버 블로그/카페, 티스토리, 브런치, 벨로그, 미디엄, 워드프레스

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
```

### 벤치마크 실행

```bash
bun test src/__tests__/benchmark/linguistic-features.test.ts
```

## Chrome Extension 설치

1. `bun run build` 실행
2. Chrome에서 `chrome://extensions/` 열기
3. "개발자 모드" 활성화
4. "압축해제된 확장 프로그램을 로드합니다" 클릭
5. 프로젝트 디렉토리 선택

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
