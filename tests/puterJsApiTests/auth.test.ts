// auth.test.ts - Tests for Puter Auth module (signIn, signOut, isSignedIn, getUser)
import { describe, expect, it } from 'vitest';
import { puter } from './testUtils';

describe('Puter Auth Module', () => {

    it('should sign in (success)', async () => {
        await expect(puter.auth.signIn()).resolves.toBe(true);
    });

    it('should sign out without error', () => {
        expect(() => puter.auth.signOut()).not.toThrow();
    });

    it('should check if signed in', () => {
        const signedIn = puter.auth.isSignedIn();
        expect(typeof signedIn).toBe('boolean');
    });

    it('should get user info (success)', async () => {
        await expect(puter.auth.getUser()).resolves.toBeDefined();
    });
});