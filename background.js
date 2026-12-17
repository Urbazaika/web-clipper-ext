import { getClips, getSettings, addClip } from './utils/storage.js';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'save-selection',
      title: 'Сохранить цитату в Web Clipper',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: 'save-page',
      title: 'Сохранить страницу в Web Clipper',
      contexts: ['page']
    });
  });
  updateBadge();
});

chrome.runtime.onStartup.addListener(() => {
  updateBadge();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'save-selection' && info.selectionText) {
    const result = await addClip({
      type: 'quote',
      text: info.selectionText,
      title: tab?.title || '',
      url: tab?.url || ''
    });
    if (result.added) {
      flashBadge('OK', '#16a34a');
    } else {
      flashBadge('DUP', '#ea580c');
    }
  } else if (info.menuItemId === 'save-page' && tab?.url) {
    const result = await addClip({
      type: 'page',
      text: '',
      title: tab.title || '',
      url: tab.url
    });
    if (result.added) {
      flashBadge('OK', '#16a34a');
    } else {
      flashBadge('DUP', '#ea580c');
    }
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'save-current-tab') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('edge://')) {
      const result = await addClip({
        type: 'page',
        text: '',
        title: tab.title || '',
        url: tab.url
      });
      if (result.added) {
        flashBadge('OK', '#16a34a');
      } else {
        flashBadge('DUP', '#ea580c');
      }
    }
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.clips) {
    updateBadge();
  } else if (areaName === 'sync' && changes.settings) {
    updateBadge();
  }
});

async function updateBadge() {
  const clips = await getClips();
  const settings = await getSettings();
  const unreadCount = clips.filter((c) => !c.read).length;

  let text = '';
  if (unreadCount > 0) {
    text = unreadCount > 99 ? '99+' : String(unreadCount);
  }

  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color: settings.badgeColor });
}

function flashBadge(text, color) {
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
  setTimeout(() => {
    updateBadge();
  }, 800);
}