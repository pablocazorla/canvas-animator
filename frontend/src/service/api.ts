const WS_URL = "ws://localhost:3001";

let ws: WebSocket | null = null;
const pendingMessages: string[] = [];

const connect = (): WebSocket => {
  if (ws && ws.readyState === WebSocket.OPEN) return ws;
  if (ws && ws.readyState === WebSocket.CONNECTING) return ws;

  ws = new WebSocket(WS_URL);

  ws.onopen = () => {
    console.log("[WS] Connected");
    while (pendingMessages.length > 0) {
      ws!.send(pendingMessages.shift()!);
    }
  };

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.type === "videoReady") {
      const a = document.createElement("a");
      a.href = `http://localhost:3001${data.url}`;
      a.download = "recording.mp4";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else if (data.type === "error") {
      console.error("[WS] Backend error:", data.message);
    }
  };

  ws.onerror = (err) => console.error("[WS] Error:", err);

  ws.onclose = () => {
    console.log("[WS] Disconnected");
    ws = null;
  };

  return ws;
};

const enqueue = (payload: object) => {
  const socket = connect();
  const msg = JSON.stringify(payload);

  if (socket.readyState === WebSocket.OPEN) {
    socket.send(msg);
  } else {
    pendingMessages.push(msg);
  }
};

export const sendFrame = (canvas: HTMLCanvasElement, frameNumber: number) => {
  enqueue({
    type: "frame",
    frame: frameNumber,
    img: canvas.toDataURL("image/png"),
  });
};

export const finishRecording = () => {
  enqueue({ type: "finishRecording" });
};
