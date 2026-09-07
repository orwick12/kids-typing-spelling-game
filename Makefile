.DEFAULT_GOAL := help

.PHONY: help test lint check verify

help: ## List available targets
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "%-10s %s\n", $$1, $$2}'

lint: ## Syntax-check every script (no build step; file://-safe plain <script> tags)
	@for f in *.js; do node --check "$$f" || exit 1; done

test: ## Run all six test suites
	@for f in tests/*.test.js; do node "$$f" || exit 1; done

check: lint test ## The gate - must pass before any change is called done

verify: check ## Alias for check (the older name, kept for muscle memory)
