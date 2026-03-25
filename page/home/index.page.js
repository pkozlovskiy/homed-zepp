import * as hmUI from "@zos/ui"
import { push } from "@zos/router"
import { BasePage } from "@zeppos/zml/base-page"

import {
  TITLE_TEXT_STYLE,
  STATUS_TEXT_STYLE,
  COUNT_TEXT_STYLE,
  REFRESH_BUTTON_STYLE,
  EMPTY_TEXT_STYLE,
  LIST_STYLE,
} from "zosLoader:./index.page.[pf].layout.js"
import { getScrollListDataConfig } from "../../utils/scroll"

function formatLastSync(lastSyncAt) {
  if (!lastSyncAt) {
    return "No successful sync yet"
  }

  const seconds = Math.max(0, Math.round((Date.now() - lastSyncAt) / 1000))

  if (seconds < 5) {
    return "Synced just now"
  }

  if (seconds < 60) {
    return "Synced " + seconds + "s ago"
  }

  if (seconds < 3600) {
    return "Synced " + Math.round(seconds / 60) + "m ago"
  }

  return "Synced " + Math.round(seconds / 3600) + "h ago"
}

Page(
  BasePage({
    state: {
      snapshot: {
        connection: {
          state: "idle",
          status: "Waiting for configuration",
          error: null,
        },
        devices: [],
        lastSyncAt: null,
      },
      listWidget: null,
      titleWidget: null,
      statusWidget: null,
      countWidget: null,
      emptyWidget: null,
      refreshTimer: null,
      selectedIndex: -1,
    },

    onInit() {
      this.bootstrap()
    },

    build() {
      this.state.titleWidget = hmUI.createWidget(hmUI.widget.TEXT, TITLE_TEXT_STYLE)
      this.state.statusWidget = hmUI.createWidget(hmUI.widget.TEXT, STATUS_TEXT_STYLE)
      this.state.countWidget = hmUI.createWidget(hmUI.widget.TEXT, COUNT_TEXT_STYLE)
      this.state.emptyWidget = hmUI.createWidget(hmUI.widget.TEXT, EMPTY_TEXT_STYLE)

      hmUI.createWidget(hmUI.widget.BUTTON, {
        ...REFRESH_BUTTON_STYLE,
        click_func: () => {
          this.refreshDevices()
        },
      })

      this.render()
    },

    onShow() {
      this.startAutoRefresh()
    },

    onHide() {
      this.stopAutoRefresh()
    },

    onDestroy() {
      this.stopAutoRefresh()
    },

    onCall(payload) {
      if (!payload || payload.event !== "syncState") {
        return
      }

      this.state.snapshot = payload.snapshot || this.state.snapshot
      this.render()
    },

    bootstrap() {
      this.request({ method: "GET_BOOTSTRAP" })
        .then(({ result }) => {
          this.state.snapshot = result || this.state.snapshot
          this.render()
        })
        .catch(() => {
          this.render()
        })
    },

    refreshDevices() {
      this.request({ method: "REFRESH_DEVICES" })
        .then(({ result, error }) => {
          if (result) {
            this.state.snapshot = result
            this.render()
          }

          if (error) {
            hmUI.showToast({ text: error })
          }
        })
        .catch(() => {
          hmUI.showToast({ text: "Refresh failed" })
        })
    },

    startAutoRefresh() {
      this.stopAutoRefresh()
      this.state.refreshTimer = setInterval(() => {
        this.refreshDevices()
      }, 15000)
    },

    stopAutoRefresh() {
      if (!this.state.refreshTimer) {
        return
      }

      clearInterval(this.state.refreshTimer)
      this.state.refreshTimer = null
    },

    openDevice(index) {
      const device = this.state.snapshot.devices[index]

      if (!device) {
        return
      }

      this.state.selectedIndex = index
      getApp()._options.globalData.selectedDeviceId = device.id
      push({
        url: "page/device/index.page",
      })
    },

    buildListData() {
      return this.state.snapshot.devices.map((device) => {
        return {
          id: device.id,
          title: device.title,
          subtitle: device.subtitle,
          state: device.primaryState,
        }
      })
    },

    renderList(items) {
      const hasItems = items.length > 0
      const dataTypeConfig = getScrollListDataConfig(this.state.selectedIndex, items.length)

      if (!this.state.listWidget) {
        this.state.listWidget = hmUI.createWidget(hmUI.widget.SCROLL_LIST, {
          ...LIST_STYLE,
          data_array: items,
          data_count: items.length,
          data_type_config: dataTypeConfig,
          data_type_config_count: dataTypeConfig.length,
          on_page: 1,
          item_click_func: (_, index) => {
            this.openDevice(index)
          },
        })
      } else {
        this.state.listWidget.setProperty(hmUI.prop.UPDATE_DATA, {
          data_array: items,
          data_count: items.length,
          data_type_config: dataTypeConfig,
          data_type_config_count: dataTypeConfig.length,
          on_page: 1,
        })
      }

      this.state.emptyWidget.setProperty(hmUI.prop.VISIBLE, !hasItems)
      this.state.listWidget.setProperty(hmUI.prop.VISIBLE, hasItems)
    },

    render() {
      const snapshot = this.state.snapshot
      const devices = snapshot.devices || []
      const connection = snapshot.connection || {}
      const countText = devices.length
        ? devices.length + " ZigBee devices"
        : "No devices loaded"
      const statusSuffix = connection.error ? " | " + connection.error : ""
      const statusText = (connection.status || "Waiting for configuration") + statusSuffix

      this.state.statusWidget.setProperty(hmUI.prop.TEXT, statusText)
      this.state.countWidget.setProperty(
        hmUI.prop.TEXT,
        countText + " | " + formatLastSync(snapshot.lastSyncAt)
      )

      this.renderList(this.buildListData())
    },
  })
)
