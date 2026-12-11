// Creates the sample report at /r/sample.
// The answers below were written for the demo, and the page says so.
// The report itself is made by the real AI, so this needs GEMINI_API_KEY.
// Stop "npm run dev" first if you use the local database.

import { query } from "../lib/db.ts";
import { hash, newId, newSecret } from "../lib/secrets.ts";
import { createReport, getStudy } from "../lib/studies.ts";

const questions = [
  { text: "Subah uthne se pehli class tak aapka routine kya hota hai?", purpose: "Understand the morning" },
  { text: "Last time mess mein breakfast kab kiya tha? Kaisa raha?", purpose: "Get a recent, real example" },
  { text: "Jis din breakfast skip hota hai, us din kya khaate ho?", purpose: "See what replaces it" },
  { text: "Mess breakfast mein ek cheez badalni ho toh kya badloge, aur kyun?", purpose: "Find the change that matters" },
];

// One list per person, with one answer per question.
// [answer, follow-up question, second answer] is used where the interviewer asked why.
const people: (string | [string, string, string])[][] = [
  [
    "8:15 pe uthta hoon, naha ke seedha 9 baje ki class",
    ["Pichhle hafte, theek tha", "Theek matlab? Kya hua tha us din?", "Line mein 20 minute lag gaye, phir class mein late entry mili"],
    "Canteen se samosa aur chai, 11 baje ke break mein",
    "Ek aur counter khol do, kyunki line dekh ke hi mann nahi karta",
  ],
  [
    "Raat ko 2 baje sota hoon toh subah uthna mushkil hota hai, direct class bhaagta hoon",
    "Do mahine pehle, uske baad gaya hi nahi",
    "Kuch nahi, seedha lunch. 11 baje tak sar dard hone lagta hai",
    "Timing 10 baje tak kar do, kyunki 9 se pehle main so raha hota hoon",
  ],
  [
    "7 baje uth jaati hoon, thoda padhti hoon, phir mess jaati hoon",
    "Aaj hi kiya. 7:45 pe jaao toh bilkul khaali hota hai aur poha garam milta hai",
    "Main skip nahi karti, jaldi jaane se sab set rehta hai",
    "Fruits add kar do, roz wahi tel wala khaana bhaari lagta hai",
  ],
  [
    "8:30 pe uthta hoon, 10 minute mein ready",
    ["Monday ko, mazaa nahi aaya", "Kya achha nahi laga?", "8:50 pe pahucha tab tak poha thanda ho chuka tha aur chai khatam"],
    "Room mein Maggi ya biscuit",
    "Khaana garam mile bas, thande poha ke liye line mein kaun lage",
  ],
  [
    "Gym jaata hoon 6 baje, phir naha ke class",
    "Kal. Par protein kuch nahi tha, sirf poha aur bread",
    "Apna protein shake aur kela le leta hoon",
    "Anda roz hona chahiye, hafte mein do din se kuch nahi hota",
  ],
  [
    "8:20 tak so rahi hoti hoon, phir jaldi jaldi tayyar",
    "Teen din pehle gayi thi, line dekh ke wapas aa gayi kyunki 9 baje quiz tha",
    "Dost ke saath canteen, roz ke 60 rupaye lag jaate hain",
    "Packed breakfast ka option do, lekar class ja sakein",
  ],
  [
    "Alarm 8 baje ka hai par uthta 8:40 pe hoon",
    ["Yaad nahi", "Koi baat nahi. Aakhri baar kyun nahi gaye the?", "8:50 ke baad jaane ka fayda nahi, sab thanda aur line bhi lambi"],
    "Canteen ka samosa, par roz paise kharch hote hain",
    "Line chhoti karo ya pack karke de do, dono mein se kuch bhi",
  ],
  [
    "Library jaata hoon 8 baje, wahi se class",
    "Pichhle hafte, garam paratha tha toh achha laga",
    "Ghar se laaya hua namkeen ya canteen",
    "Pehle se pata ho ki aaj kya bana hai, toh decide kar sakun",
  ],
];

await query("DELETE FROM studies WHERE id = 'sample'");
await query(
  `INSERT INTO studies (id, owner_hash, title, goal, audience, language, questions, status, report_public, is_sample)
   VALUES ('sample', $1, 'Why students skip mess breakfast', $2, 'Hostel students', 'Hinglish', $3::jsonb, 'closed', true, true)`,
  [hash(newSecret()), "Why do hostel students skip breakfast in the mess?", JSON.stringify(questions)],
);

for (const [number, answers] of people.entries()) {
  const id = newId();
  await query(
    `INSERT INTO interviews (id, study_id, token_hash, status, question_index, finished_at)
     VALUES ($1, 'sample', $2, 'done', $3, now() + $4 * interval '1 second')`,
    [id, hash(newSecret()), questions.length, number],
  );
  const add = (role: string, kind: string, index: number, content: string) =>
    query("INSERT INTO messages (interview_id, role, kind, question_index, content) VALUES ($1, $2, $3, $4, $5)", [
      id,
      role,
      kind,
      index,
      content,
    ]);
  for (const [index, answer] of answers.entries()) {
    const [first, followUp, second] = typeof answer === "string" ? [answer] : answer;
    await add("ai", "question", index, questions[index].text);
    await add("person", "answer", index, first);
    if (followUp && second) {
      await add("ai", "follow_up", index, followUp);
      await add("person", "answer", index, second);
    }
  }
}

const report = await createReport((await getStudy("sample"))!);
console.log(`Sample report is ready at /r/sample: ${report.themes.length} themes, ${report.quotesChecked} quotes checked, ${report.quotesRemoved} removed.`);
process.exit(0);
