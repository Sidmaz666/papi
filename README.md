# Puter.js API Layer

This repository contains an API layer between the puterjs AI services and your frontend applications. It provides a clean REST API interface for accessing Puter's powerful capabilities including AI services, cloud storage, hosting, key-value storage, networking, serverless workers, and app management.

## 🙏 Acknowledgements

This project is built on top of the amazing **[Puter.js](https://developer.puter.com)** platform and SDK. We extend our sincere gratitude to the Puter team for providing such comprehensive and powerful cloud services.

### **Puter.js Services Used:**

- **🤖 AI Services**: Chat completion, image generation, OCR, text-to-speech
- **☁️ Cloud Storage**: File system operations and management
- **🌐 Hosting**: Website deployment and subdomain management
- **🗄️ Key-Value Store**: NoSQL database operations
- **🌍 Networking**: HTTP request handling and CORS-free operations
- **⚡ Serverless Workers**: Code execution and management
- **📱 Apps Management**: Application lifecycle management

### **Puter.js Resources:**
- **Website**: [https://developer.puter.com](https://developer.puter.com)
- **Documentation**: [https://docs.puter.com](https://docs.puter.com)
- **GitHub**: [https://github.com/HeyPuter/puter](https://github.com/HeyPuter/puter)
- **Community**: [https://discord.gg/puter](https://discord.gg/puter)

---

**Note**: This API layer is a wrapper around Puter.js services. All core functionality is powered by Puter's infrastructure and SDK.

## 🚀 Features

### AI Services
- **Authentication Management**: Secure token-based authentication with Puter.js
- **AI Chat**: Chat with various AI models (GPT-4, Claude, etc.)
- **Image Generation**: Generate images using DALL-E and other AI models
- **OCR (Text Extraction)**: Extract text from images
- **Text-to-Speech**: Convert text to speech with multiple voices and languages

### Cloud Storage
- **File Operations**: Write, read, create, delete, and manage files
- **Directory Management**: Create directories, list contents, get file info
- **Cloud File System**: Full access to Puter's cloud storage

### Hosting
- **Website Deployment**: Create and manage hosting subdomains
- **Static Site Hosting**: Serve files from cloud storage
- **Subdomain Management**: List, update, and delete hosting deployments

### Key-Value Store
- **Data Storage**: Store and retrieve key-value pairs
- **Pattern Matching**: List keys with wildcard patterns
- **Bulk Operations**: Flush all data or manage multiple keys

### Networking
- **HTTP Requests**: Make secure HTTP/HTTPS requests
- **CORS-Free**: Bypass CORS restrictions using Puter's infrastructure
- **Secure Connections**: TLS support for encrypted communications

### Serverless Workers
- **Code Execution**: Create and manage serverless functions
- **Worker Management**: Deploy, list, and delete workers
- **Scalable Computing**: Run code without managing infrastructure

### Apps Management
- **Puter Apps**: Create and manage Puter applications
- **App Lifecycle**: Deploy, update, and remove apps
- **Integration**: Seamless integration with Puter ecosystem

### System Features
- **Automatic Token Management**: Tokens are automatically stored and reused for all API calls
- **Persistent Storage**: Tokens are saved to file and survive server restarts
- **RESTful API**: Clean, consistent API endpoints
- **API Key Protection**: Optional API key authentication for production use

## 🛠️ Tech Stack

- **Backend**: Express.js
- **HTTP Client**: Axios
- **Authentication**: Puter.js SDK
- **Frontend**: HTML/CSS/JavaScript with Puter.js integration
- **Storage**: File-based token persistence

## 📋 Prerequisites

- Node.js (version 14 or higher)
- npm or yarn
- A Puter account (optional, temporary users can be created)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Server

```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000` (or the port specified in your environment variables).

### 3. Get Your Authentication Token

1. Visit `http://localhost:3000/auth`
2. Choose either "Temporary Login" or "User Login"
3. Complete the authentication process
4. Your token is automatically stored on the server

### 4. Use the API

Make API calls directly - no need to pass tokens or session IDs!

## 📚 API Endpoints

### Authentication

- **GET** `/auth` - Authentication page to get your token
- **POST** `/api/store-token` - Store your authentication token (called automatically)
- **GET** `/api/token-status` - Check if you have a valid token

### AI Services

- **POST** `/api/chat` - Chat with AI models
- **POST** `/api/generate-image` - Generate images with AI
- **POST** `/api/extract-text` - Extract text from images (OCR)
- **POST** `/api/text-to-speech` - Convert text to speech

### Cloud Storage

- **POST** `/api/storage/write` - Write files to cloud storage
- **POST** `/api/storage/read` - Read files from cloud storage
- **POST** `/api/storage/mkdir` - Create directories
- **POST** `/api/storage/readdir` - List directory contents
- **POST** `/api/storage/delete` - Delete files/directories
- **POST** `/api/storage/stat` - Get file information

### Hosting

- **POST** `/api/hosting/create` - Create hosting subdomains
- **GET** `/api/hosting/list` - List hosting deployments
- **POST** `/api/hosting/delete` - Delete hosting deployments

### Key-Value Store

- **POST** `/api/kv/set` - Set key-value pairs
- **POST** `/api/kv/get` - Get values by key
- **POST** `/api/kv/list` - List all keys
- **POST** `/api/kv/delete` - Delete keys
- **POST** `/api/kv/flush` - Clear all data

### Networking

- **POST** `/api/net/fetch` - Make HTTP requests

### Serverless Workers

- **POST** `/api/workers/create` - Create serverless workers
- **GET** `/api/workers/list` - List all workers
- **POST** `/api/workers/delete` - Delete workers

### Apps Management

- **POST** `/api/apps/create` - Create Puter apps
- **GET** `/api/apps/list` - List all apps
- **POST** `/api/apps/delete` - Delete apps

### System

- **GET** `/` - Home page with documentation
- **GET** `/health` - Health check endpoint

## 🔐 Authentication

The system supports two authentication methods with automatic fallback:

### Method 1: Environment Variable (Priority 1)
Set `PUTERJS_KEY` in your `.env` file for immediate use:
```bash
PUTERJS_KEY=your-puterjs-token-here
```

### Method 2: Interactive Authentication (Priority 2)
If no `PUTERJS_KEY` is set, use the interactive authentication flow:

1. **Visit the Auth Page**: Go to `/auth` in your browser
2. **Choose Login Method**:
   - **Temporary Login**: Creates a temporary user account (good for testing)
   - **User Login**: Use your existing Puter account
3. **Automatic Token Storage**: Your token is automatically extracted and stored on the server
4. **Persistent Storage**: Token is saved to `puter_token.json` and survives server restarts

### Automatic Usage
All API endpoints automatically use the highest priority available token:
- **First**: `PUTERJS_KEY` from environment variables
- **Fallback**: Stored tokens from `puter_token.json`

## 📖 API Usage Examples

### Chat with AI

#### Simple Message
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": "Hello, how are you?"
      }
    ],
    "model": "gpt-4.1-nano"
  }'
```

#### Conversation with Context
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "system",
        "content": "You are a helpful AI assistant."
      },
      {
        "role": "user",
        "content": "Hello, how are you?"
      },
      {
        "role": "assistant",
        "content": "I am doing well, thank you for asking! How can I help you today?"
      },
      {
        "role": "user",
        "content": "I am doing well, how are you?"
      }
    ],
    "model": "gpt-4.1-nano"
  }'
```

### Generate an Image

```bash
curl -X POST http://localhost:3000/api/generate-image \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A beautiful sunset over mountains"
  }'
```

### Extract Text from Image (OCR)

```bash
curl -X POST http://localhost:3000/api/extract-text \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://example.com/image.jpg"
  }'
```

### Convert Text to Speech

```bash
curl -X POST http://localhost:3000/api/text-to-speech \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hello, this is a test of text to speech conversion.",
    "language": "en-US",
    "voice": "Joanna",
    "engine": "neural"
  }'
```

### Cloud Storage Operations

#### Write a File
```bash
curl -X POST http://localhost:3000/api/storage/write \
  -H "Content-Type: application/json" \
  -d '{
    "path": "~/Documents/hello.txt",
    "data": "Hello, World!",
    "options": {
      "overwrite": true
    }
  }'
```

#### Read a File
```bash
curl -X POST http://localhost:3000/api/storage/read \
  -H "Content-Type: application/json" \
  -d '{
    "path": "~/Documents/hello.txt"
  }'
```

#### Create Directory
```bash
curl -X POST http://localhost:3000/api/storage/mkdir \
  -H "Content-Type: application/json" \
  -d '{
    "path": "~/Documents/new-folder",
    "options": {
      "createMissingParents": true
    }
  }'
```

#### List Directory Contents
```bash
curl -X POST http://localhost:3000/api/storage/readdir \
  -H "Content-Type: application/json" \
  -d '{
    "path": "~/Documents"
  }'
```

### Hosting Operations

#### Create a Website
```bash
curl -X POST http://localhost:3000/api/hosting/create \
  -H "Content-Type: application/json" \
  -d '{
    "subdomain": "my-website",
    "dirPath": "~/Documents/website-files"
  }'
```

#### List All Websites
```bash
curl http://localhost:3000/api/hosting/list
```

#### Delete a Website
```bash
curl -X POST http://localhost:3000/api/hosting/delete \
  -H "Content-Type: application/json" \
  -d '{
    "subdomain": "my-website"
  }'
```

### Key-Value Store Operations

#### Set a Key-Value Pair
```bash
curl -X POST http://localhost:3000/api/kv/set \
  -H "Content-Type: application/json" \
  -d '{
    "key": "user:123",
    "value": {
      "name": "John Doe",
      "email": "john@example.com"
    }
  }'
```

#### Get a Value
```bash
curl -X POST http://localhost:3000/api/kv/get \
  -H "Content-Type: application/json" \
  -d '{
    "key": "user:123"
  }'
```

#### List All Keys
```bash
curl -X POST http://localhost:3000/api/kv/list \
  -H "Content-Type: application/json" \
  -d '{
    "pattern": "user:*",
    "returnValues": true
  }'
```

#### Delete a Key
```bash
curl -X POST http://localhost:3000/api/kv/delete \
  -H "Content-Type: application/json" \
  -d '{
    "key": "user:123"
  }'
```

### Networking Operations

#### Make HTTP Request
```bash
curl -X POST http://localhost:3000/api/net/fetch \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://api.example.com/data",
    "options": {
      "method": "POST",
      "headers": {
        "Authorization": "Bearer token123"
      },
      "body": "{\"key\": \"value\"}"
    }
  }'
```

### Serverless Workers

#### Create a Worker
```bash
curl -X POST http://localhost:3000/api/workers/create \
  -H "Content-Type: application/json" \
  -d '{
    "name": "email-processor",
    "code": "export default function(data) { return processEmail(data); }",
    "options": {
      "runtime": "node18"
    }
  }'
```

#### List All Workers
```bash
curl http://localhost:3000/api/workers/list
```

#### Delete a Worker
```bash
curl -X POST http://localhost:3000/api/workers/delete \
  -H "Content-Type: application/json" \
  -d '{
    "name": "email-processor"
  }'
```

### Apps Management

#### Create an App
```bash
curl -X POST http://localhost:3000/api/apps/create \
  -H "Content-Type: application/json" \
  -d '{
    "name": "my-app",
    "indexURL": "https://example.com/app/index.html",
    "title": "My Awesome App",
    "description": "A powerful application built with Puter.js"
  }'
```

#### List All Apps
```bash
curl http://localhost:3000/api/apps/list
```

#### Delete an App
```bash
curl -X POST http://localhost:3000/api/apps/delete \
  -H "Content-Type: application/json" \
  -d '{
    "name": "my-app"
  }'
```

### Check Token Status

```bash
curl http://localhost:3000/api/token-status
```

## 🔑 API Key Authentication Examples

When `API_KEYS` is set in your environment variables, all AI endpoints require the `Authorization` header:

### Chat with AI (with API Key)
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-secret-api-key" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": "Hello, how are you?"
      }
    ],
    "model": "gpt-4.1-nano"
  }'
