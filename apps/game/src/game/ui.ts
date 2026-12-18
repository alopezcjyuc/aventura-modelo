import Phaser from 'phaser';
import { COLOR, COLOR_HEX, MOTION, RADIUS, SHADOW, TYPE } from '@aventura/design-tokens';
import type { UiIconId } from '@aventura/shared-types';
import { audio } from './audio';
import { iconTextureKey } from '../icons';
import { fitFontSize } from './text-fit';
import { motionDuration, shouldAnimate } from './motion';

export { fitFontSize } from './text-fit';

export const FONT = TYPE.family.display;
export const BODY_FONT = TYPE.family.body;

// Alias de compatibilidad: el resto del juego importa UI/UI_HEX desde aquí.
export const UI = COLOR;
export const UI_HEX = COLOR_HEX;
export { RADIUS, SHADOW, TYPE };

export interface ButtonOptions {
  width: number;
  height: number;
  label: string;
  fill?: number;
  textColor?: string;
  fontSize?: number;
  radius?: number;
  icon?: string;
  iconTexture?: string;
  iconSize?: number;
  stroke?: number;
  onClick?: () => void;
  silent?: boolean;
}

export interface UiButton {
  container: Phaser.GameObjects.Container;
  setLabel: (label: string) => void;
  setEnabled: (enabled: boolean) => void;
  setIconTexture: (key: string) => void;
}

export function uiButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  options: ButtonOptions,
): UiButton {
  const width = options.width;
  const height = options.height;
  const radius = options.radius ?? Math.min(RADIUS.xxl, height / 2);
  const fill = options.fill ?? COLOR_HEX.blue;
  const textColor = options.textColor ?? UI.white;
  const fontSize = options.fontSize ?? TYPE.size.xxl;
  const container = scene.add.container(x, y);
  const bg = scene.add.graphics();
  let enabled = true;

  const paint = (hover: boolean, pressed: boolean) => {
    bg.clear();
    const scale = pressed ? 0.98 : 1;
    bg.fillStyle(UI_HEX.shadow, 0.22);
    bg.fillRoundedRect((-width / 2) * scale, (-height / 2) * scale + 4, width * scale, height * scale, radius);
    bg.fillStyle(fill, enabled ? 1 : 0.45);
    bg.fillRoundedRect((-width / 2) * scale, (-height / 2) * scale, width * scale, height * scale, radius);
    if (options.stroke !== undefined) {
      bg.lineStyle(3, options.stroke, 0.9);
      bg.strokeRoundedRect((-width / 2) * scale, (-height / 2) * scale, width * scale, height * scale, radius);
    }
    if (hover && enabled) {
      bg.fillStyle(COLOR_HEX.white, 0.12);
      bg.fillRoundedRect((-width / 2) * scale, (-height / 2) * scale, width * scale, height * scale, radius);
    }
  };

  paint(false, false);

  const label = scene.add
    .text(0, 1, options.icon ? `${options.icon} ${options.label}` : options.label, {
      fontFamily: FONT,
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color: enabled ? textColor : COLOR.disabled,
      align: 'center',
      wordWrap: { width: width - 24 },
    })
    .setOrigin(0.5);

  const iconImage = options.iconTexture
    ? scene.add
        .image(0, 1, options.iconTexture)
        .setDisplaySize(options.iconSize ?? 28, options.iconSize ?? 28)
    : null;

  const layoutContent = () => {
    if (!iconImage) return;
    if (!label.text) {
      iconImage.setX(0);
      label.setX(0);
      return;
    }
    const gap = 10;
    const iconWidth = iconImage.displayWidth;
    const textWidth = label.width;
    const total = iconWidth + gap + textWidth;
    iconImage.setX(-total / 2 + iconWidth / 2);
    label.setX(-total / 2 + iconWidth + gap + textWidth / 2);
  };

  layoutContent();
  container.add(iconImage ? [bg, label, iconImage] : [bg, label]);
  container.setName('ui-button');
  container.setData('ui', 'button');
  container.setSize(width, height);
  // Objetivo táctil mínimo de 44 px sin cambiar el dibujo del botón.
  const hitWidth = Math.max(width, 44);
  const hitHeight = Math.max(height, 44);
  container.setInteractive(
    new Phaser.Geom.Rectangle(0, 0, hitWidth, hitHeight),
    Phaser.Geom.Rectangle.Contains,
  );
  if (container.input) container.input.cursor = 'pointer';

  container.on('pointerover', () => {
    if (enabled) paint(true, false);
  });
  container.on('pointerout', () => {
    if (enabled) paint(false, false);
  });
  container.on('pointerdown', () => {
    if (enabled) {
      paint(true, true);
      container.setScale(0.98);
    }
  });
  container.on('pointerup', () => {
    if (!enabled) return;
    container.setScale(1);
    paint(true, false);
    if (!options.silent) audio.playSfx('click');
    options.onClick?.();
  });

  const setLabel = (value: string) => {
    label.setText(options.icon ? `${options.icon} ${value}` : value);
    layoutContent();
  };

  const setEnabled = (value: boolean) => {
    enabled = value;
    label.setAlpha(value ? 1 : 0.6);
    if (iconImage) iconImage.setAlpha(value ? 1 : 0.6);
    paint(false, false);
  };

  const setIconTexture = (key: string) => {
    if (!iconImage) return;
    iconImage.setTexture(key).setDisplaySize(options.iconSize ?? 28, options.iconSize ?? 28);
    layoutContent();
  };

  return { container, setLabel, setEnabled, setIconTexture };
}

