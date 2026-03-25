AppSettingsPage({
  build(props) {
    const settingsStorage = props.settingsStorage
    const inputStyle = {
      marginTop: "4px",
      color: "#000000",
      fontSize: "15px",
      borderStyle: "solid",
      borderColor: "#000000",
      borderRadius: "2px",
      height: "28px",
      width: "80%",
      overflow: "hidden",
      borderWidth: "2px",
    }

    return Section({}, [
      Text(
        {},
        "Configure HOMEd Web URL and credentials. Guest login is intentionally not supported for device control."
      ),
      TextInput({
        label: "HOMEd Web URL:",
        settingsKey: "serverUrl",
        subStyle: inputStyle,
      }),
      TextInput({
        label: "Username:",
        settingsKey: "username",
        subStyle: inputStyle,
      }),
      TextInput({
        label: "Password:",
        settingsKey: "password",
        subStyle: inputStyle,
      }),
      Section(
        {},
        Button({
          label: "Reconnect now",
          onClick() {
            settingsStorage.setItem("manualReconnect", String(Date.now()))
          },
        })
      ),
      Section(
        {},
        Button({
          label: "Clear cache",
          onClick() {
            settingsStorage.removeItem("deviceCache")
            settingsStorage.removeItem("lastSyncAt")
            settingsStorage.setItem("manualReconnect", String(Date.now()))
          },
        })
      ),
      Text(
        {},
        "The app uses the same WebSocket contract as HOMEd Web: login by POST /, then subscribe to service/status/expose/fd topics and publish commands to td/<service>/..."
      ),
    ])
  },
})
