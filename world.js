export const GRAVITY = 0.24;
export const JUMP_SPEED = -5.2;
export const WALK_SPEED = 1.8;
export const PATROL_FRAMES = 600;
export const SLEEP_FRAMES = 240;
export const STUN_FRAMES = 180;
export const SPRINT_SPEED = 3.2;
export const TRAIN_FRAMES = 720;

export class Rect {
  constructor(x, y, width, height) {
    this.x = Math.trunc(x);
    this.y = Math.trunc(y);
    this.width = Math.trunc(width);
    this.height = Math.trunc(height);
  }

  get left() { return this.x; }
  set left(v) { this.x = Math.trunc(v); }

  get right() { return this.x + this.width; }
  set right(v) { this.x = Math.trunc(v) - this.width; }

  get top() { return this.y; }
  set top(v) { this.y = Math.trunc(v); }

  get bottom() { return this.y + this.height; }
  set bottom(v) { this.y = Math.trunc(v) - this.height; }

  get centerx() { return this.x + Math.trunc(this.width / 2); }
  set centerx(v) { this.x = Math.trunc(v) - Math.trunc(this.width / 2); }

  get centery() { return this.y + Math.trunc(this.height / 2); }
  set centery(v) { this.y = Math.trunc(v) - Math.trunc(this.height / 2); }

  get center() { return [this.centerx, this.centery]; }
  get topleft() { return [this.x, this.y]; }

  setMidbottom(cx, bottom) {
    this.centerx = cx;
    this.bottom = bottom;
  }

  setBottomleft(left, bottom) {
    this.left = left;
    this.bottom = bottom;
  }

  copy() {
    return new Rect(this.x, this.y, this.width, this.height);
  }

  move(dx, dy) {
    return new Rect(this.x + dx, this.y + dy, this.width, this.height);
  }

  inflate(dw, dh) {
    return new Rect(
      this.x - Math.trunc(dw / 2),
      this.y - Math.trunc(dh / 2),
      this.width + dw,
      this.height + dh,
    );
  }

  colliderect(other) {
    return (
      this.x < other.x + other.width &&
      this.x + this.width > other.x &&
      this.y < other.y + other.height &&
      this.y + this.height > other.y
    );
  }

  collidepoint(px, py) {
    return (
      px >= this.x &&
      px < this.x + this.width &&
      py >= this.y &&
      py < this.y + this.height
    );
  }

  // Liang-Barsky segment clipping returning [[x1, y1], [x2, y2]] or null.
  clipline(p1, p2) {
    const [x1, y1] = p1;
    const [x2, y2] = p2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const xmin = this.x;
    const xmax = this.x + this.width - 1;
    const ymin = this.y;
    const ymax = this.y + this.height - 1;

    let t0 = 0;
    let t1 = 1;
    const checks = [
      [-dx, x1 - xmin],
      [dx, xmax - x1],
      [-dy, y1 - ymin],
      [dy, ymax - y1],
    ];
    for (const [p, q] of checks) {
      if (p === 0) {
        if (q < 0) return null;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return null;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return null;
          if (r < t1) t1 = r;
        }
      }
    }
    return [
      [Math.round(x1 + t0 * dx), Math.round(y1 + t0 * dy)],
      [Math.round(x1 + t1 * dx), Math.round(y1 + t1 * dy)],
    ];
  }
}

