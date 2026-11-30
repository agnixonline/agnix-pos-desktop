// Generates the Android (Trusted Web Activity) project for Agnix POS with Google's Bubblewrap.
import { TwaManifest, TwaGenerator, ConsoleLog } from '@bubblewrap/core';
import fs from 'fs';

const ICONS = 'https://raw.githubusercontent.com/agnixonline/agnix-pos-desktop/main/build';
const m = new TwaManifest({
  packageId: 'com.agnixglobal.pos',
  host: 'pos.agnixglobal.com',
  name: 'Agnix POS',
  launcherName: 'Agnix POS',
  display: 'standalone',
  themeColor: '#111827',
  themeColorDark: '#111827',
  navigationColor: '#111827',
  navigationColorDark: '#111827',
  navigationDividerColor: '#111827',
  navigationDividerColorDark: '#111827',
  backgroundColor: '#111827',
  enableNotifications: false,
  startUrl: '/app',
  iconUrl: `${ICONS}/icon.png`,
  maskableIconUrl: `${ICONS}/maskable.png`,
  splashScreenFadeOutDuration: 300,
  signingKey: { path: './keys/agnix-pos.keystore', alias: 'agnixpos' },
  appVersion: '1.0.0', appVersionName: '1.0.0',
  appVersionCode: 1,
  shortcuts: [],
  generatorApp: 'agnix',
  webManifestUrl: 'https://pos.agnixglobal.com/manifest.webmanifest',
  fallbackType: 'customtabs',
  features: {},
  enableSiteSettingsShortcut: false,
  isChromeOSOnly: false,
  isMetaQuest: false,
  orientation: 'default',
  fingerprints: [],
  minSdkVersion: 24,
});

fs.mkdirSync('./twa', { recursive: true });
await m.saveToFile('./twa/twa-manifest.json');
await new TwaGenerator().createTwaProject('./twa', m, new ConsoleLog('gen'));
console.log('generated');
