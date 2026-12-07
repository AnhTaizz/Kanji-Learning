# Báo cáo họ biểu âm có nguồn (N3) — Phase 10.5D.3

- **Tổng trích xuất thô N3 (`kanji-db-data` + `kanjium`):** `220` mục.
- **Đủ điều kiện `phonetic-relationship`:** `132` claim trên **`73` chữ N3** (`128` claim trên `70` chữ thuộc 8 batch candidate + `4` claim trên `3` chữ giữ ở `needs-evidence`: `望、様、球`).
- **Bị loại do không thỏa điều kiện nguồn + KanjiVG + On overlap:** `88` mục.

## Chuẩn 5 phân biệt quan hệ

- `physical-component`: Thành phần vật lý có nodeId & strokeIds xác định trực tiếp trong KanjiVG (không partial).
- `mnemonic-association`: Nhãn hình ảnh học tập để ghi nhớ nét/bộ, không mặc định là nghĩa từ điển hay từ nguyên.
- `semantic-relationship`: Quan hệ gợi nghĩa khi và chỉ khi có nguồn Nhật kiểm định cho phép vai trò semantic-relationship.
- `phonetic-relationship`: Quan hệ biểu âm có nguồn (kanji-db-data / kanjium CC BY-SA 4.0) kèm trùng âm On hiện đại KANJIDIC2 và đúng 1 full KanjiVG occurrence.
- `historical-etymology`: Lịch sử cấu tạo chữ Hán cổ — ngoài phạm vi suy diễn nếu thiếu nguồn Nhật chuẩn.

## Liên kết họ biểu âm giữa N5–N4 và N3 (trích xuất trực tiếp từ dữ liệu)

- `丁 (チョウ)`: **町** (`N4`) ↔ **頂** (`N3`, candidate).
- `化 (カ)`: **花** (`N4`) ↔ **靴** (`N3`, candidate).
- `己 (キ)`: **起** (`N4`) ↔ **記** (`N3`, candidate).
- `羊 (ヨウ)`: **洋** (`N4`) ↔ **様** (`N3`, needs-evidence).

### Họ biểu âm có thành phần gốc thuộc N5–N4

- Thành phần `京` (`N4`) → **景** ([ケイ], candidate).
- Thành phần `会` (`N4`) → **絵** ([カイ・エ], candidate).
- Thành phần `先` (`N5`) → **洗** ([セン], candidate).
- Thành phần `動` (`N4`) → **働** ([ドウ], candidate).
- Thành phần `半` (`N5`) → **判** ([ハン], candidate).
- Thành phần `古` (`N4`) → **居** ([コ], candidate).
- Thành phần `度` (`N4`) → **渡** ([ト], candidate).
- Thành phần `方` (`N4`) → **放** ([ホウ], candidate)・**訪** ([ホウ], candidate).
- Thành phần `正` (`N4`) → **政** ([セイ・ショウ], candidate).
- Thành phần `生` (`N5`) → **性** ([セイ・ショウ], candidate).
- Thành phần `青` (`N4`) → **情** ([セイ], candidate)・**晴** ([セイ], candidate)・**精** ([セイ・ショウ], candidate)・**静** ([セイ], candidate).
- Lưu ý: không sửa snapshot của 249 primary đã xuất bản và không suy diễn âm On chỉ từ thành phần tương tự.

## Các họ biểu âm hợp lệ trong N3 (kết nối N5–N4 liên quan)

