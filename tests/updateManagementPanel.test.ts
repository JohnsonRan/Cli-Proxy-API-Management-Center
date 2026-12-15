// On-demand management panel update: the API call and where the system page offers it. Static
// markup only; the click, the reload after an update and the notifications need a browser.

import { afterAll, afterEach, describe, expect, spyOn, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../src/i18n/index';
import { SystemPage } from '../src/pages/SystemPage';
import { apiClient } from '../src/services/api/client';
import { versionApi } from '../src/services/api/version';

// Injected by Vite at build time; the system page reads it during render.
(globalThis as { __APP_VERSION__?: string }).__APP_VERSION__ = '0.0.0-test';

const initialLanguage = i18n.language;
afterAll(async () => {
  await i18n.changeLanguage(initialLanguage);
});

const stripSvg = (html: string) => html.replace(/<svg\b[\s\S]*?<\/svg>/g, '<svg/>');
const renderSystemPage = () =>
  stripSvg(renderToStaticMarkup(createElement(MemoryRouter, null, createElement(SystemPage))));

describe('versionApi.updatePanel', () => {
  afterEach(() => {
    (apiClient.post as unknown as { mockRestore?: () => void }).mockRestore?.();
  });

  test('posts to the management panel update endpoint and returns the result', async () => {
    const result = { status: 'ok', updated: true, message: 'updated' };
    const post = spyOn(apiClient, 'post').mockResolvedValue(result);
    await expect(versionApi.updatePanel()).resolves.toEqual(result);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0]?.[0]).toBe('/server/update-panel');
  });
});

describe('system page', () => {
  test('the header offers the panel update next to the update check', async () => {
    await i18n.changeLanguage('en');
    const html = renderSystemPage();
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    const buttons = header.match(/<button\b[\s\S]*?<\/button>/g) ?? [];
    const labels = buttons.map((button) => button.replace(/<[^>]+>/g, '').trim());
    expect(labels).toEqual([
      i18n.t('system_info.update_panel_button'),
      i18n.t('system_info.version_check_button'),
    ]);
    // Visible text names the button; no native title duplicates it.
    expect(buttons[0]).not.toMatch(/\btitle=/);
  });

  test('the version entry stays a single tap target with no nested button', async () => {
    await i18n.changeLanguage('en');
    const html = renderSystemPage();
    const version = html.slice(html.lastIndexOf('<button', html.indexOf('0.0.0-test')));
    expect(version).toMatch(
      new RegExp(
        `^<button type="button"><span>${i18n.t('footer.version')}</span><strong>0\\.0\\.0-test</strong></button>`
      )
    );
  });
});
