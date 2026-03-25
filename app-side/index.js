import { BaseSideService, settingsLib } from "@zeppos/zml/base-side"

const STORAGE_KEYS = {
  SERVER_URL: "serverUrl",
  USERNAME: "username",
  PASSWORD: "password",
  DEVICE_CACHE: "deviceCache",
  LAST_SYNC_AT: "lastSyncAt",
}

function now() {
  return Date.now()
}

function createEmptySnapshot() {
  return {
    connection: {
      state: "idle",
      status: "Waiting for configuration",
      error: null,
      guest: false,
      wsAvailable: typeof WebSocket === "function",
    },
    devices: [],
    lastSyncAt: null,
  }
}

function storageGet(key) {
  return settingsLib.getItem(key)
}

function storageSet(key, value) {
  settingsLib.setItem(key, value)
}

function storageRemove(key) {
  settingsLib.removeItem(key)
}

function safeJsonParse(value, fallback) {
  if (!value) {
    return fallback
  }

  try {
    return JSON.parse(value)
  } catch (error) {
    return fallback
  }
}

function normalizeBaseUrl(url) {
  if (!url) {
    return ""
  }

  return String(url).trim().replace(/\/+$/, "")
}

function buildWsUrl(baseUrl) {
  if (baseUrl.indexOf("https://") === 0) {
    return "wss://" + baseUrl.slice(8)
  }

  if (baseUrl.indexOf("http://") === 0) {
    return "ws://" + baseUrl.slice(7)
  }

  return "ws://" + baseUrl
}

function humanize(value) {
  return String(value)
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^\w/, function (char) {
      return char.toUpperCase()
    })
}

function formatBooleanByClass(value, className) {
  if (className === "battery") {
    return value ? "Low" : "Normal"
  }

  if (className === "door") {
    return value ? "Open" : "Closed"
  }

  if (className === "occupancy") {
    return value ? "Occupied" : "Clear"
  }

  if (className === "tamper") {
    return value ? "On" : "Off"
  }

  if (className === "moisture") {
    return value ? "Wet" : "Dry"
  }

  return value ? "Detected" : "Clear"
}

function exposeMeta(expose) {
  const list = String(expose).split("_")
  const meta = {
    name: list[0],
    id: null,
  }

  if (!isNaN(list[1])) {
    meta.id = list[1]
  }

  return meta
}

function appendExposeId(items, exposeId) {
  if (!exposeId) {
    return items
  }

  return items.map(function (item) {
    return item + "_" + exposeId
  })
}

function exposeItems(expose, endpointOptions) {
  const meta = exposeMeta(expose)
  const options = endpointOptions || {}
  let items = []

  switch (meta.name) {
    case "cover":
      items = ["cover", "position"]
      break
    case "light":
      items = ["status"].concat(options[meta.id ? "light_" + meta.id : "light"] || [])
      break
    case "lock":
    case "switch":
      items = ["status"]
      break
    case "thermostat":
      items = [
        "targetTemperature",
        "systemMode",
        "operationMode",
        "fanMode",
        "heatMode",
        "temperature",
      ]
      break
    case "thermostatProgram":
      items = ["thermostatProgram"]
      break
    default:
      items = [meta.name]
      break
  }

  return appendExposeId(items, meta.id)
}

function propertyTitle(device, endpointId, property, exposeName, option) {
  const meta = exposeMeta(exposeName)
  const endpoint = device.endpoints[endpointId] || {}
  const endpointOptions = endpoint.exposes && endpoint.exposes.options ? endpoint.exposes.options : {}
  const endpointName = endpointOptions.name

  let title

  if (property === "status" && meta.name !== "status") {
    title = humanize(meta.name)
  } else if (option && option.title) {
    title = option.title
  } else {
    title = humanize(property.split("_")[0])
  }

  if (endpointId !== "common" && endpointName) {
    return endpointName + " " + title
  }

  if (endpointId !== "common") {
    return title + " " + endpointId
  }

  return title
}

