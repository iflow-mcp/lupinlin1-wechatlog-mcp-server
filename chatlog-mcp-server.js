#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const https = require("https");
const http = require("http");
const { spawn } = require("child_process");
const readline = require("readline");

// Chatlog MCP Server
const CHATLOG_BASE_URL =
  process.env.CHATLOG_BASE_URL || "http://127.0.0.1:5030";
const DEFAULT_DOWNLOAD_DIR =
  process.env.DEFAULT_DOWNLOAD_DIR || "/tmp/chatlog-downloads";

// 文件下载辅助函数
// 创建目录（如果不存在）
function ensureDirectoryExists(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// 解析相对路径为绝对URL
function resolveUrl(baseUrl, relativeUrl) {
  try {
    if (relativeUrl.startsWith('http://') || relativeUrl.startsWith('https://')) {
      return relativeUrl; // 已经是绝对URL
    }
    
    const baseObj = new URL(baseUrl);
    if (relativeUrl.startsWith('/')) {
      // 相对于根路径的绝对路径
      return `${baseObj.protocol}//${baseObj.host}${relativeUrl}`;
    } else {
      // 相对路径
      return new URL(relativeUrl, baseUrl).href;
    }
  } catch (error) {
    throw new Error(`Invalid URL resolution: ${error.message}`);
  }
}

// 下载文件到本地
async function downloadFileToLocal(url, savePath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https:') ? https : http;
    
    const request = protocol.get(url, (response) => {
      // 处理重定向
      if (response.statusCode === 302 || response.statusCode === 301) {
        const redirectUrl = response.headers.location;
        if (redirectUrl) {
          const absoluteUrl = resolveUrl(url, redirectUrl);
          downloadFileToLocal(absoluteUrl, savePath)
            .then(resolve)
            .catch(reject);
          return;
        }
      }
      
      if (response.statusCode !== 200) {
        reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
        return;
      }
      
      // 确保目录存在
      ensureDirectoryExists(savePath);
      
      // 创建写入流
      const fileStream = fs.createWriteStream(savePath);
      let downloadedBytes = 0;
      const totalBytes = parseInt(response.headers['content-length'] || '0');
      
      response.on('data', (chunk) => {
        downloadedBytes += chunk.length;
      });
      
      // 直接管道传输到文件流
      response.pipe(fileStream);
      
      fileStream.on('finish', () => {
        resolve({
          success: true,
          filePath: path.resolve(savePath),
          fileSize: downloadedBytes,
          totalSize: totalBytes,
          message: `文件下载成功：${savePath}`
        });
      });
      
      response.on('error', (error) => {
        fileStream.destroy();
        if (fs.existsSync(savePath)) {
          fs.unlinkSync(savePath); // 清理部分下载的文件
        }
        reject(error);
      });
      
      fileStream.on('error', (error) => {
        reject(error);
      });
      
    });
    
    request.on('error', (error) => {
      reject(error);
    });
    
    // 设置超时
    request.setTimeout(60000, () => {
      request.destroy();
      reject(new Error('下载超时'));
    });
  });
}

// 兼容的fetch函数实现
async function compatibleFetch(url, options = {}) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https:') ? https : http;
    const urlObj = new URL(url);
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: options.headers || {},
    };

    const req = protocol.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        const response = {
          status: res.statusCode,
          statusText: res.statusMessage,
          headers: {
            get: (name) => res.headers[name.toLowerCase()]
          },
          json: async () => JSON.parse(data),
          text: async () => data
        };
        resolve(response);
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (options.body) {
      req.write(options.body);
    }

    req.end();
  });
}

