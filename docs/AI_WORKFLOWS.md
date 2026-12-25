# AI boundary

Callers depend on `AIProvider`, not SDK types. The adapter selects the endpoint, model, timeout and bounded retries from validated environment. It requests JSON Schema output and validates the returned content with the caller's Zod schema. Select a provider/model supporting OpenAI-compatible structured output; do not silently fall back to free text. Token counters are optional when the provider omits usage.

Career workflows now use the versioned prompt definitions in the AI package?s career module. Extraction checks source quotes; audit checks all ten dimensions; rewriting returns suggestions; optimization orders verified source IDs without generating factual text. Add reviewed, versioned prompts and schemas alongside evaluation cases before enabling any CV or matching workflow. Treat imported documents as untrusted data, minimize personal data sent to providers, and never log prompts, completions or credentials by default.
