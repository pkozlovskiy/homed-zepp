import * as hmUI from "@zos/ui"
import { getDeviceInfo } from "@zos/device"
import { px } from "@zos/utils"

export const { width: DEVICE_WIDTH, height: DEVICE_HEIGHT } = getDeviceInfo()

export const TITLE_STYLE = {
  x: px(28),
  y: px(30),
  w: DEVICE_WIDTH - px(56),
  h: px(40),
  color: 0xffffff,
  text_size: px(30),
  text: "Select value",
}

export const SUBTITLE_STYLE = {
  x: px(28),
  y: px(64),
  w: DEVICE_WIDTH - px(56),
  h: px(28),
  color: 0x8ea1bf,
  text_size: px(18),
}

export const EMPTY_STYLE = {
  x: px(28),
  y: px(160),
  w: DEVICE_WIDTH - px(56),
  h: px(120),
  color: 0x7f8ea3,
  text_size: px(24),
  text: "No options available.",
}

export const LIST_STYLE = {
  x: px(20),
  y: px(108),
  w: DEVICE_WIDTH - px(40),
  h: DEVICE_HEIGHT - px(128),
  item_height: px(88),
  item_space: px(12),
  item_config: [
    {
      type_id: 1,
      item_bg_color: 0x163256,
      item_bg_radius: px(22),
      item_height: px(88),
      text_view: [
        {
          x: px(24),
          y: px(20),
          w: DEVICE_WIDTH - px(120),
          h: px(30),
          key: "label",
          color: 0xffffff,
          text_size: px(26),
        }
      ],
      text_view_count: 1,
    },
    {
      type_id: 2,
      item_bg_color: 0x112038,
      item_bg_radius: px(22),
      item_height: px(88),
      text_view: [
        {
          x: px(24),
          y: px(20),
          w: DEVICE_WIDTH - px(120),
          h: px(30),
          key: "label",
          color: 0xcfe1ff,
          text_size: px(26),
        }
      ],
      text_view_count: 1,
    }
  ],
  item_config_count: 2,
}
