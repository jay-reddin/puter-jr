// apps.test.ts - Tests for Puter Apps module (create, delete, get, list, update)
import { describe, expect, it } from 'vitest';
import { puter } from './testUtils';

describe('Puter Apps Module', () => {
    it('should create an app (success/error)', async () => {
        await expect(puter.apps.create('TestApp', 'https://example.com/index.html')).resolves.toBeDefined();
        await expect(puter.apps.create(null as any, null as any)).rejects.toBeDefined();
    });

    it('should delete an app (success/error)', async () => {
        await expect(puter.apps.delete('TestApp')).resolves.toBeDefined();
        await expect(puter.apps.delete(null as any)).rejects.toBeDefined();
    });

    it('should get an app (success/error)', async () => {
        await expect(puter.apps.get('TestApp')).resolves.toBeDefined();
        await expect(puter.apps.get(null as any)).rejects.toBeDefined();
    });

    it('should list apps (success)', async () => {
        await expect(puter.apps.list()).resolves.toBeDefined();
    });

    it('should update an app (success/error)', async () => {
        await expect(puter.apps.update('TestApp', { title: 'Updated Title' })).resolves.toBeDefined();
        await expect(puter.apps.update(null as any, null as any)).rejects.toBeDefined();
    });
});