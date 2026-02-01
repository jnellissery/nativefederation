const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');
const path = require('path');

module.exports = withNativeFederation({

  name: 'remote-mfe',

  exposes: {
    './Routes': path.join(__dirname, './src/app/remote-entry/entry.routes.ts'),
  },

  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
    'pdfjs-dist': {
      singleton: true,
      strictVersion: false,
      requiredVersion: 'auto',
    },
  },

  skip: [
    'rxjs/ajax',
    'rxjs/fetch',
    'rxjs/testing',
    'rxjs/webSocket',
    // Add further packages you don't need at runtime
  ],

  // Please read our FAQ about sharing libs:
  // https://shorturl.at/jmzH0

  features: {
    // New feature for more performance and avoiding
    // issues with node libs. Comment this out to
    // get the traditional behavior:
    ignoreUnusedDeps: true
  }

});
