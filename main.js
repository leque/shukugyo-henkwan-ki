var GLOBAL_INFO = {};


function $(id) { return document.getElementById(id); }

function ready()
{
	$("form").onsubmit=(function(){main(); return false;});
	$("source-text").onkeyup = main;
	$("convert-button").onclick = main;
	main();
}

function main()
{
	var arr = splitIntoWords($("source-text").value);

	$("reading-choices").replaceChildren();
	GLOBAL_INFO = {};

	for(var i=0; i<arr.length; i++)
		$("reading-choices").append(renderWord(i, arr[i]));
	
	GLOBAL_INFO.word_count = arr.length;
	GLOBAL_INFO.words = arr;
	
	updateResult();
	
	return;
}

function findReadings(kanji)
{
	var a = [];
	for(var i=0; i<readingTable.length; i++)
		if(readingTable[i][1].indexOf(kanji)+1)
			a.push(readingTable[i][0]);
	
	return a;
}

function createElement(tagName, className, ...children)
{
	const element = document.createElement(tagName);
	element.className = className;
	element.append(...children);
	return element;
}

function renderWord(wordIndex, word)
{
	const wordElement = createElement("div", "word");

	for (let i = 0; i < word.length; i++) {
		const kanji = word[i];
		const index = wordIndex + "_" + i;
		const readings = findReadings(kanji);

		if (readings.length === 1)
			GLOBAL_INFO["character_" + index] = readings[0];

		wordElement.append(createElement("div", "character",
			createElement("div", "kanji", kanji),
			createElement("div", "reading-list", ...renderReadings(index, readings))));
	}
	GLOBAL_INFO["character_" + wordIndex + "_length"] = word.length;

	return wordElement;
}

function renderReadings(index, readings)
{
	if (readings.length === 0)
		return [createElement("span", "no-reading", "(´・ω・`)")];

	return readings.map((reading) => {
		const radio = createElement("input", "radio");
		radio.type = "radio";
		// 同じ漢字の音読みから1つだけ選べるように、漢字ごとに同じ name を付ける
		radio.name = "radio_" + index;
		radio.value = reading;
		radio.checked = readings.length === 1;
		radio.onclick = () => selectReading("character_" + index, reading);

		return createElement("label", "reading", radio, createElement("span", "reading-text", reading));
	});
}

// "正書法 熟語変換器" -> ["正書法","熟語変換器"]
function splitIntoWords(text)
{
	var kanjiPattern = /([\u4E00-\u9FFF\uF900-\uFAFF])+/g;
	var arr = [];
	var tmp;
	while ((tmp = kanjiPattern.exec(text)) !== null)
		arr.push(tmp[0]);
	
	return arr;
}


function selectReading(id, reading)
{
	GLOBAL_INFO[id] = reading;

	updateResult();
}

function updateResult()
{
	const result = $("result");
	result.replaceChildren();

	const str = generateResult();
	if (str) {
		for (const line of str.trimEnd().split("\n"))
			result.append(line, document.createElement("br"));
	}
}

function generateResult(){
	var res = "";
	
	var enable = false;
	
	for(var i=0; i<GLOBAL_INFO.word_count;i++){
		res += GLOBAL_INFO.words[i] + " "
		for(var j=0;j<GLOBAL_INFO["character_"+i+"_length"];j++){
			if(! GLOBAL_INFO["character_"+i+"_"+j]){
				return null;
			} else {
				res += GLOBAL_INFO["character_"+i+"_"+j];
				enable = true;
			}
		}
		res += "\n"
	}
	
	if(!enable) return null;
	
	return res;
}