import React, { useEffect, useState } from "react";
import { Box, Text, useInput } from "ink";
import {
  getPageBlocks,
  getPages,
  getProjects,
  getSettings,
  Page
} from "./db";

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

export default function App() {
  const settings = getSettings();
  const pages = getPages(false);
  const projects = getProjects();

  const [selected, setSelected] = useState(0);
  const [currentPageId, setCurrentPageId] = useState<number>(
    pages[0]?.id || 0
  );
  const [angle, setAngle] = useState({ A: 0, B: 0 });

  const speed = Number(settings.animation_speed || 50);
  const currentPage = pages.find((page) => page.id === currentPageId) || pages[0];
  const blocks = currentPage ? getPageBlocks(currentPage.id) : [];

  useEffect(() => {
    const interval = setInterval(() => {
      setAngle((prev) => ({
        A: prev.A + 0.07,
        B: prev.B + 0.03
      }));
    }, Number.isFinite(speed) && speed > 0 ? speed : 50);

    return () => clearInterval(interval);
  }, [speed]);

  useInput((input, key) => {
    if (input === "q") process.exit(0);

    if (pages.length === 0) return;

    if (key.leftArrow) {
      setSelected((prev) => (prev === 0 ? pages.length - 1 : prev - 1));
    }

    if (key.rightArrow) {
      setSelected((prev) => (prev === pages.length - 1 ? 0 : prev + 1));
    }

    if (key.return) {
      setCurrentPageId(pages[selected].id);
    }

    if (input === "h") {
      setSelected(0);
      setCurrentPageId(pages[0].id);
    }
  });

  if (pages.length === 0) {
    return (
      <Box padding={1}>
        <Text color="red">No visible pages. Open admin and add/enable a page.</Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" padding={1}>
      <Box>
        <Box width={48}>
          <Text color={settings.donut_color as any}>
            {makeDonut(angle.A, angle.B)}
          </Text>
        </Box>

        <Box flexDirection="column" marginLeft={2} width={70}>
          <Box flexDirection="column">
            <Text bold color={settings.main_color as any}>
              {settings.name.toUpperCase()}
            </Text>
            <Text color="gray">{settings.title}</Text>
            <Text color="gray">{settings.location}</Text>
          </Box>

          <Box marginTop={2} flexDirection="column">
            {currentPage && (
              <>
                <Text color="green">{currentPage.title}</Text>
                <Text></Text>

                {blocks.map((block) => (
                  <Box key={block.id} marginBottom={1}>
                    <Text>{block.content}</Text>
                  </Box>
                ))}

                {currentPage.title.toLowerCase() === "creations" && (
                  <>
                    <Text></Text>
                    {projects.length === 0 && <Text>No projects yet.</Text>}

                    {projects.map((project) => (
                      <Box
                        key={project.id}
                        flexDirection="column"
                        marginBottom={1}
                      >
                        <Text>- {project.name}</Text>
                        {project.link1 && (
                          <Text color={settings.main_color as any}>
                            {"  "}
                            {project.link1}
                          </Text>
                        )}
                        {project.link2 && (
                          <Text color={settings.main_color as any}>
                            {"  "}
                            {project.link2}
                          </Text>
                        )}
                      </Box>
                    ))}
                  </>
                )}

                {currentPage.title.toLowerCase() === "contact" && (
                  <>
                    <Text></Text>
                    <Text>GitHub: github.com/{settings.github}</Text>
                    <Text>Email: {settings.email}</Text>
                  </>
                )}
              </>
            )}
          </Box>
        </Box>
      </Box>

      <Box marginTop={1}>
        <Text>
          ✦{" "}
          {pages.map((page: Page, index: number) => (
            <Text
              key={page.id}
              color={selected === index ? (settings.menu_color as any) : "white"}
              bold={selected === index}
            >
              {page.title}
              {index !== pages.length - 1 ? "    " : ""}
            </Text>
          ))}
        </Text>
      </Box>

      <Box marginTop={1}>
        <Text color="gray">[← → to select · enter to open · h home · q quit]</Text>
      </Box>
    </Box>
  );
}