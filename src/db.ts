import fs from "fs";
import Database from "better-sqlite3";

fs.mkdirSync("./data", { recursive: true });

const db = new Database("./data/portfolio.db");

export type SettingKey =
  | "name"
  | "title"
  | "location"
  | "github"
  | "email"
  | "main_color"
  | "donut_color"
  | "menu_color"
  | "animation_speed";

export type Settings = Record<SettingKey, string>;

export type Page = {
  id: number;
  title: string;
  sort_order: number;
  visible: number;
};

export type PageBlock = {
  id: number;
  page_id: number;
  content: string;
  sort_order: number;
};

export type Project = {
  id: number;
  name: string;
  link1: string | null;
  link2: string | null;
  created_at: string;
};

const defaultSettings: Settings = {
  name: "Ruben",
  title: "DevOps / Linux / Backend",
  location: "Yerevan",
  github: "trubent",
  email: "tadevosyruben@gmail.com",
  main_color: "cyan",
  donut_color: "cyan",
  menu_color: "cyan",
  animation_speed: "50"
};

const defaultPages = [
  {
    title: "Home",
    blocks: [
      "I don’t do things halfway. If I start something, I push it until it actually meets my standards — not “good enough”.",
      "I like experimenting, breaking things, rebuilding them better, and understanding systems from the inside.",
      "I keep working on my projects until they match what I had in my head. If it’s not there yet, I’m not done.",
      "Most of what I do is around Linux, infrastructure, automation, and backend systems.",
      "This isn’t a polished product. It’s a playground."
    ]
  },
  {
    title: "Creations",
    blocks: [
      "This page shows my projects from the database.",
      "Projects can be added, edited, and deleted from the admin panel."
    ]
  },
  {
    title: "Reflections",
    blocks: [
      "I like building things close to the system level.",
      "Terminals, servers, infrastructure — real stuff.",
      "The less abstraction, the more interesting it gets."
    ]
  },
  {
    title: "Contact",
    blocks: [
      "You can reach me through GitHub or email."
    ]
  }
];

