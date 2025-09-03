const express = require('express');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();
const PORT = process.env.PORT || 3000;

// Swagger configuration
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Puter.js API Layer',
            version: '1.0.0',
            description: 'A comprehensive API layer for Puter.js services including AI, Cloud Storage, Hosting, Key-Value Store, Networking, Serverless Workers, and Apps Management.',
            contact: {
                name: 'API Support',
                url: 'https://puter.com'
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT'
            }
        },
        servers: [
            {
                url: `http://localhost:${PORT}`,
                description: 'Development server'
            }
        ],
        components: {
            securitySchemes: {
                ApiKeyAuth: {
                    type: 'apiKey',
                    in: 'header',
                    name: 'Authorization',
                    description: 'API key in Bearer format (Bearer <key>)'
                }
            }
        },
        security: [
            {
                ApiKeyAuth: []
            }
        ]
    },
    apis: ['./server.js'] // Path to the API docs
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Middleware
app.use(cors({
    origin: '*',
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger UI route
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Puter.js API Documentation'
}));

// Store tokens in memory and file system for persistence
const tokens = new Map();
const TOKEN_FILE = 'puter_token.json';

// Load existing tokens from file on startup
function loadTokensFromFile() {
    try {
        if (fs.existsSync(TOKEN_FILE)) {
            const tokenData = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'));
            // Load tokens into memory map
            Object.entries(tokenData).forEach(([sessionId, token]) => {
                tokens.set(sessionId, token);
            });
            console.log(`Loaded ${tokens.size} tokens from ${TOKEN_FILE}`);
        }
    } catch (error) {
        console.error('Error loading tokens from file:', error.message);
    }
}

// Save tokens to file
function saveTokensToFile() {
    try {
        const tokenData = {};
        tokens.forEach((token, sessionId) => {
            tokenData[sessionId] = token;
        });
        fs.writeFileSync(TOKEN_FILE, JSON.stringify(tokenData, null, 2));
        console.log(`Saved ${tokens.size} tokens to ${TOKEN_FILE}`);
    } catch (error) {
        console.error('Error saving tokens to file:', error.message);
    }
}

// Load tokens on startup
loadTokensFromFile();

// Get the most recent valid token for API calls
function getLatestToken() {
    // First priority: Check for PUTERJS_KEY environment variable
    if (process.env.PUTERJS_KEY) {
        console.log('Using PUTERJS_KEY from environment variables');
        return process.env.PUTERJS_KEY;
    }
    
    // Fallback: Check stored tokens from file
    if (tokens.size === 0) {
        return null;
    }
    
    // Get the most recent token (last one added)
    const lastSessionId = Array.from(tokens.keys()).pop();
    const storedToken = tokens.get(lastSessionId);
    console.log('Using stored token from puter_token.json');
    return storedToken;
}

// Helper function to validate token exists
function validateTokenExists() {
    const token = getLatestToken();
    if (!token) {
        throw new Error('No valid token found. Please visit /auth first to authenticate.');
    }
    return token;
}

// Middleware to check API key for AI endpoints
function checkAPIKey(req, res, next) {
    // Check if API_KEYS environment variable exists
    if (process.env.API_KEYS) {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                error: 'API key required',
                message: 'Please provide a valid API key in the Authorization header (Bearer <key>)'
            });
        }
        
        const providedKey = authHeader.substring(7); // Remove 'Bearer ' prefix
        const validKeys = process.env.API_KEYS.split(',').map(key => key.trim());
        
        if (!validKeys.includes(providedKey)) {
            return res.status(403).json({
                error: 'Invalid API key',
                message: 'The provided API key is not valid'
            });
        }
        
        // API key is valid, proceed to next middleware
        next();
    } else {
        // No API keys configured, allow all requests
        next();
    }
}

// Routes