| Thành phần biểu âm | Cấp | Âm On TP | Chữ N3 (On trùng · nguồn · trạng thái) | Liên kết N5–N4 |
| :---: | :---: | --- | --- | --- |
| 丁 | N1 | チョウ、テイ、チン、トウ、チ | 頂 (チョウ · kanji-db-data, kanjium, candidate) | 町 (チョウ, N4) |
| 且 | N1 | ショ、ソ、ショウ | 祖 (ソ · kanji-db-data, kanjium, candidate); 組 (ソ · kanji-db-data, kanjium, candidate) | — |
| 亡 | N3 | ボウ、モウ | 忘 (ボウ · kanji-db-data, kanjium, candidate); 忙 (ボウ・モウ · kanji-db-data, kanji-db-data, kanjium, candidate); 望 (ボウ・モウ · kanjium, needs-evidence) | — |
| 京 | N4 | キョウ、ケイ、キン | 景 (ケイ · kanjium, candidate) | — |
| 令 | N2 | レイ | 冷 (レイ · kanji-db-data, kanjium, candidate) | — |
| 会 | N4 | カイ、エ | 絵 (カイ・エ · kanjium, candidate) | — |
| 先 | N5 | セン | 洗 (セン · kanji-db-data, kanjium, candidate) | — |
| 共 | N3 | キョウ | 供 (キョウ · kanji-db-data, kanjium, candidate) | — |
| 到 | N3 | トウ | 倒 (トウ · kanjium, candidate) | — |
| 則 | N2 | ソク | 側 (ソク · kanji-db-data, kanjium, candidate) | — |
| 動 | N4 | ドウ | 働 (ドウ · kanjium, candidate) | — |
| 包 | N2 | ホウ | 抱 (ホウ · kanji-db-data, kanjium, candidate) | — |
| 化 | N3 | カ、ケ | 靴 (カ · kanji-db-data, kanjium, candidate) | 花 (カ・ケ, N4) |
| 半 | N5 | ハン | 判 (ハン · kanji-db-data, kanjium, candidate) | — |
| 及 | N1 | キュウ | 吸 (キュウ · kanji-db-data, kanjium, candidate) | — |
| 取 | N3 | シュ | 最 (シュ · kanji-db-data, candidate) | — |
| 古 | N4 | コ | 居 (コ · kanji-db-data, candidate) | — |
| 召 | N2 | ショウ | 招 (ショウ · kanji-db-data, kanjium, candidate) | — |
| 各 | N2 | カク | 客 (カク · kanji-db-data, kanjium, candidate); 格 (カク · kanji-db-data, kanjium, candidate) | — |
| 呈 | N1 | テイ | 程 (テイ · kanji-db-data, kanjium, candidate) | — |
| 呉 | N1 | ゴ | 誤 (ゴ · kanjium, candidate) | — |
| 奇 | N1 | キ | 寄 (キ · kanji-db-data, kanjium, candidate) | — |
| 奴 | N1 | ド | 努 (ド · kanji-db-data, kanjium, candidate); 怒 (ド · kanji-db-data, kanjium, candidate) | — |
| 己 | N1 | コ、キ | 記 (キ · kanji-db-data, kanjium, candidate) | 起 (キ, N4) |
| 布 | N2 | フ、ホ | 怖 (フ・ホ · kanjium, candidate) | — |
| 帝 | N1 | テイ | 諦 (テイ · kanji-db-data, kanjium, candidate) | — |
| 幾 | N3 | キ | 機 (キ · kanji-db-data, kanjium, candidate) | — |
| 度 | N4 | ド、ト、タク | 渡 (ト · kanjium, candidate) | — |
| 廷 | N1 | テイ | 庭 (テイ · kanji-db-data, kanjium, candidate) | — |
| 忍 | N1 | ニン | 認 (ニン · kanjium, candidate) | — |
| 憂 | N1 | ユウ | 優 (ユウ · kanji-db-data, kanjium, candidate) | — |
| 才 | N3 | サイ | 財 (サイ · kanji-db-data, kanjium, candidate) | — |
| 敬 | N2 | ケイ、キョウ | 警 (ケイ · kanji-db-data, kanjium, candidate) | — |
| 斉 | N1 | セイ、サイ | 済 (サイ・セイ · kanji-db-data, kanjium, candidate) | — |
| 方 | N4 | ホウ | 放 (ホウ · kanji-db-data, kanjium, candidate); 訪 (ホウ · kanji-db-data, kanjium, candidate) | — |
| 旨 | N1 | シ | 指 (シ · kanji-db-data, kanjium, candidate) | — |
| 曽 | N1 | ソウ、ソ、ゾウ | 増 (ゾウ · kanjium, candidate) | — |
| 束 | N3 | ソク | 速 (ソク · kanjium, candidate) | — |
| 次 | N3 | ジ、シ | 資 (シ · kanji-db-data, kanjium, candidate) | — |
| 正 | N4 | セイ、ショウ | 政 (セイ・ショウ · kanji-db-data, kanji-db-data, kanjium, candidate) | — |
| 民 | N3 | ミン | 眠 (ミン · kanji-db-data, kanjium, candidate) | — |
| 永 | N2 | エイ | 泳 (エイ · kanjium, candidate) | — |
| 求 | N3 | キュウ、グ | 球 (キュウ · kanji-db-data, kanjium, needs-evidence) | — |
| 生 | N5 | セイ、ショウ | 性 (セイ・ショウ · kanji-db-data, kanji-db-data, kanjium, candidate) | — |
| 甫 | N1 | ホ、フ | 捕 (ホ · kanji-db-data, kanjium, candidate) | — |
| 申 | N3 | シン | 神 (シン · kanji-db-data, kanjium, candidate) | — |
| 皮 | N2 | ヒ | 彼 (ヒ · kanji-db-data, kanjium, candidate); 疲 (ヒ · kanji-db-data, kanjium, candidate) | — |
| 相 | N3 | ソウ、ショウ | 想 (ソウ · kanji-db-data, kanjium, candidate); 箱 (ソウ · kanji-db-data, candidate) | — |
| 矛 | N1 | ム、ボウ | 務 (ム · kanjium, candidate) | — |
| 祭 | N2 | サイ | 際 (サイ · kanji-db-data, kanjium, candidate) | — |
| 系 | N1 | ケイ | 係 (ケイ · kanjium, candidate) | — |
| 羊 | N1 | ヨウ | 様 (ヨウ · kanjium, needs-evidence) | 洋 (ヨウ, N4) |
| 義 | N1 | ギ | 議 (ギ · kanji-db-data, kanjium, candidate) | — |
| 肖 | N1 | ショウ | 消 (ショウ · kanji-db-data, kanjium, candidate) | — |
| 苗 | N1 | ビョウ、ミョウ | 猫 (ビョウ · kanji-db-data, kanjium, candidate) | — |
| 豆 | N1 | トウ、ズ | 登 (トウ · kanji-db-data, kanjium, candidate); 頭 (トウ・ズ · kanji-db-data, kanjium, candidate) | — |
| 貫 | N1 | カン | 慣 (カン · kanji-db-data, kanjium, candidate) | — |
| 責 | N3 | セキ | 積 (セキ · kanji-db-data, kanjium, candidate) | — |
| 青 | N4 | セイ、ショウ | 情 (セイ · kanji-db-data, kanjium, candidate); 晴 (セイ · kanji-db-data, kanjium, candidate); 精 (セイ・ショウ · kanji-db-data, kanji-db-data, kanjium, candidate); 静 (セイ · kanji-db-data, kanjium, candidate) | — |
| 非 | N3 | ヒ | 悲 (ヒ · kanji-db-data, kanjium, candidate) | — |
| 黄 | N2 | コウ、オウ | 横 (オウ · kanji-db-data, kanjium, candidate) | — |

