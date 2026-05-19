import { FPS, RESOLUTION } from "@/config";
import type { Mode } from "@/models/renderer";
import * as testProject from "@/projects/test";
import { finishRecording, sendFrame } from "./service/api";

let mode: Mode = "edit";
let isRecording: boolean = false;
let isPlaying: boolean = false;
let frameCounter: number = 0;

const canvas: HTMLCanvasElement = document.getElementById(
  "my-canvas",
) as HTMLCanvasElement;
const ctx: CanvasRenderingContext2D = canvas.getContext(
  "2d",
) as CanvasRenderingContext2D;

const $tools = document.getElementById("tools-1") as HTMLDivElement;
const $modeButton = document.getElementById("mode-button") as HTMLButtonElement;
const $recordButton = document.getElementById(
  "record-button",
) as HTMLButtonElement;
const $playButton = document.getElementById("play-button") as HTMLButtonElement;
const $frameCounter = document.getElementById(
  "frame-counter",
) as HTMLSpanElement;
const $secondsCounter = document.getElementById(
  "seconds-counter",
) as HTMLSpanElement;

const updateFrameCounterUI = (newValue) => {
  $frameCounter.textContent = newValue.toString();
  $secondsCounter.textContent = Math.round(newValue / FPS).toString();
};

const updateUI = () => {
  $tools.className = `tools-1 ${mode}`;
  $modeButton.textContent = `Modo Grabación ${mode === "edit" ? "OFF" : "ON"}`;
  $recordButton.textContent = `${isRecording ? "GRABANDO" : "GRABAR"}`;
  $playButton.textContent = `${isPlaying ? "STOP" : "PLAY"}`;
  updateFrameCounterUI(frameCounter);
};

updateUI();

/****************************************/

let fpsInterval = 1000 / FPS;
let lastTime = 0;

const render = (time: number = 0) => {
  if (isPlaying || isRecording) {
    requestAnimationFrame(render);

    const elapsed = time - lastTime;

    // Use a small threshold to avoid skipping frames on 60Hz monitors
    if (elapsed >= fpsInterval - 0.1) {
      lastTime = time - (elapsed % fpsInterval);

      ctx.clearRect(0, 0, RESOLUTION.width, RESOLUTION.height);
      testProject?.update();
      testProject?.render(ctx);

      frameCounter++;
      updateFrameCounterUI(frameCounter);

      if (isRecording) {
        sendFrame(canvas, frameCounter);
      }
    }
  }
};

/*****/
$modeButton.addEventListener("click", () => {
  mode = mode === "edit" ? "record" : "edit";
  frameCounter = 0;

  if (mode === "edit") {
    fpsInterval = 1000 / FPS;
  } else {
    fpsInterval = 1;
  }
  updateUI();
});

$playButton.addEventListener("click", () => {
  isPlaying = !isPlaying;
  frameCounter = 0;
  updateUI();

  if (isPlaying) {
    lastTime = performance.now();
    render(lastTime);
  }
});

$recordButton.addEventListener("click", () => {
  isRecording = !isRecording;
  frameCounter = 0;
  updateUI();

  if (isRecording) {
    lastTime = performance.now();
    render(lastTime);
  }
  if (!isRecording) {
    finishRecording();
  }
});
