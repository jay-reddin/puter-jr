// hosting.flow.test.ts - Comprehensive Hosting workflow test
import { describe, expect, it } from 'vitest';
import { puter } from './testUtils';

describe('Hosting Flow', () => {

    it('should perform full hosting workflow', async () => {
        // Create subdomain
        await expect(puter.hosting.create('flowdomain', '/public')).resolves.toBeDefined();

        // Get subdomain
        await expect(puter.hosting.get('flowdomain')).resolves.toBeDefined();

        // Update subdomain
        await expect(puter.hosting.update('flowdomain', '/public')).resolves.toBeDefined();

        // Delete subdomain
        await expect(puter.hosting.delete('flowdomain')).resolves.toBeDefined();
    });
});