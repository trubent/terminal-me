import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";
import {
  addPage,
  addPageBlock,
  addProject,
  deletePage,
  deletePageBlock,
  deleteProject,
  editPageBlock,
  editProject,
  getPageBlocks,
  getPageById,
  getPages,
  getProjects,
  getSettings,
  initDB,
  movePage,
  movePageBlock,
  renamePage,
  setSetting,
  SettingKey,
  togglePageVisibility
} from "./db";

const rl = readline.createInterface({ input, output });

function clear() {
  console.clear();
}

async function ask(question: string) {
  const answer = await rl.question(question);
  return answer.trim();
}

async function pause() {
  await rl.question("\nPress enter to continue...");
}

function title(text: string) {
  clear();
  console.log("====================================");
  console.log(text);
  console.log("====================================\n");
}

async function editProfile() {
  while (true) {
    const settings = getSettings();

    title("PROFILE SETTINGS");

    console.log(`1. Name: ${settings.name}`);
    console.log(`2. Title: ${settings.title}`);
    console.log(`3. Location: ${settings.location}`);
    console.log(`4. GitHub: ${settings.github}`);
    console.log(`5. Email: ${settings.email}`);
    console.log("q. Back");

    const choice = await ask("\nChoose: ");

    const map: Record<string, SettingKey> = {
      "1": "name",
      "2": "title",
      "3": "location",
      "4": "github",
      "5": "email"
    };

    if (choice === "q") return;

    const key = map[choice];

    if (!key) continue;

    const value = await ask(`New ${key}: `);

    if (value) {
      setSetting(key, value);
    }
  }
}

async function editStyle() {
  while (true) {
    const settings = getSettings();

    title("STYLE SETTINGS");

    console.log(`1. Main color: ${settings.main_color}`);
    console.log(`2. Donut color: ${settings.donut_color}`);
    console.log(`3. Menu color: ${settings.menu_color}`);
    console.log(`4. Animation speed ms: ${settings.animation_speed}`);
    console.log("");
    console.log("Colors you can use: cyan, green, yellow, blue, red, magenta, white, gray");
    console.log("q. Back");

    const choice = await ask("\nChoose: ");

    const map: Record<string, SettingKey> = {
      "1": "main_color",
      "2": "donut_color",
      "3": "menu_color",
      "4": "animation_speed"
    };

    if (choice === "q") return;

    const key = map[choice];

    if (!key) continue;

    const value = await ask(`New ${key}: `);

    if (value) {
      setSetting(key, value);
    }
  }
}

function printPages() {
  const pages = getPages(true);

  if (pages.length === 0) {
    console.log("No pages.");
    return;
  }

  for (const page of pages) {
    console.log(
      `${page.id}. ${page.title} | order: ${page.sort_order} | ${
        page.visible ? "visible" : "hidden"
      }`
    );
  }
}

async function editPageBlocks(pageId: number) {
  const page = getPageById(pageId);

  if (!page) {
    console.log("Page not found.");
    await pause();
    return;
  }

  while (true) {
    title(`EDIT PAGE CONTENT: ${page.title}`);

    const blocks = getPageBlocks(pageId);

    if (blocks.length === 0) {
      console.log("No text blocks.");
    } else {
      for (const block of blocks) {
        console.log(`${block.id}. ${block.content}`);
      }
    }

    console.log("");
    console.log("a. Add text block");
    console.log("e. Edit text block");
    console.log("d. Delete text block");
    console.log("u. Move block up");
    console.log("n. Move block down");
    console.log("q. Back");

    const choice = await ask("\nChoose: ");

    if (choice === "q") return;

    if (choice === "a") {
      const content = await ask("Text: ");

      if (content) {
        addPageBlock(pageId, content);
      }
    }

    if (choice === "e") {
      const id = Number(await ask("Block id: "));
      const content = await ask("New text: ");

      if (id && content) {
        editPageBlock(id, content);
      }
    }

    if (choice === "d") {
      const id = Number(await ask("Block id: "));

      if (id) {
        deletePageBlock(id);
      }
    }

    if (choice === "u") {
      const id = Number(await ask("Block id: "));

      if (id) {
        movePageBlock(id, "up");
      }
    }

    if (choice === "n") {
      const id = Number(await ask("Block id: "));

      if (id) {
        movePageBlock(id, "down");
      }
    }
  }
}

