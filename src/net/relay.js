// Set this to the deployed Worker origin (wss://...) to use relayed rooms.
const relayOrigin = ''
class RoomEvents {
  constructor() {
    this.handlers = {}
  }
  on(name, fn) {
    this.handlers[name] = fn
  }
  emit(name, value) {
    this.handlers[name]?.(value)
  }
}
class RoomSocket extends RoomEvents {
  constructor(hosting, room, metadata) {
    super()
    this.hosting = hosting
    this.room = room
    this.metadata = metadata
    this.links = new Map()
    this.key = runtime.lobby.token()
    this.reconnect()
  }
  reconnect() {
    this.disconnected = false
    const ws = (this.ws = new WebSocket(relayOrigin + '/' + this.room))
    const timeout = setTimeout(() => ws.close(), 8000)
    ws.onopen = () =>
      ws.send(
        JSON.stringify(
          this.hosting
            ? {
                role: 'tv',
                key: this.key,
              }
            : this.metadata,
        ),
      )
    ws.onmessage = (e) => {
      if (this.destroyed || ws !== this.ws) return
      const m = JSON.parse(e.data)
      if (m.ready) {
        clearTimeout(timeout)
        this.open = true
        this.emit('open')
        return
      }
      const id = this.hosting ? m.id : 'tv'
      if (m.join) {
        const link = this.makeLink(id, m.join)
        this.emit('connection', link)
        link.emit('open')
        return
      }
      const link = this.links.get(id)
      if (m.drop) link?.finish()
      else link?.emit('data', m.data)
    }
    ws.onclose = (e) => {
      clearTimeout(timeout)
      if (this.destroyed || ws !== this.ws) return
      const wasOpen = this.open
      this.open = false
      this.disconnected = true
      for (const link of this.links.values()) link.finish()
      if (!wasOpen)
        this.emit('error', {
          type: e.code === 4001 ? 'unavailable-id' : e.code === 4004 ? 'peer-unavailable' : 'relay',
        })
      this.emit('disconnected')
    }
  }
  makeLink(id, metadata) {
    const link = new RoomEvents(),
      ws = this.ws
    link.metadata = metadata
    link.open = true
    link.dataChannel = ws
    link.send = (data) =>
      ws.send(
        JSON.stringify({
          id,
          data,
        }),
      )
    link.finish = () => {
      if (!link.open) return
      link.open = false
      this.links.delete(id)
      link.emit('close')
    }
    link.close = () => {
      if (!link.open) return
      if (!this.hosting) ws.close()
      else if (ws.readyState === 1)
        ws.send(
          JSON.stringify({
            id,
            drop: true,
          }),
        )
      link.finish()
    }
    this.links.set(id, link)
    return link
  }
  connect() {
    const link = this.makeLink('tv', this.metadata)
    queueMicrotask(() => link.emit('open'))
    return link
  }
  disconnect() {
    this.ws.close()
  }
  destroy() {
    this.destroyed = true
    this.ws.close()
    this.links.clear()
  }
}
export { relayOrigin, RoomEvents, RoomSocket }
