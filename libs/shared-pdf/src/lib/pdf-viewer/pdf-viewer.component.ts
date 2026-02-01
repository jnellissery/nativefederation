import { Component, ElementRef, Input, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as pdfjsLib from 'pdfjs-dist';

@Component({
    selector: 'lib-pdf-viewer',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './pdf-viewer.component.html',
    styleUrls: ['./pdf-viewer.component.css'],
})
export class PdfViewerComponent implements AfterViewInit {
    @Input() src = '';
    @ViewChild('pdfCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

    ngAfterViewInit(): void {
        // Determine worker path. Ideally this should be configurable.
        // For now we assume it's served at /assets/pdf.worker.mjs
        // We set it on the library object.
        (pdfjsLib.GlobalWorkerOptions as any).workerSrc = '/assets/pdf.worker.mjs';

        if (this.src) {
            this.loadPdf();
        }
    }

    async loadPdf() {
        if (!this.canvasRef) return;

        try {
            const loadingTask = pdfjsLib.getDocument(this.src);
            const pdf = await loadingTask.promise;
            console.log('PDF loaded');

            // Fetch the first page
            const pageNumber = 1;
            const page = await pdf.getPage(pageNumber);
            console.log('Page loaded');

            const scale = 1.5;
            const viewport = page.getViewport({ scale: scale });

            // Prepare canvas using PDF page dimensions
            const canvas = this.canvasRef.nativeElement;
            const context = canvas.getContext('2d');
            if (!context) return;

            canvas.height = viewport.height;
            canvas.width = viewport.width;

            // Render PDF page into canvas context
            const renderContext = {
                canvasContext: context,
                viewport: viewport,
                canvas: null, // Required by type definition when using canvasContext
            };
            const renderTask = page.render(renderContext as any); // Cast to any to avoid strict type checks if versions mismatch
            await renderTask.promise;
            console.log('Page rendered');
        } catch (error) {
            console.error('Error loading PDF:', error);
        }
    }
}