function formatValue(option, property, value) {
  if (value === undefined || value === null || value === "") {
    return "n/a"
  }

  if (typeof value === "boolean") {
    if (option && option.class) {
      return formatBooleanByClass(value, option.class)
    }

    return value ? "True" : "False"
  }

  if (property === "status") {
    return String(value).toUpperCase()
  }

  if (property === "level") {
    return Math.round(Number(value) / 2.55) + " %"
  }

  if (typeof value === "number" && option && option.round !== undefined) {
    return value.toFixed(Number(option.round)) + (option.unit ? " " + option.unit : "")
  }

  if (option && option.unit) {
    return value + " " + option.unit
  }

  return String(value)
}

function primaryValueText(item) {
  if (!item) {
    return "n/a"
  }

  return item.valueText || "n/a"
}

function inferDescriptor(device, endpointId, exposeName, property, option, value) {
  const meta = exposeMeta(exposeName)
  const baseProperty = String(property).split("_")[0]
  const descriptor = {
    key: device.service + "/" + device.id + "/" + endpointId + "/" + property,
    endpointId: endpointId,
    property: property,
    title: propertyTitle(device, endpointId, property, exposeName, option),
    value: value,
    valueText: formatValue(option, baseProperty, value),
    kind: "read",
    writable: false,
    options: [],
    range: null,
  }

  if (meta.name === "lock" || meta.name === "cover" || meta.name === "thermostat" || meta.name === "thermostatProgram") {
    descriptor.kind = "unavailable"
    descriptor.writable = true
    descriptor.valueText = descriptor.valueText === "n/a" ? "Unsupported in v1" : descriptor.valueText + " | unsupported"
    return descriptor
  }

  if (meta.name === "light" && baseProperty === "status") {
    descriptor.kind = "toggle"
    descriptor.writable = true
    return descriptor
  }

  if (meta.name === "switch" && baseProperty === "status") {
    descriptor.kind = "toggle"
    descriptor.writable = true
    return descriptor
  }

  if (meta.name === "light" && baseProperty === "level") {
    descriptor.kind = "number"
    descriptor.writable = true
    descriptor.range = {
      min: 0,
      max: 100,
      step: 1,
    }
    descriptor.value = value !== undefined ? Math.round(Number(value) / 2.55) : 0
    descriptor.valueText = descriptor.value + " %"
    return descriptor
  }

  if (meta.name === "light" && baseProperty === "colorTemperature") {
    descriptor.kind = "number"
    descriptor.writable = true
    descriptor.range = {
      min: option && option.min !== undefined ? Number(option.min) : 153,
      max: option && option.max !== undefined ? Number(option.max) : 500,
      step: option && option.step !== undefined ? Number(option.step) : 1,
    }
    return descriptor
  }

  if (!option || !option.type) {
    return descriptor
  }

  switch (option.type) {
    case "binary":
    case "sensor":
      return descriptor

    case "button":
      descriptor.kind = "button"
      descriptor.writable = true
      descriptor.valueText = "Ready"
      return descriptor

    case "number":
      if (option.min === undefined || option.max === undefined) {
        return descriptor
      }

      descriptor.kind = "number"
      descriptor.writable = true
      descriptor.range = {
        min: Number(option.min),
        max: Number(option.max),
        step: option.step !== undefined ? Number(option.step) : 1,
      }
      return descriptor

    case "select":
      descriptor.kind = "select"
      descriptor.writable = true
      descriptor.options = Array.isArray(option.enum) ? option.enum : Object.values(option.enum || {})
      return descriptor

    case "toggle":
      descriptor.kind = "toggle"
      descriptor.writable = true
      return descriptor

    default:
      return descriptor
  }
}

