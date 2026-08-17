.PHONY: help dev build test lint format typecheck e2e prod migrate clean ci-local install-deps

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

install-deps: ## Install root + client + server deps
	npm install
	npm install --prefix client
	npm install --prefix server

dev: ## Run the full stack locally (docker compose)
	docker compose up

build: ## Build all production images
	docker compose -f docker-compose.prod.yml build

prod: ## Run the self-hosted backend stack (GHCR images, reads .env.prod)
	docker compose -f docker-compose.prod.yml --env-file .env.prod up -d

test: ## Run server jest tests
	npm --prefix server test

lint: ## Run eslint
	npm run lint

format: ## Format the codebase with prettier
	npm run format

typecheck: ## Typecheck server + client
	npm run typecheck

e2e: ## Run Cypress e2e (requires stack running)
	npm run test:e2e

migrate: ## Show which migrations have been applied (the server applies them on boot)
	@echo "db/init.sql and db/migrations/*.sql are applied by runMigrations() when"
	@echo "the server starts, tracked in schema_migrations. Nothing to push."
	docker compose exec -T postgres psql -U minishift -d minishift \
		-c "SELECT name, applied_at FROM schema_migrations ORDER BY name;"

clean: ## Remove build artifacts and containers
	docker compose down -v --remove-orphans || true
	rm -rf server/dist client/build
	find . -type d -name node_modules -prune -o -type d -name coverage -print -exec rm -rf {} + 2>/dev/null || true

ci-local: ## Run everything CI runs, locally
	npm run lint
	npm run check-format
	npm run typecheck
	npm --prefix server test
	cd server/microservices/python-autoscheduler && python -m unittest test_scheduler.py -v