import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { splitFrontmatter, stringifyFrontmatter } from "../src/frontmatter.js";
import {
  loadSkills,
  validateSkill,
  installSkill,
  scaffoldSkill,
  targetPath,
} from "../src/skills.js";

const SKILLS_ROOT = fileURLToPath(new URL("../skills", import.meta.url));

test("parses frontmatter keys, lists and quoted values", () => {
  const source = `---\nname: demo\ntags: [a, b]\ndescription: "quoted: value"\n---\n\n# Demo\n\n## One\n\n## Two\n`;
  const { data, body, error } = splitFrontmatter(source);
  assert.equal(error, null);
  assert.equal(data.name, "demo");
  assert.deepEqual(data.tags, ["a", "b"]);
  assert.equal(data.description, "quoted: value");
  assert.match(body, /^# Demo/);
});

test("reports a missing fence instead of guessing", () => {
  const { error } = splitFrontmatter("# No frontmatter\n");
  assert.match(error, /missing opening frontmatter fence/);
});

test("round-trips frontmatter through the writer", () => {
  const text = stringifyFrontmatter({ name: "x", tags: ["one", "two"] });
  const { data } = splitFrontmatter(`${text}# Title\n\n## A\n\n## B\n`);
  assert.equal(data.name, "x");
  assert.deepEqual(data.tags, ["one", "two"]);
});

test("every shipped skill passes validation", async () => {
  const skills = await loadSkills(SKILLS_ROOT);
  assert.ok(skills.length >= 5, `expected 5+ skills, found ${skills.length}`);
  for (const skill of skills) {
    const result = validateSkill(skill);
    assert.equal(result.ok, true, `${skill.name}: ${result.errors.join("; ")}`);
  }
});

test("validation catches name mismatch and thin description", async () => {
  const skills = await loadSkills(SKILLS_ROOT);
  const broken = { ...skills[0], folder: "different-folder", data: { ...skills[0].data, description: "too short" } };
  const result = validateSkill(broken);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes("must match folder name")));
  assert.ok(result.errors.some((e) => e.includes("too short")));
});

test("installs into claude target and respects dry-run", async () => {
  const root = await mkdtemp(join(tmpdir(), "skillkit-"));
  const [skill] = await loadSkills(SKILLS_ROOT);

  const dry = await installSkill({ skill, target: "claude", root, dryRun: true });
  assert.equal(dry.dryRun, true);
  assert.equal(existsSync(dry.destination), false);

  const real = await installSkill({ skill, target: "claude", root });
  assert.equal(real.written.length, 1);
  const text = await readFile(real.destination, "utf8");
  assert.match(text, new RegExp(`name: ${skill.name}`));
  assert.equal((await stat(real.destination)).isFile(), true);

  const again = await installSkill({ skill, target: "claude", root });
  assert.match(again.skipped, /exists/);
});

test("cursor target writes .mdc with description frontmatter", async () => {
  const root = await mkdtemp(join(tmpdir(), "skillkit-"));
  const [skill] = await loadSkills(SKILLS_ROOT);
  const result = await installSkill({ skill, target: "cursor", root });
  assert.match(result.destination, /\.cursor[\\/]rules[\\/].+\.mdc$/);
  const text = await readFile(result.destination, "utf8");
  assert.match(text, /^---\ndescription:/);
  assert.match(text, /alwaysApply: false/);
});

test("rejects unknown install targets", () => {
  assert.throws(() => targetPath({ target: "nope", root: ".", name: "x" }), /unknown target/);
});

test("scaffold creates a skill that validates", async () => {
  const root = await mkdtemp(join(tmpdir(), "skillkit-"));
  const { file } = await scaffoldSkill({ skillsRoot: root, name: "my-new-skill" });
  const [skill] = await loadSkills(root);
  assert.equal(validateSkill(skill).ok, true);
  assert.equal(file.endsWith("SKILL.md"), true);
});
