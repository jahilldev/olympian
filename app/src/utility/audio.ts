import { RECORDING_SAMPLE_RATE } from '../model';

/**
 * Mono samples as a 16-bit WAV file. Transcription servers all read WAV; what a phone's recorder
 * produces (WebM, MP4) is not read by every one of them.
 */
export function wavFile(samples: Float32Array, sampleRate = RECORDING_SAMPLE_RATE): Blob {
  const headerBytes = 44;
  const view = new DataView(new ArrayBuffer(headerBytes + samples.length * 2));
  const writeText = (offset: number, text: string) =>
    [...text].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));

  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  samples.forEach((sample, index) => {
    const clipped = Math.max(-1, Math.min(1, sample));

    view.setInt16(headerBytes + index * 2, clipped * 0x7fff, true);
  });

  return new Blob([view], { type: 'audio/wav' });
}

/** A recording, in whatever format the browser made it, as a WAV file at the rate speech is sent at. */
export async function recordingAsWav(recording: Blob): Promise<Blob> {
  const decoder = new AudioContext();
  const decoded = await decoder.decodeAudioData(await recording.arrayBuffer());

  void decoder.close();

  const resampler = new OfflineAudioContext(
    1,
    Math.ceil(decoded.duration * RECORDING_SAMPLE_RATE),
    RECORDING_SAMPLE_RATE,
  );
  const source = resampler.createBufferSource();

  source.buffer = decoded;
  source.connect(resampler.destination);
  source.start();

  return wavFile((await resampler.startRendering()).getChannelData(0));
}
