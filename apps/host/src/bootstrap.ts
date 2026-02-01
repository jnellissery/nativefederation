import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { init } from '@module-federation/enhanced/runtime';
import * as angularCore from '@angular/core';
import * as angularCommon from '@angular/common';
import * as angularRouter from '@angular/router';
import * as angularPlatformBrowser from '@angular/platform-browser';

import * as sharedServices from '@migration-demo/shared-services';

init({
  name: 'host',
  remotes: [
    {
      name: 'legacy-remote',
      entry: 'http://localhost:4202/remoteEntry.mjs',
      type: 'module',
    },
  ],
  shared: {
    '@angular/core': {
      version: '20.3.0',
      lib: () => angularCore
    },
    '@angular/common': {
      version: '20.3.0',
      lib: () => angularCommon
    },
    '@angular/router': {
      version: '20.3.0',
      lib: () => angularRouter
    },
    '@angular/platform-browser': {
      version: '20.3.0',
      lib: () => angularPlatformBrowser
    },
    '@migration-demo/shared-services': {
      version: '0.0.0',
      lib: () => sharedServices
    }
  }
});

bootstrapApplication(App, appConfig).catch((err) =>
  console.error(err)
);
