# 春节祝福页 · New Years

一个纯前端的新年祝福页面，配合 Cloudflare Workers + KV 提供祝福人名单与退款申请的存储。页面自带烟花动画、公历/农历双日期、春节倒计时，并在指定时间自动播放「逐字祝福」仪式。

前端零依赖（不引入任何第三方库），农历转换直接使用浏览器原生 `Intl.DateTimeFormat('zh-CN-u-ca-chinese')`。

---

## 功能特性

### 主页面 `index.html`

- **夜空烟花**：Canvas 粒子动画，火箭升空 + 火花物理（重力、摩擦、残影），自动发射与点击屏幕手动发射
- **公历 + 农历双日期**：实时显示「2026年12月15日 · 农历丙午年 冬月初七」这类信息
- **春节倒计时**：自动向后遍历 400 天定位下一个「正月初一」，无需手写年份，跨年自动切换
- **添加祝福人**：按设备自动分流——手机端点击直接通过 `weixin://#付款:ZetaWave(ay22678)/春节祝福付款/002` 唤起微信付款；电脑端展示付款口令并支持一键复制（电脑版微信不支持 scheme 唤起，需复制到手机微信中点击付款）
- **申请退款**：填写姓名即提交退款申请，写入后台退款列表，避免用户对付款有顾虑
- **逐字祝福仪式**：控件上移、隐藏点击提示、逐字打出祝福文案，每 4 个字放一朵烟花

### 管理页 `admin.html`

- **管理口令**：保存在本机 `localStorage`，请求时通过 `x-admin-token` 请求头校验
- **祝福人名单**：输入姓名添加（自动去重）、点击 chip 上的 × 删除
- **退款申请列表**：显示姓名与申请时间，点「已退款」后从列表移除

### 后端 `worker.js`

单个 Worker 同时承担两件事：托管静态页面（`ASSETS` 绑定）与提供 `/api/*` 接口（`NY_KV` 绑定）。

---

## 时间触发逻辑

页面每秒轮询判断，规则如下：

| 触发条件 | 行为 |
|---|---|
| 除夕 21:00 之后，或距春节剩余 ≤ 50 秒 | 顶部 Toast 提示「准备祝福啦！」（每次只提示一次） |
| 春节当天 21:00 | 所有控件整体上移、隐藏「点击屏幕任意位置，点亮一朵烟花」提示、开始逐字祝福 |
| 春节日期已过 24 小时 | 自动定位下一个春节，倒计时重新开始 |

祝福文案由两行组成，第一行固定，第二行是 KV 中的全部姓名：

```
祝愿以下人，工作顺利、身体健康、学习进步、心想事成、万事如意、财源广进、阖家幸福、笑口常开、前程似锦、平安喜乐：
小明、小红、阿强
```

10 个四字祝福词定义在 `BLESSINGS` 数组中；若 KV 名单为空，第二行回退为「亲爱的朋友们」，不会出现空白。

### 预览模式

想立即验收整段仪式动画，在 URL 后加 `?preview=1`，会跳过所有时间判断直接播放：

```
http://127.0.0.1:8787/?preview=1
```

---

## 目录结构

```
New Years/
├── index.html          主页面：烟花 / 双日期 / 春节倒计时 / 祝福仪式
├── admin.html          管理页：祝福人增删 / 退款列表
├── worker.js           Worker 入口：API 路由 + 静态资源
├── wrangler.jsonc      Worker 配置：KV 绑定、assets 托管、compatibility_date
├── package.json        脚本与 wrangler 开发依赖
├── .dev.vars           本地开发口令（不提交、不公开）
├── .assetsignore       防止源码与口令被当作静态文件公开下载
├── .gitignore
└── node_modules/
```

---

## 本地开发

```powershell
npm install
npm run dev
```

启动后访问：

- 主页面：`http://127.0.0.1:8787/`
- 仪式预览：`http://127.0.0.1:8787/?preview=1`
- 管理页：`http://127.0.0.1:8787/admin.html`（口令填 `dev-token`）

`.dev.vars` 内容为 `ADMIN_TOKEN=dev-token`，`wrangler dev` 会自动读取。本地 KV 数据持久化在项目外的 `../ny-dev-state`。

可用脚本：

| 命令 | 作用 |
|---|---|
| `npm run dev` | 本地启动，端口 8787 |
| `npm run dry-run` | 只构建不部署，检查配置与产物大小 |
| `npm run secret` | 设置线上 `ADMIN_TOKEN` |
| `npm run deploy` | 部署到 Cloudflare |

---

## 部署到 Cloudflare

### 1. 创建 KV 命名空间

