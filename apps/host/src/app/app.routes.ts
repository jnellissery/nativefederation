import { NxWelcome } from './nx-welcome';
import { Route } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';
import { loadRemote } from '@module-federation/enhanced/runtime';

export const appRoutes: Route[] = [
  {
    path: 'remote',
    loadChildren: () => loadRemoteModule('remote', './Routes').then(m => m.remoteRoutes)
  },
  {
    path: 'remote-mfe',
    loadChildren: () => loadRemoteModule('remote-mfe', './Routes').then(m => m.remoteRoutes)
  },
  {
    path: 'legacy-remote',
    loadChildren: () => loadRemote('legacy-remote/Routes').then((m: any) => m.remoteRoutes)
  },
  {
    path: '',
    component: NxWelcome
  }
];
