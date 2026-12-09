# Ksir 卡路里长官 — 公网容器部署指引

本项目已内置 `Dockerfile`（基于 `node:24-slim` + 内置 `node:sqlite`），支持一键部署到 **Zeabur**、**Railway** 或 **Render**，自动分配永久 HTTPS 公网域名。

## 第一步：推送代码到 GitHub 仓库

当前项目目录 `/Users/chris.zhang/Desktop/进行项目/2611-SkinCeuticals/ksir` 已初始化好安全 Git 仓库（`.env`、`.alipay-sandbox.json` 与 `data/*.db` 均已忽略，绝不会泄露私钥）：

```bash
cd /Users/chris.zhang/Desktop/进行项目/2611-SkinCeuticals/ksir
git remote add origin https://github.com/你的用户名/ksir-app.git
git push -u origin main
```

## 第二步：在容器云创建服务并挂载数据卷

1. 登录 [Zeabur](https://zeabur.com) 或 [Railway](https://railway.app)，选择 **Deploy from GitHub** 并选中刚推送的仓库；平台会自动识别根目录 `Dockerfile` 进行构建。
2. 挂载持久化存储卷（防止容器重启丢失订单记录）：
   - 挂载路径（Mount Path）：`/app/data`
   - 健康检查路径（Health Check Path）：`/api/health`

## 第三步：配置正式环境变量（Env Vars）

将本机 `ksir/.env` 中的对应变量复制填入云平台服务的 Environment Variables：

| 变量名 | 说明 |
| --- | --- |
| `DATABASE_PATH` | `/app/data/ksir.db` |
| `NEXT_PUBLIC_APP_URL` | 云平台分配的公网 HTTPS 域名，例如 `https://ksir.zeabur.app` |
| `ALIPAY_APP_ID` | `2021007130630571` |
| `ALIPAY_PRIVATE_KEY` | 本机 `.env` 中的 RSA2 应用私钥（单行，勿泄露到代码仓库） |
| `ALIPAY_PUBLIC_KEY` | 本机 `.env` 中的支付宝公钥（单行） |
| `ALIPAY_GATEWAY` | `https://openapi.alipay.com/gateway.do` |
| `KSIR_PRICE_YUAN` | 先填 `0.01` 用本人支付宝真机实付测试，验通后改回 `1.99` |
| `ENABLE_MOCK_PAY` | `false` |

## 第四步：上线验真

1. 访问 `https://你的公网域名/api/health`，确认返回 `"alipayConfigured":true,"gatewayMode":"production","priceYuan":"0.01"`。
2. 在首页生成分析报告，点击支付按钮完成一次 `0.01` 元真机支付宝付款，确认页面自动解锁完整周/月/季度执行计划。
3. 回到云平台把环境变量 `KSIR_PRICE_YUAN` 改为 `1.99`（即时重启生效，无需改代码），即可正式对外开放与提交参赛。
