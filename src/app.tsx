import React, { useEffect, useState } from "react";
import { Box, Text, useInput } from "ink";
import { getProjects } from "./db";

type Page = "home" | "creations" | "reflections" | "contact";

function makeDonut(A: number, B: number) {
  const width = 44;
  const height = 22;
  const output = Array(width * height).fill(" ");
  const zBuffer = Array(width * height).fill(0);
  const chars = ".,-~:;=!*#$@";

  for (let j = 0; j < 6.28; j += 0.07) {
    for (let i = 0; i < 6.28; i += 0.02) {
      const c = Math.sin(i);
      const d = Math.cos(j);
      const e = Math.sin(A);
      const f = Math.sin(j);
      const g = Math.cos(A);
      const h = d + 2;
      const D = 1 / (c * h * e + f * g + 5);
      const l = Math.cos(i);
      const m = Math.cos(B);
      const n = Math.sin(B);
      const t = c * h * g - f * e;

      const x = Math.floor(width / 2 + 30 * D * (l * h * m - t * n));
      const y = Math.floor(height / 2 + 15 * D * (l * h * n + t * m));
      const o = x + width * y;

      const N = Math.floor(
        8 * ((f * e - c * d * g) * m - c * d * e - f * g - l * d * n)
      );

      if (y >= 0 && y < height && x >= 0 && x < width && D > zBuffer[o]) {
        zBuffer[o] = D;
        output[o] = chars[N > 0 ? N : 0] || chars[0];
      }
    }
  }

  let result = "";

  for (let y = 0; y < height; y++) {
    result += output.slice(y * width, (y + 1) * width).join("") + "\n";
  }

  return result;
}

function Header() {
  return (
    <Box flexDirection="column">
      <Text bold color="cyan">
        RUBEN
      </Text>
      <Text color="gray">DevOps / Linux / Backend</Text>
    </Box>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [selected, setSelected] = useState(0);
  const [angle, setAngle] = useState({ A: 0, B: 0 });

  const items: Page[] = ["creations", "reflections", "contact"];
  const projects = getProjects();

  useEffect(() => {
    const interval = setInterval(() => {
      setAngle((prev) => ({
        A: prev.A + 0.07,
        B: prev.B + 0.03
      }));
    }, 50);

    return () => clearInterval(interval);
  }, []);

  useInput((input, key) => {
    if (input === "q") process.exit(0);

    if (key.leftArrow) {
      setSelected((prev) => (prev === 0 ? items.length - 1 : prev - 1));
    }

    if (key.rightArrow) {
      setSelected((prev) => (prev === items.length - 1 ? 0 : prev + 1));
    }

    if (key.return) {
      setPage(items[selected]);
    }

    if (input === "h") {
      setPage("home");
    }
  });

  return (
    <Box flexDirection="column" padding={1}>
      <Box>
        <Box width={48}>
          <Text color="cyan">{makeDonut(angle.A, angle.B)}</Text>
        </Box>

        <Box flexDirection="column" marginLeft={2} width={65}>
          <Header />

          <Box marginTop={2} flexDirection="column">
            {page === "home" && (
              <>
                <Text>
                  <Text color="cyan">I’m Ruben</Text> — DevOps-focused, based in
                  Yerevan.
                </Text>

                <Text></Text>

                <Text>
                  I don’t do things halfway. If I start something, I push it
                  until it actually meets my standards — not “good enough”.
                </Text>

                <Text></Text>

                <Text>
                  I like experimenting, breaking things, rebuilding them better,
                  and understanding systems from the inside.
                </Text>

                <Text></Text>

                <Text>
                  I keep working on my projects until they match what I had in
                  my head. If it’s not there yet, I’m not done.
                </Text>

                <Text></Text>

                <Text>
                  Most of what I do is around Linux, infrastructure, automation,
                  and backend systems.
                </Text>

                <Text></Text>

                <Text>This isn’t a polished product. It’s a playground.</Text>

                <Text></Text>

                <Text>Explore below ↓</Text>
              </>
            )}

            {page === "creations" && (
              <>
                <Text color="green">Creations</Text>

                {projects.length === 0 && <Text>No projects yet.</Text>}

                {projects.map((project) => (
                  <Box key={project.id} flexDirection="column" marginBottom={1}>
                    <Text>- {project.name}</Text>
                    {project.link1 && <Text color="cyan">  {project.link1}</Text>}
                    {project.link2 && <Text color="cyan">  {project.link2}</Text>}
                  </Box>
                ))}

                <Text></Text>
                <Text color="gray">Press h to go home</Text>
              </>
            )}

            {page === "reflections" && (
              <>
                <Text color="green">Reflections</Text>
                <Text>I like building things close to the system level.</Text>
                <Text></Text>
                <Text>Terminals, servers, infrastructure — real stuff.</Text>
                <Text></Text>
                <Text>The less abstraction, the more interesting it gets.</Text>
                <Text></Text>
                <Text color="gray">Press h to go home</Text>
              </>
            )}

            {page === "contact" && (
              <>
                <Text color="green">Contact</Text>
                <Text>GitHub: github.com/trubent</Text>
                <Text>Email: tadevosyruben@gmail.com</Text>
                <Text></Text>
                <Text color="gray">Press h to go home</Text>
              </>
            )}
          </Box>
        </Box>
      </Box>

      <Box marginTop={1}>
        <Text>
          ✦{" "}
          {items.map((item, index) => (
            <Text
              key={item}
              color={selected === index ? "cyan" : "white"}
              bold={selected === index}
            >
              {item.charAt(0).toUpperCase() + item.slice(1)}
              {index !== items.length - 1 ? "    " : ""}
            </Text>
          ))}
        </Text>
      </Box>

      <Box marginTop={1}>
        <Text color="gray">
          [← → to select · enter to open · h home · q quit]
        </Text>
      </Box>
    </Box>
  );
}
