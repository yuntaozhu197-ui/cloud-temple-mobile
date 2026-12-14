# 烬港行动 · 3v3

独立游戏分支。Node.js 22，运行 npm ci、npm run build 和 npm start，打开 http://localhost:3217/ 。npm test 会测试对局规则及本地六人联机。

Render 部署使用 ashport-game 分支，构建命令 npm ci && npm run build，启动命令 npm start。服务从 PORT 读取端口。网页、/game WebSocket 和 /healthz 由同一个服务提供。单实例房间状态仅保存在内存中，重启会结束当局比赛。
