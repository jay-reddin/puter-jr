// core.test.ts - Tests for Puter core methods (print, randName, exit)
import { describe, expect, it, vi } from 'vitest';
import { puter } from './testUtils';

describe('Puter Core Methods', () => {

    it('should print text to document', () => {
        document.body.innerHTML = '';
        puter.print('Hello, Puter!');
        expect(document.body.innerHTML).toContain('Hello, Puter!');
    });

    it('should generate a random name', () => {
        const name = puter.randName();
        expect(typeof name).toBe('string');
        expect(name.split('-').length).toBe(3);
    });

    it('should exit without error', () => {
        const spy = vi.spyOn(globalThis.parent, 'postMessage');
        puter.exit(0);
        expect(spy).toHaveBeenCalled();
        spy.mockRestore();
    });
});