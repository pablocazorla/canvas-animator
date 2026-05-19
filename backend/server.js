import express from "express";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import { v4 as uuidv4 } from "uuid";
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";

ffmpeg.setFfmpegPath(ffmpegPath);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
const server = createServer(app);
const wss = new WebSocketServer({ server });

const TEMP_DIR = path.join(__dirname, "temp");
const OUTPUT_DIR = path.join(__dirname, "output");

fs.mkdirSync(TEMP_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const sessions = new Map();

wss.on("connection", (ws) => {
  const sessionId = uuidv4();
  console.log(`Client connected: ${sessionId}`);

  sessions.set(sessionId, {
    frames: [],
    fps: 60,
    width: 1920,
    height: 1080,
  });

  ws.on("message", async (message) => {
    try {
      const data = JSON.parse(message.toString());
      const session = sessions.get(sessionId);

      if (!session) return;

      if (data.type === "frame") {
        const base64Data = data.img.replace(
          /^data:image\/(png|jpeg);base64,/,
          ""
        );
        session.frames.push({
          number: data.frame,
          buffer: Buffer.from(base64Data, "base64"),
        });
      } else if (data.type === "finishRecording") {
        console.log(
          `Finishing recording for ${sessionId}. Frames: ${session.frames.length}`
        );

        const frameDir = path.join(TEMP_DIR, sessionId);
        fs.mkdirSync(frameDir, { recursive: true });

        for (const frame of session.frames) {
          const framePath = path.join(
            frameDir,
            `frame_${String(frame.number).padStart(6, "0")}.png`
          );
          fs.writeFileSync(framePath, frame.buffer);
        }

        const outputFileName = `video_${sessionId}.mp4`;
        const outputPath = path.join(OUTPUT_DIR, outputFileName);

        const ffmpegCommand = ffmpeg()
          .input(path.join(frameDir, "frame_%06d.png"))
          .inputOptions(["-framerate", String(session.fps)])
          .outputOptions([
            "-c:v",
            "libx264",
            "-preset",
            "slow",
            "-crf",
            "0",
            "-tune",
            "animation",
            "-pix_fmt",
            "yuv420p",
          ])
          .on("end", () => {
            console.log(`Video created: ${outputFileName}`);
            ws.send(
              JSON.stringify({
                type: "videoReady",
                url: `/download/${outputFileName}`,
              })
            );

            fs.rmSync(frameDir, { recursive: true, force: true });
            session.frames = [];
          })
          .on("error", (err) => {
            console.error("FFmpeg error:", err.message);
            ws.send(
              JSON.stringify({
                type: "error",
                message: err.message,
              })
            );
          })
          .save(outputPath);
      }
    } catch (err) {
      console.error("Error processing message:", err);
    }
  });

  ws.on("close", () => {
    console.log(`Client disconnected: ${sessionId}`);
    sessions.delete(sessionId);
  });
});

app.get("/download/:filename", (req, res) => {
  const filePath = path.join(OUTPUT_DIR, req.params.filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "Video not found" });
  }

  res.download(filePath, (err) => {
    if (!err) {
      fs.unlinkSync(filePath);
      console.log(`Video downloaded and deleted: ${req.params.filename}`);
    }
  });
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
