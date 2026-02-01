# Angular NX: Module Federation to Native Federation Migration

This walkthrough documents the complete migration process from Webpack Module Federation to Native Federation in an Angular NX workspace, including hybrid setups and shared library configuration.

## Table of Contents
1. [Initial Setup](#initial-setup)
2. [Module Federation Setup](#module-federation-setup)
3. [Native Federation Migration](#native-federation-migration)
4. [Hybrid Federation](#hybrid-federation)
5. [Sharing Workspace Libraries](#sharing-workspace-libraries-singleton-pattern)
6. [Version Compatibility](#version-compatibility-loading-remotes-with-different-angular-versions)
7. [Resources](#resources)

---

## Initial Setup

### Create NX Workspace
```bash
npx create-nx-workspace@latest migration-demo --preset=empty
cd migration-demo
```

### Generate Host Application
```bash
npx nx g @nx/angular:app host --bundler=webpack --ssr=false --e2eTestRunner=none --style=css
```

### Generate Remote Application
```bash
npx nx g @nx/angular:app remote --bundler=webpack --ssr=false --e2eTestRunner=none --style=css
```

---

## Module Federation Setup

### Configure Host as Module Federation Host
```bash
npx nx g @nx/angular:setup-mf host --mfType=host --port=4200
```

This command:
- Installs `@nx/module-federation` and `@nx/webpack`
- Creates `apps/host/webpack.config.ts`
- Creates `apps/host/module-federation.config.ts`
- Updates `apps/host/project.json` to use webpack builder
- Splits `main.ts` into `main.ts` and `bootstrap.ts`

### Configure Remote as Module Federation Remote
```bash
npx nx g @nx/angular:setup-mf remote --mfType=remote --port=4201
```

This command:
- Creates `apps/remote/webpack.config.ts`
- Creates `apps/remote/module-federation.config.ts`
- Generates `apps/remote/src/app/remote-entry/` folder with entry component
- Updates `apps/remote/project.json`

### Update Host to Load Remote
Edit `apps/host/module-federation.config.ts`:
```typescript
import { ModuleFederationConfig } from '@nx/module-federation';

const config: ModuleFederationConfig = {
  name: 'host',
  remotes: ['remote'], // Add remote here
};

export default config;
```

Edit `apps/host/src/app/app.routes.ts`:
```typescript
import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: 'remote',
    loadChildren: () => import('remote/Routes').then(m => m!.remoteRoutes)
  },
  {
    path: '',
    component: NxWelcome
  }
];
```

### Verify Module Federation Setup
```bash
# Terminal 1
npx nx serve host

# Terminal 2
npx nx serve remote
```

Navigate to `http://localhost:4200/remote` - you should see the remote application loaded.

---

## Native Federation Migration

### Install Native Federation
```bash
npm install @angular-architects/native-federation --legacy-peer-deps
```

> [!IMPORTANT]
> Use `--legacy-peer-deps` to avoid peer dependency conflicts with Angular versions.

### Convert Host to Native Federation
```bash
npx nx g @angular-architects/native-federation:init host --port=4200
```

This command:
- Creates `apps/host/federation.config.js`
- Updates `apps/host/project.json` to use `@angular-architects/native-federation:build` executor
- Removes webpack configuration
- Switches to esbuild

### Convert Remote to Native Federation
```bash
npx nx g @angular-architects/native-federation:init remote --port=4201
```



### Critical Fixes After Migration

#### 1. Remove Webpack Config References
The NX generator may leave incompatible webpack references. Remove them from `apps/host/project.json` and `apps/remote/project.json`:

```json
{
  "targets": {
    "build": {
      "executor": "@angular-architects/native-federation:build",
      "options": {
        // ❌ Remove this if present:
        // "customWebpackConfig": {
        //   "path": "apps/host/webpack.config.ts"
        // }
      }
    }
  }
}
```

#### 2. Configure Remote Exposure
Update `apps/remote/federation.config.js`:
```javascript
const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({
  
  name: 'remote',
  
  exposes: {
    './Routes': './apps/remote/src/app/remote-entry/entry.routes.ts',
  },

  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
  },

  skip: [
    'rxjs/ajax',
    'rxjs/fetch',
    'rxjs/testing',
    'rxjs/webSocket',
  ],
});
```

#### 3. Install Vite (Required Dependency)
```bash
npm install vite --legacy-peer-deps
```

> [!WARNING]
> Native Federation requires `vite` as a peer dependency. The build will fail without it.

#### 4. Initialize Federation in main.ts
Update `apps/host/src/main.ts`:
```typescript
import { initFederation } from '@angular-architects/native-federation';

// Initialize Native Federation
// Auto-detects remotes from federation.config.js
initFederation()
  .catch((err) => console.error(err))
  .then((_) => import('./bootstrap'))
  .catch((err) => console.error(err));
```

### Verify Native Federation
```bash
# Terminal 1
npx nx serve host

# Terminal 2
npx nx serve remote
```

Navigate to `http://localhost:4200/remote` - the remote should load via Native Federation.

---

## Hybrid Federation

This section demonstrates loading **both** Native Federation remotes and traditional Webpack Module Federation remotes from the same host.

### Create Legacy Webpack Remote

#### 1. Generate Legacy Remote
```bash
npx nx g @nx/angular:app legacy-remote --bundler=webpack --ssr=false --e2eTestRunner=none --style=css
npx nx g @nx/angular:setup-mf legacy-remote --mfType=remote --port=4202
```

#### 2. Configure Host to Load Legacy Remote
Update `apps/host/federation.config.js`:
```javascript
const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({
  
  remotes: {
    'legacy-remote': 'http://localhost:4202/remoteEntry.mjs',
  },

  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
  },

  skip: [
    'rxjs/ajax',
    'rxjs/fetch',
    'rxjs/testing',
    'rxjs/webSocket',
  ],
});
```

> [!IMPORTANT]
> Modern NX/Webpack builds generate `remoteEntry.mjs` (ESM format), not `remoteEntry.js`. Always verify the actual filename in your build output.

#### 3. Add TypeScript Path Mapping
Update `tsconfig.base.json`:
```json
{
  "compilerOptions": {
    "paths": {
      "remote/Routes": ["apps/remote/src/app/remote-entry/entry.routes.ts"],
      "legacy-remote/Routes": ["apps/legacy-remote/src/app/remote-entry/entry.routes.ts"]
    }
  }
}
```

#### 4. Add Route for Legacy Remote
Update `apps/host/src/app/app.routes.ts`:
```typescript
import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: 'remote',
    // Native Federation remote
    loadChildren: () => import('remote/Routes').then(m => m!.remoteRoutes)
  },
  {
    path: 'legacy-remote',
    // Webpack MF remote (loaded via Native Federation)
    loadChildren: () => import('legacy-remote/Routes').then(m => m!.remoteRoutes)
  },
  {
    path: '',
    component: NxWelcome
  }
];
```

### How Hybrid Federation Works

**Key Insight**: Native Federation can load Webpack Module Federation remotes directly without additional runtime libraries.

1. **Native Federation reads** the `remotes` config from `federation.config.js`
2. **Detects the remote entry** file (`.mjs` or `.json`)
3. **Loads and parses** the Webpack remote entry
4. **Shares dependencies** via the import map
5. **Routes work identically** - both use standard `import()` syntax

### Verify Hybrid Setup
```bash
# Terminal 1
npx nx serve host

# Terminal 2  
npx nx serve remote

# Terminal 3
npx nx serve legacy-remote
```

Test both remotes:
- `http://localhost:4200/remote` → Native Federation remote ✅
- `http://localhost:4200/legacy-remote` → Webpack MF remote ✅

---

## Sharing Workspace Libraries (Singleton Pattern)

### Overview
When you have NX workspace libraries (e.g., `libs/shared-services`) that need to be shared across both Native Federation and Webpack Module Federation remotes with **singleton behavior**, you need to configure both federation systems properly.

### Key Concept
Both federation systems support sharing libraries via their `shared` configuration. The critical requirements are:
1. **Same library name** across all configs
2. **`singleton: true`** in all configs  
3. **Matching versions** (use `'auto'`)

### Step-by-Step Implementation

#### 1. Create Shared Library
```bash
npx nx g @nx/angular:library shared-services
```

Create a service in `libs/shared-services/src/lib/auth.service.ts`:
```typescript
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private _user: string | null = null;
  private _instanceId = Math.random().toString(36).substring(7);

  constructor() {
    console.log(`[AuthService] Instance created: ${this._instanceId}`);
  }

  get instanceId(): string {
    return this._instanceId;
  }

  get user(): string | null {
    return this._user;
  }

  login(username: string): void {
    this._user = username;
    console.log(`[AuthService ${this._instanceId}] User logged in: ${username}`);
  }

  logout(): void {
    this._user = null;
    console.log(`[AuthService ${this._instanceId}] User logged out`);
  }
}
```

Export from `libs/shared-services/src/index.ts`:
```typescript
export * from './lib/auth.service';
```

#### 2. Add TypeScript Path Mapping
Update `tsconfig.base.json`:
```json
{
  "compilerOptions": {
    "paths": {
      "@my-workspace/shared-services": ["libs/shared-services/src/index.ts"]
    }
  }
}
```

#### 3. Configure Native Federation (Host & Native Remotes)
Update `apps/host/federation.config.js`:
```javascript
const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({
  
  remotes: {
    'legacy-remote': 'http://localhost:4202/remoteEntry.mjs',
  },

  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
    // Explicitly add workspace library
    '@my-workspace/shared-services': { 
      singleton: true, 
      strictVersion: true, 
      requiredVersion: 'auto' 
    },
  },

  skip: [
    'rxjs/ajax',
    // ...
  ],
});
```

#### 4. Configure Webpack Module Federation (Legacy Remote)
Update `apps/legacy-remote/module-federation.config.ts`:
```typescript
import { ModuleFederationConfig } from '@nx/module-federation';

const config: ModuleFederationConfig = {
  name: 'legacy-remote',
  exposes: {
    './Routes': 'apps/legacy-remote/src/app/remote-entry/entry.routes.ts',
  },
  shared: (libraryName, defaultConfig) => {
    // Explicitly handle workspace library
    if (libraryName === '@my-workspace/shared-services') {
      return { 
        singleton: true, 
        strictVersion: true, 
        requiredVersion: 'auto' 
      };
    }
    return defaultConfig;
  },
};

export default config;
```

> [!IMPORTANT]
> **Webpack Module Federation** requires the `shared` property to be a **function** when you need custom configuration for specific libraries. The function receives `(libraryName, defaultConfig)` and should return the configuration for that library.

#### 5. Use the Shared Service
In any remote component:
```typescript
import { Component, inject } from '@angular/core';
import { AuthService } from '@my-workspace/shared-services';

@Component({
  selector: 'app-remote-entry',
  template: `
    <div>
      <p>Instance ID: {{ authService.instanceId }}</p>
      <p>User: {{ authService.user || 'Not logged in' }}</p>
      <button (click)="authService.login('User')">Login</button>
      <button (click)="authService.logout()">Logout</button>
    </div>
  `,
})
export class RemoteEntryComponent {
  authService = inject(AuthService);
}
```

### Verification
1. **Start all applications**:
   ```bash
   npx nx serve host
   npx nx serve remote
   npx nx serve legacy-remote
   ```

2. **Test singleton behavior**:
   - Login from one remote
   - Navigate to another remote
   - Verify the same user is logged in
   - Check console logs - should see only **one** instance ID

3. **Expected console output**:
   ```
   [AuthService] Instance created: abc123
   [AuthService abc123] User logged in: User
   ```
   The same `abc123` instance ID should appear across all remotes.

### How It Works

#### Native Federation
- Reads the `shared` config from `federation.config.js`
- Creates an import map with shared dependencies
- Ensures singleton libraries are loaded only once

#### Webpack Module Federation
- Uses the `shared` function to determine which libraries to share
- Marks `@my-workspace/shared-services` as singleton
- Coordinates with Native Federation's import map at runtime

#### Runtime Coordination
1. **First load**: The first remote to load creates the singleton instance
2. **Subsequent loads**: Other remotes reuse the existing instance
3. **Version matching**: Both systems verify versions match before sharing

### Common Issues

**Issue**: Different instances in different remotes
- **Cause**: Library name mismatch or `singleton: false`
- **Fix**: Ensure exact same library name and `singleton: true` in all configs

**Issue**: Build errors about missing module
- **Cause**: TypeScript path mapping not configured
- **Fix**: Add path mapping to `tsconfig.base.json`

**Issue**: Webpack config type error
- **Cause**: Using object instead of function for `shared`
- **Fix**: Use function syntax: `shared: (libraryName, defaultConfig) => {...}`

### Best Practices

1. **Consistent Naming**: Use the same library name format across all configs (e.g., `@workspace/lib-name`)
2. **Version Strategy**: Use `'auto'` for `requiredVersion` to let federation detect versions automatically
3. **Explicit Configuration**: Always explicitly configure workspace libraries in both systems
4. **Testing**: Verify singleton behavior by checking instance IDs in console logs
5. **Documentation**: Document which libraries are shared and their singleton requirements

---

## Version Compatibility: Loading Remotes with Different Angular Versions

### Overview
One of the most challenging scenarios in Module Federation is loading remotes built with **different Angular versions** than the host. This is common during:
- Gradual migration from older Angular versions
- Large organizations with multiple teams on different release cycles
- Legacy applications that cannot be upgraded immediately

### The Challenge

**Angular's Breaking Changes**: Each major Angular version can have breaking changes in:
- Core APIs (`@angular/core`, `@angular/common`)
- Dependency injection system
- Change detection mechanisms
- Rendering engine (Ivy vs View Engine)

**Shared Dependencies Conflict**: When host and remote use different Angular versions, shared dependencies can cause:
- Runtime errors
- Type mismatches
- Duplicate Angular instances
- Zone.js conflicts

### Strategy 1: Version Ranges (Minor Versions)

**Use Case**: Host on Angular 17.1, Remote on Angular 17.3

```javascript
// Both host and remote
shared: {
  '@angular/core': { 
    singleton: true, 
    strictVersion: false, // Allow flexibility
    requiredVersion: '^17.0.0' // Any 17.x.x
  },
}
```

> [!TIP]
> Minor version differences (17.1 vs 17.3) usually work with `strictVersion: false`.

### Strategy 2: Isolated Remotes (Major Versions)

**Use Case**: Host on Angular 17, Remote on Angular 14

**Don't share Angular** - each remote bundles its own:

```javascript
// Host
skip: [
  '@angular/core',
  '@angular/common',
  '@angular/router',
  'rxjs',
]
```

**Pros**: No conflicts | **Cons**: Larger bundles

### Strategy 3: Web Components Bridge

Wrap legacy remotes as Web Components:

```typescript
// Remote (Angular 14)
const element = createCustomElement(LegacyComponent, {
  injector: app.injector
});
customElements.define('legacy-component', element);
```

```typescript
// Host (Angular 17)
@Component({
  template: `<legacy-component></legacy-component>`,
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
```

### Compatibility Matrix

| Host | Remote | Strategy | Shared Angular | Works? |
|------|--------|----------|----------------|--------|
| v17 | v17.x | Version Ranges | ✅ Yes | ✅ Yes |
| v17 | v16 | Isolated | ❌ No | ✅ Yes |
| v17 | v14 | Isolated/Web Components | ❌ No | ✅ Yes |

### Migration Path Example

```
Phase 1: All on v14 (shared)
Phase 2: Host → v17, Remotes → v14 (isolated)
Phase 3: Remotes → v17 one by one (re-enable sharing)
Phase 4: All on v17 (shared, strict versioning)
```

### Practical Example: Loading Angular 14 Remote in Angular 17 Host

This example shows the **complete configuration** for loading an Angular 14 remote into your Angular 17 host.

#### Scenario
- **Host**: Angular 17 with Native Federation (current app)
- **Old Remote**: Angular 14 with Webpack Module Federation (legacy app)

#### Step 1: Create Angular 14 Remote (Separate Workspace)

Since you can't mix Angular versions in one NX workspace easily, the Angular 14 remote would typically be in a **separate repository** or workspace.

**Create Angular 14 app:**
```bash
# In a separate directory
npx @angular/cli@14 new angular14-remote --routing --style=css
cd angular14-remote

# Install Module Federation
npm install @angular-architects/module-federation@14 --save
```

**Configure as Module Federation Remote:**
```bash
ng add @angular-architects/module-federation --project angular14-remote --port 4203 --type remote
```

#### Step 2: Configure Angular 14 Remote

**`webpack.config.js` (Angular 14 Remote):**
```javascript
const ModuleFederationPlugin = require("webpack/lib/container/ModuleFederationPlugin");
const mf = require("@angular-architects/module-federation/webpack");
const path = require("path");

module.exports = {
  output: {
    uniqueName: "angular14Remote",
    publicPath: "auto"
  },
  optimization: {
    runtimeChunk: false
  },
  resolve: {
    alias: {
      ...mf.shareAll({
        singleton: false, // Don't share with host
        strictVersion: false,
        requiredVersion: false
      })
    }
  },
  plugins: [
    new ModuleFederationPlugin({
      name: "angular14Remote",
      filename: "remoteEntry.js",
      exposes: {
        './Component': './src/app/legacy/legacy.component.ts',
      },
      shared: {
        // DON'T share Angular - bundle it with remote
        // This prevents version conflicts
      }
    })
  ]
};
```

**`legacy.component.ts` (Angular 14 Remote):**
```typescript
import { Component } from '@angular/core';

@Component({
  selector: 'app-legacy',
  template: `
    <div style="padding: 20px; border: 2px solid #9C27B0; margin: 10px;">
      <h2>Angular 14 Legacy Remote</h2>
      <p>This component is running on Angular 14!</p>
      <p>Angular Version: {{ angularVersion }}</p>
      <button (click)="increment()">Count: {{ count }}</button>
    </div>
  `,
})
export class LegacyComponent {
  angularVersion = '14.2.0';
  count = 0;

  increment() {
    this.count++;
  }
}
```

**Serve Angular 14 Remote:**
```bash
ng serve --port 4203
```

#### Step 3: Configure Angular 17 Host to Load Angular 14 Remote

**`apps/host/federation.config.js`:**
```javascript
const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({
  
  remotes: {
    'legacy-remote': 'http://localhost:4202/remoteEntry.mjs',
    'angular14-remote': 'http://localhost:4203/remoteEntry.js', // Note: .js not .mjs
  },

  shared: {
    ...shareAll({ 
      singleton: true, 
      strictVersion: true, 
      requiredVersion: 'auto' 
    }),
  },

  skip: [
    'rxjs/ajax',
    'rxjs/fetch',
    'rxjs/testing',
    'rxjs/webSocket',
    // Don't try to share with Angular 14 remote
    // It bundles its own Angular
  ],
});
```

**`apps/host/src/app/app.routes.ts`:**
```typescript
import { Route } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';

export const appRoutes: Route[] = [
  {
    path: 'remote',
    loadChildren: () => import('remote/Routes').then(m => m!.remoteRoutes)
  },
  {
    path: 'legacy-remote',
    loadChildren: () => import('legacy-remote/Routes').then(m => m!.remoteRoutes)
  },
  {
    path: 'angular14',
    loadChildren: () => loadRemoteModule({
      remoteName: 'angular14Remote',
      remoteEntry: 'http://localhost:4203/remoteEntry.js',
      exposedModule: './Component'
    }).then(m => [{
      path: '',
      component: m.LegacyComponent
    }])
  },
  {
    path: '',
    component: NxWelcome
  }
];
```

#### Step 4: Handle Type Definitions

**`apps/host/src/decl.d.ts`:**
```typescript
declare module 'angular14Remote/Component' {
  export class LegacyComponent {}
}
```

#### Step 5: Verify Setup

**Start all applications:**
```bash
# Terminal 1 - Angular 17 Host
npx nx serve host

# Terminal 2 - Angular 17 Remote  
npx nx serve remote

# Terminal 3 - Angular 17 Legacy Remote
npx nx serve legacy-remote

# Terminal 4 - Angular 14 Remote (separate workspace)
cd ../angular14-remote
ng serve --port 4203
```

**Test the routes:**
- `http://localhost:4200/remote` → Angular 17 Native Federation ✅
- `http://localhost:4200/legacy-remote` → Angular 17 Webpack MF ✅
- `http://localhost:4200/angular14` → Angular 14 Webpack MF ✅

#### Key Configuration Differences

| Aspect | Angular 17 Remotes | Angular 14 Remote |
|--------|-------------------|-------------------|
| Entry File | `remoteEntry.mjs` | `remoteEntry.js` |
| Shared Angular | ✅ Yes | ❌ No (bundled) |
| Federation Type | Native/Webpack | Webpack only |
| Bundle Size | Smaller (shared) | Larger (isolated) |
| Compatibility | Same version | Any version |

#### Expected Bundle Sizes

```
Host (Angular 17):           ~500 KB (shared Angular)
Remote (Angular 17):         ~50 KB (uses host's Angular)
Legacy Remote (Angular 17):  ~50 KB (uses host's Angular)
Angular 14 Remote:           ~800 KB (bundles own Angular 14)
```

#### Troubleshooting

**Issue: "Cannot find remote angular14Remote"**
```javascript
// Solution: Check remote is running on port 4203
// Verify remoteEntry.js is accessible:
// http://localhost:4203/remoteEntry.js
```

**Issue: "Zone already loaded"**
```typescript
// Solution: In Angular 14 remote's index.html, remove zone.js
// The host will provide it
```

**Issue: "Styles not loading"**
```javascript
// Solution: Ensure Angular 14 remote uses inline styles
// or configure style loading in webpack.config.js
```

#### Production Considerations

**1. Build Angular 14 Remote:**
```bash
ng build --prod
# Deploy to: https://legacy-app.example.com/
```

**2. Update Host Config:**
```javascript
remotes: {
  'angular14-remote': 'https://legacy-app.example.com/remoteEntry.js',
}
```

**3. CORS Configuration:**
```javascript
// Angular 14 remote server must allow CORS
res.setHeader('Access-Control-Allow-Origin', 'https://main-app.example.com');
```

**4. Version Pinning:**
```json
// package.json in Angular 14 remote
{
  "dependencies": {
    "@angular/core": "14.2.12", // Pin exact version
    "@angular/common": "14.2.12"
  }
}
```

### Common Issues

**"NullInjectorError"**: Different DI systems → Use isolated strategy

**"Cannot find module"**: Version mismatch → Check `requiredVersion`

**Multiple Zone.js**: Both bundle it → `skip: ['zone.js']` in remotes

---

## Resources

- [Native Federation Documentation](https://www.npmjs.com/package/@angular-architects/native-federation)
- [Angular Architects Blog](https://www.angulararchitects.io/blog/)
- [NX Module Federation Guide](https://nx.dev/recipes/module-federation)
- [Module Federation Shared Libraries](https://webpack.js.org/concepts/module-federation/#shared)

---

## Troubleshooting & Common Issues

This section documents real-world errors encountered during the migration process and their resolutions.

### 1. Security Vulnerabilities (Koa & Module Federation)

**Error:**
`npm audit` reports vulnerabilities in `koa <=2.16.1` and `@module-federation/enhanced <=0.17.1`.

**Resolution:**
These vulnerabilities are fixed in newer versions. Ensure your `package.json` uses:
- `@module-federation/enhanced`: `^0.21.6` (or newer)
- This automatically pulls in `koa@3.0.3` (safe version)

If you see these warnings, run:
```bash
npm update
# or
npm audit fix
```

### 2. Peer Dependency Conflict (Vite vs Node Types)

**Error:**
```
npm error ERESOLVE could not resolve
npm error peerOptional @types/node@"^20.19.0 || >=22.12.0" from vite@7.2.4
npm error Found: @types/node@18.16.9
```

**Cause:**
Vite 7.x requires newer Node.js type definitions than what was installed (`18.16.9`).

**Resolution:**
Upgrade `@types/node` in `package.json` to a compatible version:
```json
"devDependencies": {
  "@types/node": "^20.19.0"
}
```
Then run `npm install`.

**Alternative Workaround:**
Use `--legacy-peer-deps` to ignore the conflict (not recommended for long term):
```bash
npm install --legacy-peer-deps
```

### 3. Native Federation Init Error

**Error:**
```
Error: path argument is undefined
```
When running: `npx nx g @angular-architects/native-federation:init new-host`

**Cause:**
The schematic expects an **existing project** to migrate. It cannot initialize a project that doesn't exist yet.

**Resolution:**
1. Create the project first:
   ```bash
   npx nx g @nx/angular:application new-host
   ```
2. Then run the init schematic:
   ```bash
   npx nx g @angular-architects/native-federation:init new-host --port=4200
   ```

### 4. Missing Vite Dependency

**Error:**
```
Cannot find module 'vite'
```
**When:** Running `nx serve` after migration.

**Cause:**
Native Federation relies on Vite, but it might not be installed automatically during migration.

**Resolution:**
Install Vite as a dev dependency:
```bash
npm install vite --save-dev
```

### 5. Missing Build Target

**Error:**
```
Project '...' does not support the 'build' target
```
**When:** Running `native-federation:init`.

**Cause:**
The project might be using a different builder or missing the `build` target in `project.json`.

**Resolution:**
Ensure `project.json` has a valid `build` target before migrating. If it's a new project, generate it with `@nx/angular:app`.

### 6. Linting Errors (Module Boundaries)

**Error:**
```
error: Imports of apps are forbidden @nx/enforce-module-boundaries
```

**Cause:**
Importing code directly from one app into another (e.g., `import { ... } from '../../apps/remote/...'`).

**Resolution:**
- **Do not** import app code directly.
- Use **NX Libraries** (`libs/`) for shared code.
- For Module Federation, use **dynamic imports** with the configured remote name (e.g., `import('remote/Routes')`).

### 7. Setup MF Error: "Cannot read properties of null"

**Error:**
```
NX Cannot read properties of null (reading 'replace')
```
**When:** Running `npx nx g @nx/angular:setup-mf ...`

**Cause:**
The project you are trying to setup does not exist. `setup-mf` converts an **existing** app; it does not create a new one.

**Resolution:**
Create the app first, then run the setup command:
```bash
# 1. Create the app
npx nx g @nx/angular:app my-remote

# 2. Convert to remote
npx nx g @nx/angular:setup-mf my-remote --mfType=remote
```

### 8. TypeScript Config Error: "Cannot read file tsconfig.base.json"

**Error:**
```
NX error TS5012: Cannot read file '.../apps/tsconfig.base.json': 
ENOENT: no such file or directory
```
**When:** Running `nx serve` or `nx build`
testing
**Cause:**
The `tsconfig.json` in your app has an incorrect `extends` path. It's looking for `tsconfig.base.json` in the wrong directory.

**Resolution:**
Fix the `extends` path in `apps/your-app/tsconfig.json`:
```json
{
  "extends": "../../tsconfig.base.json",  // Must go up 2 levels from apps/your-app/
  // ...
}
```

