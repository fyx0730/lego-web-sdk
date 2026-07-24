/**
 * App-aligned LEGO colors (match Python public API / Coding Canvas).
 * Wire frames use firmware numbers via appColorToFirmware().
 */

/** App-aligned (what callers pass to lightColor / filters). */
export const LEGO_COLOR_NOCOLOR = 0;
export const LEGO_COLOR_NONE = 0;
export const LEGO_COLOR_RED = 1;
export const LEGO_COLOR_YELLOW = 2;
export const LEGO_COLOR_BLUE = 3;
export const LEGO_COLOR_TEAL = 4;
export const LEGO_COLOR_GREEN = 5;
export const LEGO_COLOR_PURPLE = 6;
export const LEGO_COLOR_WHITE = 7;
export const LEGO_COLOR_MAGENTA = 8;
export const LEGO_COLOR_ORANGE = 9;
export const LEGO_COLOR_AZURE = 10;

/** Firmware wire values (rpc_message). */
const FW_NONE = -1;
const FW_BLACK = 0;
const FW_MAGENTA = 1;
const FW_PURPLE = 2;
const FW_BLUE = 3;
const FW_AZURE = 4;
const FW_TURQUOISE = 5;
const FW_GREEN = 6;
const FW_YELLOW = 7;
const FW_ORANGE = 8;
const FW_RED = 9;
const FW_WHITE = 10;

const APP_TO_FW: Record<number, number> = {
  [LEGO_COLOR_NOCOLOR]: FW_NONE,
  [LEGO_COLOR_RED]: FW_RED,
  [LEGO_COLOR_YELLOW]: FW_YELLOW,
  [LEGO_COLOR_BLUE]: FW_BLUE,
  [LEGO_COLOR_TEAL]: FW_TURQUOISE,
  [LEGO_COLOR_GREEN]: FW_GREEN,
  [LEGO_COLOR_PURPLE]: FW_PURPLE,
  [LEGO_COLOR_WHITE]: FW_WHITE,
  [LEGO_COLOR_MAGENTA]: FW_MAGENTA,
  [LEGO_COLOR_ORANGE]: FW_ORANGE,
  [LEGO_COLOR_AZURE]: FW_AZURE,
};

const FW_TO_APP: Record<number, number> = {
  [FW_NONE]: LEGO_COLOR_NOCOLOR,
  [FW_BLACK]: LEGO_COLOR_NOCOLOR,
  [FW_MAGENTA]: LEGO_COLOR_MAGENTA,
  [FW_PURPLE]: LEGO_COLOR_PURPLE,
  [FW_BLUE]: LEGO_COLOR_BLUE,
  [FW_AZURE]: LEGO_COLOR_AZURE,
  [FW_TURQUOISE]: LEGO_COLOR_TEAL,
  [FW_GREEN]: LEGO_COLOR_GREEN,
  [FW_YELLOW]: LEGO_COLOR_YELLOW,
  [FW_ORANGE]: LEGO_COLOR_ORANGE,
  [FW_RED]: LEGO_COLOR_RED,
  [FW_WHITE]: LEGO_COLOR_WHITE,
};

export function appColorToFirmware(appColor: number): number {
  return APP_TO_FW[appColor] ?? FW_NONE;
}

export function firmwareColorToApp(firmwareColor: number): number {
  return FW_TO_APP[firmwareColor] ?? LEGO_COLOR_NOCOLOR;
}
