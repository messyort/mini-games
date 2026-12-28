# MINI GAME

一个手机浏览器优先的小游戏与工具站。首页有站点标题、搜索和入口列表：第一款游戏「妈妈咪呀」是一副 126 张的聚会牌，第二项「德州扑克助手」用来查规则、翻前 Open 范围、成牌、盖帽、听牌概率，也能做 1v1 手牌胜率对比。

站点本身是纯静态页面，没有运行时依赖，也不需要构建。首页的显示配置通过 GitHub 仓库里的 `site-config.json` 共享；站长在首页的「管理」里用 GitHub Token 提交修改，不需要自建后端。

## 运行

需要 Node.js 22 或更新版本（测试运行器会自动适配 Node 22 和 Node 24 的参数差异）。

```bash
node server.mjs
# 或
npm start
```

浏览器打开 <http://127.0.0.1:4173/>。

想在手机真机上预览，让电脑和手机连接同一个局域网，然后运行：

```bash
node server.mjs --host 0.0.0.0
```

再用手机访问 `http://<电脑的局域网 IP>:4173/`。这个地址会向同一网络暴露静态页面，仅在可信网络里临时使用。

## 当前功能

- 首页：`MINI GAME` 标题、搜索框和入口列表；右上角有「管理」入口。
- 首页显示哪些游戏由 GitHub 仓库的 `site-config.json` 统一控制，所有访客读取同一份配置；隐藏的游戏会从首页和搜索中消失，直接访问游戏页及其规则/工具子页会转到首页。
- 搜索：匹配游戏名、简介、分类、标签和关键词；不区分英文大小写；支持中文输入法合成结束后再过滤；无结果时有清除入口。
- 「妈妈咪呀」共 126 张牌，分为五组：
  - G 游戏牌：15 张
  - H 喝酒牌：19 张
  - B 互动牌：32 张
  - C 成人牌：30 张
  - D 成人牌：30 张
- 牌面显示组别、编号、牌名和描述；自动洗牌，一次发一张，不重复使用牌。
- 牌面标题和描述已经按指定清单完整填入，没有空牌。
- 双击牌面进入全屏牌面；全屏内轻点发牌，再次双击返回。全屏右上角有关闭按钮，键盘可用 Enter 发牌、Esc 退出。
- 底部固定显示提示：喝酒牌建议适量；成人牌仅限成年人参与，默认对方自愿，可随时跳过或停止。
- 搜索结果和牌局在同一个标签页内来回切换时保留；刷新页面会重置当前牌局。
- 支持直接打开 `#/game/mama-mia`、浏览器前进后退和未知地址提示。
- 「德州扑克助手」：
  - 规则入口：顶部的大标题卡片是一个链接，打开独立规则页，里面有一局流程、9 种牌型大小、下注动作、摊牌和单挑说明。
  - 规则页左上角有「返回助手」，双击页面正文或空白区域也可返回。
  - 翻前 Open 范围：读取本地 GTOWizard 页面快照，按 UTG / HJ / CO / BTN / SB 显示 13×13 范围和各动作频率。
  - 1v1 胜率对比：双方各选两张底牌，精确枚举 1,712,304 种公共牌，显示权益胜率和胜/平/负明细。
  - 速查非对子底牌、口袋对子、同花底牌的常见成牌概率。
  - 口袋对子 13 档盖帽表：查看翻牌圈和到河牌出现更高牌的概率。
  - 听牌计算器：输入 0–20 张净补牌，切换翻牌圈/转牌圈，给出精确概率。
  - 七张牌最终牌型分布，以及计算口径和资料来源。
  - 支持直接打开 `#/game/texas-holdem`。

## 首页游戏配置

首页右上角「管理」打开站点配置面板。配置存储在仓库根目录的 [`site-config.json`](site-config.json)，结构如下：

```json
{
  "visibleGames": ["mama-mia", "texas-holdem"]
}
```

- 列表里的 id 决定首页游戏列表和搜索范围，顺序也按这个数组。
- 配置文件读取失败或格式无效时，首页回退显示全部游戏；配置中一个有效游戏都没有时也回退全部。
- 通过管理面板提交后，当前页面立即应用；其他访客需要在 GitHub Pages 重新部署后才会看到新配置。
- 隐藏游戏只是首页/直链的客户端显示控制，不是服务端访问权限。懂技术的人仍可以通过改本地产物或拦截请求看到原页面内容。

### 管理 Token

管理面板需要 GitHub 写权限：

