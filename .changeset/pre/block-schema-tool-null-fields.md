---
"@dextinity/cms-api": patch
---

Fix the `get_block_schema` tool of `AiModeMcpModule` telling the agent to leave out nullable fields without a value

Block inputs must contain these fields, so the agent's input was rejected. The tool now tells the agent to set them to `null`.
