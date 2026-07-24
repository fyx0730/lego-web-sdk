/** Message type IDs — legoeducation 1.0.6 `rpc_message.py`. */

export const INFO_REQUEST = 0;
export const INFO_RESPONSE = 1;
export const PROGRAM_FLOW_NOTIFICATION = 32;
export const DEVICE_NOTIFICATION_REQUEST = 40;
export const DEVICE_NOTIFICATION_RESPONSE = 41;
export const DEVICE_NOTIFICATION = 60;

export const LIGHT_COLOR_COMMAND = 110;
export const LIGHT_COLOR_RESULT = 111;
export const PLAY_BEEP_COMMAND = 112;
export const PLAY_BEEP_RESULT = 113;
export const STOP_SOUND_COMMAND = 114;
export const STOP_SOUND_RESULT = 115;

export const MOTOR_RESET_RELATIVE_POSITION_COMMAND = 120;
export const MOTOR_RESET_RELATIVE_POSITION_RESULT = 121;
export const MOTOR_RUN_COMMAND = 122;
export const MOTOR_RUN_RESULT = 123;
export const MOTOR_RUN_FOR_DEGREES_COMMAND = 124;
export const MOTOR_RUN_FOR_DEGREES_RESULT = 125;
export const MOTOR_RUN_FOR_TIME_COMMAND = 126;
export const MOTOR_RUN_FOR_TIME_RESULT = 127;
export const MOTOR_RUN_TO_ABSOLUTE_POSITION_COMMAND = 128;
export const MOTOR_RUN_TO_ABSOLUTE_POSITION_RESULT = 129;
export const MOTOR_RUN_TO_RELATIVE_POSITION_COMMAND = 130;
export const MOTOR_RUN_TO_RELATIVE_POSITION_RESULT = 131;
export const MOTOR_SET_DUTY_CYCLE_COMMAND = 132;
export const MOTOR_SET_DUTY_CYCLE_RESULT = 133;
export const MOTOR_STOP_COMMAND = 138;
export const MOTOR_STOP_RESULT = 139;
export const MOTOR_SET_SPEED_COMMAND = 140;
export const MOTOR_SET_SPEED_RESULT = 141;
export const MOTOR_SET_END_STATE_COMMAND = 142;
export const MOTOR_SET_END_STATE_RESULT = 143;
export const MOTOR_SET_ACCELERATION_COMMAND = 144;
export const MOTOR_SET_ACCELERATION_RESULT = 145;

export const MOVEMENT_MOVE_COMMAND = 150;
export const MOVEMENT_MOVE_RESULT = 151;
export const MOVEMENT_MOVE_FOR_TIME_COMMAND = 152;
export const MOVEMENT_MOVE_FOR_TIME_RESULT = 153;
export const MOVEMENT_MOVE_FOR_DEGREES_COMMAND = 154;
export const MOVEMENT_MOVE_FOR_DEGREES_RESULT = 155;
export const MOVEMENT_MOVE_TANK_COMMAND = 156;
export const MOVEMENT_MOVE_TANK_RESULT = 157;
export const MOVEMENT_MOVE_TANK_FOR_DEGREES_COMMAND = 158;
export const MOVEMENT_MOVE_TANK_FOR_DEGREES_RESULT = 159;
export const MOVEMENT_TURN_FOR_DEGREES_COMMAND = 160;
export const MOVEMENT_TURN_FOR_DEGREES_RESULT = 161;
export const MOVEMENT_STOP_COMMAND = 168;
export const MOVEMENT_STOP_RESULT = 169;
export const MOVEMENT_SET_SPEED_COMMAND = 170;
export const MOVEMENT_SET_SPEED_RESULT = 171;
export const MOVEMENT_SET_END_STATE_COMMAND = 172;
export const MOVEMENT_SET_END_STATE_RESULT = 173;
export const MOVEMENT_SET_ACCELERATION_COMMAND = 174;
export const MOVEMENT_SET_ACCELERATION_RESULT = 175;
export const MOVEMENT_SET_TURN_STEERING_COMMAND = 176;
export const MOVEMENT_SET_TURN_STEERING_RESULT = 177;

