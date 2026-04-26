import fs from "fs";
import Database from "better-sqlite3";

fs.mkdirSync("./data", { recursive: true });

const db = new Database("./data/portfolio.db");

export type Project = {
  id: number;
  name: string;
  link1: string | null;
  link2: string | null;
  created_at: string;
};

export function initDB() {
  db.prepare(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      link1 TEXT,
      link2 TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
}

export function getProjects(): Project[] {
  initDB();

  return db
    .prepare("SELECT * FROM projects ORDER BY id DESC")
    .all() as Project[];
}

export function addProject(name: string, link1?: string, link2?: string) {
  initDB();

  db.prepare(
    "INSERT INTO projects (name, link1, link2) VALUES (?, ?, ?)"
  ).run(name, link1 || null, link2 || null);
}

