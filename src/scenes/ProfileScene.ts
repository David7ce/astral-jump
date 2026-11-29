import Phaser from 'phaser';
import { audio } from '../audio/engine';
import { music } from '../audio/music';
import { t } from '../content/strings';
import { gamepad } from '../core/gamepad';
import { NAME_MAX, normaliseName } from '../core/profiles';
import {
  activeProfile,
  createProfile,
  deleteProfile,
  hasProfile,
  loadSettings,
  profileSummary,
  profiles,
  renameProfile,
  selectProfile,
} from '../core/save';
import { formatTime } from '../core/time';
import { VIEW_H, VIEW_W } from '../config';
import type { Profile } from '../core/profiles';
import type { Lang } from '../types';

const ROW_W = 640;
const ROW_H = 50;
const ROW_STEP = 58;
const ROW_TOP = 168;
const ROW_ROWS = 4;

interface RowView {
  container: Phaser.GameObjects.Container;
  panel: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  detail: Phaser.GameObjects.Text;
  index: number;
}

/**
 * The card that opens the game: who is playing. Each name is a local profile
 * with its own run, record and attic; picking one makes the rest of the game
 * read that player's keys. No account, no server.
 */
export class ProfileScene extends Phaser.Scene {
  private lang: Lang = 'es';
  private list: Profile[] = [];
  private index = 0;
  private rows: RowView[] = [];
  private rowsFirst = 0;
  private inputEl?: HTMLInputElement;
  private hint!: Phaser.GameObjects.Text;
  private action!: Phaser.GameObjects.Text;
  private emptyLabel?: Phaser.GameObjects.Text;
  private confirmId: string | null = null;
  private renaming: string | null = null;
  private leaving = false;
  private onKey = (event: KeyboardEvent) => this.handleKey(event);

  constructor() {
    super('players');
  }

  init(): void {
    const settings = loadSettings();
    this.lang = settings.language;
    this.list = profiles();
    const current = activeProfile();
    const at = current ? this.list.findIndex((profile) => profile.id === current.id) : -1;
    this.index = at >= 0 ? at : 0;
    this.rows = [];
    this.rowsFirst = 0;
    this.confirmId = null;
    this.renaming = null;
    this.leaving = false;
  }

  create(): void {
    music.play('menu');
    music.setAstral(false);
    music.setVolume(0.9);
    audio.applyMute(loadSettings().mute);

    this.add.image(-240, 0, 'bg-sky').setOrigin(0, 0);
    this.add.image(-240, 0, 'bg-far').setOrigin(0, 0).setAlpha(0.7);
    this.add.image(-240, 0, 'bg-near').setOrigin(0, 0).setAlpha(0.5);
    this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x05040c, 0.52).setOrigin(0);

    this.add
      .text(VIEW_W / 2, 44, t(this.lang, 'players.title'), {
        fontFamily: 'monospace',
        fontSize: '30px',
        color: '#f2e8d5',
      })
      .setOrigin(0.5)
      .setLetterSpacing(9)
      .setShadow(3, 3, '#0a0812', 5);

