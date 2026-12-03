import Phaser from 'phaser';
import { COLOR, COLOR_HEX, RADIUS, SHADOW, TYPE } from '@aventura/design-tokens';
import { audio } from './audio';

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
    ? scene.add.image(0, 1, options.iconTexture).setDisplaySize(28, 28)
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
  container.setSize(width, height);
  container.setInteractive(
    new Phaser.Geom.Rectangle(0, 0, width, height),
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
    iconImage.setTexture(key).setDisplaySize(28, 28);
    layoutContent();
  };

  return { container, setLabel, setEnabled, setIconTexture };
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
  options: Partial<Phaser.Types.GameObjects.Text.TextStyle> & { bold?: boolean; wrap?: number } = {},
): Phaser.GameObjects.Text {
  const { bold, wrap, ...style } = options;
  return scene.add
    .text(x, y, text, {
      fontFamily: FONT,
      fontSize: `${size}px`,
      color,
      fontStyle: bold === false ? 'normal' : 'bold',
      ...(wrap ? { wordWrap: { width: wrap, useAdvancedWrap: true } } : {}),
      ...style,
    })
    .setOrigin(0.5);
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
  private lineText: Phaser.GameObjects.Text;
  private continueButton: UiButton;
  private lines: string[] = [];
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
    const nameText = scene.add
      .text(-264, -92, '', {
        fontFamily: FONT,
        fontSize: `${TYPE.size.lg}px`,
        fontStyle: 'bold',
        color: UI.ink,
      })
      .setOrigin(0.5);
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
    container.add([panel, badge, nameText, lineText, continueButton.container]);
    continueButton.container.setScrollFactor(0).setDepth(11001);
    this.container = container;
    this.nameText = nameText;
    this.lineText = lineText;
    this.continueButton = continueButton;
  }

  get isOpen(): boolean {
    return this.open;
  }

  openDialogue(
    speaker: string,
    emoji: string,
    lines: string[],
    onDone?: () => void,
  ): void {
    this.lines = lines.slice();
    this.index = 0;
    this.onDone = onDone;
    this.open = true;
    this.nameText.setText(`${emoji}  ${speaker}`);
    this.container.setVisible(true);
    this.container.setAlpha(0);
    this.scene.tweens.add({ targets: this.container, alpha: 1, duration: 180 });
    this.showLine();
  }

  private showLine(): void {
    const line = this.lines[this.index] ?? '';
    this.lineText.setText(line);
    this.continueButton.setLabel(this.index >= this.lines.length - 1 ? 'Listo' : 'Continuar');
    audio.speak(line, 'es-MX');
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
      label: '✕',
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
    this.bodyText.setText(body);
    this.bodyText.setFontSize(body.length > 320 ? TYPE.size.md : TYPE.size.lg);
    this.closeButton.container.setVisible(true);
    if (actions.length > 0) {
      const horizontalStep = actions.length > 1 ? 290 : 0;
      actions.forEach((action, index) => {
        const button = uiButton(
          this.scene,
          480 + (index - (actions.length - 1) / 2) * horizontalStep,
          432,
          {
            width: actions.length > 1 ? 250 : 280,
            height: 54,
            label: action.label,
            icon: action.icon,
            fill: action.fill ?? COLOR_HEX.blue,
            textColor: action.textColor ?? UI.white,
            fontSize: TYPE.size.lg,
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

export function createNameInput(initial: string): {
  getValue: () => string;
  setValue: (value: string) => void;
  destroy: () => void;
} {
  const layer = document.getElementById('dom-layer');
  const wrapper = document.createElement('div');
  wrapper.className = 'nickname-panel';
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
    destroy: () => {
      wrapper.remove();
    },
  };
}