/**
 * @swagger
 * /:
 *   get:
 *     summary: Home page with API documentation
 *     description: Returns an HTML page with comprehensive API documentation and examples
 *     tags: [Documentation]
 *     responses:
 *       200:
 *         description: HTML page with API documentation
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
app.get('/', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Puter.js API Layer</title>
            <style>
                body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
                .container { border: 1px solid #ddd; padding: 30px; border-radius: 8px; }
                .btn { background: #007bff; color: white; padding: 12px 24px; border: none; border-radius: 4px; cursor: pointer; text-decoration: none; display: inline-block; margin: 10px 5px; }
                .btn:hover { background: #0056b3; }
                .status { margin: 20px 0; padding: 15px; border-radius: 4px; }
                .success { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; }
                .error { background: #f8d7da; border: 1px solid #f5c6cb; color: #721c24; }
                .info { background: #d1ecf1; border: 1px solid #bee5eb; color: #0c5460; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>Puter.js API Layer</h1>
                <p>This server acts as an API layer between puterjs AI services and your frontend.</p>
                
                <h2>Getting Started</h2>
                <ol>
                    <li>First, visit the <a href="/auth" class="btn">Auth Page</a> to get your token</li>
                    <li>Use the token to make API calls to puterjs AI services</li>
                    <li>📚 <a href="/docs" class="btn" style="background: #28a745;">Interactive API Docs</a></li>
                </ol>
                
                <h2>Available Endpoints</h2>
                <h3>AI Services</h3>
                <ul>
                    <li><strong>GET /api/models</strong> - Get list of available AI models</li>
                    <li><strong>POST /api/chat</strong> - Chat with AI models</li>
                    <li><strong>POST /api/generate-image</strong> - Generate images with AI</li>
                    <li><strong>POST /api/extract-text</strong> - Extract text from images (OCR)</li>
                    <li><strong>POST /api/text-to-speech</strong> - Convert text to speech</li>
                </ul>
                
                <h3>Cloud Storage</h3>
                <ul>
                    <li><strong>POST /api/storage/write</strong> - Write files to cloud storage</li>
                    <li><strong>POST /api/storage/read</strong> - Read files from cloud storage</li>
                    <li><strong>POST /api/storage/mkdir</strong> - Create directories</li>
                    <li><strong>POST /api/storage/readdir</strong> - List directory contents</li>
                    <li><strong>POST /api/storage/delete</strong> - Delete files/directories</li>
                    <li><strong>POST /api/storage/stat</strong> - Get file information</li>
                </ul>
                
                <h3>Hosting</h3>
                <ul>
                    <li><strong>POST /api/hosting/create</strong> - Create hosting subdomains</li>
                    <li><strong>GET /api/hosting/list</strong> - List hosting deployments</li>
                    <li><strong>POST /api/hosting/delete</strong> - Delete hosting deployments</li>
                </ul>
                
                <h3>Key-Value Store</h3>
                <ul>
                    <li><strong>POST /api/kv/set</strong> - Set key-value pairs</li>
                    <li><strong>POST /api/kv/get</strong> - Get values by key</li>
                    <li><strong>POST /api/kv/list</strong> - List all keys</li>
                    <li><strong>POST /api/kv/delete</strong> - Delete keys</li>
                    <li><strong>POST /api/kv/flush</strong> - Clear all data</li>
                </ul>
                
                <h3>Networking</h3>
                <ul>
                    <li><strong>POST /api/net/fetch</strong> - Make HTTP requests</li>
                </ul>
                
                <h3>Serverless Workers</h3>
                <ul>
                    <li><strong>POST /api/workers/create</strong> - Create serverless workers</li>
                    <li><strong>GET /api/workers/list</strong> - List all workers</li>
                    <li><strong>POST /api/workers/delete</strong> - Delete workers</li>
                </ul>
                
                <h3>Apps Management</h3>
                <ul>
                    <li><strong>POST /api/apps/create</strong> - Create Puter apps</li>
                    <li><strong>GET /api/apps/list</strong> - List all apps</li>
                    <li><strong>POST /api/apps/delete</strong> - Delete apps</li>
                </ul>
                
                <h3>Authentication & System</h3>
                <ul>
                    <li><strong>GET /auth</strong> - Authentication page to get your token</li>
                    <li><strong>GET /health</strong> - Health check endpoint</li>
                </ul>
                
                <h2>Example Usage</h2>
                <pre><code>// Chat with AI
POST /api/chat
{
    "message": "Hello, how are you?",
    "model": "gpt-4.1-nano"
}

// Generate image
POST /api/generate-image
{
    "prompt": "A beautiful sunset over mountains"
}</code></pre>
            </div>
        </body>
        </html>
    `);
});

/**
 * @swagger
 * /auth:
 *   get:
 *     summary: Authentication page
 *     description: Interactive authentication page to obtain Puter.js tokens for API access
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: HTML authentication page
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
// Auth route - User visits this to get authenticated and extract token
app.get('/auth', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Authentication - Puter.js API</title>
            <script src="https://js.puter.com/v2/"></script>
            <style>
                body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; }
                .container { border: 1px solid #ddd; padding: 30px; border-radius: 8px; }
                .btn { background: #007bff; color: white; padding: 12px 24px; border: none; border-radius: 4px; cursor: pointer; margin: 10px 5px; }
                .btn:hover { background: #0056b3; }
                .btn:disabled { background: #6c757d; cursor: not-allowed; }
                .status { margin: 20px 0; padding: 15px; border-radius: 4px; }
                .success { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; }
                .error { background: #f8d7da; border: 1px solid #f5c6cb; color: #721c24; }
                .info { background: #d1ecf1; border: 1px solid #bee5eb; color: #0c5460; }
                .token-display { background: #f8f9fa; padding: 15px; border-radius: 4px; margin: 20px 0; word-break: break-all; }
                .hidden { display: none; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>Authentication</h1>
                <p>Choose your authentication method to get a token for API access.</p>
                
                <div id="auth-options">
                    <button id="temp-login" class="btn">Temporary Login</button>
                    <button id="user-login" class="btn">User Login</button>
                </div>
                
                <div id="status" class="status info hidden">
                    <div id="status-text">Ready to authenticate...</div>
                </div>
                
                <div id="token-section" class="hidden">
                    <h3>Your Token</h3>
                    <div id="token-display" class="token-display"></div>
                    <p><strong>Important:</strong> Save this token securely. You can now close this page and use the token for API calls.</p>
                    <button id="copy-token" class="btn">Copy Token</button>
                    <a href="/" class="btn">Back to Home</a>
                </div>
                
                <div id="manual-token-section" class="hidden">
                    <h3>Manual Token Input</h3>
                    <p>If automatic token extraction failed, you can manually enter your token here:</p>
                    <textarea id="manual-token-input" placeholder="Paste your token here..." rows="4" style="width: 100%; margin: 10px 0; padding: 10px; border: 1px solid #ddd; border-radius: 4px;"></textarea>
                    <button id="submit-manual-token" class="btn">Submit Token</button>
                    <button id="hide-manual-input" class="btn">Hide</button>
                </div>
                
                <div id="fallback-section" class="hidden">
                    <h3>Token Extraction Failed</h3>
                    <p>We couldn't automatically extract your authentication token. You can:</p>
                    <ul>
                        <li>Try refreshing the page and authenticating again</li>
                        <li>Check the browser console for debugging information</li>
                        <li>Manually enter your token if you have it</li>
                    </ul>
                    <button id="show-manual-input" class="btn">Enter Token Manually</button>
                    <button id="retry-extraction" class="btn">Retry Extraction</button>
                </div>
            </div>

            <script>
                let currentToken = null;
                
                // Check if Puter.js SDK is loaded
                function checkPuterSDK() {
                    if (typeof puter === 'undefined' || !puter || !puter.auth) {
                        console.error('Puter.js SDK not loaded');
                        showStatus('Error: Puter.js SDK failed to load. Please refresh the page.', 'error');
                        document.getElementById('auth-options').style.display = 'none';
                        return false;
                    }
                    console.log('Puter.js SDK loaded successfully');
                    return true;
                }
                
                // Wait for page load and check SDK
                window.addEventListener('load', () => {
                    setTimeout(() => {
                        if (!checkPuterSDK()) {
                            showStatus('Puter.js SDK not available. Please refresh the page.', 'error');
                        }
                    }, 1000); // Give SDK time to load
                });
                
                // Temporary login
                document.getElementById('temp-login').addEventListener('click', async () => {
                    try {
                        showStatus('Creating temporary user...', 'info');
                        console.log('Attempting temporary user creation...');
                        
                        // Check if puter object is available
                        if (!puter || !puter.auth) {
                            throw new Error('Puter.js SDK not loaded. Please refresh the page.');
                        }
                        
                        // Create temporary user
                        await puter.auth.signIn({ attempt_temp_user_creation: true });
                        console.log('Temporary user creation successful');
                        
                        // Get user info
                        const user = await puter.auth.getUser();
                        console.log('User info retrieved:', user);
                        showStatus('Temporary user created successfully!', 'success');
                        
                        // Wait a moment for cookies to be set, then extract token
                        setTimeout(async () => {
                            await extractAndStoreToken();
                        }, 1000);
                        
                    } catch (error) {
                        console.error('Temporary login error:', error);
                        showStatus('Error: ' + error.message, 'error');
                    }
                });
                
                // User login
                document.getElementById('user-login').addEventListener('click', async () => {
                    try {
                        showStatus('Opening login dialog...', 'info');
                        console.log('Attempting user login...');
                        
                        // Check if puter object is available
                        if (!puter || !puter.auth) {
                            throw new Error('Puter.js SDK not loaded. Please refresh the page.');
                        }
                        
                        // Sign in with existing account
                        await puter.auth.signIn();
                        console.log('User login successful');
                        
                        // Get user info
                        const user = await puter.auth.getUser();
                        console.log('User info retrieved:', user);
                        showStatus('User authenticated successfully!', 'success');
                        
                        // Wait a moment for cookies to be set, then extract token
                        setTimeout(async () => {
                            await extractAndStoreToken();
                        }, 1000);
                        
                    } catch (error) {
                        console.error('User login error:', error);
                        showStatus('Error: ' + error.message, 'error');
                    }
                });
                
                // Extract token from cookies and store it
                async function extractAndStoreToken() {
                    try {
                        showStatus('Extracting authentication token...', 'info');
                        
                        // Get all cookies
                        const cookies = document.cookie.split(';').reduce((acc, cookie) => {
                            const [key, value] = cookie.trim().split('=');
                            if (key && value) {
                                acc[key] = decodeURIComponent(value);
                            }
                            return acc;
                        }, {});
                        
                        console.log('Available cookies:', Object.keys(cookies));
                        
                        // Also check for any cookies that might be Puter.js related but have different names
                        const puterRelatedCookies = Object.keys(cookies).filter(key => 
                            key.toLowerCase().includes('puter') || 
                            key.toLowerCase().includes('auth') || 
                            key.toLowerCase().includes('token') ||
                            key.toLowerCase().includes('session')
                        );
                        console.log('Puter.js related cookies found:', puterRelatedCookies);
                        
                        // Check if there are any cookies that might be Puter.js specific
                        const allCookies = Object.keys(cookies);
                        console.log('All available cookies:', allCookies);
                        
                        // Look for any cookie that might contain a Puter.js token
                        for (const cookieName of allCookies) {
                            if (cookieName.toLowerCase().includes('puter') || 
                                cookieName.toLowerCase().includes('auth') || 
                                cookieName.toLowerCase().includes('token')) {
                                console.log('Examining cookie:', cookieName, '=', cookies[cookieName] ? cookies[cookieName].substring(0, 100) + '...' : 'null');
                            }
                        }
                        
                        // Find the puterjs token - check multiple possible patterns
                        let token = null;
                        let tokenSource = null;
                        
                        // First, try to get token from puter object if available
                        if (puter.auth && puter.auth.getToken) {
                            try {
                                console.log('Attempting to get token from puter.auth.getToken()...');
                                token = await puter.auth.getToken();
                                if (token) {
                                    tokenSource = 'puter.auth.getToken()';
                                    console.log('Token from puter.auth.getToken():', 'Found');
                                    console.log('Token preview:', token.substring(0, 50) + '...');
                                } else {
                                    console.log('Token from puter.auth.getToken():', 'Not found');
                                }
                            } catch (error) {
                                console.log('Error getting token from puter.auth.getToken():', error.message);
                            }
                        }
                        
                        // Also check if there's a token in the main puter object
                        if (!token && puter.token) {
                            token = puter.token;
                            tokenSource = 'puter.token';
                            console.log('Found token in puter.token');
                        }
                        
                        // Also check if puter object has any other token-related properties
                        if (!token && puter.auth) {
                            console.log('Checking puter.auth object properties:', Object.keys(puter.auth));
                            if (puter.auth.token) {
                                token = puter.auth.token;
                                tokenSource = 'puter.auth.token';
                                console.log('Found token in puter.auth.token');
                            } else if (puter.auth.accessToken) {
                                token = puter.auth.accessToken;
                                tokenSource = 'puter.auth.accessToken';
                                console.log('Found token in puter.auth.accessToken');
                            } else if (puter.auth.sessionToken) {
                                token = puter.auth.sessionToken;
                                tokenSource = 'puter.auth.sessionToken';
                                console.log('Found token in puter.auth.sessionToken');
                            } else if (puter.auth.authToken) {
                                token = puter.auth.authToken;
                                tokenSource = 'puter.auth.authToken';
                                console.log('Found token in puter.auth.authToken');
                            }
                            
                            // Check if any of the properties contain a token-like string
                            if (!token) {
                                for (const [key, value] of Object.entries(puter.auth)) {
                                    if (typeof value === 'string' && value.includes('.') && value.split('.').length === 3) {
                                        console.log('Found potential token in puter.auth.' + key + ':', value.substring(0, 50) + '...');
                                        // This looks like a JWT token
                                        token = value;
                                        tokenSource = 'puter.auth.' + key;
                                        console.log('Using token from puter.auth.' + key);
                                        break;
                                    }
                                }
                            }
                        }
                        
                        // If no token from puter object, check cookies
                        if (!token) {
                            // Look for common token cookie names
                            const tokenCookieNames = [
                                'puter_token',
                                'puter_auth',
                                'puter_session',
                                'puter_access_token',
                                'puter_jwt',
                                'puter_auth_token',
                                'auth_token',
                                'token',
                                'session_token',
                                'access_token',
                                'jwt_token'
                            ];
                            
                            for (const cookieName of tokenCookieNames) {
                                if (cookies[cookieName]) {
                                    let cookieValue = cookies[cookieName];
                                    
                                    // Check if the cookie value is a JSON array and extract the first element
                                    if (cookieValue && cookieValue.startsWith('[') && cookieValue.endsWith(']')) {
                                        try {
                                            const arrayValue = JSON.parse(cookieValue);
                                            if (Array.isArray(arrayValue) && arrayValue.length > 0) {
                                                cookieValue = arrayValue[0];
                                                console.log('Extracted token from array in common cookie: ' + cookieName);
                                            }
                                        } catch (e) {
                                            console.log('Could not parse array from common cookie: ' + cookieName);
                                            continue;
                                        }
                                    }
                                    
                                    token = cookieValue;
                                    tokenSource = 'cookie: ' + cookieName;
                                    console.log('Found token in cookie: ' + cookieName);
                                    break;
                                }
                            }
                            
                                                    // If still no token, check for any cookie that might contain a JWT
                        if (!token) {
                            // First, look specifically for Puter.js related cookies
                            for (const [key, value] of Object.entries(cookies)) {
                                if (key.toLowerCase().includes('puter') || key.toLowerCase().includes('auth')) {
                                    console.log('Checking Puter.js related cookie:', key, '=', value ? value.substring(0, 50) + '...' : 'null');
                                    
                                    let extractedValue = value;
                                    
                                    // Check if the value is a JSON array and extract the first element
                                    if (value && value.startsWith('[') && value.endsWith(']')) {
                                        try {
                                            const arrayValue = JSON.parse(value);
                                            if (Array.isArray(arrayValue) && arrayValue.length > 0) {
                                                extractedValue = arrayValue[0];
                                                console.log('Extracted token from array in cookie: ' + key);
                                            }
                                        } catch (e) {
                                            console.log('Could not parse array from cookie: ' + key);
                                            continue;
                                        }
                                    }
                                    
                                    // Check if the extracted value looks like a JWT (three parts separated by dots)
                                    if (extractedValue && extractedValue.includes('.') && extractedValue.split('.').length === 3) {
                                        // Basic JWT format validation
                                        const parts = extractedValue.split('.');
                                        if (parts[0] && parts[1] && parts[2]) {
                                            // Try to decode the JWT to check if it's a Puter.js token
                                            try {
                                                const payload = JSON.parse(atob(parts[1]));
                                                console.log('JWT payload for cookie', key, ':', payload);
                                                
                                                // Check if this looks like a Puter.js token
                                                if (payload.iss && payload.iss.includes('puter.com')) {
                                                    token = extractedValue;
                                                    tokenSource = 'puter_jwt_cookie: ' + key;
                                                    console.log('Found Puter.js JWT token in cookie: ' + key);
                                                    break;
                                                } else {
                                                    console.log('Found non-Puter.js JWT in cookie: ' + key + ' (issuer: ' + payload.iss + ')');
                                                }
                                            } catch (e) {
                                                console.log('Could not decode JWT from cookie: ' + key);
                                            }
                                        }
                                    }
                                }
                            }
                            
                            // If still no token, check all other cookies for JWT format
                            if (!token) {
                                for (const [key, value] of Object.entries(cookies)) {
                                    if (key.toLowerCase().includes('puter') || key.toLowerCase().includes('auth')) {
                                        continue; // Skip already checked cookies
                                    }
                                    
                                    let extractedValue = value;
                                    
                                    // Check if the value is a JSON array and extract the first element
                                    if (value && value.startsWith('[') && value.endsWith(']')) {
                                        try {
                                            const arrayValue = JSON.parse(value);
                                            if (Array.isArray(arrayValue) && arrayValue.length > 0) {
                                                extractedValue = arrayValue[0];
                                                console.log('Extracted token from array in cookie: ' + key);
                                            }
                                        } catch (e) {
                                            console.log('Could not parse array from cookie: ' + key);
                                            continue;
                                        }
                                    }
                                    
                                    // Check if the extracted value looks like a JWT (three parts separated by dots)
                                    if (extractedValue && extractedValue.includes('.') && extractedValue.split('.').length === 3) {
                                        // Basic JWT format validation
                                        const parts = extractedValue.split('.');
                                        if (parts[0] && parts[1] && parts[2]) {
                                            // Try to decode the JWT to check if it's a Puter.js token
                                            try {
                                                const payload = JSON.parse(atob(parts[1]));
                                                // Check if this looks like a Puter.js token
                                                if (payload.iss && payload.iss.includes('puter.com')) {
                                                    token = extractedValue;
                                                    tokenSource = 'puter_jwt_cookie: ' + key;
                                                    console.log('Found Puter.js JWT token in cookie: ' + key);
                                                    break;
                                                } else {
                                                    console.log('Found non-Puter.js JWT in cookie: ' + key + ' (issuer: ' + payload.iss + ')');
                                                }
                                            } catch (e) {
                                                console.log('Could not decode JWT from cookie: ' + key);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        }
                        
                        // If still no token, try to get from localStorage or sessionStorage
                        if (!token) {
                            try {
                                // Check for Puter.js specific localStorage keys
                                const puterLocalKeys = [
                                    'puter_token',
                                    'puter_auth_token',
                                    'puter_access_token',
                                    'puter_session_token',
                                    'puter_auth',
                                    'auth_token',
                                    'token'
                                ];
                                
                                for (const key of puterLocalKeys) {
                                    const localToken = localStorage.getItem(key);
                                    if (localToken) {
                                        console.log('Found token in localStorage with key:', key);
                                        
                                        let extractedToken = localToken;
                                        // Check if the localStorage value is a JSON array and extract the first element
                                        if (localToken && localToken.startsWith('[') && localToken.endsWith(']')) {
                                            try {
                                                const arrayValue = JSON.parse(localToken);
                                                if (Array.isArray(arrayValue) && arrayValue.length > 0) {
                                                    extractedToken = arrayValue[0];
                                                    console.log('Extracted token from array in localStorage');
                                                }
                                            } catch (e) {
                                                console.log('Could not parse array from localStorage');
                                            }
                                        }
                                        
                                        token = extractedToken;
                                        tokenSource = 'localStorage: ' + key;
                                        console.log('Found token in localStorage with key:', key);
                                        break;
                                    }
                                }
                                
                                // Also check sessionStorage
                                if (!token) {
                                    for (const key of puterLocalKeys) {
                                        const sessionToken = sessionStorage.getItem(key);
                                        if (sessionToken) {
                                            console.log('Found token in sessionStorage with key:', key);
                                            
                                            let extractedToken = sessionToken;
                                            // Check if the sessionStorage value is a JSON array and extract the first element
                                            if (sessionToken && sessionToken.startsWith('[') && sessionToken.endsWith(']')) {
                                                try {
                                                    const arrayValue = JSON.parse(sessionToken);
                                                    if (Array.isArray(arrayValue) && arrayValue.length > 0) {
                                                        extractedToken = arrayValue[0];
                                                        console.log('Extracted token from array in sessionStorage');
                                                    }
                                                } catch (e) {
                                                    console.log('Could not parse array from sessionStorage');
                                                }
                                            }
                                            
                                            token = extractedToken;
                                            tokenSource = 'sessionStorage: ' + key;
                                            console.log('Found token in sessionStorage with key:', key);
                                            break;
                                        }
                                    }
                                }
                            } catch (error) {
                                console.log('Error accessing localStorage/sessionStorage:', error.message);
                            }
                        }
                        
                        if (token) {
                            // Clean up the token (remove quotes if present)
                            token = token.replace(/^["']|["']$/g, '');
                            
                            // Validate that this is actually a Puter.js token
                            if (token.includes('.')) {
                                try {
                                    const parts = token.split('.');
                                    if (parts.length === 3) {
                                        const payload = JSON.parse(atob(parts[1]));
                                        if (payload.iss && payload.iss.includes('puter.com')) {
                                            currentToken = token;
                                            showStatus('Valid Puter.js token extracted successfully!', 'success');
                                            displayToken(token);
                                            console.log('Token source:', tokenSource);
                                            
                                            // Store token on server
                                            await storeTokenOnServer(token);
                                        } else {
                                            console.log('Non-Puter.js token detected. Issuer:', payload.iss);
                                            // For now, accept any valid JWT format as it might be a Puter.js token
                                            // with a different issuer format
                                            currentToken = token;
                                            showStatus('Token extracted successfully! (Issuer: ' + payload.iss + ')', 'success');
                                            displayToken(token);
                                            console.log('Token source:', tokenSource);
                                            
                                            // Store token on server
                                            await storeTokenOnServer(token);
                                        }
                                    } else {
                                        showStatus('Invalid token format. Please authenticate with Puter.js.', 'error');
                                        showManualTokenInput();
                                    }
                                } catch (e) {
                                    console.log('Could not validate token format:', e.message);
                                    // For now, accept the token if it looks like a JWT
                                    if (token.split('.').length === 3) {
                                        currentToken = token;
                                        showStatus('Token extracted successfully! (Format validation skipped)', 'success');
                                        displayToken(token);
                                        console.log('Token source:', tokenSource);
                                        
                                        // Store token on server
                                        await storeTokenOnServer(token);
                                    } else {
                                        showStatus('Could not validate token format. Please authenticate with Puter.js.', 'error');
                                        showManualTokenInput();
                                    }
                                }
                            } else {
                                showStatus('Invalid token format. Please authenticate with Puter.js.', 'error');
                                showManualTokenInput();
                            }
                        } else {
                            showStatus('Could not extract Puter.js token automatically. Please authenticate with Puter.js.', 'error');
                            console.log('Token extraction failed. Available cookies:', cookies);
                            console.log('Puter object available:', !!puter);
                            console.log('Puter.auth available:', !!(puter && puter.auth));
                            
                            // Show fallback section
                            document.getElementById('fallback-section').classList.remove('hidden');
                        }
                        
                    } catch (error) {
                        showStatus('Error extracting token: ' + error.message, 'error');
                        console.error('Token extraction error:', error);
                        showManualTokenInput();
                    }
                }
                
                // Show manual token input
                function showManualTokenInput() {
                    document.getElementById('fallback-section').classList.remove('hidden');
                }
                
                // Store token on server
                async function storeTokenOnServer(token) {
                    try {
                        const response = await fetch('/api/store-token', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ token })
                        });
                        
                        if (response.ok) {
                            showStatus('Token stored on server successfully!', 'success');
                        } else {
                            showStatus('Warning: Could not store token on server', 'error');
                        }
                    } catch (error) {
                        console.error('Error storing token:', error);
                    }
                }
                
                // Display token
                function displayToken(token) {
                    document.getElementById('token-section').classList.remove('hidden');
                    document.getElementById('token-display').textContent = token;
                }
                
                // Copy token to clipboard
                document.getElementById('copy-token').addEventListener('click', () => {
                    if (currentToken) {
                        navigator.clipboard.writeText(currentToken).then(() => {
                            showStatus('Token copied to clipboard!', 'success');
                        }).catch(() => {
                            showStatus('Could not copy token automatically. Please copy manually.', 'info');
                        });
                    }
                });
                
                // Show status message
                function showStatus(message, type) {
                    const statusDiv = document.getElementById('status');
                    const statusText = document.getElementById('status-text');
                    
                    statusDiv.className = 'status ' + type;
                    statusText.textContent = message;
                    statusDiv.classList.remove('hidden');
                }
                
                // Manual token input handlers
                document.getElementById('show-manual-input').addEventListener('click', () => {
                    document.getElementById('fallback-section').classList.add('hidden');
                    document.getElementById('manual-token-section').classList.remove('hidden');
                });
                
                document.getElementById('hide-manual-input').addEventListener('click', () => {
                    document.getElementById('manual-token-section').classList.add('hidden');
                    document.getElementById('fallback-section').classList.remove('hidden');
                });
                
                document.getElementById('submit-manual-token').addEventListener('click', async () => {
                    const manualToken = document.getElementById('manual-token-input').value.trim();
                    if (manualToken) {
                        currentToken = manualToken;
                        showStatus('Manual token submitted successfully!', 'success');
                        displayToken(manualToken);
                        await storeTokenOnServer(manualToken);
                        document.getElementById('manual-token-section').classList.add('hidden');
                    } else {
                        showStatus('Please enter a valid token', 'error');
                    }
                });
                
                document.getElementById('retry-extraction').addEventListener('click', async () => {
                    document.getElementById('fallback-section').classList.add('hidden');
                    await extractAndStoreToken();
                });
            </script>
        </body>
        </html>
    `);
});

/**
 * @swagger
 * /api/store-token:
 *   post:
 *     summary: Store authentication token
 *     description: Store a Puter.js authentication token for API access
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 description: Puter.js authentication token
 *                 example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *     responses:
 *       200:
 *         description: Token stored successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 sessionId:
 *                   type: string
 *                   description: Generated session ID
 *                 message:
 *                   type: string
 *                   example: "Token stored successfully and saved to file"
 *       400:
 *         description: Bad request - token is required
 */
