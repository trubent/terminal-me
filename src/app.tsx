import fs from "fs";
import path from "path";
import React, { memo, useEffect, useMemo, useState } from "react";
import { Box, Text, useInput } from "ink";
import {
  getPageBlocks,
  getPages,
  getProjects,
  getSettings,
  Page
} from "./db";

const ANIMATION_WIDTH = 70;
const INFO_WIDTH = 68;
const ANIMATION_COLOR = "white";

const hiddenPageTitles = new Set(["reflections"]);

const hiddenBlockTexts = [
  "You can reach me through GitHub or email.",
  "Projects can be added, edited, and deleted from the admin panel.",
  "This page shows my projects from the database."
];

const homeText =
  "My personal terminal portfolio — projects, experiments, and things I build because I want them to exist.";

function loadAsciiFrames() {
  const framesDir = path.join(process.cwd(), "animations", "ascii");

  if (!fs.existsSync(framesDir)) {
    return [
      [
        "                                                                      ",
        "                  ASCII FRAMES NOT FOUND                              ",
        "                                                                      ",
        "                  run: npm run frames                                 ",
        "                                                                      "
      ].join("\n")
    ];
  }

  const files = fs
    .readdirSync(framesDir)
    .filter((file) => file.endsWith(".txt"))
    .sort();

  if (files.length === 0) {
    return [
      [
        "                                                                      ",
        "                  NO ASCII FRAMES                                     ",
        "                                                                      ",
        "                  run: npm run frames                                 ",
        "                                                                      "
      ].join("\n")
    ];
  }

  return files.map((file) =>
    fs.readFileSync(path.join(framesDir, file), "utf8")
  );
}

function fitLine(line: string, width: number) {
  const chars = [...line];

  if (chars.length > width) {
    return chars.slice(0, width).join("");
  }

  return line + " ".repeat(width - chars.length);
}

function preprocessFrame(frame: string) {
  return frame
    .split("\n")
    .map((line) => fitLine(line, ANIMATION_WIDTH))
    .join("\n");
}

const AnimatedAscii = memo(function AnimatedAscii({
  frame
}: {
  frame: string;
}) {
  return (
    <Box width={ANIMATION_WIDTH} flexShrink={0}>
      <Text color={ANIMATION_COLOR}>{frame}</Text>
    </Box>
  );
});

function shouldHideBlock(content: string) {
  return hiddenBlockTexts.some((text) =>
    content.trim().toLowerCase().includes(text.toLowerCase())
  );
}

export default function App() {
  const settings = getSettings();

  const pages = getPages(false).filter(
    (page) => !hiddenPageTitles.has(page.title.toLowerCase())
  );

  const projects = getProjects();

  const frames = useMemo(
    () => loadAsciiFrames().map(preprocessFrame),
    []
  );

  const [selected, setSelected] = useState(0);

  const [currentPageId, setCurrentPageId] = useState<number>(
    pages[0]?.id || 0
  );

  const [frameIndex, setFrameIndex] = useState(0);

  const speed = Math.max(
    120,
    Number(settings.animation_speed || 140)
  );

  const currentPage =
    pages.find((page) => page.id === currentPageId) || pages[0];

  const blocks = currentPage
    ? getPageBlocks(currentPage.id).filter(
        (block) => !shouldHideBlock(block.content)
      )
    : [];

  const isHome = currentPage?.title.toLowerCase() === "home";

  useEffect(() => {
    const interval = setInterval(() => {
      setFrameIndex((prev) => {
        if (prev >= frames.length - 1) {
          return 0;
        }

        return prev + 1;
      });
    }, speed);

    return () => clearInterval(interval);
  }, [speed, frames.length]);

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
        <Text color="red">
          No visible pages. Open admin and add/enable a page.
        </Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" padding={1}>
      <Box flexDirection="row" width={ANIMATION_WIDTH + INFO_WIDTH + 4}>
        <AnimatedAscii frame={frames[frameIndex]} />

        <Box
          flexDirection="column"
          marginLeft={4}
          width={INFO_WIDTH}
          flexShrink={0}
        >
          <Box flexDirection="column">
            <Text bold color={settings.main_color as any}>
              {settings.name.toUpperCase()}
            </Text>

            <Text color="gray">
              future yaml developer
            </Text>
          </Box>

          <Box marginTop={2} flexDirection="column">
            {currentPage && (
              <>
                <Text color="green">
                  {currentPage.title}
                </Text>

                <Text></Text>

                {isHome ? (
                  <Box marginBottom={1} width={INFO_WIDTH}>
                    <Text wrap="wrap">
                      {homeText}
                    </Text>
                  </Box>
                ) : (
                  <>
                    {blocks.map((block) => (
                      <Box
                        key={block.id}
                        marginBottom={1}
                        width={INFO_WIDTH}
                      >
                        <Text wrap="wrap">
                          {block.content}
                        </Text>
                      </Box>
                    ))}
                  </>
                )}

                {currentPage.title.toLowerCase() === "creations" && (
                  <>
                    <Text></Text>

                    {projects.length === 0 && (
                      <Text>No projects yet.</Text>
                    )}

                    {projects.map((project) => (
                      <Box
                        key={project.id}
                        flexDirection="column"
                        marginBottom={1}
                        width={INFO_WIDTH}
                      >
                        <Text>
                          - {project.name}
                        </Text>

                        {project.link1 && (
                          <Text
                            color={settings.main_color as any}
                            wrap="truncate"
                          >
                            {"  "}
                            {project.link1}
                          </Text>
                        )}

                        {project.link2 && (
                          <Text
                            color={settings.main_color as any}
                            wrap="truncate"
                          >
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

                    <Text>
                      GitHub: github.com/{settings.github}
                    </Text>

                    <Text>
                      Email: {settings.email}
                    </Text>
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
              color={
                selected === index
                  ? (settings.menu_color as any)
                  : "white"
              }
              bold={selected === index}
            >
              {page.title}
              {index !== pages.length - 1 ? "    " : ""}
            </Text>
          ))}
        </Text>
      </Box>

      <Box marginTop={1}>
        <Text color="gray">
          [← → select · enter open · h home · q quit]
        </Text>
      </Box>
    </Box>
  );
}