# 友情链接维护

- 新申请从 `/link/` 进入 GitHub Issue 表单。Actions 抓取公开 HTTPS 的标题、简介、关键词、canonical 与 favicon；图标缺失则使用本地图标。只输出待审预览，不自动将第三方站点列入博客。
- 实现遵循 [DearLicy/TDK](https://github.com/DearLicy/TDK) 的字段约定，使用适合公共 Issue 的独立受限网络层，不部署原 PHP 服务、不需要公网端点或密钥。仅允许校验证书的公网 443 HTTPS，逐跳验证并固定已验证 IP，限制传输大小和超时。图标转为不含原始元数据的小 PNG。
- 仓主检查域名和预览，在同一条未关闭的 Issue 中粘贴机器人提供的完整 `/friend-approve <摘要>`。机器人验证提交者、当前网址、预览来源和摘要，写入原生 `source/_data/link.yml`，图标保存至仓库的 `source/art/friends/`。随后触发原 Pages 的测试与部署，不使用新的服务或数据库。误审可通过撤销对应提交移除。若受分支保护限制，则须通过正常审核流程，脚本不会绕开规则。
- 编辑申请可更新预览。为控制公开抓取频率，同一申请两次预览间隔至少 10 分钟；每位申请人每小时最多 4 个新申请，全仓最多 40 个。达到限额后，请等冷却结束再编辑。当前只读最早 100 条评论；超长讨论或自动提取失败可新建洁净的申请。Pages 部署若被仓库策略阻止，请手动重新运行现有 Pages 工作流。
- 本地离线验证：`python3 -m unittest discover -s tools/friends -p 'test_*.py'`。抓取任务使用 Pillow；测试实际图标需 Python Pillow。未认证用户的申请需要 GitHub 登录。

## 站内填写与失联复核

- 友人帐顶部「申请友链」定位到站内表单。表单只用一个站点地址预填 GitHub Issue 草稿，不直接创建 Issue；访客仍在 GitHub 确认提交。不愿走预填方式可以使用原 GitHub Issue 表单，两种入口生成相同的「网站地址」结构，原抓取、去重和人工审核不变。
- [友链巡检](https://github.com/DearLicy/dearlicy.github.io/actions/workflows/friend-link-audit.yml) 每周和手动运行，以及收录数据变更后运行。它只请求仓库已收录的公开 HTTPS 页面，使用已有受限网络层，不持 GitHub 写凭据。工作流摘要标出待复核的异常，JSON 报表可下载比对；访问限制、跨域跳转、短时超时不是失联判定。
- 确认失联后，在 `source/_data/friend-link-status.json` 的数组加入已收录 URL；恢复时从数组移除。常规 Pages 构建用主题原生的「失联友链」分组重新渲染，不改原申请、也不删除链接。巡检从不自动改此文件。若换了域名，先按原申请核对并更新友链数据，再清理旧的失联记录。
