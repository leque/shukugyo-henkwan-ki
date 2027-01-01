# shukugyo-henkwan-ki
音読みする熟語を入力するとそれを日本漢音の字音仮名遣いに変換します。字音の選択は手動です。

## 元データ
字音のデータは[日本漢音表.csv]()から取っています。

## 使い方
[熟語変換器](https://leque.github.io/shukugyo-henkwan-ki/index.html)にアクセスして熟語を入力し、字ごとに音読みを選んでください。

すべての字の音読みを選ぶと、「結果をコピー」で熟語と音読みの組をコピーできます。

## データの更新
`readings.js` は、CSV から `generate.js` で生成したファイルです。作り直すには、上記の CSV をこのフォルダーに置き（Git の管理対象外です）、[Deno](https://deno.com/) で次を実行してください。

```sh
deno run --allow-read generate.js 日本漢音表.csv > readings.js
```

## テスト
[Deno](https://deno.com/) で次を実行してください。初回だけ、テストで使う [jsdom](https://github.com/jsdom/jsdom) がダウンロードされます。

```sh
deno test --allow-read --allow-env
```

## fork 元
[sozysozbot/Zyukugo-xenkwan-ki](https://github.com/sozysozbot/Zyukugo-xenkwan-ki) を元に改変したものです。ライセンスは [LICENSE](LICENSE) を参照してください。
