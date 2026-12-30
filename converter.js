// 画面に触れない処理。音読みの一覧 readingTable は readings.js にある。

/**
 * 漢字1文字分の状態。
 * @typedef {object} CharacterState
 * @property {string} kanji 漢字1文字
 * @property {string[]} readings 音読みの候補。見つからなければ空配列
 * @property {string | null} selected 選択中の音読み。未選択なら null
 */

/**
 * 熟語1つ分の状態。熟語の漢字を順に並べたもの。
 * @typedef {CharacterState[]} WordState
 */

// "正書法 熟語変換器" -> ["正書法", "熟語変換器"]
function splitIntoWords(text)
{
	return text.match(/[\u4E00-\u9FFF\uF900-\uFAFF]+/g) ?? [];
}

function findReadings(kanji)
{
	return readingTable
		.filter(([, kanjiList]) => kanjiList.includes(kanji))
		.map(([reading]) => reading);
}

/**
 * 入力された文字列から、熟語ごとの状態を作る。候補が1つの漢字は、最初から選択しておく。
 *
 * "貿易" -> [[
 *   { kanji: "貿", readings: ["ボ"], selected: "ボ" },
 *   { kanji: "易", readings: ["イ", "エキ"], selected: null },
 * ]]
 * @param {string} text
 * @returns {WordState[]}
 */
function createWordStates(text)
{
	return splitIntoWords(text).map((word) =>
		word.split("").map((kanji) => {
			const readings = findReadings(kanji);
			return { kanji, readings, selected: readings.length === 1 ? readings[0] : null };
		})
	);
}

/**
 * "貿易 ボエキ" の形で、熟語と読みの組を1行に整形する。未選択の漢字が残っていれば空文字列を返す。
 * 音読みが見つからない漢字も未選択として扱うので、1文字でも含まれていれば全体が空文字列になる。
 * @param {WordState[]} wordStates
 * @returns {string} 熟語が複数あれば改行で区切る
 */
function formatResult(wordStates)
{
	if (wordStates.flat().some(({ selected }) => selected === null))
		return "";

	return wordStates.map((wordState) =>
		wordState.map(({ kanji }) => kanji).join("") + " " + wordState.map(({ selected }) => selected).join("")
	).join("\n");
}
