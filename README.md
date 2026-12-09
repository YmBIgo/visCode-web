# VisCode Web

VisCode Web は、Git のコミット履歴から作成した機能状態木を使って、ソフトウェアの機能の変遷をたどる実験用ビューアです。同梱の `mysqljs/mysql` の分析データでは、開発目的ごとにまとめた 14 の区間を閲覧できます。

## 起動

Node.js 22.22.0 以上と npm を用意し、このディレクトリで実行します。

```sh
npm ci
npm run dev
```

Vite が表示する URL に `/steps` を付けて開きます。既定の一覧 URL は `http://localhost:5173/steps` です。同梱データの閲覧は Web 側だけで完結します。

## 使い方

- **Previous Section** / **Next Section** で開発区間を移動します。URL の `stepId` は 0 から始まるグループの配列インデックスです。
- **Start** / **End** で区間の開始コミットと終了コミットの機能状態木を切り替えます。両方の状態を順に見比べられます。
- 木のノードをクリックすると、機能名と説明、その区間に含まれる関連コミットへの GitHub リンクが表示されます。区間内のコミットに関連するノードは強調表示されます。

`/steps` の一覧では、各区間の概要とコミット範囲を確認できます。区間を選ぶと詳細画面が開きます。

## 分析データ

[分析側の CLI](../../back/README.md) は Git のコミット履歴と差分をもとに、コミット時点の機能状態木と開発履歴グループを JSON に出力します。Web 側は `public/mysqljs/` の JSON を静的ファイルとして読み込みます。

| 読み込むファイル | 内容 |
| --- | --- |
| `groups_128.json` | グループの配列。各要素に `id`、`name`、`description`、`startIndex`、`endIndex`、`children`（区間内のコミット SHA の配列）が含まれます。 |
| `functionGraph_<index>.json` | 指定したコミット時点の機能状態木。開始・終了コミットのインデックスで読み込むファイルを切り替えます。 |

分析結果を差し替える場合は、同じ分析結果に対応するグループ JSON と機能状態木を `public/mysqljs/` に置きます。現行 CLI が出力する `groups_<実行時刻>.json` は、Web が読む `groups_128.json` に名前を合わせるか、[src/App.tsx](src/App.tsx) の読み込み先を変更します。全グループの `startIndex` と `endIndex` に対応する機能状態木が必要です。別リポジトリのデータを表示する場合は、[src/pages/Step.tsx](src/pages/Step.tsx) の GitHub コミットリンクも対象に合わせて更新します。

## 開発

React、TypeScript、Vite を使用しています。画面遷移には React Router、UI には Material UI、木の描画には React Flow と Dagre を使います。

| コマンド | 用途 |
| --- | --- |
| `npm run dev` | 開発サーバーの起動 |
| `npm run build` | TypeScript の型チェックと本番ビルド |
| `npm run preview` | ビルド済みの `dist/` をローカルで確認 |
| `npm run lint` | ESLint による静的チェック |

現状、`npm run lint` では明示的な `any` などが検出されます。
