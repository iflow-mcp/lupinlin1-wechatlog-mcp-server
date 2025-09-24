@echo off
echo 🚀 开始安装 WeChat Chatlog MCP Server...

REM 检查Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 错误: 未找到 Node.js，请先安装 Node.js ^>= 16.0.0
    pause
    exit /b 1
)

REM 检查Claude CLI
claude --version >nul 2>&1
if errorlevel 1 (
    echo ⚠️  警告: 未找到 Claude CLI，请先安装
    echo    安装命令: npm install -g @anthropic-ai/claude-cli
)

REM 创建必要目录
echo 📁 创建必要目录...
if not exist "downloads" mkdir downloads
if not exist "logs" mkdir logs

REM 复制环境配置文件
if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo 📝 创建 .env 文件
    ) else (
        echo # Chatlog MCP Server 配置> .env
        echo CHATLOG_BASE_URL=http://127.0.0.1:5030>> .env
        echo # 其他API密钥配置（可选）>> .env
        echo PERPLEXITY_API_KEY=your_perplexity_api_key_here>> .env
        echo 📝 创建 .env 文件
    )
)

echo ✅ 安装完成！
echo.
echo 📋 下一步操作:
echo 1. 确保 Chatlog API 服务运行在 http://127.0.0.1:5030
echo 2. 编辑 .env 文件配置必要参数
echo 3. 运行测试: test-chatlog-mcp.sh
echo 4. 注册到Claude: claude mcp add wechatlog node wechatlog-mcp-server.js
echo.
echo 🔗 详细说明请查看 README.md
pause