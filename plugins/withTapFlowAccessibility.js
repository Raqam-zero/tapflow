const { withAndroidManifest } = require('expo/config-plugins');

const REQUIRED_PERMISSIONS = [
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
];

function withTapFlowAccessibility(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;

    if (!manifest['uses-permission']) {
      manifest['uses-permission'] = [];
    }

    for (const permission of REQUIRED_PERMISSIONS) {
      const exists = manifest['uses-permission'].some(
        (entry) => entry.$?.['android:name'] === permission
      );
      if (!exists) {
        manifest['uses-permission'].push({
          $: { 'android:name': permission },
        });
      }
    }

    if (!manifest.queries || manifest.queries.length === 0) {
      manifest.queries = [{ intent: [] }];
    }

    const hasLauncherQuery = manifest.queries.some((query) =>
      (query.intent || []).some((intent) =>
        (intent.action || []).some(
          (a) => a.$?.['android:name'] === 'android.intent.action.MAIN'
        )
      )
    );

    if (!hasLauncherQuery) {
      if (!manifest.queries[0].intent) {
        manifest.queries[0].intent = [];
      }
      manifest.queries[0].intent.push({
        action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
        category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
      });
    }

    return modConfig;
  });
}

module.exports = withTapFlowAccessibility;
