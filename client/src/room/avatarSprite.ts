import { Container, Sprite, Text } from "pixi.js";
import { WALK_MS } from "../../../shared/src/constants";
import type { AvatarLook, AvatarState, StepMove } from "../../../shared/src/types";
import { avatarTextures, dirToOrient, type AvatarTexSet, type Pose } from "../assets/avatar";
import { avatarShadow } from "../assets/tiles";
import { depthOf, tileCenter } from "../engine/iso";

interface Tween {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  t0: number;
  dur: number;
}

export class AvatarEntity {
  state: AvatarState;
  container = new Container();
  sprite = new Sprite();
  shadow = new Sprite(avatarShadow());
  label: Text;
  private texSet: AvatarTexSet;
  private queue: StepMove[] = [];
  private tween: Tween | null = null;
  fx: number; // posición de render en coords de casilla (fraccional)
  fy: number;
  private waveUntil = 0;
  /** offset vertical en px reales cuando está sentado (lo fija la escena) */
  sitOffset = 0;

  constructor(state: AvatarState) {
    this.state = state;
    this.fx = state.x;
    this.fy = state.y;
    this.texSet = avatarTextures(state.look);

    this.shadow.anchor.set(0.5, 0.5);
    this.shadow.scale.set(2);
    this.sprite.anchor.set(0.5, 62 / 64);
    this.label = new Text({
      text: state.name,
      style: {
        fontFamily: "Verdana, sans-serif",
        fontSize: 9,
        fontWeight: "bold",
        fill: 0xffffff,
        stroke: { color: 0x10161f, width: 3 },
      },
      resolution: 2,
    });
    this.label.anchor.set(0.5, 1);
    this.label.position.set(0, -104);
    this.container.addChild(this.shadow, this.sprite, this.label);
    const c = tileCenter(state.x, state.y);
    this.container.position.set(c.sx, c.sy);
  }

  applyLook(look: AvatarLook) {
    this.state.look = look;
    this.texSet = avatarTextures(look);
  }

  pushStep(m: StepMove) {
    this.queue.push(m);
  }

  /** acción instantánea (wave/dance/stand) sin movimiento */
  setAction(action: AvatarState["action"], dir?: number) {
    if (action === "wave") {
      this.waveUntil = performance.now() + 1700;
      return;
    }
    this.state.action = action;
    if (dir !== undefined) this.state.dir = dir;
  }

  /** avanza animación; now = performance.now() */
  update(now: number) {
    // arranca el siguiente paso de la cola
    if (!this.tween && this.queue.length > 0) {
      const m = this.queue.shift()!;
      const catchup = 1 + this.queue.length * 0.6; // si nos retrasamos, acelera
      this.tween = {
        fromX: this.fx,
        fromY: this.fy,
        toX: m.x,
        toY: m.y,
        t0: now,
        dur: (WALK_MS * 0.95) / catchup,
      };
      this.state.dir = m.dir;
      this.state.x = m.x;
      this.state.y = m.y;
      this.state.action = m.action === "walk" ? "walk" : m.action;
    }
    if (this.tween) {
      const t = Math.min(1, (now - this.tween.t0) / this.tween.dur);
      this.fx = this.tween.fromX + (this.tween.toX - this.tween.fromX) * t;
      this.fy = this.tween.fromY + (this.tween.toY - this.tween.fromY) * t;
      if (t >= 1) this.tween = null;
    }

    // pose actual
    const walking = this.tween !== null || this.queue.length > 0;
    let pose: Pose;
    if (walking) {
      pose = `walk${Math.floor(now / 130) % 4}` as Pose;
    } else if (this.state.action === "sit") {
      pose = "sit";
    } else if (this.state.action === "dance") {
      pose = `dance${Math.floor(now / 240) % 4}` as Pose;
    } else if (this.waveUntil > now) {
      pose = `wave${Math.floor(now / 200) % 2}` as Pose;
    } else {
      pose = "stand";
    }

    const { o, mirror } = dirToOrient(this.state.dir);
    const tex = this.texSet.get(`${o}:${pose}`);
    if (tex && this.sprite.texture !== tex) this.sprite.texture = tex;
    this.sprite.scale.set(mirror ? -2 : 2, 2);

    const sitting = !walking && this.state.action === "sit";
    this.sprite.position.y = sitting ? -this.sitOffset : 0;
    const c = tileCenter(this.fx, this.fy);
    this.container.position.set(c.sx, c.sy);
    this.container.zIndex = depthOf(this.fx, this.fy, 5);
  }

  destroy() {
    this.container.destroy({ children: true });
  }
}
