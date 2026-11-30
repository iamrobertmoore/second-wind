import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadDevices } from "@second-wind/registry/load";
import { connect } from "./helpers.js";

type Session = Awaited<ReturnType<typeof connect>>;
let s: Session;
beforeAll(async () => {
  s = await connect();
});
afterAll(async () => {
  await s.close();
});

const PL225 = { make: "Pioneer", model: "PL-225" };
const withVolts = { rated_volts: { min: 220, max: 240 } };

describe("the server", () => {
  it("is named second-wind", () => {
    expect(s.client.getServerVersion()?.name).toBe("second-wind");
  });

  it("offers exactly the four tools", async () => {
    const { tools } = await s.client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(["check_fit", "cite_manual", "list_parts", "lookup_variant"]);
  });

  it("tells Kiro each field's type, meaning and whether it is required", async () => {
    const { tools } = await s.client.listTools();
    const checkFit = tools.find((t) => t.name === "check_fit")!;
    const schema = checkFit.inputSchema as {
      required?: string[];
      properties: Record<string, { type?: string; description?: string }>;
    };
    expect(schema.required).toEqual(["make", "model", "candidate"]);
    expect(schema.properties["type_code"]).toMatchObject({ type: "string" });
    expect(schema.properties["plate"]?.type).toBe("object");
    expect(schema.properties["make"]).toMatchObject({ type: "string" });
    expect(schema.properties["make"]?.description).toContain("Pioneer");
    expect(schema.properties["candidate"]?.type).toBe("object");
    const listParts = tools.find((t) => t.name === "list_parts")!.inputSchema as { required?: string[] };
    expect(listParts.required).toEqual(["make", "model"]);
  });
});

describe("lookup_variant", () => {
  it("returns type WB with its citation", async () => {
    const r = await s.call("lookup_variant", { ...PL225, type_code: "WB" });
    expect(r.data["status"]).toBe("found");
    expect(r.data["variant"].typeCode).toBe("WB");
    expect(r.data["variant"].supplyVolts).toEqual({ min: 220, max: 240 });
    expect(r.data["variant"].markets).toEqual(["United Kingdom"]);
    expect(r.data["variant"].citation).toMatchObject({ manual: "ARP1722", page: "2" });
    expect(JSON.parse(r.text)).toEqual(r.data);
  });

  it("finds the device and type whatever the case, spaces or hyphens", async () => {
    const r = await s.call("lookup_variant", { make: " pioneer", model: "pl225", type_code: "w b" });
    expect(r.data["status"]).toBe("found");
  });

  it("lists the known types when the type is not in the registry", async () => {
    const r = await s.call("lookup_variant", { ...PL225, type_code: "ZZ" });
    expect(r.isError).toBe(false);
    expect(r.data["status"]).toBe("type_not_in_registry");
    expect(r.data["known_types"].map((k: { type_code: string }) => k.type_code)).toEqual(["WEM", "WB", "RD"]);
    expect(r.data["known_types"][1].citation.manual).toBe("ARP1722");
    expect(r.data["message"]).toContain("WEM, WB, RD");
  });

  it("lists the known devices when the device is not in the registry", async () => {
    const r = await s.call("lookup_variant", { make: "Acme", model: "X1", type_code: "A" });
    expect(r.data["status"]).toBe("device_not_in_registry");
    expect(r.data["known_devices"]).toContain("Pioneer PL-225");
  });

  it("does not return a type that is not confirmed against its manual page", async () => {
    const r = await s.call("lookup_variant", { make: "Sony", model: "PS-LX56", type_code: "US and Canadian model" });
    expect(r.data["status"]).toBe("type_not_in_registry");
    expect(r.data["variant"]).toBeUndefined();
    expect(r.data["unverified_types"]).toEqual(["US and Canadian model"]);
    expect(r.data["known_types"]).toEqual([]);
  });
});

