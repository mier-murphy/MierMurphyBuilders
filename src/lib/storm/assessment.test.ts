import { describe, it, expect } from "vitest";
import { categorize, toggleOption, isValidZip, type Answers } from "./assessment";

const base: Answers = { sources: ["Other"], when: "More than a week ago", areas: ["Garage"], signs: ["No visible signs"], safety: ["None noticed"], zip: "91360" };

describe("storm assessment", () => {
  it("safety hazards override everything", () => {
    expect(categorize({ ...base, sources: ["Floodwater"], signs: ["Standing water"], safety: ["Gas odor"] })).toBe("Immediate Safety Concern");
  });
  it("floodwater → prompt assessment", () => {
    expect(categorize({ ...base, sources: ["Floodwater"] })).toBe("Prompt Professional Assessment Recommended");
  });
  it("musty odor → hidden moisture", () => {
    expect(categorize({ ...base, signs: ["Musty odor"] })).toBe("Potential Hidden Moisture Concern");
  });
  it("no signs → document and evaluate", () => {
    expect(categorize(base)).toBe("Document and Arrange Evaluation");
  });
  it("'No visible signs' is mutually exclusive", () => {
    expect(toggleOption("signs", ["Damp walls"], "No visible signs")).toEqual(["No visible signs"]);
    expect(toggleOption("signs", ["No visible signs"], "Damp walls")).toEqual(["Damp walls"]);
  });
  it("validates five-digit ZIPs", () => {
    expect(isValidZip("91360")).toBe(true);
    expect(isValidZip("9136")).toBe(false);
    expect(isValidZip("9136a")).toBe(false);
  });
});
