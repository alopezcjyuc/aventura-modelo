import Phaser from 'phaser';
import { audio } from './audio';

export const FONT = '"Fredoka", "Trebuchet MS", Verdana, sans-serif';
export const BODY_FONT = '"Nunito", "Trebuchet MS", Verdana, sans-serif';

export const UI = {
  ink: '#14324e',
  cream: '#fff9ec',
  navy: '#0d2440',
  blue: '#1d6fd1',
  blueDark: '#15579f',
  yellow: '#ffd15c',
  green: '#3fa66a',
  greenDark: '#2f8453',
  red: '#e05b5b',
  purple: '#9b6ad6',
  muted: '#61788c',
  white: '#ffffff',
} as const;

export const UI_HEX = {
  cream: 0xfff9ec,
  white: 0xffffff,
  navy: 0x0d2440,
  blue: 0x1d6fd1,
  yellow: 0xffd15c,
  green: 0x3fa66a,
  red: 0xe05b5b,
  purple: 0x9b6ad6,
  ink: 0x14324e,
  shadow: 0x071a2e,
} as const;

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
  const radius = options.radius ?? Math.min(20, height / 2);
  const fill = options.fill ?? 0x1d6fd1;
  const textColor = options.textColor ?? UI.white;
  const fontSize = options.fontSize ?? 24;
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
      bg.fillStyle(0xffffff, 0.12);
      bg.fillRoundedRect((-width / 2) * scale, (-height / 2) * scale, width * scale, height * scale, radius);
    }
  };

  paint(false, false);

  const label = scene.add
    .text(0, 1, options.icon ? `${options.icon} ${options.label}` : options.label, {
      fontFamily: FONT,
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color: enabled ? textColor : '#f0f0f0',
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
  const radius = options.radius ?? 22;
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
  if (area === 'lectura') return 0x9b6ad6;
  if (area === 'matematicas') return 0x3fa66a;
  return 0xe9933b;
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
    const panel = addPanel(scene, -430, -85, 860, 170, { fill: UI_HEX.cream, alpha: 0.98, stroke: 0xf2c14e });
    const badge = scene.add.graphics();
    badge.fillStyle(0xf2c14e, 1);
    badge.fillRoundedRect(-414, -112, 300, 40, 20);
    const nameText = scene.add
      .text(-264, -92, '', {
        fontFamily: FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: UI.ink,
      })
      .setOrigin(0.5);
    const lineText = scene.add
      .text(-402, -48, '', {
        fontFamily: BODY_FONT,
        fontSize: '22px',
        color: '#1f3a52',
        wordWrap: { width: 600, useAdvancedWrap: true },
        lineSpacing: 2,
      })
      .setOrigin(0, 0);
    const continueButton = uiButton(scene, 330, 58, {
      width: 170,
      height: 46,
      label: 'Continuar',
      fill: 0x1d6fd1,
      fontSize: 20,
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
      .rectangle(480, 270, 960, 540, 0x071a2e, 0.55)
      .setScrollFactor(0)
      .setDepth(12000)
      .setInteractive({ useHandCursor: false });
    shade.on('pointerdown', () => this.close());
    const panel = addPanel(scene, 150, 60, 660, 420, { fill: UI_HEX.cream, alpha: 0.99, stroke: 0xf2c14e });
    const titleText = addText(scene, 480, 104, '', 30, UI.ink);
    const bodyText = scene.add
      .text(200, 146, '', {
        fontFamily: BODY_FONT,
        fontSize: '20px',
        color: '#26445e',
        wordWrap: { width: 560, useAdvancedWrap: true },
        lineSpacing: 7,
      })
      .setOrigin(0, 0);
    const close = uiButton(scene, 772, 96, {
      width: 44,
      height: 44,
      label: '✕',
      fill: 0xffffff,
      textColor: UI.ink,
      fontSize: 20,
      radius: 22,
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
    this.bodyText.setFontSize(body.length > 320 ? 17 : 20);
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
            fill: action.fill ?? 0x1d6fd1,
            textColor: action.textColor ?? UI.white,
            fontSize: 20,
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
