# MGA Grok Build Usage（Stream Deck プラグイン）

**MGA Grok Build Usage** は、Grok Build（旧 Cursor）のプラン使用量を、Stream Deck の2つのキーに表示するプラグインです。

| Models | Models（使用率が高いとき） | On-Demand（無効） | On-Demand（有効） |
|:---:|:---:|:---:|:---:|
| <img src="docs/images/models.svg" width="120" alt="Models キー"> | <img src="docs/images/models-high.svg" width="120" alt="Models キー（使用率が高いとき）"> | <img src="docs/images/on-demand-off.svg" width="120" alt="On-Demand キー（無効）"> | <img src="docs/images/on-demand-on.svg" width="120" alt="On-Demand キー（有効）"> |

*数値は見本です。*

| キー | 表示内容 |
|---|---|
| **Models** | 二重のドーナツ。**外側のリング**が Cursor モデル、**内側のリング**がその他のモデルの使用率です。中央の数字は使用率（上が外側、下が内側）です。 |
| **On-Demand & Reset** | On-Demand の使用額（無効なら `OFF`）と、課金サイクルのリセットまでの日数です。 |

リングと数字の色は、70% 未満が緑、70〜89% が橙、90% 以上が赤です。
キーを押すとすぐに更新します。押さなくても5分ごとに更新します。

## 必要なもの

- Stream Deck アプリ 7.1 以降（Windows 10 以降、macOS 12 以降）
- <https://cursor.com/dashboard> にサインインできる Grok Build / Cursor のアカウント

> **動作確認について:** Windows でのみ開発・確認しています。macOS 対応の宣言は未検証です。動作報告をいただけると助かります。

## インストール

1. Releases ページから `io.github.mga-ueda.grok-build-usage.streamDeckPlugin` をダウンロードして、ダブルクリックします（自分でビルドする場合は下の「ソースからビルド」を参照）。
2. 「MGA Grok Build Usage」カテゴリの **Models** と **On-Demand & Reset** を、2つのキーにドラッグします。
3. どちらかのキーの設定画面に、セッション Cookie を貼り付けます（下記）。この設定は2つのキーで共通です。

## Cookie の取得方法

1. Chrome で <https://cursor.com/dashboard> にサインインします。
2. `F12` を押して、**Application** → **Cookies** → `https://cursor.com` を開きます。
3. `WorkosCursorSessionToken` の **Value** をコピーして、プラグインの *Cookie* 欄に貼り付けます。

Cookie の期限が切れると、キーに *Re-login* と表示されます。その場合は、上の手順をやり直してください。

## ⚠️ 使う前に必ずお読みください

- **Cookie はログイン状態そのものです。** 他の人に渡すと、その人があなたとして cursor.com を操作できてしまいます。絶対に共有せず、Issue などにも貼らないでください。プラグインは Cookie を、お使いのPC上の Stream Deck のプラグイン設定に保存します（暗号化はされません）。送信先は `https://cursor.com` だけです。
- **公開されていないエンドポイントを使っています**（`GET https://cursor.com/api/usage-summary`）。Web ダッシュボードが使っているものと同じです。公式の API ではないので、予告なく変更・廃止されることがあります。サービスの利用規約で認められているとも限りません。自己責任でご利用ください。
- xAI、Cursor、Anysphere、Elgato とは無関係で、各社の承認も受けていません。

## ソースからビルド

Node.js 20 以降が必要です（開発は 26 で行っています）。

```powershell
npm install
npm run build        # src/ を io.github.mga-ueda.grok-build-usage.sdPlugin/bin/plugin.js にバンドル
npm run typecheck
npm run pack         # .streamDeckPlugin ファイルを作成
```

開発中は、プラグインのフォルダを Stream Deck にリンクして、ビルドのたびに再読み込みします。

```powershell
npm run link
npm run restart
```

（Windows で `streamdeck link` が `EEXIST` で失敗する場合は、代わりにジャンクションを作ります。
`New-Item -ItemType Junction -Path "$env:APPDATA\Elgato\StreamDeck\Plugins\io.github.mga-ueda.grok-build-usage.sdPlugin" -Target (Resolve-Path .\io.github.mga-ueda.grok-build-usage.sdPlugin)`）

`npm run icons` で、`scripts/make-icons.js` から PNG アイコンを再生成できます。

## サードパーティ

`ui/sdpi-components.js` は [sdpi-components](https://sdpi-components.dev) v4（Corsair Memory Inc. と貢献者）です。オフラインでも動くように、無改変のまま同梱しています。ライセンスは、そのファイルの先頭に書かれています。

## ライセンス

コードは [MIT](LICENSE) です。

ただし、ロゴ（`assets/logo.png`、およびそこから作られる `imgs/plugin-icon*.png`）は MIT の対象外で、作者（mga-ueda）に権利があります。このロゴを、他のプロジェクトで使うことはできません。フォークして配布する場合は、ロゴを差し替えてください。
