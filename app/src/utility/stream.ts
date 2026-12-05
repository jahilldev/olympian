/**
 * The `data` of each event in a server-sent-event stream. Events are separated by a blank line
 * and may arrive cut anywhere, so the unfinished tail is carried to the next chunk.
 */
export async function* serverSentEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let unfinished = '';

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      return;
    }

    const frames = (unfinished + decoder.decode(value, { stream: true })).split('\n\n');

    unfinished = frames.pop() ?? '';

    for (const frame of frames) {
      const data = frame
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n');

      if (data) {
        yield data;
      }
    }
  }
}