1. 打开 [Fine-grained personal access token](https://github.com/settings/personal-access-tokens/new)。
2. Repository access 选择 Only select repositories，只勾选 `messyort/mini-games`。
3. Repository permissions 里的 Contents 设为 Read and write。
4. 生成并复制 Token，回到首页 →「管理」→ 粘贴 →「连接 GitHub」。
5. 勾选首页要显示的游戏，点「保存并发布」，管理面板会提交到 `main` 分支的 `site-config.json`。

Token 只保存在当前浏览器的 `sessionStorage`，只在本标签页有效，关闭标签页后清除；不会进入仓库、源码或构建产物。建议使用只针对这个仓库、带过期时间的 fine-grained token；不要使用权限很大的 classic token。Token 丢失或泄露时，请立即在 GitHub 撤销。

管理面板会优先读取 GitHub 仓库里的最新配置；提交时携带上一步的文件 `sha`，如果配置文件在别处刚刚被修改，会提示冲突并要求重新连接。首次保存前请先把 `site-config.json` 提交并部署到 GitHub，再使用管理面板。

## 牌组配置

游戏页右上角有「配置」入口。打开后可以：

- 勾选本次要抽的牌组。
- 给每个牌组设置权重；每次发牌都按当前权重动态选组，再从该组剩余牌中抽一张。
- 查看每个牌组的抽中概率。权重按已启用且仍有牌的牌组自动折算为 100%，抽完的牌组会自动退出。
- 恢复全部默认设置。

默认五组全开，权重等于各组牌数，因此初始时每张牌被抽中的机会相同。

配置会立即作用于下一张牌，不会把已经发出的牌放回牌堆。配置保存在浏览器 `localStorage` 中，刷新后仍然有效；重置牌局时也会保留。未勾选或权重为 0 的牌组仍留在牌堆里，重新启用后会继续参与抽取。模拟器或手机浏览器清空网站数据后，配置会回到默认值。

## 德州扑克规则与概率

规则页按常规无限注德州扑克说明「盲注与发牌 → 翻牌前下注 → 翻牌 → 转牌 → 河牌」的流程，并列出从同花顺到高牌的 9 种牌型、下注动作和单挑盲注位置。入口链接为 `#/game/texas-holdem/rules`；左上角返回助手，双击正文或空白区域也会返回。

翻前 Open 范围页的入口为 `#/game/texas-holdem/open`。它读取 `src/games/texas-holdem/resources/` 下本地保存的页面快照，显示 13×13 的 Open / Call / Fold 混合频率。当前快照参数为 6max Cash、100bb、NL25、General；已解析出 UTG、HJ、CO、BTN、SB 五个 open 位置。BB 不是 open 位置。`btn.txt` 更新后可运行 `npm run extract:open` 重新生成数据。

「德州扑克助手」按标准 52 张牌计算，不考虑弃牌或行动。速查区的数字是成牌概率与听牌概率；1v1 区固定双方各两张底牌，比较翻牌前的对抗权益。1v1 主胜率按平局各算一半，具体花色不同，结果也会略有变化。

1v1 区会枚举剩余 48 张牌中所有 `C(48, 5) = 1,712,304` 种公共牌，分别评估双方的最佳五张牌。

- 「翻牌」指 3 张公共牌；「到河牌」指 5 张公共牌全部发完。
- 非对子底牌的「至少一张底牌配对」是宽口径，包含两对、三条等更好牌型。
- 暗三条（set）是口袋对子配一张同点数公共牌；明三条（trips）是一张底牌配公共牌对子。
- 听牌概率用精确超几何概率，补牌数只按净补牌计算。
- 成牌与听牌数值在 [`src/games/texas-holdem/odds.js`](src/games/texas-holdem/odds.js) 中用组合数重新计算；1v1 牌力评估与精确权益在 [`src/games/texas-holdem/duel.js`](src/games/texas-holdem/duel.js)。页面内附来源与定义。

主要参考资料：

- [Poker Probabilities — Wizard of Odds](https://wizardofodds.com/games/poker/)
- [Overcards: Part I — Brian Alspach](http://people.math.sfu.ca/~alspach/mag20/)
- [Odds of Flopping Poker Hands — Upswing Poker](https://upswingpokerespanol.com/cuales-son-las-probabilidades-de-flopear-cada-mano-de-poker/)
- [Preflop Matchups — RankMyHand](https://www.rankmyhand.com/learn/preflop-matchups)

资料核对日期：2026-12-28。页面底部也保留了概率学习与理性娱乐提示。

## 全屏牌面

- 在游戏页双击当前牌面即可进入全屏；初始的牌背也可以双击。
- 全屏后任意位置轻点即可发下一张牌；快速双击则返回游戏页。
- 为了区分单击发牌和双击返回，单击发牌会等待约 0.3 秒确认不是双击；双击返回不会额外发牌。
- 全屏时背景页面不可操作，页面滚动会锁定；关闭后恢复。
- 全屏模式不使用浏览器原生全屏接口，因此在 iPhone Safari 等不支持元素全屏的浏览器里也可以工作。

## 编辑牌面

牌面定义在 [`src/games/mama-mia/content.js`](src/games/mama-mia/content.js)。每张牌包含编号、组别、牌名和描述：

```js
{
  id: 'B13',
  group: 'B',
  title: '壁咚',
  content: '一手轻撑墙面，将对方圈在臂弯内，对视 5 秒。',
}
```

- 组别定义在同一个文件的 `CARD_GROUPS` 中；每组使用的颜色变量在 `styles.css` 的 `group-*` 规则里。
- 牌面显示为纯文本，描述支持换行。
- 增删牌或调整牌名后，刷新页面即可看到变化；牌组配置的总数会按实际牌数重新计算。
- 底部的安全提示在 `DECK_NOTICE` 中维护。

## 测试

```bash
npm test
```

测试覆盖 126 张牌的数量与唯一性、五组牌数、洗牌、全部抽完、按权重选组、牌组耗尽后自动轮换、禁用后重新启用、重置保留配置、配置校验和本地存储、搜索过滤及 hash 路由；以及扑克组合数、成牌概率、盖帽表、听牌概率、七张牌分布、搜索入口和显示文案。规则部分覆盖 5 个流程步骤、9 种牌型顺序、6 个下注动作、规则提示和规则页路由；Open 范围部分覆盖 5 个位置、169 个手牌类别、动作频率归一化、与官网动作栏汇总值一致和路由；1v1 部分覆盖 52 张牌映射、七张牌牌力分类与边踢脚、顺子边界、全部 1,712,304 种公共牌的精确权益、换边对称性和非法选牌。首页配置部分覆盖配置规范化、显隐过滤、同源加载与回退、GitHub Contents API 读写请求、冲突错误和 Token 存储。测试不启动浏览器，也不需要先启动预览服务。

## 文件结构

```text
index.html
site-config.json           首页显示哪些游戏的共享配置
server.mjs                 本地静态预览服务
scripts/test.mjs           跨 Node 版本的测试运行入口
scripts/extract-open-ranges.mjs 从本地资源页生成 Open 范围数据
src/
  main.js                  应用入口与路由分发
  router.js                hash 路由解析
  styles.css               手机优先的全部样式
  home/view.js             首页、搜索和管理入口
  site/
    config.js              首页配置读取、过滤和 GitHub API
    admin-dialog.js        站点配置面板
  games/
    catalog.js             游戏列表和搜索数据
    mama-mia/
      content.js           126 张牌面、分组和安全提示
      config.js            牌组开关、权重、概率和本地存储
      deck.js              牌组生成与洗牌
      session.js           分组牌堆、动态选组、发牌和重置
      view.js              游戏界面、配置面板和确认弹窗
    texas-holdem/
      content.js           文案、公式口径、来源和听牌预设
      duel-view.js         1v1 选牌界面和胜率对比
      duel.js              52 张牌、七张牌评估和精确单挑权益
      odds.js              组合数、概率计算和七张牌分布
      open-ranges.js       从本地快照生成的 Open 范围数据
      open-ranges-page-view.js 独立 Open 范围页
      open-ranges-view.js  Open 范围入口、位置标签和 13×13 网格
      rules-page-view.js   独立规则页和双击返回
      rules-view.js        规则入口与规则内容渲染
      rules.js             流程、牌型、下注动作和规则提示
      view.js              概率助手页面
      resources/           本地保存的 GTOWizard 页面快照
  lib/
    dom.js                 小型 DOM 构建器
    search.js              搜索匹配
tests/                     Node 内置测试
```

## 说明

- 发牌交互是一张一张地抽，由参与者按牌面自行执行；本版不实现自动规则判定、玩家、轮次或计分。
- 配置面板里的数字是相对权重，不是必须加起来等于 100 的百分比；实际概率会按已选且仍有牌的牌组自动折算。
- 首页文案和站点标题目前是占位设计，便于之后替换。