/** Aplica `fitFontSize` a un texto ya creado (por ejemplo, al cambiar de línea). */
export function fitTextHeight(
  textObject: Phaser.GameObjects.Text,
  maxHeight: number,
  minSize = 12,
): void {
  const current = Number.parseInt(String(textObject.style.fontSize ?? '16'), 10) || 16;
  const fitted = fitFontSize(
    (candidate) => {
      textObject.setFontSize(candidate);
      return textObject.height;
    },
    maxHeight,
    current,
    minSize,
  );
  textObject.setFontSize(fitted);
}

export interface IconButtonOptions {
  size: number;
  iconTexture: string;
  iconSize?: number;
  fill?: number;
  stroke?: number;
  onClick?: () => void;
  silent?: boolean;
}

/** Botón circular para el HUD: mismo lenguaje que los botones de texto. */
export function uiIconButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  options: IconButtonOptions,
): { container: Phaser.GameObjects.Container; setIconTexture: (key: string) => void } {
  const radius = options.size / 2;
  const container = scene.add.container(x, y);
  const bg = scene.add.graphics();
  const fill = options.fill ?? COLOR_HEX.white;
  const stroke = options.stroke ?? COLOR_HEX.gold;

  const paint = (hover: boolean, pressed: boolean) => {
    const scale = pressed ? 0.94 : 1;
    bg.clear();
    bg.fillStyle(UI_HEX.shadow, 0.18);
    bg.fillCircle(0, 3 * scale, radius * scale);
    bg.fillStyle(fill, 0.96);
    bg.fillCircle(0, 0, radius * scale);
    bg.lineStyle(3, stroke, 0.9);
    bg.strokeCircle(0, 0, radius * scale);
    if (hover) {
      bg.fillStyle(COLOR_HEX.white, 0.18);
      bg.fillCircle(0, 0, radius * scale);
    }
  };

  const icon = scene.add
    .image(0, 0, options.iconTexture)
    .setDisplaySize(options.iconSize ?? radius * 1.1, options.iconSize ?? radius * 1.1);
  paint(false, false);
  container.add([bg, icon]);
  container.setName('ui-icon-button');
  container.setData('ui', 'button');
  container.setSize(options.size, options.size);
  const hitSize = Math.max(options.size, 44);
  container.setInteractive(
    new Phaser.Geom.Circle(hitSize / 2, hitSize / 2, hitSize / 2),
    Phaser.Geom.Circle.Contains,
  );
  if (container.input) container.input.cursor = 'pointer';

  container.on('pointerover', () => {
    paint(true, false);
    container.setScale(1.06);
  });
  container.on('pointerout', () => {
    paint(false, false);
    container.setScale(1);
  });
  container.on('pointerdown', () => {
    paint(true, true);
    container.setScale(0.96);
  });
  container.on('pointerup', () => {
    container.setScale(1);
    paint(true, false);
    if (!options.silent) audio.playSfx('click');
    options.onClick?.();
  });

  return {
    container,
    setIconTexture: (key: string) => {
      icon.setTexture(key).setDisplaySize(options.iconSize ?? radius * 1.1, options.iconSize ?? radius * 1.1);
    },
  };
}

