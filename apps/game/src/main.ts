import Phaser from 'phaser';
import '@aventura/design-tokens/tokens.css';
import './fonts.css';
import './styles.css';
import { BootScene } from './game/scenes/BootScene';
import { audio as audioModule } from './game/audio';
import { configureMotion, prefersReducedMotion } from './game/motion';
import { TitleScene } from './game/scenes/TitleScene';
import { ProfileScene } from './game/scenes/ProfileScene';
import { CustomizeScene } from './game/scenes/CustomizeScene';
import { WorldScene } from './game/scenes/WorldScene';
import { ActivityScene } from './game/scenes/ActivityScene';
import { BubblesScene } from './game/scenes/BubblesScene';
import { ObstacleRaceScene } from './game/scenes/ObstacleRaceScene';
import { PelotaScene } from './game/scenes/PelotaScene';
import { RayuelaScene } from './game/scenes/RayuelaScene';
import { TorreScene } from './game/scenes/TorreScene';
import { registerServiceWorker } from './pwa';
import { preferGameLandscape } from './orientation';
import { autoSync, getSettings } from '@aventura/data-store';
import { playLimit } from './game/playLimit';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  backgroundColor: '#fff8ec',
  width: 960,
  height: 540,
  scale: {
    mode: Phaser.Scale.FIT,
    // El contenedor ya centra el lienzo con flex; un autoCenter de Phaser
    // sumaría un margen extra y dejaría el canvas desplazado a la derecha.
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: false,
  },
  input: {
    activePointers: 4,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, TitleScene, ProfileScene, CustomizeScene, WorldScene, ActivityScene, BubblesScene, ObstacleRaceScene, PelotaScene, RayuelaScene, TorreScene],
};

function startGame(): void {
  preferGameLandscape();
  const game = new Phaser.Game(config);
  playLimit.attachGame(game);
  void getSettings()
    .then((settings) => playLimit.configureFromSettings(settings))
    .catch(() => undefined);

  if (import.meta.env.DEV) {
    (window as unknown as { __aventuraGame?: Phaser.Game }).__aventuraGame = game;
    (window as unknown as { __aventuraPlayLimit?: typeof playLimit }).__aventuraPlayLimit =
      playLimit;
    (window as unknown as { __aventuraAudioService?: typeof audioModule }).__aventuraAudioService =
      audioModule;
    (window as unknown as {
      __aventuraMotion?: {
        configureMotion: typeof configureMotion;
        prefersReducedMotion: typeof prefersReducedMotion;
      };
    }).__aventuraMotion = { configureMotion, prefersReducedMotion };
  }
}

// Phaser renderiza texto en el primer frame: esperamos a las fuentes para que
// no aparezca antes la fuente de respaldo. Si falla, el juego arranca igual.
if (document.fonts?.load) {
  Promise.all([
    document.fonts.load('700 24px Fredoka'),
    document.fonts.load('700 24px Nunito'),
    document.fonts.load('400 16px Nunito'),
  ])
    .then(startGame)
    .catch(startGame);
} else {
  startGame();
}

registerServiceWorker();

// La cola de sincronización se vacía sola al arrancar, al volver la red y al
// regresar a la app; nunca bloquea el juego si no hay conexión.
window.addEventListener('online', () => void autoSync());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void autoSync();
});
window.setTimeout(() => void autoSync(), 4000);
