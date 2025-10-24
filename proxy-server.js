// HCT API 代理伺服器
// 用於解決 CORS 跨域問題

const http = require('http');
const https = require('https');
const url = require('url');

const PORT = 3000;

const server = http.createServer((req, res) => {
    // 設定 CORS 標頭
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // 處理 OPTIONS 預檢請求
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    // 只允許 GET 請求
    if (req.method !== 'GET') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('僅支援 GET 請求');
        return;
    }

    // 解析請求參數
    const parsedUrl = url.parse(req.url, true);
    const query = parsedUrl.query;

    if (!query.no || !query.v) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('缺少必要參數：no 和 v');
        return;
    }

    // 建立 HCT API 請求
    const hctUrl = `https://hctapiweb.hct.com.tw/phone/searchGoods_Main_Xml.ashx?no=${encodeURIComponent(query.no)}&v=${encodeURIComponent(query.v)}`;

    console.log('\n========================================');
    console.log('收到代理請求');
    console.log('時間:', new Date().toISOString());
    console.log('目標 URL:', hctUrl);
    console.log('========================================\n');

    // 轉發請求到 HCT API
    https.get(hctUrl, (hctRes) => {
        let data = '';

        hctRes.on('data', (chunk) => {
            data += chunk;
        });

        hctRes.on('end', () => {
            console.log('✓ HCT API 回應狀態:', hctRes.statusCode);
            console.log('✓ 回應長度:', data.length, '字元');
            console.log('✓ 回應內容預覽:', data.substring(0, 200), '...\n');

            // 回傳給前端
            res.writeHead(hctRes.statusCode, {
                'Content-Type': 'text/xml; charset=utf-8',
                'Access-Control-Allow-Origin': '*'
            });
            res.end(data);
        });

    }).on('error', (error) => {
        console.error('❌ HCT API 請求失敗:', error.message);

        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`代理伺服器錯誤: ${error.message}`);
    });
});

server.listen(PORT, () => {
    console.log('========================================');
    console.log('🚀 HCT API 代理伺服器啟動成功！');
    console.log('========================================');
    console.log(`監聽埠號: ${PORT}`);
    console.log(`代理位址: http://localhost:${PORT}`);
    console.log('========================================\n');
    console.log('按 Ctrl+C 停止伺服器\n');
});

// 優雅關閉
process.on('SIGINT', () => {
    console.log('\n\n========================================');
    console.log('正在關閉代理伺服器...');
    console.log('========================================\n');
    server.close(() => {
        console.log('✓ 代理伺服器已關閉');
        process.exit(0);
    });
});
