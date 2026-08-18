# 資料模型

本 App 用本機 SQLite 儲存，共 4 張表。核心設計原則是：**識別標記（marker）是穩定的物理身份**，
**耗材（線盤）是另一種實體**，兩者之間用「綁定記錄」串起來，且**保留時間先後的全部歷史**。

識別標記統一了 **NFC 標籤 / 條碼 / QR 碼**：三者都是「一個唯一字串」，只是取得方式不同
（NFC 由 App 寫入 `FMR:<uuid>`；條碼/QR 讀取已印好的內容）。

## 實體關係

```
spools（耗材線盤） 1 ── * consumptions（消耗 / 調整記錄）
   │
   │ *
bindings（綁定，含時間區間）
   │ *
   │
markers（識別標記：NFC / 條碼 / QR）
```

- 一個 `spool` 可有多筆 `consumption`（打印消耗、手動調整）。
- 一個 `marker` 可依時間先後綁定到多個 `spool`（換料情境）；
  一個 `spool` 同一時間可綁多個 `marker`（例如 NFC 貼 + QR 標籤）。
- 一個 `marker` 同一時間最多只綁一個 `spool`。
- `bindings.unbound_at` 為 `NULL` 表示「目前仍綁定中」。

## 資料表

### spools（耗材線盤）

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| id | TEXT (PK) | UUID |
| name | TEXT | 顯示名稱 |
| brand | TEXT | 品牌（可空） |
| material | TEXT | 材質：PLA / PETG / ABS / TPU… |
| color_name | TEXT | 顏色名（可空） |
| color_hex | TEXT | 顏色 hex（可空） |
| diameter | REAL | 線徑 mm（1.75 / 2.85） |
| net_weight_g | REAL | 初始淨重（克） |
| spool_weight_g | REAL | 空線盤重（可空，上秤校準用） |
| remaining_g | REAL | 目前剩餘（克） |
| price | REAL | 購入價格（可空） |
| currency | TEXT | 幣別（預設 CNY） |
| purchase_date | TEXT | 購入日期 YYYY-MM-DD（可空） |
| status | TEXT | active / empty / archived |
| notes | TEXT | 備註（可空） |
| photo_uri | TEXT | 耗材照片（頭像） |
| created_at / updated_at | TEXT | 時間戳 |

### consumptions（消耗 / 調整記錄）

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| id | TEXT (PK) | UUID |
| spool_id | TEXT (FK) | 所屬耗材，刪除耗材時連帶刪除 |
| kind | TEXT | `usage`（消耗）/ `adjust`（調整） |
| grams | REAL | usage：消耗克數（>0）；adjust：調整後的剩餘克數 |
| note | TEXT | 備註（打印物件名等） |
| recorded_at | TEXT | 記錄時間 |

- `recordUsage`：新增一筆 `usage`，並 `remaining_g -= grams`（下限 0）。
- `adjustRemaining`：新增一筆 `adjust`（grams = 目標剩餘），並把 `remaining_g` 直接設為目標值。
- 刪除 `usage` 記錄時，會把克數加回（不超過淨重）；刪除 `adjust` 記錄不回補（手動校正無法逆推）。

### markers（識別標記）

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| id | TEXT (PK) | UUID |
| type | TEXT | `nfc` / `barcode` / `qrcode` |
| code | TEXT | 唯一識別碼（NFC = `FMR:<uuid>`；條碼/QR = 掃到的內容） |
| label | TEXT | 名稱（可空，如「AMS 槽位 1」） |
| created_at | TEXT | 建立時間 |

- 唯一約束 `UNIQUE(type, code)`：同一種類下同一碼只會有一個標記。

### bindings（綁定歷史）

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| id | TEXT (PK) | UUID |
| marker_id | TEXT (FK) | 標記，刪除標記時連帶刪除 |
| spool_id | TEXT (FK) | 耗材，刪除耗材時連帶刪除 |
| bound_at | TEXT | 綁定開始時間 |
| unbound_at | TEXT | 綁定結束時間；NULL = 目前仍綁定 |

## 換料（同一顆標記綁定到不同耗材）

這是本 App 的核心情境。流程 `replaceSpool(oldSpoolId, newInput)`：

1. 把舊耗材 `status` 設為 `empty`（保留，不刪除）。
2. 建立新耗材。
3. 找出舊耗材「目前綁定中」的所有標記：
   - 把這些綁定的 `unbound_at` 設為現在（結束舊綁定）；
   - 每個標記各新增一筆 `marker → 新耗材` 的綁定（`unbound_at = NULL`）。

結果：同一個 `marker` 的 `bindings` 會依時間列出「綁定舊耗材（起～迄）→ 綁定新耗材（起～現在）」的完整歷史，
在「識別標記」頁可直接查看。

## 花費統計

`getStats()` 讀取全部耗材後在記憶體計算：

- 總花費 = Σ price（所有耗材）
- 剩餘估算價值 = Σ price × (remaining / netWeight)
- 依材質 / 依品牌 = 群組彙總（數量、剩餘、花費）