async function managePages() {
  while (true) {
    title("MANAGE PAGES");

    printPages();

    console.log("");
    console.log("a. Add page");
    console.log("r. Rename page");
    console.log("c. Edit page content");
    console.log("v. Hide/show page");
    console.log("u. Move page up");
    console.log("n. Move page down");
    console.log("d. Delete page");
    console.log("q. Back");

    const choice = await ask("\nChoose: ");

    if (choice === "q") return;

    if (choice === "a") {
      const title = await ask("Page title: ");

      if (title) {
        addPage(title);
      }
    }

    if (choice === "r") {
      const id = Number(await ask("Page id: "));
      const newTitle = await ask("New title: ");

      if (id && newTitle) {
        renamePage(id, newTitle);
      }
    }

    if (choice === "c") {
      const id = Number(await ask("Page id: "));

      if (id) {
        await editPageBlocks(id);
      }
    }

    if (choice === "v") {
      const id = Number(await ask("Page id: "));

      if (id) {
        togglePageVisibility(id);
      }
    }

    if (choice === "u") {
      const id = Number(await ask("Page id: "));

      if (id) {
        movePage(id, "up");
      }
    }

    if (choice === "n") {
      const id = Number(await ask("Page id: "));

      if (id) {
        movePage(id, "down");
      }
    }

    if (choice === "d") {
      const id = Number(await ask("Page id: "));
      const confirm = await ask("Delete this page? type yes: ");

      if (id && confirm === "yes") {
        deletePage(id);
      }
    }
  }
}

function printProjects() {
  const projects = getProjects();

  if (projects.length === 0) {
    console.log("No projects.");
    return;
  }

  for (const project of projects) {
    console.log(`${project.id}. ${project.name}`);
    if (project.link1) console.log(`   ${project.link1}`);
    if (project.link2) console.log(`   ${project.link2}`);
  }
}

async function manageProjects() {
  while (true) {
    title("MANAGE PROJECTS");

    printProjects();

    console.log("");
    console.log("a. Add project");
    console.log("e. Edit project");
    console.log("d. Delete project");
    console.log("q. Back");

    const choice = await ask("\nChoose: ");

    if (choice === "q") return;

    if (choice === "a") {
      const name = await ask("Project name: ");
      const link1 = await ask("Link 1: ");
      const link2 = await ask("Link 2: ");

      if (name) {
        addProject(name, link1, link2);
      }
    }

    if (choice === "e") {
      const id = Number(await ask("Project id: "));
      const name = await ask("New project name: ");
      const link1 = await ask("New link 1: ");
      const link2 = await ask("New link 2: ");

      if (id && name) {
        editProject(id, name, link1, link2);
      }
    }

    if (choice === "d") {
      const id = Number(await ask("Project id: "));
      const confirm = await ask("Delete this project? type yes: ");

      if (id && confirm === "yes") {
        deleteProject(id);
      }
    }
  }
}

async function main() {
  initDB();

  while (true) {
    title("RUBEN TERMINAL CV ADMIN");

    console.log("1. Edit profile");
    console.log("2. Manage pages");
    console.log("3. Manage projects");
    console.log("4. Edit style");
    console.log("q. Quit");

    const choice = await ask("\nChoose: ");

    if (choice === "1") await editProfile();
    if (choice === "2") await managePages();
    if (choice === "3") await manageProjects();
    if (choice === "4") await editStyle();

    if (choice === "q") {
      rl.close();
      process.exit(0);
    }
  }
}

main();
