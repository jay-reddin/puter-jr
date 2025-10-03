// ai.test.ts - Tests for Puter AI module (chat, img2txt, txt2img, txt2speech)
import { describe, expect, it } from 'vitest';
import { puter } from './testUtils';

describe('Puter AI Module', () => {

    it('should handle chat API (success/error)', async () => {
        await expect(puter.ai.chat('Hello, AI!')).resolves.toBeDefined();
        await expect(puter.ai.chat(null as any)).rejects.toBeDefined();
    });

    it('should handle img2txt API (success/error)', async () => {
        await expect(puter.ai.img2txt('data:image/png;base64,xxx')).resolves.toBeDefined();
        await expect(puter.ai.img2txt(null as any)).rejects.toBeDefined();
    });

    it('should handle txt2img API (success/error)', async () => {
        await expect(puter.ai.txt2img('A cat on a roof')).resolves.toBeDefined();
        await expect(puter.ai.txt2img(null as any)).rejects.toBeDefined();
    });

    it('should handle txt2speech API (success/error)', async () => {
        await expect(puter.ai.txt2speech('Hello world')).resolves.toBeDefined();
        await expect(puter.ai.txt2speech(null as any)).rejects.toBeDefined();
    });
});