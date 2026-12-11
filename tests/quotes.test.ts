import assert from "node:assert/strict";
import { test } from "node:test";
import { checkQuotes, checkThemes, countInvented, newThemesPerInterview, type Answer } from "../lib/quotes.ts";

const answers: Answer[] = [
  { ref: "A1", messageId: 11, person: 1, content: "Line bahut lambi hoti hai,  9 baje ki class miss ho jaati hai" },
  { ref: "A2", messageId: 12, person: 2, content: "I don’t like the poha. It’s always cold." },
  { ref: "A3", messageId: 13, person: 2, content: "Class ke baad canteen jaata hoon" },
  { ref: "A4", messageId: 14, person: 3, content: "मैं सुबह देर से उठता हूँ" },
];

test("keeps a quote that is in the answer, ignoring capitals and spacing", () => {
  const quotes = checkQuotes([{ ref: "A1", text: "line bahut lambi hoti hai, 9 baje ki class" }], answers);
  assert.deepEqual(quotes, [{ text: "line bahut lambi hoti hai, 9 baje ki class", messageId: 11, person: 1 }]);
});

test("treats curly and straight quote marks as the same", () => {
  assert.equal(checkQuotes([{ ref: "A2", text: "\"I don't like the poha.\"" }], answers).length, 1);
});

test("works with Hindi script", () => {
  assert.equal(checkQuotes([{ ref: "A4", text: "सुबह देर से उठता हूँ" }], answers).length, 1);
});

test("removes invented, reworded, mislabelled and empty quotes", () => {
  const claims = [
    { ref: "A1", text: "The mess food is terrible" }, // invented
    { ref: "A1", text: "The line is very long" }, // translated
    { ref: "A3", text: "It's always cold" }, // real words, wrong answer
    { ref: "A99", text: "Class ke baad" }, // no such answer
    { ref: "A2", text: "" },
  ];
  assert.deepEqual(checkQuotes(claims, answers), []);
  assert.equal(countInvented(claims, answers), 5);
});

test("counts people, not quotes, and drops themes with no real quote", () => {
  const themes = checkThemes(
    [
      { title: "Invented", explanation: "", quotes: [{ ref: "A1", text: "I hate mornings" }] },
      {
        title: "Cold food",
        explanation: "",
        quotes: [
          { ref: "A2", text: "always cold" },
          { ref: "A3", text: "canteen jaata hoon" }, // the same person again
        ],
      },
      {
        title: "Timing",
        explanation: "",
        quotes: [
          { ref: "A1", text: "class miss ho jaati hai" },
          { ref: "A4", text: "देर से उठता हूँ" },
        ],
      },
    ],
    answers,
  );
  assert.deepEqual(themes.map((theme) => [theme.title, theme.people]), [["Timing", 2], ["Cold food", 1]]);
});

test("shows how many new themes each person added", () => {
  const theme = (...people: number[]) => ({
    title: "",
    explanation: "",
    people: people.length,
    quotes: people.map((person) => ({ text: "", messageId: person, person })),
  });
  assert.deepEqual(newThemesPerInterview([theme(1, 3), theme(1), theme(2, 4)], 4), [2, 1, 0, 0]);
});