// Store token endpoint
app.post('/api/store-token', (req, res) => {
    const { token } = req.body;
    
    if (!token) {
        return res.status(400).json({ error: 'Token is required' });
    }
    
    // Generate a simple session ID (in production, use proper session management)
    const sessionId = Date.now().toString();
    tokens.set(sessionId, token);
    
    // Save tokens to file for persistence
    saveTokensToFile();
    
    console.log(`Token stored successfully with session ID: ${sessionId}`);
    
    res.json({ 
        success: true, 
        sessionId,
        message: 'Token stored successfully and saved to file' 
    });
});

/**
 * @swagger
 * /api/chat:
 *   post:
 *     summary: Chat with AI models
 *     description: Send messages to AI models for chat completion
 *     tags: [AI Services]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - messages
 *             properties:
 *               messages:
 *                 type: array
 *                 description: Array of conversation messages
 *                 items:
 *                   type: object
 *                   required:
 *                     - role
 *                     - content
 *                   properties:
 *                     role:
 *                       type: string
 *                       enum: [system, user, assistant]
 *                       description: Role of the message sender
 *                       example: "user"
 *                     content:
 *                       type: string
 *                       description: Content of the message
 *                       example: "Hello, how are you?"
 *               model:
 *                 type: string
 *                 description: AI model to use for completion
 *                 default: "gpt-4.1-nano"
 *                 example: "gpt-4.1-nano"
 *     responses:
 *       200:
 *         description: Chat completion successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: AI model response
 *                 model:
 *                   type: string
 *                   example: "gpt-4.1-nano"
 *       400:
 *         description: Bad request - messages array is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Chat completion endpoint
app.post('/api/chat', checkAPIKey, async (req, res) => {
    try {
        const { messages, model = 'gpt-4.1-nano', stream = false } = req.body;
        
        if (!messages || !Array.isArray(messages)) {
            return res.status(400).json({ error: 'Messages is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs AI services
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-chat-completion",
            driver: model?.includes('gpt-') ? "openai-completion" : model.includes("claude") ? "claude" : model?.includes("deepseek") ? "deepseek" : model?.includes("gemini") ? "gemini" : model?.includes("meta-llama") ? "meta-llama" : model?.includes("mistral") ? "mistral" : model?.includes("pixtral") ? "pixtral" : model?.includes("codestral") ? "codestral" : model?.includes("google") ? "google" : model?.includes("grok") ? "xai" : "openai-completion",
            test_mode: false,
            method: "complete",
            args: {
                messages: [...messages],
                model: model,
                stream: stream
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            model: model
        });
        
    } catch (error) {
        console.error('Chat API error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to process chat request',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/generate-image:
 *   post:
 *     summary: Generate images with AI
 *     description: Generate images using AI based on text prompts
 *     tags: [AI Services]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - prompt
 *             properties:
 *               prompt:
 *                 type: string
 *                 description: Text description of the image to generate
 *                 example: "A beautiful sunset over mountains"
 *     responses:
 *       200:
 *         description: Image generation successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: AI image generation response
 *                 prompt:
 *                   type: string
 *                   example: "A beautiful sunset over mountains"
 *       400:
 *         description: Bad request - prompt is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Image generation endpoint
app.post('/api/generate-image', checkAPIKey, async (req, res) => {
    try {
        const { prompt, driver } = req.body;
        
        if (!prompt) {
            return res.status(400).json({ error: 'Prompt is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs image generation
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-image-generation",
            ...(driver && {driver: driver}),
            test_mode: false,
            method: "generate",
            args: {
                prompt: prompt
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            prompt: prompt
        });
        
    } catch (error) {
        console.error('Image generation error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to generate image',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/extract-text:
 *   post:
 *     summary: Extract text from images (OCR)
 *     description: Extract text content from images using Optical Character Recognition
 *     tags: [AI Services]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - imageUrl
 *             properties:
 *               imageUrl:
 *                 type: string
 *                 description: URL of the image to extract text from
 *                 example: "https://example.com/image.jpg"
 *     responses:
 *       200:
 *         description: Text extraction successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: OCR response with extracted text
 *                 imageUrl:
 *                   type: string
 *                   example: "https://example.com/image.jpg"
 *       400:
 *         description: Bad request - imageUrl is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Text extraction from image (OCR) endpoint
app.post('/api/extract-text', checkAPIKey, async (req, res) => {
    try {
        const { imageUrl } = req.body;
        
        if (!imageUrl) {
            return res.status(400).json({ error: 'Image URL is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs OCR service
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-ocr",
            driver: "aws-textract",
            test_mode: false,
            method: "recognize",
            args: {
                source: imageUrl
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            imageUrl: imageUrl
        });
        
    } catch (error) {
        console.error('Text extraction error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to extract text from image',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/text-to-speech:
 *   post:
 *     summary: Convert text to speech
 *     description: Convert text content to speech using AI voice synthesis
 *     tags: [AI Services]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 description: Text to convert to speech
 *                 maxLength: 3000
 *                 example: "Hello, this is a test of text to speech."
 *               language:
 *                 type: string
 *                 description: Language code for speech synthesis
 *                 default: "en-US"
 *                 example: "en-US"
 *               voice:
 *                 type: string
 *                 description: Voice to use for synthesis
 *                 default: "Joanna"
 *                 example: "Joanna"
 *               engine:
 *                 type: string
 *                 description: Speech synthesis engine
 *                 default: "standard"
 *                 enum: [standard, neural]
 *                 example: "standard"
 *     responses:
 *       200:
 *         description: Text-to-speech conversion successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Speech synthesis response
 *                 text:
 *                   type: string
 *                   example: "Hello, this is a test of text to speech."
 *                 language:
 *                   type: string
 *                   example: "en-US"
 *                 voice:
 *                   type: string
 *                   example: "Joanna"
 *                 engine:
 *                   type: string
 *                   example: "standard"
 *       400:
 *         description: Bad request - text is required or too long
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Text to speech endpoint
app.post('/api/text-to-speech', checkAPIKey, async (req, res) => {
    try {
        const { text, language = 'en-US', voice = 'Joanna', engine = 'standard' } = req.body;
        
        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }
        
        if (text.length > 3000) {
            return res.status(400).json({ error: 'Text must be less than 3000 characters' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs text-to-speech service
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-tts",
            driver: "aws-polly",
            test_mode: false,
            method: "synthesize",
            args: {
                text: text,
                language: language,
                voice: voice,
                engine: engine
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            text: text,
            language: language,
            voice: voice,
            engine: engine
        });
        
    } catch (error) {
        console.error('Text-to-speech error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to convert text to speech',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/models:
 *   get:
 *     summary: Get available AI models
 *     description: Retrieve a list of all available AI models for chat completion
 *     tags: [AI Services]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: List of available AI models
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 models:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         description: Model identifier
 *                         example: "gpt-4.1-nano"
 *                       name:
 *                         type: string
 *                         description: Human-readable model name
 *                         example: "GPT-4.1 Nano (Default)"
 *                       category:
 *                         type: string
 *                         description: Model category
 *                         example: "GPT-4.1"
 *                       provider:
 *                         type: string
 *                         description: Model provider
 *                         example: "OpenAI"
 *                 count:
 *                   type: integer
 *                   description: Total number of models
 *                   example: 42
 *                 source:
 *                   type: string
 *                   description: Source of the model list
 *                   example: "Puter.js API"
 *                 note:
 *                   type: string
 *                   description: Additional information about models
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Get available AI models endpoint
app.get('/api/models', checkAPIKey, async (req, res) => {
    try {
        // Return hardcoded comprehensive model list - no external API calls
        const models = {
            success: true,
            models: [
                // GPT Models
                { id: 'gpt-4o-mini', name: 'GPT-4 Omni Mini', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-4o', name: 'GPT-4 Omni', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-5', name: 'GPT-5', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-5-mini', name: 'GPT-5 Mini', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-5-nano', name: 'GPT-5 Nano', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-5-chat-latest', name: 'Latest GPT-5 Chat', category: 'GPT', provider: 'OpenAI' },
                
                // GPT-4.1 Series
                { id: 'gpt-4.1', name: 'GPT-4.1', category: 'GPT-4.1', provider: 'OpenAI' },
                { id: 'gpt-4.1-mini', name: 'GPT-4.1 Mini', category: 'GPT-4.1', provider: 'OpenAI' },
                { id: 'gpt-4.1-nano', name: 'GPT-4.1 Nano (Default)', category: 'GPT-4.1', provider: 'OpenAI' },
                
                // GPT-4.5
                { id: 'gpt-4.5-preview', name: 'GPT-4.5 Preview', category: 'GPT-4.5', provider: 'OpenAI' },
                
                // Claude Models (Anthropic)
                { id: 'claude-sonnet-4', name: 'Claude Sonnet 4', category: 'Claude', provider: 'Anthropic' },
                { id: 'claude-opus-4', name: 'Claude Opus 4', category: 'Claude', provider: 'Anthropic' },
                { id: 'claude-3-7-sonnet', name: 'Claude 3.7 Sonnet', category: 'Claude', provider: 'Anthropic' },
                { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', category: 'Claude', provider: 'Anthropic' },
                
                // DeepSeek Models
                { id: 'deepseek-chat', name: 'DeepSeek Chat', category: 'DeepSeek', provider: 'DeepSeek' },
                { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner', category: 'DeepSeek', provider: 'DeepSeek' },
                
                // Gemini Models (Google)
                { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', category: 'Gemini', provider: 'Google' },
                { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', category: 'Gemini', provider: 'Google' },
                
                // Meta Llama Models
                { id: 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo', name: 'Meta Llama 3.1 8B', category: 'Llama', provider: 'Meta' },
                { id: 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo', name: 'Meta Llama 3.1 70B', category: 'Llama', provider: 'Meta' },
                { id: 'meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo', name: 'Meta Llama 3.1 405B', category: 'Llama', provider: 'Meta' },
                
                // Other Advanced Models
                { id: 'o1', name: 'O1', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o1-mini', name: 'O1 Mini', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o1-pro', name: 'O1 Pro', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o3', name: 'O3', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o3-mini', name: 'O3 Mini', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o4-mini', name: 'O4 Mini', category: 'Advanced', provider: 'OpenAI' },
                { id: 'mistral-large-latest', name: 'Mistral Large', category: 'Mistral', provider: 'Mistral AI' },
                { id: 'pixtral-large-latest', name: 'Pixtral Large', category: 'Mistral', provider: 'Mistral AI' },
                { id: 'codestral-latest', name: 'Codestral', category: 'Mistral', provider: 'Mistral AI' },
                { id: 'google/gemma-2-27b-it', name: 'Google Gemma 2 27B', category: 'Gemma', provider: 'Google' },
                { id: 'grok-beta', name: 'Grok Beta', category: 'Grok', provider: 'xAI' }
            ],
            count: 42,
            source: 'Hardcoded Model List',
            note: 'Model availability may vary based on your Puter account and current service status. This list includes the most commonly available models.'
        };
        
        res.json(models);
        
    } catch (error) {
        console.error('Models list error:', error.message);
        
        // Even if there's an error, return the hardcoded list
        const fallbackModels = {
            success: true,
            models: [
                // GPT Models
                { id: 'gpt-4o-mini', name: 'GPT-4 Omni Mini', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-4o', name: 'GPT-4 Omni', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-5', name: 'GPT-5', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-5-mini', name: 'GPT-5 Mini', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-5-nano', name: 'GPT-5 Nano', category: 'GPT', provider: 'OpenAI' },
                { id: 'gpt-5-chat-latest', name: 'Latest GPT-5 Chat', category: 'GPT', provider: 'OpenAI' },
                
                // GPT-4.1 Series
                { id: 'gpt-4.1', name: 'GPT-4.1', category: 'GPT-4.1', provider: 'OpenAI' },
                { id: 'gpt-4.1-mini', name: 'GPT-4.1 Mini', category: 'GPT-4.1', provider: 'OpenAI' },
                { id: 'gpt-4.1-nano', name: 'GPT-4.1 Nano (Default)', category: 'GPT-4.1', provider: 'OpenAI' },
                
                // GPT-4.5
                { id: 'gpt-4.5-preview', name: 'GPT-4.5 Preview', category: 'GPT-4.5', provider: 'OpenAI' },
                
                // Claude Models (Anthropic)
                { id: 'claude-sonnet-4', name: 'Claude Sonnet 4', category: 'Claude', provider: 'Anthropic' },
                { id: 'claude-opus-4', name: 'Claude Opus 4', category: 'Claude', provider: 'Anthropic' },
                { id: 'claude-3-7-sonnet', name: 'Claude 3.7 Sonnet', category: 'Claude', provider: 'Anthropic' },
                { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', category: 'Claude', provider: 'Anthropic' },
                
                // DeepSeek Models
                { id: 'deepseek-chat', name: 'DeepSeek Chat', category: 'DeepSeek', provider: 'DeepSeek' },
                { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner', category: 'DeepSeek', provider: 'DeepSeek' },
                
                // Gemini Models (Google)
                { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', category: 'Gemini', provider: 'Google' },
                { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', category: 'Gemini', provider: 'Google' },
                
                // Meta Llama Models
                { id: 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo', name: 'Meta Llama 3.1 8B', category: 'Llama', provider: 'Meta' },
                { id: 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo', name: 'Meta Llama 3.1 70B', category: 'Llama', provider: 'Meta' },
                { id: 'meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo', name: 'Meta Llama 3.1 405B', category: 'Llama', provider: 'Meta' },
                
                // Other Advanced Models
                { id: 'o1', name: 'O1', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o1-mini', name: 'O1 Mini', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o1-pro', name: 'O1 Pro', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o3', name: 'O3', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o3-mini', name: 'O3 Mini', category: 'Advanced', provider: 'OpenAI' },
                { id: 'o4-mini', name: 'O4 Mini', category: 'Advanced', provider: 'OpenAI' },
                { id: 'mistral-large-latest', name: 'Mistral Large', category: 'Mistral', provider: 'Mistral AI' },
                { id: 'pixtral-large-latest', name: 'Pixtral Large', category: 'Mistral', provider: 'Mistral AI' },
                { id: 'codestral-latest', name: 'Codestral', category: 'Mistral', provider: 'Mistral AI' },
                { id: 'google/gemma-2-27b-it', name: 'Google Gemma 2 27B', category: 'Gemma', provider: 'Google' },
                { id: 'grok-beta', name: 'Grok Beta', category: 'Grok', provider: 'xAI' }
            ],
            count: 42,
            source: 'Hardcoded Model List (Fallback)',
            note: 'Model availability may vary based on your Puter account and current service status. This is a comprehensive list of commonly available models.'
        };
        
        res.json(fallbackModels);
    }
});

// ===== CLOUD STORAGE ENDPOINTS =====

/**
 * @swagger
 * /api/storage/write:
 *   post:
 *     summary: Write files to cloud storage
 *     description: Write data to files in Puter.js cloud storage
 *     tags: [Cloud Storage]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - path
 *               - data
 *             properties:
 *               path:
 *                 type: string
 *                 description: File path in cloud storage
 *                 example: "~/documents/test.txt"
 *               data:
 *                 type: string
 *                 description: File content to write
 *                 example: "Hello, this is test content"
 *               options:
 *                 type: object
 *                 description: Additional write options
 *                 properties:
 *                   overwrite:
 *                     type: boolean
 *                     description: Whether to overwrite existing files
 *                     default: false
 *     responses:
 *       200:
 *         description: File written successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 path:
 *                   type: string
 *                   example: "~/documents/test.txt"
 *       400:
 *         description: Bad request - path and data are required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Write file endpoint
app.post('/api/storage/write', checkAPIKey, async (req, res) => {
    try {
        const { path, data, options = {} } = req.body;
        
        if (!path || data === undefined) {
            return res.status(400).json({ error: 'Path and data are required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs file system write
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-fs",
            driver: "puter-fs",
            test_mode: false,
            method: "write",
            args: {
                path: path,
                data: data,
                ...options
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            path: path
        });
        
    } catch (error) {
        console.error('File write error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to write file',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/storage/read:
 *   post:
 *     summary: Read files from cloud storage
 *     description: Read file contents from Puter.js cloud storage
 *     tags: [Cloud Storage]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - path
 *             properties:
 *               path:
 *                 type: string
 *                 description: File path in cloud storage
 *                 example: "~/documents/test.txt"
 *               options:
 *                 type: object
 *                 description: Additional read options
 *     responses:
 *       200:
 *         description: File read successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response with file content
 *                 path:
 *                   type: string
 *                   example: "~/documents/test.txt"
 *       400:
 *         description: Bad request - path is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Read file endpoint
app.post('/api/storage/read', checkAPIKey, async (req, res) => {
    try {
        const { path, options = {} } = req.body;
        
        if (!path) {
            return res.status(400).json({ error: 'Path is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs file system read
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-fs",
            driver: "puter-fs",
            test_mode: false,
            method: "read",
            args: {
                path: path,
                ...options
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            path: path
        });
        
    } catch (error) {
        console.error('File read error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to read file',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/storage/mkdir:
 *   post:
 *     summary: Create directories
 *     description: Create new directories in Puter.js cloud storage
 *     tags: [Cloud Storage]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - path
 *             properties:
 *               path:
 *                 type: string
 *                 description: Directory path to create
 *                 example: "~/documents/new-folder"
 *               options:
 *                 type: object
 *                 description: Additional directory creation options
 *                 properties:
 *                   createMissingParents:
 *                     type: boolean
 *                     description: Create parent directories if they don't exist
 *                     default: false
 *     responses:
 *       200:
 *         description: Directory created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 path:
 *                   type: string
 *                   example: "~/documents/new-folder"
 *       400:
 *         description: Bad request - path is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Create directory endpoint
app.post('/api/storage/mkdir', checkAPIKey, async (req, res) => {
    try {
        const { path, options = {} } = req.body;
        
        if (!path) {
            return res.status(400).json({ error: 'Path is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs file system mkdir
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-fs",
            driver: "puter-fs",
            test_mode: false,
            method: "mkdir",
            args: {
                path: path,
                ...options
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            path: path
        });
        
    } catch (error) {
        console.error('Directory creation error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to create directory',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/storage/readdir:
 *   post:
 *     summary: List directory contents
 *     description: List files and subdirectories in a directory
 *     tags: [Cloud Storage]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - path
 *             properties:
 *               path:
 *                 type: string
 *                 description: Directory path to list contents of
 *                 example: "~/documents"
 *     responses:
 *       200:
 *         description: Directory contents listed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response with directory contents
 *                 path:
 *                   type: string
 *                   example: "~/documents"
 *       400:
 *         description: Bad request - path is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// List directory endpoint
app.post('/api/storage/readdir', checkAPIKey, async (req, res) => {
    try {
        const { path } = req.body;
        
        if (!path) {
            return res.status(400).json({ error: 'Path is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs file system readdir
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-fs",
            driver: "puter-fs",
            test_mode: false,
            method: "readdir",
            args: {
                path: path
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            path: path
        });
        
    } catch (error) {
        console.error('Directory listing error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to list directory',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/storage/delete:
 *   post:
 *     summary: Delete files/directories
 *     description: Delete files or directories from Puter.js cloud storage
 *     tags: [Cloud Storage]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - path
 *             properties:
 *               path:
 *                 type: string
 *                 description: Path of file or directory to delete
 *                 example: "~/documents/test.txt"
 *               options:
 *                 type: object
 *                 description: Additional deletion options
 *     responses:
 *       200:
 *         description: File/directory deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 path:
 *                   type: string
 *                   example: "~/documents/test.txt"
 *       400:
 *         description: Bad request - path is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Delete file/directory endpoint
app.post('/api/storage/delete', checkAPIKey, async (req, res) => {
    try {
        const { path, options = {} } = req.body;
        
        if (!path) {
            return res.status(400).json({ error: 'Path is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs file system delete
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-fs",
            driver: "puter-fs",
            test_mode: false,
            method: "delete",
            args: {
                path: path,
                ...options
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            path: path
        });
        
    } catch (error) {
        console.error('File/directory deletion error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to delete file/directory',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/storage/stat:
 *   post:
 *     summary: Get file information
 *     description: Get detailed information about a file or directory
 *     tags: [Cloud Storage]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - path
 *             properties:
 *               path:
 *                 type: string
 *                 description: Path of file or directory to get info for
 *                 example: "~/documents/test.txt"
 *     responses:
 *       200:
 *         description: File information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response with file stats
 *                 path:
 *                   type: string
 *                   example: "~/documents/test.txt"
 *       400:
 *         description: Bad request - path is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Get file info endpoint
app.post('/api/storage/stat', checkAPIKey, async (req, res) => {
    try {
        const { path } = req.body;
        
        if (!path) {
            return res.status(400).json({ error: 'Path is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs file system stat
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-fs",
            driver: "puter-fs",
            test_mode: false,
            method: "stat",
            args: {
                path: path
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            path: path
        });
        
    } catch (error) {
        console.error('File info error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to get file info',
            details: error.response?.data || error.message
        });
    }
});

// ===== HOSTING ENDPOINTS =====

/**
 * @swagger
 * /api/hosting/create:
 *   post:
 *     summary: Create hosting subdomains
 *     description: Create new hosting subdomains for websites
 *     tags: [Hosting]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - subdomain
 *             properties:
 *               subdomain:
 *                 type: string
 *                 description: Subdomain name for hosting
 *                 example: "mywebsite"
 *               dirPath:
 *                 type: string
 *                 description: Directory path containing website files
 *                 example: "~/websites/mywebsite"
 *     responses:
 *       200:
 *         description: Hosting subdomain created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 subdomain:
 *                   type: string
 *                   example: "mywebsite"
 *                 dirPath:
 *                   type: string
 *                   example: "~/websites/mywebsite"
 *       400:
 *         description: Bad request - subdomain is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Create hosting subdomain endpoint
app.post('/api/hosting/create', checkAPIKey, async (req, res) => {
    try {
        const { subdomain, dirPath } = req.body;
        
        if (!subdomain) {
            return res.status(400).json({ error: 'Subdomain is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs hosting create
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-hosting",
            driver: "puter-hosting",
            test_mode: false,
            method: "create",
            args: {
                subdomain: subdomain,
                dirPath: dirPath
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            subdomain: subdomain,
            dirPath: dirPath
        });
        
    } catch (error) {
        console.error('Hosting creation error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to create hosting subdomain',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/hosting/list:
 *   get:
 *     summary: List hosting deployments
 *     description: Get a list of all hosting subdomains and deployments
 *     tags: [Hosting]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Hosting deployments listed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response with hosting list
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// List hosting subdomains endpoint
app.get('/api/hosting/list', checkAPIKey, async (req, res) => {
    try {
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs hosting list
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-hosting",
            driver: "puter-hosting",
            test_mode: false,
            method: "list",
            args: {}
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data
        });
        
    } catch (error) {
        console.error('Hosting list error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to list hosting subdomains',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/hosting/delete:
 *   post:
 *     summary: Delete hosting deployments
 *     description: Delete hosting subdomains and their deployments
 *     tags: [Hosting]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - subdomain
 *             properties:
 *               subdomain:
 *                 type: string
 *                 description: Subdomain name to delete
 *                 example: "mywebsite"
 *     responses:
 *       200:
 *         description: Hosting subdomain deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 subdomain:
 *                   type: string
 *                   example: "mywebsite"
 *       400:
 *         description: Bad request - subdomain is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Delete hosting subdomain endpoint
app.post('/api/hosting/delete', checkAPIKey, async (req, res) => {
    try {
        const { subdomain } = req.body;
        
        if (!subdomain) {
            return res.status(400).json({ error: 'Subdomain is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs hosting delete
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-hosting",
            driver: "puter-hosting",
            test_mode: false,
            method: "delete",
            args: {
                subdomain: subdomain
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            subdomain: subdomain
        });
        
    } catch (error) {
        console.error('Hosting deletion error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to delete hosting subdomain',
            details: error.response?.data || error.message
        });
    }
});

// ===== KEY-VALUE STORE ENDPOINTS =====

/**
 * @swagger
 * /api/kv/set:
 *   post:
 *     summary: Set key-value pairs
 *     description: Store key-value pairs in Puter.js NoSQL database
 *     tags: [Key-Value Store]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - key
 *               - value
 *             properties:
 *               key:
 *                 type: string
 *                 description: Key for the value
 *                 example: "user:123:profile"
 *               value:
 *                 type: object
 *                 description: Value to store (can be any JSON-serializable data)
 *                 example: {"name": "John Doe", "email": "john@example.com"}
 *     responses:
 *       200:
 *         description: Key-value pair set successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 key:
 *                   type: string
 *                   example: "user:123:profile"
 *                 value:
 *                   type: object
 *                   example: {"name": "John Doe", "email": "john@example.com"}
 *       400:
 *         description: Bad request - key and value are required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Set key-value pair endpoint
app.post('/api/kv/set', checkAPIKey, async (req, res) => {
    try {
        const { key, value } = req.body;
        
        if (!key || value === undefined) {
            return res.status(400).json({ error: 'Key and value are required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs key-value store set
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-kv",
            driver: "puter-kv",
            test_mode: false,
            method: "set",
            args: {
                key: key,
                value: value
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            key: key,
            value: value
        });
        
    } catch (error) {
        console.error('KV set error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to set key-value pair',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/kv/get:
 *   post:
 *     summary: Get key-value pairs
 *     description: Retrieve values from Puter.js NoSQL database by key
 *     tags: [Key-Value Store]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - key
 *             properties:
 *               key:
 *                 type: string
 *                 description: Key to retrieve the value for
 *                 example: "user:123:profile"
 *     responses:
 *       200:
 *         description: Key-value pair retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response with the value
 *                 key:
 *                   type: string
 *                   example: "user:123:profile"
 *       400:
 *         description: Bad request - key is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Get key-value pair endpoint
app.post('/api/kv/get', checkAPIKey, async (req, res) => {
    try {
        const { key } = req.body;
        
        if (!key) {
            return res.status(400).json({ error: 'Key is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs key-value store get
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-kv",
            driver: "puter-kv",
            test_mode: false,
            method: "get",
            args: {
                key: key
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            key: key
        });
        
    } catch (error) {
        console.error('KV get error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to get key-value pair',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/kv/list:
 *   post:
 *     summary: List keys
 *     description: List keys from Puter.js NoSQL database with optional pattern matching
 *     tags: [Key-Value Store]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               pattern:
 *                 type: string
 *                 description: Pattern to match keys against (supports wildcards)
 *                 default: "*"
 *                 example: "user:*"
 *               returnValues:
 *                 type: boolean
 *                 description: Whether to return values along with keys
 *                 default: false
 *                 example: true
 *     responses:
 *       200:
 *         description: Keys listed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response with key list
 *                 pattern:
 *                   type: string
 *                   example: "user:*"
 *                 returnValues:
 *                   type: boolean
 *                   example: true
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// List keys endpoint
app.post('/api/kv/list', checkAPIKey, async (req, res) => {
    try {
        const { pattern = '*', returnValues = false } = req.body;
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs key-value store list
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-kv",
            driver: "puter-kv",
            test_mode: false,
            method: "list",
            args: {
                pattern: pattern,
                returnValues: returnValues
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            pattern: pattern,
            returnValues: returnValues
        });
        
    } catch (error) {
        console.error('KV list error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to list keys',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/kv/delete:
 *   post:
 *     summary: Delete keys
 *     description: Delete specific keys from Puter.js NoSQL database
 *     tags: [Key-Value Store]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - key
 *             properties:
 *               key:
 *                 type: string
 *                 description: Key to delete
 *                 example: "user:123:profile"
 *     responses:
 *       200:
 *         description: Key deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 key:
 *                   type: string
 *                   example: "user:123:profile"
 *       400:
 *         description: Bad request - key is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Delete key endpoint
app.post('/api/kv/delete', checkAPIKey, async (req, res) => {
    try {
        const { key } = req.body;
        
        if (!key) {
            return res.status(400).json({ error: 'Key is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs key-value store delete
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-kv",
            driver: "puter-kv",
            test_mode: false,
            method: "del",
            args: {
                key: key
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            key: key
        });
        
    } catch (error) {
        console.error('KV delete error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to delete key',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/kv/flush:
 *   post:
 *     summary: Clear all data
 *     description: Remove all keys and values from Puter.js NoSQL database
 *     tags: [Key-Value Store]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: All data cleared successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Flush all keys endpoint
app.post('/api/kv/flush', checkAPIKey, async (req, res) => {
    try {
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs key-value store flush
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-kv",
            driver: "puter-kv",
            test_mode: false,
            method: "flush",
            args: {}
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data
        });
        
    } catch (error) {
        console.error('KV flush error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to flush key-value store',
            details: error.response?.data || error.message
        });
    }
});

// ===== NETWORKING ENDPOINTS =====

/**
 * @swagger
 * /api/net/fetch:
 *   post:
 *     summary: Make HTTP requests
 *     description: Make HTTP requests to external URLs using Puter.js networking
 *     tags: [Networking]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - url
 *             properties:
 *               url:
 *                 type: string
 *                 description: URL to make the request to
 *                 example: "https://api.example.com/data"
 *               options:
 *                 type: object
 *                 description: HTTP request options
 *                 properties:
 *                   method:
 *                     type: string
 *                     description: HTTP method
 *                     enum: [GET, POST, PUT, DELETE, PATCH]
 *                     default: "GET"
 *                     example: "GET"
 *                   headers:
 *                     type: object
 *                     description: HTTP headers
 *                     example: {"Content-Type": "application/json"}
 *                   body:
 *                     type: string
 *                     description: Request body for POST/PUT requests
 *                     example: "{\"key\": \"value\"}"
 *     responses:
 *       200:
 *         description: HTTP request successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: HTTP response from the requested URL
 *                 url:
 *                   type: string
 *                   example: "https://api.example.com/data"
 *       400:
 *         description: Bad request - URL is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// HTTP fetch endpoint
app.post('/api/net/fetch', checkAPIKey, async (req, res) => {
    try {
        const { url, options = {} } = req.body;
        
        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs networking fetch
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-net",
            driver: "puter-net",
            test_mode: false,
            method: "fetch",
            args: {
                url: url,
                options: options
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            url: url
        });
        
    } catch (error) {
        console.error('Network fetch error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to fetch URL',
            details: error.response?.data || error.message
        });
    }
});

// ===== SERVERLESS WORKERS ENDPOINTS =====

/**
 * @swagger
 * /api/workers/create:
 *   post:
 *     summary: Create serverless workers
 *     description: Create new serverless functions that can be executed on demand
 *     tags: [Serverless Workers]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - code
 *             properties:
 *               name:
 *                 type: string
 *                 description: Unique name for the worker
 *                 example: "data-processor"
 *               code:
 *                 type: string
 *                 description: JavaScript code for the worker function
 *                 example: "export default function(data) { return { processed: data.value * 2 }; }"
 *               options:
 *                 type: object
 *                 description: Additional worker configuration options
 *     responses:
 *       200:
 *         description: Worker created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 name:
 *                   type: string
 *                   example: "data-processor"
 *       400:
 *         description: Bad request - name and code are required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Create worker endpoint
app.post('/api/workers/create', checkAPIKey, async (req, res) => {
    try {
        const { name, code, options = {} } = req.body;
        
        if (!name || !code) {
            return res.status(400).json({ error: 'Name and code are required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs workers create
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-workers",
            driver: "puter-workers",
            test_mode: false,
            method: "create",
            args: {
                name: name,
                code: code,
                ...options
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            name: name
        });
        
    } catch (error) {
        console.error('Worker creation error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to create worker',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/workers/list:
 *   get:
 *     summary: List all workers
 *     description: Get a list of all serverless workers
 *     tags: [Serverless Workers]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Workers listed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response with workers list
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// List workers endpoint
app.get('/api/workers/list', checkAPIKey, async (req, res) => {
    try {
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs workers list
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-workers",
            driver: "puter-workers",
            test_mode: false,
            method: "list",
            args: {}
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data
        });
        
    } catch (error) {
        console.error('Workers list error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to list workers',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/workers/delete:
 *   post:
 *     summary: Delete workers
 *     description: Delete serverless workers by name
 *     tags: [Serverless Workers]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Name of the worker to delete
 *                 example: "data-processor"
 *     responses:
 *       200:
 *         description: Worker deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 name:
 *                   type: string
 *                   example: "data-processor"
 *       400:
 *         description: Bad request - worker name is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Delete worker endpoint
app.post('/api/workers/delete', checkAPIKey, async (req, res) => {
    try {
        const { name } = req.body;
        
        if (!name) {
            return res.status(400).json({ error: 'Worker name is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs workers delete
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-workers",
            driver: "puter-workers",
            test_mode: false,
            method: "delete",
            args: {
                name: name
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            name: name
        });
        
    } catch (error) {
        console.error('Worker deletion error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to delete worker',
            details: error.response?.data || error.message
        });
    }
});

// ===== APPS MANAGEMENT ENDPOINTS =====

/**
 * @swagger
 * /api/apps/create:
 *   post:
 *     summary: Create Puter apps
 *     description: Create new applications in Puter.js ecosystem
 *     tags: [Apps Management]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - indexURL
 *             properties:
 *               name:
 *                 type: string
 *                 description: Unique name for the app
 *                 example: "my-app"
 *               indexURL:
 *                 type: string
 *                 description: URL to the app's main entry point
 *                 example: "https://myapp.com/index.html"
 *               title:
 *                 type: string
 *                 description: Human-readable app title
 *                 example: "My Awesome App"
 *               description:
 *                 type: string
 *                 description: App description
 *                 example: "A fantastic application for users"
 *               options:
 *                 type: object
 *                 description: Additional app configuration options
 *     responses:
 *       200:
 *         description: App created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 name:
 *                   type: string
 *                   example: "my-app"
 *                 indexURL:
 *                   type: string
 *                   example: "https://myapp.com/index.html"
 *       400:
 *         description: Bad request - name and indexURL are required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Create app endpoint
app.post('/api/apps/create', checkAPIKey, async (req, res) => {
    try {
        const { name, indexURL, title, description, options = {} } = req.body;
        
        if (!name || !indexURL) {
            return res.status(400).json({ error: 'Name and indexURL are required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs apps create
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-apps",
            driver: "puter-apps",
            test_mode: false,
            method: "create",
            args: {
                name: name,
                indexURL: indexURL,
                title: title,
                description: description,
                ...options
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            name: name,
            indexURL: indexURL
        });
        
    } catch (error) {
        console.error('App creation error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to create app',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/apps/list:
 *   get:
 *     summary: List all apps
 *     description: Get a list of all Puter applications
 *     tags: [Apps Management]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Apps listed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response with apps list
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// List apps endpoint
app.get('/api/apps/list', checkAPIKey, async (req, res) => {
    try {
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs apps list
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-apps",
            driver: "puter-apps",
            test_mode: false,
            method: "list",
            args: {}
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data
        });
        
    } catch (error) {
        console.error('Apps list error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to list apps',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /api/apps/delete:
 *   post:
 *     summary: Delete apps
 *     description: Delete Puter applications by name
 *     tags: [Apps Management]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Name of the app to delete
 *                 example: "my-app"
 *     responses:
 *       200:
 *         description: App deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 response:
 *                   type: object
 *                   description: Puter.js API response
 *                 name:
 *                   type: string
 *                   example: "my-app"
 *       400:
 *         description: Bad request - app name is required
 *       401:
 *         description: Unauthorized - API key required
 *       500:
 *         description: Internal server error
 */
