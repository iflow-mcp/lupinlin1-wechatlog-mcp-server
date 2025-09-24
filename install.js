#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔧 正在安装 WeChat Chatlog MCP Server...');

// 检查Node.js版本
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
if (majorVersion < 16) {
  console.error('❌ 需要Node.js >= 16.0.0');
  process.exit(1);
}

// 创建必要的目录
const directories = ['./downloads', './logs'];
directories.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`📁 创建目录: ${dir}`);
  }
});

// 检查环境变量文件
if (!fs.existsSync('.env')) {
  if (fs.existsSync('.env.example')) {
    fs.copyFileSync('.env.example', '.env');
    console.log('📝 创建 .env 文件（基于 .env.example）');
  } else {
    const envContent = `# Chatlog MCP Server 配置
CHATLOG_BASE_URL=http://127.0.0.1:5030
# 其他API密钥配置（可选）
PERPLEXITY_API_KEY=your_perplexity_api_key_here
`;
    fs.writeFileSync('.env', envContent);
    console.log('📝 创建 .env 文件');
  }
}

// 设置文件权限
if (process.platform !== 'win32') {
  fs.chmodSync('wechatlog-mcp-server.js', '755');
  fs.chmodSync('test-chatlog-mcp.sh', '755');
  console.log('🔐 设置执行权限');
}

console.log('✅ 安装完成！');
console.log('');
console.log('📋 使用说明:');
console.log('1. 确保 Chatlog API 服务运行在 http://127.0.0.1:5030');
console.log('2. 配置 .env 文件中的必要参数');
console.log('3. 运行测试: npm test');
console.log('4. 注册到Claude: claude mcp add wechatlog node wechatlog-mcp-server.js');
console.log('');
console.log('🔗 更多信息请查看 README.md');