// 実行方法: deno test --allow-read --allow-env
// index.html をスクリプトごと jsdom で開き、画面の操作と表示を確かめる。
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { JSDOM, ResourceLoader } from "npm:jsdom@27";

const INPUT = "#source-text";
const CONVERT_BUTTON = "#convert-button";
const WORD = "#reading-choices > .word";
const CHARACTER = ".character";
const KANJI = ".kanji";
const READING = ".reading";
const RESULT = "#result";
const COPY_BUTTON = "#copy-button";
const COPY_STATUS = "#copy-status";

const read = (name) => Deno.readTextFileSync(new URL(name, import.meta.url));

// ローカルのスクリプトだけを読み込む。スタイルシートは読み込まない。
class ScriptLoader extends ResourceLoader {
	fetch(url, { element }) {
		if (element?.localName !== "script") return null;
		return Promise.resolve(Buffer.from(read(url)));
	}
}

async function openPage() {
	const { window } = new JSDOM(read("index.html"), {
		url: new URL("index.html", import.meta.url).href,
		runScripts: "dangerously",
		resources: new ScriptLoader(),
	});
	await new Promise((resolve) => window.addEventListener("load", resolve));
	return new Page(window);
}

class Page {
	constructor(window) {
		this.window = window;
		this.document = window.document;
	}

	all(selector, parent = this.document) {
		return [...parent.querySelectorAll(selector)];
	}

	// 1文字入力したときと同じ順にイベントを起こす
	type(text) {
		const input = this.document.querySelector(INPUT);
		input.value = text;
		input.dispatchEvent(new this.window.Event("input", { bubbles: true }));
		this.pressKey("a");
	}

	// 入力欄の内容が変わらないキー操作
	pressKey(key) {
		const input = this.document.querySelector(INPUT);
		input.dispatchEvent(new this.window.KeyboardEvent("keyup", { key, bubbles: true }));
	}

	// [["漢字", ["音読み", ...]], ...] を熟語ごとに返す
	choices() {
		return this.all(WORD).map((word) =>
			this.all(CHARACTER, word).map((character) => [
				character.querySelector(KANJI).textContent,
				this.all(READING, character).map((reading) => reading.textContent),
			])
		);
	}

	// 選択中の音読みを文字ごとに返す（未選択は null）
	selected() {
		return this.all(CHARACTER).map((character) =>
			character.querySelector("input:checked")?.value ?? null
		);
	}

	// index 番目の漢字の音読みを選ぶ
	choose(index, reading) {
		this.all(READING, this.all(CHARACTER)[index])
			.find((element) => element.textContent === reading)
			.click();
	}

	resultLines() {
		return this.document.querySelector(RESULT).innerHTML.split("<br>").slice(0, -1);
	}

	copyEnabled() {
		return !this.document.querySelector(COPY_BUTTON).disabled;
	}

	copyStatus() {
		return this.document.querySelector(COPY_STATUS).textContent;
	}

	// writeText をクリップボードへの書き込み処理の代わりにして、コピーボタンを押す
	async copy(writeText) {
		// jsdom には navigator.clipboard がない
		Object.defineProperty(this.window.navigator, "clipboard", {
			value: { writeText },
			configurable: true,
		});
		this.document.querySelector(COPY_BUTTON).click();
		await new Promise((resolve) => setTimeout(resolve));
	}
}
Deno.test("開いた直後に、入力欄の初期値が変換されている", async () => {
	const page = await openPage();
	assert.deepEqual(page.choices().map((word) => word.map(([kanji]) => kanji).join("")), [
		"日本漢音",
		"熟語変換器",
	]);
	assert.deepEqual(page.resultLines(), [
		"日本漢音 ジツホンカンイム",
		"熟語変換器 シュクギョヘンクヮンキ",
	]);
});

Deno.test("漢字以外の文字を区切りとして熟語に分ける", async () => {
	const page = await openPage();
	page.type("山 川、漢a字");
	assert.deepEqual(page.resultLines(), ["山 サン", "川 セン", "漢 カン", "字 シ"]);
});

Deno.test("漢字がなければ何も表示しない", async () => {
	const page = await openPage();
	for (const text of ["", "abc かな", "々"]) {
		page.type(text);
		assert.deepEqual(page.choices(), []);
		assert.deepEqual(page.resultLines(), []);
	}
});