控制台 → **Storage & Databases → KV** → Create instance，命名任意（如 `new-years`）。建完复制 **Namespace ID**。

### 2. 填入 Namespace ID

编辑 [wrangler.jsonc](wrangler.jsonc)，把占位符替换成真实 ID：

```jsonc
"kv_namespaces": [
  {
    "binding": "NY_KV",
    "id": "你的 Namespace ID"
  }
]
```

绑定名必须是 `NY_KV`，否则 Worker 会直接返回「KV not bound」错误。

### 3. 设置线上口令

```powershell
npm run secret
```

或在控制台该 Worker 的 **Settings → Variables and Secrets** 中新增 Secret `ADMIN_TOKEN`。这个值要和你在管理页填的口令一致。

### 4. 部署

```powershell
npm run deploy
```

### 5. 验证

打开 `https://你的域名/api/health`，返回类似下面的内容说明一切正常：

```json
{"ok":true,"service":"new-years-blessing-api","kv":true,"adminTokenSet":true,"time":"..."}
```

其中 `kv: true` 表示 KV 绑定成功，`adminTokenSet: true` 表示口令已配置。

---

## API 接口

| 方法 | 路径 | 需要口令 | 说明 |
|---|---|---|---|
| GET | `/api/health` | 否 | 自检，返回 KV 与口令配置状态 |
| GET | `/api/blessers` | 否 | 公开读取祝福人名单（首页要读） |
| POST | `/api/blessers` | 是 | 添加祝福人，自动去重 |
| DELETE | `/api/blessers?name=xxx` | 是 | 删除祝福人 |
| POST | `/api/refunds` | 否 | 用户提交退款申请（必须公开） |
| GET | `/api/refunds` | 是 | 管理页读取退款列表 |
| DELETE | `/api/refunds?ts=xxx` | 是 | 标记已退款（按时间戳删除） |

口令通过请求头 `x-admin-token` 传递。响应统一为 JSON，并带 `access-control-allow-origin: *` 与 `access-control-allow-headers: x-admin-token`，支持跨域调用。

### 数据结构

KV 中只有两个键，值均为 JSON 数组：

- `blessers` — `[{"name":"小明","ts":1797332815130}, ...]`
- `refunds` — `[{"name":"退款甲","ts":1797332815408}, ...]`

限制：姓名截断到 20 字符，每个列表最多 500 条。

### 前端降级策略

两个页面的 `API_BASE` 均为空字符串，即请求同域 `/api/*`。若接口不可用（例如直接用浏览器打开本地 html、没有后端），前端会自动降级读写 `localStorage`（键名 `ny-blessers`、`ny-refunds`），保证离线也能演示。

---

## 注意事项

- **`ADMIN_TOKEN` 未设置时接口全开放**：`isAdmin()` 在无口令配置时直接放行，仅为方便首次调试。正式上线务必设置，否则任何人都能改名单。
- **退款接口无法加口令**：`POST /api/refunds` 必须对用户公开，因此理论上可被刷。目前已用姓名长度限制与 500 条上限做兜底，如需更严格可按 IP 限流。
- **`.assetsignore` 不可删除**：因为 `assets.directory` 设为 `.`，若不排除，`.dev.vars`、`worker.js`、`package.json` 等都会被当作静态文件公开下载，等于泄露 `ADMIN_TOKEN`。
- **本地状态目录必须在项目外**：`wrangler dev` 的 `--persist-to` 指向项目根内部时，wrangler 自身写入 sqlite 会触发文件监听，导致无限 `Reloading local server`。脚本中已指向 `../ny-dev-state`。
- **npm 安装脚本警告**：`esbuild` 与 `workerd` 的 postinstall 可能被 npm 的 allowScripts 策略拦截。实测不影响 dev 运行；若部署时报二进制缺失，执行 `npm install-scripts approve esbuild workerd`。
- **春节当天宽限 24 小时**：倒计时判定加了 `86400000` 毫秒宽限，保证春节当天的祝福文案能完整展示一整天，不会刚过零点就跳到下一年。

---

## 技术要点

- **农历实现**：使用 `Intl.DateTimeFormat('zh-CN-u-ca-chinese')` 解析 `relatedYear`、`yearName`、`month`、`day`，零依赖且跨平台一致
- **响应式**：尺寸统一用 `clamp()` 结合视口单位，移动端与桌面端表现一致，无需大量媒体查询
- **性能**：日期文案仅在日期变更时更新（`dateKey` 比对），避免每秒重复执行农历转换
- **玻璃拟态 UI**：`backdrop-filter: blur()` + 半透明渐变 + 投影