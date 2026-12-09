// iOS 27 cierra al arrancar las apps que no adoptan el ciclo de vida por escenas (UIScene).
// Expo ya trae ExpoAppSceneDelegate, pero la plantilla de prebuild aún crea la ventana en el
// AppDelegate. Este plugin registra la escena en Info.plist y deja que el scene delegate de Expo
// cree la ventana y arranque React Native.
const { withInfoPlist, withAppDelegate } = require('expo/config-plugins');

function withSceneManifest(config) {
  return withInfoPlist(config, (cfg) => {
    cfg.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: 'EXExpoAppSceneDelegate',
          },
        ],
      },
    };
    return cfg;
  });
}

function withSceneAppDelegate(config) {
  return withAppDelegate(config, (cfg) => {
    if (cfg.modResults.language !== 'swift') {
      throw new Error('withSceneLifecycle: se esperaba un AppDelegate en Swift');
    }
    let src = cfg.modResults.contents;
    if (src.includes('ExpoReactNativeFactoryProvider')) return cfg;

    src = src.replace(
      'class AppDelegate: ExpoAppDelegate {',
      'class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {'
    );

    // Con escenas, la ventana la crea ExpoAppSceneDelegate; aquí solo se crea la factory.
    const windowBlock =
      /#if os\(iOS\) \|\| os\(tvOS\)\n\s*window = UIWindow\(frame: UIScreen\.main\.bounds\)\n\s*factory\.startReactNative\([\s\S]*?\)\n#endif\n/;
    if (!windowBlock.test(src)) {
      throw new Error('withSceneLifecycle: no se encontró el bloque que crea la ventana en AppDelegate');
    }
    src = src.replace(windowBlock, '');

    cfg.modResults.contents = src;
    return cfg;
  });
}

module.exports = function withSceneLifecycle(config) {
  return withSceneAppDelegate(withSceneManifest(config));
};