// 工具定义
const tools = [
  {
    name: "healthCheck",
    description:
      "健康检查 - 检查Chatlog API服务的运行状态和可用性。此接口用于验证服务是否正常运行，返回服务状态信息。无需参数，调用成功表示服务可用，失败表示服务异常或不可访问。",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "queryChatLog",
    description:
      "聊天记录查询 - 查询指定聊天对象的聊天记录。支持按时间范围、发送者、关键词等维度筛选。talker为必需参数，标识聊天对象（用户ID或群聊）；time为必需参数，支持标准时间格式查询。返回包含消息内容、时间戳、发送者等详细信息的聊天记录数据。",
    inputSchema: {
      type: "object",
      properties: {
        talker: {
          type: "string",
          description:
            "聊天对象标识符（示例：filehelper（文件传输助手）、newsapp（腾讯新闻）、用户wxid_开头格式、群聊@chatroom结尾格式）",
        },
        time: {
          type: "string",
          description:
            "时间范围（支持格式：2023-01-01单一日期、2023-01-01~2023-01-31日期范围、2023-01-01/14:30精确时间、2023-01-01/14:30~2023-01-01/15:30时间段、2023年份、2023-04或202304月份）",
        },
        sender: {
          type: "string",
          description:
            "发送者筛选（指定发送者ID，格式：wxid_开头，如wxid_1234567890abcdef）",
        },
        keyword: {
          type: "string",
          description: "关键词搜索（在消息内容中搜索）",
        },
        limit: { type: "integer", description: "限制返回数量" },
        offset: {
          type: "integer",
          description: "偏移量（用于分页查询，从0开始，不传则从0开始）",
        },
      },
      required: ["talker", "time"],
    },
  },
  {
    name: "getContactList",
    description:
      "联系人列表 - 获取微信联系人列表，支持关键词搜索和分页。可通过keyword参数按昵称、备注名等搜索联系人，limit和offset参数控制分页。返回联系人详细信息，包括ID、昵称、备注名、头像等。所有参数均为可选，不传keyword返回所有联系人。",
    inputSchema: {
      type: "object",
      properties: {
        keyword: {
          type: "string",
          description: "关键词搜索（按昵称、备注名等搜索，可选）",
        },
        limit: { type: "integer", description: "限制返回数量" },
        offset: {
          type: "integer",
          description: "偏移量（用于分页查询，从0开始，不传则从0开始）",
        },
        format: {
          type: "string",
          description: "输出格式（json、csv、纯文本，建议csv）",
        },
      },
    },
  },
  {
    name: "getChatroomList",
    description:
      "群聊列表 - 获取微信群聊列表，支持关键词搜索和分页。可通过keyword参数按群名称搜索群聊，limit和offset参数控制分页。返回群聊详细信息，包括群ID、群名称、群成员数量、群主等。所有参数均为可选，不传keyword返回所有群聊。",
    inputSchema: {
      type: "object",
      properties: {
        keyword: {
          type: "string",
          description: "关键词搜索（按群名称搜索，可选）",
        },
        limit: { type: "integer", description: "限制返回数量" },
        offset: {
          type: "integer",
          description: "偏移量（用于分页查询，从0开始，不传则从0开始）",
        },
        format: {
          type: "string",
          description: "输出格式（json、csv、纯文本，建议csv）",
        },
      },
    },
  },
  {
    name: "getSessionList",
    description:
      "会话列表 - 获取微信会话列表，包括个人聊天和群聊会话。按照最近会话时间排序，显示最新的会话记录。limit和offset参数控制分页。返回会话详细信息，包括会话对象、最后消息时间、未读消息数等。所有参数均为可选。",
    inputSchema: {
      type: "object",
      properties: {
        keyword: { type: "string", description: "搜索关键词" },
        limit: { type: "integer", description: "限制返回数量" },
        offset: {
          type: "integer",
          description: "偏移量（用于分页查询，从0开始，不传则从0开始）",
        },
        format: {
          type: "string",
          description: "输出格式（json、csv、纯文本，建议csv）",
        },
      },
    },
  },
  {
    name: "downloadImage",
    description:
      "下载图片文件 - 根据图片ID下载图片文件。API返回302重定向到实际.dat文件位置，自动解密加密图片。图片ID从聊天记录中的contents.path字段中提取文件名部分。实际文件路径：/data/msg/attach/[用户ID]/[日期]/Img/[ID].dat",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description:
            "图片ID（32位MD5哈希值，如：595f549d393e960a64b9a4883a6dd1fe）",
        },
        saveDir: {
          type: "string",
          description: "保存目录路径（可选，默认当前目录）",
        },
        fileName: {
          type: "string",
          description: "文件名（可选，默认image.jpg）",
        },
      },
      required: ["id"],
    },
  },
  {
    name: "downloadVoice",
    description:
      "下载语音文件 - 根据语音ID下载语音文件。API直接返回200 OK和MP3音频二进制数据，已自动将SILK格式转换为标准MP3格式。语音ID从聊天记录中的contents.voice字段直接获取。无需重定向，直接下载即可。",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "语音ID（如：1049993327970549587）",
        },
        saveDir: {
          type: "string",
          description: "保存目录路径（可选，默认当前目录）",
        },
        fileName: {
          type: "string",
          description: "文件名（可选，默认voice.mp3）",
        },
      },
      required: ["id"],
    },
  },
  {
    name: "downloadVideo",
    description:
      "下载视频文件 - 根据视频ID下载视频文件。API返回302重定向到实际.mp4文件位置。视频ID从聊天记录中的contents.path字段中提取文件名部分。实际文件路径：/data/msg/video/[日期]/[ID].mp4",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description:
            "视频ID（32位MD5哈希值，如：0ca5deec7e12e31c181f90739b36adf8）",
        },
        saveDir: {
          type: "string",
          description: "保存目录路径（可选，默认当前目录）",
        },
        fileName: {
          type: "string",
          description: "文件名（可选，默认video.mp4）",
        },
      },
      required: ["id"],
    },
  },
  {
    name: "downloadFile",
    description:
      "下载文件 - 根据文件ID下载文件。API返回302重定向到实际文件位置，保持原始文件名和扩展名。支持各种文件格式（Office文档、PDF、压缩包等）。文件ID从聊天记录中的contents.md5字段直接获取。实际文件路径：/data/msg/file/[日期]/[原始文件名]",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description:
            "文件ID（32位MD5哈希值，如：2f1f1f44dcfae02b58c5421d84557f8c）",
        },
        saveDir: {
          type: "string",
          description: "保存目录路径（可选，默认当前目录）",
        },
        fileName: {
          type: "string",
          description: "文件名（可选，默认保持原始文件名）",
        },
      },
      required: ["id"],
    },
  },
  {
    name: "accessDataFile",
    description:
      "获取数据文件URL - 通过文件路径直接访问数据文件。支持访问数据库文件、日志文件、配置文件等系统数据文件。提供直接文件访问能力，返回包含URL、路径和类型的JSON对象，可用于系统数据管理和文件操作。",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description:
            "数据文件路径（示例：messages.db, config.json, logs/error.log, 支持相对路径和绝对路径）",
        },
      },
      required: ["path"],
    },
  },
];