Deno.test("音読みが1つの漢字は、最初から選択されている", async () => {
	const page = await openPage();
	page.type("山川");
	assert.deepEqual(page.choices(), [[["山", ["サン"]], ["川", ["セン"]]]]);
	assert.deepEqual(page.selected(), ["サン", "セン"]);
	assert.deepEqual(page.resultLines(), ["山川 サンセン"]);
});

Deno.test("音読みが複数ある漢字は、選ぶまで結果を表示しない", async () => {
	const page = await openPage();
	page.type("貿易");
	assert.deepEqual(page.choices(), [[["貿", ["ボ"]], ["易", ["イ", "エキ"]]]]);
	assert.deepEqual(page.selected(), ["ボ", null]);
	assert.deepEqual(page.resultLines(), []);

	page.choose(1, "エキ");
	assert.deepEqual(page.selected(), ["ボ", "エキ"]);
	assert.deepEqual(page.resultLines(), ["貿易 ボエキ"]);

	page.choose(1, "イ");
	assert.deepEqual(page.selected(), ["ボ", "イ"]);
	assert.deepEqual(page.resultLines(), ["貿易 ボイ"]);
});

Deno.test("同じ漢字が続いても、音読みは別々に選べる", async () => {
	const page = await openPage();
	page.type("易易 易");
	page.choose(0, "イ");
	page.choose(1, "エキ");
	assert.deepEqual(page.resultLines(), []);
	page.choose(2, "イ");
	assert.deepEqual(page.selected(), ["イ", "エキ", "イ"]);
	assert.deepEqual(page.resultLines(), ["易易 イエキ", "易 イ"]);
});

Deno.test("音読みが見つからない漢字は顔文字を表示し、結果を表示しない", async () => {
	const page = await openPage();
	page.type("峠 山");
	assert.deepEqual(page.choices(), [[["峠", []]], [["山", ["サン"]]]]);
	assert.match(page.document.querySelector(CHARACTER).textContent, /\(´・ω・`\)/);
	assert.deepEqual(page.resultLines(), []);
});

Deno.test("変換ボタンと Enter でも変換する", async () => {
	const page = await openPage();
	const input = page.document.querySelector(INPUT);

	input.value = "山";
	page.document.querySelector(CONVERT_BUTTON).click();
	assert.deepEqual(page.resultLines(), ["山 サン"]);

	input.value = "川";
	const submit = new page.window.Event("submit", { bubbles: true, cancelable: true });
	page.document.querySelector("form").dispatchEvent(submit);
	assert.deepEqual(page.resultLines(), ["川 セン"]);
	assert.equal(submit.defaultPrevented, true);
});

Deno.test("音読みを選んだ後に矢印キーなどを押しても、選択は消えない", async () => {
	const page = await openPage();
	page.type("貿易");
	page.choose(1, "エキ");
	for (const key of ["ArrowLeft", "ArrowRight", "Shift", "Tab"]) page.pressKey(key);
	assert.deepEqual(page.selected(), ["ボ", "エキ"]);
	assert.deepEqual(page.resultLines(), ["貿易 ボエキ"]);
});

Deno.test("コピーボタンは、すべての漢字の音読みを選ぶまで押せない", async () => {
	const page = await openPage();
	assert.equal(page.copyEnabled(), true);
	page.type("貿易");
	assert.equal(page.copyEnabled(), false);
	page.choose(1, "エキ");
	assert.equal(page.copyEnabled(), true);
	for (const text of ["", "峠 山"]) {
		page.type(text);
		assert.equal(page.copyEnabled(), false);
	}
});

Deno.test("コピーボタンで結果をコピーし、選び直すとメッセージを消す", async () => {
	const page = await openPage();
	const copied = [];
	const writeText = async (text) => { copied.push(text); };
	page.type("貿易 山川");
	page.choose(1, "エキ");
	await page.copy(writeText);
	assert.deepEqual(copied, ["貿易 ボエキ\n山川 サンセン"]);
	assert.equal(page.copyStatus(), "コピーしました");

	page.choose(1, "イ");
	assert.equal(page.copyStatus(), "");
	await page.copy(writeText);
	assert.deepEqual(copied, ["貿易 ボエキ\n山川 サンセン", "貿易 ボイ\n山川 サンセン"]);
});

Deno.test("コピーに失敗したら、そのことを表示する", async () => {
	const page = await openPage();
	await page.copy(async () => { throw new Error("書き込み不可"); });
	assert.equal(page.copyStatus(), "コピーできませんでした");
});
