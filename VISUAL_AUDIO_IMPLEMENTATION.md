# Visual and Audio Safety Prototype

## Implemented function

S19 Live Responder Monitoring now presents simulated heart rate, blood oxygen, skin temperature, and physical activity as time-series charts. The page also plays event-specific safety tones and provides optional speech announcements. Existing shared wearable readings, simulation scenarios, SOS submission, and coordinator event-review actions remain the source of the displayed data and alerts.

All readings, events, and scenario values are fictional prototype data. Demonstration thresholds are not medically validated. Heart-rate charts are trend graphs, not ECG waveforms or medical assessments.

## Standard browser APIs

- **Canvas 2D:** `SensorCanvasChart` draws each graph on an HTML `<canvas>` using `CanvasRenderingContext2D`. The chart uses the existing recorded readings, grid lines, value/unit labels, MYT timestamps, and a safety-state color. `ResizeObserver`, device-pixel ratio scaling, and `requestAnimationFrame` support responsive high-DPI rendering. Canvas summaries remain available to assistive technology.
- **Web Audio:** `SafetyAudio` creates and schedules `OscillatorNode` and `GainNode` tones through `AudioContext`. Safety review uses two short tones (740/590 Hz); urgent assistance repeats a two-tone alarm (880/660 Hz); disconnection uses a low tone (260 Hz); low battery uses a short pair (460/390 Hz); acknowledgement uses a brief confirmation pair (520/680 Hz). Short gain envelopes limit abrupt starts/stops. A user gesture is required to enable audio. New event IDs trigger the corresponding pattern once; urgent tones repeat until acknowledged, resolved, or muted. The page cleans up timers, oscillators, and speech on unmount.
- **Web Speech (optional):** when `SpeechSynthesisUtterance` and `window.speechSynthesis` are available, the independent voice toggle announces new safety events. The tone system does not depend on speech support.

## Files created and modified

Created:

- `src/components/coordinator/SensorCanvasChart.tsx`
- `src/hooks/useSafetyAudio.ts`
- `src/services/safetyAudio.ts`
- `VISUAL_AUDIO_IMPLEMENTATION.md`

Modified:

- `src/pages/coordinator/LiveResponderMonitoring.tsx` — audio controls, four Canvas charts, event status, and a coordinator SOS demonstration action.
- `src/state/AppState.tsx` — simulated skin-temperature updates, supported-sensor checks, compatible-device guards, and reset-to-baseline simulation behavior.

## Run and demonstrate

1. Run `pnpm install --frozen-lockfile`, then `pnpm run dev`.
2. Sign in with **Prototype Demo Access → Continue as Emergency Coordinator**, then open `/app/coordinator/responder-monitoring`.
3. Select **Enable Audio** in response to the browser autoplay restriction. Adjust the volume, use **Test sound**, or mute/unmute tone alerts. Voice announcements have a separate toggle.
4. Open **Simulation Controls**. Routine monitoring, safety review, device disconnection, and low battery scenarios use responders with a simulated smartwatch. Environmental risk review selects a responder with an environmental sensor. Use **Advance Step** for a single update or **Start** for recurring updates.
5. Use **Trigger Simulated SOS** to demonstrate the existing manual SOS event workflow. Open **Safety Events** to acknowledge, review, request status, or resolve events. A resolution reason is required.
6. **Reset** stops the simulation, restores baseline simulated devices/readings, and resets the scenario. It intentionally retains the safety-event history for coordinator review.

## Verification and limitations

- Production build: `pnpm run build` — **pass**.
- TypeScript: `pnpm exec tsc --noEmit` — **pass**.
- Browser interaction checks: the four charts rendered with 2D canvas contexts; a routine simulation update changed a chart's accessible data summary; safety review, environmental risk, disconnection, low battery, and manual SOS created the corresponding visual events.
- Web Audio instrumentation observed distinct scheduled oscillator frequencies for review, urgent, disconnection, low-battery, test, and acknowledgement patterns. Repeated simulation steps did not duplicate the same event alert; an urgent pattern stopped after acknowledgement. Mute/unmute and volume control interactions were checked.
- Coordinator acknowledgement, resolution, simulation reset, reset-to-baseline device/readings behavior, and cleanup of a repeating urgent alarm after navigating away were exercised through the page.
- Automated browser checks can verify Web Audio scheduling, but cannot confirm how loud or clear tones sound through a particular physical speaker. Browser audio permission/settings and speech voices vary. Speech output was not independently verified.
- The simulation has no backend or physical sensors. Some responders do not support every sensor, so their corresponding chart correctly reports unavailable data. Reset retains event history, and the production build reports a large-chunk advisory.
