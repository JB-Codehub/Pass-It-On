import { spawn } from "node:child_process";
import { BadRequestException } from "@nestjs/common";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
export function videoBytes(value: string): Promise<Buffer> {
  const bytes = Buffer.from(value, "base64");
  if (
    bytes.length > 6 * 1024 * 1024 ||
    bytes.toString("ascii", 4, 8) !== "ftyp"
  )
    throw new BadRequestException("Choose an MP4 clip up to 6 MB.");
  return new Promise((resolve, reject) => {
    const child = spawn(
      ffmpeg.path,
      [
        "-nostdin",
        "-loglevel",
        "error",
        "-protocol_whitelist",
        "pipe",
        "-f",
        "mov",
        "-i",
        "pipe:0",
        "-map",
        "0:v:0",
        "-map",
        "0:a:0?",
        "-map_metadata",
        "-1",
        "-map_chapters",
        "-1",
        "-t",
        "60",
        "-c",
        "copy",
        "-f",
        "mp4",
        "-movflags",
        "frag_keyframe+empty_moov",
        "pipe:1",
      ],
      { stdio: ["pipe", "pipe", "ignore"], windowsHide: true },
    );
    const parts: Buffer[] = [];
    let length = 0;
    const timer = setTimeout(() => child.kill(), 12000);
    child.stdout.on("data", (chunk: Buffer) => {
      length += chunk.length;
      if (length > 8 * 1024 * 1024) child.kill();
      else parts.push(chunk);
    });
    child.stdin.on("error", () => {});
    child.stdin.end(bytes);
    child.on("error", () => {
      clearTimeout(timer);
      reject(new BadRequestException("Video processing unavailable."));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0 || !length || length > 8 * 1024 * 1024)
        reject(new BadRequestException("Unable to read this MP4 clip."));
      else resolve(Buffer.concat(parts));
    });
  });
}
