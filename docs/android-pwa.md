# AndroidでXM計算機を使う手順

## PWAの方針

- 主要アセットは `sw.js` のインストール時に事前キャッシュします。
  - `index.html`
  - `styles.css`
  - `app.js`
  - `manifest.webmanifest`
  - `icons/` の主要アイコン
- 画面遷移は network first です。オンライン時は新しい `index.html` を取りに行き、失敗したらキャッシュ済みの画面を表示します。
- CSS、JavaScript、アイコン、manifest は cache first です。アプリ起動に必要なファイルを優先してキャッシュから返します。
- その他の同一オリジンGETは stale while revalidate です。キャッシュがあれば先に返し、裏側で更新します。
- 直前の計算条件は Service Worker ではなく、端末内の `localStorage` に保存します。オフライン起動でも最後の口座タイプ、通貨ペア、ロット、レバレッジ、価格、許容損失額、計算モードが復元されます。
- 新しい Service Worker は自動で即時切り替えません。アプリ内に「新しい版を使えます。」が出たら「更新」を押して切り替えます。

## 1. 公開する

PWAとしてホーム画面に追加するには、Android ChromeからHTTPSのURLで開ける必要があります。

おすすめはGitHub Pagesです。

1. このフォルダをGitHubリポジトリにアップロードする
2. GitHubのリポジトリ設定で Pages を有効にする
3. 公開URLをAndroid Chromeで開く

## 2. ホーム画面に追加する

1. Android Chromeで公開URLを開く
2. 右上メニューを開く
3. 「ホーム画面に追加」または「アプリをインストール」を選ぶ
4. ホーム画面の「XM計算機」アイコンから起動する

## 3. ローカル確認

Mac上で確認する場合:

```sh
python3 -m http.server 5173
```

ブラウザで `http://localhost:5173` を開きます。

AndroidスマホからMacのローカルサーバーを見ることもできますが、HTTP接続ではPWAのインストールやオフライン機能が制限されることがあります。本番利用はGitHub PagesなどのHTTPS公開を使ってください。

## 4. オフライン確認

Android Chromeで公開URLを一度開き、右上の表示が「オフライン対応」になるまで待ちます。

1. 計算条件を変更する
   - 例: 通貨ペアを `USDJPY`、ロットを `0.23`、レバレッジを `1:1000` にする
2. ホーム画面に追加済みの「XM計算機」を閉じる
3. Androidの機内モードをオンにする
4. ホーム画面の「XM計算機」から起動する
5. アプリ画面が表示され、直前の計算条件が残っていることを確認する
6. 数値を変更して、計算結果が通信なしで更新されることを確認する

Chromeから直接確認する場合は、公開URLを開いたあとに機内モードへ切り替えて再読み込みします。初回表示前にオフラインにするとキャッシュが作られていないため失敗します。

## 5. 更新確認

`index.html`、`app.js`、`styles.css`、`sw.js` の更新を公開したあと、Android Chromeで次を確認します。

1. オンライン状態でXM計算機を開く
2. 画面を一度閉じて再度開く、またはChromeでタブを再表示する
3. 「新しい版を使えます。」が表示されることを確認する
4. 「更新」を押す
5. 自動で再読み込みされ、新しい表示や挙動に切り替わることを確認する
6. 直前の計算条件が残っていることを確認する

更新表示が出ない場合は、Android Chromeで対象ページを開いたまま数十秒待ってから再度開きます。それでも変わらない場合は、Chromeの設定から対象サイトの保存データを削除して入れ直します。

## 6. MacからAndroid Chromeを詳しく確認する

Android実機で詳しく見る場合:

1. Androidの開発者向けオプションでUSBデバッグをオンにする
2. MacにUSB接続する
3. MacのChromeで `chrome://inspect/#devices` を開く
4. Android Chrome上のXM計算機を `inspect` で開く
5. Application パネルで Service Worker、Cache Storage、Local Storage を確認する

見る場所:

- Service Workers: `sw.js` が登録済みで、停止後も再起動できること
- Cache Storage: `xm-calculator-precache-v3` に主要アセットが入っていること
- Local Storage: `xm-calculator:last-calculation:v1` に直前条件が保存されていること
