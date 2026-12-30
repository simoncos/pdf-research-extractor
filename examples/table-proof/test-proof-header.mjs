import test from "node:test";
import assert from "node:assert/strict";
import { proofHeader } from "./proof-header.mjs";

test("returns no suggestions for a blank header", () => {
  assert.deepEqual(proofHeader(["", " ", "\t\n"], [["Name", "Age"]]), []);
  assert.deepEqual(proofHeader([], [["Name", "Age"]]), []);
});

test("flags 1-based rows matching every nonempty header cell", () => {
  const header = ["Name", "Age", ""];
  const rows = [
    ["Name", "Age", "extra"],
    ["name", "AGE", ""],
    ["Name", "42", ""],
    ["Bob", "Age", ""],
  ];
  assert.deepEqual(proofHeader(header, rows), [1, 2]);
});

test("normalizes case and whitespace before comparing", () => {
  const header = ["Product  Name", "Price"];
  const rows = [
    ["PRODUCT NAME", "Price"],
    ["product\tname", "  price "],
    ["Product Name", "Sale"],
  ];
  assert.deepEqual(proofHeader(header, rows), [1, 2]);
});

test("does not match rows missing or changing a required cell", () => {
  const header = ["A", "B"];
  const rows = [["A"], ["B"], ["A", "C"], ["A", "B"]];
  assert.deepEqual(proofHeader(header, rows), [4]);
});

test("blank header cells act as wildcards", () => {
  const header = ["", "Qty", ""];
  const rows = [
    ["anything", "5", "tail"],
    ["anything", "Qty", "tail"],
    ["", " QTY ", ""],
  ];
  assert.deepEqual(proofHeader(header, rows), [2, 3]);
});

test("keeps ordinary body rows untouched", () => {
  const header = ["City", "Population"];
  const rows = [
    ["Springfield", "12000"],
    ["Shelbyville", "8000"],
    ["Capital City", "30000"],
  ];
  assert.deepEqual(proofHeader(header, rows), []);
});
