.PHONY: data build dev

# Refaz src/data a partir do CSV do Kaggle (veja o README)
data:
	python etl/build.py
	python etl/simples.py
	python etl/d2.py
	python etl/d3.py
	python etl/d4.py
	python etl/d5.py

build:
	npm run build

dev:
	npm run dev
