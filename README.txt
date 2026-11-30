CO2/CH4 膜分離計算 PWA

【機能】
・供給CO2組成、非透過CO2組成、透過CO2組成、非透過流量から供給流量を逆算
・透過流量、Stage cut、CO2回収率、CH4ロス率、非透過CH4回収率を計算
・CO2/CH4見掛け分離係数を計算
・端末内へのRun履歴保存、CSV出力
・PWAとしてオフライン動作

【設置方法】
1. ZIPを展開し、全ファイルをHTTPS対応Webサーバーに配置します。
   例：Microsoft Azure Static Web Apps、GitHub Pages、社内HTTPSサーバー
2. iPhoneのSafariで公開URLを開きます。
3. Safariの共有ボタンから「ホーム画面に追加」を選択します。

注意：PWAのService Workerは、HTTPSまたはlocalhostでのみ動作します。index.htmlをiPhoneで直接開くだけではインストールできません。
計算はCO2/CH4二成分系を前提とします。流量基準の温度・圧力を統一してください。
