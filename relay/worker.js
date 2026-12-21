// One in-memory switch per room. Only the TV can address individual phones.
export default {
  fetch(request, env) {
    const code = new URL(request.url).pathname.slice(1)
    if (request.headers.get('Origin') !== env.GAME_ORIGIN ||
        request.headers.get('Upgrade')?.toLowerCase() !== 'websocket' ||
        !/^[A-Z2-9]{6}$/.test(code)) return new Response('Invalid room', {status: 403})
    return env.ROOM.get(env.ROOM.idFromName(code)).fetch(request)
  }
}

export class Room {
  constructor(ctx) { this.ctx = ctx }
  fetch() {
    if (this.ctx.getWebSockets().length >= 16) return new Response('Full', {status: 429})
    const [client, socket] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(socket)
    return new Response(null, {status: 101, webSocket: client})
  }
  webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 16384) return ws.close(1009, 'Too large')
    let m
    try { m = JSON.parse(raw) } catch { return ws.close(1007, 'Invalid JSON') }
    if (!m || typeof m !== 'object') return ws.close(1008, 'Invalid message')
    const clients = this.ctx.getWebSockets().filter(s => s.readyState === 1)
    const host = clients.find(s => s.deserializeAttachment()?.id === 'tv')
    const auth = ws.deserializeAttachment()
    if (!auth) {
      if (m.role === 'tv') {
        if (!/^[a-f0-9]{32}$/.test(m.key)) return ws.close(1008, 'Bad key')
        if (host && host.deserializeAttachment().key !== m.key) return ws.close(4001, 'Occupied')
        if (host) {
          host.serializeAttachment(null)
          host.close(4002, 'Replaced')
          for (const s of clients) if (s !== ws && s !== host) s.close(4003, 'Reconnect')
        }
        ws.serializeAttachment({id:'tv', key:m.key})
        ws.send('{"ready":true}')
        return
      }
      if (!host) return ws.close(4004, 'Missing room')
      if (!['ghost','keeper'].includes(m.role) || !/^[a-f0-9]{32}$/.test(m.seat)) return ws.close(1008, 'Invalid role')
      const id = crypto.randomUUID()
      ws.serializeAttachment({id})
      ws.send('{"ready":true}')
      host.send(JSON.stringify({id, join:{role:m.role, seat:m.seat, v:m.v===2?2:1, view3d:m.view3d===true}}))
    } else if (ws === host) {
      const target = clients.find(s => s !== ws && s.deserializeAttachment()?.id === m.id)
      if (!target) return
      if (m.drop) target.close(4005, 'Room closed channel')
      else target.send(JSON.stringify({data:m.data}))
    } else if (host && auth.id !== 'tv' && raw.length <= 1024) {
      host.send(JSON.stringify({id:auth.id, data:m.data}))
    }
  }
  webSocketClose(ws, code, reason) {
    const id = ws.deserializeAttachment()?.id
    ws.close(code === 1000 ? 1000 : 4000, 'Disconnected')
    if (!id) return
    for (const s of this.ctx.getWebSockets()) {
      if (s === ws || s.readyState !== 1) continue
      if (id === 'tv') s.close(4003, 'Reconnect')
      else if (s.deserializeAttachment()?.id === 'tv') s.send(JSON.stringify({id, drop:true}))
    }
  }
  webSocketError(ws) { this.webSocketClose(ws, 4000) }
}
