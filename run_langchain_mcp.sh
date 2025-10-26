#!/bin/bash
# Run the LangChain MCP Server

# Load environment variables
source .env

# Run the server
exec python3 langchain_mcp_server.py