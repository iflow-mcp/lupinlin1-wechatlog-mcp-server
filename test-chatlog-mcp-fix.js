#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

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

// 创建目录（如果不存在）
function ensureDirectoryExists(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// 下载文件到本地（修复版本）
async function downloadFileToLocal(url, savePath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https:') ? https : http;
    
    const request = protocol.get(url, (response) => {
      // 处理重定向
      if (response.statusCode === 302 || response.statusCode === 301) {
        const redirectUrl = response.headers.location;
        if (redirectUrl) {
          const absoluteUrl = resolveUrl(url, redirectUrl);
          console.log(`重定向: ${url} -> ${absoluteUrl}`);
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

// 测试修复后的图片下载
async function testImageDownload() {
  const imageUrl = 'http://127.0.0.1:5030/image/dd42fdc3408fca84b8c43d1112958be0';
  const savePath = './downloads/修复测试图片.jpg';
  
  console.log('🧪 测试修复后的图片下载功能...');
  console.log('图片URL:', imageUrl);
  console.log('保存路径:', savePath);
  
  try {
    const result = await downloadFileToLocal(imageUrl, savePath);
    console.log('✅ 下载成功！');
    console.log('文件大小:', (result.fileSize / 1024).toFixed(2), 'KB');
    console.log('保存位置:', result.filePath);
    
    // 验证文件是否存在
    if (fs.existsSync(savePath)) {
      const stats = fs.statSync(savePath);
      console.log('文件验证: 成功');
      console.log('实际大小:', stats.size, 'bytes');
    } else {
      console.log('文件验证: 失败 - 文件不存在');
    }
    
  } catch (error) {
    console.log('❌ 下载失败:', error.message);
    console.log('错误详情:', error);
  }
}

// 运行测试
testImageDownload();