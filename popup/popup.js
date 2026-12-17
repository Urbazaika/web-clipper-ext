import { getClips, addClip, removeClip, toggleClipRead, clearReadClips, getSettings } from '../utils/storage.js';

const clipsList = document.getElementById('clips-list');
const searchInput = document.getElementById('search-input');
const filterSelect = document.getElementById('filter-select');
const saveTabBtn = document.getElementById('save-tab-btn');
const warningBox = document.getElementById('warning-box');
const clearReadBtn = document.getElementById('clear-read-btn');
const exportBtn = document.getElementById('export-btn');
const optionsLink = document.getElementById('options-link');

let currentClips = [];

async function renderClips() {
  const query = searchInput.value.toLowerCase().trim();
  const filter = filterSelect.value;

  let filtered = currentClips;

  if (filter === 'unread') {
    filtered = filtered.filter((c) => !c.read);
  } else if (filter === 'quote') {
    filtered = filtered.filter((c) => c.type === 'quote');
  }

  if (query) {
    filtered = filtered.filter(
      (c) =>
        (c.text && c.text.toLowerCase().includes(query)) ||
        (c.title && c.title.toLowerCase().includes(query)) ||
        (c.url && c.url.toLowerCase().includes(query))
    );
  }

  if (filtered.length === 0) {
    clipsList.innerHTML = '<p class="empty">Нет записей</p>';
    return;
  }

  clipsList.innerHTML = filtered
    .map((clip) => {
      const date = new Date(clip.createdAt).toLocaleString('ru-RU');
      let hostname = '';
      try {
        hostname = new URL(clip.url).hostname;
      } catch {}

      return `
        <div class="clip-item" data-id="${clip.id}">
          <div class="clip-header">
            <span class="clip-type ${clip.type}">${clip.type === 'quote' ? 'Цитата' : 'Страница'}</span>
            <span style="font-size:11px;color:#9ca3af;">${clip.read ? '✓ Прочитано' : '○ Непрочитано'}</span>
          </div>
          ${clip.title ? `<div class="clip-title"></div>` : ''}
          ${clip.text ? `<div class="clip-text"></div>` : ''}
          <div class="clip-meta">${hostname} • ${date}</div>
          <div class="clip-actions">
            <button class="btn-small btn-open" ${clip.url ? '' : 'disabled'}>Открыть</button>
            <button class="btn-small btn-read">${clip.read ? 'Не прочитано' : 'Прочитано'}</button>
            <button class="btn-small btn-copy">Копировать</button>
            <button class="btn-small btn-delete">Удалить</button>
          </div>
        </div>
      `;
    })
    .join('');

  clipsList.querySelectorAll('.clip-item').forEach((item) => {
    const id = item.dataset.id;
    const clip = currentClips.find((c) => c.id === id);

    if (clip.title) {
      const titleEl = item.querySelector('.clip-title');
      titleEl.textContent = clip.title;
    }
    if (clip.text) {
      const textEl = item.querySelector('.clip-text');
      textEl.textContent = clip.text.length > 150 ? clip.text.slice(0, 150) + '...' : clip.text;
    }

    item.querySelector('.btn-open').addEventListener('click', async () => {
      if (clip.url) {
        await chrome.tabs.create({ url: clip.url });
        const settings = await getSettings();
        if (settings.autoMarkRead) {
          await toggleClipRead(id);
          await loadClips();
        }
      }
    });

    item.querySelector('.btn-read').addEventListener('click', async () => {
      await toggleClipRead(id);
      await loadClips();
    });

    item.querySelector('.btn-copy').addEventListener('click', async () => {
      const textToCopy = clip.text || clip.url || clip.title;
      await navigator.clipboard.writeText(textToCopy);
      const btn = item.querySelector('.btn-copy');
      const original = btn.textContent;
      btn.textContent = '✓ Скопировано';
      setTimeout(() => {
        btn.textContent = original;
      }, 1000);
    });

    item.querySelector('.btn-delete').addEventListener('click', async () => {
      await removeClip(id);
      await loadClips();
    });
  });
}

async function loadClips() {
  currentClips = await getClips();
  renderClips();
}

saveTabBtn.addEventListener('click', async () => {
  warningBox.style.display = 'none';
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://')) {
    warningBox.textContent = 'Нельзя сохранить системную страницу браузера';
    warningBox.style.display = 'block';
    return;
  }

  const result = await addClip({
    type: 'page',
    text: '',
    title: tab.title || '',
    url: tab.url
  });

  if (!result.added) {
    warningBox.textContent = 'Эта страница уже сохранена';
    warningBox.style.display = 'block';
  } else {
    await loadClips();
  }
});

searchInput.addEventListener('input', renderClips);
filterSelect.addEventListener('change', renderClips);

clearReadBtn.addEventListener('click', async () => {
  await clearReadClips();
  await loadClips();
});

exportBtn.addEventListener('click', async () => {
  const clips = await getClips();
  const blob = new Blob([JSON.stringify(clips, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'web-clipper-export.json';
  a.click();
  URL.revokeObjectURL(url);
});

optionsLink.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

loadClips();