export interface UiPill {
  container: Phaser.GameObjects.Container;
  setLabel: (label: string) => void;
  setIconTexture: (key: string) => void;
}

/** Píldora con icono y texto para contadores (estrellas, progreso). */
export function uiPill(
  scene: Phaser.Scene,
  x: number,
  y: number,
  options: {
    width: number;
    height: number;
    label: string;
    iconTexture?: string;
    iconSize?: number;
    fill?: number;
    alpha?: number;
    textColor?: string;
    fontSize?: number;
    stroke?: number;
  },
): UiPill {
  const container = scene.add.container(x, y);
  const bg = scene.add.graphics();
  bg.fillStyle(options.fill ?? COLOR_HEX.white, options.alpha ?? 0.94);
  bg.fillRoundedRect(-options.width / 2, -options.height / 2, options.width, options.height, options.height / 2);
  if (options.stroke !== undefined) {
    bg.lineStyle(2.5, options.stroke, 0.9);
    bg.strokeRoundedRect(-options.width / 2, -options.height / 2, options.width, options.height, options.height / 2);
  }

  const label = scene.add
    .text(0, 1, options.label, {
      fontFamily: FONT,
      fontSize: `${options.fontSize ?? 16}px`,
      fontStyle: 'bold',
      color: options.textColor ?? COLOR.yellowDeep,
    })
    .setOrigin(0.5);

  const icon = options.iconTexture
    ? scene.add
        .image(0, 0, options.iconTexture)
        .setDisplaySize(options.iconSize ?? 22, options.iconSize ?? 22)
    : null;

  const layout = () => {
    if (!icon) return;
    const gap = 7;
    const total = icon.displayWidth + gap + label.width;
    icon.setX(-total / 2 + icon.displayWidth / 2);
    label.setX(-total / 2 + icon.displayWidth + gap + label.width / 2);
  };
  layout();

  container.add(icon ? [bg, icon, label] : [bg, label]);
  container.setName('ui-pill');
  container.setData('ui', 'pill');
  container.setSize(options.width, options.height);

  return {
    container,
    setLabel: (value: string) => {
      label.setText(value);
      layout();
    },
    setIconTexture: (key: string) => {
      if (!icon) return;
      icon.setTexture(key).setDisplaySize(options.iconSize ?? 22, options.iconSize ?? 22);
      layout();
    },
  };
}

/** Toast efímero con el mismo estilo en todo el juego. */
export class Toast {
  private container: Phaser.GameObjects.Container | null = null;
  private timer: Phaser.Time.TimerEvent | null = null;

  constructor(
    private scene: Phaser.Scene,
    private options: { y?: number; maxWidth?: number; depth?: number } = {},
  ) {}

  show(message: string, duration = 3200): void {
    this.hide();
    const maxWidth = this.options.maxWidth ?? 600;
    const container = this.scene.add
      .container(480, this.options.y ?? 410)
      .setScrollFactor(0)
      .setDepth(this.options.depth ?? 10010)
      .setAlpha(0);
    const text = this.scene.add
      .text(0, 0, message, {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: COLOR.cream,
        align: 'center',
        wordWrap: { width: maxWidth - 44 },
      })
      .setOrigin(0.5);
    const width = Math.min(maxWidth, text.width + 48);
    const bg = this.scene.add.graphics();
    bg.fillStyle(COLOR_HEX.navy, 0.92);
    bg.fillRoundedRect(-width / 2, -24, width, 48, 24);
    bg.lineStyle(2, COLOR_HEX.yellow, 0.8);
    bg.strokeRoundedRect(-width / 2, -24, width, 48, 24);
    container.add([bg, text]);
    container.setName('ui-toast');
    if (shouldAnimate()) {
      this.scene.tweens.add({
        targets: container,
        alpha: 1,
        duration: MOTION.duration.toast,
        ease: MOTION.ease.out,
      });
    } else {
      container.setAlpha(1);
    }
    this.container = container;
    this.timer = this.scene.time.delayedCall(duration, () => {
      if (!container.active) return;
      if (!shouldAnimate()) {
        container.destroy();
        if (this.container === container) this.container = null;
        return;
      }
      this.scene.tweens.add({
        targets: container,
        alpha: 0,
        duration: MOTION.duration.feedback,
        ease: MOTION.ease.in,
        onComplete: () => {
          container.destroy();
          if (this.container === container) this.container = null;
        },
      });
    });
  }

