import * as hmUI from "@zos/ui"
import { getDeviceInfo } from "@zos/device"
import { px } from "@zos/utils"

export const { width: DEVICE_WIDTH, height: DEVICE_HEIGHT } = getDeviceInfo()

export const TITLE_TEXT_STYLE = {
  x: px(36),
  y: px(34),
  w: DEVICE_WIDTH - px(180),
  h: px(44),
  color: 0xffffff,
  text_size: px(34),
  text: "HOMEd",
}

export const STATUS_TEXT_STYLE = {
  x: px(36),
  y: px(74),
  w: DEVICE_WIDTH - px(72),
  h: px(30),
  color: 0xb8c4d9,
  text_size: px(22),
}

export const COUNT_TEXT_STYLE = {
  x: px(36),
  y: px(102),
  w: DEVICE_WIDTH - px(160),
  h: px(28),
  color: 0x7f8ea3,
  text_size: px(20),
}

export const REFRESH_BUTTON_STYLE = {
  x: DEVICE_WIDTH - px(136),
  y: px(34),
  w: px(100),
  h: px(44),
  radius: px(22),
  normal_color: 0x10355f,
  press_color: 0x1a4f89,
  text: "SYNC",
  color: 0xffffff,
  text_size: px(20),
}

export const EMPTY_TEXT_STYLE = {
  x: px(36),
  y: px(170),
  w: DEVICE_WIDTH - px(72),
  h: px(180),
  color: 0x7f8ea3,
  text_size: px(24),
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V,
  text_style: hmUI.text_style.WRAP,
  text: "No ZigBee devices yet.\nCheck settings and HOMEd Web connection.",
}

export const LIST_STYLE = {
  x: px(20),
  y: px(146),
  w: DEVICE_WIDTH - px(40),
  h: DEVICE_HEIGHT - px(164),
  item_height: px(112),
  item_space: px(12),
  item_config: [
    {
      type_id: 1,
      item_bg_color: 0x112038,
      item_bg_radius: px(24),
      item_height: px(112),
      text_view: [
        {
          x: px(24),
          y: px(16),
          w: DEVICE_WIDTH - px(150),
          h: px(34),
          key: "title",
          color: 0xffffff,
          text_size: px(28),
        },
        {
          x: px(24),
          y: px(50),
          w: DEVICE_WIDTH - px(150),
          h: px(26),
          key: "subtitle",
          color: 0x8ea1bf,
          text_size: px(20),
        },
        {
          x: px(24),
          y: px(78),
          w: DEVICE_WIDTH - px(150),
          h: px(22),
          key: "state",
          color: 0xcfe1ff,
          text_size: px(18),
        }
      ],
      text_view_count: 3,
    },
    {
      type_id: 2,
      item_bg_color: 0x163256,
      item_bg_radius: px(24),
      item_height: px(112),
      text_view: [
        {
          x: px(24),
          y: px(16),
          w: DEVICE_WIDTH - px(150),
          h: px(34),
          key: "title",
          color: 0xffffff,
          text_size: px(28),
        },
        {
          x: px(24),
          y: px(50),
          w: DEVICE_WIDTH - px(150),
          h: px(26),
          key: "subtitle",
          color: 0x9bb6da,
          text_size: px(20),
        },
        {
          x: px(24),
          y: px(78),
          w: DEVICE_WIDTH - px(150),
          h: px(22),
          key: "state",
          color: 0xe2efff,
          text_size: px(18),
        }
      ],
      text_view_count: 3,
    }
  ],
  item_config_count: 2,
}
