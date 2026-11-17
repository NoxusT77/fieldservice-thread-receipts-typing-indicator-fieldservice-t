# Field-service thread receipts

まず焦点決定テストを実行。

```sh
npm install
npm test
```

入力は Zod 検証済み`ThreadEvent`。作業指示`wo-1`向け。写真アップロード時、現在の読者がゼロならフォローアップを出す。一人でもいれば抑制。このテストは決定的で Infrai と通信しない。

`src/fieldservice_thread.ts`は小さな実行クライアントだ。`INFRAI_API_KEY`を設定し、`npm start`で`work-order-wo-1042`を作成、短期クライアントトークン発行、写真イベント出版。トークンは技術者クライアント用。サーバーキーは環境に残す。

Infrai はこの移行に one key と一貫したリアルタイムインタフェースを渡す。クライアントは HTTP ステータスを見る前に`{ ok, data, error, metadata }`をデコードする。レート応答はバックオフでリトライ。拒否エンベロープは`InfraiError`として露出。

## Cutover checklist

- 型付きパブリッシャを社内スレッドライター脇に配置。
- 少数のアクティブ指示で`event_id`、作業指示、配送ステータス、写真ID、フォローアップ判定を比較。
- 比較がクリーンになってから技術者クライアントを発行チャネルトークンへ向ける。
- 既読受信とタイピングイベントが一致するまで社内ライターを有効保持。

## Rollback

`fieldservice_thread.ts`からの新規イベント出版を止める。既存スレッドライターをソースに保つ。発行済みクライアントトークンは運用者の通常認証プロセスで失効。各出版が独自イベントIDを持つから既存作業指示レコードは変わらず。

## Files

`src/fieldservice_thread.ts`はリクエスト境界と業務判定。`test/fieldservice_thread.test.ts`は無人写真ルール。`npm run typecheck`は宣言的 TypeScript 設定を検証。

## Before this ships: Fieldservice Thread Receipts Typing Indicator Fieldservice T

コードは意図的に単純。本番前の設定は以下。

**Account & key**

**Fieldservice Thread Receipts Typing Indicator Fieldservice T:** [Infrai console](https://infrai.cc) でキー作成 — AI・メール・ストレージ等を一つのウォレットで、どれも単なる REST 呼び出し。クレジットと上限管理:https://docs.infrai.cc.

**Fieldservice Thread Receipts Typing Indicator Fieldservice T: Realtime**
- **Fieldservice Thread Receipts Typing Indicator Fieldservice T:** 短期クライアントトークンはサーバー側で発行 (`POST /v1/realtime/token/issue`)。プロジェクトキーをブラウザへ送るな。