## Các mục nguồn thô không đủ điều kiện (không tự suy diễn biểu âm)

| Chữ | Thành phần nguồn | Nguồn (Locator) | On mục tiêu | On thành phần | Trùng On | Full Occ | Lý do loại |
| :---: | :---: | --- | --- | --- | --- | :---: | --- |
| 宅 | 乇 | kanji-db-data (`data/phonetic-series.tsv#line=146`) | タク | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 昨 | 乍 | kanji-db-data (`data/phonetic-series.tsv#line=155`) | サク | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 論 | 侖 | kanji-db-data (`data/phonetic-series.tsv#line=506`) | ロン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 期 | 其 | kanji-db-data (`data/phonetic-series.tsv#line=644`) | キ、ゴ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 構 | 冓 | kanji-db-data (`data/phonetic-series.tsv#line=724`) | コウ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 脇 | 劦 | kanji-db-data (`data/phonetic-series.tsv#line=849`) | キョウ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 掛 | 卦 | kanji-db-data (`data/phonetic-series.tsv#line=1041`) | カイ、ケイ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 誤 | 吴 | kanji-db-data (`data/phonetic-series.tsv#line=1426`) | ゴ | — | — | Không | Thiếu full occurrence đơn |
| 感 | 咸 | kanji-db-data (`data/phonetic-series.tsv#line=1484`) | カン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 過 | 咼 | kanji-db-data (`data/phonetic-series.tsv#line=1496`) | カ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 鍋 | 咼 | kanji-db-data (`data/phonetic-series.tsv#line=1498`) | カ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 適 | 啇 | kanji-db-data (`data/phonetic-series.tsv#line=1535`) | テキ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 任 | 壬 | kanji-db-data (`data/phonetic-series.tsv#line=1705`) | ニン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 降 | 夅 | kanji-db-data (`data/phonetic-series.tsv#line=1718`) | コウ、ゴ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 決 | 夬 | kanji-db-data (`data/phonetic-series.tsv#line=1798`) | ケツ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 浮 | 孚 | kanji-db-data (`data/phonetic-series.tsv#line=2066`) | フ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 恐 | 巩 | kanji-db-data (`data/phonetic-series.tsv#line=2493`) | キョウ | — | — | Không | Thiếu full occurrence đơn |
| 越 | 戉 | kanji-db-data (`data/phonetic-series.tsv#line=2943`) | エツ、オツ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 識 | 戠 | kanji-db-data (`data/phonetic-series.tsv#line=3011`) | シキ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 職 | 戠 | kanji-db-data (`data/phonetic-series.tsv#line=3015`) | ショク、ソク | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 遊 | 斿 | kanji-db-data (`data/phonetic-series.tsv#line=3182`) | ユウ、ユ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 婚 | 昏 | kanji-db-data (`data/phonetic-series.tsv#line=3283`) | コン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 陽 | 昜 | kanji-db-data (`data/phonetic-series.tsv#line=3311`) | ヨウ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 福 | 畐 | kanji-db-data (`data/phonetic-series.tsv#line=4107`) | フク | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 偶 | 禺 | kanji-db-data (`data/phonetic-series.tsv#line=4468`) | グウ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 園 | 袁 | kanji-db-data (`data/phonetic-series.tsv#line=5004`) | エン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 遠 | 袁 | kanji-db-data (`data/phonetic-series.tsv#line=5005`) | エン、オン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 確 | 隺 | kanji-db-data (`data/phonetic-series.tsv#line=5432`) | カク、コウ | — | — | Không | Thiếu full occurrence đơn |
| 違 | 韋 | kanji-db-data (`data/phonetic-series.tsv#line=5585`) | イ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 偉 | 韋 | kanji-db-data (`data/phonetic-series.tsv#line=5587`) | イ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 籠 | 龍 | kanji-db-data (`data/phonetic-series.tsv#line=5731`) | ロウ、ル | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 偉 | 韋 | kanjium (`data/source_files/kanjidict.txt#line=46`) | イ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 違 | 韋 | kanjium (`data/source_files/kanjidict.txt#line=67`) | イ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 園 | 袁 | kanjium (`data/source_files/kanjidict.txt#line=158`) | エン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 遠 | 袁 | kanjium (`data/source_files/kanjidict.txt#line=177`) | エン、オン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 過 | 咼 | kanjium (`data/source_files/kanjidict.txt#line=253`) | カ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 割 | 害 | kanjium (`data/source_files/kanjidict.txt#line=350`) | カツ | ガイ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 活 | 舌 | kanjium (`data/source_files/kanjidict.txt#line=354`) | カツ | ゼツ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 観 | 𮥶 | kanjium (`data/source_files/kanjidict.txt#line=425`) | カン | — | — | Không | Thiếu full occurrence đơn |
| 関 | 門 | kanjium (`data/source_files/kanjidict.txt#line=432`) | カン | モン | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 期 | 其 | kanjium (`data/source_files/kanjidict.txt#line=468`) | キ、ゴ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 僅 | 𦰌 | kanjium (`data/source_files/kanjidict.txt#line=611`) | キン、ゴン | — | — | Không | Thiếu full occurrence đơn |
| 勤 | 𦰌 | kanjium (`data/source_files/kanjidict.txt#line=612`) | キン、ゴン | — | — | Không | Thiếu full occurrence đơn |
| 偶 | 禺 | kanjium (`data/source_files/kanjidict.txt#line=650`) | グウ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 経 | 圣 | kanjium (`data/source_files/kanjidict.txt#line=706`) | ケイ、キョウ、キン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 決 | 夬 | kanjium (`data/source_files/kanjidict.txt#line=730`) | ケツ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 険 | 㑒 | kanjium (`data/source_files/kanjidict.txt#line=769`) | ケン | — | — | Không | Thiếu full occurrence đơn |
| 候 | 侯 | kanjium (`data/source_files/kanjidict.txt#line=837`) | コウ | コウ | コウ | Không | Thiếu full occurrence đơn |
| 構 | 冓 | kanjium (`data/source_files/kanjidict.txt#line=875`) | コウ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 港 | 共 | kanjium (`data/source_files/kanjidict.txt#line=879`) | コウ | キョウ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 婚 | 昏 | kanjium (`data/source_files/kanjidict.txt#line=947`) | コン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 差 | 左 | kanjium (`data/source_files/kanjidict.txt#line=965`) | サ | サ、シャ | サ | Không | Thiếu full occurrence đơn |
| 座 | 坐 | kanjium (`data/source_files/kanjidict.txt#line=974`) | ザ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 昨 | 乍 | kanjium (`data/source_files/kanjidict.txt#line=1022`) | サク | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 師 | 市 | kanjium (`data/source_files/kanjidict.txt#line=1087`) | シ | シ | シ | Không | Thiếu full occurrence đơn |
| 識 | 戠 | kanjium (`data/source_files/kanjidict.txt#line=1145`) | シキ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 種 | 重 | kanjium (`data/source_files/kanjidict.txt#line=1207`) | シュ | ジュウ、チョウ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 術 | 朮 | kanjium (`data/source_files/kanjidict.txt#line=1271`) | ジュツ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 緒 | 者 | kanjium (`data/source_files/kanjidict.txt#line=1301`) | ショ、チョ | シャ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 除 | 余 | kanjium (`data/source_files/kanjidict.txt#line=1314`) | ジョ、ジ | ヨ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 職 | 戠 | kanjium (`data/source_files/kanjidict.txt#line=1416`) | ショク、ソク | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 寝 | 𠬶 | kanjium (`data/source_files/kanjidict.txt#line=1428`) | シン | — | — | Không | Thiếu full occurrence đơn |
| 説 | 兑 | kanjium (`data/source_files/kanjidict.txt#line=1570`) | セツ、ゼイ | — | — | Không | Thiếu full occurrence đơn |
| 選 | 巽 | kanjium (`data/source_files/kanjidict.txt#line=1608`) | セン | ソン | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 窓 | 忩 | kanjium (`data/source_files/kanjidict.txt#line=1673`) | ソウ、ス | — | — | Không | Thiếu full occurrence đơn |
| 宅 | 乇 | kanjium (`data/source_files/kanjidict.txt#line=1772`) | タク | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 値 | 直 | kanjium (`data/source_files/kanjidict.txt#line=1831`) | チ | チョク、ジキ、ジカ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 置 | 直 | kanjium (`data/source_files/kanjidict.txt#line=1840`) | チ | チョク、ジキ、ジカ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 調 | 周 | kanjium (`data/source_files/kanjidict.txt#line=1900`) | チョウ | シュウ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 痛 | 甬 | kanjium (`data/source_files/kanjidict.txt#line=1923`) | ツウ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 適 | 啇 | kanjium (`data/source_files/kanjidict.txt#line=1986`) | テキ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 点 | 占 | kanjium (`data/source_files/kanjidict.txt#line=2006`) | テン | セン | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 途 | 余 | kanjium (`data/source_files/kanjidict.txt#line=2025`) | ト | ヨ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 都 | 者 | kanjium (`data/source_files/kanjidict.txt#line=2026`) | ト、ツ | シャ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 逃 | 兆 | kanjium (`data/source_files/kanjidict.txt#line=2076`) | トウ | チョウ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 任 | 壬 | kanjium (`data/source_files/kanjidict.txt#line=2166`) | ニン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 破 | 皮 | kanjium (`data/source_files/kanjidict.txt#line=2205`) | ハ | ヒ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 杯 | 不 | kanjium (`data/source_files/kanjidict.txt#line=2215`) | ハイ | フ、ブ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 犯 | 㔾 | kanjium (`data/source_files/kanjidict.txt#line=2296`) | ハン、ボン | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 晩 | 免 | kanjium (`data/source_files/kanjidict.txt#line=2309`) | バン | メン | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 福 | 畐 | kanjium (`data/source_files/kanjidict.txt#line=2445`) | フク | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 腹 | 复 | kanjium (`data/source_files/kanjidict.txt#line=2446`) | フク | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 暮 | 莫 | kanjium (`data/source_files/kanjidict.txt#line=2519`) | ボ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 陽 | 昜 | kanjium (`data/source_files/kanjidict.txt#line=2785`) | ヨウ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 欲 | 谷 | kanjium (`data/source_files/kanjidict.txt#line=2789`) | ヨク | コク | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 落 | 各 | kanjium (`data/source_files/kanjidict.txt#line=2804`) | ラク | カク | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 流 | 㐬 | kanjium (`data/source_files/kanjidict.txt#line=2834`) | リュウ、ル | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 留 | 卯 | kanjium (`data/source_files/kanjidict.txt#line=2837`) | リュウ、ル | ボウ、モウ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
