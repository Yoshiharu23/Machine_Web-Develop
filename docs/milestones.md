# マイルストーン

GitHub Milestoneを段階ごとの到達目標、ProjectsのDue dateを個別作業の期限として管理する。
各マイルストーンの期日はG02（#22）で合意後に設定する。未合意のため現在はすべて期限未設定。

| Milestone | 対象Issue ID | 完了の目安 |
| --- | --- | --- |
| [M0：運用・開発の方針確定](https://github.com/Yoshiharu23/Machine_Web-Develop/milestone/2) | B02, G01〜G03 | 運用・開発権限、実担当者、期限計画、契約・運用窓口を確定する |
| [M1：開発基盤・認証・CI](https://github.com/Yoshiharu23/Machine_Web-Develop/milestone/3) | B01, B03〜B05, B21 | Next.js、開発DB、認証・権限、共通画面、CIが利用できる |
| [M2：初期版・資料ライブラリ](https://github.com/Yoshiharu23/Machine_Web-Develop/milestone/1) | B06〜B11, B22〜B24, B26 | 資料・会員管理、監査記録、本番環境・復旧、結合・権限テストが揃い、運用者が受け入れて試験提供できる |
| [M3：内部運用機能](https://github.com/Yoshiharu23/Machine_Web-Develop/milestone/4) | B12〜B14 | 予定・活動場所・内部プロフィールを運用できる |
| [M4：公開サイトの充実](https://github.com/Yoshiharu23/Machine_Web-Develop/milestone/5) | B15〜B17, B25 | 公開コンテンツ・記事連携・解析と、コード不要の更新・公開承認を整える |
| [M5：将来拡張](https://github.com/Yoshiharu23/Machine_Web-Develop/milestone/6) | B18〜B20 | RAG、出席DB統合、追加ストレージの採否を判断し、採用分を実装する |

M0の確認作業とM1の雛形・CIは並行して進められる。M2は認証・権限と資料モデルの準備後に提供する。M3・M4は初期版の試用結果と運用担当の要望で順序を調整し、M5は採否が決まるまでBacklogとする。

## 日程の扱い

- Milestoneの期日はその段階全体の完了目標。ProjectsのDue dateは個別Issueの完了期限。
- 期限が確定したIssueはDeadline statusをConfirmedにし、マイルストーンの期日との整合を確認する。
- 時刻指定の必要なMilestone期日は、JSTの日付末に相当するUTC時刻へ変換して保存する。
- 予定変更時は#22または対象Issueに理由と後続への影響を記録する。
- 全Issueの完了条件と受け入れ結果を確認してからMilestoneを閉じる。
- 初期のMilestone「初期版：会員向け資料ライブラリ」は既存の番号1を保ったままM2へ改名した。
