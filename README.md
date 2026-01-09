# Voice-Driven AI Data Analyst

![Node.js](https://img.shields.io/badge/Node.js-Backend-green)
![Snowflake](https://img.shields.io/badge/Snowflake-Cortex_AI-blue)
![Deepgram](https://img.shields.io/badge/Deepgram-Speech_to_Text-red)
![Murf](https://img.shields.io/badge/Murf-Text_to_Speech-purple)

A multimodal data analytics interface that allows users to query enterprise datasets using natural language (voice or text). 

This system leverages **Snowflake Cortex** to translate natural language intent into executable SQL, runs queries against live data warehouses, and returns insights via both text and synthesized speech.

---

## System Architecture

Unlike standard chatbots, this application orchestrates a **Retrieval-Augmented Generation (RAG)** style workflow for structured data.

```mermaid
graph TD
    User((User)) -->|Voice Input| Client[Frontend Interface]
    Client -->|Audio Stream| STT[Deepgram STT]
    STT -->|Transcribed Text| API[Node.js Express API]
    
    subgraph "Intelligence Layer"
    API -->|Prompt + Schema| Cortex[Snowflake Cortex AI]
    Cortex -->|Generated SQL| API
    end
    
    subgraph "Data Layer"
    API -->|Execute SQL| Warehouse[(Snowflake DB)]
    Warehouse -->|Raw JSON Data| API
    end
    
    API -->|Natural Language Summary| Client
    API -->|Text| TTS[Murf API]
    TTS -->|Audio Response| Client

## ⚙️ Setup & Installation

### 1. Clone & Install
```bash
git clone [https://github.com/your-username/voice-driven-ai-data-analyst.git](https://github.com/your-username/voice-driven-ai-data-analyst.git)
cd voice-driven-ai-data-analyst/backend
npm install

2. Configure Environment

Create a .env file in the backend/ directory with your credentials:
Code snippet

# Snowflake Credentials
SNOWFLAKE_ACCOUNT=xy12345.us-east-1
SNOWFLAKE_USER=your_user
SNOWFLAKE_PASSWORD=your_password
SNOWFLAKE_WAREHOUSE=COMPUTE_WH
SNOWFLAKE_DATABASE=SNOWFLAKE_SAMPLE_DATA
SNOWFLAKE_SCHEMA=TPCH_SF1

# Voice API Keys
DEEPGRAM_API_KEY=your_deepgram_key
MURF_API_KEY=your_murf_key

3. Run the System

Start the backend server:
Bash

npm start
# Output: Server running on port 3000 | Snowflake connected

Open frontend/index.html in your browser (or use VS Code Live Server).
🧪 Example Queries

The system is connected to the TPCH dataset. Try asking:

    "What is the total value of all orders?"

    "Show me the latest 5 orders."

    "Which customer has the highest order price?"

🔮 Future Roadmap

    [ ] Visualization: Auto-generate charts (Chart.js) based on result data types.

    [ ] Streaming Voice: Implement WebRTC for the input layer to reduce start-of-speech latency.

    [ ] Context Awareness: Allow follow-up questions (e.g., "Filter that by 2023").

📄 License

This project is for educational purposes.
