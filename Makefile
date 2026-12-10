.PHONY: data check test extract build dev

data:
	python etl/build.py
	python etl/simples.py
	python etl/d2.py
	python etl/d3.py
	python etl/d4.py
	python etl/d5.py

test:
	python -m unittest discover -s tests

extract: test
	python etl/extrair_mal.py

check:
	node scripts/validate-palette.mjs

build: check
	npm run build

dev: check
	npm run dev
