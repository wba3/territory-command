#!/bin/bash
# Sales Automation OS — Quick Setup
# Run this script to get started: ./setup.sh

set -e

echo "================================"
echo "  Sales Automation OS — Setup"
echo "================================"
echo ""

# Check for Claude Code
if ! command -v claude &> /dev/null; then
    echo "Claude Code CLI not found."
    echo "Install it first: npm install -g @anthropic-ai/claude-code"
    echo ""
    echo "Or visit: https://docs.anthropic.com/en/docs/claude-code"
    exit 1
fi

echo "✓ Claude Code CLI found"
echo ""

# Check for .env file
if [ ! -f ".env" ]; then
    echo "No .env file found. Let's create one."
    echo ""

    read -p "Supabase URL (e.g., https://xxx.supabase.co): " SUPABASE_URL
    read -p "Supabase Service Role Key: " SUPABASE_SERVICE_ROLE_KEY

    cat > .env << EOF
SUPABASE_URL=$SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY
EOF

    echo ""
    echo "✓ .env file created"
else
    echo "✓ .env file exists"
fi

echo ""
echo "================================"
echo "  Setup Complete!"
echo "================================"
echo ""
echo "Start Claude Code in this directory:"
echo ""
echo "  cd $(pwd)"
echo "  claude"
echo ""
echo "Then try these commands:"
echo ""
echo '  "Show me my territory"'
echo '  "Research [account name]"'
echo '  "Generate my weekly forecast"'
echo '  "Draft outbound to the VP Eng at [company]"'
echo '  "Process my call transcript" (then paste it)'
echo ""
echo "For playbooks (multi-agent workflows):"
echo ""
echo '  "Onboard me on [new account]"'
echo '  "Help me prepare for QBR"'
echo '  "Prioritize my territory"'
echo ""
