// 実行方法: deno test --allow-read --allow-env
// converter.js の処理を、画面なしで確かめる。
import assert from "node:assert/strict";

const read = (name) => Deno.readTextFileSync(new URL(name, import.meta.url));

// ブラウザの script タグと同じく、readings.js と converter.js を続けて読み込む
const { splitIntoWords, findReadings, createWordStates, formatResult } = new Function(
	read("readings.js") + read("converter.js") +
		"return { splitIntoWords, findReadings, createWordStates, formatResult };",
)();

Deno.test("splitIntoWords: 漢字の連続を熟語として取り出す", () => {
	assert.deepEqual(splitIntoWords("正書法 熟語変換器"), ["正書法", "熟語変換器"]);
	assert.deepEqual(splitIntoWords("漢a字、かな"), ["漢", "字"]);
	assert.deepEqual(splitIntoWords("人々"), ["人"]);
	assert.deepEqual(splitIntoWords("abc"), []);
	assert.deepEqual(splitIntoWords(""), []);
});

Deno.test("findReadings: 漢字の音読みをすべて返す", () => {
	assert.deepEqual(findReadings("山"), ["サン"]);
	assert.deepEqual(findReadings("易"), ["イ", "エキ"]);
	assert.deepEqual(findReadings("峠"), []);
});

Deno.test("拡張漢字の音読みを探す", () => {
	assert.deepEqual(createWordStates("䍶𠍀"), [[
		{ kanji: "䍶", readings: ["トウ", "チン"], selected: null },
		{ kanji: "𠍀", readings: ["トウ"], selected: "トウ" },
	]]);
	assert.deepEqual(createWordStates("𠮟"), [[{ kanji: "𠮟", readings: [], selected: null }]]);
});

// 見た目では区別できない文字なので、エスケープで書く
Deno.test("異体字セレクタの付いた漢字は、付いていない字の音読みを探す", () => {
	assert.deepEqual(createWordStates("神\u{E0101}社"), [[
		{ kanji: "神\u{E0101}", readings: ["シン"], selected: "シン" },
		{ kanji: "社", readings: ["シャ"], selected: "シャ" },
	]]);
	assert.deepEqual(findReadings("山\u{E01EF}"), ["サン"]);
});

Deno.test("互換漢字は、対応する統合漢字の音読みを探す", () => {
	assert.deepEqual(createWordStates("\uFA19社"), [[
		{ kanji: "\uFA19", readings: ["シン"], selected: "シン" },
		{ kanji: "社", readings: ["シャ"], selected: "シャ" },
	]]);
});

Deno.test("createWordStates: 候補が1つの漢字だけ、最初から選択しておく", () => {
	assert.deepEqual(createWordStates("貿易 峠"), [
		[
			{ kanji: "貿", readings: ["ボ"], selected: "ボ" },
			{ kanji: "易", readings: ["イ", "エキ"], selected: null },
		],
		[{ kanji: "峠", readings: [], selected: null }],
	]);
});

Deno.test("formatResult: すべて選ばれていれば、熟語ごとに1行にする", () => {
	const wordStates = createWordStates("貿易 山川");
	assert.equal(formatResult(wordStates), "");
	wordStates[0][1].selected = "エキ";
	assert.equal(formatResult(wordStates), "貿易 ボエキ\n山川 サンセン");
	assert.equal(formatResult([]), "");
});