```

### Generate Image (with API Key)
```bash
curl -X POST http://localhost:3000/api/generate-image \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-secret-api-key" \
  -d '{
    "prompt": "A beautiful sunset over mountains"
  }'
```

### Cloud Storage (with API Key)
```bash
curl -X POST http://localhost:3000/api/storage/write \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-secret-api-key" \
  -d '{
    "path": "~/Documents/test.txt",
    "data": "Hello, World!"
  }'
```

### Check API Key Status
```bash
curl http://localhost:3000/api/api-key-status
```

## ⚙️ Configuration

### Environment Variables

- `PORT`: Server port (default: 3000)
- `PUTERJS_KEY`: Direct Puter.js token (optional, takes priority over stored tokens)
- `API_KEYS`: Comma-separated list of API keys for endpoint protection (optional)

### Available AI Models

The chat endpoint supports a comprehensive range of AI models:

#### GPT Models
- `gpt-4o-mini` - GPT-4 Omni Mini
- `gpt-4o` - GPT-4 Omni
- `gpt-5` - GPT-5
- `gpt-5-mini` - GPT-5 Mini
- `gpt-5-nano` - GPT-5 Nano
- `gpt-5-chat-latest` - Latest GPT-5 Chat

#### GPT-4.1 Series
- `gpt-4.1` - GPT-4.1
- `gpt-4.1-mini` - GPT-4.1 Mini
- `gpt-4.1-nano` - GPT-4.1 Nano (default)

#### GPT-4.5
- `gpt-4.5-preview` - GPT-4.5 Preview

#### Claude Models (Anthropic)
- `claude-sonnet-4` - Claude Sonnet 4
- `claude-opus-4` - Claude Opus 4
- `claude-3-7-sonnet` - Claude 3.7 Sonnet
- `claude-3-5-sonnet` - Claude 3.5 Sonnet

#### DeepSeek Models
- `deepseek-chat` - DeepSeek Chat
- `deepseek-reasoner` - DeepSeek Reasoner

#### Gemini Models (Google)
- `gemini-2.0-flash` - Gemini 2.0 Flash
- `gemini-1.5-flash` - Gemini 1.5 Flash

#### Meta Llama Models
- `meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo` - Meta Llama 3.1 8B
- `meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo` - Meta Llama 3.1 70B
- `meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo` - Meta Llama 3.1 405B

#### Other Advanced Models
- `o1` - O1
- `o1-mini` - O1 Mini
- `o1-pro` - O1 Pro
- `o3` - O3
- `o3-mini` - O3 Mini
- `o4-mini` - O4 Mini
- `mistral-large-latest` - Mistral Large
- `pixtral-large-latest` - Pixtral Large
- `codestral-latest` - Codestral
- `google/gemma-2-27b-it` - Google Gemma 2 27B
- `grok-beta` - Grok Beta

**Note**: Model availability may vary based on your Puter account and current service status. The default model is `gpt-4.1-nano` if no model is specified.

### Text-to-Speech Options

- **Languages**: en-US, fr-FR, de-DE, ja-JP, and many others
- **Voices**: Joanna, Matthew, Salli, and more
- **Engines**: standard, neural, generative

### Cloud Storage Options

- **File Operations**: Support for text, binary, and structured data
- **Directory Management**: Create nested directories with missing parent creation
- **File Deduplication**: Automatic file naming to avoid conflicts
- **Overwrite Protection**: Configurable overwrite behavior

### Hosting Options

- **Subdomain Management**: Create custom subdomains on `puter.site`
- **Directory Binding**: Link hosting to specific cloud storage directories
- **Static File Serving**: Serve HTML, CSS, JavaScript, and other static assets

### Key-Value Store Options

- **Data Types**: Support for strings, numbers, booleans, objects, and arrays
- **Pattern Matching**: Wildcard support for key listing (`user:*`, `config-*`)
- **Bulk Operations**: Efficient data management for large datasets
- **Size Limits**: Keys up to 1KB, values up to 400KB

## 🏗️ Architecture

```
Frontend → Express Server → Puter.js API → Various Services
                                    ├── AI Services (OpenAI, Claude, etc.)
                                    ├── Cloud Storage
                                    ├── Hosting Infrastructure
                                    ├── Key-Value Database
                                    ├── Networking Layer
                                    ├── Serverless Runtime
                                    └── App Management
