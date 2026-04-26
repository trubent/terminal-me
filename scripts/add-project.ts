import { addProject } from "../src/db";

const [name, link1, link2] = process.argv.slice(2);

if (!name) {
  console.log("Usage:");
  console.log('npm run add-project -- "Project name" "link1" "link2"');
  process.exit(1);
}

addProject(name, link1, link2);

console.log("Project added:");
console.log(name);
