---
title: Como Jogar Cascata
description: Regras, fórmula de pontuação, gravidade e dicas para Cascata.
---

## Objetivo

Elimine grupos conectados de peças iguais no tabuleiro para alcançar a maior pontuação possível. Limpe todas as peças para ganhar o bônus de **+1.000 pontos (Limpeza Perfeita)**!

## Regras e Controles

1. **Selecionar um grupo (1º toque/clique):** Clique ou toque em qualquer peça conectada ortogonalmente (cima, baixo, esquerda ou direita) a pelo menos outra peça da mesma cor. O grupo inteiro será destacado com a prévia de pontos.
2. **Remover o grupo (2º toque/clique):** Clique ou toque novamente no grupo destacado para remover todas as peças. Tocar em outro grupo válido muda a seleção; peças isoladas não podem ser selecionadas.
3. **Gravidade e deslocamento de colunas:** As peças acima dos espaços vazios caem verticalmente. Quando uma coluna inteira fica vazia, todas as colunas à direita se deslocam para a esquerda.
4. **Fim da rodada:** Quando não houver mais grupos de 2 ou mais peças iguais, a partida termina e as peças isoladas restantes são destacadas.

## Fórmula de Pontuação

- **Pontos por grupo:** `(peças - 2)²`
  - 2 peças = `0 pts`
  - 3 peças = `1 pt`
  - 5 peças = `9 pts`
  - 10 peças = `64 pts` (Mega jogada!)
- **Bônus de Limpeza Perfeita:** `+1.000 pts` ao deixar 0 peças no tabuleiro.

## Níveis de Dificuldade

- **Iniciante:** 25 peças, 3 cores (aquecimento rápido)
- **Fácil:** 50 peças, 3 cores (cadeias relaxantes)
- **Normal:** 150 peças, 3 cores (clássico de 3 cores)
- **Difícil:** 150 peças, 4 cores (equilíbrio estratégico)
- **Especialista:** 300 peças, 4 cores (tabuleiro maratona)
- **Mestre:** 150 peças, 5 cores (tabuleiro tático de 5 cores)
- **Caos:** 300 peças, 5 cores (maratona definitiva de 5 cores)
- **Ultra:** 300 peças, 6 cores e 6 formas (desafio grão-mestre)

## Modificadores Opcionais

Ative modificadores opcionais em Configurações antes de iniciar um novo tabuleiro:

- **Blocos de pedra:** Peças indestrutíveis que criam prateleiras de gravidade e dividem o deslocamento horizontal das colunas. Pedras não impedem a Limpeza Perfeita.
- **Peças congeladas:** Peças coloridas envoltas em gelo. Elimine um grupo ortogonalmente adjacente para descongelá-las.
- **Curingas prisma:** Peças arco-íris raras que conectam *quaisquer* grupos adjacentes, permitindo cadeias gigantes de `(n - 2)²`.

## Atalhos de Teclado

- **Setas:** Navegar pela grade
- **Enter / Espaço:** Selecionar e, ao pressionar novamente, remover o grupo
- **Esc:** Limpar seleção
- **Ctrl/Cmd + Z:** Desfazer jogada
- **Ctrl/Cmd + Shift + Z:** Refazer jogada
- **P:** Pausar / Continuar
