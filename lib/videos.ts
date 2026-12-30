import { CustomSource, Input, MP4, QTFF, WEBM } from "mediabunny";
import { maxSeconds, videoLengthError, videoReadError } from "./application";
import { bucket } from "./server";

// Read just the container and track data. A phone recording can be larger than Worker memory.
export async function inspectVideo(key:string, size:number) {
  let reads = 0;
  let bytes = 0;
  const source = new CustomSource({
    getSize: () => size,
    prefetchProfile: "fileSystem",
    maxCacheSize: 4 * 1024 * 1024,
    async read(start, end) {
      bytes += end - start;
      if (++reads > 120 || bytes > 32 * 1024 * 1024) throw new Error("Excessive metadata");
      const object = await bucket().get(key, {range:{offset:start,length:end-start}});
      if (!object) throw new Error("Missing video");
      return new Uint8Array(await object.arrayBuffer());
    },
  });
  const input = new Input({source, formats:[MP4,QTFF,WEBM]});
  try {
    const format = await input.getFormat();
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.getDisplayWidth()) || !(await track.getDisplayHeight())) {
      return {error:videoReadError};
    }
    const duration = await input.computeDuration();
    if (!Number.isFinite(duration) || duration <= 0) return {error:videoReadError};
    if (duration > maxSeconds) return {error:videoLengthError};
    const contentType = format === WEBM ? "video/webm" : format === QTFF ? "video/quicktime" : "video/mp4";
    return {duration, contentType};
  } catch {
    return {error:videoReadError};
  } finally {
    input.dispose();
  }
}
