let angle = 0;

const update = () => {
  angle += 0.05;
};

const render = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#1a1a2e";
  ctx.fillRect(0, 0, 1920, 1080);

  const x = 960 + Math.cos(angle) * 300;
  const y = 540 + Math.sin(angle) * 200;

  ctx.beginPath();
  ctx.arc(x, y, 50, 0, Math.PI * 2);
  ctx.fillStyle = "#e94560";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(960, 540, 100, 0, Math.PI * 2);
  ctx.strokeStyle = "#0f3460";
  ctx.lineWidth = 4;
  ctx.stroke();
};

export { update, render };
