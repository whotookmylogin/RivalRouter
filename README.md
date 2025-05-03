# Rival-Router

A web application that leverages multiple Large Language Models (LLMs) through OpenRouter to generate comparative AI outputs using innovative rivalry prompts.

## Overview

Rival-Router chains multiple AI models together in sequence, with each model trying to outperform the previous one. The application:

1. Sends your prompt to the first model (e.g., GPT-4o)
2. Passes that response with a "rivalry prompt" to the next model (e.g., Claude 3.7)
3. Passes that improved response to a third model (e.g., GPT-4 or Grok)
4. Optionally creates a final "remix" of all responses

The result is often higher quality than any single model could produce alone.

## Features

- **Model Chains**: Pre-configured chains of complementary AI models
- **Customizable Rivalry Prompts**: Tailor the competitive instructions between models
- **Performance Metrics**: Track tokens, cost, and response time
- **Mobile Responsive**: Works on phones, tablets, and desktops
- **Robust Error Handling**: Gracefully continues chains even when a model fails

## API Key Requirement

**Important:** This application requires an [OpenRouter API key](https://openrouter.ai/).

- If you're remixing this project, you must add your own API key in Replit Secrets
- See `REMIX_INSTRUCTIONS.md` for detailed setup instructions
- The original creator's API key is not included in remixes for security

## How It Works

1. **Input**: Enter a prompt in the text field
2. **Select Model Chain**: Choose from pre-configured chains or customize your own
3. **Submit**: Send your prompt through the selected chain
4. **Results**: View the final output and individual model drafts
5. **Metrics**: Track performance stats for each model

## Technical Details

- **Frontend**: React + TypeScript with Tailwind CSS
- **Backend**: Node.js + Express
- **API Integration**: OpenRouter for unified access to multiple AI model providers
- **Models**: Compatible with 75+ AI models including GPT-4o, Claude 3.7, Grok, and more

## Development

Created with love on Replit by [Your Name].