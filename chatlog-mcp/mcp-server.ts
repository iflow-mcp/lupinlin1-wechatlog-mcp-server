import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// Server configuration
const server = new McpServer({
  name: "Generated MCP",
  version: "1.0.0",
  description: "Auto-generated Model Control Protocol from OpenAPI"
});

// Using function registry pattern for better maintainability and testing
const toolDefinitions = [
  // 健康检查
  {
    name: "healthCheck",
    description: "healthCheck (GET /health)",
    schema: {
      
    },
    handler: async (args) => {
      try {
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/health`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },

  // 聊天记录查询
  {
    name: "queryChatLog",
    description: "queryChatLog (POST /api/v1/chat_log)",
    schema: {
      talker: z.string().describe("talker"),
    time: z.string().describe("time"),
    sender: z.string().describe("sender"),
    keyword: z.string().describe("keyword"),
    type: z.array(z.any()).describe("type"),
    limit: z.number().describe("limit"),
    offset: z.number().describe("offset")
    },
    handler: async (args) => {
      try {
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/api/v1/chat_log`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(args)
        });
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },

  // 联系人列表
  {
    name: "getContactList",
    description: "getContactList (GET /api/v1/contact)",
    schema: {
      keyword: z.string().describe("keyword"),
    limit: z.number().describe("limit"),
    offset: z.number().describe("offset")
    },
    handler: async (args) => {
      try {
        const queryParams = new URLSearchParams();
        queryParams.append("keyword", String(args.keyword));
        queryParams.append("limit", String(args.limit));
        queryParams.append("offset", String(args.offset));
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/api/v1/contact${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },

  // 群聊列表
  {
    name: "getChatroomList",
    description: "getChatroomList (GET /api/v1/chatroom)",
    schema: {
      keyword: z.string().describe("keyword"),
    limit: z.number().describe("limit"),
    offset: z.number().describe("offset")
    },
    handler: async (args) => {
      try {
        const queryParams = new URLSearchParams();
        queryParams.append("keyword", String(args.keyword));
        queryParams.append("limit", String(args.limit));
        queryParams.append("offset", String(args.offset));
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/api/v1/chatroom${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },

  // 会话列表
  {
    name: "getSessionList",
    description: "getSessionList (GET /api/v1/session)",
    schema: {
      limit: z.number().describe("limit"),
    offset: z.number().describe("offset")
    },
    handler: async (args) => {
      try {
        const queryParams = new URLSearchParams();
        queryParams.append("limit", String(args.limit));
        queryParams.append("offset", String(args.offset));
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/api/v1/session${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },

  // 获取图片
  {
    name: "getImage",
    description: "getImage (GET /image/{id})",
    schema: {
      id: z.string().describe("id"),
    info: z.boolean().describe("info")
    },
    handler: async (args) => {
      try {
        const queryParams = new URLSearchParams();
        queryParams.append("info", String(args.info));
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/image/${args.id}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },

  // 获取语音
  {
    name: "getVoice",
    description: "getVoice (GET /voice/{id})",
    schema: {
      id: z.string().describe("id")
    },
    handler: async (args) => {
      try {
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/voice/${args.id}`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },

  // 获取视频
  {
    name: "getVideo",
    description: "getVideo (GET /video/{id})",
    schema: {
      id: z.string().describe("id"),
    info: z.boolean().describe("info")
    },
    handler: async (args) => {
      try {
        const queryParams = new URLSearchParams();
        queryParams.append("info", String(args.info));
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/video/${args.id}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },

  // 获取文件
  {
    name: "getFile",
    description: "getFile (GET /file/{id})",
    schema: {
      id: z.string().describe("id"),
    info: z.boolean().describe("info")
    },
    handler: async (args) => {
      try {
        const queryParams = new URLSearchParams();
        queryParams.append("info", String(args.info));
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/file/${args.id}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },

  // 直接访问数据文件
  {
    name: "accessDataFile",
    description: "accessDataFile (GET /data/{path})",
    schema: {
      path: z.string().describe("path")
    },
    handler: async (args) => {
      try {
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}/data/${args.path}`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  },
  // Get current state
  {
    name: "getState",
    description: "Get the current state of the system",
    schema: {},
    handler: async () => {
      try {
        const res = await fetch(`${process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030"}`);
        const data = await res.json();
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }]
        };
      }
    }
  }
];

// Try to load custom handlers from handlers/ directory
try {
  // This allows users to add new tools or override existing ones 
  // by creating files in the handlers/ directory
  const fs = require('fs');
  const path = require('path');
  
  const handlersDir = path.resolve(__dirname, 'handlers');
  if (fs.existsSync(handlersDir)) {
    fs.readdirSync(handlersDir)
      .filter(file => file.endsWith('.js') || file.endsWith('.ts'))
      .filter(file => file !== 'index.js' && file !== 'index.ts' && !file.startsWith('README'))
      .forEach(file => {
        const handlerName = path.basename(file, path.extname(file));
        try {
          const handlerModule = require(`./handlers/${handlerName}`);
          
          // Check if this handler is replacing an existing one or adding a new one
          const existingToolIndex = toolDefinitions.findIndex(tool => tool.name === handlerName);
          
          if (existingToolIndex >= 0 && handlerModule.handler) {
            // Replace the handler but keep the name, description and schema
            console.log(`Using custom handler for ${handlerName}`);
            toolDefinitions[existingToolIndex].handler = handlerModule.handler;
            
            // Update schema if provided
            if (handlerModule.paramSchema) {
              toolDefinitions[existingToolIndex].schema = handlerModule.paramSchema;
            }
          } else if (handlerModule.handler) {
            // Add new tool
            console.log(`Adding custom tool: ${handlerName}`);
            toolDefinitions.push({
              name: handlerName,
              description: `Custom tool: ${handlerName}`,
              schema: handlerModule.paramSchema || {},
              handler: handlerModule.handler
            });
          }
        } catch (error) {
          console.error(`Error loading handler ${handlerName}: ${error.message}`);
        }
      });
  }
} catch (error) {
  console.error(`Error scanning for custom handlers: ${error.message}`);
}

// Register all tools with the server
toolDefinitions.forEach(tool => 
  server.tool(
    tool.name,
    tool.description,
    tool.schema,
    tool.handler
  )
);

// Start the server with stdio transport for Claude Desktop
server.registerTransport(new StdioServerTransport({ input: process.stdin, output: process.stdout }));
process.stdin.resume();