export function initDB() {
  db.prepare(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      visible INTEGER NOT NULL DEFAULT 1
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS page_blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      page_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY(page_id) REFERENCES pages(id) ON DELETE CASCADE
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      link1 TEXT,
      link2 TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  for (const [key, value] of Object.entries(defaultSettings)) {
    db.prepare(`
      INSERT OR IGNORE INTO settings (key, value)
      VALUES (?, ?)
    `).run(key, value);
  }

  const pageCount = db.prepare("SELECT COUNT(*) as count FROM pages").get() as {
    count: number;
  };

  if (pageCount.count === 0) {
    const insertPage = db.prepare(`
      INSERT INTO pages (title, sort_order, visible)
      VALUES (?, ?, 1)
    `);

    const insertBlock = db.prepare(`
      INSERT INTO page_blocks (page_id, content, sort_order)
      VALUES (?, ?, ?)
    `);

    defaultPages.forEach((page, pageIndex) => {
      const result = insertPage.run(page.title, pageIndex);
      const pageId = Number(result.lastInsertRowid);

      page.blocks.forEach((block, blockIndex) => {
        insertBlock.run(pageId, block, blockIndex);
      });
    });
  }
}

export function getSettings(): Settings {
  initDB();

  const rows = db.prepare("SELECT key, value FROM settings").all() as {
    key: SettingKey;
    value: string;
  }[];

  const settings = { ...defaultSettings };

  for (const row of rows) {
    settings[row.key] = row.value;
  }

  return settings;
}

export function setSetting(key: SettingKey, value: string) {
  initDB();

  db.prepare(`
    INSERT INTO settings (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, value);
}

export function getPages(includeHidden = false): Page[] {
  initDB();

  if (includeHidden) {
    return db
      .prepare("SELECT * FROM pages ORDER BY sort_order ASC, id ASC")
      .all() as Page[];
  }

  return db
    .prepare("SELECT * FROM pages WHERE visible = 1 ORDER BY sort_order ASC, id ASC")
    .all() as Page[];
}

export function getPageById(id: number): Page | undefined {
  initDB();

  return db.prepare("SELECT * FROM pages WHERE id = ?").get(id) as
    | Page
    | undefined;
}

export function addPage(title: string) {
  initDB();

  const maxOrder = db
    .prepare("SELECT COALESCE(MAX(sort_order), -1) as max_order FROM pages")
    .get() as { max_order: number };

  db.prepare(`
    INSERT INTO pages (title, sort_order, visible)
    VALUES (?, ?, 1)
  `).run(title, maxOrder.max_order + 1);
}

export function renamePage(id: number, title: string) {
  initDB();

  db.prepare("UPDATE pages SET title = ? WHERE id = ?").run(title, id);
}

export function deletePage(id: number) {
  initDB();

  db.prepare("DELETE FROM page_blocks WHERE page_id = ?").run(id);
  db.prepare("DELETE FROM pages WHERE id = ?").run(id);
}

export function togglePageVisibility(id: number) {
  initDB();

  const page = getPageById(id);

  if (!page) return;

  db.prepare("UPDATE pages SET visible = ? WHERE id = ?").run(
    page.visible ? 0 : 1,
    id
  );
}

export function movePage(id: number, direction: "up" | "down") {
  initDB();

  const pages = getPages(true);
  const index = pages.findIndex((page) => page.id === id);

  if (index === -1) return;
  if (direction === "up" && index === 0) return;
  if (direction === "down" && index === pages.length - 1) return;

  const swapIndex = direction === "up" ? index - 1 : index + 1;
  const current = pages[index];
  const other = pages[swapIndex];

  db.prepare("UPDATE pages SET sort_order = ? WHERE id = ?").run(
    other.sort_order,
    current.id
  );

  db.prepare("UPDATE pages SET sort_order = ? WHERE id = ?").run(
    current.sort_order,
    other.id
  );
}

export function getPageBlocks(pageId: number): PageBlock[] {
  initDB();

  return db
    .prepare("SELECT * FROM page_blocks WHERE page_id = ? ORDER BY sort_order ASC, id ASC")
    .all(pageId) as PageBlock[];
}

export function addPageBlock(pageId: number, content: string) {
  initDB();

  const maxOrder = db
    .prepare(
      "SELECT COALESCE(MAX(sort_order), -1) as max_order FROM page_blocks WHERE page_id = ?"
    )
    .get(pageId) as { max_order: number };

  db.prepare(`
    INSERT INTO page_blocks (page_id, content, sort_order)
    VALUES (?, ?, ?)
  `).run(pageId, content, maxOrder.max_order + 1);
}

export function editPageBlock(blockId: number, content: string) {
  initDB();

  db.prepare("UPDATE page_blocks SET content = ? WHERE id = ?").run(
    content,
    blockId
  );
}

export function deletePageBlock(blockId: number) {
  initDB();

  db.prepare("DELETE FROM page_blocks WHERE id = ?").run(blockId);
}

export function movePageBlock(blockId: number, direction: "up" | "down") {
  initDB();

  const block = db
    .prepare("SELECT * FROM page_blocks WHERE id = ?")
    .get(blockId) as PageBlock | undefined;

  if (!block) return;

  const blocks = getPageBlocks(block.page_id);
  const index = blocks.findIndex((item) => item.id === blockId);

  if (index === -1) return;
  if (direction === "up" && index === 0) return;
  if (direction === "down" && index === blocks.length - 1) return;

  const swapIndex = direction === "up" ? index - 1 : index + 1;
  const current = blocks[index];
  const other = blocks[swapIndex];

  db.prepare("UPDATE page_blocks SET sort_order = ? WHERE id = ?").run(
    other.sort_order,
    current.id
  );

  db.prepare("UPDATE page_blocks SET sort_order = ? WHERE id = ?").run(
    current.sort_order,
    other.id
  );
}

export function getProjects(): Project[] {
  initDB();

  return db
    .prepare("SELECT * FROM projects ORDER BY id DESC")
    .all() as Project[];
}

export function addProject(name: string, link1?: string, link2?: string) {
  initDB();

  db.prepare(`
    INSERT INTO projects (name, link1, link2)
    VALUES (?, ?, ?)
  `).run(name, link1 || null, link2 || null);
}

export function editProject(
  id: number,
  name: string,
  link1?: string,
  link2?: string
) {
  initDB();

  db.prepare(`
    UPDATE projects
    SET name = ?, link1 = ?, link2 = ?
    WHERE id = ?
  `).run(name, link1 || null, link2 || null, id);
}

export function deleteProject(id: number) {
  initDB();

  db.prepare("DELETE FROM projects WHERE id = ?").run(id);
}