# KOPI 434 包装调查问卷：GitHub Pages + Google Sheets 版本

这份资料可以直接上传到 GitHub Pages。所有公众提交的答案会自动汇总到同一份 Google Sheets，网页主人可从首页进入结果后台，使用密码 `4343` 查看全部结果。

## 资料夹内容

- `index.html`：公开问卷首页
- `results.html`：网页主人结果后台
- `styles.css`、`results.css`：页面样式
- `app.js`、`results.js`：问卷与结果后台功能
- `config.js`：填写 Google Apps Script Web App 网址
- `design-a.webp`、`design-b.webp`：A / B 包装图片（与 `index.html` 放在同一层，避免 GitHub 上传时漏掉图片资料夹）
- `google-apps-script/Code.gs`：Google Sheets 后端
- `google-apps-script/appsscript.json`：Apps Script 项目设定参考

## 第一阶段：连接 Google Sheets

1. 在 Google Drive 新建一份 Google Sheets，名称可设为 `KOPI 434 Survey Results`。
2. 打开该表格，点击 `Extensions` → `Apps Script`。
3. 删除编辑器中原本的代码。
4. 打开本资料夹的 `google-apps-script/Code.gs`，复制全部内容并贴进 Apps Script 的 `Code.gs`。
5. 点击上方函数选择器，选择 `setupDatabase`，再点击 `Run`。
6. 第一次执行会要求授权。选择自己的 Google 帐号并允许存取该表格。
7. 执行成功后，Google Sheets 会自动新增 `Responses` 工作表。

## 第二阶段：发布 Google Apps Script 后端

1. 在 Apps Script 右上角点击 `Deploy` → `New deployment`。
2. 点击齿轮图标，选择 `Web app`。
3. `Execute as` 选择 `Me`。
4. `Who has access` 选择 `Anyone`。
5. 点击 `Deploy`，复制结尾为 `/exec` 的 Web App URL。
6. 回到本资料夹，使用纯文字编辑器打开 `config.js`。
7. 将网址贴到引号内，例如：

   ```js
   window.KOPI434_API_URL = "https://script.google.com/macros/s/你的部署编号/exec";
   ```

8. 保存 `config.js`。

## 第三阶段：上传到 GitHub Pages

1. 登录 GitHub，点击右上角 `+` → `New repository`。
2. Repository name 可填写 `kopi434-packaging-survey`。
3. 选择 `Public`，然后点击 `Create repository`。
4. 在新 repository 点击 `Add file` → `Upload files`。
5. 解压本 ZIP 后，把里面的所有档案和资料夹拖到 GitHub 上传页面。务必同时上传 `design-a.webp` 与 `design-b.webp`。
6. 请确认 `index.html` 位于 repository 最外层，不要把外层资料夹一起上传。
7. 点击 `Commit changes`。
8. 打开 repository 的 `Settings` → 左侧 `Pages`。
9. 在 `Build and deployment` 中，把 Source 设为 `Deploy from a branch`。
10. Branch 选择 `main`，资料夹选择 `/(root)`，点击 `Save`。
11. 等待约 1–5 分钟，GitHub Pages 会显示公开网址。

公开网址通常为：

`https://你的GitHub用户名.github.io/kopi434-packaging-survey/`

## 结果后台

- 公开问卷首页已有 `网页主人：查看结果后台` 按钮。
- 也可直接打开 `https://你的网址/results.html`。
- 默认主人密码：`4343`。
- 后台可查看全部题目汇总、筛选结果、逐份查看答案及导出 CSV。

## 修改主人密码

1. 打开 Apps Script，进入左侧 `Project Settings`。
2. 在 `Script Properties` 找到 `OWNER_PASSWORD`。
3. 把值从 `4343` 改成新密码并保存。

修改 Script Property 后不需要重新部署。不要再次运行 `setupDatabase` 也没关系；该函数不会覆盖已经存在的密码。

## 日后更新

- 修改网页：重新把同名网页档案上传至 GitHub，再 Commit；Pages 会自动更新。
- 修改 `Code.gs`：在 Apps Script 点击 `Deploy` → `Manage deployments` → 编辑现有部署 → 建立新版本 → `Deploy`。
- 若重新建立 Apps Script 部署，记得把新的 `/exec` URL 更新到 `config.js`。

## 最后检查

- `config.js` 已填入正确的 `/exec` URL。
- Apps Script 的存取权限是 `Anyone`。
- `index.html` 位于 GitHub repository 根目录。
- `design-a.webp` 与 `design-b.webp` 和 `index.html` 位于同一层。
- 实际提交一份测试答案后，Google Sheets 的 `Responses` 工作表出现新记录。
- 使用密码 `4343` 可以进入结果后台。
