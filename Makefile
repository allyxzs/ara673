.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara673 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara673 demo

grafico:
	./bin/ara673 grafico > assets/grafico.svg

serve:
	./bin/ara673 serve

assets:
	python3 tools/gerar_assets.py

check: test
	./bin/ara673 grafico > /tmp/ara673-grafico-check.svg
	diff assets/grafico.svg /tmp/ara673-grafico-check.svg
	./bin/ara673 demo > /dev/null
	./bin/ara673 recalcular exemplo/planilha.json > /dev/null

clean:
	rm -rf node_modules dist
