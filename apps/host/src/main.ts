import { initFederation } from '@angular-architects/native-federation';

async function getDynamicManifest(baseManifestPath: string) {
    try {
        const response = await fetch(baseManifestPath);
        if (!response.ok) {
            throw new Error(`Failed to fetch manifest: ${response.statusText}`);
        }
        const baseManifest = await response.json();

        // Identify context route
        const context = window.location.pathname;

        // Add logic to "concat" or extend the manifest
        const dynamicRemotes: Record<string, string> = {};

        // Example: Add a remote if the user is on a specific path
        if (context.startsWith('/special')) {
            dynamicRemotes['special-remote'] = 'http://localhost:4205/remoteEntry.json';
        }

        return { ...baseManifest, ...dynamicRemotes };
    } catch (err) {
        console.warn('Could not load dynamic manifest, falling back to original path', err);
        return baseManifestPath;
    }
}

async function bootstrap() {
    try {
        const manifest = await getDynamicManifest('/federation.manifest.json');
        await initFederation(manifest);
        await import('./bootstrap');
    } catch (err) {
        console.error('Federation initialization failed', err);
    }
}

bootstrap();
