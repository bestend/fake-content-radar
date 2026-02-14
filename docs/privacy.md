# Privacy Policy / 개인정보 처리방침

**Effective Date / 시행일**: January 27, 2026 / 2026년 1월 27일

---

## English

### Fake Content Radar - Privacy Policy

**Last Updated**: January 27, 2026

Fake Content Radar ("we", "our", or "the extension") is committed to protecting your privacy. This privacy policy explains how our Chrome extension handles data.

#### 1. Data Collection

**We do NOT collect any personal data.**

The extension:
- Does NOT send analyzed article text to our own servers
- Does NOT track your browsing history
- Does NOT collect personal information
- Does NOT use analytics or tracking services

#### 2. How the Extension Works

- **Local Processing of Content**: AI detection runs in your browser; analyzed article text is not uploaded to our servers
- **Model File Download**: On first use (or model update), the extension may download model/runtime files from approved hosts (e.g., Hugging Face, jsDelivr)
- **Text Analysis**: When you visit supported blog/news sites, the extension analyzes article text locally to detect AI-generated content
- **Results Stay Local**: Analysis results are displayed only to you and are not sent to us

#### 3. Data Storage

The extension uses Chrome's local storage (`chrome.storage.local`) only to save:
- Your extension settings (enable/disable toggle)
- User preferences (custom site patterns)

Additionally, model/runtime files may be cached by your browser for performance.

This data:
- Stays on your device/browser cache
- Is never sold or shared by us
- Can be cleared by uninstalling the extension and clearing browser data/cache

#### 4. Permissions

The extension requests the following permissions:

- **activeTab**: To access the current tab's content for analysis
- **storage**: To save your settings locally
- **offscreen**: To run machine learning models in the background
- **scripting**: To inject content scripts on supported sites
- **host_permissions**: To run on specific blog/news sites (Medium, Tistory, Naver Blog, Naver Cafe, Velog, Brunch, WordPress)
- **optional_host_permissions**: To run on user-added custom sites after explicit permission grant

These permissions are used solely for the extension's core functionality and not for data collection.

#### 5. Third-Party Services

The extension may access third-party file hosts only to download ML/runtime assets required for local inference (e.g., Hugging Face, jsDelivr). It does not use analytics or tracking SDKs.

#### 6. Children's Privacy

The extension does not knowingly collect data from anyone, including children under 13.

#### 7. Changes to This Policy

We may update this privacy policy from time to time. Changes will be posted on this page with an updated effective date.

#### 8. Contact

If you have questions about this privacy policy, please contact us:
- GitHub Issues: [https://github.com/bestend/fake-content-radar/issues](https://github.com/bestend/fake-content-radar/issues)

---

## 한국어

### Fake Content Radar - 개인정보 처리방침

**최종 업데이트**: 2026년 1월 27일

Fake Content Radar("저희", "본 확장 프로그램")는 귀하의 개인정보 보호를 최우선으로 생각합니다. 본 개인정보 처리방침은 Chrome 확장 프로그램이 데이터를 처리하는 방식을 설명합니다.

#### 1. 데이터 수집

**저희는 어떠한 개인정보도 수집하지 않습니다.**

본 확장 프로그램은:
- 분석 대상 본문 텍스트를 당사 서버로 전송하지 않습니다
- 브라우징 기록을 추적하지 않습니다
- 개인정보를 수집하지 않습니다
- 분석 또는 추적 서비스를 사용하지 않습니다

#### 2. 확장 프로그램 작동 방식

- **본문 로컬 처리**: AI 감지는 브라우저에서 수행되며 분석 대상 본문 텍스트는 당사 서버로 업로드되지 않습니다
- **모델 파일 다운로드**: 최초 실행(또는 모델 업데이트) 시 Hugging Face, jsDelivr 등 승인된 호스트에서 모델/런타임 파일을 내려받을 수 있습니다
- **텍스트 분석**: 지원되는 블로그/뉴스 사이트를 방문하면 확장 프로그램이 기사 텍스트를 로컬에서 분석하여 AI 생성 콘텐츠를 감지합니다
- **결과는 로컬에 유지**: 분석 결과는 사용자에게만 표시되며 당사로 전송되지 않습니다

#### 3. 데이터 저장

확장 프로그램은 Chrome의 로컬 저장소(`chrome.storage.local`)를 사용하여 다음만 저장합니다:
- 확장 프로그램 설정 (활성화/비활성화 토글)
- 사용자 기본 설정 (커스텀 사이트 패턴)

추가로, 성능 향상을 위해 모델/런타임 파일이 브라우저 캐시에 저장될 수 있습니다.

이 데이터는:
- 귀하의 기기/브라우저 캐시에만 저장됩니다
- 당사에 의해 판매/공유되지 않습니다
- 확장 프로그램 제거 및 브라우저 캐시 정리 시 삭제할 수 있습니다

#### 4. 권한

확장 프로그램은 다음 권한을 요청합니다:

- **activeTab**: 분석을 위해 현재 탭의 콘텐츠에 접근
- **storage**: 설정을 로컬에 저장
- **offscreen**: 백그라운드에서 머신러닝 모델 실행
- **scripting**: 지원되는 사이트에 콘텐츠 스크립트 삽입
- **host_permissions**: 특정 블로그/뉴스 사이트에서 실행 (Medium, Tistory, 네이버 블로그, 네이버 카페, Velog, Brunch, WordPress)
- **optional_host_permissions**: 사용자가 추가한 커스텀 사이트에서, 사용자 명시 허용 후 실행

이러한 권한은 확장 프로그램의 핵심 기능을 위해서만 사용되며 데이터 수집에는 사용되지 않습니다.

#### 5. 제3자 서비스

확장 프로그램은 로컬 추론에 필요한 모델/런타임 파일 다운로드를 위해서만 제3자 파일 호스트(Hugging Face, jsDelivr 등)에 접근할 수 있습니다. 분석/추적 SDK는 사용하지 않습니다.

#### 6. 아동 개인정보 보호

확장 프로그램은 13세 미만의 아동을 포함하여 누구로부터도 의도적으로 데이터를 수집하지 않습니다.

#### 7. 정책 변경

본 개인정보 처리방침은 수시로 업데이트될 수 있습니다. 변경 사항은 업데이트된 시행일과 함께 이 페이지에 게시됩니다.

#### 8. 문의

본 개인정보 처리방침에 대한 질문이 있으시면 다음으로 문의해 주세요:
- GitHub Issues: [https://github.com/bestend/fake-content-radar/issues](https://github.com/bestend/fake-content-radar/issues)

---

## Summary / 요약

**English**: Fake Content Radar analyzes content locally in your browser and does not upload analyzed article text to our servers. Model/runtime assets may be downloaded from approved hosts and cached locally.

**한국어**: Fake Content Radar는 브라우저에서 로컬 분석을 수행하며, 분석 대상 본문 텍스트를 당사 서버로 업로드하지 않습니다. 모델/런타임 파일은 승인된 호스트에서 내려받아 로컬 캐시에 저장될 수 있습니다.
