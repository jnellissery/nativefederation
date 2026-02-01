import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PdfViewerComponent } from '@migration-demo/shared-pdf';

@Component({
    selector: 'app-pdf-test',
    standalone: true,
    imports: [CommonModule, PdfViewerComponent],
    template: `
    <h1>Remote PDF Test</h1>
    <div style="height: 600px; border: 1px solid #ccc;">
        <!-- Using a sample PDF that we assume exists or passing an external one for testing -->
        <!-- Since we don't have a local sample yet, let's use a dummy one or expect 404 but verify worker loads -->
       <lib-pdf-viewer src="assets/sample.pdf"></lib-pdf-viewer>
    </div>
    <p>Please ensure 'assets/sample.pdf' exists in apps/remote/public/sample.pdf to see a real PDF.</p>
  `,
    styles: [],
})
export class PdfTestComponent { }
