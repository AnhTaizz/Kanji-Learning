# Nhóm cấu tạo, cặp dễ nhầm & Tương đồng hình dáng N3 — Phase 10.5D.3

> **Nguyên tắc tách lớp dữ liệu:** Nhóm dễ nhầm biên tập (curated confusion groups), độ tương đồng hình dáng ngoài nguồn (kanji-db-data similar-kanji.tsv), họ thành phần cấu tạo KanjiVG, và họ biểu âm có nguồn được tách hoàn toàn độc lập; tuyệt đối không đánh đồng tương đồng mặt chữ với quan hệ biểu âm hay từ nguyên.

## 1. Nhóm dễ nhầm được biên tập sẵn (`data/learning-curated.json`: `9` nhóm chạm N3)

| ID nhóm | Loại | Thành viên | Giải thích đối chiếu | Trạng thái duyệt |
| --- | --- | --- | --- | --- |
| `confusion:672A-672B` | `curated-shape-confusion` | 未 (N3) · 末 (N3) | Hai nét ngang đổi tương quan độ dài: 未 ngang trên ngắn hơn ngang dưới; 末 ngang trên dài hơn ngang dưới. | `agent-source-review-independent-review-pending` |
| `confusion:738B-7389` | `curated-shape-confusion` | 王 (N3) · 玉 (N2) | 玉 có thêm chấm ở phía phải bên dưới; 王 không có chấm đó. | `agent-source-review-independent-review-pending` |
| `confusion:53F3-77F3` | `curated-shape-confusion` | 右 (N5) · 石 (N3) | 右 có nét ngang đi qua vùng nét xiên; ở 石 nét ngang nằm phía trên chỗ bắt đầu nét xiên. So hai nét đầu. | `agent-source-review-independent-review-pending` |
| `confusion:5927-592A` | `curated-shape-confusion` | 大 (N5) · 太 (N3) | 太 có chấm ở phía dưới giữa; 大 không có chấm. Đây là đối chiếu hình dạng, không suy nghĩa từ dấu chấm. | `agent-source-review-independent-review-pending` |
| `confusion:592A-72AC` | `curated-shape-confusion` | 太 (N3) · 犬 (N4) | Chấm của 太 ở phía dưới giữa; chấm của 犬 ở phía trên phải. | `agent-source-review-independent-review-pending` |
| `confusion:7530-7531-7532-7533` | `curated-shape-confusion` | 田 (N4) · 由 (N3) · 甲 (N1) · 申 (N3) | Cùng dạng khung với nét dọc, nhưng nét dọc nhô lên, nhô xuống hoặc xuyên cả hai đầu khác nhau. So toàn bộ đường viền và nét dọc. | `agent-source-review-independent-review-pending` |
| `confusion:91D1-5168` | `curated-shape-confusion` | 金 (N5) · 全 (N3) | Phần dưới 金 có các nét chéo nhỏ hai bên; 全 có phần 王 theo nguồn, không có cặp nét nhỏ giống 金. | `agent-source-review-independent-review-pending` |
| `confusion:6E05-6674-60C5` | `curated-shape-confusion` | 清 (N2) · 晴 (N3) · 情 (N3) | Cùng nhãn 青 phía phải; bên trái lần lượt 氵, 日 và 忄. Không suy rằng ba chữ có cùng nghĩa. | `agent-source-review-independent-review-pending` |
| `confusion:6253-753A` | `curated-shape-confusion` | 打 (N3) · 町 (N4) | Cùng 丁 bên phải; bên trái là 扌 trong 打 và 田 trong 町. | `agent-source-review-independent-review-pending` |

## 2. Độ tương đồng hình dáng từ nguồn ngoài (`kanji-db-data/data/similar-kanji.tsv`: `119` chữ N3 / `205` cặp)

- Ghi chú: đây là độ tương đồng thuật toán/kho ngoài (`one-part` / `two-parts`), **không** phải nhóm lỗi biên tập và **không** phải quan hệ biểu âm/từ nguyên.