// Delete app endpoint
app.post('/api/apps/delete', checkAPIKey, async (req, res) => {
    try {
        const { name } = req.body;
        
        if (!name) {
            return res.status(400).json({ error: 'App name is required' });
        }
        
        // Get the stored token automatically
        const token = validateTokenExists();
        
        // Make API call to puterjs apps delete
        const response = await axios.post('https://api.puter.com/drivers/call', {
            interface: "puter-apps",
            driver: "puter-apps",
            test_mode: false,
            method: "delete",
            args: {
                name: name
            }
        }, {
            headers: {
                'accept': '*/*',
                'accept-language': 'en-US,en;q=0.6',
                'authorization': `Bearer ${token}`,
                'content-type': 'application/json;charset=UTF-8',
                'origin': `http://localhost:${PORT}`,
                'referer': `http://localhost:${PORT}/`,
                'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
            }
        });
        
        res.json({
            success: true,
            response: response.data,
            name: name
        });
        
    } catch (error) {
        console.error('App deletion error:', error.response?.data || error.message);
        res.status(500).json({
            error: 'Failed to delete app',
            details: error.response?.data || error.message
        });
    }
});

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     description: Check the health and status of the API server
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Server health status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ok"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   description: Current server timestamp
 *                 uptime:
 *                   type: number
 *                   description: Server uptime in seconds
 *                 memory:
 *                   type: object
 *                   description: Memory usage information
 *                 activeSessions:
 *                   type: integer
 *                   description: Number of active authentication sessions
 *                 hasValidToken:
 *                   type: boolean
 *                   description: Whether a valid Puter.js token is available
 *                 tokenSource:
 *                   type: string
 *                   description: Source of the token (environment or file)
 *                 apiKeyProtection:
 *                   type: boolean
 *                   description: Whether API key protection is enabled
 */
