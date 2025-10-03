// apps.flow.test.ts - Comprehensive App workflow test
import { describe, expect, it } from 'vitest';
import { puter } from './testUtils';


describe('App Flow', () => {

    it('should perform full app workflow', async () => {
        // Create app
        await expect(puter.apps.create('FlowApp', 'https://example.com/index.html')).resolves.toBeDefined();

        // Get app
        await expect(puter.apps.get('FlowApp')).resolves.toBeDefined();

        // Update app
        await expect(puter.apps.update('FlowApp', { title: 'Updated FlowApp' })).resolves.toBeDefined();

        // List apps
        const apps = await puter.apps.list();
        expect(Array.isArray(apps)).toBe(true);

        // Delete app
        await expect(puter.apps.delete('FlowApp')).resolves.toBeDefined();
    });
});