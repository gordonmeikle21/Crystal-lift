// Settings & Google Sheets Sync Screen

import { PROGRAM_META } from '../program.js';
import { formatKg, getSortedPlates } from '../engine.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderSettingsView(container, ctx) {
  const { settings, sessions, installInfo, actions } = ctx;
  const pendingCount = (sessions || []).filter((s) => !s.synced).length;
  const platesText = getSortedPlates(settings.plates).join(', ');

  container.innerHTML = `
    <div class="view-pad stack-lg">
      <header class="top-header">
        <div>
          <span class="eyebrow">CONFIGURATION & SYNC</span>
          <h1 class="page-title">Settings</h1>
        </div>
      </header>

      <!-- Install App on Phone -->
      ${
        !installInfo?.isStandalone
          ? `
            <section class="card stack-sm">
              <div class="card-head-row">
                <div>
                  <h2 class="card-title">Install on Phone</h2>
                  <p class="muted-text">Add to your Home Screen for full-screen offline gym mode.</p>
                </div>
                <span class="pill ${installInfo?.canPrompt ? 'pill-success' : 'pill-accent'}">
                  ${installInfo?.canPrompt ? '1-Tap Ready' : 'Guide'}
                </span>
              </div>
              <button type="button" class="btn btn-primary btn-full" id="btn-settings-install">
                ${installInfo?.canPrompt ? 'Install Crystal Lift App' : 'How to Install on iPhone / Android'}
              </button>
            </section>
          `
          : ''
      }

      <!-- Custom Barbell & Plates -->
      <section class="card stack-md">
        <div>
          <h2 class="card-title">Barbell & Plates</h2>
          <p class="muted-text">Powers the Plate Calculator, Warm-Up Ramp, and Double Progression load jumps.</p>
        </div>

        <div class="form-grid-2">
          <div>
            <label class="field-label" for="set-bar-weight">Bar Weight (kg)</label>
            <input
              id="set-bar-weight"
              type="text"
              inputmode="decimal"
              class="text-input"
              value="${escapeHtml(String(settings.barWeight))}"
              placeholder="0"
            />
          </div>
          <div>
            <label class="field-label" for="set-plates">Plates Per Side (kg)</label>
            <input
              id="set-plates"
              type="text"
              class="text-input"
              value="${escapeHtml(platesText)}"
              placeholder="3, 2, 1"
            />
          </div>
        </div>

        <div class="preset-row">
          <button type="button" class="chip-btn" data-bar-preset="custom">Custom 0 kg + 1/2/3</button>
          <button type="button" class="chip-btn" data-bar-preset="15">15 kg Bar</button>
          <button type="button" class="chip-btn" data-bar-preset="20">20 kg Bar</button>
        </div>

        <button type="button" class="btn btn-secondary btn-full" id="btn-save-equipment">
          Save Barbell Setup
        </button>
      </section>

      <!-- Gym & Timer Preferences -->
      <section class="card stack-sm">
        <h2 class="card-title">Gym Experience</h2>

        <label class="toggle-row">
          <div>
            <strong>Dark Gym Theme</strong>
            <div class="muted-text">High-contrast dark mode (toggle off for light ocean-teal)</div>
          </div>
          <input type="checkbox" id="toggle-theme" class="switch-input" ${settings.theme === 'dark' ? 'checked' : ''} />
        </label>

        <label class="toggle-row">
          <div>
            <strong>Rest Timer Chimes</strong>
            <div class="muted-text">Gentle chime at 2:00 ("Ready"), firm chime at 3:00</div>
          </div>
          <input type="checkbox" id="toggle-sound" class="switch-input" ${settings.soundEnabled ? 'checked' : ''} />
        </label>

        <label class="toggle-row">
          <div>
            <strong>Haptic Vibration</strong>
            <div class="muted-text">Vibrate when rest window opens and finishes</div>
          </div>
          <input type="checkbox" id="toggle-vibe" class="switch-input" ${settings.vibrationEnabled ? 'checked' : ''} />
        </label>

        <label class="toggle-row">
          <div>
            <strong>Auto-Advance After Set 4 (5s)</strong>
            <div class="muted-text">Brief summary countdown before moving to next lift</div>
          </div>
          <input type="checkbox" id="toggle-autoadvance" class="switch-input" ${settings.autoAdvanceSec > 0 ? 'checked' : ''} />
        </label>

        <button type="button" class="btn btn-ghost btn-sm" id="btn-test-chime">
          Test Rest Timer Chime
        </button>
      </section>

      <!-- Google Sheets Sync -->
      <section class="card stack-md">
        <div class="card-head-row">
          <div>
            <h2 class="card-title">Google Sheets Sync</h2>
            <p class="muted-text">Auto-logs into Crystal's "Weekly Workout Log" tab via Apps Script.</p>
          </div>
          ${
            pendingCount > 0
              ? `<span class="pill pill-warn">${pendingCount} pending</span>`
              : `<span class="pill pill-success">All synced</span>`
          }
        </div>

        <div class="stack-sm">
          <div>
            <label class="field-label" for="set-sheet-url">Apps Script Web App URL</label>
            <input
              id="set-sheet-url"
              type="url"
              class="text-input"
              value="${escapeHtml(settings.sheetsWebhookUrl || '')}"
              placeholder="https://script.google.com/macros/s/.../exec"
              autocomplete="off"
            />
          </div>
          <div>
            <label class="field-label" for="set-sheet-token">Optional Secret Token</label>
            <input
              id="set-sheet-token"
              type="text"
              class="text-input"
              value="${escapeHtml(settings.sheetsSecretToken || '')}"
              placeholder="Leave blank if none set in Code.gs"
              autocomplete="off"
            />
          </div>
        </div>

        <div class="btn-grid-2">
          <button type="button" class="btn btn-primary" id="btn-save-test-sheet">Save & Test</button>
          <button type="button" class="btn btn-secondary" id="btn-sync-pending" ${pendingCount === 0 ? 'disabled' : ''}>
            Sync Pending (${pendingCount})
          </button>
        </div>
        <button type="button" class="btn btn-ghost btn-sm btn-full" id="btn-pull-sheet">
          Pull Existing History From Sheet
        </button>

        <details class="setup-accordion">
          <summary>60-Second Google Sheets Setup Guide</summary>
          <ol class="setup-steps">
            <li>Open <a href="${PROGRAM_META.spreadsheetUrl}" target="_blank" rel="noopener noreferrer">Crystal's Workout Spreadsheet</a>.</li>
            <li>Click <strong>Extensions → Apps Script</strong>.</li>
            <li>Replace the default code with the contents of <code>google-apps-script/Code.gs</code> from this project and click <strong>Save</strong>.</li>
            <li>Click <strong>Deploy → New deployment → Web app</strong>.</li>
            <li>Set <strong>Execute as: Me</strong> and <strong>Who has access: Anyone</strong>, then click <strong>Deploy</strong>.</li>
            <li>Copy the generated <code>/exec</code> Web App URL and paste it above!</li>
          </ol>
        </details>
      </section>

      <!-- Backup & Demo Data -->
      <section class="card stack-sm">
        <h2 class="card-title">Backup & Data</h2>
        <div class="btn-grid-2">
          <button type="button" class="btn btn-secondary" id="btn-export-csv">Export CSV</button>
          <button type="button" class="btn btn-secondary" id="btn-export-json">Export JSON</button>
        </div>
        <label class="btn btn-ghost btn-sm btn-full file-btn">
          Import JSON Backup
          <input type="file" id="input-import-json" accept="application/json" hidden />
        </label>
        <div class="divider"></div>
        <div class="btn-grid-2">
          <button type="button" class="btn btn-ghost btn-xs" id="btn-load-demo">Load Sample History</button>
          <button type="button" class="btn btn-ghost btn-xs danger-text" id="btn-clear-all">Clear All Local Data</button>
        </div>
      </section>
    </div>
  `;

  container.querySelector('#btn-settings-install')?.addEventListener('click', () => {
    actions.triggerInstall();
  });

  // Equipment presets
  container.querySelectorAll('[data-bar-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.getAttribute('data-bar-preset');
      const barInput = container.querySelector('#set-bar-weight');
      const plateInput = container.querySelector('#set-plates');
      if (p === 'custom') {
        barInput.value = '0';
        plateInput.value = '3, 2, 1';
      } else if (p === '15') {
        barInput.value = '15';
        plateInput.value = '20, 15, 10, 5, 2.5, 1.25';
      } else {
        barInput.value = '20';
        plateInput.value = '20, 15, 10, 5, 2.5, 1.25';
      }
    });
  });

  container.querySelector('#btn-save-equipment')?.addEventListener('click', () => {
    const barRaw = parseFloat(container.querySelector('#set-bar-weight').value.replace(',', '.'));
    const barWeight = Number.isFinite(barRaw) && barRaw >= 0 ? barRaw : 0;
    const platesRaw = container
      .querySelector('#set-plates')
      .value.split(/[,;\s]+/)
      .map((x) => parseFloat(x))
      .filter((n) => Number.isFinite(n) && n > 0);
    const plates = platesRaw.length > 0 ? getSortedPlates(platesRaw) : [3, 2, 1];
    actions.updateSettings({ barWeight, plates });
    actions.toast(`Saved: ${formatKg(barWeight)} kg bar with [${plates.join(', ')}] kg plates`);
  });

  // Toggles
  container.querySelector('#toggle-theme')?.addEventListener('change', (e) => {
    actions.updateSettings({ theme: e.target.checked ? 'dark' : 'light' });
  });
  container.querySelector('#toggle-sound')?.addEventListener('change', (e) => {
    actions.updateSettings({ soundEnabled: e.target.checked });
  });
  container.querySelector('#toggle-vibe')?.addEventListener('change', (e) => {
    actions.updateSettings({ vibrationEnabled: e.target.checked });
  });
  container.querySelector('#toggle-autoadvance')?.addEventListener('change', (e) => {
    actions.updateSettings({ autoAdvanceSec: e.target.checked ? 5 : 0 });
  });
  container.querySelector('#btn-test-chime')?.addEventListener('click', () => {
    actions.testChime();
  });

  // Google Sheets actions
  container.querySelector('#btn-save-test-sheet')?.addEventListener('click', () => {
    const url = container.querySelector('#set-sheet-url').value.trim();
    const token = container.querySelector('#set-sheet-token').value.trim();
    actions.saveAndTestSheet(url, token);
  });

  container.querySelector('#btn-sync-pending')?.addEventListener('click', () => {
    actions.syncAllPending();
  });

  container.querySelector('#btn-pull-sheet')?.addEventListener('click', () => {
    const url = container.querySelector('#set-sheet-url').value.trim();
    const token = container.querySelector('#set-sheet-token').value.trim();
    actions.pullFromSheet(url, token);
  });

  // Backup / Demo
  container.querySelector('#btn-export-csv')?.addEventListener('click', () => actions.exportCsv());
  container.querySelector('#btn-export-json')?.addEventListener('click', () => actions.exportJson());
  container.querySelector('#input-import-json')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) actions.importJsonFile(file);
  });
  container.querySelector('#btn-load-demo')?.addEventListener('click', () => actions.loadSampleData());
  container.querySelector('#btn-clear-all')?.addEventListener('click', () => {
    if (window.confirm('Clear all locally saved workouts? (Your Google Sheet will NOT be affected.)')) {
      actions.clearAllLocalData();
    }
  });
}
