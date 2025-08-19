# Monthly Tasks Notifier (Google Apps Script)

スプレッドシートで管理した「毎月◯日の定例タスク」を、**毎朝9:00 (JST)** に“その日が通知日”のものだけ**メール**へ自動通知するスクリプト。

* 31日は**末日扱い**にするオプションあり（2月は28/29日に通知）
* 宛先で**1通に集約**（スパム化防止）
* 秘密値は**Script Properties**で管理

---

## What this does

1. 毎朝9時に起動（タイムトリガ）
2. シート `tasks` を読み込み、**B列（日付 1–31）** が今日と一致する行のみ抽出

   * 31指定はオプションで**当月末日**として扱う
3. **宛先**でグルーピングし、まとめて通知
4. メールは `MailApp.sendEmail`、Slackは Incoming Webhook にPOST

---

## Google Sheet schema

シート名：`tasks`（1行目はヘッダ）

| 列 | ヘッダ      | 型/例                          | 必須 | 説明             |
| - | -------- | ---------------------------- | -- | -------------- |
| A | タスク名     | 例: "請求書発行"                   | ✔︎ | 通知本文に表示        |
| B | 日付(1-31) | 例: `24`                      | ✔︎ | 毎月の通知日（数値のみ）   |
| C | チャンネル    | `email`           | ✔︎ | 通知先の種別         |
| D | 宛先       | メールアドレス | ✔︎ | メール送信先          |
| E | リンク      | URL 任意                       | ー  | 関連URL（ドキュメント等） |
| F | 有効       | `TRUE`/`FALSE`               | ✔︎ | チェックボックス推奨     |

> 例行でテストする場合は、**B列に今日の日付**を入れて `runNow()` を実行。

---

## Repo structure (suggested)

```
/ (root)
  ├─ README.md
  ├─ appsscript.json          # 必須（スコープ/設定）
  ├─ コード.js
  └─ .gitignore
```
---

## Configuration

### Script Properties（必須）

Apps Script エディタ > プロジェクトの設定 > **スクリプト プロパティ**

* `SS_ID` : タスクを管理するスプレッドシートの **ID**

### Constants（`Code.gs`）

```js
const SHEET = 'tasks';
const DEFAULT_HOUR = 9;         // 毎日9時に通知
const TREAT_31_AS_EOM = true;   // 31は当月末日に通知
const SUBJECT_PREFIX = '【定例】';
```

* `DEFAULT_HOUR` を変更して通知時刻を調整
* 月末運用を変えたい場合は `TREAT_31_AS_EOM` を切替

---

## How to run

1. Apps Script エディタで **タイムゾーンを Asia/Tokyo** に設定
2. 関数 `setupDailyTrigger()` を1回実行（毎日9:00のトリガ作成）
3. 関数 `runNow()` で動作テスト（B列が今日の行だけ送信）

---

## License

MIT