  hide(): void {
    this.timer?.remove(false);
    this.timer = null;
    if (this.container) {
      this.container.destroy();
      this.container = null;
    }
  }
}

export function addPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  options: { fill?: number; alpha?: number; radius?: number; stroke?: number; shadow?: boolean } = {},
): Phaser.GameObjects.Graphics {
  const graphics = scene.add.graphics({ x, y });
  const radius = options.radius ?? RADIUS.panel;
  if (options.shadow !== false) {
    graphics.fillStyle(UI_HEX.shadow, 0.18);
    graphics.fillRoundedRect(0, 6, width, height, radius);
  }
  graphics.fillStyle(options.fill ?? UI_HEX.cream, options.alpha ?? 0.96);
  graphics.fillRoundedRect(0, 0, width, height, radius);
  if (options.stroke !== undefined) {
    graphics.lineStyle(3, options.stroke, 0.85);
    graphics.strokeRoundedRect(0, 0, width, height, radius);
  }
  return graphics;
}

export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size: number,
  color: string = UI.ink,
  options: Partial<Phaser.Types.GameObjects.Text.TextStyle> & {
    bold?: boolean;
    wrap?: number;
    maxHeight?: number;
    minSize?: number;
  } = {},
): Phaser.GameObjects.Text {
  const { bold, wrap, maxHeight, minSize, ...style } = options;
  const gameObject = scene.add.text(x, y, text, {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    fontStyle: bold === false ? 'normal' : 'bold',
    ...(wrap ? { wordWrap: { width: wrap, useAdvancedWrap: true } } : {}),
    ...style,
  });
  if (maxHeight !== undefined) {
    const fitted = fitFontSize(
      (candidate) => {
        gameObject.setFontSize(candidate);
        return gameObject.height;
      },
      maxHeight,
      size,
      minSize ?? 12,
    );
    gameObject.setFontSize(fitted);
  }
  return gameObject.setOrigin(0.5);
}

export function areaColor(area: 'lectura' | 'matematicas' | 'ingles'): number {
  if (area === 'lectura') return COLOR_HEX.purple;
  if (area === 'matematicas') return COLOR_HEX.green;
  return COLOR_HEX.orange;
}

export function formatSeconds(total: number): string {
  const minutes = Math.floor(total / 60);
  const seconds = Math.floor(total % 60);
  if (minutes <= 0) return `${seconds} s`;
  return `${minutes} min`;
}

