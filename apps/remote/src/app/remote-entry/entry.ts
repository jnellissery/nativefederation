import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NxWelcome } from './nx-welcome';
import { AuthService } from '@migration-demo/shared-services';
import { PdfTestComponent } from '../pdf-test/pdf-test.component';

@Component({
    standalone: true,
    imports: [CommonModule, NxWelcome, PdfTestComponent],
    selector: 'app-remote-entry',
    template: `
    <div style="padding: 20px; border: 2px solid #4CAF50; margin: 10px;">
      <h2>Native Federation Remote</h2>
      <p><strong>AuthService Instance ID:</strong> {{ authService.instanceId }}</p>
      <p><strong>Current User:</strong> {{ authService.user || 'Not logged in' }}</p>
      <button (click)="login()">Login as "NativeUser"</button>
      <button (click)="logout()">Logout</button>
      
      <hr style="margin: 20px 0;">
      
      <h3>PDF Viewer Test</h3>
      <app-pdf-test></app-pdf-test>
    </div>
    <app-nx-welcome></app-nx-welcome>
  `,
})
export class RemoteEntry {
    authService = inject(AuthService);

    login() {
        this.authService.login('NativeUser');
    }

    logout() {
        this.authService.logout();
    }
}
