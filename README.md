# 耗材管理（Filament Manager）

3D 打印耗材管理 App，支援 **iOS 與 Android**。以「**重量計算**」為核心追蹤每捲耗材的剩餘量，
並透過 **NFC 標籤 / 條碼 / QR 碼** 快速識別耗材。特別處理了**同一顆識別標記綁定到不同耗材**的換料情境，
完整保留綁定歷史，同時統計你花了多少錢。

## 功能

- **耗材庫存**：記錄品牌、材質、顏色、線徑、淨重、價格、購入日期、備註
- **耗材頭像**：拍照或從相簿選一張當耗材照片
- **重量追蹤**：每捲耗材有固定淨重（500g / 1kg / 2kg…），每次打印後記錄消耗克數（例如 158g）
- **手動調整餘量**：可直接修改剩餘量，或上秤校正
- **換新料**：舊料標記「已用完」、建立新料，綁在舊耗材上的所有標記自動改綁到新耗材，歷史完整保留
- **多種識別方式**：NFC 標籤（NTAG213/215/216）、條碼、QR 碼，都能掃描識別並綁定
- **標籤生成列印**：產生 QR / CODE128 / CODE39 / EAN13 / EAN8 標籤，存到相簿或分享列印；也可為現有標記印出同碼標籤
- **花費統計**：總花費、剩餘估算價值、依材質 / 品牌統計
- **本機優先**：SQLite 本機儲存、離線可用，可匯出 JSON 備份

## 技術棧

| 項目 | 選擇 |
| --- | --- |
| 框架 | Expo SDK 57 + React Native 0.86 + React 19 |
| 語言 | TypeScript |
| 路由 | expo-router（檔案式路由，src/app） |
| 資料庫 | expo-sqlite（本機 SQLite） |
| NFC | react-native-nfc-manager（NDEF 讀寫） |
| 掃碼 | expo-camera（條碼 / QR 掃描） |
| 拍照 | expo-image-picker（耗材頭像） |
| 標籤生成 | react-native-qrcode-svg + react-native-barcode-generator + react-native-view-shot |
| 存檔 / 分享 | expo-media-library + expo-sharing |

## 快速開始

```bash
npm install
npx expo run:ios        # iOS（需要 macOS + Xcode）
npx expo run:android    # Android（需要 Android SDK）
```

> ⚠️ 因為使用了原生 NFC / 相機模組，**無法在 Expo Go 裡運行**。需要用 development build：
> `npx expo run:ios` / `npx expo run:android`，或使用 EAS Build 建立安裝包。

### 開發驗證

```bash
npx tsc --noEmit
npx expo export --platform ios
npx expo export --platform android
```

## 使用流程

1. **新增耗材**：首頁右上角「＋」，填品牌 / 材質 / 顏色 / 淨重 / 價格，可拍照當頭像。
2. **記錄消耗**：打印完後，進耗材詳情 →「記錄消耗」填克數（例如 158g），自動扣減剩餘。
3. **綁定識別標記**：到「掃描」頁，切換 NFC 或「條碼 / QR」：
   - NFC：掃空白 NTAG 標籤，選一捲耗材即可寫入並綁定；
   - 條碼 / QR：掃包裝上已印好的碼，選一捲耗材即可註冊綁定。
   之後再掃同一個碼會直接跳轉到對應耗材。
4. **換新料**：耗材用完時，在詳情頁按「換新料」，填新耗材資訊；綁在舊耗材上的所有標記會自動改綁到新耗材，歷史保留。
5. **看統計**：到「統計」頁查看總花費、剩餘價值、依材質 / 品牌分布。
6. **備份**：到「設定」頁匯出 JSON 備份；也可載入範例資料快速體驗。
7. **列印標籤**：到「設定」→「生成 QR / 條碼標籤」產生新碼；或在「識別標記」頁按「列印標籤」印出現有標記的碼。選格式（QR / CODE128 / CODE39 / EAN13 / EAN8）後存相簿或分享即可列印。

## 識別標記須知（NFC / 條碼 / QR 的關係）

三者是**平級的識別方式**：都是一個綁在耗材上的「唯一字串」，用「綁定歷史」串接到耗材。

- **NFC**：空白標籤本身沒有可用 ID（iPhone 讀不到原廠 UID），所以由 App **寫入** `FMR:<uuid>` 再讀回。
- **條碼 / QR**：碼是**已印好**的（廠商或自行列印），App **只讀不寫**，把讀到的字串註冊下來。
- 一捲耗材可同時綁多個標記（例如 NFC 貼 + QR 標籤）；換料時全部一起改綁，各自保留歷史。

請使用 **NDEF 標籤**：NTAG213 / NTAG215 / NTAG216。iPhone 7（iOS 11）以後支援 NDEF 讀取，iOS 13 以後支援寫入。

## 目錄結構

```
src/
  app/                 # expo-router 畫面（tabs + spool / marker / label 路由）
  components/          # UI 元件（spool-card、spool-form、barcode-scanner、bind-spool-sheet、ui）
  constants/           # 材質 / 顏色 / 重量預設、主題
  db/                  # schema、repository（資料存取與業務流程）
  hooks/               # use-data、use-nfc、use-db 等
  lib/                 # utils、nfc 編解碼
  types.ts             # 領域模型（Marker / Spool / Binding …）
```

## 資料模型

詳見 [docs/data-model.md](docs/data-model.md)。

## 路線圖（尚未實作）

- 拍照識別顏色 / 條碼（自動辨識，目前拍照僅作頭像）
- 匯入 JSON 備份
- 雲端同步 / 多裝置
- 切片軟體（Bambu Studio / PrusaSlicer）用量自動匯入
