import { readFileSync, readdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";

const power = join(dirname(fileURLToPath(import.meta.url)), "..");
const json = (file: string) => JSON.parse(readFileSync(join(power, file), "utf8"));
const SKILLS = ["identify-variant", "check-fit", "write-repair-spec", "add-device-family"];

describe("plugin.json", () => {
  const manifest = json("plugin.json");

  it("is valid against the local plugin schema", () => {
    const ajv = new Ajv2020({ allErrors: true });
    const validate = ajv.compile(json("schema/plugin.schema.json"));
    const ok = validate(manifest);
    expect(validate.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
  });

  it("points $schema at the Agent Plugins 1.0.0 schema and is named second-wind", () => {
    expect(manifest.$schema).toBe("https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
    expect(manifest.name).toBe("second-wind");
    expect(manifest.license).toBe("MIT");
  });

  it("uses the words owners use as keywords", () => {
    for (const word of ["will this part fit", "rating plate", "service manual", "replacement belt", "spares or repairs", "old turntable"]) {
      expect(manifest.keywords).toContain(word);
    }
  });

  it("rejects a manifest with no name", () => {
    const ajv = new Ajv2020();
    const validate = ajv.compile(json("schema/plugin.schema.json"));
    const rest: Record<string, unknown> = { ...manifest };
    delete rest["name"];
    expect(validate(rest)).toBe(false);
  });
});

describe("skills", () => {
  it("has exactly the four skills", () => {
    expect(readdirSync(join(power, "skills")).sort()).toEqual([...SKILLS].sort());
  });

  for (const skill of SKILLS) {
    it(`${skill} has name and description front matter, and the name matches its folder`, () => {
      const text = readFileSync(join(power, "skills", skill, "SKILL.md"), "utf8");
      const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
      expect(match, "front matter").not.toBeNull();
      const front = match![1]!;
      expect(front).toMatch(new RegExp(`^name: ${skill}$`, "m"));
      expect(front).toMatch(/^description: \S.{20,}$/m);
    });
  }
});

describe("mcp.json", () => {
  it("starts the second-wind server without a machine path", () => {
    const server = json("mcp.json").mcpServers["second-wind"];
    expect(server).toBeDefined();
    const everything = [server.command, ...server.args];
    expect(everything.join(" ")).toContain("packages/mcp/dist/index.js");
    for (const part of everything) expect(isAbsolute(part)).toBe(false);
    expect(everything.join(" ")).not.toMatch(/\/Users\/|\/home\/|[A-Z]:\\/);
  });
});
