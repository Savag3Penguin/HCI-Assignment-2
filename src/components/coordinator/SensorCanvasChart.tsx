import { useEffect, useRef } from "react";
import type { WearableReading } from "../../wearable/types";

type MonitoringTone =
  | "Monitoring"
  | "Review Required"
  | "Urgent Assistance"
  | "Disconnected or Unknown";

const colors: Record<MonitoringTone, string> = {
  Monitoring: "#0d9488",
  "Review Required": "#d97706",
  "Urgent Assistance": "#dc2626",
  "Disconnected or Unknown": "#d97706",
};

export default function SensorCanvasChart({
  sensorName,
  readings,
  status,
}: {
  sensorName: string;
  readings: WearableReading[];
  status: MonitoringTone;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const points = readings
      .map((reading) => ({
        value: Number(reading.value),
        time: new Date(reading.recordedAt),
        unit: reading.unit,
      }))
      .filter((point) => Number.isFinite(point.value) && Number.isFinite(point.time.getTime()));

    const draw = () => {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(bounds.width * ratio);
      canvas.height = Math.round(bounds.height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const width = bounds.width;
      const height = bounds.height;
      const left = 48;
      const right = 10;
      const top = 12;
      const bottom = 38;
      const plotWidth = Math.max(1, width - left - right);
      const plotHeight = Math.max(1, height - top - bottom);
      const values = points.map((point) => point.value);
      const rawMin = values.length ? Math.min(...values) : 0;
      const rawMax = values.length ? Math.max(...values) : 1;
      const padding = Math.max((rawMax - rawMin) * 0.2, Math.abs(rawMax) * 0.015, 0.5);
      const min = rawMin - padding;
      const max = rawMax + padding;
      const color = colors[status];

      context.clearRect(0, 0, width, height);
      context.font = "10px Inter, sans-serif";
      context.textBaseline = "middle";
      context.lineWidth = 1;
      context.strokeStyle = "#e2e8f0";
      context.fillStyle = "#64748b";

      for (let index = 0; index <= 4; index += 1) {
        const y = top + (plotHeight * index) / 4;
        const value = max - ((max - min) * index) / 4;
        context.beginPath();
        context.moveTo(left, y);
        context.lineTo(width - right, y);
        context.stroke();
        context.textAlign = "right";
        context.fillText(value.toFixed(max - min < 5 ? 1 : 0), left - 7, y);
      }

      context.textAlign = "left";
      context.textBaseline = "top";
      context.fillStyle = "#64748b";
      context.fillText(points[0]?.unit ?? "value", 2, 0);
      context.textBaseline = "alphabetic";
      context.fillText(points[0] ? formatTime(points[0].time) : "No readings", left, height - 18);
      context.textAlign = "right";
      if (points.length > 1)
        context.fillText(formatTime(points[points.length - 1].time), width - right, height - 18);
      context.textAlign = "center";
      context.fillText("Recorded time (MYT)", left + plotWidth / 2, height - 4);

      if (!points.length) return;

      const xFor = (index: number) =>
        left + (points.length === 1 ? plotWidth / 2 : (plotWidth * index) / (points.length - 1));
      const yFor = (value: number) => top + ((max - value) / (max - min)) * plotHeight;
      context.beginPath();
      points.forEach((point, index) => {
        const x = xFor(index);
        const y = yFor(point.value);
        if (index === 0) context.moveTo(x, y);
        else {
          const previousX = xFor(index - 1);
          const previousY = yFor(points[index - 1].value);
          const midpoint = (previousX + x) / 2;
          context.quadraticCurveTo(previousX, previousY, midpoint, (previousY + y) / 2);
          if (index === points.length - 1)
            context.quadraticCurveTo(midpoint, (previousY + y) / 2, x, y);
        }
      });
      context.strokeStyle = color;
      context.lineWidth = 2.5;
      context.lineJoin = "round";
      context.lineCap = "round";
      context.stroke();

      const last = points[points.length - 1];
      context.beginPath();
      context.arc(xFor(points.length - 1), yFor(last.value), 4, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
    };

    let frame = 0;
    const scheduleDraw = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(draw);
    };
    const observer = new ResizeObserver(scheduleDraw);
    observer.observe(canvas);
    scheduleDraw();

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [readings, status]);

  const latest = readings[readings.length - 1];
  const accessibleSummary = latest
    ? `${sensorName}: ${latest.value} ${latest.unit}, recorded ${formatTime(new Date(latest.recordedAt))}. ${readings.length} simulated readings.`
    : `${sensorName}: no compatible simulated readings available.`;

  return (
    <div>
      <canvas
        ref={canvasRef}
        className="block h-40 w-full"
        role="img"
        aria-label={accessibleSummary}
      />
      <p className="sr-only">{accessibleSummary} Chart uses recorded time-series data.</p>
    </div>
  );
}

function formatTime(date: Date) {
  return date.toLocaleTimeString("en-MY", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kuala_Lumpur",
  });
}
