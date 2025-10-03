// hosting.test.ts - Tests for Puter Hosting module (create, delete, get, list, update)
import { describe, expect, it } from 'vitest';
import { puter } from './testUtils';

describe('Puter Hosting Module', () => {

    it('should create a subdomain (success/error)', async () => {
        await expect(puter.hosting.create('testsubdomain', '/public')).resolves.toBeDefined();
        await expect(puter.hosting.create(null as any, null as any)).rejects.toBeDefined();
    });

    it('should delete a subdomain (success/error)', async () => {
        await expect(puter.hosting.delete('testsubdomain')).resolves.toBeDefined();
        await expect(puter.hosting.delete(null as any)).rejects.toBeDefined();
    });

    it('should get a subdomain (success/error)', async () => {
        await expect(puter.hosting.get('testsubdomain')).resolves.toBeDefined();
        await expect(puter.hosting.get(null as any)).rejects.toBeDefined();
    });

    it('should list subdomains', async () => {
        await expect(puter.hosting.list()).resolves.toBeDefined();
    });

    it('should update a subdomain (success/error)', async () => {
        await expect(puter.hosting.update('testsubdomain', '/public')).resolves.toBeDefined();
        await expect(puter.hosting.update(null as any, null as any)).rejects.toBeDefined();
    });
});