| Chữ N3 | Top chữ tương đồng theo `kanji-db-data` (cấp · loại khớp) |
| :---: | --- |
| 任 | 妊 (N1, one-part) |
| 位 | 拉 (N1, one-part), 泣 (N1, one-part) |
| 余 | 合 (N3, one-part), 命 (N3, one-part), 条 (N1, one-part), 茶 (N4, one-part) |
| 供 | 洪 (N1, one-part) |
| 便 | 梗 (N1, one-part) |
| 係 | 孫 (N2, one-part) |
| 値 | 植 (N2, one-part), 殖 (N1, one-part) |
| 側 | 測 (N2, one-part) |
| 偶 | 隅 (N2, one-part) |
| 光 | 尚 (N1, one-part), 当 (N3, one-part), 肖 (N1, one-part) |
| 全 | 呈 (N1, one-part) |
| 内 | 大 (N5, one-part), 夫 (N3, one-part), 央 (N2, one-part), 巾 (N2, one-part), 火 (N5, one-part) |
| 到 | 致 (N1, one-part) |
| 刻 | 劾 (N1, one-part) |
| 加 | 如 (N1, one-part) |
| 努 | 怒 (N3, one-part) |
| 労 | 学 (N5, one-part), 栄 (N2, one-part) |
| 危 | 欠 (N3, one-part), 色 (N4, one-part), 角 (N2, one-part) |
| 反 | 友 (N5, one-part), 后 (N1, one-part), 斤 (N1, one-part), 爪 (N2, one-part) |
| 収 | 双 (N2, one-part), 奴 (N1, one-part) |
| 取 | 叔 (N1, one-part), 叙 (N1, one-part) |
| 可 | 句 (N1, one-part) |
| 号 | 考 (N4, one-part) |
| 合 | 余 (N3, one-part), 命 (N3, one-part) |
| 向 | 尚 (N1, one-part) |
| 告 | 先 (N5, one-part) |
| 命 | 余 (N3, one-part), 合 (N3, one-part) |
| 和 | 如 (N1, one-part), 知 (N4, one-part) |
| 喜 | 嘉 (N1, one-part) |
| 在 | 存 (N3, one-part) |
| 報 | 執 (N1, one-part) |
| 声 | 吉 (N1, one-part), 志 (N1, one-part) |
| 変 | 夏 (N4, one-part), 恋 (N2, one-part), 麦 (N2, one-part) |
| 夫 | 内 (N3, one-part), 半 (N5, one-part), 大 (N5, one-part), 央 (N2, one-part), 火 (N5, one-part) |
| 失 | 牛 (N4, one-part) |
| 婦 | 帰 (N4, one-part), 掃 (N2, one-part) |
| 存 | 在 (N3, one-part) |
| 守 | 寺 (N2, one-part), 寿 (N2, one-part) |
| 定 | 是 (N1, one-part) |
| 寒 | 塞 (N2, one-part) |
| 差 | 着 (N4, one-part), 羞 (N1, one-part) |
| 師 | 帥 (N1, one-part) |
| 常 | 党 (N2, one-part), 掌 (N1, one-part) |
| 幸 | 圭 (N1, one-part), 寺 (N2, one-part), 走 (N4, one-part) |
| 当 | 光 (N3, one-part), 尚 (N1, one-part), 肖 (N1, one-part) |
| 形 | 刑 (N1, one-part) |
| 忘 | 妄 (N1, one-part), 盲 (N1, one-part) |
| 念 | 含 (N2, one-part) |
| 怒 | 努 (N3, one-part) |
| 息 | 臭 (N1, one-part) |
| 悲 | 斐 (N1, one-part) |
| 愛 | 舜 (N1, one-part) |
| 才 | 乃 (N1, one-part), 入 (N5, one-part), 刀 (N1, one-part), 寸 (N1, one-part), 牙 (N1, one-part), 矛 (N1, one-part) |
| 払 | 仏 (N2, one-part), 弘 (N1, one-part), 私 (N4, one-part) |
| 押 | 岬 (N1, one-part) |
| 指 | 脂 (N2, one-part) |
| 探 | 深 (N3, one-part) |
| 支 | 古 (N4, one-part), 土 (N5, one-part), 士 (N1, one-part) |
| 放 | 於 (N1, one-part), 施 (N1, one-part) |
| 暮 | 募 (N2, one-part), 幕 (N1, one-part), 慕 (N1, one-part) |
| 曲 | 由 (N3, one-part) |
| 期 | 朔 (N1, one-part), 朝 (N4, one-part), 欺 (N1, one-part) |
| 未 | 木 (N5, one-part), 末 (N3, same-structure), 朱 (N1, one-part), 束 (N3, one-part) |
| 末 | 木 (N5, one-part), 未 (N3, same-structure), 朱 (N1, one-part), 束 (N3, one-part) |
| 束 | 未 (N3, one-part), 末 (N3, one-part), 朱 (N1, one-part) |
| 果 | 米 (N3, one-part) |
| 構 | 溝 (N1, one-part) |
| 機 | 磯 (N1, one-part) |
| 欠 | 危 (N3, one-part), 色 (N4, one-part) |
| 残 | 浅 (N2, one-part) |
| 殺 | 刹 (N1, one-part) |
| 民 | 氏 (N1, one-part) |
| 活 | 括 (N1, one-part) |
| 流 | 琉 (N1, one-part), 硫 (N1, one-part) |
| 深 | 探 (N3, one-part) |
| 熱 | 勢 (N2, one-part) |
| 犯 | 氾 (N1, one-part) |
| 状 | 壮 (N1, one-part) |
| 猫 | 描 (N1, one-part) |
| 産 | 彦 (N1, one-part) |
| 由 | 曲 (N3, one-part) |
| 申 | 中 (N5, one-part), 巾 (N2, one-part) |
| 畑 | 細 (N2, one-part) |
| 留 | 貿 (N2, one-part) |
| 登 | 豊 (N2, one-part) |
| 皆 | 習 (N4, one-part) |
| 盗 | 姿 (N1, one-part), 恣 (N1, one-part), 資 (N3, one-part) |
| 石 | 不 (N4, one-part), 右 (N5, one-part) |
| 示 | 元 (N4, one-part), 糸 (N2, one-part) |
| 神 | 伸 (N2, one-part), 紳 (N1, one-part) |
| 福 | 幅 (N2, one-part) |
| 種 | 腫 (N1, one-part) |
| 突 | 臭 (N1, one-part) |
| 箱 | 霜 (N1, one-part) |
| 米 | 半 (N5, one-part), 果 (N3, one-part) |
| 経 | 軽 (N2, one-part) |
| 続 | 読 (N5, one-part) |
| 老 | 壱 (N1, one-part), 孝 (N2, one-part), 考 (N4, one-part), 者 (N4, one-part) |
| 職 | 織 (N1, one-part), 識 (N3, one-part) |
| 脇 | 協 (N2, one-part) |
| 腹 | 復 (N2, one-part), 複 (N2, one-part) |
| 膝 | 漆 (N1, one-part) |
| 船 | 鉛 (N1, one-part) |
| 草 | 卓 (N1, one-part), 章 (N2, one-part) |
| 表 | 毒 (N2, one-part), 素 (N1, one-part), 衣 (N2, one-part), 青 (N4, one-part), 麦 (N2, one-part) |
| 覚 | 営 (N2, one-part), 蛍 (N1, one-part) |
| 記 | 紀 (N1, one-part), 配 (N3, one-part) |
| 論 | 綸 (N1, one-part), 輪 (N2, one-part) |
| 諦 | 締 (N1, one-part) |
| 識 | 織 (N1, one-part), 職 (N3, one-part) |
| 負 | 角 (N2, one-part) |
| 貧 | 盆 (N1, one-part) |
| 責 | 素 (N1, one-part) |
| 資 | 盗 (N3, one-part) |
| 辞 | 梓 (N1, one-part) |
| 部 | 剖 (N1, one-part) |
| 配 | 紀 (N1, one-part), 記 (N3, one-part) |
| 険 | 倹 (N1, one-part), 検 (N1, one-part) |
| 首 | 前 (N5, one-part), 省 (N2, one-part) |

