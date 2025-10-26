#!/usr/bin/env python3
"""
LangChain MCP Server
A unified Model Context Protocol server for LangChain operations with optional LangSmith tracing.
"""

import asyncio
import json
import os
import sys
from typing import Any, Dict, List, Optional
from datetime import datetime

# MCP imports
from mcp.server import Server
from mcp.server.models import InitializationOptions
from mcp.types import Tool, TextContent

# LangChain imports
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

# Optional LangSmith import
try:
    from langsmith import Client as LangSmithClient
    LANGSMITH_AVAILABLE = True
except ImportError:
    LANGSMITH_AVAILABLE = False

# Initialize the MCP server
server = Server("langchain-mcp")

# Store for active chains
active_chains: Dict[str, Any] = {}

# Global components
llm = None
langsmith_client = None

@server.list_tools()
async def list_tools() -> List[Tool]:
    """List all available LangChain tools"""
    tools = [
        Tool(
            name="llm_complete",
            description="Complete text using OpenAI (with optional LangSmith tracing)",
            inputSchema={
                "type": "object",
                "properties": {
                    "prompt": {"type": "string", "description": "The prompt to complete"},
                    "model": {"type": "string", "description": "Model to use", "default": "gpt-4o-mini"},
                    "temperature": {"type": "number", "description": "Temperature for generation", "default": 0.7},
                    "max_tokens": {"type": "integer", "description": "Max tokens to generate", "default": 500}
                },
                "required": ["prompt"]
            }
        ),
        Tool(
            name="chain_template",
            description="Execute a template chain (similar to LangChain's PromptTemplate)",
            inputSchema={
                "type": "object",
                "properties": {
                    "template": {"type": "string", "description": "Template with {variables} to replace"},
                    "variables": {"type": "object", "description": "Variables to fill in the template"},
                    "model": {"type": "string", "description": "Model to use", "default": "gpt-4o-mini"}
                },
                "required": ["template", "variables"]
            }
        ),
        Tool(
            name="analyze_text",
            description="Analyze text and extract structured information",
            inputSchema={
                "type": "object",
                "properties": {
                    "text": {"type": "string", "description": "Text to analyze"},
                    "analysis_type": {"type": "string", "description": "Type of analysis: sentiment, summary, entities, topics"},
                    "output_format": {"type": "string", "description": "Output format: json or text", "default": "text"}
                },
                "required": ["text", "analysis_type"]
            }
        )
    ]

    # Add LangSmith-specific tools if available
    if LANGSMITH_AVAILABLE:
        tools.extend([
            Tool(
                name="list_traces",
                description="List recent traces from LangSmith",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "limit": {"type": "integer", "description": "Number of traces to return", "default": 10},
                        "project_name": {"type": "string", "description": "Project name to filter by"}
                    }
                }
            ),
            Tool(
                name="get_trace_details",
                description="Get detailed information about a specific trace",
                inputSchema={
                    "type": "object",
                    "properties": {
                        "run_id": {"type": "string", "description": "The run ID of the trace"}
                    },
                    "required": ["run_id"]
                }
            )
        ])

    return tools

def initialize_components():
    """Initialize LLM and optional LangSmith client"""
    global llm, langsmith_client

    api_key = os.getenv('OPENAI_API_KEY')
    if not api_key:
        raise ValueError("OPENAI_API_KEY not set in environment")

    # Initialize LLM
    llm = ChatOpenAI(api_key=api_key, model="gpt-4o-mini")

    # Initialize LangSmith if available and configured
    if LANGSMITH_AVAILABLE:
        langsmith_key = os.getenv('LANGCHAIN_API_KEY', os.getenv('LANGSMITH_API_KEY'))
        if langsmith_key and langsmith_key not in ["your_langsmith_api_key_here", ""]:
            try:
                langsmith_client = LangSmithClient(api_key=langsmith_key)
                os.environ['LANGCHAIN_TRACING_V2'] = 'true'
                os.environ['LANGCHAIN_API_KEY'] = langsmith_key
                os.environ['LANGCHAIN_PROJECT'] = os.getenv('LANGCHAIN_PROJECT', 'langchain-mcp')
                return True
            except Exception as e:
                print(f"Warning: Could not initialize LangSmith: {e}", file=sys.stderr)

    return False