describe("list_parts", () => {
  it("lists the parts with citations and the safety-critical flag", async () => {
    const r = await s.call("list_parts", PL225);
    const parts = r.data["parts"] as { part_number: string; safety_critical: boolean; citation: { manual: string; page: string } }[];
    expect(parts.map((p) => p.part_number)).toEqual(["PEB1060", "PYY1047", "PDG1012"]);
    expect(parts.every((p) => p.citation.manual === "ARP1552" && p.citation.page === "6")).toBe(true);
    expect(parts.map((p) => p.safety_critical)).toEqual([false, false, true]);
  });

  it("says a safety-critical part needs a qualified technician", async () => {
    const r = await s.call("list_parts", { ...PL225, description: "power cord" });
    expect(r.data["parts"]).toHaveLength(1);
    expect(r.data["parts"][0].note).toContain("This repair needs a qualified technician.");
  });

  it("filters by description, ignoring case", async () => {
    const r = await s.call("list_parts", { ...PL225, description: "BELT" });
    expect(r.data["parts"].map((p: { part_number: string }) => p.part_number)).toEqual(["PEB1060"]);
  });

  it("lists every part when nothing matches the description", async () => {
    const r = await s.call("list_parts", { ...PL225, description: "stylus" });
    expect(r.data["status"]).toBe("no_match");
    expect(r.data["parts"]).toEqual([]);
    expect(r.data["all_parts"]).toHaveLength(3);
  });

  it("says so when the manual lists no part", async () => {
    const r = await s.call("list_parts", { make: "Sony", model: "PS-LX45P" });
    expect(r.data["parts"]).toEqual([]);
    expect(r.data["message"]).toContain("no parts list");
  });

  it("reports an unknown device", async () => {
    const r = await s.call("list_parts", { make: "Acme", model: "X1" });
    expect(r.data["status"]).toBe("device_not_in_registry");
  });
});

describe("check_fit", () => {
  it("rejects a generic 195 mm belt by the identity rule and cites ARP1552", async () => {
    const r = await s.call("check_fit", {
      ...PL225,
      type_code: "WB",
      candidate: { part: "belt", dimensions: [{ name: "length", value: 195 }] },
    });
    expect(r.data["status"]).toBe("checked");
    expect(r.data["verdict"].verdict).toBe("does_not_fit");
    expect(r.data["verdict"].variant.status).toBe("confirmed");
    const identity = r.data["verdict"].checks.find((c: { rule: string }) => c.rule === "identity");
    expect(identity.result).toBe("does_not_fit");
    expect(identity.citations[0]).toMatchObject({ manual: "ARP1552", page: "6", quote: "6 PEB1060 Belt" });
    expect(identity.summary).toContain("seller's statement");
    const dimension = r.data["verdict"].checks.find((c: { rule: string }) => c.rule === "dimension");
    expect(dimension.result).toBe("skipped");
  });

  it("fits a belt that claims PEB1060 and a 220 to 240 V rating", async () => {
    const r = await s.call("check_fit", {
      ...PL225,
      type_code: "WB",
      candidate: { part: "PEB1060", part_numbers: ["peb-1060"], ...withVolts },
    });
    expect(r.data["verdict"].verdict).toBe("fits");
    expect(r.data["verdict"].requiresTechnician).toBe(false);
    expect(r.data["part"]).toEqual({ part_number: "PEB1060", description: "Belt", safety_critical: false });
  });

  it("fits belt A with no voltage claim: the belt is mechanical, so voltage is skipped with its reason", async () => {
    const r = await s.call("check_fit", { ...PL225, type_code: "WB", candidate: { part: "belt", models: ["PL-225"] } });
    expect(r.data["verdict"].verdict).toBe("fits");
    const voltage = r.data["verdict"].checks.find((c: { rule: string }) => c.rule === "voltage");
    expect(voltage.result).toBe("skipped");
    expect(voltage.summary).toBe("mechanical part: no electrical rating");
  });

  it("is unknown, not fits, when an electrical part's listing gives no voltage", async () => {
    const r = await s.call("check_fit", {
      ...PL225,
      type_code: "WB",
      candidate: { part: "PYY1047", part_numbers: ["PYY1047"] },
    });
    expect(r.data["verdict"].verdict).toBe("unknown");
    expect(r.data["part"].part_number).toBe("PYY1047");
  });

  it("keeps the voltage check on the mains cord even when the listing calls it mechanical", async () => {
    const r = await s.call("check_fit", {
      ...PL225,
      type_code: "WB",
      candidate: { part: "PDG1012", kind: "mechanical", part_numbers: ["PDG1012"] },
    });
    const voltage = r.data["verdict"].checks.find((c: { rule: string }) => c.rule === "voltage");
    expect(voltage.result).toBe("unknown");
    expect(r.data["verdict"].verdict).toBe("unknown");
  });

  it("is never fits when the type code is not in the variant table", async () => {
    const r = await s.call("check_fit", {
      ...PL225,
      type_code: "ZZ",
      candidate: { part: "belt", models: ["PL-225"], ...withVolts },
    });
    expect(r.isError).toBe(false);
    expect(r.data["verdict"].verdict).toBe("unknown");
    expect(r.data["known_types"]).toEqual(["WEM", "WB", "RD"]);
    expect(r.data["notes"].join(" ")).toContain("WEM, WB, RD");
  });

  it("asks for a qualified technician when the part is the mains cord", async () => {
    const r = await s.call("check_fit", {
      ...PL225,
      type_code: "WB",
      candidate: { part: "PDG1012", part_numbers: ["PDG1012"], ...withVolts },
    });
    expect(r.data["verdict"].requiresTechnician).toBe(true);
    expect(r.data["notes"].join(" ")).toContain("This repair needs a qualified technician.");
  });

  it("does not fit a Sony PS-LX45P for a standalone revival", async () => {
    const r = await s.call("check_fit", {
      make: "Sony",
      model: "PS-LX45P",
      type_code: "none",
      candidate: { models: ["PS-LX45P"] },
    });
    expect(r.data["verdict"].verdict).toBe("does_not_fit");
    const source = r.data["verdict"].checks.find((c: { rule: string }) => c.rule === "supply_source");
    expect(source.citations[0].quote).toContain("HST-D3");
  });

  it("asks which part when candidate.part is missing, and lists the parts", async () => {
    const r = await s.call("check_fit", { ...PL225, type_code: "WB", candidate: { models: ["PL-225"] } });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("Say which part");
    expect(r.text).toContain("PEB1060 (Belt)");
  });

  it("refuses a part the manual does not list", async () => {
    const r = await s.call("check_fit", { ...PL225, type_code: "WB", candidate: { part: "stylus" } });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('"stylus" is not a part in the manual');
  });

  it("refuses to guess when the part could be more than one", async () => {
    const devices = [...loadDevices().values()];
    const pl225 = structuredClone(devices.find((d) => d.model === "PL-225")!);
    pl225.parts.push({ ...pl225.parts[0]!, partNumber: "PEB9999" });
    const two = await connect([pl225]);
    const r = await two.call("check_fit", { ...PL225, type_code: "WB", candidate: { part: "belt" } });
    await two.close();
    expect(r.isError).toBe(true);
    expect(r.text).toContain("could mean more than one part");
    expect(r.text).toContain("PEB1060 (Belt)");
    expect(r.text).toContain("PEB9999 (Belt)");
  });

  it("reports an unknown device without a verdict", async () => {
    const r = await s.call("check_fit", { make: "Acme", model: "X1", type_code: "A", candidate: {} });
    expect(r.data["status"]).toBe("device_not_in_registry");
    expect(r.data["verdict"]).toBeUndefined();
  });
});

