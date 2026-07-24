/** GATT UUIDs — aligned with legoeducation `basic_ble.py` / Coral fd02 docs. */

export const SERVICE_UUID = "0000fd02-0000-1000-8000-00805f9b34fb";
export const WRITE_UUID = "0000fd02-0001-1000-8000-00805f9b34fb";
export const NOTIFY_UUID = "0000fd02-0002-1000-8000-00805f9b34fb";

/** LEGO Bluetooth company identifier (manufacturer data). */
export const LEGO_COMPANY_ID = 0x0397;

/** productGroupDevice values from legoeducation rpc_message. */
export const PRODUCT_GROUP_DEVICE_SINGLE_MOTOR = 512;
export const PRODUCT_GROUP_DEVICE_DOUBLE_MOTOR = 513;
export const PRODUCT_GROUP_DEVICE_COLOR_SENSOR = 514;
export const PRODUCT_GROUP_DEVICE_CONTROLLER = 515;

/** Client RPC version expected by legoeducation 1.0.6. */
export const RPC_VERSION = { major: 1, minor: 0, build: 73 } as const;
