/**
 * Mirrors examples/example.py — runs against MockTransport (no Bluetooth).
 *
 *   cd sdk && npm install && npx tsx examples/mock-single-motor.ts
 */
import {
  LEGO_COLOR_AZURE,
  MockTransport,
  SingleMotor,
  setDefaultTransport,
} from "../src/index.ts";

async function main(): Promise<void> {
  const transport = new MockTransport({ verbose: true });
  setDefaultTransport(transport);

  const singlemotor = new SingleMotor();
  await singlemotor.connect({
    cardColor: LEGO_COLOR_AZURE,
    cardSerial: "3683",
  });

  if (!singlemotor.connected) {
    console.error("Error connecting to Single Motor.");
    process.exit(1);
  }

  await singlemotor.motorRunForDegrees(360);
  console.log(`Position after run: ${singlemotor.motor.position}`);

  await singlemotor.disconnect();
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
