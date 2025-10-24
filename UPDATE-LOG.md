# 更新日誌

## 2025-10-24 - 重要更新：新增 DES 解密功能

### 問題描述
批次更新貨態功能雖然能成功連接 HCT API 並收到回應，但無法更新貨態。

**原因：** HCT API 的回應內容是**加密過的 XML**，需要使用 DES CBC 解密才能讀取。

### 解決方案

#### 1. 新增 DES 解密函數
```javascript
function decryptDES(encryptedText) {
    const keyString = generateDESKey();  // 今天日期 - 218天
    const key = CryptoJS.enc.Utf8.parse(keyString);
    const iv = CryptoJS.enc.Utf8.parse(HCT_API.iv);

    const decrypted = CryptoJS.DES.decrypt(encryptedText, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    });

    return decrypted.toString(CryptoJS.enc.Utf8);
}
```

#### 2. 重構金鑰產生函數
將金鑰產生邏輯獨立出來，供加密和解密共用：
```javascript
function generateDESKey() {
    const today = new Date();
    const keyDate = new Date(today);
    keyDate.setDate(keyDate.getDate() - 218);

    const year = keyDate.getFullYear();
    const month = String(keyDate.getMonth() + 1).padStart(2, '0');
    const day = String(keyDate.getDate()).padStart(2, '0');

    return `${year}${month}${day}`;
}
```

#### 3. 更新批次查詢流程
新增解密步驟：
```javascript
// 收到 HCT API 回應
const encryptedResponse = await response.text();

// 🔓 解密回應
const xmlText = decryptDES(encryptedResponse);

// 解析 XML
const results = parseXMLResponse(xmlText);
```

### 更新的檔案

1. **ocr-demo.html**
   - 新增 `generateDESKey()` 函數
   - 新增 `decryptDES()` 函數
   - 修改 `batchUpdateStatus()` 加入解密步驟

2. **test-api.html**
   - 新增 `generateDESKey()` 函數
   - 新增 `decryptDES()` 函數
   - 更新測試流程顯示解密結果

### 完整的資料流程

```
┌─────────────────────────────────────────────────┐
│ 1. 前端建立查詢 XML                              │
│    <qrylist>                                    │
│      <order orderid="6709244651"></order>       │
│    </qrylist>                                   │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│ 2. DES CBC 加密（使用今天-218天作為金鑰）         │
│    → BASE64 編碼                                │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│ 3. 發送到代理伺服器                              │
│    http://localhost:3000?no=加密內容&v=驗證碼   │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│ 4. 代理伺服器轉發到 HCT API                      │
│    https://hctapiweb.hct.com.tw/...             │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│ 5. HCT API 回傳加密的 XML                        │
│    (BASE64 編碼的加密內容)                       │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│ 6. 前端 DES CBC 解密 ✨ 新增步驟                 │
│    → 取得明文 XML                               │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│ 7. 解析 XML 取得貨態資訊                         │
│    <orders ordersid="6709244651">               │
│      <order status_code="H01" status="順利送達"/>│
│    </orders>                                    │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│ 8. 對應狀態碼並更新介面                          │
│    H01 → 順利送達                               │
│    → 卡片背景變灰色                             │
└─────────────────────────────────────────────────┘
```

### 加密規格

| 項目 | 說明 |
|------|------|
| 演算法 | DES |
| 模式 | CBC |
| Padding | PKCS7 |
| 金鑰來源 | 查詢日期 - 218 天 (yyyyMMdd) |
| 金鑰長度 | 8 bytes |
| IV | PEBQNLTU (固定值) |
| 編碼 | BASE64 |

### 測試方式

1. **啟動代理伺服器**
   ```bash
   node proxy-server.js
   ```

2. **測試解密功能**
   - 開啟 `test-api.html`
   - 輸入貨號：6709244651,6706880246
   - 點擊「測試查詢」
   - 應該可以看到解密後的 XML 內容

3. **測試批次更新**
   - 開啟 `ocr-demo.html`
   - 上傳標籤或使用現有標籤
   - 點擊「批次更新貨態」
   - 貨態應該會自動更新

### 預期結果

- ✅ 能看到解密後的 XML 內容
- ✅ 能正確解析貨態資訊
- ✅ 自動更新下拉選單的貨態
- ✅「順利送達」時卡片背景變灰色
- ✅ 更新後自動儲存到 localStorage

### 注意事項

1. **金鑰每日更新**
   - 金鑰是動態計算的（今天日期 - 218 天）
   - 無需手動更新金鑰
   - 加密和解密使用相同的金鑰

2. **時區問題**
   - JavaScript Date 使用本機時區
   - 確保系統時間正確

3. **錯誤處理**
   - 解密失敗會顯示錯誤訊息
   - 檢查 Console 查看詳細錯誤資訊

### 下次測試重點

- [ ] 驗證解密功能是否正常
- [ ] 確認 XML 解析是否正確
- [ ] 檢查狀態碼對應是否準確
- [ ] 測試不同貨態的更新效果
- [ ] 驗證「順利送達」的灰色背景效果

---

更新時間：2025-10-24
更新內容：新增 DES 解密功能以正確處理 HCT API 回應
