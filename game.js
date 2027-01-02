import {
  CREAM,
  RENDER_SCALE,
  SCENE_LENGTHS,
  drawCircle,
  drawCitySkyline,
  drawEllipse,
  drawExplorerSprite,
  drawFriend,
  drawGlow,
  drawLine,
  drawManuscript,
  drawSkyGradient,
  drawSpirit,
  drawStoryOverlay,
  drawText,
  easeIn,
  easeInOut,
  easeOut,
  fillRect,
  rgb,
  strokeRect,
  zoomCanvas,
} from "./cinematics.js";
import {
  Explorer,
  Ghost,
  SPRINT_SPEED,
  TRAIN_FRAMES,
  WALK_SPEED,
  createLevels,
} from "./world.js";

export const WIDTH = 320;
export const HEIGHT = 180;
export const FPS = 60;
export const INK = "rgb(13, 17, 27)";
export const BEAM_RANGE = 320;
export const BEAM_ANGLE = 0.6;
export const GLOW_RADIUS = 17;

function makeOffscreen(w, h) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function buildRadialCanvas(radius, strength) {
  const c = makeOffscreen(radius * 2 + 1, radius * 2 + 1);
  if (!c) return null;
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
  const stops = 16;
  for (let i = 0; i <= stops; i++) {
    const t = i / stops;
    const b = Math.round(strength * (1 - t * t));
    grad.addColorStop(t, `rgb(${b}, ${b}, ${b})`);
  }
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

export class Game {
  constructor() {
    this.levels = createLevels();
    this.flashlight = false;
    this.completed = false;
    this.lever_unlocked = false;
    this.prison_ghosts = null;
    this.palace_checkpoint = false;
    this.prison_checkpoint = null;
    this.button_checkpoint = false;
    this.message = "";
    this.message_time = 0;
    this.frame = 0;

    this.lightCanvas = makeOffscreen(WIDTH, HEIGHT);
    this.beamCanvas = makeOffscreen(WIDTH, HEIGHT);
    this.scratchCanvas = makeOffscreen(WIDTH * RENDER_SCALE, HEIGHT * RENDER_SCALE);
    this.beamGradient = buildRadialCanvas(BEAM_RANGE, 255);
    this.glowGradient = buildRadialCanvas(GLOW_RADIUS, 215);
    this.prev_player_x = 0;

    this.loadLevel(0);
    this.startScene("intro");
  }

  loadLevel(index) {
    this.level_index = index;
    const base = this.levels[index];
    this.level = {
      ...base,
      platforms: base.platforms.map((p) => p.copy()),
    };
    this.player = new Explorer(this.level.spawn);
    this.ghosts = this.level.patrols.map((bounds) => new Ghost(bounds));
    this.has_manuscript = index >= 3;
    this.scene = null;
    this.scene_frame = 0;
    this.friend = null;
    this.friend_trail = [];
    this.flashlight_prompt = index === 1 && !this.flashlight;
    this.train_time = TRAIN_FRAMES;
    this.button_pressed = false;
    if (index === 2 && this.palace_checkpoint) {
      this.player.rect.setBottomleft(995, 150);
      this.has_manuscript = true;
    } else if (index === 3 && this.prison_checkpoint === "friend_freed") {
      if (this.level.bridge !== null) {
        this.level.platforms.push(this.level.bridge.copy());
      }
      this.player.rect.setMidbottom(this.level.cage.centerx, 150);
      this.releaseFriend();
      for (const ghost of this.ghosts) {
        ghost.begin_chase(this.player);
      }
    } else if (index === 3 && this.prison_checkpoint === "lever") {
      this.player.rect.setBottomleft(this.level.control_door.x + 4, 150);
    } else if (index === 5 && this.button_checkpoint) {
      this.player.rect.setBottomleft(785, 150);
      this.button_pressed = true;
      for (const ghost of this.ghosts) {
        ghost.begin_chase(this.player);
      }
    }
    if (index === 4) {
      this.player.on_ground = false;
      this.releaseFriend();
      for (const ghost of this.ghosts) {
        ghost.y = 10;
        ghost.begin_chase(this.player);
      }
    }
  }

  releaseFriend() {
    this.friend = new Explorer(this.player.rect.topleft);
    this.friend_trail = [];
    for (let i = 0; i < 30; i++) {
      this.friend_trail.push([this.player.rect.copy(), this.player.facing]);
    }
  }

  jumpToLevel(index) {
    if (index < 0 || index >= this.levels.length) return;
    this.completed = false;
    this.lever_unlocked = false;
    this.prison_ghosts = null;
    this.palace_checkpoint = false;
    this.prison_checkpoint = null;
    this.button_checkpoint = false;
    this.loadLevel(index);
    if (index === 4) {
      this.player.rect.bottom = this.level.platforms[0].top;
      this.player.vel_y = 0;
      this.player.on_ground = true;
      this.releaseFriend();
    }
    this.notify(`WARPED TO: ${this.level.name}`);
  }

  returnToPrison() {
    const guards = this.prison_ghosts;
    this.lever_unlocked = this.lever_unlocked || this.button_pressed;
    if (this.lever_unlocked) {
      this.prison_checkpoint = "lever";
    }
    this.button_checkpoint = false;
    this.loadLevel(3);
    this.player.rect.setBottomleft(this.level.control_door.x + 4, 150);
    if (guards) {
      this.ghosts = guards;
    }
    this.prison_ghosts = null;
    this.notify(
      this.lever_unlocked
        ? "CHECKPOINT! LEVER READY. E: LOWER THE CAGE."
        : "THE LEVER IS STILL LOCKED. FIND THE CONTROL ROOM BUTTON.",
    );
  }

  startScene(name) {
    this.scene = name;
    this.scene_frame = 0;
    if (name === "cage_drop" && this.level.bridge !== null) {
      this.level.platforms.push(this.level.bridge.copy());
    }
  }

  finishScene() {
    const scene = this.scene;
    this.scene = null;
    if (scene === "manhole") {
      this.loadLevel(1);
      this.startScene("sewer_flight");
    } else if (scene === "cage_drop") {
      this.prison_checkpoint = "friend_freed";
      this.player.rect.setMidbottom(this.level.cage.centerx, 150);
      this.player.vel_y = 0;
      this.releaseFriend();
      for (const ghost of this.ghosts) {
        ghost.begin_chase(this.player);
      }
      this.notify("CHECKPOINT! FRIEND FREED - RUN TO THE SUBWAY!");
    } else if (scene === "lever_rise") {
      this.button_pressed = true;
      this.button_checkpoint = true;
      for (const ghost of this.ghosts) {
        ghost.begin_chase(this.player);
      }
      this.notify("CHECKPOINT! ALARM! GET BACK TO THE LEFT DOOR!");
    } else if (scene === "station_drop") {
      this.player.rect.bottom = this.level.platforms[0].top;
      this.player.vel_y = 0;
      this.player.on_ground = true;
      this.releaseFriend();
      this.notify("HOLD SHIFT TO SPRINT RIGHT! THE LAST TRAIN IS LEAVING!");
    } else if (scene === "train") {
      this.startScene("ending");
    } else if (scene === "ending") {
      this.startScene("credits");
    } else if (scene === "credits") {
      this.completed = true;
    }
  }

  notify(message) {
    this.message = message;
    this.message_time = 150;
  }

  camera() {
    if (this.scene === "sewer_flight") {
      return Math.round((this.level.width - WIDTH) * easeInOut(this.scene_frame / 240));
    }
    if (this.scene === "rescue_preview" && this.level.cage !== null) {
      return Math.round(
        (this.level.cage.centerx - WIDTH / 2) * easeInOut(this.scene_frame / 120),
      );
    }
    if (this.scene === "cage_drop" && this.level.cage !== null) {
      return this.level.cage.centerx - Math.trunc(WIDTH / 2);
    }
    return Math.max(
      0,
      Math.min(this.level.width - WIDTH, this.player.rect.centerx - Math.trunc(WIDTH / 2)),
    );
  }

  interact() {
    if (this.completed || this.scene || !this.player.on_ground) return;
    const reach = this.player.rect.inflate(16, 12);
    if (this.player.hidden) {
      this.player.hidden = false;
      this.notify("LEFT THE CLOSET.");
      return;
    }
    for (const closet of this.level.closets) {
      if (reach.colliderect(closet)) {
        this.player.hidden = true;
        this.player.rect.centerx = closet.centerx;
        this.notify("HIDDEN. E: LEAVE THE CLOSET.");
        return;
      }
    }
    if (this.level.lever !== null && reach.colliderect(this.level.lever)) {
      if (this.friend === null) {
        if (this.lever_unlocked) {
          this.startScene("cage_drop");
        } else {
          this.notify("LEVER LOCKED. ENTER THE CONTROL ROOM DOOR NEXT TO IT.");
        }
      }
      return;
    }
    if (this.level.control_door !== null && reach.colliderect(this.level.control_door)) {
      if (this.lever_unlocked) {
        this.notify("CONTROL ROOM CLEARED. USE THE LEVER.");
      } else {
        this.prison_ghosts = this.ghosts;
        this.button_checkpoint = false;
        this.loadLevel(5);
        this.notify("CHECKPOINT! SNEAK RIGHT TO THE BUTTON.");
      }
      return;
    }
    if (this.level.button !== null && reach.colliderect(this.level.button)) {
      if (this.button_pressed) {
        this.notify("BUTTON ACTIVE. RETURN TO THE LEFT DOOR!");
      } else {
        this.startScene("lever_rise");
      }
      return;
    }
    if (
      this.level.manuscript !== null &&
      !this.has_manuscript &&
      reach.colliderect(this.level.manuscript)
    ) {
      this.has_manuscript = true;
      this.palace_checkpoint = true;
      this.notify("CHECKPOINT! MANUSCRIPT FOUND. RETURN LEFT!");
    } else if (reach.colliderect(this.level.exit)) {
      if (this.level_index === 0) {
        this.player.rect.centerx = this.level.exit.centerx;
        this.startScene("manhole");
      } else if (this.level_index === 1) {
        this.loadLevel(2);
      } else if (this.level_index === 2 && this.has_manuscript) {
        this.palace_checkpoint = false;
        this.loadLevel(3);
        this.startScene("rescue_preview");
      } else if (this.level_index === 3) {
        if (this.friend !== null && Math.abs(this.friend.rect.x - this.player.rect.x) <= 90) {
          const hunters = this.ghosts;
          this.prison_checkpoint = null;
          this.button_checkpoint = false;
          this.loadLevel(4);
          for (let i = 0; i < Math.min(this.ghosts.length, hunters.length); i++) {
            this.ghosts[i].stuns_used = hunters[i].stuns_used;
            this.ghosts[i].stun_time = hunters[i].stun_time;
          }
          this.startScene("station_drop");
        } else {
          this.notify("RESCUE YOUR FRIEND AND WAIT FOR HIM HERE.");
        }
      } else if (this.level_index === 4) {
        if (this.friend !== null && Math.abs(this.friend.rect.x - this.player.rect.x) <= 110) {
          this.startScene("train");
        } else {
          this.notify("WAIT FOR YOUR FRIEND BEFORE BOARDING!");
        }
      } else if (this.level_index === 5) {
        this.returnToPrison();
      } else {
        this.notify("FIND THE MANUSCRIPT BEFORE LEAVING.");
      }
    }
  }

  beamHits(target, mouse) {
    const origin = [this.player.rect.centerx, this.player.rect.y + 5];
    const aim = [mouse[0] + this.camera(), mouse[1]];
    const angle = Math.atan2(aim[1] - origin[1], aim[0] - origin[0]);
    const targetAngle = Math.atan2(target[1] - origin[1], target[0] - origin[0]);
    let diff = ((targetAngle - angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const dist = Math.hypot(target[0] - origin[0], target[1] - origin[1]);
    return (
      dist <= BEAM_RANGE &&
      Math.abs(diff) <= BEAM_ANGLE &&
      !this.level.platforms.some((wall) => wall.clipline(origin, target) !== null)
    );
  }

  update(keys, events, mouse = [200, 90]) {
    this.frame += 1;
    this.message_time = Math.max(0, this.message_time - 1);
    let jump = false;
    let interact = false;
    let burst = false;

    for (const event of events) {
      if (event.type === "mousedown" && event.button === 0) {
        const button = this.level.button;
        if (
          button !== null &&
          !this.scene &&
          !this.player.hidden &&
          this.player.on_ground &&
          this.player.rect.inflate(16, 12).colliderect(button) &&
          button.collidepoint(mouse[0] + this.camera(), mouse[1])
        ) {
          interact = true;
        } else {
          burst = true;
        }
      } else if (event.type === "keydown") {
        const code = event.code;
        if (code === "KeyF" && !this.scene) {
          this.flashlight = !this.flashlight;
          if (this.flashlight) this.flashlight_prompt = false;
        } else if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
          jump = true;
        } else if (code === "KeyE" || code === "ArrowDown" || code === "KeyS") {
          interact = true;
        } else if (code === "KeyR") {
          this.completed = false;
          this.flashlight = false;
          this.lever_unlocked = false;
          this.prison_ghosts = null;
          this.palace_checkpoint = false;
          this.prison_checkpoint = null;
          this.button_checkpoint = false;
          this.loadLevel(0);
          this.startScene("intro");
        } else if (code === "KeyC" && this.completed && !this.scene) {
          this.completed = false;
          this.startScene("credits");
          return;
        } else if (code === "Enter" && this.scene) {
          this.finishScene();
          return;
        }
      }
    }

    if (this.completed) return;
    if (this.scene) {
      this.scene_frame += 1;
      if (this.scene === "manhole" && this.scene_frame % 4 === 0) {
        this.player.rect.y += 1;
      } else if (this.scene === "station_drop") {
        this.player.step(0, false, this.level);
        if (this.friend !== null) {
          this.friend.step(0, false, this.level);
        }
      }
      if (this.scene_frame >= SCENE_LENGTHS[this.scene]) {
        this.finishScene();
      }
      return;
    }

    const shift = Boolean(keys.ShiftLeft || keys.ShiftRight);
    const sneaking = shift && this.level_index !== 4;
    const direction =
      (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);

    if (!this.player.hidden) {
      const speed =
        this.level_index === 4 && shift ? SPRINT_SPEED : sneaking ? 1 : WALK_SPEED;
      this.player.step(direction * speed, jump, this.level);
    }

    if (burst) {
      let stunned = false;
      if (this.flashlight && !this.player.hidden) {
        for (const ghost of this.ghosts) {
          if (this.beamHits(ghost.rect.center, mouse)) {
            stunned = ghost.stun() || stunned;
          }
        }
      }
      this.notify(
        stunned
          ? "FLASHLIGHT STUN!"
          : "NO STUN: AIM AT AN AWAKE GHOST (3 USES EACH).",
      );
    }

    let cause = null;
    if (this.level_index === 4) {
      this.train_time -= 1;
      if (this.train_time <= 0) {
        cause = "YOU MISSED THE LAST TRAIN! HOLD SHIFT AND TRY AGAIN.";
      }
    }
    if (this.player.rect.top >= HEIGHT) {
      cause = "YOU FELL. TRY THIS LEVEL AGAIN.";
    } else if (this.level.water_y !== null && this.player.rect.bottom > this.level.water_y) {
      cause = this.level.lava
        ? "THE LAVA IS DEADLY. TRY AGAIN."
        : "THE SEWER WATER IS DEADLY. TRY AGAIN.";
    } else if (this.level.hazards.some((h) => this.player.rect.colliderect(h))) {
      cause = "WATCH OUT FOR BROKEN METAL!";
    }
    for (const ghost of this.ghosts) {
      if (ghost.update(this.player, this.level, sneaking)) {
        cause = ghost.chasing
          ? "A GHOST CAUGHT YOU! SPRINT OR STUN IT."
          : "A GHOST FOUND YOU. USE WALLS AND SHIFT.";
      }
    }
    if (cause) {
      this.loadLevel(this.level_index);
      this.notify(cause);
      return;
    }

    if (this.friend !== null) {
      this.friend_trail.push([this.player.rect.copy(), this.player.facing]);
      const [fRect, fFacing] = this.friend_trail.shift();
      this.friend.rect = fRect;
      this.friend.facing = fFacing;
    }

    if (interact) {
      this.interact();
    } else if (
      this.level_index === 0 &&
      this.player.on_ground &&
      this.player.rect.inflate(8, 12).colliderect(this.level.exit)
    ) {
      this.interact();
    } else if (this.level_index === 4 && this.player.rect.colliderect(this.level.exit)) {
      this.interact();
    } else if (
      this.level_index === 3 &&
      this.friend !== null &&
      this.player.rect.colliderect(this.level.exit)
    ) {
      this.interact();
    }
  }

  drawExplorer(ctx) {
    const x = this.player.rect.x - this.camera();
    const y = this.player.rect.y;
    const moving = this.player.rect.x !== this.prev_player_x && this.player.on_ground;
    this.prev_player_x = this.player.rect.x;
    // Subtle ground contact shadow
    if (this.player.on_ground) {
      drawEllipse(ctx, "rgba(0, 0, 0, 0.35)", x, y + 19, 10, 3);
    }
    drawExplorerSprite(
      ctx,
      x,
      y,
      this.player.facing,
      this.frame,
      moving,
      false,
      this.flashlight,
    );
  }

  drawInteractBadge(ctx, cx, topY, label = "E") {
    const bob = Math.sin(this.frame * 0.14) * 1.5;
    const y = topY - 12 + bob;
    const w = Math.max(11, label.length * 5 + 6);
    fillRect(ctx, "rgba(10, 14, 24, 0.9)", cx - w / 2, y, w, 10);
    strokeRect(ctx, CREAM, cx - w / 2, y, w, 10, 0.75);
    drawText(ctx, label, cx, y + 1.5, CREAM, "center", 7);
  }

  drawDarkness(ctx, mouse) {
    if (this.scene || !this.lightCanvas) return;
    const cam = this.camera();
    const lctx = this.lightCanvas.getContext("2d");
    const ambient =
      this.level_index === 1 || this.level_index === 2 || this.level_index === 5
        ? 0
        : this.level_index === 4
          ? 190
          : 100;

    lctx.globalCompositeOperation = "source-over";
    lctx.fillStyle = rgb(ambient, ambient, ambient);
    lctx.fillRect(0, 0, WIDTH, HEIGHT);

    const origin = [this.player.rect.centerx - cam, this.player.rect.y + 5];
    if (this.flashlight) {
      const angle = Math.atan2(mouse[1] - origin[1], mouse[0] - origin[0]);
      const points = [];
      const worldOrigin = [origin[0] + cam, origin[1]];
      for (let ray = 0; ray <= 32; ray++) {
        const direction = angle - BEAM_ANGLE + (ray * BEAM_ANGLE * 2) / 32;
        const end = [
          Math.round(worldOrigin[0] + Math.cos(direction) * BEAM_RANGE),
          Math.round(worldOrigin[1] + Math.sin(direction) * BEAM_RANGE),
        ];
        let nearest = end;
        let distance = Math.hypot(end[0] - worldOrigin[0], end[1] - worldOrigin[1]);
        for (const wall of this.level.platforms) {
          const clipped = wall.clipline(worldOrigin, end);
          if (clipped) {
            const d = Math.hypot(clipped[0][0] - worldOrigin[0], clipped[0][1] - worldOrigin[1]);
            if (d < distance) {
              nearest = clipped[0];
              distance = d;
            }
          }
        }
        points.push([nearest[0] - cam, nearest[1]]);
      }

      const bctx = this.beamCanvas.getContext("2d");
      bctx.globalCompositeOperation = "source-over";
      bctx.fillStyle = "#000";
      bctx.fillRect(0, 0, WIDTH, HEIGHT);
      for (let ray = 0; ray < 32; ray++) {
        const offset = (ray + 0.5) / 16 - 1;
        const brightness = Math.round(255 * (1 - offset * offset));
        bctx.fillStyle = rgb(brightness, brightness, brightness);
        bctx.beginPath();
        bctx.moveTo(origin[0], origin[1]);
        bctx.lineTo(points[ray][0], points[ray][1]);
        bctx.lineTo(points[ray + 1][0], points[ray + 1][1]);
        bctx.closePath();
        bctx.fill();
      }
      bctx.globalCompositeOperation = "multiply";
      bctx.drawImage(this.beamGradient, origin[0] - BEAM_RANGE, origin[1] - BEAM_RANGE);
      bctx.globalCompositeOperation = "source-over";

      lctx.globalCompositeOperation = "lighten";
      lctx.drawImage(this.beamCanvas, 0, 0);
    }

    lctx.globalCompositeOperation = "lighten";
    lctx.drawImage(this.glowGradient, origin[0] - GLOW_RADIUS, origin[1] - GLOW_RADIUS);
    lctx.globalCompositeOperation = "source-over";

    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(this.lightCanvas, 0, 0, WIDTH, HEIGHT);
    ctx.globalCompositeOperation = "source-over";
  }

  currentTutorial() {
    if (this.scene || this.completed || this.flashlight_prompt || this.message_time) {
      return null;
    }
    if ((this.level_index === 1 || this.level_index === 2 || this.level_index === 5) && !this.flashlight) {
      return null;
    }
    const x = this.player.rect.x;
    if (this.level_index === 0) {
      if (x < 105) {
        return [
          "TUTORIAL: MOVE WITH A / D OR ARROW KEYS",
          "PRESS SPACE OR W TO JUMP OVER SPIKES",
        ];
      }
      if (x < 305) {
        return [
          "TUTORIAL: DOUBLE JUMP - PRESS SPACE TWICE",
          "HOLD D + TAP SPACE AGAIN IN MID-AIR",
        ];
      }
      if (x >= 380 && x < 550) {
        return [
          "TIP: JUMP BEFORE WALKING OFF A LEDGE",
          "WALKING OFF ONLY LEAVES 1 AIR JUMP",
        ];
      }
      if (x >= 1560) {
        return [
          "TUTORIAL: WALK TO THE MANHOLE & PRESS E",
          "CLIMB DOWN INTO THE SEWERS",
        ];
      }
    } else if (this.level_index === 1) {
      if (x < 210) {
        return [
          "TUTORIAL: AIM YOUR MOUSE AT THE NEXT LEDGE",
          "DOUBLE JUMP (SPACE x2) - AVOID WATER",
        ];
      }
      if (x >= 1640) {
        return [
          "TUTORIAL: PRESS E AT THE ARCHIVE DOOR",
          "JUMP OVER THE SPIKES ON THE LEDGE",
        ];
      }
    } else if (this.level_index === 2) {
      if (!this.has_manuscript) {
        if (x < 155) {
          return [
            "TUTORIAL: HOLD SHIFT TO SNEAK PAST GHOSTS",
            "GHOSTS SLEEP FOR 4s EVERY 10 SECONDS",
          ];
        }
        if (x < 250) {
          return [
            "TUTORIAL: PRESS E AT A CLOSET TO HIDE",
            "GHOSTS CANNOT SEE YOU INSIDE CLOSETS",
          ];
        }
        if (x < 450) {
          return [
            "TUTORIAL: CLICK WITH LIGHT ON TO STUN",
            "AIM AT AN AWAKE GHOST (3 USES EACH)",
          ];
        }
        if (x >= 920) {
          return [
            "TUTORIAL: PRESS E TO GRAB THE MANUSCRIPT",
            "THEN RETURN LEFT TO THE EXIT DOOR",
          ];
        }
      } else if (x >= 860) {
        return [
          "MANUSCRIPT FOUND! SNEAK BACK LEFT",
          "USE CLOSETS (E) & STUN (CLICK) TO ESCAPE",
        ];
      }
    } else if (this.level_index === 3) {
      if (!this.lever_unlocked) {
        if (x < 170) {
          return [
            "TUTORIAL: SNEAK RIGHT PAST THE GUARDS",
            "FIND THE CONTROL DOOR NEXT TO THE LEVER",
          ];
        }
        if (x >= 690 && x <= 820) {
          return [
            "TUTORIAL: PRESS E AT THE CONTROL DOOR",
            "UNLOCK THE LEVER INSIDE THE SIDE ROOM",
          ];
        }
      } else if (this.friend === null) {
        if (x >= 690 && x <= 820) {
          return [
            "TUTORIAL: PRESS E AT THE LEVER",
            "LOWERS THE CAGE - GET READY TO RUN!",
          ];
        }
      } else {
        if (x < 1100) {
          return [
            "TUTORIAL: RUN RIGHT OVER THE LAVA!",
            "YOUR FRIEND FOLLOWS - CLICK TO STUN",
          ];
        }
        if (x >= 1500) {
          return [
            "TUTORIAL: WAIT FOR YOUR FRIEND HERE",
            "DROP INTO THE SUBWAY SHAFT TOGETHER",
          ];
        }
      }
    } else if (this.level_index === 4) {
      if (x < 420) {
        return [
          "TUTORIAL: HOLD SHIFT + D TO SPRINT!",
          "OUTRUN THE GHOSTS TO THE LAST TRAIN",
        ];
      }
      if (x >= 1020) {
        return [
          "TUTORIAL: BOARD THE OPEN TRAIN DOORS!",
          "KEEP YOUR FRIEND CLOSE BEHIND YOU",
        ];
      }
    } else if (this.level_index === 5) {
      if (!this.button_pressed) {
        if (x < 210) {
          return [
            "TUTORIAL: SNEAK RIGHT TO THE RED BUTTON",
            "SHIFT: SNEAK   E: CLOSET   CLICK: STUN",
          ];
        }
        if (x >= 720) {
          return [
            "TUTORIAL: PRESS E OR CLICK THE BUTTON",
            "ALARM SOUNDS - SPRINT BACK LEFT!",
          ];
        }
      } else {
        return [
          "ALARM! RUN TO THE LEFT DOOR & PRESS E",
          "CLICK WITH FLASHLIGHT TO STUN GHOSTS",
        ];
      }
    }
    return null;
  }

  draw(canvas, ctx, mouse) {
    const cam = this.camera();
    const scale = canvas.width / WIDTH;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true;

    if (this.level_index === 0) {
      drawSkyGradient(ctx, [15, 20, 36], [42, 50, 72], HEIGHT);
      for (let i = 0; i < 28; i++) {
        const sx = ((i * 59 + 19) % 314) + 3;
        const sy = 32 + ((i * 23 + 5) % 52);
        const twinkle = 160 + Math.round(Math.sin(this.frame * 0.06 + i * 1.7) * 75);
        fillRect(ctx, rgb(twinkle, twinkle, 230, 0.85), sx, sy, i % 5 === 0 ? 1.5 : 1, i % 5 === 0 ? 1.5 : 1);
      }
      drawGlow(ctx, 272, 46, 26, [226, 230, 200], 85);
      drawCircle(ctx, "rgb(238, 234, 202)", 272, 46, 8);
      drawCircle(ctx, "rgb(23, 30, 49)", 276, 44, 7);
      drawCitySkyline(ctx, cam, this.frame, [26, 33, 50], [18, 24, 38], [104, 96, 66], 150);
      // Distant ruined streetlamps
      const lampStart = Math.floor(cam / 180) * 180;
      for (let wx = lampStart; wx < cam + WIDTH + 180; wx += 180) {
        const lx = wx - cam + 54;
        fillRect(ctx, "rgba(38, 44, 58, 0.7)", lx, 96, 2, 54);
        fillRect(ctx, "rgba(38, 44, 58, 0.7)", lx, 96, 9, 2);
        drawGlow(ctx, lx + 8, 100, 14, [246, 214, 134], 42);
        fillRect(ctx, "rgb(248, 226, 162)", lx + 7, 98, 2, 3);
      }
    } else {
      const bgTop = this.level.lava
        ? [34, 24, 26]
        : this.level_index === 4
          ? [32, 44, 50]
          : [22, 30, 35];
      const bgBot = this.level.lava
        ? [56, 30, 24]
        : this.level_index === 4
          ? [46, 58, 64]
          : [34, 43, 47];
      drawSkyGradient(ctx, bgTop, bgBot, HEIGHT);
      const startX = ((-cam % 48) + 48) % 48 - 48;
      for (let x = startX; x < WIDTH; x += 48) {
        for (let y = 32; y < HEIGHT; y += 16) {
          const offset = (Math.floor(y / 16) % 2) * 24;
          const bx = x + offset;
          fillRect(ctx, "rgba(255, 255, 255, 0.025)", bx + 1, y + 1, 44, 12);
          strokeRect(ctx, "rgba(62, 74, 78, 0.45)", bx, y, 46, 14, 0.75);
        }
      }
      // Overhead sewer pipes in Level 2
      if (this.level_index === 1) {
        fillRect(ctx, "rgb(46, 58, 56)", 0, 33, WIDTH, 6);
        drawLine(ctx, "rgb(74, 92, 86)", 0, 34, WIDTH, 34, 1);
        drawLine(ctx, "rgb(24, 32, 32)", 0, 39, WIDTH, 39, 1);
        const pipeStart = Math.floor(cam / 90) * 90;
        for (let wx = pipeStart; wx < cam + WIDTH + 90; wx += 90) {
          const px = wx - cam;
          fillRect(ctx, "rgb(60, 74, 70)", px, 31, 6, 10);
          // Occasional water drip
          const dripY = 41 + ((this.frame + wx) % 120);
          if (dripY < 160) {
            fillRect(ctx, "rgba(116, 168, 152, 0.55)", px + 3, dripY, 1, 3);
          }
        }
      }
    }

    if (this.level.water_y !== null) {
      const wy = this.level.water_y;
      if (this.level.lava) {
        const lgrad = ctx.createLinearGradient(0, wy, 0, HEIGHT);
        lgrad.addColorStop(0, "rgb(232, 102, 34)");
        lgrad.addColorStop(0.5, "rgb(184, 54, 24)");
        lgrad.addColorStop(1, "rgb(118, 28, 18)");
        ctx.fillStyle = lgrad;
        ctx.fillRect(0, wy, WIDTH, HEIGHT - wy);
        // Warm ambient lava up-glow
        const glowGrad = ctx.createLinearGradient(0, wy - 28, 0, wy);
        glowGrad.addColorStop(0, "rgba(255, 110, 36, 0)");
        glowGrad.addColorStop(1, "rgba(255, 110, 36, 0.24)");
        ctx.fillStyle = glowGrad;
        ctx.fillRect(0, wy - 28, WIDTH, 28);
      } else {
        const wgrad = ctx.createLinearGradient(0, wy, 0, HEIGHT);
        wgrad.addColorStop(0, "rgb(42, 102, 86)");
        wgrad.addColorStop(1, "rgb(18, 48, 42)");
        ctx.fillStyle = wgrad;
        ctx.fillRect(0, wy, WIDTH, HEIGHT - wy);
      }
      const first = Math.floor(cam / 16) * 16;
      const waveCol = this.level.lava ? "rgb(255, 204, 82)" : "rgb(112, 164, 134)";
      for (let worldX = first; worldX < cam + WIDTH + 16; worldX += 16) {
        const x = worldX - cam;
        const idx = Math.floor(worldX / 16);
        const wyOff = Math.sin(this.frame * 0.08 + idx) * 1.2;
        drawLine(ctx, waveCol, x, wy + 1 + wyOff, x + 10, wy + 1 - wyOff * 0.5, 1.2);
      }
      if (this.level.lava) {
        for (let e = 0; e < 12; e++) {
          const ex = ((e * 37 + Math.floor(this.frame * 0.45)) % WIDTH);
          const ey = wy - ((this.frame + e * 23) % 92);
          const alpha = Math.max(0, 1 - (wy - ey) / 92);
          fillRect(ctx, rgb(255, 208, 98, alpha * 0.85), ex, ey, 1.5, 1.5);
        }
      }
    }

    if (this.level_index === 2 || this.level_index === 3) {
      for (let worldX = 70; worldX < this.level.width; worldX += 150) {
        const x = worldX - cam;
        if (x < -70 || x > WIDTH + 70) continue;
        fillRect(ctx, "rgb(52, 46, 58)", x, 48, 44, 92);
        strokeRect(ctx, "rgb(82, 74, 88)", x, 48, 44, 92, 1);
        drawEllipse(ctx, "rgb(84, 74, 88)", x, 36, 44, 28, 2.5);
        for (const y of [68, 90, 112]) {
          drawLine(ctx, "rgb(122, 98, 74)", x + 4, y, x + 39, y, 2);
          for (let book = 0; book < 5; book++) {
            const bh = 9 + ((book * 3 + worldX) % 4);
            fillRect(ctx, rgb(88 + book * 10, 68 + (book % 2) * 10, 72 + book * 6), x + 5 + book * 7, y - bh - 1, 5, bh);
            fillRect(ctx, "rgba(255, 236, 184, 0.25)", x + 6 + book * 7, y - bh + 1, 3, 1);
          }
        }
        // Wall sconce with flickering warm glow
        fillRect(ctx, "rgb(138, 114, 66)", x + 54, 84, 2, 20);
        fillRect(ctx, "rgb(98, 80, 48)", x + 52, 84, 6, 2);
        const flicker = Math.sin(this.frame * 0.22 + worldX) * 1.4;
        drawGlow(ctx, x + 55, 80, 18 + flicker, [255, 178, 74], 78);
        drawCircle(ctx, "rgb(255, 214, 108)", x + 55, 81, 2.5 + flicker * 0.2);
      }
    }

    if (this.level_index === 4) {
      // Subway wall ceramic tile stripe
      fillRect(ctx, "rgba(86, 112, 116, 0.35)", 0, 92, WIDTH, 10);
      drawLine(ctx, "rgba(176, 192, 182, 0.35)", 0, 92, WIDTH, 92, 1);
      drawLine(ctx, "rgba(176, 192, 182, 0.35)", 0, 102, WIDTH, 102, 1);
      for (let worldX = 260; worldX < this.level.width; worldX += 150) {
        const x = worldX - cam;
        if (x < -100 || x > WIDTH + 100) continue;
        fillRect(ctx, "rgb(82, 100, 106)", x, 38, 12, 112);
        fillRect(ctx, "rgb(104, 124, 128)", x + 2, 38, 3, 112);
        fillRect(ctx, "rgb(166, 179, 157)", x - 37, 46, 86, 4);
        drawGlow(ctx, x + 6, 52, 26, [238, 246, 214], 45);
        fillRect(ctx, "rgb(28, 48, 58)", x + 20, 67, 90, 20);
        strokeRect(ctx, "rgb(154, 174, 168)", x + 20, 67, 90, 20, 1);
        drawText(ctx, "LAST TRAIN ->", x + 26, 73, CREAM);
        fillRect(ctx, "rgb(96, 88, 76)", x + 30, 129, 50, 6);
        drawLine(ctx, "rgb(70, 64, 58)", x + 35, 135, x + 35, 150, 2);
        drawLine(ctx, "rgb(70, 64, 58)", x + 75, 135, x + 75, 150, 2);
      }
      for (let y = 0; y < 75; y += 8) {
        drawLine(ctx, "rgb(155, 145, 113)", 20 - cam, y, 43 - cam, y);
      }
      drawLine(ctx, "rgb(218, 186, 84)", 220 - cam, 149, 1300 - cam, 149, 2);
    }

    for (const platform of this.level.platforms) {
      const rect = platform.move(-cam, 0);
      if (rect.right < -4 || rect.left > WIDTH + 4) continue;
      const pgrad = ctx.createLinearGradient(0, rect.top, 0, rect.bottom);
      pgrad.addColorStop(0, "rgb(94, 96, 90)");
      pgrad.addColorStop(1, "rgb(56, 59, 57)");
      ctx.fillStyle = pgrad;
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      // Top bevel highlight & dark edge underlip
      drawLine(ctx, "rgb(152, 148, 122)", rect.left, rect.top + 0.5, rect.right, rect.top + 0.5, 1.5);
      drawLine(ctx, "rgb(42, 46, 45)", rect.left, rect.top + 2.5, rect.right, rect.top + 2.5, 1);
      strokeRect(ctx, "rgba(30, 34, 36, 0.7)", rect.x, rect.y, rect.width, rect.height, 0.75);
      // Stone masonry seams & weathered cracks
      for (let x = rect.left + 12; x < rect.right - 4; x += 22) {
        drawLine(ctx, "rgba(42, 46, 46, 0.75)", x, rect.top + 3, x - 3, Math.min(rect.bottom - 1, rect.top + 9), 1);
        if (rect.height >= 20) {
          drawLine(ctx, "rgba(130, 128, 114, 0.2)", x + 6, rect.top + 12, x + 16, rect.top + 12, 1);
        }
      }
      // Subtle moss tufts on sewer & ruined street ledges
      if (this.level_index === 0 || this.level_index === 1) {
        const mossCol = this.level_index === 1 ? "rgb(64, 112, 84)" : "rgb(78, 102, 72)";
        for (let x = rect.left + 6; x < rect.right - 6; x += 28) {
          fillRect(ctx, mossCol, x, rect.top + 1, 5, 2);
          fillRect(ctx, mossCol, x + 2, rect.top + 3, 2, 2);
        }
      }
    }

    for (const hazard of this.level.hazards) {
      const rect = hazard.move(-cam, 0);
      if (rect.right < -4 || rect.left > WIDTH + 4) continue;
      fillRect(ctx, "rgb(56, 52, 54)", rect.left, rect.bottom - 1.5, rect.width, 1.5);
      for (let x = rect.left; x < rect.right; x += 4) {
        // Left lit facet
        ctx.fillStyle = "rgb(218, 198, 180)";
        ctx.beginPath();
        ctx.moveTo(x, rect.bottom - 1);
        ctx.lineTo(x + 2, rect.top);
        ctx.lineTo(x + 2, rect.bottom - 1);
        ctx.closePath();
        ctx.fill();
        // Right shaded facet
        ctx.fillStyle = "rgb(138, 106, 92)";
        ctx.beginPath();
        ctx.moveTo(x + 2, rect.bottom - 1);
        ctx.lineTo(x + 2, rect.top);
        ctx.lineTo(x + 4, rect.bottom - 1);
        ctx.closePath();
        ctx.fill();
      }
    }

    const reach = this.player.rect.inflate(16, 12);
    const exitRect = this.level.exit.move(-cam, 0);
    if (this.level_index === 0 || (this.level_index === 3 && this.friend !== null)) {
      drawEllipse(ctx, "rgb(14, 18, 22)", exitRect.x, exitRect.y, exitRect.width, exitRect.height);
      drawEllipse(ctx, "rgb(134, 128, 104)", exitRect.x, exitRect.y, exitRect.width, exitRect.height, 1.2);
      if (this.scene === "manhole") {
        for (let y = 151; y < HEIGHT; y += 5) {
          drawLine(ctx, "rgb(141, 122, 80)", exitRect.x + 7, y, exitRect.right - 7, y);
        }
      }
    } else if (this.level_index !== 4) {
      fillRect(ctx, "rgb(26, 32, 38)", exitRect.x, exitRect.y, exitRect.width, exitRect.height);
      strokeRect(ctx, "rgb(164, 148, 102)", exitRect.x, exitRect.y, exitRect.width, exitRect.height, 1.8);
      drawCircle(ctx, CREAM, exitRect.right - 5, exitRect.centery, 1.3);
      if (!this.scene && !this.player.hidden && reach.colliderect(this.level.exit)) {
        this.drawInteractBadge(ctx, exitRect.centerx, exitRect.top, "E");
      }
    }

    if (this.level.control_door !== null) {
      const rect = this.level.control_door.move(-cam, 0);
      fillRect(ctx, "rgb(34, 48, 52)", rect.x, rect.y, rect.width, rect.height);
      strokeRect(ctx, "rgb(116, 178, 152)", rect.x, rect.y, rect.width, rect.height, 1.8);
      drawGlow(ctx, rect.centerx, rect.centery, 16, [116, 192, 162], 40);
      drawText(ctx, "CONTROL", rect.centerx, rect.y - 10, CREAM, "center", 7);
      drawCircle(ctx, CREAM, rect.right - 5, rect.centery, 1.3);
      if (!this.scene && !this.lever_unlocked && reach.colliderect(this.level.control_door)) {
        this.drawInteractBadge(ctx, rect.centerx, rect.top - 9, "E: ENTER");
      }
    }

    if (this.level.button !== null) {
      const rect = this.level.button.move(-cam, 0);
      fillRect(ctx, "rgb(92, 96, 94)", rect.centerx - 2, rect.bottom, 4, 150 - rect.bottom);
      const pad = rect.inflate(8, 8);
      fillRect(ctx, "rgb(108, 112, 107)", pad.x, pad.y, pad.width, pad.height);
      strokeRect(ctx, "rgb(52, 56, 58)", pad.x, pad.y, pad.width, pad.height, 1);
      const btnCol = this.button_pressed ? "rgb(106, 206, 138)" : "rgb(232, 82, 72)";
      drawGlow(ctx, rect.centerx, rect.centery, 16, this.button_pressed ? [106, 210, 140] : [236, 86, 74], 75);
      fillRect(ctx, btnCol, rect.x, rect.y, rect.width, rect.height);
      strokeRect(ctx, CREAM, rect.x, rect.y, rect.width, rect.height, 0.75);
      drawText(ctx, "E / CLICK", rect.centerx, rect.y - 16, CREAM, "center", 7);
    }

    if (this.level_index === 5) {
      for (const worldX of [100, 340, 580, 780]) {
        const x = worldX - cam;
        if (x < -45 || x > WIDTH + 45) continue;
        fillRect(ctx, "rgb(36, 42, 48)", x, 57, 38, 42);
        strokeRect(ctx, "rgb(78, 88, 96)", x, 57, 38, 42, 1.5);
        fillRect(ctx, "rgb(34, 88, 76)", x + 5, 63, 28, 18);
        drawGlow(ctx, x + 19, 72, 18, [88, 194, 162], 32);
        const waveY = 72 + Math.sin(this.frame * 0.1 + worldX) * 3;
        drawLine(ctx, "rgb(138, 224, 174)", x + 7, 74, x + 16, waveY, 1.2);
        drawLine(ctx, "rgb(138, 224, 174)", x + 16, waveY, x + 28, 69, 1.2);
        const ledCol = (Math.floor(this.frame / 20) + worldX) % 2 === 0 ? "rgb(122, 232, 148)" : "rgb(232, 196, 88)";
        drawCircle(ctx, ledCol, x + 9, 88, 1.3);
        drawCircle(ctx, "rgb(218, 96, 86)", x + 15, 88, 1.3);
        drawLine(ctx, "rgb(97, 79, 70)", x + 19, 99, x + 19, 118, 2);
      }
      if (this.button_pressed && this.level.button !== null) {
        const pulse = 0.5 + 0.5 * Math.sin(this.frame * 0.25);
        const bx = this.level.button.x - cam;
        drawGlow(ctx, bx, 45, 24 + pulse * 10, [238, 68, 62], Math.round(95 * pulse));
        drawCircle(ctx, rgb(Math.round(130 + 115 * pulse), 52, 48), bx, 45, 4);
      }
    }

    for (const closet of this.level.closets) {
      const rect = closet.move(-cam, 0);
      fillRect(ctx, "rgb(74, 51, 42)", rect.x, rect.y, rect.width, rect.height);
      fillRect(ctx, "rgb(92, 64, 50)", rect.x - 1, rect.y - 2, rect.width + 2, 2);
      strokeRect(ctx, "rgb(148, 110, 76)", rect.x, rect.y, rect.width, rect.height, 1.5);
      drawLine(ctx, "rgb(35, 28, 31)", rect.centerx, rect.top + 2, rect.centerx, rect.bottom - 2);
      drawCircle(ctx, CREAM, rect.centerx - 3, rect.centery, 1.2);
      drawCircle(ctx, CREAM, rect.centerx + 3, rect.centery, 1.2);
      if (this.player.hidden && rect.centerx === this.player.rect.centerx - cam) {
        this.drawInteractBadge(ctx, rect.centerx, rect.top, "E: EXIT");
      } else if (!this.scene && !this.player.hidden && reach.colliderect(closet)) {
        this.drawInteractBadge(ctx, rect.centerx, rect.top, "E: HIDE");
      }
    }

    if (this.level.lever !== null) {
      const rect = this.level.lever.move(-cam, 0);
      if (this.lever_unlocked) {
        fillRect(ctx, "rgb(16, 22, 25)", rect.x - 4, 147, 22, 9);
        fillRect(ctx, "rgb(95, 94, 81)", rect.x, rect.bottom - 5, 14, 5);
        const endX = this.friend !== null ? rect.right : rect.left;
        const endY = this.friend !== null ? rect.top + 5 : rect.top;
        drawLine(ctx, "rgb(196, 162, 92)", rect.centerx, rect.bottom - 5, endX, endY, 2.5);
        drawCircle(ctx, "rgb(232, 118, 72)", endX, endY, 2.5);
        if (!this.scene && this.friend === null && reach.colliderect(this.level.lever)) {
          this.drawInteractBadge(ctx, rect.centerx, rect.top, "E: PULL");
        }
      } else {
        strokeRect(ctx, "rgb(137, 112, 76)", rect.x - 4, 148, 22, 3, 1);
        drawText(ctx, "LOCKED", rect.x - 7, 136, CREAM, "left", 7);
      }
    }

    if (this.level.cage !== null && this.friend === null) {
      const rect = this.level.cage.move(-cam, 0);
      const dropT = this.scene === "cage_drop" ? easeInOut(this.scene_frame / 110) : 0;
      if (this.scene === "cage_drop") {
        rect.y += Math.round(75 * dropT);
      } else if (this.scene === "rescue_preview") {
        rect.x += Math.round(Math.sin(this.scene_frame * 0.07) * 2);
      }
      drawLine(ctx, "rgb(148, 146, 134)", this.level.cage.centerx - cam, 20, rect.centerx, rect.top, 1.5);
      drawFriend(ctx, rect.x + 10, rect.bottom - 20, this.frame);
      strokeRect(ctx, "rgb(176, 170, 146)", rect.x, rect.y, rect.width, rect.height, 2);
      for (let x = rect.x + 5; x < rect.right; x += 5) {
        drawLine(ctx, "rgb(168, 162, 138)", x, rect.top, x, rect.bottom);
      }
      if (this.scene === "cage_drop" && this.scene_frame >= 105 && this.scene_frame < 145) {
        const age = this.scene_frame - 105;
        for (const dx of [-1, 1]) {
          drawCircle(
            ctx,
            "rgb(206, 198, 172)",
            rect.centerx + dx * (8 + age),
            rect.bottom - 2,
            Math.max(1, 4 - Math.floor(age / 10)),
          );
        }
      }
    }

    if (this.level.manuscript !== null && !this.has_manuscript) {
      const rect = this.level.manuscript.move(-cam, 0);
      const floatY = rect.y + 3 + Math.sin(this.frame * 0.1) * 1.5;
      drawManuscript(ctx, rect.x + 1, floatY, this.frame);
      if (!this.scene && reach.colliderect(this.level.manuscript)) {
        this.drawInteractBadge(ctx, rect.centerx, rect.top, "E: TAKE");
      }
    }

    for (const ghost of this.ghosts) {
      const rect = ghost.rect.move(-cam, 0);
      if (rect.right < -20 || rect.left > WIDTH + 20) continue;
      const bob = ghost.sleep_time ? 2 : Math.sin(this.frame * 0.14 + ghost.x * 0.05) * 1.8;
      const gy = rect.y + bob;
      const auraColor = ghost.sleep_time
        ? [110, 122, 152]
        : ghost.stun_time
          ? [248, 224, 132]
          : ghost.alert || ghost.chasing
            ? [235, 118, 108]
            : [132, 206, 212];
      const bodyColor = ghost.sleep_time
        ? "rgba(116, 126, 148, 0.85)"
        : ghost.stun_time
          ? "rgba(238, 222, 152, 0.92)"
          : ghost.alert || ghost.chasing
            ? "rgba(226, 140, 132, 0.92)"
            : "rgba(162, 198, 202, 0.9)";

      drawGlow(ctx, rect.centerx, gy + 10, 15, auraColor, ghost.sleep_time ? 40 : 75);
      drawEllipse(ctx, bodyColor, rect.x, gy, rect.width, 17);
      // Inner ethereal highlight
      drawEllipse(ctx, "rgba(238, 248, 250, 0.35)", rect.x + 3, gy + 2, 7, 5);
      // Flowing wispy bottom tendrils
      for (let i = 0; i < 4; i++) {
        const wave = Math.sin(this.frame * 0.22 + i * 1.5) * (ghost.sleep_time ? 0.5 : 1.8);
        drawEllipse(ctx, bodyColor, rect.x + i * 3.5, gy + 13 + wave, 4, 7);
      }
      // Eyes
      const eyeCol = ghost.alert || ghost.chasing ? "rgb(255, 236, 148)" : INK;
      if (ghost.sleep_time) {
        drawLine(ctx, INK, rect.x + 3, gy + 8, rect.x + 6, gy + 8, 1);
        drawLine(ctx, INK, rect.x + 8, gy + 8, rect.x + 11, gy + 8, 1);
      } else {
        fillRect(ctx, eyeCol, rect.x + 4, gy + 6, 2, 3);
        fillRect(ctx, eyeCol, rect.x + 9, gy + 6, 2, 3);
      }
      if (ghost.stun_time) {
        const sparkAngle = this.frame * 0.25;
        drawCircle(ctx, "rgb(255, 244, 172)", rect.centerx + Math.cos(sparkAngle) * 8, gy + 2, 1.3);
        drawCircle(ctx, "rgb(255, 244, 172)", rect.centerx - Math.cos(sparkAngle) * 8, gy + 2, 1.3);
      }
      if (ghost.alert) {
        fillRect(ctx, "rgba(10, 14, 24, 0.7)", rect.x, gy - 6, 14, 3);
        fillRect(ctx, "rgb(240, 166, 94)", rect.x, gy - 6, Math.round((14 * ghost.alert) / 45), 3);
      }
      const state = ghost.sleep_time
        ? "ZZZ"
        : ghost.stun_time
          ? "STUN"
          : ghost.chasing
            ? "CHASE"
            : "";
      drawText(ctx, `${state} ${3 - ghost.stuns_used}`.trim(), rect.centerx, gy - 15, CREAM, "center", 7);
    }

    if (this.friend !== null && this.scene !== "train") {
      drawFriend(
        ctx,
        this.friend.rect.x - cam,
        this.friend.rect.y,
        this.frame,
        Math.abs(this.player.rect.x - this.friend.rect.x) > 4,
      );
    }
    if (!this.player.hidden && this.scene !== "train") {
      this.drawExplorer(ctx);
    }

    if (this.scene === "manhole") {
      const x = this.player.rect.centerx - cam;
      drawGlow(ctx, x, 154, 26, [124, 206, 214], 85);
      for (const offset of [-17, 11]) {
        const sy = 148 + Math.round(easeIn(this.scene_frame / 180) * 28);
        drawSpirit(ctx, x + offset, sy, this.scene_frame, true);
        const midX = x + Math.trunc(offset / 2) + Math.round(Math.sin(this.scene_frame * 0.25 + offset) * 3);
        const midY = Math.trunc((sy + this.player.rect.centery) / 2);
        ctx.strokeStyle = "rgb(168, 224, 228)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + offset + 7, sy + 6);
        ctx.lineTo(midX, midY);
        ctx.lineTo(x, this.player.rect.centery);
        ctx.stroke();
      }
    }

    if (this.scene === "sewer_flight") {
      const flightT = easeInOut(this.scene_frame / 240);
      const x = Math.round(25 + (this.level.exit.x - 25) * flightT) - cam;
      const descent = easeInOut((this.scene_frame - 240) / 90);
      const y = Math.round(60 + descent * 68 + Math.sin(this.scene_frame / 14) * 5 * (1 - descent));
      if (this.scene_frame < 330) {
        for (let p = 0; p < 6; p++) {
          const age = (this.scene_frame + p * 7) % 30;
          drawGlow(
            ctx,
            x - age,
            y + 6 + Math.round(Math.sin(age * 0.3 + p) * 3),
            4,
            [132, 212, 218],
            Math.max(0, 80 - age * 2),
          );
        }
        drawSpirit(ctx, x - 18, y - 9, this.scene_frame, true);
        drawSpirit(ctx, x + 14, y - 8, this.scene_frame + 12, true);
        drawFriend(ctx, x, y, this.scene_frame, false, true);
      }
      if (this.scene_frame >= 240) {
        drawGlow(ctx, exitRect.centerx, exitRect.centery, 22, [152, 222, 226], this.scene_frame < 330 ? 85 : 30);
        strokeRect(ctx, CREAM, exitRect.x, exitRect.y, exitRect.width, exitRect.height, 2);
      }
      if (this.scene_frame >= 330 && this.scene_frame < 346) {
        fillRect(ctx, rgb(220, 240, 244, ((346 - this.scene_frame) * 9) / 255), 0, 0, WIDTH, HEIGHT);
      }
    }

    if (this.scene === "station_drop") {
      drawSpirit(ctx, 16 - cam, 4, this.scene_frame, true);
      if (this.player.on_ground && this.scene_frame < 75) {
        const age = Math.max(0, this.scene_frame - 30);
        for (const dx of [-1, 1]) {
          drawCircle(
            ctx,
            "rgb(194, 192, 176)",
            this.player.rect.centerx - cam + dx * (6 + Math.floor(age / 2)),
            this.player.rect.bottom - 2,
            Math.max(1, 3 - Math.floor(age / 15)),
          );
        }
      }
    }

    if (this.level_index === 4) {
      const departT =
        this.scene === "train" ? easeIn(Math.max(0, (this.scene_frame - 80) / 100)) : 0;
      const departure = Math.round(departT * 240);
      const x = this.level.exit.x - cam + departure;
      fillRect(ctx, "rgb(74, 96, 110)", x - 30, 102, 192, 48);
      fillRect(ctx, "rgb(52, 68, 80)", x - 30, 102, 192, 6);
      fillRect(ctx, "rgb(188, 172, 122)", x - 30, 138, 192, 4);
      drawGlow(ctx, x + 162, 128, 18, [255, 232, 158], 95);
      fillRect(ctx, "rgb(255, 240, 184)", x + 158, 124, 5, 8);
      for (let w = 0; w < 5; w++) {
        const wx = x - 24 + w * 35;
        fillRect(ctx, "rgb(218, 220, 176)", wx, 113, 25, 19);
        drawLine(ctx, "rgb(244, 246, 218)", wx + 3, 116, wx + 9, 128, 1);
      }
      fillRect(ctx, "rgb(30, 42, 52)", x + 6, 112, 18, 38);
      drawLine(ctx, "rgb(188, 172, 122)", x - 30, 146, x + 162, 146, 2);
      if (this.scene === "train") {
        const boarding = easeOut(Math.min(1, this.scene_frame / 60));
        const playerX = Math.round((1 - boarding) * (this.player.rect.x - cam) + boarding * (x + 8));
        const baseFX = this.friend !== null ? this.friend.rect.x - cam : playerX - 20;
        const friendX = Math.round((1 - boarding) * baseFX + boarding * (x + 14));
        if (this.scene_frame < 72) {
          drawFriend(ctx, friendX, 130, this.scene_frame, this.scene_frame < 60);
          drawExplorerSprite(ctx, playerX, 130, 1, this.scene_frame, this.scene_frame < 60, false, false);
        }
        if (this.scene_frame >= 60) {
          const panel = Math.round(9 * easeOut(Math.min(1, (this.scene_frame - 60) / 20)));
          fillRect(ctx, "rgb(135, 153, 148)", x + 6, 112, panel, 38);
          fillRect(ctx, "rgb(135, 153, 148)", x + 24 - panel, 112, panel, 38);
          if (panel === 9) {
            fillRect(ctx, "rgb(214, 218, 174)", x + 9, 116, 12, 12);
            drawLine(ctx, "rgb(61, 76, 81)", x + 15, 112, x + 15, 150);
          }
        }
        if (this.scene_frame >= 85) {
          for (let s = 0; s < 4; s++) {
            const sx = x - 10 + s * 42 - ((this.scene_frame * 3) % 24);
            fillRect(ctx, "rgb(255, 224, 132)", sx, 149, 3, 1);
          }
        }
      }
    }

    // Subtle ambient drifting dust motes
    if (!this.scene && this.level_index !== 4) {
      for (let d = 0; d < 14; d++) {
        const dx = (((d * 43 + Math.floor(this.frame * 0.18) - Math.floor(cam * 0.4)) % WIDTH) + WIDTH) % WIDTH;
        const dy = 36 + ((d * 29 + Math.round(Math.sin(this.frame * 0.03 + d) * 6)) % 110);
        fillRect(ctx, "rgba(220, 228, 224, 0.22)", dx, dy, 1.2, 1.2);
      }
    }

    this.drawDarkness(ctx, mouse);

    if (this.scene) {
      let focus = [this.player.rect.centerx - cam, Math.min(140, this.player.rect.centery)];
      let shake = [0, 0];
      if (this.scene === "manhole" && this.scene_frame > 30 && this.scene_frame < 150) {
        shake = [(this.scene_frame % 3) - 1, (Math.floor(this.scene_frame / 2) % 3) - 1];
      } else if (this.scene === "sewer_flight") {
        const flightT = easeInOut(this.scene_frame / 240);
        const descent = easeInOut((this.scene_frame - 240) / 90);
        focus = [
          Math.round(25 + (this.level.exit.x - 25) * flightT) - cam,
          Math.round(75 + 55 * descent),
        ];
        if (this.scene_frame >= 330 && this.scene_frame < 345) {
          shake = [(this.scene_frame % 3) - 1, ((this.scene_frame + 1) % 3) - 1];
        }
      } else if (this.scene === "rescue_preview") {
        focus = [160, 100];
      } else if (this.scene === "cage_drop") {
        focus = [160, 60 + Math.round(75 * easeInOut(this.scene_frame / 110))];
        if (this.scene_frame >= 108 && this.scene_frame < 122) {
          shake = [0, ((this.scene_frame % 3) - 1) * 2];
        }
      } else if (this.scene === "station_drop") {
        focus = [
          Math.max(65, this.player.rect.centerx - cam),
          Math.min(118, Math.max(72, this.player.rect.centery)),
        ];
      }
      const strength = this.scene === "rescue_preview" ? 0.15 : 0.7;
      zoomCanvas(
        canvas,
        ctx,
        this.scratchCanvas,
        focus,
        1 + strength * easeOut(this.scene_frame / 90),
        shake,
      );
      drawStoryOverlay(ctx, this.scene, this.scene_frame);
      return;
    }

    fillRect(ctx, "rgba(10, 14, 24, 0.92)", 0, 0, WIDTH, 31);
    drawLine(ctx, "rgba(138, 127, 93, 0.7)", 0, 31, WIDTH, 31, 0.75);
    const chapter = this.level_index === 5 ? "SIDE ROOM" : `${this.level_index + 1}/5`;
    drawText(ctx, `${chapter}  ${this.level.name}`, 7, 4, CREAM, "left", 8);
    const objectives = [
      "E: CLIMB DOWN THE MANHOLE",
      "E: ENTER THE ARCHIVE",
      "E: CLOSET / MANUSCRIPT  CLICK: STUN",
      this.friend !== null
        ? "GHOSTS CHASING! RIGHT: SUBWAY SHAFT"
        : this.lever_unlocked
          ? "E: LEVER / LOWER CAGE"
          : "E: CONTROL DOOR / UNLOCK LEVER",
      `LAST TRAIN: ${Math.ceil(this.train_time / FPS)}s  SHIFT: SPRINT ->`,
      this.button_pressed
        ? "ALARM! RETURN LEFT TO THE DOOR!"
        : "SNEAK RIGHT. E / CLICK: BUTTON",
    ];
    drawText(ctx, objectives[this.level_index], 7, 17, "rgb(168, 192, 182)", "left", 7.5);

    fillRect(ctx, "rgba(10, 14, 24, 0.92)", 0, 166, WIDTH, 14);
    drawLine(ctx, "rgba(138, 127, 93, 0.55)", 0, 166, WIDTH, 166, 0.75);
    const status = "F: LIGHT " + (this.flashlight ? "ON" : "OFF");
    const controls =
      this.level_index === 4 ? "A/D MOVE  SHIFT SPRINT" : "A/D MOVE  SPACE x2 JUMP";
    drawText(ctx, `${controls}  |  ${status}`, 6, 169, CREAM, "left", 7.5);
    drawCircle(ctx, this.flashlight ? "rgb(255, 226, 128)" : "rgb(92, 102, 114)", WIDTH - 9, 173, 2.5);

    if (this.message_time) {
      fillRect(ctx, "rgba(13, 19, 32, 0.92)", 10, 34, WIDTH - 20, 15);
      strokeRect(ctx, "rgba(236, 223, 174, 0.85)", 10, 34, WIDTH - 20, 15, 0.75);
      drawText(ctx, this.message, 160, 38, "rgb(255, 236, 178)", "center", 7.5);
    }

    if (this.flashlight_prompt) {
      fillRect(ctx, "rgba(10, 14, 24, 0.95)", 22, 53, 276, 36);
      strokeRect(ctx, CREAM, 22, 53, 276, 36, 1);
      drawText(ctx, "IT'S TOO DARK DOWN HERE.", 160, 60, CREAM, "center", 8);
      drawText(ctx, "PRESS F TO TURN ON YOUR FLASHLIGHT.", 160, 73, "rgb(175, 198, 188)", "center", 7.5);
    } else {
      const tutorial = this.currentTutorial();
      if (tutorial !== null) {
        fillRect(ctx, "rgba(10, 15, 26, 0.9)", 16, 35, 288, 28);
        strokeRect(ctx, "rgba(236, 223, 174, 0.85)", 16, 35, 288, 28, 0.85);
        drawText(ctx, tutorial[0], 160, 40, CREAM, "center", 7.5);
        drawText(ctx, tutorial[1], 160, 51, "rgb(175, 198, 188)", "center", 7);
      }
    }

    if (this.completed) {
      fillRect(ctx, INK, 16, 48, 288, 86);
      strokeRect(ctx, CREAM, 16, 48, 288, 86, 1);
      drawText(ctx, "THE LOST MANUSCRIPT", 160, 56, CREAM, "center");
      drawText(ctx, "YOU AND YOUR FRIEND ESCAPED!", 160, 70, CREAM, "center");
      drawText(ctx, 'MUSIC: "PORTAL TO THE OTHER SIDE"', 160, 88, "rgb(175, 198, 188)", "center");
      drawText(ctx, "NANDINANUBIS FEAT. HATSUNE MIKU (NEWGROUNDS)", 160, 99, "rgb(175, 198, 188)", "center");
      drawText(ctx, "R: PLAY AGAIN   C: CREDITS", 160, 117, CREAM, "center");
    }
  }
}
