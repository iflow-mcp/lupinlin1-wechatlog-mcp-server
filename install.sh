#!/bin/bash

# WeChat Chatlog MCP Server 安装脚本

set -e

echo "🚀 开始安装 WeChat Chatlog MCP Server..."

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未找到 Node.js，请先安装 Node.js >= 16.0.0"
    exit 1
fi

# 检查Node.js版本
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ 错误: Node.js 版本过低，需要 >= 16.0.0"
    exit 1
fi

# 检查Claude CLI
if ! command -v claude &> /dev/null; then
    echo "⚠️  警告: 未找到 Claude CLI，请先安装"
    echo "   安装命令: npm install -g @anthropic-ai/claude-cli"
fi

# 创建必要目录
echo "📁 创建必要目录..."
mkdir -p downloads logs

# 复制环境配置文件
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "📝 创建 .env 文件"
    else
        cat > .env << EOF
# Chatlog MCP Server 配置
CHATLOG_BASE_URL=http://127.0.0.1:5030
# 其他API密钥配置（可选）
PERPLEXITY_API_KEY=your_perplexity_api_key_here
EOF
        echo "📝 创建 .env 文件"
    fi
fi

# 设置执行权限
echo "🔐 设置文件权限..."
chmod +x wechatlog-mcp-server.js
chmod +x test-chatlog-mcp.sh
chmod +x install.js

echo "✅ 安装完成！"
echo ""
echo "📋 下一步操作:"
echo "1. 确保 Chatlog API 服务运行在 http://127.0.0.1:5030"
echo "2. 编辑 .env 文件配置必要参数"
echo "3. 运行测试: ./test-chatlog-mcp.sh"
echo "4. 注册到Claude: claude mcp add wechatlog node wechatlog-mcp-server.js"
echo ""
echo "🔗 详细说明请查看 README.md"