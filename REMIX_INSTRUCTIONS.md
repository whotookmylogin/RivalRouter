# How to set up Rival-Router after remixing

## API Key Setup - IMPORTANT

When you remix this project, you'll need to add your own OpenRouter API key. The original creator's key is **not** included in the remix for security reasons.

### Option 1: Add to Replit Secrets (Recommended)

1. Sign up for an account at [OpenRouter.ai](https://openrouter.ai/) and get your API key
2. In your Replit project, click on the padlock 🔒 icon in the left sidebar
3. Add a new secret with the key `OPENROUTER_API_KEY` and paste your OpenRouter API key as the value
4. Click "Add Secret"
5. Restart your project

This method is more secure as your API key is stored in Replit's secure environment variables system and will not be visible in your code or to other users.

### Option 2: Enter in the UI

Alternatively, you can enter your API key directly in the app's Settings panel. The key will be stored in your browser's localStorage.

**Note:** This method is less secure and should only be used for quick testing.

## Additional Information

- The OpenRouter API key is required to connect to AI models like GPT-4o, Claude 3.7, and others
- The project uses OpenRouter to route queries to various AI models
- No other API keys or services are required to run this application

If you have any questions or issues, please refer to the project's documentation or contact the original creator.