```

1. **Frontend**: Makes requests to your Express server
2. **Express Server**: Handles authentication and routes requests
3. **Puter.js API**: Authenticates and forwards requests to appropriate services
4. **Service Layer**: Various Puter.js services handle the actual operations

## 🔒 Security Features

- Token-based authentication
- Automatic token management
- Input validation and sanitization
- Error handling with secure error messages
- Secure headers and CORS configuration
- File-based token persistence
- Optional API key protection for production

## 🧪 Testing

### Automated AI Testing

Run the test script to verify all AI functionality:

```bash
# Make sure you're authenticated first at /auth
node test-api.js
```

The test script will:
- Verify your token is valid
- Test all AI endpoints (chat, image generation, OCR, text-to-speech)
- Provide detailed feedback on each test

### Manual Testing

1. Start the server: `npm start`
2. Visit `http://localhost:3000/auth`
3. Complete authentication
4. Test the API endpoints using curl, Postman, or your frontend

### Health Check

```bash
curl http://localhost:3000/health
```

## 🚨 Error Handling

The API returns consistent error responses:

```json
{
  "error": "Error description",
  "details": "Additional error information"
}
```

Common HTTP status codes:
- `200` - Success
- `400` - Bad Request (missing parameters)
- `401` - Unauthorized (no valid token found)
- `404` - Not Found
- `500` - Internal Server Error

