/**
 * Private lesson videos, one page each: /droppablesecret/<code> (e.g. C2.04).
 *
 * This repo is public and anyone with a Mux playback id can watch the video,
 * so the ids are NOT here. They live in the Vercel env var LESSON_VIDEOS as
 * comma-separated pairs: "C2.04=<playback id>,C2.05=<playback id>".
 * To add a lesson: add its pair there and redeploy.
 */
export function findLesson(code: string) {
  const wanted = code.trim().toUpperCase();
  for (const pair of (process.env.LESSON_VIDEOS ?? "").split(",")) {
    const [name, id] = pair.split("=").map((x) => x.trim());
    if (name && id && name.toUpperCase() === wanted) return { code: name, playbackId: id };
  }
  return null;
}
