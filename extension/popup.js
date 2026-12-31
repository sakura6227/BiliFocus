'use strict';
const statusLine = document.getElementById('status');
const inputs = [...document.querySelectorAll('input')];
let pending;

async function refreshStatus() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const { mode, hidden = [] } = await chrome.tabs.sendMessage(tab.id, { type: 'status' });
    const modes = { normal: '普通模式', wide: '宽屏模式', web: '网页全屏', full: '全屏模式' };
    const info = modes[mode] || (mode ? '播放器已连接' : '等待播放器');
    statusLine.textContent = info + (hidden.length ? '  ·  已折叠' + hidden.join('、') : '');
  } catch {
    statusLine.textContent = '打开或刷新 B 站视频页后生效';
  }
}

async function init() {
  const prefs = await chrome.storage.local.get(biliFocusDefaults);
  for (const input of inputs) {
    input.checked = prefs[input.id];
    input.disabled = false;
    input.addEventListener('change', async () => {
      clearTimeout(pending);
      input.disabled = true;
      try {
        await chrome.storage.local.set({ [input.id]: input.checked });
        statusLine.textContent = '已保存在这台电脑上';
        pending = setTimeout(refreshStatus, 650);
      } catch {
        input.checked = !input.checked;
        statusLine.textContent = '保存失败，请重新打开扩展';
      } finally {
        input.disabled = false;
      }
    });
  }
  await refreshStatus();
}
init().catch(() => { statusLine.textContent = '无法读取设置，请重新加载扩展'; });
