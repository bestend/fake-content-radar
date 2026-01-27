// Popup script for Fake Content Radar Chrome Extension

console.log('Popup loaded');

// DOM elements
const enableToggle = document.getElementById('enable-toggle') as HTMLInputElement;
const statusText = document.getElementById('status') as HTMLSpanElement;

// Load current settings
async function loadSettings() {
  chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
    if (response?.success) {
      const { enabled } = response.settings;
      enableToggle.checked = enabled;
      updateStatus(enabled);
    }
  });
}

// Update status text
function updateStatus(enabled: boolean) {
  statusText.textContent = enabled ? '활성화됨' : '비활성화됨';
  statusText.style.color = enabled ? '#2f9e44' : '#fa5252';
}

// Save settings
function saveSettings(enabled: boolean) {
  chrome.runtime.sendMessage(
    {
      type: 'UPDATE_SETTINGS',
      settings: { enabled },
    },
    (response) => {
      if (response?.success) {
        console.log('Settings saved');
        updateStatus(enabled);
      }
    }
  );
}

// Event listeners
enableToggle.addEventListener('change', (e) => {
  const enabled = (e.target as HTMLInputElement).checked;
  saveSettings(enabled);
});

// Initialize
loadSettings();
