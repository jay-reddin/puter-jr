// kv.flow.test.ts - Comprehensive KV workflow test
import { describe, expect, it } from 'vitest';
import { puter } from './testUtils';
describe('KV Flow', () => {

    it('should perform full KV workflow', async () => {
        // Set a number
        await expect(puter.kv.set('counter', 1)).resolves.toBe(true);

        // Increment it
        await expect(puter.kv.incr('counter', 1)).resolves.toBe(2);

        // Get it
        await expect(puter.kv.get('counter')).resolves.toBe(2);

        // Delete it
        await expect(puter.kv.del('counter')).resolves.toBe(true);

        // Verify deletion
        await expect(puter.kv.get('counter')).resolves.toBeUndefined();
    });
});