## 3. Họ thành phần cấu tạo chung trong N3 (`100` họ từ 4 chữ N3 trở lên)

| Thành phần KanjiVG | Cấp | Số chữ N3 | Danh sách chữ N3 (trực tiếp / lồng nhau) |
| :---: | :---: | ---: | --- |
| 丿 | radical-only | 81 | 失 必 乗* 争* 任* 便* 係* 働* 光* 処* 利* 務* 危* 向* 君* 否* 吸* 呼* 和* 商* 変* 夫* 宅* 完* 局* 差* 師* 幾* 庭* 役* 恐* 感* 成* 戚* 戦* 投* 抱* 探* 放* 政* 敗* 散* 数* 昔* 昨* 晩* 更* 未* 末* 束* 杯* 機* 歳* 残* 段* 殺* 洗* 深* 熱* 留* 番* 的* 科* 程* 種* 積* 笑* 約* 続* 職* 舞* 説* 論* 識* 警* 議* 費* 越* 追* 願* 飛* |
| 口 | N4 | 77 | 加 可 号 合 向 君 否 吸 吹 告 呼 和 回 束 石 鳴 信* 偉* 割* 命* 商* 喜* 園* 官* 客* 害* 容* 寄* 富* 局* 居* 常* 感* 招* 景* 格* 欲* 治* 活* 点* 登* 破* 確* 福* 程* 給* 船* 若* 苦* 落* 記* 訪* 許* 認* 誤* 説* 調* 談* 論* 諦* 謎* 識* 警* 議* 路* 辞* 速* 過* 違* 遠* 適* 部* 鍋* 険* 難* 頭* 頼* |
| 一 | N5 | 48 | 与 両 更 互* 例* 僅* 光* 冷* 列* 助* 勤* 単* 可* 号* 合* 否* 命* 宅* 実* 寄* 富* 寒* 平* 幾* 得* 念* 感* 戚* 戦* 打* 杯* 構* 機* 歳* 残* 民* 祖* 福* 組* 給* 舞* 葉* 論* 配* 酒* 険* 陽* 頂* |
| 亻 | radical-only | 39 | 他 付 件 任 伝 似 位 例 供 便 係 信 倒 候 値 偉 側 偶 備 僅 働 優 化 在* 存* 宿* 役* 彼* 徒* 得* 御* 権* 確* 術* 観* 進* 雑* 難* 靴* |
| 日 | N5 | 32 | 易 昔 昨 晩 景 晴 暗 曲 更 最 便* 偶* 優* 原* 増* 婚* 宿* 得* 指* 暮* 果* 的* 皆* 緒* 職* 腹* 草* 薬* 識* 都* 陽* 願* |
| 木 | N5 | 32 | 乗 困 未 末 束 杯 果 格 構 様 権 横 機 相 利* 和* 想* 探* 殺* 深* 科* 程* 種* 積* 箱* 膝* 葉* 薬* 術* 速* 雑* 頼* |
| 目 | N4 | 32 | 具 直 相 眠 値* 側* 息* 想* 慣* 敗* 現* 積* 箱* 置* 規* 覚* 観* 負* 財* 貧* 責* 費* 資* 賛* 頂* 頃* 頭* 頼* 顔* 願* 類* 首* |
| 八 | N5 | 31 | 共 供* 側* 具* 寒* 慣* 敗* 期* 横* 港* 演* 積* 突* 窓* 船* 誤* 説* 負* 財* 貧* 責* 費* 資* 賛* 選* 頂* 頃* 頭* 頼* 願* 類* |
| 冖 | radical-only | 31 | 優* 割* 労* 受* 夢* 婦* 宅* 守* 完* 官* 定* 実* 客* 害* 容* 宿* 寄* 富* 寒* 寝* 察* 愛* 探* 深* 演* 確* 突* 窓* 続* 覚* 諦* |
| 丶 | radical-only | 30 | 太 求 似* 単* 幾* 式* 必* 恐* 感* 成* 戚* 戦* 捕* 機* 歳* 残* 泳* 然* 熱* 状* 球* 的* 科* 約* 職* 術* 認* 識* 議* 越* |
| 十 | N5 | 29 | 乗 支 直 値* 働* 判* 単* 報* 居* 席* 平* 幸* 形* 御* 昔* 期* 渡* 満* 種* 置* 苦* 草* 葉* 許* 論* 辞* 適* 靴* 飛* |
| 亠 | radical-only | 25 | 亡 交 市 位* 刻* 商* 変* 対* 忘* 忙* 放* 景* 暗* 望* 流* 済* 産* 籠* 育* 訪* 諦* 辞* 遊* 適* 部* |
| 人 | N5 | 23 | 余 全 内 似* 冷* 刻* 勝* 合* 命* 定* 実* 幾* 座* 念* 機* 決* 疑* 給* 絵* 論* 途* 除* 険* |
| 土 | N5 | 23 | 在 増 幸 倒* 到* 園* 報* 座* 徒* 掛* 構* 法* 煙* 熱* 等* 粧* 経* 緒* 老* 越* 達* 遠* 都* |
| 大 | N5 | 22 | 因 太 夫 戻 突 美 候* 参* 失* 寄* 挨* 暮* 決* 然* 状* 疑* 笑* 規* 賛* 関* 難* 類* |
| 月 | N5 | 22 | 勝 期 育 背 脇 腹 膝 助* 察* 情* 散* 晴* 望* 消* 然* 祖* 籠* 精* 組* 能* 際* 静* |
| 丨 | radical-only | 20 | 引 由 申 候* 内* 単* 収* 向* 否* 師* 戦* 押* 曲* 杯* 果* 演* 神* 表* 袖* 費* |
| 又 | N1 | 20 | 反 収 取 受 支 努* 吸* 報* 寝* 役* 怒* 投* 抜* 最* 段* 殺* 渡* 経* 返* 髪* |
| ⻌ | radical-only | 19 | 込 迎 返 迷 追 退 逃 途 速 連 進 遅 遊 過 達 違 遠 適 選 |
| 厂 | radical-only | 19 | 原 反 備* 危* 席* 幾* 座* 庭* 感* 戚* 機* 歳* 渡* 産* 粧* 越* 返* 顔* 願* |
| 宀 | radical-only | 19 | 宅 守 完 官 定 実 客 害 容 宿 寄 富 寒 寝 察 割* 演* 突* 窓* |
| 氵 | radical-only | 18 | 決 治 法 泳 洗 活 流 浮 消 深 済 渡 港 満 溺 演 酒 落* |
| 貝 | N2 | 18 | 敗 負 財 貧 責 費 資 賛 側* 慣* 積* 頂* 頃* 頭* 頼* 顔* 願* 類* |
| 扌 | radical-only | 17 | 才 打 払 投 折 抜 抱 押 招 拶 指 挨 捕 掛 探 財* 閉* |
| 儿 | radical-only | 15 | 光* 商* 完* 探* 晩* 洗* 深* 熱* 現* 続* 規* 覚* 観* 説* 逃* |
| 艹 | radical-only | 15 | 若 苦 草 落 葉 薬 備* 僅* 勤* 夢* 暮* 満* 猫* 警* 難* |
| 言 | N4 | 15 | 信 記 訪 許 認 誤 説 調 談 論 諦 謎 識 警 議 |
| 亅 | radical-only | 14 | 予* 争* 務* 可* 呼* 変* 寄* 才* 打* 議* 財* 閉* 静* 頂* |
| 厶 | radical-only | 14 | 参 払 伝* 倒* 到* 挨* 治* 法* 流* 窓* 絵* 育* 能* 髪* |
| 心 | N4 | 14 | 必 忘 念 怒 恐 恥 息 悲 想 感 優* 愛* 窓* 認* |
| 冂 | radical-only | 13 | 両 内 偶* 向* 商* 常* 構* 満* 調* 論* 過* 適* 鍋* |
| 弋 | radical-only | 13 | 式 成 戚 歳 幾* 感* 戦* 機* 残* 職* 識* 議* 越* |
| 乂 | radical-only | 12 | 更 便* 務* 対* 放* 政* 敗* 散* 数* 殺* 済* 警* |
| 戈 | radical-only | 12 | 成 戚 戦 歳 幾* 感* 機* 残* 職* 識* 議* 越* |
| 𠂉 | radical-only | 11 | 務* 放* 政* 敗* 散* 数* 権* 腹* 観* 警* 遊* |
| 刂 | radical-only | 10 | 列 判 利 到 制 刻 割 例* 倒* 側* |
| 夂 | radical-only | 10 | 処 変 優* 客* 愛* 格* 腹* 落* 路* 降* |
| 力 | N4 | 9 | 加 助 努 労 勤 働* 務* 勝* 脇* |
| 匕 | radical-only | 9 | 化 老 頃 指* 疑* 皆* 背* 能* 靴* |
| 卜 | radical-only | 9 | 定* 御* 戚* 掛* 政* 歯* 歳* 点* 疑* |
| 女 | N5 | 9 | 好 妻 娘 婚 婦 要 努* 怒* 数* |
| 田 | N4 | 9 | 果 畑 留 番 偶* 増* 富* 猫* 福* |
| 立 | N4 | 9 | 位 暗* 産* 籠* 職* 識* 辞* 部* 顔* |
| 米 | N3 | 9 | 粧 精 迷 数* 断* 歯* 番* 謎* 類* |
| 糸 | N2 | 9 | 約 組 経 給 絵 絶 続 緒 係* |
| ⺕ | radical-only | 8 | 当 雪 争* 君* 妻* 婦* 寝* 静* |
| 二 | N5 | 8 | 互 伝* 判* 勝* 完* 済* 絵* 表* |
| 冫 | radical-only | 8 | 冷 次 寒* 溺* 盗* 薬* 資* 逃* |
| 小 | N5 | 8 | 歳 余* 原* 戚* 景* 途* 除* 願* |
| 巾 | N2 | 8 | 市 制* 婦* 師* 席* 常* 怖* 諦* |
| 龶 | radical-only | 8 | 責 割* 害* 情* 晴* 積* 精* 静* |
| 𠂊 | radical-only | 8 | 争 危 成 負 晩* 絶* 解* 静* |
| 䒑 | radical-only | 7 | 報* 差* 幸* 様* 議* 遅* 達* |
| 勹 | radical-only | 7 | 局* 抱* 易* 的* 約* 警* 陽* |
| 攵 | radical-only | 7 | 放 政 敗 散 数 務* 警* |
| 頁 | radical-only | 7 | 頂 頃 頭 頼 顔 願 類 |
| ⻖ | radical-only | 6 | 降 限 除 険 陽 際 |
| 三 | N5 | 6 | 僅* 勤* 実* 寒* 構* 残* |
| 几 | radical-only | 6 | 処 役* 恐* 投* 段* 殺* |
| 卩 | radical-only | 6 | 危* 命* 報* 御* 留* 迎* |
| 士 | N1 | 6 | 声 任* 喜* 庭* 続* 調* |
| 夕 | N4 | 6 | 夢 例* 列* 拶* 残* 舞* |
| 己 | N1 | 6 | 記 配 抱* 港* 絶* 選* |
| 干 | N2 | 6 | 平 報* 幸* 形* 御* 許* |
| 彳 | radical-only | 6 | 役 彼 徒 得 御 術* |
| 白 | N5 | 6 | 的 皆 原* 宿* 薬* 願* |
| 禾 | radical-only | 6 | 利 和 科 程 種 積 |
| 隹 | radical-only | 6 | 進 雑 難 権* 確* 観* |
| マ | radical-only | 5 | 予 冷* 務* 疑* 痛* |
| 乙 | N1 | 5 | 礼 他* 尻* 熱* 雑* |
| 刀 | N1 | 5 | 初 招* 解* 認* 貧* |
| 千 | N5 | 5 | 乗 働* 活* 種* 辞* |
| 寸 | N1 | 5 | 付 守 対 得* 等* |
| 尸 | radical-only | 5 | 尻 局 居 君* 遅* |
| 广 | radical-only | 5 | 席 座 庭 渡* 粧* |
| 廿 | radical-only | 5 | 席* 期* 渡* 葉* 靴* |
| 忄 | radical-only | 5 | 忙 怖 性 情 慣 |
| 欠 | N3 | 5 | 吹 次 欲 盗* 資* |
| 灬 | radical-only | 5 | 点 然 熱 馬 鳴* |
| 羊 | N1 | 5 | 差 様* 議* 遅* 達* |
| 耳 | N3 | 5 | 取 恥 職 餌 最* |
| ⺌ | radical-only | 4 | 光 当 常* 消* |
| ⺍ | radical-only | 4 | 単 労* 戦* 覚* |
| 丁 | N1 | 4 | 可 打 頂 寄* |
| 匸 | radical-only | 4 | 亡 忘* 忙* 望* |
| 各 | N2 | 4 | 客 格 路 落* |
| 囗 | radical-only | 4 | 回 因 困 園 |
| 天 | N5 | 4 | 候* 挨* 疑* 関* |
| 夫 | N3 | 4 | 失 規 賛* 難* |
| 子 | N5 | 4 | 好 存 浮* 遊* |
| 廾 | radical-only | 4 | 曲 昔* 論* 飛* |
| 彡 | radical-only | 4 | 形 参* 顔* 髪* |
| 止 | N4 | 4 | 歯 歳 御* 政* |
| 殳 | radical-only | 4 | 役 投 段 殺 |
| 牛 | N4 | 4 | 件 告 制* 解* |
| 礻 | radical-only | 4 | 礼 祖 神 福 |
| 竹 | N2 | 4 | 笑 等 箱 籠 |
| 艮 | radical-only | 4 | 良 退 限 娘* |
| 見 | N5 | 4 | 現 規 覚 観 |
| 青 | N4 | 4 | 情 晴 精 静 |