@server.call_tool()
async def call_tool(name: str, arguments: Dict[str, Any]) -> List[TextContent]:
    """Execute a LangChain tool"""
    global llm, langsmith_client

    # Initialize components on first use
    if llm is None:
        try:
            has_langsmith = initialize_components()
            if has_langsmith:
                status = "✅ LangSmith tracing enabled"
            else:
                status = "ℹ️ Running without LangSmith tracing"
        except Exception as e:
            return [TextContent(
                type="text",
                text=f"Error initializing: {str(e)}\n\nMake sure OPENAI_API_KEY is set in your .env file."
            )]

    try:
        if name == "llm_complete":
            prompt = arguments["prompt"]
            model = arguments.get("model", "gpt-4o-mini")
            temperature = arguments.get("temperature", 0.7)
            max_tokens = arguments.get("max_tokens", 500)

            llm_instance = ChatOpenAI(
                model=model,
                temperature=temperature,
                max_tokens=max_tokens,
                api_key=os.getenv('OPENAI_API_KEY')
            )

            response = llm_instance.invoke(prompt)

            result_text = f"Response: {response.content}"
            if langsmith_client:
                result_text += f"\n\n✅ Traced in LangSmith project: {os.getenv('LANGCHAIN_PROJECT', 'langchain-mcp')}"

            return [TextContent(type="text", text=result_text)]

        elif name == "chain_template":
            template = arguments["template"]
            variables = arguments.get("variables", {})
            model = arguments.get("model", "gpt-4o-mini")

            # Create a proper ChatPromptTemplate
            prompt = ChatPromptTemplate.from_template(template)

            # Create chain
            chain = prompt | ChatOpenAI(model=model) | StrOutputParser()

            # Execute chain
            result = chain.invoke(variables)

            result_text = f"Result: {result}"
            if langsmith_client:
                result_text += f"\n\n✅ Traced in LangSmith"

            return [TextContent(type="text", text=result_text)]

        elif name == "analyze_text":
            text = arguments["text"]
            analysis_type = arguments["analysis_type"]
            output_format = arguments.get("output_format", "text")

            prompts = {
                "sentiment": "Analyze the sentiment of this text and return positive, negative, or neutral with a brief explanation",
                "summary": "Provide a concise summary of this text",
                "entities": "Extract all named entities (people, places, organizations, etc.) from this text",
                "topics": "Identify the main topics discussed in this text"
            }

            if analysis_type not in prompts:
                return [TextContent(
                    type="text",
                    text=f"Unknown analysis type: {analysis_type}. Available types: {', '.join(prompts.keys())}"
                )]

            system_prompt = f"You are an expert at text analysis, specifically {analysis_type}."
            if output_format == "json":
                system_prompt += " Return your response as valid JSON."

            prompt = ChatPromptTemplate.from_messages([
                ("system", system_prompt),
                ("human", f"{prompts[analysis_type]}:\n\n{text}")
            ])

            chain = prompt | llm | StrOutputParser()
            result = chain.invoke({})

            result_text = f"{analysis_type.title()} Analysis:\n{result}"
            if langsmith_client:
                result_text += f"\n\n✅ Traced in LangSmith"

            return [TextContent(type="text", text=result_text)]

        elif name == "list_traces" and LANGSMITH_AVAILABLE and langsmith_client:
            limit = arguments.get("limit", 10)
            project_name = arguments.get("project_name", os.getenv('LANGCHAIN_PROJECT', 'langchain-mcp'))

            try:
                runs = list(langsmith_client.list_runs(
                    project_name=project_name,
                    limit=limit
                ))

                if not runs:
                    return [TextContent(
                        type="text",
                        text=f"No traces found in project '{project_name}'"
                    )]

                result = f"Recent traces from project '{project_name}':\n\n"
                for i, run in enumerate(runs, 1):
                    result += f"{i}. Run ID: {run.id}\n"
                    result += f"   Name: {run.name}\n"
                    result += f"   Status: {run.status}\n"
                    result += f"   Start: {run.start_time}\n"
                    if run.error:
                        result += f"   Error: {run.error}\n"
                    result += "\n"

                return [TextContent(type="text", text=result)]

            except Exception as e:
                return [TextContent(
                    type="text",
                    text=f"Error fetching traces: {str(e)}"
                )]

        elif name == "get_trace_details" and LANGSMITH_AVAILABLE and langsmith_client:
            run_id = arguments["run_id"]

            try:
                run = langsmith_client.read_run(run_id)

                result = f"Trace Details for Run ID: {run_id}\n\n"
                result += f"Name: {run.name}\n"
                result += f"Status: {run.status}\n"
                result += f"Start Time: {run.start_time}\n"
                result += f"End Time: {run.end_time}\n"

                if run.inputs:
                    result += f"\nInputs:\n{json.dumps(run.inputs, indent=2)}\n"

                if run.outputs:
                    result += f"\nOutputs:\n{json.dumps(run.outputs, indent=2)}\n"

                if run.error:
                    result += f"\nError: {run.error}\n"

                return [TextContent(type="text", text=result)]

            except Exception as e:
                return [TextContent(
                    type="text",
                    text=f"Error fetching trace details: {str(e)}"
                )]

        elif name in ["list_traces", "get_trace_details"]:
            return [TextContent(
                type="text",
                text="LangSmith is not available or not configured. Set LANGCHAIN_API_KEY in your .env file to enable tracing."
            )]

        else:
            return [TextContent(
                type="text",
                text=f"Unknown tool: {name}"
            )]

    except Exception as e:
        import traceback
        return [TextContent(
            type="text",
            text=f"Error executing {name}: {str(e)}\n\nTraceback:\n{traceback.format_exc()}"
        )]

async def main():
    """Main entry point for the MCP server"""
    # Run the server using stdio
    from mcp.server.stdio import stdio_server

    async with stdio_server() as (read_stream, write_stream):
        await server.run(
            read_stream,
            write_stream,
            InitializationOptions(
                server_name="langchain-mcp",
                server_version="1.0.0"
            )
        )

if __name__ == "__main__":
    asyncio.run(main())