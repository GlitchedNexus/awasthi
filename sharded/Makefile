.PHONY: server-install server-format server-lint server-typecheck server-test server-check \
	server-dev server-run server-migrate db-up db-down db-logs db-shell db-reset

SERVER := apps/server

# Variables given here are passed through, e.g. `make db-up POSTGRES_PORT=5433`.
server-install server-format server-lint server-typecheck server-test server-check \
server-dev server-run server-migrate:
	$(MAKE) -C $(SERVER) $(patsubst server-%,%,$@)

db-up db-down db-logs db-shell db-reset:
	$(MAKE) -C $(SERVER) $@