## 🔄 Token Management

- **Automatic Storage**: Tokens are automatically stored when you authenticate
- **File Persistence**: Tokens are saved to `puter_token.json` on the server
- **Automatic Loading**: Tokens are loaded from file when server starts
- **No Manual Management**: You never need to pass tokens or session IDs
- **Server Restart Safe**: Tokens survive server restarts

## 🚀 Production Deployment

### Environment Variables

```bash
PORT=3000
NODE_ENV=production
PUTERJS_KEY=your-production-puterjs-token
API_KEYS=your-secure-api-key-1,your-secure-api-key-2
```

### Process Management

Use PM2 or similar process manager:

```bash
npm install -g pm2
pm2 start server.js --name "puterjs-api"
pm2 startup
pm2 save
```

### Security Considerations

- Use HTTPS in production
- Implement rate limiting
- Add CORS configuration
- Use environment variables for sensitive data
- Implement proper logging
- Add monitoring and health checks

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 🆘 Support

If you encounter any issues:

1. Check the console logs for error messages
2. Verify your authentication token is valid using `/api/token-status`
3. Ensure you've either:
   - Set `PUTERJS_KEY` in your environment variables, OR
   - Authenticated at `/auth` first
4. Check the Puter.js documentation for API changes

## 📚 Swagger API Documentation

