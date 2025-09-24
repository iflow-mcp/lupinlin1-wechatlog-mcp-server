# WeChat Chatlog MCP Server v1.0.0

## 安装说明

### 快速安装

**Linux/macOS:**
```bash
# 下载安装包
wget https://github.com/yourusername/wechatlog-mcp-server/releases/download/v1.0.0/wechatlog-mcp-server-v1.0.0.tar.gz

# 解压
tar -xzf wechatlog-mcp-server-v1.0.0.tar.gz
cd wechatlog-mcp-server

# 运行安装
./install.sh
```

**Windows:**
```cmd
# 下载并解压后运行
install.bat
```

### 手动安装

1. 确保已安装 Node.js >= 16.0.0
2. 解压安装包到目标目录
3. 运行安装脚本：
   ```bash
   node install.js
   ```
4. 配置 `.env` 文件
5. 注册到 Claude：
   ```bash
   claude mcp add wechatlog node wechatlog-mcp-server.js
   ```

## 系统要求

- Node.js >= 16.0.0
- Claude Code CLI
- Chatlog API 服务运行在 `http://127.0.0.1:5030`

## 文件清单

- `wechatlog-mcp-server.js` - 主服务器文件
- `package.json` - 项目配置
- `install.js/install.sh/install.bat` - 安装脚本
- `README.md` - 详细说明文档
- `LICENSE` - MIT 许可证
- `.env.example` - 环境变量模板
- `test-chatlog-mcp.sh` - 测试脚本
- `chatlog-openapi.yaml` - API 规范

## 支持

遇到问题请查看 README.md 或提交 Issue。