export class DialogueBox {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private nameText: Phaser.GameObjects.Text;
  private nameIcon: Phaser.GameObjects.Image;
  private portraitFrame: Phaser.GameObjects.Graphics;
  private portrait: Phaser.GameObjects.Image;
  private lineText: Phaser.GameObjects.Text;
  private continueButton: UiButton;
  private lines: string[] = [];
  private lineIds: Array<string | null> = [];
  private lineLang: 'es-MX' | 'en-US' = 'es-MX';
  private index = 0;
  private onDone: (() => void) | undefined;
  private open = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const container = scene.add.container(480, 452).setScrollFactor(0).setDepth(11000).setVisible(false);
    const panel = addPanel(scene, -430, -85, 860, 170, { fill: UI_HEX.cream, alpha: 0.98, stroke: COLOR_HEX.gold });
    const badge = scene.add.graphics();
    badge.fillStyle(COLOR_HEX.gold, 1);
    badge.fillRoundedRect(-414, -112, 300, 40, 20);
    const nameIcon = scene.add.image(-390, -92, 'icon-star').setDisplaySize(24, 24);
    const nameText = scene.add
      .text(-250, -92, '', {
        fontFamily: FONT,
        fontSize: `${TYPE.size.lg}px`,
        fontStyle: 'bold',
        color: UI.ink,
      })
      .setOrigin(0, 0.5);
    const portraitFrame = scene.add.graphics();
    portraitFrame.fillStyle(UI_HEX.white, 1);
    portraitFrame.fillRoundedRect(-416, -60, 96, 96, 22);
    portraitFrame.lineStyle(3, COLOR_HEX.gold, 0.9);
    portraitFrame.strokeRoundedRect(-416, -60, 96, 96, 22);
    const portrait = scene.add.image(-414, -58, 'icon-star').setOrigin(0, 0).setDisplaySize(92, 92);
    portraitFrame.setVisible(false);
    portrait.setVisible(false);
    const lineText = scene.add
      .text(-402, -48, '', {
        fontFamily: BODY_FONT,
        fontSize: `${TYPE.size.xl}px`,
        color: COLOR.inkBody,
        wordWrap: { width: 600, useAdvancedWrap: true },
        lineSpacing: 2,
      })
      .setOrigin(0, 0);
    const continueButton = uiButton(scene, 330, 58, {
      width: 170,
      height: 46,
      label: 'Continuar',
      fill: COLOR_HEX.blue,
      fontSize: TYPE.size.lg,
      onClick: () => this.advance(),
    });
    container.add([
      panel,
      badge,
      nameIcon,
      nameText,
      portraitFrame,
      portrait,
      lineText,
      continueButton.container,
    ]);
    continueButton.container.setScrollFactor(0).setDepth(11001);
    this.container = container;
    this.nameIcon = nameIcon;
    this.nameText = nameText;
    this.portraitFrame = portraitFrame;
    this.portrait = portrait;
    this.lineText = lineText;
    this.continueButton = continueButton;
  }

  get isOpen(): boolean {
    return this.open;
  }

  private setPortrait(texture?: string): void {
    const visible = Boolean(texture && this.scene.textures.exists(texture));
    this.portraitFrame.setVisible(visible);
    this.portrait.setVisible(visible);
    if (visible && texture) {
      this.portrait.setTexture(texture);
      this.portrait.setDisplaySize(92, 92);
      this.lineText.setX(-300).setWordWrapWidth(540);
    } else {
      this.lineText.setX(-402).setWordWrapWidth(600);
    }
  }

  openDialogue(
    speaker: string,
    icon: UiIconId,
    lines: string[],
    onDone?: () => void,
    lineIds?: Array<string | null>,
    lineLang: 'es-MX' | 'en-US' = 'es-MX',
    portrait?: string,
  ): void {
    this.lines = lines.slice();
    this.lineIds = lineIds?.slice() ?? [];
    this.lineLang = lineLang;
    this.index = 0;
    this.onDone = onDone;
    this.open = true;
    this.nameIcon.setTexture(iconTextureKey(icon));
    this.nameText.setText(speaker);
    this.setPortrait(portrait);
    this.container.setVisible(true);
    this.container.setAlpha(0);
    if (shouldAnimate()) {
      this.scene.tweens.add({
        targets: this.container,
        alpha: 1,
        duration: motionDuration(MOTION.duration.fast),
        ease: MOTION.ease.out,
      });
    } else {
      this.container.setAlpha(1);
    }
    this.showLine();
  }

  private showLine(): void {
    const line = this.lines[this.index] ?? '';
    this.lineText.setText(line);
    this.lineText.setFontSize(TYPE.size.xl);
    fitTextHeight(this.lineText, 74, TYPE.size.sm);
    this.continueButton.setLabel(this.index >= this.lines.length - 1 ? 'Listo' : 'Continuar');
    const lineId = this.lineIds[this.index] ?? null;
    if (lineId) {
      audio.speakAsset(lineId, line, this.lineLang);
    } else {
      audio.speak(line, this.lineLang);
    }
  }

  advance(): void {
    if (!this.open) return;
    if (this.index < this.lines.length - 1) {
      this.index += 1;
      audio.playSfx('click');
      this.showLine();
      return;
    }
    this.closeDialogue();
    this.onDone?.();
  }

  closeDialogue(): void {
    this.open = false;
    this.container.setVisible(false);
    audio.cancelVoice();
  }
}

export interface ModalAction {
  label: string;
  icon?: string;
  iconTexture?: string;
  fill?: number;
  textColor?: string;
  onClick: () => void;
}