export function createLevels() {
  const ruins = [
    [0, 150, 120, 30], [205, 102, 42, 78],
    [330, 142, 36, 38], [470, 88, 44, 92],
    [600, 132, 32, 48], [730, 80, 42, 100],
    [865, 125, 34, 55], [995, 96, 38, 84],
    [1120, 144, 32, 36], [1250, 88, 44, 92],
    [1380, 128, 36, 52], [1510, 150, 190, 30],
  ];
  const sewer = [
    [0, 150, 110, 30], [205, 90, 32, 10],
    [330, 132, 28, 10], [455, 76, 36, 10],
    [590, 120, 30, 10], [725, 88, 28, 10],
    [850, 140, 34, 10], [985, 82, 30, 10],
    [1120, 124, 28, 10], [1255, 72, 36, 10],
    [1390, 116, 30, 10], [1525, 90, 28, 10],
    [1660, 150, 160, 30],
  ];
  const archive = [
    new Rect(0, 150, 1060, 30),
    new Rect(220, 112, 24, 38),
    new Rect(460, 105, 24, 45),
    new Rect(710, 112, 24, 38),
  ];

  return [
    {
      name: "THE RUINED STREETS",
      width: 1700,
      platforms: ruins.map((p) => new Rect(...p)),
      hazards: [
        new Rect(90, 144, 12, 6),
        new Rect(488, 82, 6, 6),
        new Rect(1268, 82, 6, 6),
        new Rect(1570, 144, 16, 6),
      ],
      spawn: [25, 130],
      exit: new Rect(1640, 144, 26, 8),
      patrols: [],
      manuscript: null,
      water_y: null,
      closets: [],
      lever: null,
      cage: null,
      bridge: null,
      lava: false,
      control_door: null,
      button: null,
    },
    {
      name: "BENEATH THE CITY",
      width: 1820,
      platforms: sewer.map((p) => new Rect(...p)),
      hazards: [
        new Rect(490, 35, 12, 12),
        new Rect(1060, 35, 12, 12),
        new Rect(1720, 144, 12, 6),
      ],
      spawn: [25, 130],
      exit: new Rect(1770, 122, 20, 28),
      patrols: [],
      manuscript: null,
      water_y: 162,
      closets: [],
      lever: null,
      cage: null,
      bridge: null,
      lava: false,
      control_door: null,
      button: null,
    },
    {
      name: "THE GHOST PALACE",
      width: 1060,
      platforms: archive,
      hazards: [],
      spawn: [25, 130],
      exit: new Rect(16, 122, 20, 28),
      patrols: [[270, 420], [510, 670], [775, 940]],
      manuscript: new Rect(1008, 136, 12, 14),
      water_y: null,
      closets: [170, 390, 620, 900].map((x) => new Rect(x, 118, 20, 32)),
      lever: null,
      cage: null,
      bridge: null,
      lava: false,
      control_door: null,
      button: null,
    },
    {
      name: "THE LAVA PRISON",
      width: 1680,
      platforms: [
        new Rect(0, 150, 840, 30),
        new Rect(930, 150, 70, 30),
        new Rect(230, 110, 24, 40),
        new Rect(490, 105, 24, 45),
        new Rect(1090, 112, 38, 12),
        new Rect(1225, 140, 34, 12),
        new Rect(1360, 90, 40, 12),
        new Rect(1490, 150, 190, 30),
      ],
      hazards: [],
      spawn: [25, 130],
      exit: new Rect(1630, 140, 30, 10),
      patrols: [[280, 440], [550, 720]],
      manuscript: null,
      water_y: 162,
      closets: [180, 410, 670].map((x) => new Rect(x, 118, 20, 32)),
      lever: new Rect(780, 130, 12, 20),
      cage: new Rect(860, 45, 30, 30),
      bridge: new Rect(840, 150, 90, 8),
      lava: true,
      control_door: new Rect(735, 122, 20, 28),
      button: null,
    },
    {
      name: "THE LAST TRAIN",
      width: 1300,
      platforms: [
        new Rect(0, 75, 90, 12),
        new Rect(90, 105, 65, 12),
        new Rect(155, 130, 65, 12),
        new Rect(220, 150, 1080, 30),
      ],
      hazards: [],
      spawn: [25, 10],
      exit: new Rect(1210, 122, 50, 28),
      patrols: [[-130, -50], [-230, -150]],
      manuscript: null,
      water_y: null,
      closets: [],
      lever: null,
      cage: null,
      bridge: null,
      lava: false,
      control_door: null,
      button: null,
    },
    {
      name: "THE LEVER CONTROL ROOM",
      width: 900,
      platforms: [
        new Rect(0, 150, 900, 30),
        new Rect(220, 112, 24, 38),
        new Rect(460, 105, 24, 45),
      ],
      hazards: [],
      spawn: [25, 130],
      exit: new Rect(20, 122, 20, 28),
      patrols: [[270, 410], [510, 680]],
      manuscript: null,
      water_y: null,
      closets: [170, 390, 620].map((x) => new Rect(x, 118, 20, 32)),
      lever: null,
      cage: null,
      bridge: null,
      lava: false,
      control_door: null,
      button: new Rect(820, 120, 12, 12),
    },
  ];
}

export class Explorer {
  constructor(spawn) {
    this.rect = new Rect(spawn[0], spawn[1], 10, 20);
    this.vel_y = 0;
    this.on_ground = true;
    this.jumps = 0;
    this.facing = 1;
    this.hidden = false;
  }