function createClient(pushUpdate) {
  return {
    pushUpdate: pushUpdate,
    snapshot: createEmptySnapshot(),
    raw: {
      services: {},
    },
    socket: null,
    subscriptions: {},
    reconnectTimer: null,
    destroyed: false,
    manualClose: false,

    loadCache() {
      const cachedSnapshot = safeJsonParse(storageGet(STORAGE_KEYS.DEVICE_CACHE), null)
      const lastSyncAt = storageGet(STORAGE_KEYS.LAST_SYNC_AT)

      if (cachedSnapshot) {
        this.snapshot = cachedSnapshot
      }

      if (lastSyncAt) {
        this.snapshot.lastSyncAt = Number(lastSyncAt)
      }

      this.push()
    },

    config() {
      return {
        baseUrl: normalizeBaseUrl(storageGet(STORAGE_KEYS.SERVER_URL)),
        username: storageGet(STORAGE_KEYS.USERNAME) || "",
        password: storageGet(STORAGE_KEYS.PASSWORD) || "",
      }
    },

    push() {
      this.pushUpdate({
        event: "syncState",
        snapshot: this.snapshot,
      })
    },

    updateConnection(state, status, error, guest) {
      this.snapshot.connection = {
        state: state,
        status: status,
        error: error || null,
        guest: !!guest,
        wsAvailable: typeof WebSocket === "function",
      }
      this.push()
    },

    persistSnapshot() {
      storageSet(STORAGE_KEYS.DEVICE_CACHE, JSON.stringify(this.snapshot))
      if (this.snapshot.lastSyncAt) {
        storageSet(STORAGE_KEYS.LAST_SYNC_AT, String(this.snapshot.lastSyncAt))
      }
    },

    scheduleReconnect() {
      if (this.destroyed || this.reconnectTimer) {
        return
      }

      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null
        this.connect()
      }, 2000)
    },

    clearReconnect() {
      if (!this.reconnectTimer) {
        return
      }

      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    },

    closeSocket(manual) {
      this.manualClose = !!manual

      if (!this.socket) {
        return
      }

      try {
        this.socket.close()
      } catch (error) {}

      this.socket = null
      this.subscriptions = {}
    },

    async login(config) {
      if (!config.username && !config.password) {
        return
      }

      if (!config.username || !config.password) {
        throw new Error("Set both username and password")
      }

      const response = await fetch({
        url: config.baseUrl + "/",
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body:
          "username=" +
          encodeURIComponent(config.username) +
          "&password=" +
          encodeURIComponent(config.password),
      })

      if (response.status >= 400) {
        throw new Error("Login failed (" + response.status + ")")
      }
    },

    subscribe(topic) {
      if (!this.socket || this.subscriptions[topic]) {
        return
      }

      this.subscriptions[topic] = true
      this.socket.send(JSON.stringify({ action: "subscribe", topic: topic }))
    },

    publish(topic, message) {
      if (!this.socket) {
        return
      }

      this.socket.send(
        JSON.stringify({
          action: "publish",
          topic: topic,
          message: message,
        })
      )
    },

    findService(serviceId) {
      if (!this.raw.services[serviceId]) {
        this.raw.services[serviceId] = {
          id: serviceId,
          names: false,
          version: null,
          permitJoin: false,
          devices: {},
        }
      }

      return this.raw.services[serviceId]
    },

    findDevice(serviceId, item) {
      const service = this.raw.services[serviceId]

      if (!service) {
        return null
      }

      return (
        Object.values(service.devices).find(function (device) {
          return device.id === item || (device.info && device.info.name === item)
        }) || null
      )
    },

    findRawDeviceBySnapshotId(snapshotDeviceId) {
      let found = null

      Object.keys(this.raw.services).forEach((serviceId) => {
        const service = this.raw.services[serviceId]

        Object.keys(service.devices).forEach((deviceId) => {
          if (serviceId + "/" + deviceId === snapshotDeviceId) {
            found = service.devices[deviceId]
          }
        })
      })

      return found
    },

    resolveServiceItem(topicList, serviceStartIndex) {
      const serviceBase = topicList[serviceStartIndex]
      const possibleInstance = topicList[serviceStartIndex + 1]
      const combined = serviceBase + "/" + possibleInstance

      if (possibleInstance && this.raw.services[combined]) {
        return {
          serviceId: combined,
          itemIndex: serviceStartIndex + 2,
        }
      }

      return {
        serviceId: serviceBase,
        itemIndex: serviceStartIndex + 1,
      }
    },

    buildDetail(device) {
      const params = []
      const controls = []
      const meta = [
        {
          title: "Availability",
          valueText: device.availability === "online" ? "Online" : "Offline",
          kind: "read",
        },
      ]

      if (device.info && device.info.modelName) {
        meta.push({
          title: "Model",
          valueText: device.info.modelName,
          kind: "read",
        })
      }

      if (device.info && device.info.manufacturerName) {
        meta.push({
          title: "Vendor",
          valueText: device.info.manufacturerName,
          kind: "read",
        })
      }

      if (device.info && device.info.lastSeen) {
        meta.push({
          title: "Last seen",
          valueText: String(device.info.lastSeen),
          kind: "read",
        })
      }

      Object.keys(device.endpoints)
        .sort()
        .forEach((endpointId) => {
          const endpoint = device.endpoints[endpointId]
          const exposes = endpoint.exposes
          const options = exposes && exposes.options ? exposes.options : {}
          const properties = endpoint.properties || {}
          const items = exposes && exposes.items ? exposes.items : []

          items.forEach((exposeName) => {
            exposeItems(exposeName, options).forEach((property) => {
              const option = options[property] || null
              const descriptor = inferDescriptor(
                device,
                endpointId,
                exposeName,
                property,
                option,
                properties[property]
              )

              if (descriptor.writable) {
                controls.push(descriptor)
                return
              }

              params.push(descriptor)
            })
          })
        })

      return {
        id: device.service + "/" + device.id,
        title: device.info && device.info.name ? device.info.name : device.id,
        subtitle:
          (device.info && device.info.modelName ? device.info.modelName : device.service) +
          " | " +
          (device.availability === "online" ? "online" : "offline"),
        params: meta.concat(params),
        controls: controls,
      }
    },

    buildPrimaryState(detail, online) {
      const firstControl = detail.controls.find(function (item) {
        return item.kind !== "button" && item.kind !== "unavailable"
      })
      const firstParam = detail.params.find(function (item) {
        return item.title !== "Availability"
      })

      if (firstControl) {
        return firstControl.title + ": " + primaryValueText(firstControl)
      }

      if (firstParam) {
        return firstParam.title + ": " + primaryValueText(firstParam)
      }

      return online ? "Online" : "Offline"
    },

    rebuildSnapshot() {
      const devices = []

      Object.keys(this.raw.services)
        .sort()
        .forEach((serviceId) => {
          const service = this.raw.services[serviceId]

          Object.keys(service.devices)
            .sort()
            .forEach((deviceId) => {
              const device = service.devices[deviceId]

              if (!device.info || !device.info.logicalType) {
                return
              }

              const detail = this.buildDetail(device)
              const unsupportedCount = detail.controls.filter(function (item) {
                return item.kind === "unavailable"
              }).length

              devices.push({
                id: detail.id,
                title: detail.title,
                subtitle:
                  (device.info.room ? device.info.room + " | " : "") +
                  (device.info.modelName || device.service),
                online: device.availability === "online",
                primaryState: this.buildPrimaryState(detail, device.availability === "online"),
                unsupportedCount: unsupportedCount,
                detail: detail,
              })
            })
        })

      devices.sort(function (left, right) {
        return left.title.localeCompare(right.title)
      })

      this.snapshot.devices = devices
      this.snapshot.lastSyncAt = now()
      this.persistSnapshot()
      this.push()
    },

    handleSetup(message) {
      this.updateConnection(
        "connected",
        message && message.guest
          ? "Connected as guest (read-only, unsupported)"
          : "Connected to HOMEd Web",
        null,
        message && message.guest
      )
    },

    handleServiceTopic(topicList, message) {
      const serviceId = topicList[2] ? topicList[1] + "/" + topicList[2] : topicList[1]

      if (topicList[1] !== "zigbee") {
        return
      }

      if (message && message.status === "online") {
        this.findService(serviceId)
        this.subscribe("status/" + serviceId)
        this.subscribe("event/" + serviceId)
        return
      }

      delete this.raw.services[serviceId]
      this.rebuildSnapshot()
    },

    handleStatusTopic(topicList, message) {
      const serviceId = topicList[2] ? topicList[1] + "/" + topicList[2] : topicList[1]
      const service = this.findService(serviceId)
      const seen = {}

      service.names = !!message.names
      service.version = message.version || null
      service.permitJoin = !!message.permitJoin

      ;(message.devices || []).forEach((deviceInfo) => {
        if (deviceInfo.removed || !deviceInfo.logicalType) {
          return
        }

        const deviceId = deviceInfo.ieeeAddress || deviceInfo.name
        const topicItem = service.names ? deviceInfo.name || deviceId : deviceId
        const device = service.devices[deviceId] || {
          service: serviceId,
          id: deviceId,
          endpoints: {},
          availability: "offline",
          info: {},
        }

        device.info = deviceInfo
        if (!device.info.name) {
          device.info.name = deviceId
        }
        service.devices[deviceId] = device
        seen[deviceId] = true

        this.subscribe("expose/" + serviceId + "/" + topicItem)
        this.subscribe("device/" + serviceId + "/" + topicItem)
      })

      Object.keys(service.devices).forEach(function (deviceId) {
        if (!seen[deviceId]) {
          delete service.devices[deviceId]
        }
      })

      this.rebuildSnapshot()
    },

    handleDeviceTopic(topicList, message) {
      const resolved = this.resolveServiceItem(topicList, 1)
      const serviceId = resolved.serviceId
      const item = topicList[resolved.itemIndex]
      const device = this.findDevice(serviceId, item)

      if (!device || !message) {
        return
      }

      if (message.lastSeen !== undefined) {
        device.info.lastSeen = message.lastSeen
      }

      device.availability = message.status || device.availability
      this.rebuildSnapshot()
    },

    handleExposeTopic(topicList, message) {
      const resolved = this.resolveServiceItem(topicList, 1)
      const serviceId = resolved.serviceId
      const item = topicList[resolved.itemIndex]
      const device = this.findDevice(serviceId, item)

      if (!device || !message) {
        return
      }

      Object.keys(message).forEach((endpointId) => {
        if (!device.endpoints[endpointId]) {
          device.endpoints[endpointId] = {
            properties: {},
          }
        }

        device.endpoints[endpointId].exposes = message[endpointId]

        this.subscribe(
          "fd/" +
            serviceId +
            "/" +
            (endpointId !== "common" ? item + "/" + endpointId : item)
        )
      })

      this.publish("command/" + serviceId, {
        action: "getProperties",
        device: item,
        service: "web",
      })

      this.rebuildSnapshot()
    },

    handleFdTopic(topicList, message) {
      const resolved = this.resolveServiceItem(topicList, 1)
      const serviceId = resolved.serviceId
      const item = topicList[resolved.itemIndex]
      const endpointId = topicList[resolved.itemIndex + 1] || "common"
      const device = this.findDevice(serviceId, item)

      if (!device || !message) {
        return
      }

      if (!device.endpoints[endpointId]) {
        device.endpoints[endpointId] = {
          properties: {},
        }
      }

      Object.keys(message).forEach((property) => {
        device.endpoints[endpointId].properties[property] = message[property]
      })

      this.rebuildSnapshot()
    },

    onSocketMessage(event) {
      let payload

      try {
        payload = JSON.parse(event.data)
      } catch (error) {
        return
      }

      const topic = payload.topic
      const message = payload.message
      const topicList = String(topic).split("/")

      if (topic === "error") {
        this.updateConnection("error", "HOMEd returned an error", String(message || "Unknown error"))
        return
      }

      if (topic === "setup") {
        this.handleSetup(message || {})
        return
      }

      switch (topicList[0]) {
        case "service":
          this.handleServiceTopic(topicList, message || {})
          break
        case "status":
          if (topicList[1] === "web") {
            return
          }
          this.handleStatusTopic(topicList, message || {})
          break
        case "device":
          this.handleDeviceTopic(topicList, message || {})
          break
        case "expose":
          this.handleExposeTopic(topicList, message || {})
          break
        case "fd":
          this.handleFdTopic(topicList, message || {})
          break
        default:
          break
      }
    },

    async connect() {
      const config = this.config()

      this.clearReconnect()

      if (!config.baseUrl) {
        this.updateConnection("idle", "Configure HOMEd Web URL in settings")
        return
      }

      if (typeof WebSocket !== "function") {
        this.updateConnection(
          "error",
          "WebSocket API is unavailable in this Zepp runtime",
          "HOMEd Web integration requires WebSocket"
        )
        return
      }

      this.updateConnection("connecting", "Connecting to HOMEd Web")

      try {
        await this.login(config)
      } catch (error) {
        this.updateConnection("error", "Login failed", error.message)
        this.scheduleReconnect()
        return
      }

      this.closeSocket(true)
      this.manualClose = false

      try {
        const socket = new WebSocket(buildWsUrl(config.baseUrl))

        socket.onopen = () => {
          this.socket = socket
          this.subscriptions = {}
          this.updateConnection("connected", "Connected to HOMEd Web")
          this.subscribe("service/#")
          this.subscribe("status/web")
        }

        socket.onmessage = this.onSocketMessage.bind(this)

        socket.onerror = () => {
          this.updateConnection("error", "WebSocket error", "Socket handshake failed")
        }

        socket.onclose = () => {
          this.socket = null
          this.subscriptions = {}

          if (this.destroyed || this.manualClose) {
            return
          }

          this.updateConnection("disconnected", "Socket closed, reconnecting...")
          this.scheduleReconnect()
        }
      } catch (error) {
        this.updateConnection("error", "Unable to open socket", error.message)
        this.scheduleReconnect()
      }
    },

    refresh() {
      if (!this.socket) {
        return this.connect()
      }

      Object.keys(this.raw.services).forEach((serviceId) => {
        const service = this.raw.services[serviceId]
        Object.keys(service.devices).forEach((deviceId) => {
          const device = service.devices[deviceId]
          const item = service.names ? device.info.name : device.id

          this.publish("command/" + serviceId, {
            action: "getProperties",
            device: item,
            service: "web",
          })
        })
      })
    },

    findDescriptor(deviceId, endpointId, property) {
      const device = (this.snapshot.devices || []).find(function (item) {
        return item.id === deviceId
      })

      if (!device) {
        return null
      }

      return device.detail.controls.find(function (item) {
        return item.endpointId === endpointId && item.property === property
      })
    },

    invokeControl(params) {
      const descriptor = this.findDescriptor(params.deviceId, params.endpointId, params.property)
      const device = this.findRawDeviceBySnapshotId(params.deviceId)

      if (!descriptor || !device) {
        throw new Error("Control descriptor not found")
      }

      const service = this.findService(device.service)
      const item = service.names ? device.info.name : device.id
      const topic =
        "td/" +
        device.service +
        "/" +
        (params.endpointId !== "common" ? item + "/" + params.endpointId : item)

      let payloadValue = params.value
      let message = {}

      switch (descriptor.kind) {
        case "toggle":
          if (descriptor.property === "status") {
            payloadValue = params.value ? "on" : "off"
          } else {
            payloadValue = params.value ? "true" : "false"
          }
          message[descriptor.property] = payloadValue
          break

        case "number":
          if (descriptor.property === "level") {
            message.level = Math.round(Number(params.value) * 2.55)
          } else if (descriptor.property === "colorTemperature") {
            message.colorTemperature = parseInt(params.value)
          } else {
            message[descriptor.property] = Number(params.value)
          }
          break

        case "select":
          message[descriptor.property] = params.value
          break

        case "button":
          message[descriptor.property] = true
          break

        default:
          throw new Error("Unsupported control")
      }

      this.publish(topic, message)
      this.refresh()
      return this.snapshot
    },

    destroy() {
      this.destroyed = true
      this.clearReconnect()
      this.closeSocket(true)
    },
  }
}