export const IMU_SET_YAW_FACE_COMMAND = 190;
export const IMU_SET_YAW_FACE_RESULT = 191;
export const IMU_RESET_YAW_AXIS_COMMAND = 192;
export const IMU_RESET_YAW_AXIS_RESULT = 193;

/** Nested types inside DEVICE_NOTIFICATION deviceData. */
export const INFO_DEVICE_NOTIFICATION = 0;
export const IMU_DEVICE_NOTIFICATION = 1;
export const CARD_NOTIFICATION = 3;
export const BUTTON_STATE_NOTIFICATION = 4;
export const MOTOR_NOTIFICATION = 10;
export const COLOR_SENSOR_NOTIFICATION = 12;
export const CONTROLLER_NOTIFICATION = 15;
export const IMU_GESTURE_NOTIFICATION = 16;

export const MOTOR_BITS_LEFT = 1;
export const MOTOR_BITS_RIGHT = 2;
export const MOTOR_BITS_BOTH = 3;

/** Body sizes (without nested type byte). */
export const NESTED_NOTIFICATION_SIZES: Record<number, number> = {
  [INFO_DEVICE_NOTIFICATION]: 2,
  [IMU_DEVICE_NOTIFICATION]: 20,
  [CARD_NOTIFICATION]: 3,
  [BUTTON_STATE_NOTIFICATION]: 1,
  [MOTOR_NOTIFICATION]: 12,
  [COLOR_SENSOR_NOTIFICATION]: 12,
  [CONTROLLER_NOTIFICATION]: 6,
  [IMU_GESTURE_NOTIFICATION]: 1,
};

export function motorIndexToBitMask(motorIndex: number): number {
  if (motorIndex === 2) return MOTOR_BITS_BOTH;
  return 1 << motorIndex;
}

export function resultOpcodeForMethod(method: string): number | undefined {
  const map: Record<string, number> = {
    info_request: INFO_RESPONSE,
    device_notification_request: DEVICE_NOTIFICATION_RESPONSE,
    light_color: LIGHT_COLOR_RESULT,
    beep: PLAY_BEEP_RESULT,
    stop_beep: STOP_SOUND_RESULT,
    motor_reset_relative_position: MOTOR_RESET_RELATIVE_POSITION_RESULT,
    motor_run: MOTOR_RUN_RESULT,
    motor_run_for_degrees: MOTOR_RUN_FOR_DEGREES_RESULT,
    motor_run_for_time: MOTOR_RUN_FOR_TIME_RESULT,
    motor_run_to_absolute_position: MOTOR_RUN_TO_ABSOLUTE_POSITION_RESULT,
    motor_run_to_relative_position: MOTOR_RUN_TO_RELATIVE_POSITION_RESULT,
    motor_set_duty_cycle: MOTOR_SET_DUTY_CYCLE_RESULT,
    motor_stop: MOTOR_STOP_RESULT,
    motor_set_speed: MOTOR_SET_SPEED_RESULT,
    motor_set_end_state: MOTOR_SET_END_STATE_RESULT,
    motor_set_acceleration: MOTOR_SET_ACCELERATION_RESULT,
    movement_move: MOVEMENT_MOVE_RESULT,
    movement_move_for_time: MOVEMENT_MOVE_FOR_TIME_RESULT,
    movement_move_for_degrees: MOVEMENT_MOVE_FOR_DEGREES_RESULT,
    movement_move_tank: MOVEMENT_MOVE_TANK_RESULT,
    movement_move_tank_for_degrees: MOVEMENT_MOVE_TANK_FOR_DEGREES_RESULT,
    movement_turn_for_degrees: MOVEMENT_TURN_FOR_DEGREES_RESULT,
    movement_stop: MOVEMENT_STOP_RESULT,
    movement_set_speed: MOVEMENT_SET_SPEED_RESULT,
    movement_set_end_state: MOVEMENT_SET_END_STATE_RESULT,
    movement_set_acceleration: MOVEMENT_SET_ACCELERATION_RESULT,
    movement_set_turn_steering: MOVEMENT_SET_TURN_STEERING_RESULT,
    imu_set_yaw_face: IMU_SET_YAW_FACE_RESULT,
    imu_reset_yaw_axis: IMU_RESET_YAW_AXIS_RESULT,
  };
  return map[method];
}
