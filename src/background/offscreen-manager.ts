import { OFFSCREEN_DOCUMENT_PATH } from '../constants';

let creatingOffscreen: Promise<void> | null = null;

export async function hasOffscreenDocument(): Promise<boolean> {
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH);

  if ('getContexts' in chrome.runtime) {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [offscreenUrl],
    });
    return contexts.length > 0;
  }

  const matchedClients = await (self as any).clients.matchAll();
  return matchedClients.some((client: { url: string }) => client.url === offscreenUrl);
}

export async function setupOffscreenDocument(): Promise<void> {
  const exists = await hasOffscreenDocument();

  if (exists) {
    return;
  }

  if (creatingOffscreen) {
    await creatingOffscreen;
    return;
  }

  creatingOffscreen = chrome.offscreen.createDocument({
    url: OFFSCREEN_DOCUMENT_PATH,
    reasons: [chrome.offscreen.Reason.DOM_SCRAPING],
    justification: 'Run ML inference using Transformers.js for AI content detection',
  });

  try {
    await creatingOffscreen;
  } finally {
    creatingOffscreen = null;
  }
}

export async function closeOffscreenDocument(): Promise<void> {
  const exists = await hasOffscreenDocument();
  if (exists) {
    await chrome.offscreen.closeDocument();
  }
}
