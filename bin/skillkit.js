#!/usr/bin/env node
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import {
  loadSkills,
  validateSkill,
  installSkill,
  removeSkill,
  scaffoldSkill,
  skillSummary,
} from "../src/skills.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_SKILLS_ROOT = resolve(HERE, "..", "skills");

const USAGE = `skillkit — portable skill packs for coding agents

Usage:
  skillkit list [--json]
  skillkit validate [name...] [--json]
  skillkit info <name> [--json]
  skillkit install <name|--all> --to <claude|agents|cursor> [--root DIR] [--dry-run] [--force]
  skillkit remove <name> --to <claude|agents|cursor> [--root DIR]
  skillkit new <name> [--skills DIR]

Options:
  --skills DIR   where skills live (default: ./skills)
  --root DIR     project that receives the install (default: .)
  --json         machine-readable output
  --dry-run      show what install would write
  --force        overwrite an existing install
  --all          install every skill
  -h, --help     show this help
`;

function parseArgs(argv) {
  const flags = { json: false, dryRun: false, force: false, all: false };
  const positional = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") flags.json = true;
    else if (arg === "--dry-run") flags.dryRun = true;
    else if (arg === "--force") flags.force = true;
    else if (arg === "--all") flags.all = true;
    else if (arg === "-h" || arg === "--help") flags.help = true;
    else if (arg === "--to" || arg === "--root" || arg === "--skills") {
      const value = argv[i + 1];
      if (!value) throw new Error(`${arg} needs a value`);
      flags[arg.slice(2)] = value;
      i += 1;
    } else if (arg.startsWith("--")) {
      throw new Error(`unknown option ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  return { flags, positional };
}

function print(value) {
  process.stdout.write(`${value}\n`);
}

async function main() {
  const { flags, positional } = parseArgs(process.argv.slice(2));
  if (flags.help || positional.length === 0) {
    print(USAGE);
    return 0;
  }

  const command = positional[0];
  const skillsRoot = resolve(flags.skills || DEFAULT_SKILLS_ROOT);
  const root = resolve(flags.root || ".");

  if (command === "list") {
    const skills = await loadSkills(skillsRoot);
    const rows = skills.map(skillSummary);
    if (flags.json) return print(JSON.stringify(rows, null, 2)), 0;
    if (rows.length === 0) return print(`No skills found in ${skillsRoot}`), 0;
    const pad = Math.max(...rows.map((row) => row.name.length));
    for (const row of rows) {
      print(`${row.name.padEnd(pad)}  v${row.version}  ${row.description}`);
    }
    return 0;
  }

  if (command === "validate") {
    const skills = await loadSkills(skillsRoot);
    const wanted = positional.slice(1);
    const selected = wanted.length ? skills.filter((s) => wanted.includes(s.name)) : skills;
    if (selected.length === 0) {
      print(`No matching skills in ${skillsRoot}`);
      return 1;
    }
    const results = selected.map(validateSkill);
    if (flags.json) print(JSON.stringify(results, null, 2));
    else {
      for (const result of results) {
        const mark = result.ok ? "ok  " : "FAIL";
        print(`${mark} ${result.name}`);
        for (const error of result.errors) print(`     error: ${error}`);
        for (const warning of result.warnings) print(`     warn:  ${warning}`);
      }
      const failed = results.filter((r) => !r.ok).length;
      print(`\n${results.length - failed}/${results.length} skills valid`);
    }
    return results.some((r) => !r.ok) ? 1 : 0;
  }

  if (command === "info") {
    const name = positional[1];
    if (!name) throw new Error("info needs a skill name");
    const skills = await loadSkills(skillsRoot);
    const skill = skills.find((s) => s.name === name);
    if (!skill) throw new Error(`skill "${name}" not found`);
    if (flags.json) return print(JSON.stringify(skillSummary(skill), null, 2)), 0;
    print(`${skill.name} (v${skill.data.version || "0.1.0"})`);
    print(skill.data.description);
    print(`\nfile: ${skill.file}`);
    print(`lines: ${skill.lines}`);
    if (skill.data.tags?.length) print(`tags: ${skill.data.tags.join(", ")}`);
    return 0;
  }

  if (command === "install") {
    if (!flags.to) throw new Error("install needs --to <claude|agents|cursor>");
    const skills = await loadSkills(skillsRoot);
    const names = flags.all ? skills.map((s) => s.name) : positional.slice(1);
    if (names.length === 0) throw new Error("install needs a skill name or --all");

    let failed = 0;
    for (const name of names) {
      const skill = skills.find((s) => s.name === name);
      if (!skill) {
        print(`FAIL ${name}: not found`);
        failed += 1;
        continue;
      }
      const check = validateSkill(skill);
      if (!check.ok) {
        print(`FAIL ${name}: ${check.errors.join("; ")}`);
        failed += 1;
        continue;
      }
      const result = await installSkill({
        skill,
        target: flags.to,
        root,
        dryRun: flags.dryRun,
        force: flags.force,
      });
      if (result.skipped) print(`skip ${name}: ${result.skipped}`);
      else print(`${flags.dryRun ? "would write" : "installed"} ${result.destination}`);
    }
    return failed ? 1 : 0;
  }

  if (command === "remove") {
    if (!flags.to) throw new Error("remove needs --to <claude|agents|cursor>");
    const name = positional[1];
    if (!name) throw new Error("remove needs a skill name");
    const result = await removeSkill({ target: flags.to, root, name });
    print(result.removed ? `removed ${result.destination}` : `nothing at ${result.destination}`);
    return 0;
  }

  if (command === "new") {
    const name = positional[1];
    if (!name) throw new Error("new needs a skill name");
    const dir = flags.skills ? skillsRoot : join(process.cwd(), "skills");
    const result = await scaffoldSkill({ skillsRoot: dir, name });
    print(`created ${result.file}`);
    return 0;
  }

  throw new Error(`unknown command "${command}"`);
}

main()
  .then((code) => process.exit(code ?? 0))
  .catch((error) => {
    process.stderr.write(`skillkit: ${error.message}\n\n${USAGE}`);
    process.exit(1);
  });
