import type { MedalsTranslationContract } from '../../schemas/medals.schema.js';

export const ptMedals = {
	showcase: {
		title: 'Galeria de Medalhas',
		description: 'Acompanhe seus troféus, conquistas pessoais e progresso nos jogos.',
		trophiesSummary: 'Coleção de Troféus',
		allGames: 'Todos os Jogos',
		games: {
			sudoku: 'Sudoku',
			nonogram: 'Nonograma',
			minesweeper: 'Campo Minado',
			'star-battle': 'Batalha de Estrelas',
			queens: 'Batalha de Estrelas',
			tracks: 'Tracks',
			'liquid-sort': 'Sort Líquido',
			bridges: 'Pontes',
			anagram: 'Anagram Scramble',
			tents: 'Tendas',
			untangle: 'Desembaraçar',
			net: 'Net',
			'color-flood': 'Maré de cores',
			'dice-bingo': 'Bingo de Dados',
			futoshiki: 'Futoshiki',
		},
		status: {
			unlocked: 'Desbloqueado',
			locked: 'Bloqueado',
			unlockedOn: 'Desbloqueado em {{date}}',
			progress: 'Progresso: {{current}} / {{target}} ({{percent}}%)',
		},
		tiers: {
			gold: 'Ouro',
			silver: 'Prata',
			bronze: 'Bronze',
		},
		empty: 'Nenhuma medalha encontrada para este filtro.',
		widget: {
			bannerTitle: 'Sua Coleção de Troféus',
			guestTitle: 'Galeria de Medalhas',
			guestDescription:
				'Conquiste marcos nos enigmas, acompanhe seu progresso e ganhe troféus em todos os jogos.',
			viewShowcase: 'Ver Galeria',
		},
	},
	sudoku: {
		first_victory: {
			title: 'Primeira Vitória',
			desc: 'Vença sua primeira partida de Sudoku em qualquer dificuldade.',
		},
		streak: {
			title: 'Sequência Vitoriosa',
			desc: 'Alcance vitórias consecutivas: Bronze com 3, Prata com 5 e Ouro com 10 partidas.',
		},
		campaign_foundations: {
			title: 'Campanha Fundamentos',
			desc: 'Domine quebra-cabeças selecionados: Bronze para todos os 6 Fáceis, Prata para os 6 Médios, Ouro para os 12 sem usar dicas.',
		},
		campaign_gauntlet: {
			title: 'Campanha Desafio Supremo',
			desc: 'Supere quebra-cabeças avançados: Bronze para 3 Difíceis, Prata para todos os 6 Difíceis, Ouro para todos os 6 Muito Difíceis.',
		},
		speed_demon: {
			title: 'Velocista',
			desc: 'Resolva um Sudoku em menos de 3 minutos na dificuldade Média ou superior.',
		},
		flawless_logic: {
			title: 'Lógica Impecável',
			desc: 'Complete um Sudoku na dificuldade Difícil ou superior sem erros e sem dicas.',
		},
		beyond_mortal: {
			title: 'Além dos Mortais',
			desc: 'Resolva um quebra-cabeça na dificuldade Insano ou Desumano.',
		},
		living_on_edge: {
			title: 'No Limite',
			desc: 'Vença uma partida com exatamente 2 erros cometidos.',
		},
		participation: {
			title: 'Medalha de Participação',
			desc: 'Resolva qualquer quebra-cabeça em qualquer dificuldade. Você conseguiu!',
		},
		analysis_paralysis: {
			title: 'Paralisia por Análise',
			desc: 'Passe mais de 20 minutos resolvendo um Fácil. Pensar duas vezes antes de agir.',
		},
		are_you_sure: {
			title: 'Tem Certeza Disso?',
			desc: 'Desfaça jogadas 10 vezes consecutivas na mesma partida.',
		},
		living_on_prayer: {
			title: 'Por um Triz',
			desc: 'Cometa dois erros no primeiro minuto e ainda saia vitorioso.',
		},
		pencil_pusher: {
			title: 'Mestre do Lápis',
			desc: 'Anote 60 notas candidatas antes de colocar o seu primeiro número confirmado.',
		},
		surgical_precision: {
			title: 'Precisão Cirúrgica',
			desc: 'Resolva um tabuleiro Difícil ou superior sem notas, sem dicas e sem erros.',
		},
		insomnia: {
			title: 'Especial da Insônia',
			desc: 'Complete um quebra-cabeça entre as 2h00 e as 4h00 da madrugada.',
		},
	},
	nonogram: {
		first_brushstroke: {
			title: 'Primeira Pincelada',
			desc: 'Resolva seu primeiro quebra-cabeça de imagem.',
		},
		gallery: {
			title: 'A Galeria',
			desc: 'Complete quebra-cabeças selecionados nas coleções Fácil, Médio e Difícil.',
		},
		artist: {
			title: 'Artista dos Pixels',
			desc: 'Resolva quebra-cabeças e preencha sua galeria para sempre.',
		},
		streak: {
			title: 'Linha Contínua',
			desc: 'Construa sequências de vitórias consecutivas sem ser eliminado.',
		},
		speed_easy: {
			title: 'Desenhista Veloz',
			desc: 'Resolva um tabuleiro 5x5 em menos de 20 segundos.',
		},
		speed_hard: {
			title: 'Grande Muralista',
			desc: 'Resolva um tabuleiro 15x15 em menos de 3 minutos.',
		},
		direct_painter: {
			title: 'Pintor Direto',
			desc: 'Complete uma imagem 10x10 ou 15x15 sem marcar uma única cruz.',
		},
		flawless_canvas: {
			title: 'Tela Impecável',
			desc: 'Complete um tabuleiro 15x15 com zero erros e zero dicas.',
		},
		college_try: {
			title: 'Tentativa Válida',
			desc: 'Sofra sua primeira eliminação. Todo artista faz rascunhos.',
		},
		speedrun_ruin: {
			title: 'Corrida para a Ruína',
			desc: 'Seja eliminado em menos de 15 segundos.',
		},
		abstract: {
			title: 'Expressionismo Abstrato',
			desc: 'Preencha mais de três quartos do tabuleiro antes de perder.',
		},
		playing_safe: {
			title: 'Jogando com Cautela',
			desc: 'Marque 15 cruzes antes de preencher um único pixel.',
		},
		indecisive: {
			title: 'Pintor Indeciso',
			desc: 'Mude de ideia na mesma célula cinco vezes em uma rodada.',
		},
	},
	minesweeper: {
		clearance_initiated: {
			title: 'Desminagem Iniciada',
			desc: 'Vença seu primeiro jogo de Campo Minado.',
		},
		veteran: {
			title: 'Veterano do Campo Minado',
			desc: 'Acumule vitórias no total: Bronze com 5, Prata com 25 e Ouro com 100 jogos.',
		},
		tour: {
			title: 'Turnê do Campo Minado',
			desc: 'Supere campos maiores e mais difíceis: Bronze em Pequeno+, Prata em Grande (Difícil+), Ouro em Extra Grande (Especialista).',
		},
		streak: {
			title: 'Sequência de Desarme',
			desc: 'Alcance vitórias consecutivas: Bronze com 3, Prata com 5 (Médio+) e Ouro com 10 (Médio+).',
		},
		flagless: {
			title: 'Olha mãe, sem bandeiras!',
			desc: 'Vença uma partida no Médio, Grande ou Extra Grande sem posicionar nenhuma bandeira.',
		},
		speed_small: {
			title: 'Varredura Relâmpago',
			desc: 'Limpe um campo Pequeno no Médio em 15 segundos ou menos.',
		},
		expert_gold: {
			title: 'Demolidor Supremo',
			desc: 'Limpe um campo Extra Grande no Especialista em 90 segundos ou menos.',
		},
		college_try: {
			title: 'Valeu a Tentativa',
			desc: 'Pise em uma mina e sofra sua primeira derrota. O que vale é a intenção!',
		},
		speedrun_failure: {
			title: 'Primeiro passo em falso',
			desc: 'Detone uma mina em até 3 segundos de jogo.',
		},
		chord_master: {
			title: 'Mestre dos Acordes',
			desc: 'Vença uma partida usando pelo menos 15 ações de acorde.',
		},
		the_ocho: {
			title: 'O Oito Mítico',
			desc: 'Revele uma casa com o número 8 e conclua a desminagem do tabuleiro.',
		},
		mine_magnet: {
			title: 'Ímã de Minas',
			desc: 'Pise em uma mina em 5 jogos seguidos. Que tal uma pausa de cinco minutos?',
		},
		great_cascade: {
			title: 'A Grande Cascata',
			desc: 'Desencadeie uma reação em cadeia que libere 20 ou mais casas com um único clique.',
		},
		flag_hoarder: {
			title: 'Acumulador de Bandeiras',
			desc: 'Posicione bandeiras em 150% do total real de minas. Pelo seguro morreu o bicho!',
		},
		marathon: {
			title: 'Mãos Firmes',
			desc: 'Total histórico de casas seguras limpas em todos os campos minados.',
		},
		corner_to_corner: {
			title: 'De Canto a Canto',
			desc: 'Abra os quatro cantos em seus primeiros quatro movimentos em um tabuleiro grande e vença.',
		},
		bomb_technician: {
			title: 'Técnico Antibombas',
			desc: 'Limpe um campo minado Extra Grande no nível Especialista sem nenhuma bandeira fora do lugar.',
		},
		first_clear: {
			title: 'Liberação Iniciada',
			desc: 'Vença sua primeira partida de Campo Minado.',
		},
		demolition_expert: {
			title: 'Especialista em Demolição',
			desc: 'Limpe um campo minado no nível Especialista.',
		},
	},
	'star-battle': {
		royal_placement: {
			title: 'Colocação Real',
			desc: 'Posicione sua primeira estrela.',
		},
		reign_supreme: {
			title: 'Reinado Supremo',
			desc: 'Construa uma dinastia ao longo da sua carreira de desafios.',
		},
		coronation_tour: {
			title: 'Tour de Coroação',
			desc: 'Resolva campanhas selecionadas em todos os tamanhos de reino.',
		},
		succession_streak: {
			title: 'Sucessão Real',
			desc: 'Mantenha sequências invictas de vitórias em reinos desafiadores.',
		},
		speed_easy: {
			title: 'Coroação Relâmpago',
			desc: 'Resolva um reino 6x6 em menos de 20 segundos.',
		},
		speed_expert: {
			title: 'Grande Soberano',
			desc: 'Resolva um reino Especialista 12x12 em menos de 2 minutos.',
		},
		blind_faith: {
			title: 'Fé Cega',
			desc: 'Conclua um tabuleiro 8x8 ou maior sem posicionar uma única marcação X.',
		},
		coup_detat: {
			title: 'Golpe de Estado',
			desc: 'Posicione todas as estrelas com precisão absoluta, sem nenhum conflito ou remoção.',
		},
		college_try: {
			title: 'Valeu a Tentativa',
			desc: 'Sofra a sua primeira derrota na corte real.',
		},
		civil_war: {
			title: 'Guerra Civil',
			desc: 'Posicione duas estrelas que se ameaçam mutuamente.',
		},
		abdication: {
			title: 'Abdicação',
			desc: 'Renda-se em um reino após posicionar mais da metade das estrelas.',
		},
		paranoid_monarch: {
			title: 'Monarca Paranoico',
			desc: 'Preencha mais de 80% do reino com marcas X antes de posicionar sua primeira estrela.',
		},
		royal_indecision: {
			title: 'Indecisão Real',
			desc: 'Posicione e remova uma estrela do mesmo quadrado quatro vezes.',
		},
		first_win: {
			title: 'Posição Real',
			desc: 'Resolva seu primeiro tabuleiro de Batalha de Estrelas.',
		},
		reign: {
			title: 'Reinado Supremo',
			desc: 'Resolva 15 tabuleiros de Batalha de Estrelas.',
		},
	},
	queens: {
		royal_placement: {
			title: 'Colocação Real',
			desc: 'Coroe o seu primeiro reino.',
		},
		reign_supreme: {
			title: 'Reinado Supremo',
			desc: 'Construa uma dinastia ao longo da sua carreira de desafios.',
		},
		coronation_tour: {
			title: 'Tour de Coroação',
			desc: 'Resolva campanhas selecionadas em todos os tamanhos de reino.',
		},
		succession_streak: {
			title: 'Sucessão Real',
			desc: 'Mantenha sequências invictas de vitórias em reinos desafiadores.',
		},
		speed_easy: {
			title: 'Coroação Relâmpago',
			desc: 'Resolva um reino 6x6 em menos de 20 segundos.',
		},
		speed_expert: {
			title: 'Grande Soberano',
			desc: 'Resolva um reino Especialista 12x12 em menos de 2 minutos.',
		},
		blind_faith: {
			title: 'Fé Cega',
			desc: 'Conclua um tabuleiro 8x8 ou maior sem posicionar uma única marcação X.',
		},
		coup_detat: {
			title: 'Golpe de Estado',
			desc: 'Posicione todas as coroas com precisão absoluta, sem nenhum conflito ou remoção.',
		},
		college_try: {
			title: 'Valeu a Tentativa',
			desc: 'Sofra a sua primeira derrota na corte real.',
		},
		civil_war: {
			title: 'Guerra Civil',
			desc: 'Posicione duas rainhas que se ameaçam mutuamente.',
		},
		abdication: {
			title: 'Abdicação',
			desc: 'Renda-se em um reino após posicionar mais da metade das coroas reais.',
		},
		paranoid_monarch: {
			title: 'Monarca Paranoico',
			desc: 'Preencha mais de 80% do reino com marcas X antes de posicionar sua primeira coroa.',
		},
		royal_indecision: {
			title: 'Indecisão Real',
			desc: 'Posicione e remova uma coroa do mesmo quadrado quatro vezes.',
		},
		first_win: {
			title: 'Posição Real',
			desc: 'Resolva seu primeiro tabuleiro de Queens.',
		},
		reign: {
			title: 'Reinado Supremo',
			desc: 'Resolva 15 tabuleiros de Queens.',
		},
	},
	'liquid-sort': {
		chemist_ladder: {
			title: 'Técnico de Laboratório',
			desc: 'Resolva suportes de tubos ao longo da sua carreira (5 / 25 / 100).',
		},
		perfect_ladder: {
			title: 'Químico de Precisão',
			desc: 'Vença quebra-cabeças sem usar desfazer (3 / 10 / 25).',
		},
		first_sort: {
			title: 'Primeira Reação',
			desc: 'Resolva o seu primeiro quebra-cabeça.',
		},
		medium_clear: {
			title: 'Química Intermediária',
			desc: 'Complete 5 quebra-cabeças no nível Médio.',
		},
		hard_clear: {
			title: 'Cromatografia',
			desc: 'Complete 5 quebra-cabeças no nível Difícil.',
		},
		expert_clear: {
			title: 'Grande Alquimista',
			desc: 'Complete o seu primeiro quebra-cabeça no nível Especialista.',
		},
		master_suite: {
			title: 'Mestre dos Elementos',
			desc: 'Conclua pelo menos um quebra-cabeça em todos os 4 níveis de dificuldade.',
		},
		speed_pourer: {
			title: 'Despejo Relâmpago',
			desc: 'Resolva qualquer quebra-cabeça em menos de 45 segundos.',
		},
		blitz_chemist: {
			title: 'Titulação Rápida',
			desc: 'Resolva um quebra-cabeça Médio em menos de 30 segundos.',
		},
		expert_speed: {
			title: 'Velocidade Calculada',
			desc: 'Resolva um quebra-cabeça Difícil em menos de 60 segundos.',
		},
		par_perfection: {
			title: 'Zero Desperdício',
			desc: 'Complete um quebra-cabeça Médio ou Difícil no Par ou abaixo dele.',
		},
		theoretical_limit: {
			title: 'Limite Teórico',
			desc: 'Complete um quebra-cabeça Especialista em 34 jogadas ou menos.',
		},
		flawless: {
			title: 'Mãos Limpas',
			desc: 'Resolva qualquer quebra-cabeça sem usar Desfazer ou Dicas.',
		},
		comeback_kid: {
			title: 'Recuperação Química',
			desc: 'Vença um quebra-cabeça após usar 6+ ações de desfazer sem reiniciar.',
		},
		color_cascade: {
			title: 'Síntese Arco-Íris',
			desc: 'Complete 4 tubos de cor única em jogadas consecutivas.',
		},
		single_buffer: {
			title: 'Margens Estreitas',
			desc: 'Vença um quebra-cabeça utilizando apenas 1 tubo vazio como reserva.',
		},
	},
	tracks: {
		first_departure: {
			title: 'Primeira Partida',
			desc: 'Construa sua primeira ferrovia funcional.',
		},
		transcontinental: {
			title: 'Transcontinental',
			desc: 'Construa linhas ferroviárias ao longo da sua carreira.',
		},
		grand_line: {
			title: 'Grand Line',
			desc: 'Conclua redes ferroviárias selecionadas em todas as dificuldades.',
		},
		express_service: {
			title: 'Serviço Expresso',
			desc: 'Mantenha séries ininterruptas de entregas pontuais.',
		},
		bullet_train: {
			title: 'Trem-Bala',
			desc: 'Construa uma ferrovia 6x6 em menos de 30 segundos.',
		},
		trans_siberian: {
			title: 'Expresso Transiberiano',
			desc: 'Conecte uma rota de Especialista 10x10 em menos de 3 minutos.',
		},
		direct_line: {
			title: 'Linha Direta',
			desc: 'Complete um tabuleiro 8x8 ou maior sem posicionar nenhum marcador.',
		},
		smooth_rail: {
			title: 'Trilho Suave',
			desc: 'Complete um tabuleiro Difícil ou Especialista sem apagar uma única peça de trilho.',
		},
		college_try: {
			title: 'Valeu a Tentativa',
			desc: 'Sofra sua primeira desistência ferroviária.',
		},
		derailment: {
			title: 'Descarrilamento',
			desc: 'Leve um trilho diretamente contra uma parede de pedra.',
		},
		infinite_loop: {
			title: 'Loop Infinito',
			desc: 'Construa um trilho que apenas anda em círculos.',
		},
		wrong_way: {
			title: 'Sentido Contrário',
			desc: 'Construa sua rota começando de trás para frente a partir do portão de saída.',
		},
		signal_failure: {
			title: 'Falha de Sinal',
			desc: 'Ultrapasse a quantidade permitida de trilhos em três linhas ou colunas simultaneamente.',
		},
		indecisive_conductor: {
			title: 'Maquinista Indeciso',
			desc: 'Reoriente o trilho no mesmo quadrado cinco vezes.',
		},
	},
	bridges: {
		first_span: {
			title: 'Primeiro Vão',
			desc: 'Conecte sua primeiríssima rede de ilhas.',
		},
		archipelago: {
			title: 'Arquiteto do Arquipélago',
			desc: 'Conclua redes de pontes com curadoria em todos os tamanhos de grade.',
		},
		builder: {
			title: 'Mestre Construtor',
			desc: 'Construa pontes e conecte ilhas ao longo da sua carreira.',
		},
		streak: {
			title: 'Trânsito Ininterrupto',
			desc: 'Resolva tabuleiros consecutivos sem perder uma rota.',
		},
		speed_beginner: {
			title: 'Trânsito Rápido',
			desc: 'Conecte uma grade Iniciante 6x6 em menos de 20 segundos.',
		},
		speed_expert: {
			title: 'Mestre da Engenharia Civil',
			desc: 'Resolva uma grade Especialista 18x18 em menos de 4 minutos.',
		},
		flawless_network: {
			title: 'Rede Impecável',
			desc: 'Conclua um tabuleiro Difícil ou Especialista sem demolir uma única ponte.',
		},
		double_trouble: {
			title: 'Problema em Dobro',
			desc: 'Coloque todas as pontes duplas antes de desenhar qualquer vão simples.',
		},
		college_try: {
			title: 'Valeu a Tentativa',
			desc: 'Sofra sua primeira linha de trânsito fracassada.',
		},
		bridge_to_nowhere: {
			title: 'Ponte para Lugar Nenhum',
			desc: 'Construa um circuito isolado que deixe o continente ilhado.',
		},
		traffic_jam: {
			title: 'Engarrafamento',
			desc: 'Tente desenhar pontes que se cruzam cinco vezes no mesmo jogo.',
		},
		indecisive_engineer: {
			title: 'Engenheiro Indeciso',
			desc: 'Alterne a conexão entre duas ilhas seis vezes seguidas.',
		},
		speedrun_collapse: {
			title: 'Colapso Relâmpago',
			desc: 'Abandone ou colapse um projeto de pontes em menos de 10 segundos.',
		},
	},
	anagram: {
		first_word: {
			title: 'First Word',
			desc: 'Find your very first word.',
		},
		full_rack: {
			title: 'Full Rack',
			desc: 'Use every tile in the rack to form a single word.',
		},
		speed_demon: {
			title: 'Speed Demon',
			desc: 'Win a timed round with at least 60 seconds left on the clock.',
		},
		perfectionist: {
			title: 'Perfectionist',
			desc: 'Find every single word in a round.',
		},
		round_champion: {
			title: 'Round Champion',
			desc: 'Win rounds across your anagram career.',
		},
		wordsmith: {
			title: 'Wordsmith',
			desc: 'Find words across all of your rounds.',
		},
		expert_scholar: {
			title: 'Expert Scholar',
			desc: 'Win rounds on Expert difficulty.',
		},
		hold_my_tiles: {
			title: 'Hold My Tiles',
			desc: 'Shuffle the rack 20 times in a single round.',
		},
		scrambled_egg: {
			title: 'Scrambled Egg',
			desc: 'Shuffle the rack three times within two seconds.',
		},
		cat_person: {
			title: 'Cat Person',
			desc: 'Find a word and its anagram partner in the same round, like "act" and "cat".',
		},
		silent_treatment: {
			title: 'Silent Treatment',
			desc: 'Win a Zen round without using Backspace or Escape.',
		},
		surrender_monkey: {
			title: 'Surrender Monkey',
			desc: 'Reveal the answers within 5 seconds of starting a round.',
		},
		last_second_hero: {
			title: 'Last-Second Hero',
			desc: 'Find the full-length word with one second or less on the clock.',
		},
		typo_tornado: {
			title: 'Typo Tornado',
			desc: 'Submit 10 invalid guesses in a single round.',
		},
		deja_vu: {
			title: 'Déjà Vu',
			desc: 'Submit an already-found word three times in one round.',
		},
		tiny_dictionary: {
			title: 'Tiny Dictionary',
			desc: 'Win an Easy round using only three-letter words plus the full-length word.',
		},
		sleeping_beauty: {
			title: 'Sleeping Beauty',
			desc: 'Pause a round for over 10 minutes, then still win it.',
		},
		polyglot_apprentice: {
			title: 'Aprendiz Poliglota',
			desc: 'Resolva pelo menos um desafio em dois idiomas diferentes.',
		},
		polyglot_trio: {
			title: 'Trio Linguístico',
			desc: 'Resolva pelo menos um desafio em inglês, alemão e português.',
		},
		tower_of_babel: {
			title: 'Torre de Babel',
			desc: 'Resolva desafios em vocabulários secundários.',
		},
		polyglot_expert: {
			title: 'Mestre Interlinguístico',
			desc: 'Conclua um desafio Especialista em dois idiomas diferentes.',
		},
	},
	tents: {
		first_pitch: {
			title: 'Primeiro Acampamento',
			desc: 'Arme sua primeira barraca na floresta.',
		},
		pristine_pitch: {
			title: 'Acampamento Impecável',
			desc: 'Complete um quebra-cabeça Médio, Difícil ou Especialista sem nenhum erro.',
		},
		speed_camper: {
			title: 'Campista Veloz',
			desc: 'Complete um acampamento Difícil ou Especialista em 2 minutos ou menos.',
		},
		minimalist: {
			title: 'Minimalista da Natureza',
			desc: 'Complete um quebra-cabeça sem colocar nenhuma peça de grama.',
		},
		master_camper: {
			title: 'Mestre Campista',
			desc: 'Acumule vitórias de acampamento ao longo da sua carreira.',
		},
		expedition_tour: {
			title: 'Turnê de Expedição',
			desc: 'Domine acampamentos selecionados em todas as dificuldades da trilha.',
		},
		survivalist_streak: {
			title: 'Sequência de Sobrevivência',
			desc: 'Mantenha uma sequência ininterrupta de vitórias na selva.',
		},
		grand_outfitter: {
			title: 'Grande Fornecedor',
			desc: 'Arme barracas ao lado de árvores ao longo de sua jornada de acampamento.',
		},
		glamping: {
			title: 'Glamping',
			desc: 'Preencha todas as linhas e colunas satisfeitas com grama usando a grama automática.',
		},
		bear_encounter: {
			title: 'Encontro com o Urso',
			desc: 'Sobreviva e vença após cometer três ou mais erros de barracas adjacentes simultaneamente.',
		},
		iron_will: {
			title: 'Vontade de Ferro',
			desc: 'Conquiste um acampamento Especialista com todas as dicas e destaques de erros desativados.',
		},
		quick_pitch: {
			title: 'Montagem Rápida',
			desc: 'Arme três barracas nos primeiros seis segundos após chegar ao acampamento.',
		},
	},
	untangle: {
		first_win: {
			title: 'Primeiro Nó Desfeito',
			desc: 'Desembarace seu primeiro grafo em qualquer dificuldade.',
		},
		wins: {
			title: 'Mestre do Desembaraço',
			desc: 'Resolva grafos emaranhados ao longo de sua carreira (5 / 25 / 100).',
		},
		hard_wins: {
			title: 'Solucionador Górdio',
			desc: 'Desembarace redes complexas na dificuldade Difícil (3 / 15 / 50).',
		},
		streak: {
			title: 'Sequência Sem Nós',
			desc: 'Mantenha vitórias consecutivas sem interrupção (3 / 7 / 15).',
		},
		speed_demon: {
			title: 'Demônio da Velocidade',
			desc: 'Desembarace um quebra-cabeça Médio ou Difícil em 45 segundos ou menos.',
		},
		no_undo: {
			title: 'Sem Hesitação',
			desc: 'Complete um quebra-cabeça Difícil sem usar Desfazer.',
		},
		big_unravel: {
			title: 'O Grande Desenlace',
			desc: 'Elimine 5 ou mais cruzamentos de arestas em um único movimento.',
		},
		fewest_moves: {
			title: 'Cirurgião Topológico',
			desc: 'Resolva Médio ou Difícil em no máximo tantos movimentos quanto o número de vértices.',
		},
		worse_before_better: {
			title: 'Pior Antes de Melhorar',
			desc: 'Duplique os cruzamentos iniciais antes de resolver o puzzle com sucesso.',
		},
		flawless_descent: {
			title: 'Descida Impecável',
			desc: 'Resolva um puzzle onde cada movimento diminui estritamente os cruzamentos.',
		},
	},
	net: {
		first_online: {
			title: 'Primeiro Pacote Roteado',
			desc: 'Conecte todos os terminais ao servidor central em qualquer dificuldade.',
		},
		network_architect: {
			title: 'Arquiteto de Redes',
			desc: 'Energize redes completas ao longo da sua carreira (5 / 25 / 100).',
		},
		backbone_engineer: {
			title: 'Engenheiro de Backbone',
			desc: 'Conecte redes complexas na dificuldade Difícil ou Especialista (3 / 15 / 50).',
		},
		speedy_packet: {
			title: 'Ping Ultrarrápido',
			desc: 'Conecte uma rede Fácil completamente em menos de 30 segundos.',
		},
		hyperscale: {
			title: 'Infraestrutura Hyperscale',
			desc: 'Roteie uma grade Difícil ou Especialista em menos de 3 minutos.',
		},
		packet_perfection: {
			title: 'Transmissão Perfeita',
			desc: 'Complete uma rede Média, Difícil ou Especialista sem usar Desfazer.',
		},
		hotline_streak: {
			title: 'Campeão de Uptime',
			desc: 'Mantenha uma sequência de 3 quebra-cabeças vencidos consecutivamente.',
		},
		zero_waste: {
			title: 'Zero Desperdício',
			desc: 'Conclua Médio, Difícil ou Especialista sem girar nenhuma peça mais de 3 vezes.',
		},
		spinning_wheels: {
			title: 'Rodando em Círculos',
			desc: 'Gire uma única peça 12 vezes consecutivas em uma rodada ativa.',
		},
		total_blackout: {
			title: 'Apagão Total',
			desc: 'Deixe zero cabos ou terminais energizados a partir do servidor central.',
		},
		sudden_surge: {
			title: 'Surto Repentino',
			desc: 'Vença com uma rotação final que conecte pelo menos 35% da grade de uma vez.',
		},
	},
	'color-flood': {
		first_win: {
			title: 'Primeira Inundação',
			desc: 'Inunde seu primeiro tabuleiro com uma única cor.',
		},
		veteran: {
			title: 'Veterano de Inundação',
			desc: 'Vença vários jogos de Maré de cores: Bronze aos 5, Prata aos 25 e Ouro aos 50 jogos.',
		},
		wire_to_wire: {
			title: 'No Limite',
			desc: 'Vença exatamente no último movimento permitido.',
		},
		clean_sweep: {
			title: 'Varredura Limpa',
			desc: 'Vença um jogo com 5 ou mais movimentos de sobra.',
		},
		no_regrets: {
			title: 'Sem Arrependimentos',
			desc: 'Complete uma partida sem usar a função desfazer.',
		},
		corner_to_corner: {
			title: 'De Canto a Canto',
			desc: 'Alcance a célula inferior direita em 8 movimentos ou menos.',
		},
		giant_leap: {
			title: 'Salto Gigante',
			desc: 'Inunde 25% ou mais do tabuleiro em um único movimento.',
		},
		prism_master: {
			title: 'Mestre do Prisma',
			desc: 'Vença partidas terminando em cada uma das 6 cores da paleta.',
		},
		tsunami: {
			title: 'Tsunami',
			desc: 'Inunde 40% ou mais do tabuleiro inteiro em uma única jogada.',
		},
		grand_tour: {
			title: 'Grand Tour',
			desc: 'Vença pelo menos uma partida em cada nível de dificuldade (Iniciante, Fácil, Médio, Difícil).',
		},
		the_deluge: {
			title: 'O Dilúvio',
			desc: 'Células inundadas acumuladas em todos os jogos: Bronze em 1.000, Prata em 5.000 e Ouro em 15.000 células.',
		},
		symbol_surveyor: {
			title: 'Agrimensor de Símbolos',
			desc: 'Vença um jogo com o modo de símbolos para daltonismo ativado.',
		},
	},
	'dice-bingo': {
		lucky_guess: {
			title: 'Palpite de Sorte',
			desc: 'Alcance o limite de pontuação Bronze em qualquer dificuldade.',
		},
		calculated_chaos: {
			title: 'Caos Calculado',
			desc: 'Alcance o limite de pontuação Prata em qualquer dificuldade.',
		},
		probability_defier: {
			title: 'Desafiador de Probabilidades',
			desc: 'Alcance o limite de pontuação Ouro em qualquer dificuldade.',
		},
		dice_whisperer: {
			title: 'Encantador de Dados',
			desc: 'Alcance o limite máximo de pontuação em qualquer dificuldade.',
		},
		yahtzee_wrong_game: {
			title: 'Jogo Errado, Mas Valeu!',
			desc: 'Faça uma combinação de cinco iguais em qualquer linha, coluna ou diagonal.',
		},
		the_landfill: {
			title: 'O Depósito',
			desc: 'Coloque 3 ou mais somas extremas (2 ou 12) em uma única linha de baixa pontuação.',
		},
		dead_center: {
			title: 'No Centro Exato',
			desc: 'Posicione a soma mais comum (7) exatamente na casa central de um tabuleiro 5×5.',
		},
		diagonally_gifted: {
			title: 'Talento Diagonal',
			desc: 'Termine uma partida com uma pontuação combinada nas diagonais superior à das linhas.',
		},
		against_all_odds: {
			title: 'Contra Todas as Probabilidades',
			desc: 'Complete uma sequência contendo ambas as somas extremas: 2 e 12.',
		},
		the_hoarder: {
			title: 'O Acumulador',
			desc: 'Conclua um tabuleiro completo sem pontuar nenhuma sequência ou full house.',
		},
		clutch_finish: {
			title: 'Final Decisivo',
			desc: 'Complete uma mão de poker de alto valor na sua última jogada da partida.',
		},
		clean_sweep: {
			title: 'Varredura Total',
			desc: 'Conclua uma partida em que todas as linhas, colunas e diagonais marquem pontos.',
		},
	},
	pentominoes: {
		first_fit: {
			title: 'Primeiro Encaixe',
			desc: 'Conclua seu primeiro quebra-cabeça de cobertura exata de Pentaminós.',
		},
		penta_ladder: {
			title: 'Escalador da Escada Penta',
			desc: 'Domine a Escada Penta: Bronze em 3, Prata em 7 e Ouro em todos os 10 retângulos (5×3 a 5×12).',
		},
		silhouette_sculptor: {
			title: 'Escultor de Silhuetas',
			desc: 'Resolva tabuleiros de silhuetas arquitetônicas com vazios internos ou degraus.',
		},
		full_set_master: {
			title: 'Mestre das 60 Células',
			desc: 'Encaixe todos os 12 pentaminós canônicos em uma moldura de 60 células (5×12, 6×10 ou 8×8).',
		},
		spatial_intuitive: {
			title: 'Intuição Espacial',
			desc: 'Conclua qualquer desafio de Pentaminós sem usar dicas ou desfazer.',
		},
		speed_packer: {
			title: 'Empacotador Veloz',
			desc: 'Conclua um tabuleiro Difícil ou Especialista em menos de 3 minutos.',
		},
		grand_architect: {
			title: 'Grande Arquiteto de Poliminós',
			desc: 'Tabuleiros de Pentaminós resolvidos: Bronze aos 5, Prata aos 20 e Ouro aos 50.',
		},
	},
	futoshiki: {
		first_deduction: {
			title: 'Primeira Dedução',
			desc: 'Resolva seu primeiro quebra-cabeça Futoshiki em qualquer tamanho de grade.',
		},
		inequality_solver: {
			title: 'Mestre das Desigualdades',
			desc: 'Quebra-cabeças Futoshiki resolvidos: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		size_mastery: {
			title: 'Domínio da Grade',
			desc: 'Conquiste grades maiores: Bronze em 5×5 Médio, Prata em 6×6 Difícil e Ouro em 7×7 Especialista.',
		},
		pure_logic: {
			title: 'Lógica Pura',
			desc: 'Resolva grades sem dicas e sem erros: Bronze em 1, Prata em 10 e Ouro em 30.',
		},
		speed_thinker: {
			title: 'Dedução Relâmpago',
			desc: 'Conclua uma grade Média (5×5) ou maior em menos de 2 minutos.',
		},
		streak: {
			title: 'Cadeia Ininterrupta',
			desc: 'Mantenha uma sequência de vitórias: Bronze em 3, Prata em 7 e Ouro em 15 vitórias seguidas.',
		},
	},
	codebreaker: {
		first_crack: {
			title: 'Primeiro Código',
			desc: 'Decifre seu primeiro código secreto em qualquer dificuldade.',
		},
		veteran: {
			title: 'Veterano Codebreaker',
			desc: 'Códigos decifrados ao longo da carreira: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		streak: {
			title: 'Sequência Lógica',
			desc: 'Vença rodadas consecutivas de Codebreaker: Bronze em 3, Prata em 7 e Ouro em 15.',
		},
		pure_logic: {
			title: 'Lógica Pura',
			desc: 'Decifre códigos sem usar dicas: Bronze em 3, Prata em 10 e Ouro em 25.',
		},
		sharp_mind: {
			title: 'Mente Afiada',
			desc: 'Decifre um código secreto em 4 tentativas ou menos sem dicas.',
		},
		lightning: {
			title: 'Dedução Relâmpago',
			desc: 'Decifre qualquer código secreto em menos de 60 segundos.',
		},
		master_cracker: {
			title: 'Mestre Decifrador',
			desc: 'Vença uma rodada Difícil (5 pinos, 8 cores) sem usar nenhuma dica.',
		},
	},
	undead: {
		first_sighting: {
			title: 'Primeiro Avistamento',
			desc: 'Resolva o seu primeiro quebra-cabeça Undead em qualquer dificuldade.',
		},
		monster_hunter: {
			title: 'Caçador de Monstros',
			desc: 'Quebra-cabeças Undead resolvidos: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		grid_mastery: {
			title: 'Salão dos Espelhos',
			desc: 'Conquiste grades maiores: Bronze em 5×5 Médio, Prata em 6×6 Difícil e Ouro em 7×7 Especialista.',
		},
		clean_deduction: {
			title: 'Linha de Visão Limpa',
			desc: 'Resolva grades sem conflitos de pista ou limite: Bronze em 1, Prata em 10 e Ouro em 30.',
		},
		swift_tracker: {
			title: 'Rastreador Veloz',
			desc: 'Conclua uma grade Média (5×5) ou maior em 2 minutos ou menos.',
		},
		streak: {
			title: 'Vigília Ininterrupta',
			desc: 'Mantenha uma sequência de vitórias: Bronze em 3, Prata em 7 e Ouro em 15 vitórias seguidas.',
		},
	},
	'color-map': {
		first_atlas: {
			title: 'Primeiro Atlas',
			desc: 'Complete seu primeiro mapa de quatro cores em qualquer dificuldade.',
		},
		cartographer: {
			title: 'Mestre Cartógrafo',
			desc: 'Mapas resolvidos na carreira: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		tier_mastery: {
			title: 'Explorador das Quatro Cores',
			desc: 'Vença nos níveis Médio (Bronze), Difícil (Prata) e Especialista (Ouro).',
		},
		zero_conflict: {
			title: 'Fronteiras Perfeitas',
			desc: 'Resolva mapas sem gerar nenhum conflito de fronteira: Bronze em 1, Prata em 10 e Ouro em 30.',
		},
		swift_mapper: {
			title: 'Cartógrafo Veloz',
			desc: 'Resolva um mapa Médio, Difícil ou Especialista em menos de 2 minutos.',
		},
		streak: {
			title: 'Sequência Cromática',
			desc: 'Resolva mapas consecutivos: Bronze em 3, Prata em 7 e Ouro em 15.',
		},
	},
	cascade: {
		tile_clearer: {
			title: 'Limpador de Peças',
			desc: 'Conclua partidas de Cascata: Bronze em 1, Prata em 10 e Ouro em 50.',
		},
		score_chaser: {
			title: 'Caçador de Pontos',
			desc: 'Alcance uma pontuação alta em uma rodada: Bronze em 1.500, Prata em 3.500 e Ouro em 6.000.',
		},
		chain_reaction: {
			title: 'Reação em Cadeia',
			desc: 'Elimine um grupo enorme em uma jogada: Bronze em 10+, Prata em 20+ e Ouro em 35+ peças.',
		},
		perfect_clear: {
			title: 'Limpeza Perfeita',
			desc: 'Limpe 100% do tabuleiro sem deixar nenhuma peça.',
		},
		five_color_master: {
			title: 'Estrategista das Quatro Cores',
			desc: 'Faça 2.000 pontos ou mais em uma partida Difícil (15×10, 4 cores).',
		},
		no_looking_back: {
			title: 'Sem Olhar Para Trás',
			desc: 'Alcance uma Limpeza Perfeita sem usar Desfazer nenhuma vez.',
		},
	},
	lasers: {
		first_beam: {
			title: 'Primeira Luz',
			desc: 'Ative todos os receptores alvo no seu primeiro puzzle Lasers e Espelhos.',
		},
		optical_engineer: {
			title: 'Engenheiro Óptico',
			desc: 'Resolva puzzles de Lasers e Espelhos na carreira: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		spectrum_master: {
			title: 'Mestre do Espectro',
			desc: 'Domine as grades Médio (Bronze), Difícil (Prata) e Especialista (Ouro).',
		},
		par_precision: {
			title: 'Precisão Par',
			desc: 'Resolva puzzles dentro da meta Par de rotações e sem dicas: Bronze em 1, Prata em 10 e Ouro em 30.',
		},
		pure_optics: {
			title: 'Óptica Pura',
			desc: 'Resolva puzzles sem usar nenhuma dica: Bronze em 3, Prata em 15 e Ouro em 40.',
		},
		light_speed: {
			title: 'Velocidade da Luz',
			desc: 'Resolva uma grade Médio, Difícil ou Especialista em menos de 60 segundos.',
		},
	},
	freecell: {
		first_win: {
			title: 'Primeira Fundação',
			desc: 'Conclua sua primeira distribuição de FreeCell em qualquer dificuldade.',
		},
		victories: {
			title: 'Arquiteto de Cartas',
			desc: 'Vença distribuições de FreeCell: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		streaks: {
			title: 'Sequência Imbatível',
			desc: 'Alcance uma sequência de vitórias consecutivas: Bronze em 3, Prata em 7 e Ouro em 15.',
		},
		speedrun: {
			title: 'Distribuição Veloz',
			desc: 'Vença dentro da meta de tempo: Bronze abaixo de 5 min, Prata abaixo de 3 min e Ouro abaixo de 2 min.',
		},
		flawless: {
			title: 'Visão Pura',
			desc: 'Vença uma distribuição Clássico, Desafio ou Células Justas sem usar Desfazer.',
		},
		minimalist: {
			title: 'Estrategista Minimalista',
			desc: 'Vença uma distribuição de 4 células (Clássico ou Desafio) sem nunca ocupar mais de 2 células livres ao mesmo tempo.',
		},
		tight_master: {
			title: 'Mestre das Células Justas',
			desc: 'Vença uma distribuição no modo Especialista Células Justas (2 células livres).',
		},
	},
	klondike: {
		first_win: {
			title: 'Primeira Vitória no Klondike',
			desc: 'Vença sua primeira distribuição de Klondike em qualquer dificuldade.',
		},
		victories: {
			title: 'Veterano do Klondike',
			desc: 'Vença distribuições de Klondike: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		streaks: {
			title: 'Sequência Dourada',
			desc: 'Alcance uma sequência de vitórias consecutivas: Bronze em 3, Prata em 7 e Ouro em 15.',
		},
		speedrun: {
			title: 'Compra Veloz',
			desc: 'Vença dentro da meta de tempo: Bronze abaixo de 5 min, Prata abaixo de 3 min e Ouro abaixo de 2 min.',
		},
		flawless: {
			title: 'Jogada Impecável',
			desc: 'Vença em Comprar 1 (Clássico), Comprar 3 (Vencível) ou Comprar 3 (Estrito) sem usar Desfazer.',
		},
		draw3_master: {
			title: 'Estrategista de 3 Cartas',
			desc: 'Vença uma distribuição de Klondike no modo Comprar 3 (Difícil ou Especialista).',
		},
		strict_champion: {
			title: 'Campeão das 3 Passagens',
			desc: 'Vença no modo Especialista Comprar 3 (Estrito) dentro do limite de 3 passagens pelo monte.',
		},
	},
	spider: {
		first_win: {
			title: 'Primeira Teia Resolvida',
			desc: 'Vença sua primeira partida de Spider em qualquer dificuldade.',
		},
		victories: {
			title: 'Veterano de Spider',
			desc: 'Vença partidas de Spider: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		streaks: {
			title: 'Sequência de Seda',
			desc: 'Alcance uma sequência de vitórias: Bronze em 3, Prata em 7 e Ouro em 15.',
		},
		speedrun: {
			title: 'Tecelão Veloz',
			desc: 'Vença abaixo do tempo alvo: Bronze em menos de 10m, Prata em 6m e Ouro em 4m.',
		},
		flawless: {
			title: 'Sem Desfazer',
			desc: 'Vença uma partida de 2 ou 4 naipes sem usar Desfazer.',
		},
		two_suit_master: {
			title: 'Estrategista de 2 Naipes',
			desc: 'Vença uma partida de Spider com 2 ou mais naipes (Médio, Difícil ou Especialista).',
		},
		four_suit_champion: {
			title: 'Campeão dos 4 Naipes',
			desc: 'Vença uma partida de Spider usando todos os 4 naipes (Difícil ou Especialista).',
		},
	},
	tripeaks: {
		first_win: {
			title: 'Primeiro Cume',
			desc: 'Limpe sua primeira partida de TriPeaks em qualquer dificuldade.',
		},
		victories: {
			title: 'Alpinista de Cartas',
			desc: 'Vença partidas de TriPeaks: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		streaks: {
			title: 'Sequência Alpina',
			desc: 'Alcance uma sequência de vitórias: Bronze em 3, Prata em 7 e Ouro em 15.',
		},
		speedrun: {
			title: 'Escalada Veloz',
			desc: 'Vença abaixo do tempo alvo: Bronze em 3m, Prata em 2m e Ouro em 75s.',
		},
		flawless: {
			title: 'Passo Firme',
			desc: 'Vença em Clássico, Estrito ou Margem Exata sem usar Desfazer.',
		},
		combo_king: {
			title: 'Rei do Combo',
			desc: 'Encadeie cartas seguidas sem comprar: Bronze em 8, Prata em 12 e Ouro em 16.',
		},
		nowrap_master: {
			title: 'Mestre Sem Ciclo',
			desc: 'Vença uma partida de TriPeaks sem ciclo Rei-Ás (Difícil ou Especialista).',
		},
	},
	'drop-four': {
		first_win: {
			title: 'Primeiro Quarteto',
			desc: 'Vença sua primeira partida de Queda de Quatro.',
		},
		victories: {
			title: 'Comandante das Colunas',
			desc: 'Vença partidas de Queda de Quatro: Bronze em 1, Prata em 10 e Ouro em 25.',
		},
		diagonal: {
			title: 'Estrategista Diagonal',
			desc: 'Vença uma partida de Queda de Quatro com uma linha diagonal de quatro fichas.',
		},
		quick_win: {
			title: 'Queda Relâmpago',
			desc: 'Vença uma partida de Queda de Quatro com 12 ou menos fichas jogadas no total.',
		},
	},
	war: {
		first_win: {
			title: 'Primeira Batalha',
			desc: 'Vença sua primeira partida local de Guerra.',
		},
		victories: {
			title: 'Comandante do Baralho',
			desc: 'Vença partidas de Guerra: Bronze em 1, Prata em 10 e Ouro em 25.',
		},
		war_survivor: {
			title: 'Sobrevivente de Guerra Dupla',
			desc: 'Sobreviva a uma Guerra Dupla encadeada (profundidade 2+) durante uma partida.',
		},
		classic_conqueror: {
			title: 'Conquista Total',
			desc: 'Capture todas as 52 cartas em uma partida de Guerra Clássica.',
		},
	},
	pyramid: {
		first_win: {
			title: 'Topo Limpo',
			desc: 'Vença sua primeira partida de Paciência Pirâmide.',
		},
		victories: {
			title: 'Arquiteto da Pirâmide',
			desc: 'Vença partidas de Pirâmide: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		streaks: {
			title: 'Ritmo do Deserto',
			desc: 'Vença partidas seguidas de Pirâmide: Bronze em 3, Prata em 7 e Ouro em 15.',
		},
		speedrun: {
			title: 'Tempestade de Areia',
			desc: 'Limpe uma pirâmide rapidamente: Bronze ≤ 4m, Prata ≤ 2m 30s, Ouro ≤ 90s.',
		},
		flawless: {
			title: 'Visão Pura',
			desc: 'Vença no modo Clássico, Justo ou Passagem Única com 0 desfazer.',
		},
		single_pass: {
			title: 'Faraó de Passagem Única',
			desc: 'Limpe uma pirâmide sem reciclar o monte nenhuma vez.',
		},
	},
	'clock-patience': {
		first_win: {
			title: 'Badalada da Meia-Noite',
			desc: 'Conclua sua primeira rodada de Paciência do Relógio.',
		},
		victories: {
			title: 'Mestre Relojoeiro',
			desc: 'Vença rodadas de Paciência do Relógio: Bronze em 5, Prata em 25 e Ouro em 100.',
		},
		streaks: {
			title: 'Como um Relógio',
			desc: 'Vença rodadas seguidas de Paciência do Relógio: Bronze em 2, Prata em 5 e Ouro em 10.',
		},
		speedrun: {
			title: 'Contra o Tempo',
			desc: 'Vença uma rodada rapidamente: Bronze ≤ 2m, Prata ≤ 75s, Ouro ≤ 45s.',
		},
		flawless: {
			title: 'Tempo Perfeito',
			desc: 'Vença uma rodada de Paciência do Relógio com 0 erros e sem usar Resgate.',
		},
		expert_champion: {
			title: 'Cronômetro Rigoroso',
			desc: 'Vença uma rodada de Paciência do Relógio na dificuldade Rigoroso.',
		},
		played_10: {
			title: 'Guardião do Tempo',
			desc: 'Jogue 10 rodadas de Paciência do Relógio.',
		},
	},
	backgammon: {
		first_win: {
			title: 'Primeira Retirada',
			desc: 'Vença sua primeira partida de Gamão.',
		},
		wins_10: {
			title: 'Veterano do Tabuleiro',
			desc: 'Vença 10 partidas de Gamão em sua carreira.',
		},
		gammon: {
			title: 'Vitória em Dobro',
			desc: 'Vença um jogo de Gamão por Gammon ou Backgammon.',
		},
		hits_5: {
			title: 'Caçador de Peças',
			desc: 'Capture 5 ou mais peças isoladas do adversário em uma única partida.',
		},
	},
} as const satisfies MedalsTranslationContract;
