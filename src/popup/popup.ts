console.log('Popup loaded');

const enableToggle = document.getElementById('enable-toggle') as HTMLInputElement;
const statusText = document.getElementById('status') as HTMLSpanElement;

const analyzeBtn = document.getElementById('analyze-btn') as HTMLButtonElement;
const analysisResult = document.getElementById('analysis-result') as HTMLDivElement;
const addCurrentSiteBtn = document.getElementById('add-current-site-btn') as HTMLButtonElement;
const newSiteInput = document.getElementById('new-site-input') as HTMLInputElement;
const addPatternBtn = document.getElementById('add-pattern-btn') as HTMLButtonElement;
const userSitesList = document.getElementById('user-sites-list') as HTMLUListElement;

interface StorageResult {
  enabled?: boolean;
  customSites?: string[];
}

interface AnalyzeResponse {
  success: boolean;
  probability?: number;
}

async function loadSettings() {
  const result = await chrome.storage.local.get(['enabled', 'customSites']) as StorageResult;
  const enabled = result.enabled ?? true;
  const customSites = result.customSites || [];
  
  enableToggle.checked = enabled;
  updateStatus(enabled);
  renderUserSites(customSites);
}

function updateStatus(enabled: boolean) {
  statusText.textContent = enabled ? '활성화됨' : '비활성화됨';
  statusText.style.color = enabled ? '#2f9e44' : '#fa5252';
}

async function saveSettings(enabled: boolean) {
  await chrome.storage.local.set({ enabled });
  updateStatus(enabled);
  chrome.runtime.sendMessage({ type: 'UPDATE_SETTINGS', settings: { enabled } });
}

async function saveCustomSites(sites: string[]) {
  await chrome.storage.local.set({ customSites: sites });
  renderUserSites(sites);
}

function renderUserSites(sites: string[]) {
  userSitesList.innerHTML = '';
  
  if (sites.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.className = 'empty-message';
    emptyLi.textContent = '추가된 사이트가 없습니다.';
    userSitesList.appendChild(emptyLi);
    return;
  }

  sites.forEach(site => {
    const li = document.createElement('li');
    li.innerHTML = `
      <span>${site}</span>
      <button class="delete-btn" title="삭제">×</button>
    `;
    
    const deleteBtn = li.querySelector('.delete-btn') as HTMLButtonElement;
    deleteBtn.addEventListener('click', () => removeSite(site));
    
    userSitesList.appendChild(li);
  });
}

async function removeSite(siteToRemove: string) {
  const result = await chrome.storage.local.get('customSites') as StorageResult;
  const sites = result.customSites || [];
  const newSites = sites.filter(site => site !== siteToRemove);
  await saveCustomSites(newSites);
}

async function addUrlPattern(pattern: string) {
  if (!pattern) return;
  
  const result = await chrome.storage.local.get('customSites') as StorageResult;
  const sites = result.customSites || [];
  
  if (!sites.includes(pattern)) {
    sites.push(pattern);
    await saveCustomSites(sites);
    newSiteInput.value = '';
  }
}

async function analyzeCurrentPage() {
  const btnText = analyzeBtn.querySelector('.btn-text') as HTMLSpanElement;
  const loader = analyzeBtn.querySelector('.loader') as HTMLDivElement;
  const resultText = analysisResult.querySelector('.result-text') as HTMLParagraphElement;

  analysisResult.classList.add('hidden');
  btnText.textContent = '분석 중...';
  loader.classList.remove('hidden');
  analyzeBtn.disabled = true;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab?.id) throw new Error('탭을 찾을 수 없습니다.');

    const responses = await sendMessageToAllFrames(tab.id, { type: 'ANALYZE_PAGE' });
    
    const validResponses = responses.filter(
      (r): r is AnalyzeResponse => r?.success === true && typeof r.probability === 'number'
    );
    
    analysisResult.classList.remove('hidden');
    
    if (validResponses.length > 0) {
      const bestResponse = validResponses.reduce((best, current) => 
        (current.probability || 0) > (best.probability || 0) ? current : best
      );
      const probability = bestResponse.probability || 0;
      resultText.innerHTML = `AI 생성 확률: <strong>${probability}%</strong>`;
    } else {
      resultText.textContent = '분석 결과를 가져올 수 없습니다.';
    }

  } catch (error) {
    console.error('Analysis failed:', error);
    analysisResult.classList.remove('hidden');
    resultText.textContent = '분석 실패: 페이지를 새로고침 후 다시 시도해주세요.';
  } finally {
    btnText.textContent = '🔍 이 페이지 검사';
    loader.classList.add('hidden');
    analyzeBtn.disabled = false;
  }
}

async function sendMessageToAllFrames(tabId: number, message: { type: string }): Promise<AnalyzeResponse[]> {
  try {
    const frames = await chrome.webNavigation.getAllFrames({ tabId });
    
    if (!frames || frames.length === 0) {
      const response = await chrome.tabs.sendMessage(tabId, message);
      return [response];
    }

    const messagePromises = frames.map(async (frame) => {
      try {
        const response = await chrome.tabs.sendMessage(tabId, message, { frameId: frame.frameId });
        return response as AnalyzeResponse;
      } catch {
        return null;
      }
    });

    const results = await Promise.all(messagePromises);
    return results.filter((r): r is AnalyzeResponse => r !== null);
  } catch (error) {
    console.error('Failed to send message to all frames:', error);
    try {
      const response = await chrome.tabs.sendMessage(tabId, message);
      return [response];
    } catch {
      return [];
    }
  }
}

async function addCurrentSite() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url) return;

    const url = new URL(tab.url);
    const pattern = `*://${url.hostname}/*`;
    
    await addUrlPattern(pattern);
  } catch (e) {
    console.error('Failed to get current URL', e);
  }
}

enableToggle.addEventListener('change', (e) => {
  const enabled = (e.target as HTMLInputElement).checked;
  saveSettings(enabled);
});

analyzeBtn.addEventListener('click', analyzeCurrentPage);

addPatternBtn.addEventListener('click', () => {
  addUrlPattern(newSiteInput.value.trim());
});

newSiteInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addUrlPattern(newSiteInput.value.trim());
  }
});

addCurrentSiteBtn.addEventListener('click', addCurrentSite);

loadSettings();