describe("cite_manual", () => {
  it("cites the variant table", async () => {
    const r = await s.call("cite_manual", { ...PL225, topic: "Variant Table" });
    expect(r.data["status"]).toBe("found");
    expect(r.data["citations"].map((c: { page: string; manual: string }) => `${c.manual} ${c.page}`)).toEqual([
      "ARP1722 2",
      "ARP1722 2",
      "ARP1722 2",
    ]);
    expect(r.data["citations"][1].about).toContain("WB");
    expect(r.data["citations"][1].url).toContain("https://");
  });

  it("cites the parts list", async () => {
    const r = await s.call("cite_manual", { ...PL225, topic: "parts list" });
    expect(r.data["citations"]).toHaveLength(3);
    expect(r.data["citations"][0]).toMatchObject({ manual: "ARP1552", page: "6" });
  });

  it("cites the belt for belt fitting", async () => {
    const r = await s.call("cite_manual", { ...PL225, topic: "belt fitting" });
    expect(r.data["status"]).toBe("found");
    expect(r.data["citations"]).toHaveLength(1);
    expect(r.data["citations"][0]).toMatchObject({ manual: "ARP1552", page: "6", quote: "6 PEB1060 Belt" });
    expect(r.data["citations"][0].section).toContain("item 6");
  });

  it("gives the manual's eight steps for attaching the platter belt, with page 3", async () => {
    const r = await s.call("cite_manual", { ...PL225, topic: "attaching platter belt" });
    expect(r.data["status"]).toBe("found");
    const [p] = r.data["procedures"];
    expect(p.name).toBe("attaching platter belt");
    expect(p.steps).toHaveLength(8);
    expect(p.steps[0]).toEqual({ number: 1, text: "Pull dust cover up and off of rear hinges." });
    expect(p.steps[7].text).toBe("Place platter mat on platter.");
    expect(p.citation).toMatchObject({
      manual: "PL-225 operating instructions",
      page: "3",
      url: "https://www.manualslib.com/manual/1861664/Pioneer-Pl-225.html?page=3",
    });
  });

  it("gives the same steps when asked about the belt, and none for a device without procedures", async () => {
    const r = await s.call("cite_manual", { ...PL225, topic: "belt" });
    expect(r.data["procedures"]).toHaveLength(1);
    expect(r.data["citations"]).toHaveLength(1);
    const sony = await s.call("cite_manual", { make: "Sony", model: "PS-LX45P", topic: "supply source" });
    expect(sony.data["procedures"]).toBeUndefined();
  });

  it("cites the supply source", async () => {
    const r = await s.call("cite_manual", { make: "Sony", model: "PS-LX45P", topic: "supply source" });
    expect(r.data["citations"][0].quote).toContain("HST-D3");
  });

  it("lists what it can cite when the topic is not in the registry", async () => {
    const r = await s.call("cite_manual", { ...PL225, topic: "tonearm adjustment" });
    expect(r.data["status"]).toBe("topic_not_in_registry");
    expect(r.data["topics"]).toContain("variant table");
    expect(r.data["citations"]).toBeUndefined();
  });

  it("cites nothing for a device with only unconfirmed facts", async () => {
    const r = await s.call("cite_manual", { make: "Sony", model: "PS-LX56", topic: "variant table" });
    expect(r.data["status"]).toBe("topic_not_in_registry");
    expect(r.data["topics"]).toEqual([]);
  });
});