export class Modal {
  private container: Phaser.GameObjects.Container;
  private titleText: Phaser.GameObjects.Text;
  private bodyText: Phaser.GameObjects.Text;
  private scene: Phaser.Scene;
  private closeButton: UiButton;
  private actionButtons: UiButton[] = [];
  private open = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const container = scene.add.container(0, 0).setScrollFactor(0).setDepth(12000).setVisible(false);
    const shade = scene.add
      .rectangle(480, 270, 960, 540, COLOR_HEX.shadow, 0.55)
      .setScrollFactor(0)
      .setDepth(12000)
      .setInteractive({ useHandCursor: false });
    shade.on('pointerdown', () => this.close());
    const panel = addPanel(scene, 150, 60, 660, 420, { fill: UI_HEX.cream, alpha: 0.99, stroke: COLOR_HEX.gold });
    const titleText = addText(scene, 480, 104, '', TYPE.size.title, UI.ink);
    const bodyText = scene.add
      .text(200, 146, '', {
        fontFamily: BODY_FONT,
        fontSize: `${TYPE.size.lg}px`,
        color: COLOR.inkModal,
        wordWrap: { width: 560, useAdvancedWrap: true },
        lineSpacing: 7,
      })
      .setOrigin(0, 0);
    const close = uiButton(scene, 772, 96, {
      width: 44,
      height: 44,
      label: '',
      iconTexture: 'icon-close',
      iconSize: 18,
      fill: COLOR_HEX.white,
      textColor: UI.ink,
      fontSize: TYPE.size.lg,
      radius: RADIUS.panel,
      onClick: () => this.close(),
    });
    container.add([shade, panel, titleText, bodyText, close.container]);
    close.container.setScrollFactor(0).setDepth(12001);
    this.container = container;
    this.titleText = titleText;
    this.bodyText = bodyText;
    this.closeButton = close;
  }

  get isOpen(): boolean {
    return this.open;
  }

  openModal(title: string, body: string, actions: ModalAction[] = []): void {
    this.actionButtons.forEach((button) => button.container.destroy());
    this.actionButtons = [];
    this.open = true;
    this.titleText.setText(title);
    fitTextHeight(this.titleText, 40, TYPE.size.lg);
    this.bodyText.setText(body);
    this.bodyText.setFontSize(TYPE.size.lg);
    fitTextHeight(this.bodyText, 232, TYPE.size.sm);
    this.closeButton.container.setVisible(true);
    if (actions.length > 0) {
      const count = actions.length;
      const gap = 12;
      const width = count === 1 ? 280 : Math.min(250, Math.floor((612 - gap * (count - 1)) / count));
      const totalWidth = count * width + gap * (count - 1);
      const startX = 480 - totalWidth / 2 + width / 2;
      const fontSize = count > 2 ? 16 : TYPE.size.lg;
      actions.forEach((action, index) => {
        const button = uiButton(
          this.scene,
          startX + index * (width + gap),
          432,
          {
            width,
            height: 54,
            label: action.label,
            icon: action.icon,
            iconTexture: action.iconTexture,
            iconSize: count > 2 ? 18 : 22,
            fill: action.fill ?? COLOR_HEX.blue,
            textColor: action.textColor ?? UI.white,
            fontSize,
            onClick: action.onClick,
          },
        );
        this.container.add(button.container);
        button.container.setScrollFactor(0).setDepth(12001);
        this.actionButtons.push(button);
      });
    }
    this.container.setVisible(true);
    audio.playSfx('open');
  }

  close(): void {
    if (!this.open) return;
    this.open = false;
    this.actionButtons.forEach((button) => button.container.destroy());
    this.actionButtons = [];
    this.container.setVisible(false);
    audio.playSfx('click');
  }
}

export function createNameInput(
  initial: string,
  options: { placement?: 'left' | 'right' } = {},
): {
  getValue: () => string;
  setValue: (value: string) => void;
  setVisible: (visible: boolean) => void;
  destroy: () => void;
} {
  const layer = document.getElementById('dom-layer');
  const wrapper = document.createElement('div');
  wrapper.className = options.placement === 'right' ? 'nickname-panel nickname-panel--right' : 'nickname-panel';
  const label = document.createElement('label');
  label.textContent = 'Tu nombre';
  label.htmlFor = 'nickname-input';
  const input = document.createElement('input');
  input.id = 'nickname-input';
  input.type = 'text';
  input.maxLength = 12;
  input.value = initial;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.addEventListener('keydown', (event) => event.stopPropagation());
  input.addEventListener('keyup', (event) => event.stopPropagation());
  wrapper.append(label, input);
  layer?.appendChild(wrapper);

  return {
    getValue: () => input.value.trim().slice(0, 12),
    setValue: (value: string) => {
      input.value = value.slice(0, 12);
    },
    setVisible: (visible: boolean) => {
      wrapper.style.visibility = visible ? '' : 'hidden';
    },
    destroy: () => {
      wrapper.remove();
    },
  };
}