### Interactive API Documentation

Your API comes with comprehensive, interactive Swagger documentation that makes it easy to explore and test all endpoints.

#### Accessing Swagger Docs

- **URL**: `http://localhost:3000/docs`
- **Description**: Interactive API documentation with testing capabilities
- **Features**: Try endpoints directly, view schemas, and see examples

#### What's Documented

The Swagger documentation covers **all 40+ endpoints** organized by functional categories:

##### 🎯 **AI Services**
- Chat completion with various models
- Image generation
- Text extraction (OCR)
- Text-to-speech conversion

##### 💾 **Cloud Storage**
- File read/write operations
- Directory management
- File information and metadata

##### 🌐 **Hosting**
- Subdomain creation and management
- Website deployment
- Hosting lifecycle management

##### 🗝️ **Key-Value Store**
- Data storage and retrieval
- Pattern-based key listing
- Bulk operations

##### 🌍 **Networking**
- HTTP request handling
- CORS-free external API calls

##### ⚡ **Serverless Workers**
- Worker creation and management
- Code deployment
- Runtime management

##### 📱 **Apps Management**
- Puter app lifecycle
- App deployment and configuration

##### 🔐 **Authentication & System**
- Token management
- Health monitoring
- API status checks

#### Swagger Features

- **🔍 Interactive Testing**: Test all endpoints directly from the documentation
- **📋 Request/Response Schemas**: See exact data formats and examples
- **🔒 Security Documentation**: Clear API key requirements
- **📱 Mobile Friendly**: Responsive design for all devices
- **🎨 Professional UI**: Clean, modern interface
- **📖 Self-Documenting**: Always up-to-date with your code

#### Using Swagger Documentation

1. **Start your server**: `npm start`
2. **Visit Swagger UI**: `http://localhost:3000/docs`
3. **Browse by Category**: Use the tag-based organization
4. **Test Endpoints**: Click "Try it out" on any endpoint
5. **View Examples**: See request/response schemas
6. **Copy Code**: Get code samples for your implementation

#### Example Swagger Usage

```bash
# Start server
npm start

# Open Swagger docs in browser
open http://localhost:3000/docs
# or visit: http://localhost:3000/docs
```

#### Benefits of Swagger Integration

- **🚀 Developer Experience**: Intuitive API exploration
- **🧪 Testing**: Built-in endpoint testing
- **📚 Learning**: Clear examples and schemas
- **🔧 Integration**: Easy to integrate with other tools
- **📊 Documentation**: Always synchronized with your code
- **🌐 Standards**: OpenAPI 3.0 compliant

#### Swagger Configuration

The Swagger setup includes:
- **OpenAPI 3.0** specification
- **Custom styling** for professional appearance
- **Security schemes** for API key authentication
- **Comprehensive examples** for all endpoints
- **Error response documentation**
- **Parameter validation** and requirements

## 🔗 Related Links

- [Puter.js Documentation](https://docs.puter.com/)
- [Puter.js GitHub](https://github.com/HeyPuter/puter)
- [Express.js Documentation](https://expressjs.com/)
- [Swagger OpenAPI Specification](https://swagger.io/specification/)

---

**Note**: This API layer is designed to work with Puter.js services. Make sure you have proper access to Puter's services through your account. Once authenticated, all endpoints automatically use your stored token - no need to manage authentication manually!

**API Documentation**: Visit `/docs` for interactive Swagger documentation

**Powered by [Puter](https://developer.puter.com)**