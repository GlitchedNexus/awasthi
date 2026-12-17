.PHONY: server-install server-format server-lint server-typecheck server-test server-check \
	server-dev server-run server-migrate db-up db-down db-logs db-shell db-reset \
	web-install web-format web-check web-test web-coverage web-dev web-build web-start

SERVER := apps/server
WEB := apps/web

# Variables given here are passed through, e.g. `make db-up POSTGRES_PORT=5433`.
server-install server-format server-lint server-typecheck server-test server-check \
server-dev server-run server-migrate:
	$(MAKE) -C $(SERVER) $(patsubst server-%,%,$@)

db-up db-down db-logs db-shell db-reset:
	$(MAKE) -C $(SERVER) $@

# The web app uses Vite+ (`vp`) directly; these only save a `cd`.
web-install:
	cd $(WEB) && vp install
web-format:
	cd $(WEB) && vp check --fix
web-check:
	cd $(WEB) && vp check && vp test
web-test:
	cd $(WEB) && vp test
web-coverage:
	cd $(WEB) && vp test run --coverage
web-dev:
	cd $(WEB) && vp run dev
web-build:
	cd $(WEB) && vp run build
web-start:
	cd $(WEB) && vp run start
