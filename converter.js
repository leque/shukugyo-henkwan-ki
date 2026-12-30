// 画面に触れない処理。音読みの一覧 readingTable は readings.js にある。

/**
 * 漢字1文字分の状態。
 * @typedef {object} CharacterState
 * @property {string} kanji 漢字1文字。異体字セレクタが付いていれば、それも含む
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
	// 互換漢字の多くは Unified_Ideograph に含まれないので、互換漢字のブロックを範囲で加える
	return text.match(/(?:[\p{Unified_Ideograph}\uF900-\uFAFF\u{2F800}-\u{2FA1F}]\p{Variation_Selector}?)+/gu) ?? [];
}

// "熟語" -> ["熟", "語"]。異体字セレクタは直前の漢字に付けたままにする
function splitIntoCharacters(word)
{
	return word.match(/.\p{Variation_Selector}?/gu);
}

function findReadings(kanji)
{
	// 異体字セレクタを外し、互換漢字を対応する統合漢字に置き換えてから探す
	const normalized = kanji.replace(/\p{Variation_Selector}/u, "").normalize("NFC");
	return readingTable
		.filter(([, kanjiList]) => kanjiList.includes(normalized))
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
		splitIntoCharacters(word).map((kanji) => {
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
