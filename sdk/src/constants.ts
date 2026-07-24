/** Constants aligned with the LEGO Education Python public API. */

export const UNCHANGED = -1;
export const DEFAULT_MOTOR = 0;
export const DEFAULT_DEVICE_NOTIFICATION_DELAY = 100;

export {
  LEGO_COLOR_NOCOLOR,
  LEGO_COLOR_NONE,
  LEGO_COLOR_RED,
  LEGO_COLOR_YELLOW,
  LEGO_COLOR_BLUE,
  LEGO_COLOR_TEAL,
  LEGO_COLOR_GREEN,
  LEGO_COLOR_PURPLE,
  LEGO_COLOR_WHITE,
  LEGO_COLOR_MAGENTA,
  LEGO_COLOR_ORANGE,
  LEGO_COLOR_AZURE,
  appColorToFirmware,
  firmwareColorToApp,
} from "./protocol/colors.js";

export const MOTOR_END_STATE_DEFAULT = -1;
export const MOTOR_END_STATE_COAST = 0;
export const MOTOR_END_STATE_BRAKE = 1;
export const MOTOR_END_STATE_HOLD = 2;
export const MOTOR_END_STATE_CONTINUE = 3;
export const MOTOR_END_STATE_SMART_COAST = 4;
export const MOTOR_END_STATE_SMART_BRAKE = 5;

export const MOTOR_MOVE_DIRECTION_CLOCKWISE = 0;
export const MOTOR_MOVE_DIRECTION_COUNTERCLOCKWISE = 1;
export const MOTOR_MOVE_DIRECTION_SHORTEST = 2;
export const MOTOR_MOVE_DIRECTION_LONGEST = 3;

export const MOTOR_LEFT = 0;
export const MOTOR_RIGHT = 1;
export const MOTOR_BOTH = 2;

export const MOVEMENT_DIRECTION_FORWARD = 0;
export const MOVEMENT_DIRECTION_BACKWARD = 1;
export const MOVEMENT_DIRECTION_LEFT = 2;
export const MOVEMENT_DIRECTION_RIGHT = 3;

export const MOVEMENT_MOVE_DIRECTION_FORWARD = 0;
export const MOVEMENT_MOVE_DIRECTION_BACKWARD = 1;

export const MOVEMENT_TURN_DIRECTION_LEFT = 2;
export const MOVEMENT_TURN_DIRECTION_RIGHT = 3;

export const DEVICE_FACE_TOP = 0;
export const DEVICE_FACE_FRONT = 1;
export const DEVICE_FACE_RIGHT = 2;
export const DEVICE_FACE_BOTTOM = 3;
export const DEVICE_FACE_BACK = 4;
export const DEVICE_FACE_LEFT = 5;

export const SOUND_PATTERN_BEEP_SINGLE = 0;
export const SOUND_PATTERN_BEEP_DOUBLE = 1;
export const SOUND_PATTERN_BEEP_TRIPLE = 2;
export const SOUND_PATTERN_BEEP_UP_MIDDLE_DOWN = 3;

export const LIGHT_PATTERN_SOLID = 0;
export const LIGHT_PATTERN_BREATHE = 1;
export const LIGHT_PATTERN_PULSE = 2;
export const LIGHT_PATTERN_SHORT_BLINK = 3;
export const LIGHT_PATTERN_LONG_BLINK = 4;
export const LIGHT_PATTERN_DOUBLE_BLINK = 5;

export const PROGRAM_ACTION_START = 0;
export const PROGRAM_ACTION_STOP = 1;
