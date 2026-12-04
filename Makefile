# Shortcuts for the pnpm scripts in package.json. Run `make` to list them.

.DEFAULT_GOAL := help
.PHONY: help install dev phone build preview check lint deps test test-watch e2e e2e-setup format format-check verify ci clean

help: ## Show this list
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-13s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies (from the lockfile)
	pnpm install --frozen-lockfile

dev: ## Start the web app (http, also on the LAN)
	pnpm dev

phone: ## Start the web app over https for testing on a phone
	pnpm dev:phone

build: ## Production build
	pnpm build

preview: build ## Build, then serve the production build
	pnpm preview

check: ## Type-check (svelte-check + tsc)
	pnpm check

lint: ## ESLint
	pnpm lint

deps: ## Architecture rules (dependency-cruiser)
	pnpm lint:deps

test: ## Unit tests (Vitest)
	pnpm test

test-watch: ## Unit tests in watch mode
	pnpm test:watch

e2e-setup: ## Download the browser for e2e tests (once)
	pnpm --filter @astrolabe/web exec playwright install chromium

e2e: ## Playwright smoke test
	pnpm test:e2e

format: ## Format all files with Prettier
	pnpm format

format-check: ## Check formatting without writing
	pnpm format:check

verify: check lint deps test build ## Everything required before calling a task done

ci: install format-check verify e2e ## What CI should run
	pnpm audit

clean: ## Remove build and test output
	rm -rf apps/web/dist apps/web/test-results apps/web/playwright-report coverage
