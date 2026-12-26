# 私有素材接入

公開倉庫不包含原作照片、人物照片、歷史設計原圖、簽收圖與裝置網格。私有素材包包含與倉庫相同的 apps/digital-museum/r06/site/ 相對路徑。

1. 取得對應版本的私有素材包 PO-R06-Unified-Private-Overlay.zip，核對交付 SHA-256。
2. 解壓至倉庫根目錄，僅在本地覆蓋 media.js 並加入素材；勿將素材提交至公開倉庫。
3. 依 ASSETS-SHA256.txt 在 site/ 下核對素材。啟動本地 HTTP 服務。

私有 media.js 啟用原作與設計圖。提交程式碼前請還原公開版 media.js，避免提交私有檔案清單。公開 media.js 保持 false，提供占位與策展導覽。完整反面、實體尺寸及獨立鳳凰母版仍待核實。手機真機與正式發布尚未驗收。
