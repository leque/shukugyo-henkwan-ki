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

	$("reading-choices").innerHTML = "";
	GLOBAL_INFO = {};

	for(var i=0; i<arr.length; i++)
		$("reading-choices").innerHTML += renderWord(i,arr[i]);
	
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

function renderWord(wordIndex, word)
{
	var res = '<div class="word" id="word_'+wordIndex+'">';
	
	for(var i=0; i<word.length; i++) {
		var kanji = word[i];
		res += '<div class="character">';
			var index = wordIndex + '_' + i;
			var readings = findReadings(kanji);
			
			res += '<div class="kanji">' + kanji + '</div>';
			res += '<div class="reading-list">';
			
			if(readings.length == 1) {
				res += '<label class="reading"><input type="radio" name="radio_' + index + '" class="radio" value="' + readings[0] + '" checked><span class="reading-text">' + readings[0] + '</span></label>';
				GLOBAL_INFO["character_" + index] = readings[0];
			} else if(readings.length > 1) {
				for(var j=0; j<readings.length; j++)
					res += '<label class="reading"><input type="radio" name="radio_' + index + '" class="radio" value="' + readings[j] + '" onclick="selectReading(\'character_' + index + '\', \'' + readings[j] + '\')"><span class="reading-text">' + readings[j] + '</span></label>';
			} else {
				res += '<span style="white-space: nowrap; font-size: 80%">(´・ω・`)</span><br>'
			}
			res += '</div>';
		res += '</div>'
	}
	GLOBAL_INFO['character_'+wordIndex+'_length'] = word.length;
	
	res += '</div>';
	return res;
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
	var str = generateResult();
	if(str){
		$("result").innerHTML = str.replace(/\n/g, "<br>");
	} else {
		$("result").innerHTML = "";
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