## 4. Kiểm tra khả năng đối chiếu qua Comparison hiện có (không phát triển UI mới)

- **9 nhóm dễ nhầm biên tập (`data/learning-curated.json`):** Toàn bộ chữ N3 trong các nhóm này (`未・末`, `王`, `石`, `太`, `由・申`, `全`, `晴・情`, `打`) đều mang mẹo gợi nhớ hoặc đối chiếu đặc điểm nét phân biệt rõ ràng khi mở song song trong Comparison (`未` ngang trên ngắn vs `末` ngang trên dài; `石` ngang trên đầu nét phẩy vs `右` ngang cắt nét phẩy; `太` chấm giữa dưới vs `大` không chấm & `犬` chấm trên phải; `全` dưới mái `人` không có 2 chấm như `金`; `由` sổ nhô đỉnh vs `申` sổ xuyên 2 đầu).
- **205 cặp tương đồng từ `kanji-db-data/data/similar-kanji.tsv`:** Giữ hoàn toàn trong lớp dữ liệu `similar-kanji` (`one-part` / `two-parts`), không tự động biến thành quan hệ `phonetic-relationship` hay `semantic-relationship`.

*Ghi chú:* Dấu `*` biểu thị thành phần xuất hiện ở mức lồng nhau (`direct: false`), giữ nguyên phân biệt với quan hệ biểu âm (`n3-phonetic-families.json`).