  step(dx, jump, level) {
    if (jump && this.jumps < 2) {
      this.jumps = Math.max(this.jumps, this.on_ground ? 0 : 1) + 1;
      this.vel_y = JUMP_SPEED;
      this.on_ground = false;
    }
    if (dx) {
      this.facing = dx > 0 ? 1 : -1;
    }
    this.rect.x += Math.round(dx);
    this.rect.x = Math.max(0, Math.min(level.width - this.rect.width, this.rect.x));
    for (const platform of level.platforms) {
      if (this.rect.colliderect(platform)) {
        if (dx > 0) this.rect.right = platform.left;
        else if (dx < 0) this.rect.left = platform.right;
      }
    }
    const previousTop = this.rect.top;
    const previousBottom = this.rect.bottom;
    this.vel_y += GRAVITY;
    this.rect.y += Math.round(this.vel_y);
    this.on_ground = false;

    const overlaps = level.platforms.filter(
      (p) => this.rect.right > p.left && this.rect.left < p.right,
    );
    if (this.vel_y > 0) {
      const crossed = overlaps
        .map((p) => p.top)
        .filter((top) => previousBottom <= top && top <= this.rect.bottom);
      if (crossed.length) {
        this.rect.bottom = Math.min(...crossed);
        this.vel_y = 0;
        this.on_ground = true;
        this.jumps = 0;
      }
    } else if (this.vel_y < 0) {
      const crossed = overlaps
        .map((p) => p.bottom)
        .filter((bot) => this.rect.top <= bot && bot <= previousTop);
      if (crossed.length) {
        this.rect.top = Math.max(...crossed);
        this.vel_y = 0;
      }
    }
  }
}

export class Ghost {
  constructor(bounds) {
    this.left = bounds[0];
    this.right = bounds[1];
    this.x = this.left;
    this.y = 128;
    this.facing = 1;
    this.alert = 0;
    this.patrol_time = 0;
    this.sleep_time = 0;
    this.stun_time = 0;
    this.stuns_used = 0;
    this.chasing = false;
    this.target = [this.x, this.y];
  }

  get rect() {
    return new Rect(Math.round(this.x), Math.round(this.y), 14, 22);
  }

  can_see(player, walls) {
    if (player.hidden || this.sleep_time || this.stun_time) return false;
    const origin = this.rect.center;
    const target = player.rect.center;
    const dx = target[0] - origin[0];
    const dy = target[1] - origin[1];
    if (Math.hypot(dx, dy) > 110 || dx * this.facing <= 0) return false;
    if (Math.abs(dy) > Math.abs(dx) * 0.75) return false;
    return !walls.some((wall) => wall.clipline(origin, target) !== null);
  }

  stun() {
    if (this.stuns_used >= 3 || this.stun_time || this.sleep_time) return false;
    this.stuns_used += 1;
    this.stun_time = STUN_FRAMES;
    this.alert = 0;
    return true;
  }

  begin_chase(player) {
    this.chasing = true;
    this.sleep_time = 0;
    this.alert = 40;
    this.target = player.rect.center;
  }

  update(player, level, sneaking) {
    if (this.stun_time) {
      this.stun_time -= 1;
      return false;
    }
    if (this.chasing) {
      if (!player.hidden && (!sneaking || this.can_see(player, level.platforms))) {
        this.target = player.rect.center;
      }
      const dx = this.target[0] - this.rect.centerx;
      const dy = this.target[1] - this.rect.centery;
      const distance = Math.hypot(dx, dy);
      if (distance) {
        const speed = Math.min(2.4, distance);
        this.x += (dx / distance) * speed;
        this.y += (dy / distance) * speed;
        if (dx) this.facing = dx > 0 ? 1 : -1;
      }
      return !player.hidden && this.rect.colliderect(player.rect);
    }
    if (this.sleep_time) {
      this.sleep_time -= 1;
      this.alert = 0;
      return false;
    }
    this.patrol_time += 1;
    if (this.patrol_time >= PATROL_FRAMES) {
      this.patrol_time = 0;
      this.sleep_time = SLEEP_FRAMES;
      this.alert = 0;
      return false;
    }
    const visible = this.can_see(player, level.platforms);
    this.alert = Math.max(
      0,
      Math.min(45, visible ? this.alert + (sneaking ? 1 : 3) : this.alert - 2),
    );
    this.x += this.facing * 0.6;
    if (this.x >= this.right) {
      this.x = this.right;
      this.facing = -1;
    } else if (this.x <= this.left) {
      this.x = this.left;
      this.facing = 1;
    }
    return this.alert >= 45 || (!player.hidden && this.rect.colliderect(player.rect));
  }
}
