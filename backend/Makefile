.PHONY: dev lint fmt typecheck test

dev:
	uvicorn app.main:app --reload --port 8000

lint:
	ruff check app tests

fmt:
	ruff format app tests
	ruff check --fix app tests

typecheck:
	mypy app

test:
	pytest
