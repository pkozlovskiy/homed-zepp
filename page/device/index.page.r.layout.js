import { getDeviceInfo } from "@zos/device"
import { px } from "@zos/utils"

export const { width: DEVICE_WIDTH, height: DEVICE_HEIGHT } = getDeviceInfo()

export const TITLE_STYLE = {
  x: px(28),
  y: px(26),
  w: DEVICE_WIDTH - px(168),
  h: px(42),
  color: 0xffffff,
  text_size: px(30),
}

export const SUBTITLE_STYLE = {
  x: px(28),
  y: px(62),
  w: DEVICE_WIDTH - px(168),
  h: px(28),
  color: 0x8ea1bf,
  text_size: px(20),
}

export const REFRESH_BUTTON_STYLE = {
  x: DEVICE_WIDTH - px(132),
  y: px(28),
  w: px(96),
  h: px(42),
  radius: px(21),
  normal_color: 0x10355f,
  press_color: 0x1a4f89,
  text: "SYNC",
  color: 0xffffff,
  text_size: px(20),
}

export const PAGER_STYLE = {
  x: px(28),
  y: px(94),
  w: DEVICE_WIDTH - px(56),
  h: px(26),
  color: 0x7f8ea3,
  text_size: px(18),
}

export const EMPTY_STYLE = {
  x: px(28),
  y: px(150),
  w: DEVICE_WIDTH - px(56),
  h: px(170),
  color: 0x7f8ea3,
  text_size: px(24),
  text: "Device details are not available yet.",
}

export const NAV_PREV_STYLE = {
  x: px(28),
  y: DEVICE_HEIGHT - px(54),
  w: px(112),
  h: px(40),
  radius: px(20),
  normal_color: 0x112038,
  press_color: 0x163256,
  text: "PREV",
  color: 0xffffff,
  text_size: px(18),
}

export const NAV_NEXT_STYLE = {
  x: DEVICE_WIDTH - px(140),
  y: DEVICE_HEIGHT - px(54),
  w: px(112),
  h: px(40),
  radius: px(20),
  normal_color: 0x112038,
  press_color: 0x163256,
  text: "NEXT",
  color: 0xffffff,
  text_size: px(18),
}

export const ROW_Y = [px(126), px(216), px(306)]
export const ROW_H = px(80)
export const ROW_X = px(20)
export const ROW_W = DEVICE_WIDTH - px(40)