// API 调用函数
async function callAPI(method, path, data = null) {
  const url = `${CHATLOG_BASE_URL}${path}`;
  const options = {
    method: method,
    headers: {
      "Content-Type": "application/json",
    },
  };

  if (data && method !== "GET") {
    options.body = JSON.stringify(data);
  }

  try {
    const response = await compatibleFetch(url, options);
    const contentType = response.headers.get("content-type");

    if (contentType && contentType.includes("application/json")) {
      const result = await response.json();
      return result;
    } else {
      const text = await response.text();
      return { data: text, contentType: "text/plain" };
    }
  } catch (error) {
    return { error: error.message };
  }
}

// 处理工具调用
async function handleToolCall(name, args) {
  switch (name) {
    case "healthCheck":
      return await callAPI("GET", "/health");

    case "queryChatLog":
      const chatLogParams = new URLSearchParams(args).toString();
      return await callAPI("GET", `/api/v1/chatlog?${chatLogParams}`);

    case "getContactList":
      const contactParams = new URLSearchParams(args).toString();
      return await callAPI("GET", `/api/v1/contact?${contactParams}`);

    case "getChatroomList":
      const chatroomParams = new URLSearchParams(args).toString();
      return await callAPI("GET", `/api/v1/chatroom?${chatroomParams}`);

    case "getSessionList":
      const sessionParams = new URLSearchParams(args).toString();
      return await callAPI("GET", `/api/v1/session?${sessionParams}`);

    case "downloadImage":
      try {
        // 处理保存目录，优先使用参数，其次使用环境变量默认值
        let imgSaveDir;
        if (args.saveDir) {
          if (!path.isAbsolute(args.saveDir)) {
            throw new Error("saveDir 必须是绝对路径");
          }
          imgSaveDir = args.saveDir;
        } else {
          imgSaveDir = DEFAULT_DOWNLOAD_DIR;
        }
        
        const imgFileName = args.fileName || `image_${args.id}.jpg`;
        const imgFullPath = path.resolve(imgSaveDir, imgFileName);
        const downloadUrl = `${CHATLOG_BASE_URL}/image/${args.id}`;
        
        const result = await downloadFileToLocal(downloadUrl, imgFullPath);
        return {
          success: true,
          type: "image",
          imageId: args.id,
          ...result,
          thumbnailInfo: "图片已下载到本地，可直接查看"
        };
      } catch (error) {
        return {
          success: false,
          type: "image",
          imageId: args.id,
          error: `图片下载失败: ${error.message}`,
          fallbackCommand: `curl -L "${CHATLOG_BASE_URL}/image/${args.id}" -o "${args.saveDir || DEFAULT_DOWNLOAD_DIR}/${args.fileName || 'image.jpg'}"`
        };
      }

    case "downloadVoice":
      try {
        // 处理保存目录，优先使用参数，其次使用环境变量默认值
        let voiceSaveDir;
        if (args.saveDir) {
          if (!path.isAbsolute(args.saveDir)) {
            throw new Error("saveDir 必须是绝对路径");
          }
          voiceSaveDir = args.saveDir;
        } else {
          voiceSaveDir = DEFAULT_DOWNLOAD_DIR;
        }
        
        const voiceFileName = args.fileName || `voice_${args.id}.mp3`;
        const voiceFullPath = path.resolve(voiceSaveDir, voiceFileName);
        const downloadUrl = `${CHATLOG_BASE_URL}/voice/${args.id}`;
        
        const result = await downloadFileToLocal(downloadUrl, voiceFullPath);
        return {
          success: true,
          type: "voice",
          voiceId: args.id,
          ...result,
          audioInfo: "语音文件已转换为MP3格式并下载到本地"
        };
      } catch (error) {
        return {
          success: false,
          type: "voice",
          voiceId: args.id,
          error: `语音下载失败: ${error.message}`,
          fallbackCommand: `curl "${CHATLOG_BASE_URL}/voice/${args.id}" -o "${args.saveDir || DEFAULT_DOWNLOAD_DIR}/${args.fileName || 'voice.mp3'}"`
        };
      }

    case "downloadVideo":
      try {
        // 处理保存目录，优先使用参数，其次使用环境变量默认值
        let videoSaveDir;
        if (args.saveDir) {
          if (!path.isAbsolute(args.saveDir)) {
            throw new Error("saveDir 必须是绝对路径");
          }
          videoSaveDir = args.saveDir;
        } else {
          videoSaveDir = DEFAULT_DOWNLOAD_DIR;
        }
        
        const videoFileName = args.fileName || `video_${args.id}.mp4`;
        const videoFullPath = path.resolve(videoSaveDir, videoFileName);
        const downloadUrl = `${CHATLOG_BASE_URL}/video/${args.id}`;
        
        const result = await downloadFileToLocal(downloadUrl, videoFullPath);
        return {
          success: true,
          type: "video",
          videoId: args.id,
          ...result,
          videoInfo: "视频文件已下载到本地，支持常见播放器播放"
        };
      } catch (error) {
        return {
          success: false,
          type: "video",
          videoId: args.id,
          error: `视频下载失败: ${error.message}`,
          fallbackCommand: `curl -L "${CHATLOG_BASE_URL}/video/${args.id}" -o "${args.saveDir || DEFAULT_DOWNLOAD_DIR}/${args.fileName || 'video.mp4'}"`
        };
      }

    case "downloadFile":
      try {
        // 处理保存目录，优先使用参数，其次使用环境变量默认值
        let fileSaveDir;
        if (args.saveDir) {
          if (!path.isAbsolute(args.saveDir)) {
            throw new Error("saveDir 必须是绝对路径");
          }
          fileSaveDir = args.saveDir;
        } else {
          fileSaveDir = DEFAULT_DOWNLOAD_DIR;
        }
        
        const fileFileName = args.fileName || `file_${args.id}`;
        const fileFullPath = path.resolve(fileSaveDir, fileFileName);
        const downloadUrl = `${CHATLOG_BASE_URL}/file/${args.id}`;
        
        const result = await downloadFileToLocal(downloadUrl, fileFullPath);
        return {
          success: true,
          type: "file",
          fileId: args.id,
          ...result,
          fileInfo: "文件已下载到本地，保持原始格式"
        };
      } catch (error) {
        return {
          success: false,
          type: "file",
          fileId: args.id,
          error: `文件下载失败: ${error.message}`,
          fallbackCommand: `curl -L "${CHATLOG_BASE_URL}/file/${args.id}" -o "${args.saveDir || DEFAULT_DOWNLOAD_DIR}/${args.fileName || 'file_' + args.id}"`
        };
      }

    case "accessDataFile":
      const dataFileUrl = `${CHATLOG_BASE_URL}/data/${args.path}`;
      return { url: dataFileUrl, path: args.path, type: "data" };

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// 发送消息到 stdout
function sendMessage(message) {
  console.log(JSON.stringify(message));
}

// 读取 stdin
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
});