    this.add
      .text(VIEW_W / 2, 84, t(this.lang, 'players.who'), {
        fontFamily: 'monospace',
        fontSize: '26px',
        color: '#8fe6ff',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4);

    this.add
      .text(VIEW_W / 2, 110, t(this.lang, 'players.subtitle'), {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#b9c4d8',
      })
      .setOrigin(0.5);

    this.renderList();

    this.add
      .text(VIEW_W / 2, 384, t(this.lang, 'players.name'), {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#7f93b8',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4);

    this.buildInput();

    const createButton = this.add
      .text(VIEW_W / 2, 456, t(this.lang, 'players.create'), {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#f2c46b',
        backgroundColor: '#151029',
        padding: { x: 18, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    createButton.on('pointerover', () => createButton.setColor('#ffffff'));
    createButton.on('pointerout', () => createButton.setColor('#f2c46b'));
    createButton.on('pointerdown', () => this.submit());
    this.action = createButton;

    this.hint = this.add
      .text(VIEW_W / 2, 486, t(this.lang, 'players.hint'), {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#7f93b8',
        align: 'center',
        wordWrap: { width: 760 },
      })
      .setOrigin(0.5);

    if (this.list.length > 0) {
      this.add
        .text(24, 514, t(this.lang, 'players.rename'), {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#8fe6ff',
        })
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.armRename());

      const remove = this.add
        .text(176, 514, t(this.lang, 'players.delete'), {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#c78a8a',
        })
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });
      remove.on('pointerdown', () => this.armDelete());
    }

    if (hasProfile()) {
      this.add
        .text(VIEW_W - 24, 514, t(this.lang, 'players.back'), {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#8fe6ff',
        })
        .setOrigin(1, 0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.back());
    }

    window.addEventListener('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.onKey);
      this.inputEl?.blur();
    });
  }

  private buildInput(): void {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'name-input';
    input.maxLength = NAME_MAX;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.placeholder = t(this.lang, 'players.placeholder');
    input.setAttribute('aria-label', t(this.lang, 'players.name'));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        this.submit();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        if (!this.cancelRename()) this.back();
      }
    });
    this.inputEl = input;
    const dom = this.add.dom(VIEW_W / 2, 412, input);
    // Phaser measures the element before the browser has laid the field out, so
    // its origin would sit a few pixels off; measure again once it is in place.
    this.time.delayedCall(0, () => dom.updateSize());
    if (this.list.length === 0) input.focus();
  }

  private first(): number {
    return Math.max(0, Math.min(this.index - Math.floor(ROW_ROWS / 2), this.list.length - ROW_ROWS));
  }

  private renderList(): void {
    this.rows.forEach((row) => row.container.destroy(true));
    this.rows = [];
    this.rowsFirst = this.first();

    this.list.slice(this.rowsFirst, this.rowsFirst + ROW_ROWS).forEach((profile, offset) => {
      const index = this.rowsFirst + offset;
      const y = ROW_TOP + offset * ROW_STEP;

      const panel = this.add.graphics();
      const label = this.add
        .text(-ROW_W / 2 + 24, 0, profile.name, {
          fontFamily: 'monospace',
          fontSize: '20px',
          color: '#f2e8d5',
        })
        .setOrigin(0, 0.5);
      const detail = this.add
        .text(ROW_W / 2 - 24, 0, '', {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#9aa8c6',
        })
        .setOrigin(1, 0.5);

      const container = this.add.container(VIEW_W / 2, y, [panel, label, detail]);
      container.setSize(ROW_W, ROW_H);
      container.setInteractive(
        new Phaser.Geom.Rectangle(0, 0, ROW_W, ROW_H),
        Phaser.Geom.Rectangle.Contains
      );
      container.on('pointerover', () => {
        if (this.index === index) return;
        this.index = index;
        this.refreshRows();
      });
      container.on('pointerdown', () => {
        this.index = index;
        this.play(profile);
      });

      this.rows.push({ container, panel, label, detail, index });
    });

    this.emptyLabel?.destroy();
    this.emptyLabel = undefined;
    if (this.list.length === 0) {
      this.emptyLabel = this.add
        .text(VIEW_W / 2, ROW_TOP + ROW_H, t(this.lang, 'players.empty'), {
          fontFamily: 'monospace',
          fontSize: '15px',
          color: '#7f93b8',
        })
        .setOrigin(0.5);
    }

    this.refreshRows();
  }

  private refreshRows(): void {
    this.rows.forEach((row) => {
      const profile = this.list[row.index];
      if (!profile) return;
      const selected = row.index === this.index;
      row.panel.clear();
      row.panel.fillStyle(selected ? 0x1b1636 : 0x0d0b1a, selected ? 0.95 : 0.7);
      row.panel.fillRect(-ROW_W / 2, -ROW_H / 2, ROW_W, ROW_H);
      row.panel.lineStyle(2, selected ? 0x8fe6ff : 0x3a3358, selected ? 1 : 0.75);
      row.panel.strokeRect(-ROW_W / 2, -ROW_H / 2, ROW_W, ROW_H);
      row.label.setColor(selected ? '#ffffff' : '#f2e8d5');

      if (this.confirmId === profile.id) {
        row.detail.setText(t(this.lang, 'players.confirm', { name: profile.name })).setColor('#f2a0a0');
        return;
      }
      const summary = profileSummary(profile.id);
      const parts: string[] = [];
      if (summary.hasSave) parts.push(t(this.lang, 'players.chapter', { n: summary.chapter }));
      parts.push(
        summary.bestMs > 0
          ? t(this.lang, 'players.record', { time: formatTime(summary.bestMs) })
          : t(this.lang, 'players.noRecord')
      );
      if (summary.attic) parts.push(t(this.lang, 'players.attic'));
      row.detail.setText(parts.join(' · ')).setColor(selected ? '#c8d6ea' : '#9aa8c6');
    });
  }

  private refresh(): void {
    if (this.first() !== this.rowsFirst) {
      this.renderList();
      return;
    }
    this.refreshRows();
  }

  private step(delta: number): void {
    if (this.list.length === 0) return;
    this.cancelRename();
    this.index = Phaser.Math.Wrap(this.index + delta, 0, this.list.length);
    this.confirmId = null;
    this.refresh();
  }

  private refreshAction(): void {
    this.action.setText(
      t(this.lang, this.renaming ? 'players.saveName' : 'players.create')
    );
  }

  private submit(): void {
    if (this.leaving) return;
    const name = normaliseName(this.inputEl?.value ?? '');
    if (!name) {
      this.flash(t(this.lang, 'players.needName'));
      this.inputEl?.focus();
      return;
    }
    if (this.renaming) {
      const renamed = renameProfile(this.renaming, name);
      if (!renamed) {
        this.flash(t(this.lang, 'players.needName'));
        return;
      }
      this.renaming = null;
      this.list = profiles();
      if (this.inputEl) this.inputEl.value = '';
      this.refreshAction();
      this.hint.setText(t(this.lang, 'players.hint')).setColor('#7f93b8');
      this.renderList();
      return;
    }
    const existing = this.list.find(
      (profile) => profile.name.toLocaleLowerCase() === name.toLocaleLowerCase()
    );
    if (existing) {
      this.play(existing);
      return;
    }
    const profile = createProfile(name);
    if (!profile) {
      this.flash(t(this.lang, 'players.needName'));
      return;
    }
    this.play(profile);
  }

  private flash(message: string): void {
    this.hint.setText(message).setColor('#f2c46b');
    this.time.delayedCall(2400, () => {
      if (this.leaving) return;
      this.hint.setText(t(this.lang, 'players.hint')).setColor('#7f93b8');
    });
  }

  private play(profile: Profile): void {
    if (this.leaving) return;
    this.leaving = true;
    selectProfile(profile.id);
    audio.start();
    this.inputEl?.blur();
    this.scene.start('title');
  }

  private playSelected(): void {
    if (this.list.length === 0) {
      this.inputEl?.focus();
      return;
    }
    const profile = this.list[this.index];
    if (profile) this.play(profile);
  }

  private armRename(): void {
    const profile = this.list[this.index];
    if (!profile || this.leaving) return;
    this.renaming = profile.id;
    this.confirmId = null;
    const input = this.inputEl;
    if (input) {
      input.value = profile.name;
      input.focus();
      input.select();
    }
    this.refreshAction();
    this.hint.setText(t(this.lang, 'players.renameHint')).setColor('#8fe6ff');
    this.refreshRows();
  }

  /** Returns true when it had something to cancel. */
  private cancelRename(): boolean {
    if (!this.renaming) return false;
    this.renaming = null;
    if (this.inputEl) this.inputEl.value = '';
    this.refreshAction();
    this.hint.setText(t(this.lang, 'players.hint')).setColor('#7f93b8');
    return true;
  }

  private armDelete(): void {
    const profile = this.list[this.index];
    if (!profile) return;
    this.cancelRename();
    if (this.confirmId === profile.id) {
      deleteProfile(profile.id);
      this.list = profiles();
      this.confirmId = null;
      this.index = Math.max(0, Math.min(this.index, this.list.length - 1));
      this.renderList();
      return;
    }
    this.confirmId = profile.id;
    this.refreshRows();
  }

  private back(): void {
    if (this.leaving || !hasProfile()) return;
    this.leaving = true;
    this.inputEl?.blur();
    this.scene.start('title');
  }

  private handleKey(event: KeyboardEvent): void {
    if (this.leaving) return;
    // Inside the field, Enter and Escape are handled by the field itself.
    if (event.target === this.inputEl) return;
    if (event.key === 'Enter') {
      this.playSelected();
      return;
    }
    if (event.key === 'Escape') {
      if (!this.cancelRename()) this.back();
      return;
    }
    if (event.key === 'F2') {
      this.armRename();
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      this.step(-1);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      this.step(1);
      return;
    }
    if (event.key === 'x' || event.key === 'X' || event.key === 'Delete') {
      this.armDelete();
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing anywhere starts a new player instead of doing nothing.
      const input = this.inputEl;
      if (!input) return;
      event.preventDefault();
      input.focus();
      input.value = (input.value + event.key).slice(0, NAME_MAX);
    }
  }

  update(): void {
    gamepad.update();
    const pressed = gamepad.pressed;
    if (pressed.up || pressed.left) this.step(-1);
    else if (pressed.down || pressed.right) this.step(1);
    if (pressed.jump || pressed.astral) this.playSelected();
    if (pressed.back) this.back();
  }
}
