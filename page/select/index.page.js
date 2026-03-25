import * as hmUI from "@zos/ui"
import { back } from "@zos/router"
import { BasePage } from "@zeppos/zml/base-page"

import {
  TITLE_STYLE,
  SUBTITLE_STYLE,
  EMPTY_STYLE,
  LIST_STYLE,
} from "zosLoader:./index.page.[pf].layout.js"
import { getScrollListDataConfig } from "../../utils/scroll"

Page(
  BasePage({
    state: {
      context: null,
      listWidget: null,
      titleWidget: null,
      subtitleWidget: null,
      emptyWidget: null,
      activeIndex: -1,
    },

    onInit() {
      this.state.context = getApp()._options.globalData.selectContext
      this.state.activeIndex = this.findActiveIndex()
    },

    build() {
      this.state.titleWidget = hmUI.createWidget(hmUI.widget.TEXT, TITLE_STYLE)
      this.state.subtitleWidget = hmUI.createWidget(hmUI.widget.TEXT, SUBTITLE_STYLE)
      this.state.emptyWidget = hmUI.createWidget(hmUI.widget.TEXT, EMPTY_STYLE)
      this.render()
    },

    findActiveIndex() {
      const context = getApp()._options.globalData.selectContext

      if (!context || !context.options) {
        return -1
      }

      return context.options.findIndex((item) => item === context.value)
    },

    choose(index) {
      const context = this.state.context

      if (!context) {
        return
      }

      this.request({
        method: "INVOKE_CONTROL",
        params: {
          deviceId: context.deviceId,
          endpointId: context.endpointId,
          property: context.property,
          value: context.options[index],
        },
      })
        .then(({ error }) => {
          if (error) {
            hmUI.showToast({ text: error })
            return
          }

          back()
        })
        .catch(() => {
          hmUI.showToast({ text: "Selection failed" })
        })
    },

    renderList() {
      const context = this.state.context
      const options = context && context.options ? context.options : []
      const data = options.map((item) => ({ label: item }))
      const dataTypeConfig = getScrollListDataConfig(this.state.activeIndex, data.length)

      if (!this.state.listWidget) {
        this.state.listWidget = hmUI.createWidget(hmUI.widget.SCROLL_LIST, {
          ...LIST_STYLE,
          data_array: data,
          data_count: data.length,
          data_type_config: dataTypeConfig,
          data_type_config_count: dataTypeConfig.length,
          on_page: 1,
          item_click_func: (_, index) => {
            this.choose(index)
          },
        })
      } else {
        this.state.listWidget.setProperty(hmUI.prop.UPDATE_DATA, {
          data_array: data,
          data_count: data.length,
          data_type_config: dataTypeConfig,
          data_type_config_count: dataTypeConfig.length,
          on_page: 1,
        })
      }

      this.state.emptyWidget.setProperty(hmUI.prop.VISIBLE, data.length === 0)
      this.state.listWidget.setProperty(hmUI.prop.VISIBLE, data.length > 0)
    },

    render() {
      const context = this.state.context
      this.state.titleWidget.setProperty(
        hmUI.prop.TEXT,
        context && context.title ? context.title : "Select value"
      )
      this.state.subtitleWidget.setProperty(
        hmUI.prop.TEXT,
        context ? "Current: " + context.value : "No context"
      )
      this.renderList()
    },
  })
)
