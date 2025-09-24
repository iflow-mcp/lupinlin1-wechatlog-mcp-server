#!/bin/bash

# Chatlog MCP 服务测试脚本
# 用于测试 OpenAPI 生成的 MCP 服务器

set -e

echo "🔧 Chatlog MCP 服务测试脚本"
echo "=================================="

# 检查容器状态
CONTAINER_NAME="mcphub-host"
if ! docker ps | grep -q $CONTAINER_NAME; then
    echo "❌ 容器 $CONTAINER_NAME 未运行"
    exit 1
fi

echo "✅ 容器 $CONTAINER_NAME 正在运行"

# 复制 OpenAPI 文件到容器
echo "📄 复制 OpenAPI 规范文件..."
docker cp chatlog-openapi.yaml $CONTAINER_NAME:/tmp/

# 生成 MCP 服务器文件
echo "⚙️  生成 MCP 服务器..."
docker exec $CONTAINER_NAME openapi-to-mcp /tmp/chatlog-openapi.yaml --mcp --server --output /tmp/chatlog-mcp

# 创建环境变量文件
echo "🌍 设置环境变量..."
docker exec $CONTAINER_NAME bash -c 'echo "export CHATLOG_BASE_URL=\"http://127.0.0.1:5030\"" > /tmp/chatlog-mcp/.env'

# 安装依赖
echo "📦 安装依赖..."
docker exec $CONTAINER_NAME npm install --prefix /tmp/chatlog-mcp @modelcontextprotocol/sdk zod typescript ts-node

# 修复环境变量引用
echo "🔧 修复环境变量引用..."
docker exec $CONTAINER_NAME sed -i 's#\$CHATLOG_BASE_URL#${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}#g' /tmp/chatlog-mcp/mcp-server.ts

# 创建测试配置文件
echo "📝 创建测试配置文件..."
cat > chatlog-mcp-test-config.json << EOF
{
  "mcpServers": {
    "chatlog": {
      "command": "npx",
      "args": ["ts-node", "/tmp/chatlog-mcp/mcp-server.ts"],
      "env": {
        "CHATLOG_BASE_URL": "http://127.0.0.1:5030"
      }
    }
  }
}
EOF

# 复制文件回来
echo "💾 复制生成的文件..."
docker cp $CONTAINER_NAME:/tmp/chatlog-mcp ./

# 显示结果
echo ""
echo "✨ 测试完成！"
echo ""
echo "📁 生成的文件："
ls -la chatlog-mcp/
echo ""
echo "🔧 测试配置文件已创建：chatlog-mcp-test-config.json"
echo ""
echo "🚀 下一步："
echo "1. 确保Chatlog API服务运行在 http://127.0.0.1:5030"
echo "2. 使用生成的 MCP 服务器文件进行集成测试"
echo "3. 在 Claude Desktop 中配置使用 chatlog-mcp-test-config.json"
echo ""
echo "📋 生成的 MCP 工具列表："
docker exec $CONTAINER_NAME cat /tmp/chatlog-mcp/generated.mcp.json | jq -r '.actions[].action' | sed 's/^/  - /'