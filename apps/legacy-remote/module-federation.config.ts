import { ModuleFederationConfig } from '@nx/module-federation';

const config: ModuleFederationConfig = {
  name: 'legacy-remote',
  exposes: {
    './Routes': 'apps/legacy-remote/src/app/remote-entry/entry.routes.ts',
  },
  shared: (libraryName, defaultConfig) => {
    if (libraryName === '@migration-demo/shared-services') {
      return { singleton: true, strictVersion: true, requiredVersion: 'auto' };
    }
    return defaultConfig;
  },
};

/**
* Nx requires a default export of the config to allow correct resolution of the module federation graph.
**/
export default config;
