# Ideathon1210
muShenzhen/Ideathon

## BITTENSOR 大群岛 · 显卡算力岛

在一座显卡租赁岛上经营 Bittensor 子网。玩家制定岛规、建设工坊、观察矿工竞争订单，随后参与验证和分账。第三天，三位验证者都给出了绿勾，客户却拒绝付款。你能找出短测漏掉的问题吗？

**[线上试玩](https://kozymonetaryraider.github.io/Gaowuren/)** · [离线试玩（下载 ZIP）](https://github.com/kozymonetaryraider/Gaowuren/archive/refs/heads/gh-pages.zip) · [三天试玩路线](island/README.md) · [玩法设计](output/子网群岛-显卡岛玩法与优化方案-V2.md)

![大群岛与显卡算力岛](docs/images/atlas.png)

### 试玩

#### 线上试玩

<https://kozymonetaryraider.github.io/Gaowuren/>

用浏览器打开即可开始游戏，无需安装或登录。手机建议横屏游玩。

#### 离线试玩

[下载离线版 ZIP](https://github.com/kozymonetaryraider/Gaowuren/archive/refs/heads/gh-pages.zip)，解压后用电脑浏览器打开文件夹里的 `index.html`，断网也能玩。

也可以[单独下载 HTML 文件](https://github.com/kozymonetaryraider/Gaowuren/raw/refs/heads/main/output/子网群岛-显卡岛.html)，保存后用浏览器打开。

#### 上岛第一步

1. 点击地图中央的显卡算力岛，发布岛规，选择空地建设工坊。
2. 点击建筑查看详情，点击名称标签直接进入对应功能。
3. 完成首单后，试着改变分账、转移委托或提交一次偏离实测的评分。第三单会触发评测挑战。

游戏在本地模拟 API、显卡、质押和网络奖励。无需钱包或链上交易。存档保存在当前浏览器里。

### 开发

使用 Node.js 运行构建与测试，无需安装第三方依赖。

```sh
node island/build.mjs
node island/test-economy.mjs
node island/test-finance.mjs
node island/test-flow.mjs
```

源码和美术素材位于 [island](island)，音效来自 [design/arcade/audio.js](design/arcade/audio.js)。构建结果为包含所有运行资源的单个 HTML 文件。macOS 还可使用[局域网试玩脚本](island/README.md#同一-wi-fi-试玩)与同一 Wi-Fi 下的伙伴分享。
