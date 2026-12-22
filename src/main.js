import { createWorld } from './core/world.js'
import { createRender } from './view/render.js'
import { createGallery } from './view/gallery.js'
import { createMenu } from './view/menu.js'
import { createSession } from './core/session.js'
import { createRound } from './core/round.js'
import { createSimulation } from './core/simulation.js'
import { createInput } from './controls/input.js'
import { createLobby } from './net/lobby.js'
import { createProtocol } from './net/protocol.js'
import { createPhone } from './controls/phone.js'
import { createConnection } from './net/connection.js'
import { createHaptics } from './controls/haptics.js'
import { createAudio } from './sound/audio.js'
import { createAmbience } from './sound/ambience.js'
import { createFeedback } from './sound/feedback.js'
import { createMusic } from './sound/music.js'
import { createLoop } from './core/loop.js'

export function createGame() {
  const runtime = { session: createSession() }
  runtime.world = createWorld(runtime)
  runtime.render = createRender(runtime)
  runtime.gallery = createGallery(runtime)
  runtime.menu = createMenu(runtime)

  runtime.round = createRound(runtime)
  runtime.simulation = createSimulation(runtime)
  runtime.input = createInput(runtime)
  runtime.lobby = createLobby(runtime)
  runtime.protocol = createProtocol(runtime)
  runtime.phone = createPhone(runtime)
  runtime.connection = createConnection(runtime)
  runtime.haptics = createHaptics(runtime)
  runtime.audio = createAudio(runtime)
  runtime.ambience = createAmbience(runtime)
  runtime.feedback = createFeedback(runtime)
  runtime.music = createMusic(runtime)
  runtime.loop = createLoop(runtime)
  runtime.round.reset('lobby')
  runtime.gallery.bind()
  runtime.menu.bind()
  runtime.round.bind()
  runtime.input.bind()
  runtime.phone.bind()
  runtime.haptics.bind()
  runtime.audio.bind()
  runtime.connection.bind()
  requestAnimationFrame(runtime.loop.loop)
  return runtime
}
