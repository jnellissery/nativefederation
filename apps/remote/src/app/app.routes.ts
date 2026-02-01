export const appRoutes = [
    {
        path: '',
        loadComponent: () => import('./remote-entry/entry').then(m => m.RemoteEntry)
    },
    {
        path: 'pdf-test',
        loadComponent: () => import('./pdf-test/pdf-test.component').then(m => m.PdfTestComponent)
    }
];
