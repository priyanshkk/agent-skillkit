import { readdir, readFile, mkdir, writeFile, rm, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve, basename } from "node:path";
import { splitFrontmatter, stringifyFrontmatter } from "./frontmatter.js";

export const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_BODY_LINES = 500;

const TARGETS = {
  claude: (root, name) => join(root, ".claude", "skills", name, "SKILL.md"),
  agents: (root, name) => join(root, ".agents", "skills", name, "SKILL.md"),
  cursor: (root, name) => join(root, ".cursor", "rules", `${name}.mdc`),
};

export function targetPath({ target, root, name }) {
  const builder = TARGETS[target];
  if (!builder) {
    throw new Error(`unknown target "${target}" (expected: ${Object.keys(TARGETS).join(", ")})`);
  }
  return builder(resolve(root), name);
}

export async function loadSkills(skillsRoot) {
  const entries = await readdir(skillsRoot, { withFileTypes: true });
  const skills = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dir = join(skillsRoot, entry.name);
    const file = join(dir, "SKILL.md");
    if (!existsSync(file)) continue;
    const source = await readFile(file, "utf8");
    const { data, body, error } = splitFrontmatter(source);
    skills.push({
      dir,
      file,
      folder: entry.name,
      name: data.name || entry.name,
      data,
      body,
      error,
      lines: body.split("\n").length,
    });
  }

  return skills.sort((a, b) => a.name.localeCompare(b.name));
}

export function validateSkill(skill) {
  const errors = [];
  const warnings = [];

  if (skill.error) errors.push(skill.error);

  const { data, body, folder } = skill;

  if (!data.name) errors.push("frontmatter is missing `name`");
  else if (!KEBAB.test(data.name)) errors.push("`name` must be kebab-case (a-z, 0-9, single dashes)");
  else if (data.name !== folder) errors.push(`\`name\` (${data.name}) must match folder name (${folder})`);

  if (!data.description) {
    errors.push("frontmatter is missing `description`");
  } else if (data.description.length < 20) {
    errors.push("`description` is too short (min 20 characters, state the outcome)");
  } else if (data.description.length > 400) {
    errors.push("`description` is too long (max 400 characters)");
  }

  if (data.version && !/^\d+\.\d+\.\d+$/.test(data.version)) {
    errors.push("`version` must look like 1.0.0");
  }

  if (data.tags && !Array.isArray(data.tags)) {
    warnings.push("`tags` should be a list like [testing, ci]");
  }

  if (!/^#\s+\S/m.test(body)) errors.push("body needs a top-level `# Title` heading");

  const sections = body.match(/^##\s+\S/gm) || [];
  if (sections.length < 2) errors.push("body needs at least two `##` sections");

  if (skill.lines > MAX_BODY_LINES) {
    errors.push(`body has ${skill.lines} lines (max ${MAX_BODY_LINES}); move detail into references/`);
  }

  if (/\bTODO\b|\bTBD\b/.test(body)) errors.push("body still contains TODO/TBD placeholders");

  return { name: skill.name, ok: errors.length === 0, errors, warnings };
}

export async function installSkill({ skill, target, root = ".", dryRun = false, force = false }) {
  const destination = targetPath({ target, root, name: skill.name });
  const written = [];

  if (existsSync(destination) && !force) {
    return { destination, written, skipped: "exists (use --force to overwrite)" };
  }

  const content =
    target === "cursor"
      ? `${stringifyFrontmatter({ description: skill.data.description, globs: "", alwaysApply: false })}${skill.body}`
      : await readFile(skill.file, "utf8");

  if (dryRun) return { destination, written: [destination], dryRun: true };

  await mkdir(join(destination, ".."), { recursive: true });
  await writeFile(destination, content, "utf8");
  written.push(destination);
  return { destination, written };
}

export async function removeSkill({ target, root = ".", name }) {
  const destination = targetPath({ target, root, name });
  if (!existsSync(destination)) return { destination, removed: false };
  await rm(destination, { recursive: true, force: true });
  return { destination, removed: true };
}

export async function scaffoldSkill({ skillsRoot, name }) {
  if (!KEBAB.test(name)) throw new Error("skill name must be kebab-case");
  const dir = join(skillsRoot, name);
  if (existsSync(dir)) throw new Error(`skill "${name}" already exists`);
  await mkdir(dir, { recursive: true });

  const file = join(dir, "SKILL.md");
  const template = `${stringifyFrontmatter({
    name,
    description: `Use when the task needs ${name.replace(/-/g, " ")} and a repeatable, checkable workflow.`,
    version: "0.1.0",
    tags: ["draft"],
  })}# ${name.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}

## When to use

Describe the trigger in one sentence.

## Steps

1. First action.
2. Second action.

## Done when

- A concrete, verifiable result exists.
`;

  await writeFile(file, template, "utf8");
  return { dir, file };
}

export async function directorySize(dir) {
  let total = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) total += await directorySize(full);
    else total += (await stat(full)).size;
  }
  return total;
}

export function skillSummary(skill) {
  return {
    name: skill.name,
    description: skill.data.description || "",
    version: skill.data.version || "0.1.0",
    tags: skill.data.tags || [],
    folder: basename(skill.dir),
    lines: skill.lines,
  };
}
