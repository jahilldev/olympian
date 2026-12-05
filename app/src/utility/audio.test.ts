import { describe, expect, it } from 'vitest';
import { wavFile } from './audio';

describe('wavFile', () => {
  it('writes a 16-bit mono WAV whose header matches its samples', async () => {
    const wav = wavFile(new Float32Array([0, 1, -1, 2]), 16_000);
    const view = new DataView(await wav.arrayBuffer());
    const text = (offset: number) =>
      String.fromCharCode(...[0, 1, 2, 3].map((index) => view.getUint8(offset + index)));

    expect(wav.type).toBe('audio/wav');
    expect(text(0)).toBe('RIFF');
    expect(text(8)).toBe('WAVE');
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(16_000);
    expect(view.getUint32(40, true)).toBe(8);
    expect(view.getInt16(44, true)).toBe(0);
    expect(view.getInt16(46, true)).toBe(0x7fff);
    expect(view.getInt16(48, true)).toBe(-0x7fff);
    // A sample past full scale is clipped, not wrapped round to the opposite sign.
    expect(view.getInt16(50, true)).toBe(0x7fff);
  });
});
