# BITTENSOR 大群岛 · 显卡算力岛 V2

打开[新版单文件游戏](../output/子网群岛-显卡岛.html)即可离线经营。[旧版 V1](../output/子网群岛-显卡岛-V1.html)保留。两个版本使用各自的本地存档，浏览器会按访问地址隔离进度。同一局域网的访客各玩自己的岛。

## 试玩路线

1. 拖动或缩放[群岛海图](../docs/images/atlas.png)，选「我有显卡」观察金色虚线。点半亮岛看子网名片。点中央彩色岛直接开始经营。右上角向左的箭头可以回海图，游戏此时暂停。
2. 在「制定岛规」里选择五项规则。点「分账」试试「招募矿工」，看海星的挖矿奖励和委托分红分别怎样变化。应用后回到岛规，发布并选一处地块建设显卡工坊。可切到四倍速等矿工登岛。
3. 第一天点船或「新委托」，展开模拟 API 请求。默认设置下，海星报价 48 岛币，珊瑚 60，白鲸 72。猜中接单人加 15 经验。点击建筑本体查看信息，点击卡片里的按钮或建筑名称可直接进入。点击空白处、右上角的关闭按钮或按 Esc 收起信息卡。[工坊](../docs/images/workshop.png)里可以查看工位、自检和验算台，打开弹窗时地图暂停。
4. 跟随紫帽验证者，看抽检、权重和共识。头顶勾叉对应样本结果。看账单对照租客付款、网络激励、佣金和质押分红。完成首单后可做「矿工排错」修复漏算。
5. 第二天派单前打开「角色 → 小湾 → 模拟委托」，转给海星 20 份再试 30 份。海星和北辰同分时按登记顺序排位，超过北辰后才得到第三席。点海星在两个身份之间切换。点岛主头像可接管灯塔节点。评分时试「全投海星」观察偏票被裁去多少。
6. 第三天「风暴预测」触发[三个绿勾，一张投诉单](../docs/images/complaint.png)。对照十秒短测与第十分钟降频，选择新的评测标准。复测发现问题后调低功率，若已建水冷站也可接回水冷管。最后验收仅补发暂扣租金。后续订单保留持续负载检查，在验证中心可回看故障曲线。
7. 两个扩建设施分别用于水冷和自动运营。自动运营遇到客户投诉会停下，等你处理。六类任务轮换出现。右上角可开关音效，设置内可隐藏标签或重新开岛。

## 教学模型的边界

- 海图用 1 座可经营岛、5 座展示岛和 154 座剪影示意整个生态。显卡岛是自编教学场景。面积和亮度表达视觉层级与开放状态。展示岛只提供业务、矿工任务、分配和数据来源。
- 2026 年 12 月 13 日查阅的子网页面包括 [SN64 Chutes](https://bittensor.ai/subnets/64)、[SN62 Ridges](https://bittensor.ai/subnets/62)、[SN34 Yugos](https://bittensor.ai/subnets/34)、[SN8 Vanta](https://bittensor.ai/subnets/8) 和 [SN66 Conjectures](https://bittensor.ai/subnets/66)。SN34 保留「鉴假侦探岛」历史主题，并在名片解释现在的模型路由业务。比例是静态配置快照，未接实时链上数据。
- [矿工](https://www.bittensor.com/docs/guides/mining)争夺客户合同，[验证者](https://www.bittensor.com/docs/guides/validating)独立评测所有达到门槛的矿工。模拟 API、显卡、客户和租金均在本地运行。无需钱包，不发真实订单。
- [Yuma 共识](https://www.bittensor.com/docs/internals/consensus)在游戏中简化为按列取质押支持达到一半的上限，裁剪后再按质押加权。节点分红由有效质押与裁剪后保留的权重共同决定，省略历史债券平滑和提交延时。三席、百份门槛、同分排序和接管灯塔均属教学设计。身份可以叠加，个人资产不直接兑换席位。
- [eTAO 分配](https://www.bittensor.com/docs/concepts/emission-weights)在本岛按一个订单模拟一轮，固定预算 100 点。初始按岛主、矿工、验证侧分 18 / 41 / 41，每轮限调一次。根网基线固定为 5 点，省略销毁、回收和 Gamma。主网调整间隔由参数控制，详见[版本说明](https://www.bittensor.com/releases/v495-upgrade)。
- 验证侧先扣除根网份额，再按节点分配。每个节点先收佣金，再按自有和委托份额计入个人。灯塔验证收入在岛主兼任时列入其个人明细，账本只发一次。所有人所得与根网相加为 100 点。租金单独交给接单人。为了避免岛主分配为零时无法扩建，岛主奖励每点兑换 1 岛币，另有每轮 5 岛币建设补贴。

## 同一 Wi-Fi 试玩

双击[启动显卡岛局域网试玩](../output/启动显卡岛局域网试玩.command)，将终端显示的地址发给同事，保持终端打开。服务只提供当前内存中的游戏单页。更换网络或重新构建后，先双击[停止显卡岛局域网试玩](../output/停止显卡岛局域网试玩.command)，再启动。若 Wi-Fi 地址改变，旧二维码需要更新。

## 开发与素材

在「游戏」目录下依次运行以下命令。无需安装依赖。

~~~sh
node island/test-economy.mjs
node island/test-finance.mjs
node island/test-flow.mjs
node island/build.mjs
~~~

| 入口 | 内容 |
| --- | --- |
| [atlas.js](atlas.js) | 子网名片、海图布局、筛选、海面与剪影 |
| [game.js](game.js) 和 [people.js](people.js) | 状态机、角色、模拟请求、结算、存档和排错 |
| [economy.js](economy.js) 和 [finance.js](finance.js) | 撮合、抽检、权重裁剪、分配、委托与验证席位 |
| [incident.js](incident.js) | 故障遥测、评测设计、设备复测与后续负载检查 |
| [world.js](world.js) 和 [room.js](room.js) | 地块、人物路径、施工、跟随、金币、室内和工位 |
| [sprites.js](sprites.js) 和 [icons.js](icons.js) | 像素人物、渡轮和界面图标 |
| [page.html](page.html)、[ui.css](ui.css) 和 [build.mjs](build.mjs) | 页面和离线打包 |

大群岛的[岛屿图集](art/islands-v2.png)和[初始岛屿](art/town-v2.png)由内置 ImageGen 生成，保留了[图集提示词](art/islands-v2-prompt.txt)和[岛屿提示词](art/town-v2-prompt.txt)。沿用[建筑精灵图](art/buildings.png)及其[提示词](art/buildings-prompt.txt)。小人、船、飞鸟、房间、信号、曲线和金币由代码独立绘制。
