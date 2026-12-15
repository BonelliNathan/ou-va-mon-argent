import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyserAgent } from './analytics-navigateur.ts';

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  chromeAndroid: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
  edgeWindows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.2592.81',
  firefoxLinux: 'Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0',
  safariMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  ipad: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  tabletteAndroid: 'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
};

test('iPhone Safari : Mobile Safari, iOS, Mobile', () => {
  assert.deepEqual(analyserAgent(UA.iphone), { $browser: 'Mobile Safari', $browser_version: 17.5, $os: 'iOS', $device_type: 'Mobile' });
});

test('Chrome et Samsung Internet sur Android : Mobile ; Samsung n’est pas pris pour Chrome', () => {
  assert.deepEqual(analyserAgent(UA.chromeAndroid), { $browser: 'Chrome', $browser_version: 126, $os: 'Android', $device_type: 'Mobile' });
  assert.equal(analyserAgent(UA.samsung).$browser, 'Samsung Internet');
});

test('ordinateur : Edge n’est pas pris pour Chrome, Firefox Linux, Safari macOS', () => {
  assert.deepEqual(analyserAgent(UA.edgeWindows), { $browser: 'Microsoft Edge', $browser_version: 126, $os: 'Windows', $device_type: 'Desktop' });
  assert.deepEqual(analyserAgent(UA.firefoxLinux), { $browser: 'Firefox', $browser_version: 127, $os: 'Linux', $device_type: 'Desktop' });
  assert.deepEqual(analyserAgent(UA.safariMac), { $browser: 'Safari', $browser_version: 17.5, $os: 'Mac OS X', $device_type: 'Desktop' });
});

test('tablettes : iPad, Android sans « Mobile », iPad récent présenté comme un Mac tactile', () => {
  assert.equal(analyserAgent(UA.ipad).$device_type, 'Tablet');
  assert.equal(analyserAgent(UA.tabletteAndroid).$device_type, 'Tablet');
  assert.equal(analyserAgent(UA.safariMac, 5).$device_type, 'Tablet');
});

test('agent inconnu : champs vides, pas d’erreur', () => {
  assert.deepEqual(analyserAgent(''), { $browser: '', $browser_version: null, $os: '', $device_type: 'Desktop' });
});
