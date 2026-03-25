import * as hmUI from "@zos/ui"
import { BasePage } from "@zeppos/zml/base-page"
import { push } from "@zos/router"

import {
  TITLE_STYLE,
  SUBTITLE_STYLE,
  REFRESH_BUTTON_STYLE,
  PAGER_STYLE,
  EMPTY_STYLE,
  NAV_PREV_STYLE,
  NAV_NEXT_STYLE,
  ROW_Y,
  ROW_H,
  ROW_X,
  ROW_W,
} from "zosLoader:./index.page.[pf].layout.js"

function deleteWidgets(widgetList) {
  widgetList.forEach((widget) => {
    hmUI.deleteWidget(widget)
  })
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function displayValue(item) {
  if (!item) {
    return "n/a"
  }

  if (item.valueText) {
    return item.valueText
  }

  return "n/a"
}

Page(
  BasePage({
    state: {
      snapshot: {
        devices: [],
      },
      detail: null,
      pageIndex: 0,
      pageSize: 3,
      refreshTimer: null,
      rowWidgets: [],
      confirmKey: null,
      titleWidget: null,
      subtitleWidget: null,
      pagerWidget: null,
      emptyWidget: null,
      prevButton: null,
      nextButton: null,
    },

    onInit() {
      this.bootstrap()
    },

    build() {
      this.state.titleWidget = hmUI.createWidget(hmUI.widget.TEXT, TITLE_STYLE)
      this.state.subtitleWidget = hmUI.createWidget(hmUI.widget.TEXT, SUBTITLE_STYLE)
      this.state.pagerWidget = hmUI.createWidget(hmUI.widget.TEXT, PAGER_STYLE)
      this.state.emptyWidget = hmUI.createWidget(hmUI.widget.TEXT, EMPTY_STYLE)
      this.state.prevButton = hmUI.createWidget(hmUI.widget.BUTTON, {
        ...NAV_PREV_STYLE,
        click_func: () => {
          this.changePage(-1)
        },
      })
      this.state.nextButton = hmUI.createWidget(hmUI.widget.BUTTON, {
        ...NAV_NEXT_STYLE,
        click_func: () => {
          this.changePage(1)
        },
      })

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
      deleteWidgets(this.state.rowWidgets)
    },

    onCall(payload) {
      if (!payload || payload.event !== "syncState") {
        return
      }

      this.state.snapshot = payload.snapshot || this.state.snapshot
      this.syncDetail()
      this.render()
    },

    bootstrap() {
      this.request({ method: "GET_BOOTSTRAP" })
        .then(({ result }) => {
          this.state.snapshot = result || this.state.snapshot
          this.syncDetail()
          this.render()
        })
        .catch(() => {
          this.syncDetail()
          this.render()
        })
    },

    syncDetail() {
      const selectedDeviceId = getApp()._options.globalData.selectedDeviceId
      const device = (this.state.snapshot.devices || []).find((item) => item.id === selectedDeviceId)

      this.state.detail = device ? device.detail : null

      const itemCount = this.visibleItems().length
      const maxPage = itemCount ? Math.ceil(itemCount / this.state.pageSize) - 1 : 0

      this.state.pageIndex = clamp(this.state.pageIndex, 0, maxPage)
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

    refreshDevices() {
      this.request({ method: "REFRESH_DEVICES" })
        .then(({ result, error }) => {
          if (result) {
            this.state.snapshot = result
            this.syncDetail()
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

    changePage(step) {
      const itemCount = this.visibleItems().length
      const maxPage = itemCount ? Math.ceil(itemCount / this.state.pageSize) - 1 : 0
      this.state.pageIndex = clamp(this.state.pageIndex + step, 0, maxPage)
      this.render()
    },

    visibleItems() {
      if (!this.state.detail) {
        return []
      }

      return this.state.detail.params.concat(this.state.detail.controls)
    },

    pagedItems() {
      const items = this.visibleItems()
      const start = this.state.pageIndex * this.state.pageSize
      return items.slice(start, start + this.state.pageSize)
    },

    invokeControl(control, value) {
      this.request({
        method: "INVOKE_CONTROL",
        params: {
          deviceId: this.state.detail.id,
          endpointId: control.endpointId,
          property: control.property,
          value: value,
        },
      })
        .then(({ result, error }) => {
          this.state.confirmKey = null
          if (result) {
            this.state.snapshot = result
            this.syncDetail()
            this.render()
          }

          if (error) {
            hmUI.showToast({ text: error })
          }
        })
        .catch(() => {
          this.state.confirmKey = null
          hmUI.showToast({ text: "Command failed" })
        })
    },

    openSelect(control) {
      getApp()._options.globalData.selectContext = {
        title: control.title,
        deviceId: this.state.detail.id,
        endpointId: control.endpointId,
        property: control.property,
        options: control.options || [],
        value: control.value,
      }

      push({
        url: "page/select/index.page",
      })
    },

    renderReadOnly(item, y) {
      const widgets = []

      widgets.push(
        hmUI.createWidget(hmUI.widget.FILL_RECT, {
          x: ROW_X,
          y: y,
          w: ROW_W,
          h: ROW_H,
          radius: 22,
          color: 0x112038,
        })
      )
      widgets.push(
        hmUI.createWidget(hmUI.widget.TEXT, {
          x: ROW_X + 20,
          y: y + 12,
          w: ROW_W - 40,
          h: 24,
          color: 0x8ea1bf,
          text_size: 18,
          text: item.title,
        })
      )
      widgets.push(
        hmUI.createWidget(hmUI.widget.TEXT, {
          x: ROW_X + 20,
          y: y + 36,
          w: ROW_W - 40,
          h: 30,
          color: item.kind === "unavailable" ? 0xf0b45a : 0xffffff,
          text_size: 24,
          text: displayValue(item),
        })
      )

      return widgets
    },

    renderToggle(item, y) {
      const widgets = this.renderReadOnly(item, y)
      const isOn = item.value === true || item.value === "on" || item.value === "true"
      const buttonText = isOn ? "TURN OFF" : "TURN ON"

      widgets.push(
        hmUI.createWidget(hmUI.widget.BUTTON, {
          x: ROW_X + ROW_W - 150,
          y: y + 20,
          w: 120,
          h: 40,
          radius: 20,
          normal_color: 0x1d507e,
          press_color: 0x286aa7,
          text: buttonText,
          color: 0xffffff,
          text_size: 16,
          click_func: () => {
            this.invokeControl(item, !isOn)
          },
        })
      )

      return widgets
    },

    renderNumber(item, y) {
      const widgets = this.renderReadOnly(item, y)
      const step = item.range && item.range.step ? item.range.step : 1
      const min = item.range && item.range.min !== undefined ? item.range.min : 0
      const max = item.range && item.range.max !== undefined ? item.range.max : 100
      const currentValue = Number(item.value)

      widgets.push(
        hmUI.createWidget(hmUI.widget.BUTTON, {
          x: ROW_X + ROW_W - 158,
          y: y + 20,
          w: 46,
          h: 40,
          radius: 20,
          normal_color: 0x112038,
          press_color: 0x163256,
          text: "-",
          color: 0xffffff,
          text_size: 22,
          click_func: () => {
            this.invokeControl(item, clamp(currentValue - step, min, max))
          },
        })
      )
      widgets.push(
        hmUI.createWidget(hmUI.widget.BUTTON, {
          x: ROW_X + ROW_W - 100,
          y: y + 20,
          w: 46,
          h: 40,
          radius: 20,
          normal_color: 0x112038,
          press_color: 0x163256,
          text: "+",
          color: 0xffffff,
          text_size: 22,
          click_func: () => {
            this.invokeControl(item, clamp(currentValue + step, min, max))
          },
        })
      )

      return widgets
    },

    renderSelect(item, y) {
      const widgets = this.renderReadOnly(item, y)

      widgets.push(
        hmUI.createWidget(hmUI.widget.BUTTON, {
          x: ROW_X + ROW_W - 144,
          y: y + 20,
          w: 114,
          h: 40,
          radius: 20,
          normal_color: 0x1d507e,
          press_color: 0x286aa7,
          text: "CHOOSE",
          color: 0xffffff,
          text_size: 16,
          click_func: () => {
            this.openSelect(item)
          },
        })
      )

      return widgets
    },

    renderButton(item, y) {
      const widgets = this.renderReadOnly(item, y)
      const confirm = this.state.confirmKey === item.key

      widgets.push(
        hmUI.createWidget(hmUI.widget.BUTTON, {
          x: ROW_X + ROW_W - 146,
          y: y + 20,
          w: 116,
          h: 40,
          radius: 20,
          normal_color: confirm ? 0x8a2d2d : 0x1d507e,
          press_color: confirm ? 0xaa3636 : 0x286aa7,
          text: confirm ? "CONFIRM" : "RUN",
          color: 0xffffff,
          text_size: 16,
          click_func: () => {
            if (!confirm) {
              this.state.confirmKey = item.key
              this.render()
              return
            }

            this.invokeControl(item, true)
          },
        })
      )

      return widgets
    },

    renderRows() {
      const items = this.pagedItems()

      deleteWidgets(this.state.rowWidgets)
      this.state.rowWidgets = []

      items.forEach((item, index) => {
        const y = ROW_Y[index]
        let widgets

        switch (item.kind) {
          case "toggle":
            widgets = this.renderToggle(item, y)
            break
          case "number":
            widgets = this.renderNumber(item, y)
            break
          case "select":
            widgets = this.renderSelect(item, y)
            break
          case "button":
            widgets = this.renderButton(item, y)
            break
          default:
            widgets = this.renderReadOnly(item, y)
            break
        }

        this.state.rowWidgets = this.state.rowWidgets.concat(widgets)
      })

      this.state.emptyWidget.setProperty(hmUI.prop.VISIBLE, items.length === 0)
    },

    render() {
      const detail = this.state.detail
      const items = this.visibleItems()
      const pageCount = items.length ? Math.ceil(items.length / this.state.pageSize) : 1
      const subtitle = detail ? detail.subtitle : "Device not available"

      this.state.titleWidget.setProperty(
        hmUI.prop.TEXT,
        detail ? detail.title : "HOMEd"
      )
      this.state.subtitleWidget.setProperty(hmUI.prop.TEXT, subtitle)
      this.state.pagerWidget.setProperty(
        hmUI.prop.TEXT,
        "Page " + (this.state.pageIndex + 1) + "/" + pageCount + " | " + items.length + " entries"
      )

      this.state.prevButton.setProperty(hmUI.prop.VISIBLE, this.state.pageIndex > 0)
      this.state.nextButton.setProperty(
        hmUI.prop.VISIBLE,
        this.state.pageIndex < pageCount - 1
      )

      this.renderRows()
    },
  })
)
