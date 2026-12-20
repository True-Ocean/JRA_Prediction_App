## **GitHub Repository Description: Horse Racing Prediction App "Seed of Prediction"**

### **Short Bio (About section)**

> A deterministic JRA horse racing prediction app that generates results based on race metadata and user-defined "Seeds" (keywords). Features a high-fidelity UI that replicates official JRA race cards and gate colors.

---

### **README.md Draft**

# 🐎 Seed of Prediction (予想の種)

**"Transform your inspiration into race results."**

This is a web-based prediction utility for JRA (Japan Racing Association) horse racing. Instead of using traditional odds or statistical models, this app utilizes a unique **seed-based algorithm** to generate deterministic predictions. By entering "Seeds" (any words or phrases), users can get a unique set of predicted winners for any given race.

## ✨ Key Features

* **Deterministic Hashing Algorithm**: Combines race metadata (Venue, Race Number, Distance, etc.) with user-inputted "Seeds" to calculate a unique result.
* **Official JRA Visual Logic**:
* **Authentic Gate Colors**: Automatically assigns the eight official JRA colors (White, Black, Red, Blue, Yellow, Green, Orange, and Pink) based on the specific number of runners.
* **Dynamic Title Generation**: The UI updates in real-time to reflect the race name and conditions (e.g., "Tokyo 11R February Stakes G1").


* **Comprehensive Race Data**:
* Supports a dedicated `race_list.json` for major G1-G3 events.
* Includes horse names, ages, and jockey information for pre-loaded races.


* **Sharing Tools**:
* **Image Export**: Save your prediction as a high-quality PNG for social media.
* **Social Integration**: One-click posting to X (Twitter) with formatted prediction text.



## 🛠 Tech Stack

* **Language**: Vanilla JavaScript (ES6+), HTML5, CSS3.
* **Graphics**: [html2canvas](https://html2canvas.hertzen.com/) for dynamic image rendering.
* **Data Structure**: JSON-based static data for race schedules and horse entries.
* **Platform**: Optimized for GitHub Pages.

## 🚀 How to Use

### レースを選ぶ

登録済みの開催日を選び、競馬場とレース番号、馬場状態を選びます。対象は日本時間の今週末（土・日）と、その直前の金曜日・直後の月曜日の開催です。月曜日に開催が登録されている場合は、その日を含む直前の週末を対象にします。レース情報には条件コードで判別できる性別限定も表示します。「出馬表を表示」から馬番・馬名・性齢・騎手を確認できます。出馬表が画面に収まらない場合は、表の部分を横にスクロールしてください。取消・騎手変更などの速報データには対応していないため、最新情報は別途ご確認ください。

### TFJVのデータを更新する

1. TFJVで通常のデータ登録を手動で行います。
2. このプロジェクトのCodexチャットで「データ更新」と指示します。自分で実行する場合は、プロジェクトのフォルダで `node sync_tfjv.js` を実行します。
3. 取り込み結果を確認し、公開する場合はご自身でGitHubへデプロイします。GitHubへの送信・公開は自動では行いません。

取り込み処理はTFJV本体の `DE_DATA` 内の対象週末とその直前の金曜日・直後の月曜日のDR・DUファイルを読み取り専用で参照し、検証できた開催日を `race_list.json` に反映します。祝日かどうかではなく、TFJVに実際に登録されたレースを基準にします。月曜日にその日のDRファイルがある場合は直前の週末を対象にします。取り込めた時点で対象期間以外のレースは削除し、同じ期間の未更新の日は残します。どの日も取り込めない場合は、既存データを変更しません。更新直後のファイルは少なくとも5分待ち、登録レースをすべて変換できない日は更新を見送ります。Windowsのドライブが利用できる状態で実行してください。TFJVの速報データは取り込まないため、取消や騎手変更の最新情報は別途確認してください。テストは `node test_sync_tfjv.js` で実行できます。

1. **Configure the Race**: Select a date, venue, race, and track condition.
2. **Input Seeds**: Type in up to three keywords. These can be anything—from your lunch to your lucky number.
3. **Generate**: Click "Sow the Seed!" to view the top 5 predicted horses.
4. **Save & Share**: Export your result as an image or copy the text to your clipboard.

## 📝 Disclaimer

This application is for **entertainment purposes only**. It is not a financial or betting advisory tool. The creator is not responsible for any losses incurred through its use. Please bet responsibly.

---

**Developed by:** シャノワール (Chat Noir)
