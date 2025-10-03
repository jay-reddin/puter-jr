// fs.test.ts - Tests for Puter FileSystem module (copy, delete, getReadURL, mkdir, move, read, readdir, rename, space, stat, upload, write)
import { describe, expect, it } from 'vitest';
import { puter } from './testUtils';

describe('Puter FileSystem Module', () => {

    it('should copy a file (success/error)', async () => {
        await expect(puter.fs.copy('/src.txt', '/dest.txt')).resolves.toBeDefined();
        await expect(puter.fs.copy(null as any, null as any)).rejects.toBeDefined();
    });

    it('should delete a file (success/error)', async () => {
        await expect(puter.fs.delete('/dest.txt')).resolves.toBeUndefined();
        await expect(puter.fs.delete(null as any)).rejects.toBeDefined();
    });

    it('should get read URL (success/error)', async () => {
        await expect(puter.fs.getReadURL('/src.txt')).resolves.toBeDefined();
        await expect(puter.fs.getReadURL(null as any)).rejects.toBeDefined();
    });

    it('should mkdir (success/error)', async () => {
        await expect(puter.fs.mkdir('/newdir')).resolves.toBeDefined();
        await expect(puter.fs.mkdir(null as any)).rejects.toBeDefined();
    });

    it('should move a file (success/error)', async () => {
        await expect(puter.fs.move('/src.txt', '/newdir/dest.txt')).resolves.toBeDefined();
        await expect(puter.fs.move(null as any, null as any)).rejects.toBeDefined();
    });

    it('should read a file (success/error)', async () => {
        await expect(puter.fs.read('/src.txt')).resolves.toBeDefined();
        await expect(puter.fs.read(null as any)).rejects.toBeDefined();
    });

    it('should readdir (success/error)', async () => {
        await expect(puter.fs.readdir('/newdir' as any)).resolves.toBeDefined();
        await expect(puter.fs.readdir(null as any)).rejects.toBeDefined();
    });

    it('should rename a file (success/error)', async () => {
        await expect(puter.fs.rename('/src.txt', 'renamed.txt')).resolves.toBeDefined();
        await expect(puter.fs.rename(null as any, null as any)).rejects.toBeDefined();
    });

    it('should get space info', async () => {
        await expect(puter.fs.space()).resolves.toBeDefined();
    });

    it('should stat a file (success/error)', async () => {
        await expect(puter.fs.stat('/src.txt')).resolves.toBeDefined();
        await expect(puter.fs.stat(null as any)).rejects.toBeDefined();
    });

    it('should upload files (success/error)', async () => {
        await expect(puter.fs.upload([new Blob(['test'])], '/newdir')).resolves.toBeDefined();
        await expect(puter.fs.upload(null as any, null as any)).rejects.toBeDefined();
    });

    it('should write a file (success/error)', async () => {
        await expect(puter.fs.write('/src.txt', 'data')).resolves.toBeDefined();
        await expect(puter.fs.write(null as any, null as any)).rejects.toBeDefined();
    });
});