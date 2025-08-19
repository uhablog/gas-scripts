// ===== 設定 =====
const SS_ID = PropertiesService.getScriptProperties().getProperty('SS_ID');
const SHEET = 'tasks';
const DEFAULT_HOUR = 9;                    // 毎日9時に通知
const TREAT_31_AS_EOM = true;              // 31は「その月の末日」に通知する
const SUBJECT_PREFIX = '【定例】';          // メール件名の頭

// 初回だけ実行：毎日9:00のトリガを作成
function setupDailyTrigger() {
  // プロジェクトのタイムゾーンは「Asia/Tokyo」に設定
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'notifyDueTasks')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('notifyDueTasks')
    .timeBased().everyDays(1).atHour(DEFAULT_HOUR).create();
}

// 手動テスト用：今すぐ通知（today扱い）
function runNow() {
  notifyDueTasks();
}

function notifyDueTasks() {
  const sh = SpreadsheetApp.openById(SS_ID).getSheetByName(SHEET);
  if (!sh) throw new Error(`sheet not found: ${SHEET}`);

  const lastRow = sh.getLastRow();
  if (lastRow < 2) return;

  const raw = sh.getRange(2, 1, lastRow - 1, sh.getLastColumn()).getValues();
  const rows = raw
    .map(r => ({
      name: String(r[0] || '').trim(),
      day: Number(r[1]),
      ch: String(r[2] || '').trim(),
      to: String(r[3] || '').trim(),
      link: String(r[4] || '').trim(),
      enabled: r[5] === true,
    }))
    .filter(x => x.enabled && x.name && x.ch && x.to && Number.isFinite(x.day));

  if (!rows.length) return;

  const tz = Session.getScriptTimeZone(); // 'Asia/Tokyo'
  const now = new Date();
  const yyyy = Number(Utilities.formatDate(now, tz, 'yyyy'));
  const m = Number(Utilities.formatDate(now, tz, 'M')); // 1-12
  const d = Number(Utilities.formatDate(now, tz, 'd')); // 1-31
  const lastDay = new Date(yyyy, m, 0).getDate();       // 当月末日

  // 今日が通知日か判定
  const isDue = (day) => {
    if (day === d) return true;
    if (TREAT_31_AS_EOM && day === 31 && d === lastDay) return true;
    return false;
  };

  const due = rows.filter(x => isDue(x.day));
  if (!due.length) return;

  // 宛先×チャネルでまとめて送る
  const buckets = groupBy(due, x => `${x.ch}|${x.to}`);

  const monthStr = `${m}`;            // 例: '8'
  const dateStr  = `${m}/${d}`;       // 例: '8/18'
  const subject  = `${SUBJECT_PREFIX}${dateStr}のタスク`;

  Object.keys(buckets).forEach(key => {
    const [ch, to] = key.split('|');
    const list = buckets[key]
      .sort((a, b) => (a.day - b.day) || a.name.localeCompare(b.name))
      .map(i => `・[${monthStr}/${i.day}] ${i.name}${i.link ? `  ${i.link}` : ''}`)
      .join('\n');

    const body = [
      `${dateStr} に予定してる定例タスクだよ👇`,
      '',
      list,
      '',
      '— GAS bot',
    ].join('\n');

    if (ch === 'email') {
      MailApp.sendEmail({ to, subject, body });
    } else if (ch === 'slack') {
      UrlFetchApp.fetch(to, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({
          text: `*${subject}*\n${body}`
        }),
        muteHttpExceptions: true,
      });
    } else {
      console.log(`skip unknown channel: ${ch}`);
    }
  });
}

function groupBy(arr, keyFn) {
  return arr.reduce(function (m, x){
    const k = keyFn(x);
    if (!m[k]) m[k] = [];
    m[k].push(x);
    return m;
  }, {});
}
