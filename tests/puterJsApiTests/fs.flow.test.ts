// fs.flow.test.ts - Comprehensive File workflow test
import { describe, expect, it } from 'vitest';
import { puter } from './testUtils';
describe('File Flow', () => {

    it('should perform full file workflow', async () => {
        // Create file
        await expect(puter.fs.write('/flow.txt', 'hello')).resolves.toBeDefined();

        // Write content
        await expect(puter.fs.write('/flow.txt', 'world')).resolves.toBeDefined();

        // Read content
        const blob = await puter.fs.read('/flow.txt');
        const text = await blob.text();
        expect(text).toBe('world');

        // Move file
        await expect(puter.fs.move('/flow.txt', '/flow2.txt')).resolves.toBeDefined();

        // Delete file
        await expect(puter.fs.delete('/flow2.txt')).resolves.toBeUndefined();

        // Verify deletion
        await expect(puter.fs.read('/flow2.txt')).rejects.toBeDefined();
    });
});