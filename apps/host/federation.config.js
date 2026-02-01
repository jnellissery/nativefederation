const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({

    name: 'host',

    exposes: {},

    remotes: {},

    shared: {
        ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
        'pdfjs-dist': {
            singleton: true,
            strictVersion: false,
            requiredVersion: 'auto',
            eager: true, // Load immediately with the host
        },
    },

    skip: [
        'rxjs/ajax',
        'rxjs/fetch',
        'rxjs/testing',
        'rxjs/webSocket',
        // '@migration-demo/shared-services', // Removed from skip
        // Add further packages you don't need at runtime
    ],

    sharedMappings: ['@migration-demo/shared-services'],
    // Please read our FAQ about sharing libs:
    // https://shorturl.at/jmzH0

    features: {
        // New feature for more performance and avoiding
        // issues with node libs. Comment this out to
        // get the traditional behavior:
        ignoreUnusedDeps: true
    }

});