describe("input errors", () => {
  const plain = (text: string) => {
    expect(text).not.toMatch(/zod|undefined|payload|expected|invalid_type|MCP error|Input validation|\bat [a-z_.]+$/i);
  };

  it("asks for the make when it is blank", async () => {
    const r = await s.call("lookup_variant", { make: "   ", model: "PL-225", type_code: "WB" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("Say which make the device is, for example Pioneer.");
    plain(r.text);
  });

  it("asks for the model when it is missing", async () => {
    const r = await s.call("list_parts", { make: "Pioneer" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("Say which model the device is, for example PL-225.");
    plain(r.text);
  });

  it("asks for the type letters when the type code is not text", async () => {
    const r = await s.call("check_fit", { ...PL225, type_code: 5, candidate: {} });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("Give the type letters printed on the rating plate");
    plain(r.text);
  });

  it("asks for the type letters or the plate when neither is given", async () => {
    for (const tool of ["check_fit", "lookup_variant"]) {
      const r = await s.call(tool, { ...PL225, candidate: { part: "belt" } });
      expect(r.isError, tool).toBe(true);
      expect(r.text, tool).toContain("type_code");
      expect(r.text, tool).toContain("plate");
      plain(r.text);
    }
  });

  it("explains a plate range that is the wrong way round", async () => {
    const r = await s.call("lookup_variant", { ...PL225, plate: { supply_volts: { min: 240, max: 220 } } });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("wrong way round");
    plain(r.text);
  });

  it("asks for a topic when it is blank", async () => {
    const r = await s.call("cite_manual", { ...PL225, topic: "" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("Say what you want the manual page for");
  });

  it("explains a voltage range that is the wrong way round", async () => {
    const r = await s.call("check_fit", {
      ...PL225,
      type_code: "WB",
      candidate: { part: "belt", rated_volts: { min: 240, max: 220 } },
    });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("wrong way round");
    plain(r.text);
  });

  it("explains a measurement that is not a number", async () => {
    const r = await s.call("check_fit", {
      ...PL225,
      type_code: "WB",
      candidate: { part: "belt", dimensions: [{ name: "length", value: "long" }] },
    });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("The measurement must be a number.");
    plain(r.text);
  });

  it("returns the same answer when called twice", async () => {
    const args = { ...PL225, type_code: "WB", candidate: { part: "belt", models: ["PL-225"], ...withVolts } };
    expect((await s.call("check_fit", args)).data).toEqual((await s.call("check_fit", args)).data);
  });
});