let homedClient

AppSideService(
  BaseSideService({
    onInit() {
      homedClient = createClient((payload) => {
        this.call(payload)
      })
      homedClient.loadCache()
      homedClient.connect()
    },

    onRequest(req, res) {
      try {
        switch (req.method) {
          case "GET_BOOTSTRAP":
            res(null, { result: homedClient.snapshot })
            return

          case "REFRESH_DEVICES":
            homedClient.refresh()
            res(null, { result: homedClient.snapshot })
            return

          case "INVOKE_CONTROL":
            res(null, { result: homedClient.invokeControl(req.params) })
            return

          default:
            res(null, {
              error: "Unknown request: " + req.method,
              result: homedClient.snapshot,
            })
            return
        }
      } catch (error) {
        res(null, {
          error: error.message,
          result: homedClient.snapshot,
        })
      }
    },

    onSettingsChange(change) {
      if (
        change.key === STORAGE_KEYS.SERVER_URL ||
        change.key === STORAGE_KEYS.USERNAME ||
        change.key === STORAGE_KEYS.PASSWORD ||
        change.key === "manualReconnect"
      ) {
        homedClient.connect()
      }

      if (change.key === STORAGE_KEYS.DEVICE_CACHE && !change.newValue) {
        homedClient.snapshot.devices = []
        homedClient.snapshot.lastSyncAt = null
        storageRemove(STORAGE_KEYS.LAST_SYNC_AT)
        homedClient.push()
      }
    },

    onRun() {},

    onDestroy() {
      homedClient.destroy()
    },
  })
)