// Health check endpoint
app.get('/health', (req, res) => {
    const hasEnvToken = !!process.env.PUTERJS_KEY;
    const hasStoredToken = tokens.size > 0;
    const tokenSource = hasEnvToken ? 'environment' : (hasStoredToken ? 'file' : 'none');
    
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        activeSessions: tokens.size,
        hasValidToken: hasEnvToken || hasStoredToken,
        tokenSource: tokenSource,
        apiKeyProtection: !!process.env.API_KEYS
    });
});

/**
 * @swagger
 * /api/token-status:
 *   get:
 *     summary: Check token status
 *     description: Check the status and source of the current Puter.js authentication token
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Token status information
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 hasToken:
 *                   type: boolean
 *                   description: Whether a valid token is available
 *                 tokenSource:
 *                   type: string
 *                   description: Source of the token (environment or file)
 *                   example: "environment"
 *                 tokenPreview:
 *                   type: string
 *                   description: First 50 characters of the token
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 message:
 *                   type: string
 *                   description: Status message
 *                   example: "Valid token found (source: environment)"
 *       404:
 *         description: No token found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 hasToken:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: "No token found. Please visit /auth first or set PUTERJS_KEY in environment variables."
 *       500:
 *         description: Internal server error
 */
// Token status endpoint
app.get('/api/token-status', (req, res) => {
    try {
        const token = getLatestToken();
        if (token) {
            const tokenSource = process.env.PUTERJS_KEY ? 'environment' : 'file';
            res.json({
                success: true,
                hasToken: true,
                tokenSource: tokenSource,
                tokenPreview: token.substring(0, 50) + '...',
                message: `Valid token found (source: ${tokenSource})`
            });
        } else {
            res.status(404).json({
                success: false,
                hasToken: false,
                message: 'No token found. Please visit /auth first or set PUTERJS_KEY in environment variables.'
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @swagger
 * /api/api-key-status:
 *   get:
 *     summary: Check API key configuration
 *     description: Check the status of API key protection configuration
 *     tags: [System]
 *     responses:
 *       200:
 *         description: API key configuration status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 hasAPIKeys:
 *                   type: boolean
 *                   description: Whether API key protection is enabled
 *                 keyCount:
 *                   type: integer
 *                   description: Number of configured API keys
 *                   example: 3
 *                 message:
 *                   type: string
 *                   description: Status message
 *                   example: "API key protection is enabled with 3 key(s)"
 *                 note:
 *                   type: string
 *                   description: Additional information about API key usage
 *                   example: "AI endpoints require valid API key in Authorization header (Bearer <key>)"
 *       500:
 *         description: Internal server error
 */
// API key configuration status endpoint
app.get('/api/api-key-status', (req, res) => {
    try {
        const hasAPIKeys = !!process.env.API_KEYS;
        const keyCount = hasAPIKeys ? process.env.API_KEYS.split(',').length : 0;
        
        res.json({
            success: true,
            hasAPIKeys: hasAPIKeys,
            keyCount: keyCount,
            message: hasAPIKeys 
                ? `API key protection is enabled with ${keyCount} key(s)` 
                : 'API key protection is disabled - all requests are allowed',
            note: hasAPIKeys 
                ? 'AI endpoints require valid API key in Authorization header (Bearer <key>)'
                : 'No API key required for AI endpoints'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: err.message
    });
});

/**
 * @swagger
 * components:
 *   schemas:
 *     Error:
 *       type: object
 *       properties:
 *         error:
 *           type: string
 *           example: "Not found"
 *         message:
 *           type: string
 *           example: "The requested endpoint does not exist"
 *         availableEndpoints:
 *           type: array
 *           items:
 *             type: string
 *           description: List of all available API endpoints
 *           example: ["GET /", "GET /auth", "GET /docs", "POST /api/chat"]
 */

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found',
        message: 'The requested endpoint does not exist',
        availableEndpoints: [
            'GET /',
            'GET /auth',
            'GET /docs',
            'POST /api/store-token',
            'GET /api/token-status',
            'GET /api/api-key-status',
            'GET /api/models',
            'POST /api/chat',
            'POST /api/generate-image',
            'POST /api/extract-text',
            'POST /api/text-to-speech',
            'GET /health',
            // Cloud Storage
            'POST /api/storage/write',
            'POST /api/storage/read',
            'POST /api/storage/mkdir',
            'POST /api/storage/readdir',
            'POST /api/storage/delete',
            'POST /api/storage/stat',
            // Hosting
            'POST /api/hosting/create',
            'GET /api/hosting/list',
            'POST /api/hosting/delete',
            // Key-Value Store
            'POST /api/kv/set',
            'POST /api/kv/get',
            'POST /api/kv/list',
            'POST /api/kv/delete',
            'POST /api/kv/flush',
            // Networking
            'POST /api/net/fetch',
            // Serverless Workers
            'POST /api/workers/create',
            'GET /api/workers/list',
            'POST /api/workers/delete',
            // Apps Management
            'POST /api/apps/create',
            'GET /api/apps/list',
            'POST /api/apps/delete'
        ]
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Puter.js API Layer server running on http://localhost:${PORT}`);
    console.log(`📖 Visit http://localhost:${PORT} for documentation`);
    console.log(`📚 Interactive API docs available at http://localhost:${PORT}/docs`);
    
    // Check token source on startup
    if (process.env.PUTERJS_KEY) {
        console.log(`🔑 Using PUTERJS_KEY from environment variables`);
    } else if (tokens.size > 0) {
        console.log(`💾 Using stored token from puter_token.json (${tokens.size} token(s) available)`);
    } else {
        console.log(`🔐 No token available. Visit http://localhost:${PORT}/auth to authenticate`);
    }
    
    console.log(`💡 Use the token to make API calls to puterjs AI services`);
});

module.exports = app;
