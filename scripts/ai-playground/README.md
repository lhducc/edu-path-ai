# Owner-operated local AI trial

Run from the repository root: `python scripts/ai-playground/server.py`, then open <http://127.0.0.1:5188/> on this computer. Requires the existing private `data/local-ai/deepseek-test.env` and the reviewed `data/local-ai/vision-test-v3/output-readable.json`. Never commit either file. Do not bind publicly or deploy this diagnostic tool.

Prompt rules are in `tutor-prompt.txt`. Only printed page 13 of Lesson 3 is available. This tool is separate from production RAG and school knowledge publishing. After one successful guidance turn, the owner can select worked solutions; this is a trial setting.

Scope rules are shared with backend assistant calls via `src/be/internal/app/learning_scope.txt` (learning-scope-v1). Both hint and solution modes keep this scope. Off-topic requests are assessed by the model and can still incur provider charges. Prompt rules do not guarantee perfect classification or injection resistance; verify both refusals and legitimate unusual questions manually. No keyword blacklist or extra paid classifier is used.

Every message requires paid consent. The server reserves $0.01 before each request, estimates peak-rate cost from returned usage, limits calls to 10 and estimated budget to $0.05. Unknown outcomes retain the reservation. State is persisted in ignored `data/local-ai/playground/ledger.json`; don't delete/reset it to bypass the cap. The ledger covers this tool only, is not a provider billing cap, and needs reconciliation against DeepSeek Usage. No automatic retries, tools or external search. No agent-initiated paid messages without owner authorization.

Offline tests: `python -m unittest discover -s scripts/ai-playground -p test_server.py`. Tests use a fake provider. Key stays server-side; conversation history is in process memory only. Reload starts a new conversation but does not reset spending. Restart loses chat history, preserving the ledger. Stop only this server process to end the trial.
