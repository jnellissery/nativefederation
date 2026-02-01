import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NxWelcome } from './nx-welcome';
import { AuthService } from '@migration-demo/shared-services';

@Component({
  standalone: true,
  imports: [CommonModule, NxWelcome],
  selector: 'app-legacy-remote-entry',
  template: `
    <div style="padding: 20px; border: 2px solid #FF9800; margin: 10px;">
      <h2>Legacy Webpack MF Remote</h2>
      <p><strong>AuthService Instance ID:</strong> {{ authService.instanceId }}</p>
      <p><strong>Current User:</strong> {{ authService.user || 'Not logged in' }}</p>
      <button (click)="login()">Login as "LegacyUser"</button>
      <button (click)="logout()">Logout</button>
    </div>
    <app-nx-welcome></app-nx-welcome>
  `,
})
export class RemoteEntryComponent {
  authService = inject(AuthService);

  login() {
    this.authService.login('LegacyUser');
  }

  logout() {
    this.authService.logout();
  }
}