// 处理请求
rl.on("line", async (line) => {
  try {
    const request = JSON.parse(line);

    if (request.method === "initialize") {
      sendMessage({
        jsonrpc: "2.0",
        id: request.id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: {
            tools: {},
          },
          serverInfo: {
            name: "wechatlog",
            version: "1.0.0",
          },
        },
      });
    } else if (request.method === "tools/list") {
      sendMessage({
        jsonrpc: "2.0",
        id: request.id,
        result: {
          tools: tools,
        },
      });
    } else if (request.method === "tools/call") {
      const result = await handleToolCall(
        request.params.name,
        request.params.arguments,
      );
      sendMessage({
        jsonrpc: "2.0",
        id: request.id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        },
      });
    } else {
      sendMessage({
        jsonrpc: "2.0",
        id: request.id,
        error: {
          code: -32601,
          message: "Method not found",
        },
      });
    }
  } catch (error) {
    sendMessage({
      jsonrpc: "2.0",
      id: request.id || null,
      error: {
        code: -32700,
        message: "Parse error",
        data: error.message,
      },
    });
  }
});

// 发送初始化消息到Claude Code
sendMessage({
  jsonrpc: "2.0",
  method: "initialize",
  params: {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: {
      name: "chatlog-mcp-server",
      version: "1.0.0",
    },
  },
});
