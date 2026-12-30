/**
 * 入力中の熟語と、選択した音読み。型は converter.js を参照。
 * @type {WordState[]}
 */
let wordStates = [];

function $(id) { return document.getElementById(id); }

function ready()
{
	$("form").onsubmit=(function(){main(); return false;});
	$("source-text").oninput = main;
	$("convert-button").onclick = main;
	$("copy-button").onclick = copyResult;
	main();
}

function main()
{
	wordStates = createWordStates($("source-text").value);

	$("reading-choices").replaceChildren(...wordStates.map(renderWord));
	updateResult();
}

function createElement(tagName, className, ...children)
{
	const element = document.createElement(tagName);
	element.className = className;
	element.append(...children);
	return element;
}

function renderWord(wordState, wordIndex)
{
	return createElement("div", "word", ...wordState.map((characterState, characterIndex) =>
		createElement("div", "character",
			createElement("div", "kanji", characterState.kanji),
			createElement("div", "reading-list",
				...renderReadings(characterState, "radio_" + wordIndex + "_" + characterIndex)))));
}

/**
 * 漢字1文字分の、音読みを選ぶラジオグループを作る。
 * @param {CharacterState} characterState
 * @param {string} radioName ラジオグループの名前。
 *   この値は、何番目の熟語の何文字目かで決まるので、同じ漢字が2か所にあっても別のグループになる。
 */
function renderReadings(characterState, radioName)
{
	if (characterState.readings.length === 0)
		return [createElement("span", "no-reading", "(´・ω・`)")];

	return characterState.readings.map((reading) => {
		const radioElement = createElement("input", "radio");
		radioElement.type = "radio";
		radioElement.name = radioName;
		radioElement.value = reading;
		radioElement.checked = characterState.selected === reading;
		radioElement.onclick = () => {
			characterState.selected = reading;
			updateResult();
		};

		return createElement("label", "reading", radioElement, createElement("span", "reading-text", reading));
	});
}

function updateResult()
{
	const resultElement = $("result");
	resultElement.replaceChildren();

	const text = formatResult(wordStates);
	if (text) {
		for (const line of text.split("\n"))
			resultElement.append(line, document.createElement("br"));
	}

	$("copy-button").disabled = text === "";
	$("copy-status").textContent = "";
}

async function copyResult()
{
	const copyStatusElement = $("copy-status");
	try {
		await navigator.clipboard.writeText(formatResult(wordStates));
		copyStatusElement.textContent = "コピーしました";
	} catch (error) {
		console.error(error);
		copyStatusElement.textContent = "コピーできませんでした";
	}
}
