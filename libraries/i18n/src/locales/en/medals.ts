import type { MedalsTranslationContract } from '../../schemas/medals.schema.js';

export const enMedals = {
	showcase: {
		title: 'Medal Showcase',
		description: 'Track your trophies, personal achievements, and puzzle progression.',
		trophiesSummary: 'Trophy Collection',
		allGames: 'All Games',
		games: {
			sudoku: 'Sudoku',
			nonogram: 'Nonogram',
			minesweeper: 'Minesweeper',
			'star-battle': 'Star Battle',
			queens: 'Star Battle',
			tracks: 'Tracks',
			'liquid-sort': 'Liquid Sort',
			bridges: 'Bridges',
			anagram: 'Anagram Scramble',
			tents: 'Tents',
			untangle: 'Untangle',
			net: 'Net',
			'color-flood': 'Color Flood',
			'dice-bingo': 'Dice Bingo',
			futoshiki: 'Futoshiki',
		},
		status: {
			unlocked: 'Unlocked',
			locked: 'Locked',
			unlockedOn: 'Unlocked on {{date}}',
			progress: 'Progress: {{current}} / {{target}} ({{percent}}%)',
		},
		tiers: {
			gold: 'Gold',
			silver: 'Silver',
			bronze: 'Bronze',
		},
		empty: 'No medals found for this filter.',
		widget: {
			bannerTitle: 'Your Trophy Collection',
			guestTitle: 'Medal Showcase',
			guestDescription: 'Complete puzzle milestones, track your progress, and earn trophies across all games.',
			viewShowcase: 'View Showcase',
		},
	},
	sudoku: {
		first_victory: {
			title: 'First Victory',
			desc: 'Win your first game of Sudoku on any difficulty.',
		},
		streak: {
			title: 'Winning Streak',
			desc: 'Achieve consecutive victories: Bronze at 3, Silver at 5, and Gold at 10 games.',
		},
		campaign_foundations: {
			title: 'Foundations Campaign',
			desc: 'Master curated puzzles: Bronze for all 6 Easy, Silver for all 6 Medium, Gold for all 12 with zero hints used.',
		},
		campaign_gauntlet: {
			title: 'The Gauntlet Campaign',
			desc: 'Conquer advanced curated puzzles: Bronze for any 3 Hard, Silver for all 6 Hard, Gold for all 6 Very Hard.',
		},
		speed_demon: {
			title: 'Speed Demon',
			desc: 'Solve a Sudoku puzzle in under 3 minutes on Medium difficulty or higher.',
		},
		flawless_logic: {
			title: 'Flawless Logic',
			desc: 'Complete a Sudoku on Hard difficulty or higher with 0 mistakes and 0 hints used.',
		},
		beyond_mortal: {
			title: 'Beyond Mortal',
			desc: 'Solve a puzzle on Insane or Inhuman difficulty.',
		},
		living_on_edge: {
			title: 'Living on the Edge',
			desc: 'Win a game with exactly 2 mistakes.',
		},
		participation: {
			title: 'Participation Medal',
			desc: 'Solve any puzzle at any difficulty. You did it!',
		},
		analysis_paralysis: {
			title: 'Analysis Paralysis',
			desc: 'Spend over 20 minutes solving an Easy puzzle. Measure twice, cut once.',
		},
		are_you_sure: {
			title: 'Are You Sure About That?',
			desc: 'Undo your moves 10 times consecutively in one game.',
		},
		living_on_prayer: {
			title: 'Living on a Prayer',
			desc: 'Make two mistakes in the first minute and still emerge victorious.',
		},
		pencil_pusher: {
			title: 'Pencil Pusher',
			desc: 'Plot out 60 notes before committing to your first confirmed number.',
		},
		surgical_precision: {
			title: 'Surgical Precision',
			desc: 'Solve a Hard or higher board with zero notes, zero hints, and zero mistakes.',
		},
		insomnia: {
			title: 'Insomnia Special',
			desc: 'Complete a puzzle between 2:00 AM and 4:00 AM.',
		},
	},
	nonogram: {
		first_brushstroke: {
			title: 'First Brushstroke',
			desc: 'Solve your very first picture puzzle.',
		},
		gallery: {
			title: 'The Gallery',
			desc: 'Clear curated puzzles across Easy, Medium, and Hard collections.',
		},
		artist: {
			title: 'Pixel Artist',
			desc: 'Solve puzzles and fill your lifetime gallery.',
		},
		streak: {
			title: 'Unbroken Line',
			desc: 'Build consecutive win streaks without striking out.',
		},
		speed_easy: {
			title: 'Speed Sketcher',
			desc: 'Solve a 5x5 board in under 20 seconds.',
		},
		speed_hard: {
			title: 'Grand Muralist',
			desc: 'Solve a 15x15 board in under 3 minutes.',
		},
		direct_painter: {
			title: 'Direct Painter',
			desc: 'Complete a 10x10 or 15x15 picture without placing a single cross marker.',
		},
		flawless_canvas: {
			title: 'Flawless Canvas',
			desc: 'Complete a 15x15 board with zero mistakes and zero hints.',
		},
		college_try: {
			title: 'The Old College Try',
			desc: 'Suffer your first strikeout. Every artist has rough sketches.',
		},
		speedrun_ruin: {
			title: 'Speedrun to Ruin',
			desc: 'Strike out in under 15 seconds.',
		},
		abstract: {
			title: 'Abstract Expressionism',
			desc: 'Fill over three quarters of the board before losing.',
		},
		playing_safe: {
			title: 'Playing It Safe',
			desc: 'Mark 15 crosses before committing to a single filled pixel.',
		},
		indecisive: {
			title: 'Indecisive Painter',
			desc: 'Change your mind on the same tile five times in one round.',
		},
	},
	minesweeper: {
		clearance_initiated: {
			title: 'Clearance Initiated',
			desc: 'Win your first game of Minesweeper.',
		},
		veteran: {
			title: 'Minefield Veteran',
			desc: 'Achieve total victories: Bronze at 5, Silver at 25, and Gold at 100 games.',
		},
		tour: {
			title: 'Minefield Tour',
			desc: 'Conquer larger and harder minefields: Bronze on Small+, Silver on Large (Hard+), Gold on Extra Large (Expert).',
		},
		streak: {
			title: 'Defusal Streak',
			desc: 'Achieve consecutive victories: Bronze at 3, Silver at 5 (Medium+), and Gold at 10 (Medium+).',
		},
		flagless: {
			title: 'Look, Ma, No Flags!',
			desc: 'Win a match on Medium, Large, or Extra Large without placing a single flag.',
		},
		speed_small: {
			title: 'Swift Sweeper',
			desc: 'Win a match on Small (Medium) in 15 seconds or less.',
		},
		expert_gold: {
			title: 'Apex Demolitionist',
			desc: 'Win a match on Extra Large on Expert difficulty in 90 seconds or less.',
		},
		college_try: {
			title: 'The Old College Try',
			desc: 'Trigger a mine and suffer your first defeat. You tried!',
		},
		speedrun_failure: {
			title: 'First Step is a Doozy',
			desc: 'Trigger a mine within 3 seconds of starting.',
		},
		chord_master: {
			title: 'Chord Master',
			desc: 'Win a match using at least 15 chord actions.',
		},
		the_ocho: {
			title: 'The Mythical Eight',
			desc: 'Uncover a tile with the number 8 and defuse the board.',
		},
		mine_magnet: {
			title: 'Mine Magnet',
			desc: 'Hit a mine 5 games in a row. Maybe take a five-minute break?',
		},
		great_cascade: {
			title: 'The Great Cascade',
			desc: 'Trigger a chain reaction that clears 20 or more tiles in one click.',
		},
		flag_hoarder: {
			title: 'Flag Hoarder',
			desc: 'Place flags on 150% of the actual mines. Better safe than sorry!',
		},
		marathon: {
			title: 'Safe Hands',
			desc: 'Lifetime safe ground cleared across all minefields.',
		},
		corner_to_corner: {
			title: 'Corner to Corner',
			desc: 'Open all four corners in your first four moves on a large board and win.',
		},
		bomb_technician: {
			title: 'Bomb Technician',
			desc: 'Clear an Extra Large Expert minefield with zero misplaced flags.',
		},
		first_clear: {
			title: 'Clearance Initiated',
			desc: 'Win your first game of Minesweeper.',
		},
		demolition_expert: {
			title: 'Demolition Expert',
			desc: 'Clear an Expert difficulty minefield.',
		},
	},
	'star-battle': {
		royal_placement: {
			title: 'Royal Placement',
			desc: 'Place your very first star.',
		},
		reign_supreme: {
			title: 'Reign Supreme',
			desc: 'Build a dynasty across your lifetime solving career.',
		},
		coronation_tour: {
			title: 'Coronation Tour',
			desc: 'Solve curated campaigns across all realm sizes.',
		},
		succession_streak: {
			title: 'Royal Succession',
			desc: 'Maintain unbroken win streaks across tricky realms.',
		},
		speed_easy: {
			title: 'Lightning Coronation',
			desc: 'Solve a 6x6 realm in under 20 seconds.',
		},
		speed_expert: {
			title: 'Grand Sovereign',
			desc: 'Solve a 12x12 Expert kingdom in under 2 minutes.',
		},
		blind_faith: {
			title: 'Blind Faith',
			desc: 'Complete an 8x8 or larger board without placing a single X marker.',
		},
		coup_detat: {
			title: "Coup D'État",
			desc: 'Place every star with absolute precision without a single conflict or removal.',
		},
		college_try: {
			title: 'The Old College Try',
			desc: 'Suffer your first defeat in the royal court.',
		},
		civil_war: {
			title: 'Civil War',
			desc: 'Place two stars that threaten one another.',
		},
		abdication: {
			title: 'Abdication',
			desc: 'Surrender a realm after placing over half of the stars.',
		},
		paranoid_monarch: {
			title: 'Paranoid Monarch',
			desc: 'Fill over 80% of the kingdom with X marks before placing your first star.',
		},
		royal_indecision: {
			title: 'Royal Indecision',
			desc: 'Place and remove a star from the exact same square four times.',
		},
		first_win: {
			title: 'Royal Placement',
			desc: 'Solve your first Star Battle board.',
		},
		reign: {
			title: 'Reign Supreme',
			desc: 'Solve 15 Star Battle boards.',
		},
	},
	queens: {
		royal_placement: {
			title: 'Royal Placement',
			desc: 'Crown your very first kingdom.',
		},
		reign_supreme: {
			title: 'Reign Supreme',
			desc: 'Build a dynasty across your lifetime solving career.',
		},
		coronation_tour: {
			title: 'Coronation Tour',
			desc: 'Solve curated campaigns across all realm sizes.',
		},
		succession_streak: {
			title: 'Royal Succession',
			desc: 'Maintain unbroken win streaks across tricky realms.',
		},
		speed_easy: {
			title: 'Lightning Coronation',
			desc: 'Solve a 6x6 realm in under 20 seconds.',
		},
		speed_expert: {
			title: 'Grand Sovereign',
			desc: 'Solve a 12x12 Expert kingdom in under 2 minutes.',
		},
		blind_faith: {
			title: 'Blind Faith',
			desc: 'Complete an 8x8 or larger board without placing a single X marker.',
		},
		coup_detat: {
			title: "Coup D'État",
			desc: 'Place every crown with absolute precision without a single conflict or removal.',
		},
		college_try: {
			title: 'The Old College Try',
			desc: 'Suffer your first defeat in the royal court.',
		},
		civil_war: {
			title: 'Civil War',
			desc: 'Place two queens that threaten one another.',
		},
		abdication: {
			title: 'Abdication',
			desc: 'Surrender a realm after placing over half of the royal crowns.',
		},
		paranoid_monarch: {
			title: 'Paranoid Monarch',
			desc: 'Fill over 80% of the kingdom with X marks before placing your first crown.',
		},
		royal_indecision: {
			title: 'Royal Indecision',
			desc: 'Place and remove a crown from the exact same square four times.',
		},
		first_win: {
			title: 'Royal Placement',
			desc: 'Solve your first Queens board.',
		},
		reign: {
			title: 'Reign Supreme',
			desc: 'Solve 15 Queens boards.',
		},
	},
	'liquid-sort': {
		chemist_ladder: {
			title: 'Lab Technician',
			desc: 'Solve test tube racks across your career (5 / 25 / 100).',
		},
		perfect_ladder: {
			title: 'Precision Chemist',
			desc: 'Win puzzles without using any undos (3 / 10 / 25).',
		},
		first_sort: {
			title: 'First Reaction',
			desc: 'Solve your first puzzle.',
		},
		medium_clear: {
			title: 'Intermediate Chemistry',
			desc: 'Complete 5 Medium puzzles.',
		},
		hard_clear: {
			title: 'Chromatography',
			desc: 'Complete 5 Hard puzzles.',
		},
		expert_clear: {
			title: 'Grand Alchemist',
			desc: 'Complete your first Expert puzzle.',
		},
		master_suite: {
			title: 'Master of Elements',
			desc: 'Clear at least one puzzle across all 4 difficulty tiers.',
		},
		speed_pourer: {
			title: 'Flash Pour',
			desc: 'Solve any puzzle in under 45 seconds.',
		},
		blitz_chemist: {
			title: 'Rapid Titration',
			desc: 'Solve a Medium puzzle in under 30 seconds.',
		},
		expert_speed: {
			title: 'Calculated Velocity',
			desc: 'Solve a Hard puzzle in under 60 seconds.',
		},
		par_perfection: {
			title: 'Zero Waste',
			desc: 'Complete a Medium or Hard puzzle at or under Par moves.',
		},
		theoretical_limit: {
			title: 'Theoretical Limit',
			desc: 'Complete an Expert puzzle in 34 moves or fewer.',
		},
		flawless: {
			title: 'Clean Hands',
			desc: 'Solve any puzzle without using Undo or Hints.',
		},
		comeback_kid: {
			title: 'Chemical Recovery',
			desc: 'Win a puzzle after using 6+ undos without restarting.',
		},
		color_cascade: {
			title: 'Rainbow Synthesis',
			desc: 'Complete 4 single-color tubes in consecutive moves.',
		},
		single_buffer: {
			title: 'Narrow Margins',
			desc: 'Win a puzzle where only 1 empty tube was ever utilized as a buffer.',
		},
	},
	tracks: {
		first_departure: {
			title: 'First Departure',
			desc: 'Lay down your first functioning railway.',
		},
		transcontinental: {
			title: 'Transcontinental',
			desc: 'Lay railway lines across your career.',
		},
		grand_line: {
			title: 'Grand Line',
			desc: 'Clear curated railway networks across all difficulties.',
		},
		express_service: {
			title: 'Express Service',
			desc: 'Maintain unbroken on-time delivery streaks.',
		},
		bullet_train: {
			title: 'Bullet Train',
			desc: 'Lay a 6x6 railway line in under 30 seconds.',
		},
		trans_siberian: {
			title: 'Trans-Siberian Express',
			desc: 'Connect a 10x10 Expert route in under 3 minutes.',
		},
		direct_line: {
			title: 'Direct Line',
			desc: 'Complete an 8x8 or larger board without placing a single marker tile.',
		},
		smooth_rail: {
			title: 'Smooth Rail',
			desc: 'Complete a Hard or Expert board without erasing a single track piece.',
		},
		college_try: {
			title: 'The Old College Try',
			desc: 'Suffer your first railway concession.',
		},
		derailment: {
			title: 'Derailment',
			desc: 'Run a track directly into a stone wall.',
		},
		infinite_loop: {
			title: 'Infinite Loop',
			desc: 'Build a train track that just goes round in circles.',
		},
		wrong_way: {
			title: 'Wrong Way Round',
			desc: 'Lay your track starting backwards from the exit gate.',
		},
		signal_failure: {
			title: 'Signal Failure',
			desc: 'Exceed the allowed track piece count on three rows or columns at the same time.',
		},
		indecisive_conductor: {
			title: 'Indecisive Conductor',
			desc: 'Reorient the track on the same square five times.',
		},
	},
	bridges: {
		first_span: {
			title: 'First Span',
			desc: 'Connect your very first network of islands.',
		},
		archipelago: {
			title: 'Archipelago Architect',
			desc: 'Complete curated bridge networks across all sizes.',
		},
		builder: {
			title: 'Master Builder',
			desc: 'Build bridges and connect islands in your lifetime career.',
		},
		streak: {
			title: 'Unbroken Transit',
			desc: 'Solve consecutive boards without disconnecting a route.',
		},
		speed_beginner: {
			title: 'Rapid Transit',
			desc: 'Connect a 6x6 Beginner board in under 20 seconds.',
		},
		speed_expert: {
			title: 'Civil Engineering Master',
			desc: 'Solve an 18x18 Expert grid in under 4 minutes.',
		},
		flawless_network: {
			title: 'Flawless Network',
			desc: 'Complete a Hard or Expert board without demolishing a single bridge.',
		},
		double_trouble: {
			title: 'Double Trouble',
			desc: 'Lay down every double bridge before drawing any single span.',
		},
		college_try: {
			title: 'The Old College Try',
			desc: 'Suffer your first failed transit line.',
		},
		bridge_to_nowhere: {
			title: 'Bridge to Nowhere',
			desc: 'Build an isolated loop that leaves the mainland stranded.',
		},
		traffic_jam: {
			title: 'Traffic Jam',
			desc: 'Attempt to draw intersecting bridges five times in one game.',
		},
		indecisive_engineer: {
			title: 'Indecisive Engineer',
			desc: 'Toggle the connection between two islands back and forth six times.',
		},
		speedrun_collapse: {
			title: 'Speedrun Collapse',
			desc: 'Abandon or collapse a bridge project within 10 seconds.',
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
			title: 'Polyglot Apprentice',
			desc: 'Solve at least one puzzle in two different languages.',
		},
		polyglot_trio: {
			title: 'Linguistic Trio',
			desc: 'Solve at least one puzzle in English, German, and Portuguese.',
		},
		tower_of_babel: {
			title: 'Tower of Babel',
			desc: 'Solve puzzles across secondary vocabularies.',
		},
		polyglot_expert: {
			title: 'Cross-Linguistic Master',
			desc: 'Clear an Expert puzzle in two different languages.',
		},
	},
	tents: {
		first_pitch: {
			title: 'First Pitch',
			desc: 'Pitch your very first tent in the woods.',
		},
		pristine_pitch: {
			title: 'Pristine Pitch',
			desc: 'Complete a Medium, Hard, or Expert puzzle with zero mistakes.',
		},
		speed_camper: {
			title: 'Speed Camper',
			desc: 'Complete a Hard or Expert campsite in 2 minutes or less.',
		},
		minimalist: {
			title: 'Nature Minimalist',
			desc: 'Complete a puzzle without placing any grass tiles.',
		},
		master_camper: {
			title: 'Master Camper',
			desc: 'Accumulate campsite victories across your career.',
		},
		expedition_tour: {
			title: 'Expedition Tour',
			desc: 'Master curated campsites across all trail difficulties.',
		},
		survivalist_streak: {
			title: 'Survivalist Streak',
			desc: 'Maintain unbroken winning streaks in the wild.',
		},
		grand_outfitter: {
			title: 'Grand Outfitter',
			desc: 'Pitch tents beside trees across your lifetime camping career.',
		},
		glamping: {
			title: 'Glamping',
			desc: 'Fill every satisfied row and column line with grass via auto-grass.',
		},
		bear_encounter: {
			title: 'Bear Encounter',
			desc: 'Survive and win after having three or more touching tent errors at the same time.',
		},
		iron_will: {
			title: 'Iron Will',
			desc: 'Conquer an Expert campsite with all clue and violation helpers disabled.',
		},
		quick_pitch: {
			title: 'Quick Pitch',
			desc: 'Pitch three tents within the first six seconds of arriving at camp.',
		},
	},
	untangle: {
		first_win: {
			title: 'First Knot Untied',
			desc: 'Untangle your very first graph on any difficulty.',
		},
		wins: {
			title: 'Master Untangler',
			desc: 'Solve tangled graphs across your career (5 / 25 / 100).',
		},
		hard_wins: {
			title: 'Gordian Solver',
			desc: 'Untangle complex webs on Hard difficulty (3 / 15 / 50).',
		},
		streak: {
			title: 'Tangle-Free Streak',
			desc: 'Maintain consecutive victories without giving up (3 / 7 / 15).',
		},
		speed_demon: {
			title: 'Speed Demon',
			desc: 'Untangle a Medium or Hard puzzle in 45 seconds or less.',
		},
		no_undo: {
			title: 'Zero Second-Guesses',
			desc: 'Complete a Hard puzzle without using Undo.',
		},
		big_unravel: {
			title: 'The Great Unravel',
			desc: 'Eliminate 5 or more edge crossings in a single vertex move.',
		},
		fewest_moves: {
			title: 'Topological Surgeon',
			desc: 'Solve Medium or Hard in no more moves than the vertex count.',
		},
		worse_before_better: {
			title: 'Worse Before Better',
			desc: 'Double the initial crossings before successfully solving the puzzle.',
		},
		flawless_descent: {
			title: 'Flawless Descent',
			desc: 'Solve a puzzle where every single move strictly decreases intersections.',
		},
	},
	net: {
		first_online: {
			title: 'First Packet Routed',
			desc: 'Connect every terminal to the root server on any difficulty.',
		},
		network_architect: {
			title: 'Network Architect',
			desc: 'Energize complete networks throughout your career (5 / 25 / 100).',
		},
		backbone_engineer: {
			title: 'Backbone Engineer',
			desc: 'Wire up complex grids on Hard or Expert difficulty (3 / 15 / 50).',
		},
		speedy_packet: {
			title: 'Sub-Millisecond Ping',
			desc: 'Bring an Easy network completely online in under 30 seconds.',
		},
		hyperscale: {
			title: 'Hyperscale Infrastructure',
			desc: 'Route an entire Hard or Expert grid in under 3 minutes.',
		},
		packet_perfection: {
			title: 'Flawless Transmission',
			desc: 'Energize a Medium, Hard, or Expert network without using Undo.',
		},
		hotline_streak: {
			title: 'Uptime Champion',
			desc: 'Maintain a win streak of 3 consecutive network puzzles.',
		},
		zero_waste: {
			title: 'Zero Waste',
			desc: 'Complete Medium, Hard, or Expert without rotating any single tile more than 3 times.',
		},
		spinning_wheels: {
			title: 'Spinning Your Wheels',
			desc: 'Rotate a single tile 12 consecutive times in an active round.',
		},
		total_blackout: {
			title: 'Total Blackout',
			desc: 'Leave zero cables or terminals energized from the central server.',
		},
		sudden_surge: {
			title: 'Sudden Surge',
			desc: 'Win with a final rotation that connects at least 35% of the grid at once.',
		},
	},
	'color-flood': {
		first_win: {
			title: 'First Flood',
			desc: 'Flood your first board with a single color.',
		},
		veteran: {
			title: 'Flood Veteran',
			desc: 'Win multiple Color Flood games: Bronze at 5, Silver at 25, and Gold at 50 games.',
		},
		wire_to_wire: {
			title: 'Wire to Wire',
			desc: 'Win on the exact final move limit.',
		},
		clean_sweep: {
			title: 'Clean Sweep',
			desc: 'Win a game with 5 or more moves to spare.',
		},
		no_regrets: {
			title: 'No Regrets',
			desc: 'Complete a puzzle without using Undo.',
		},
		corner_to_corner: {
			title: 'Corner to Corner',
			desc: 'Absorb the bottom-right cell in 8 moves or fewer.',
		},
		giant_leap: {
			title: 'Giant Leap',
			desc: 'Absorb 25% or more of the grid in a single move.',
		},
		prism_master: {
			title: 'Prism Master',
			desc: 'Win games ending on each of the 6 palette colors.',
		},
		tsunami: {
			title: 'Tsunami',
			desc: 'Absorb 40% or more of the entire board in a single move.',
		},
		grand_tour: {
			title: 'Grand Tour',
			desc: 'Win at least one game on each difficulty tier (Beginner, Easy, Medium, Hard).',
		},
		the_deluge: {
			title: 'The Deluge',
			desc: 'Lifetime cells flooded across all games: Bronze at 1,000, Silver at 5,000, and Gold at 15,000 cells.',
		},
		symbol_surveyor: {
			title: 'Symbol Surveyor',
			desc: 'Win a game with the colorblind shape overlay enabled.',
		},
	},
	'dice-bingo': {
		lucky_guess: {
			title: 'Lucky Guess',
			desc: 'Reach the Bronze score threshold on any difficulty.',
		},
		calculated_chaos: {
			title: 'Calculated Chaos',
			desc: 'Reach the Silver score threshold on any difficulty.',
		},
		probability_defier: {
			title: 'Probability Defier',
			desc: 'Reach the Gold score threshold on any difficulty.',
		},
		dice_whisperer: {
			title: 'Dice Whisperer',
			desc: 'Reach the ultimate high score threshold on any difficulty.',
		},
		yahtzee_wrong_game: {
			title: 'Wrong Game, But Nice!',
			desc: 'Score a Five of a Kind on any row, column, or diagonal.',
		},
		the_landfill: {
			title: 'The Landfill',
			desc: 'Place 3 or more extreme sums (2 or 12) in a single low-scoring line.',
		},
		dead_center: {
			title: 'Dead Center',
			desc: 'Place the most common sum (7) directly in the center cell of a 5×5 board.',
		},
		diagonally_gifted: {
			title: 'Diagonally Gifted',
			desc: 'Finish a game with a higher combined diagonal score than row score.',
		},
		against_all_odds: {
			title: 'Against All Odds',
			desc: 'Form a completed straight line containing both extreme sums: 2 and 12.',
		},
		the_hoarder: {
			title: 'The Hoarder',
			desc: 'Complete a full board without scoring any straights or full houses.',
		},
		clutch_finish: {
			title: 'Clutch Finish',
			desc: 'Complete a high-value poker hand on your very last turn of the game.',
		},
		clean_sweep: {
			title: 'Clean Sweep',
			desc: 'Complete a game where every single row, column, and diagonal scores points.',
		},
	},
	pentominoes: {
		first_fit: {
			title: 'First Fit',
			desc: 'Complete your first Pentominoes exact cover puzzle.',
		},
		penta_ladder: {
			title: 'Penta Ladder Climber',
			desc: 'Solve Penta Ladder rectangles: Bronze at 3, Silver at 7, and Gold at all 10 boards (5×3 through 5×12).',
		},
		silhouette_sculptor: {
			title: 'Silhouette Sculptor',
			desc: 'Solve architectural silhouette boards with internal voids or stepped frames.',
		},
		full_set_master: {
			title: '60-Cell Master',
			desc: 'Pack all 12 canonical pentominoes into a 60-cell frame (5×12, 6×10, or 8×8).',
		},
		spatial_intuitive: {
			title: 'Spatial Intuitive',
			desc: 'Complete any Pentominoes puzzle without using hints or undo.',
		},
		speed_packer: {
			title: 'Speed Packer',
			desc: 'Complete a Hard or Expert Pentominoes board in under 3 minutes.',
		},
		grand_architect: {
			title: 'Grand Polyomino Architect',
			desc: 'Win Pentominoes puzzles across your career: Bronze at 5, Silver at 20, and Gold at 50 solved boards.',
		},
	},
	futoshiki: {
		first_deduction: {
			title: 'First Deduction',
			desc: 'Solve your first Futoshiki puzzle on any grid size.',
		},
		inequality_solver: {
			title: 'Inequality Solver',
			desc: 'Solve Futoshiki puzzles across your career: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		size_mastery: {
			title: 'Grid Mastery',
			desc: 'Conquer larger grids: Bronze for 5×5 Medium, Silver for 6×6 Hard, and Gold for 7×7 Expert.',
		},
		pure_logic: {
			title: 'Pure Logic',
			desc: 'Solve puzzles with zero hints and zero mistakes: Bronze at 1, Silver at 10, and Gold at 30.',
		},
		speed_thinker: {
			title: 'Swift Deduction',
			desc: 'Complete a Medium (5×5) or larger Futoshiki puzzle in under 2 minutes.',
		},
		streak: {
			title: 'Unbroken Chain',
			desc: 'Maintain a winning streak: Bronze at 3, Silver at 7, and Gold at 15 consecutive wins.',
		},
	},
	codebreaker: {
		first_crack: {
			title: 'First Crack',
			desc: 'Crack your first secret code on any difficulty.',
		},
		veteran: {
			title: 'Codebreaker Veteran',
			desc: 'Crack secret codes across your career: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		streak: {
			title: 'Deduction Streak',
			desc: 'Win consecutive Codebreaker rounds: Bronze at 3, Silver at 7, and Gold at 15.',
		},
		pure_logic: {
			title: 'Pure Logic',
			desc: 'Crack codes without using any hints: Bronze at 3, Silver at 10, and Gold at 25.',
		},
		sharp_mind: {
			title: 'Sharp Mind',
			desc: 'Crack a secret code in 4 or fewer guesses without hints.',
		},
		lightning: {
			title: 'Lightning Deduction',
			desc: 'Crack any secret code in under 60 seconds.',
		},
		master_cracker: {
			title: 'Master Cracker',
			desc: 'Win a Hard (5-peg, 8-color) round without using any hints.',
		},
	},
	undead: {
		first_sighting: {
			title: 'First Sighting',
			desc: 'Solve your very first Undead mirror puzzle on any difficulty.',
		},
		monster_hunter: {
			title: 'Monster Hunter',
			desc: 'Solve Undead puzzles across your career: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		grid_mastery: {
			title: 'Hall of Mirrors',
			desc: 'Conquer larger grids: Bronze for 5×5 Medium, Silver for 6×6 Hard, and Gold for 7×7 Expert.',
		},
		clean_deduction: {
			title: 'Clean Sightline',
			desc: 'Solve puzzles without triggering any clue or count conflicts: Bronze at 1, Silver at 10, and Gold at 30.',
		},
		swift_tracker: {
			title: 'Swift Tracker',
			desc: 'Complete a Medium (5×5) or larger Undead puzzle in 2 minutes or less.',
		},
		streak: {
			title: 'Unbroken Vigil',
			desc: 'Maintain a winning streak: Bronze at 3, Silver at 7, and Gold at 15 consecutive wins.',
		},
	},
	'color-map': {
		first_atlas: {
			title: 'First Atlas',
			desc: 'Complete your first four-color map on any difficulty.',
		},
		cartographer: {
			title: 'Master Cartographer',
			desc: 'Solve maps across your career: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		tier_mastery: {
			title: 'Four-Color Explorer',
			desc: 'Conquer Medium (Bronze), Hard (Silver), and Expert (Gold) maps.',
		},
		zero_conflict: {
			title: 'Flawless Borders',
			desc: 'Solve maps without triggering a single border conflict: Bronze at 1, Silver at 10, and Gold at 30.',
		},
		swift_mapper: {
			title: 'Swift Cartographer',
			desc: 'Solve a Medium, Hard, or Expert map in under 2 minutes.',
		},
		streak: {
			title: 'Chromatic Streak',
			desc: 'Solve maps in a row: Bronze at 3, Silver at 7, and Gold at 15.',
		},
	},
	cascade: {
		tile_clearer: {
			title: 'Tile Clearer',
			desc: 'Complete rounds of Cascade: Bronze at 1, Silver at 10, and Gold at 50.',
		},
		score_chaser: {
			title: 'Score Chaser',
			desc: 'Reach a single-round score milestone: Bronze at 1,500, Silver at 3,500, and Gold at 6,000.',
		},
		chain_reaction: {
			title: 'Chain Reaction',
			desc: 'Clear a massive connected cluster in one move: Bronze at 10+, Silver at 20+, and Gold at 35+ tiles.',
		},
		perfect_clear: {
			title: 'Perfect Clear',
			desc: 'Clear 100% of the board with zero tiles remaining.',
		},
		five_color_master: {
			title: 'Four-Color Strategist',
			desc: 'Score 2,000 or more points in a single Hard (15×10, 4 colors) round.',
		},
		no_looking_back: {
			title: 'No Looking Back',
			desc: 'Achieve a Perfect Clear without using Undo a single time.',
		},
	},
	lasers: {
		first_beam: {
			title: 'First Light',
			desc: 'Power every target receiver in your first Laser & Mirrors puzzle.',
		},
		optical_engineer: {
			title: 'Optical Engineer',
			desc: 'Solve Laser & Mirrors puzzles across your career: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		spectrum_master: {
			title: 'Spectrum Master',
			desc: 'Conquer Medium (Bronze), Hard (Silver), and Expert (Gold) optical grids.',
		},
		par_precision: {
			title: 'Par Precision',
			desc: 'Solve puzzles within the optimal par rotation count and zero hints: Bronze at 1, Silver at 10, and Gold at 30.',
		},
		pure_optics: {
			title: 'Pure Optics',
			desc: 'Solve puzzles without using any hints: Bronze at 3, Silver at 15, and Gold at 40.',
		},
		light_speed: {
			title: 'Speed of Light',
			desc: 'Solve a Medium, Hard, or Expert laser grid in under 60 seconds.',
		},
	},
	freecell: {
		first_win: {
			title: 'First Foundation',
			desc: 'Clear your first FreeCell deal on any difficulty.',
		},
		victories: {
			title: 'Card Architect',
			desc: 'Win FreeCell deals: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		streaks: {
			title: 'Unbroken Run',
			desc: 'Reach a consecutive win streak: Bronze at 3, Silver at 7, and Gold at 15.',
		},
		speedrun: {
			title: 'Swift Deal',
			desc: 'Win a deal within the speed target: Bronze under 5m, Silver under 3m, and Gold under 2m.',
		},
		flawless: {
			title: 'Pure Foresight',
			desc: 'Win a Classic, Challenge, or Tight Cells deal with zero Undos.',
		},
		minimalist: {
			title: 'Minimalist Tactician',
			desc: 'Win a Classic or Challenge 4-cell deal without ever occupying more than 2 free cells at once.',
		},
		tight_master: {
			title: 'Tight Cells Master',
			desc: 'Win a deal in Tight Cells (2 Free Cells) Expert mode.',
		},
	},
	klondike: {
		first_win: {
			title: 'First Tableau Clear',
			desc: 'Win your first Klondike deal on any difficulty.',
		},
		victories: {
			title: 'Klondike Veteran',
			desc: 'Win Klondike deals: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		streaks: {
			title: 'Golden Streak',
			desc: 'Reach a consecutive win streak: Bronze at 3, Silver at 7, and Gold at 15.',
		},
		speedrun: {
			title: 'Quick Draw',
			desc: 'Win a deal within the speed target: Bronze under 5m, Silver under 3m, and Gold under 2m.',
		},
		flawless: {
			title: 'Clean Sweep',
			desc: 'Win a Draw 1 Classic, Draw 3 Winnable, or Draw 3 Strict deal with zero Undos.',
		},
		draw3_master: {
			title: 'Draw 3 Tactician',
			desc: 'Win a Klondike deal in Draw 3 mode (Hard or Expert).',
		},
		strict_champion: {
			title: 'Strict 3-Pass Champion',
			desc: 'Win a deal in Draw 3 (Strict) Expert mode within the 3-pass stock limit.',
		},
	},
	spider: {
		first_win: {
			title: 'First Web Cleared',
			desc: 'Win your first Spider deal on any difficulty.',
		},
		victories: {
			title: 'Spider Veteran',
			desc: 'Win Spider deals: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		streaks: {
			title: 'Silk Streak',
			desc: 'Reach a consecutive win streak: Bronze at 3, Silver at 7, and Gold at 15.',
		},
		speedrun: {
			title: 'Swift Weaver',
			desc: 'Win a deal within the speed target: Bronze under 10m, Silver under 6m, and Gold under 4m.',
		},
		flawless: {
			title: 'Untangled',
			desc: 'Win a 2-Suit or 4-Suit deal with zero Undos.',
		},
		two_suit_master: {
			title: 'Two-Suit Tactician',
			desc: 'Win a Spider deal with 2 or more suits (Medium, Hard, or Expert).',
		},
		four_suit_champion: {
			title: 'Four-Suit Champion',
			desc: 'Win a Spider deal using all 4 suits (Hard or Expert).',
		},
	},
	tripeaks: {
		first_win: {
			title: 'First Summit',
			desc: 'Clear your first TriPeaks deal on any difficulty.',
		},
		victories: {
			title: 'Peak Climber',
			desc: 'Win TriPeaks deals: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		streaks: {
			title: 'Alpine Streak',
			desc: 'Reach a consecutive win streak: Bronze at 3, Silver at 7, and Gold at 15.',
		},
		speedrun: {
			title: 'Summit Sprint',
			desc: 'Win a deal within the speed target: Bronze under 3m, Silver under 2m, and Gold under 75s.',
		},
		flawless: {
			title: 'Sure-Footed',
			desc: 'Win a Classic Wrap, Strict No-Wrap, or Razor Margin deal with zero Undos.',
		},
		combo_king: {
			title: 'Combo King',
			desc: 'Chain consecutive tableau cards without drawing: Bronze at 8, Silver at 12, and Gold at 16.',
		},
		nowrap_master: {
			title: 'No-Wrap Master',
			desc: 'Win a TriPeaks deal with K-A wrap disabled (Strict No-Wrap or Razor Margin).',
		},
	},
	'drop-four': {
		first_win: {
			title: 'First Four',
			desc: 'Win your first Drop Four match.',
		},
		victories: {
			title: 'Column Commander',
			desc: 'Win Drop Four matches: Bronze at 1, Silver at 10, and Gold at 25.',
		},
		diagonal: {
			title: 'Diagonal Tactician',
			desc: 'Win a Drop Four match with a diagonal line of four.',
		},
		quick_win: {
			title: 'Swift Drop',
			desc: 'Win a Drop Four match in 12 or fewer total discs dropped.',
		},
	},
	war: {
		first_win: {
			title: 'First Skirmish',
			desc: 'Win your first local War match.',
		},
		victories: {
			title: 'Deck Commander',
			desc: 'Win War matches: Bronze at 1, Silver at 10, and Gold at 25.',
		},
		war_survivor: {
			title: 'Double War Survivor',
			desc: 'Survive a chained Double War (depth 2+) during a match.',
		},
		classic_conqueror: {
			title: 'Total Conquest',
			desc: 'Capture all 52 cards in a Classic War match.',
		},
	},
	pyramid: {
		first_win: {
			title: 'Capstone Cleared',
			desc: 'Clear your first Pyramid Solitaire deal.',
		},
		victories: {
			title: 'Pyramid Architect',
			desc: 'Win Pyramid deals: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		streaks: {
			title: 'Desert Momentum',
			desc: 'Win consecutive Pyramid deals: Bronze at 3, Silver at 7, and Gold at 15.',
		},
		speedrun: {
			title: 'Sandstorm Pace',
			desc: 'Clear a Pyramid deal rapidly: Bronze ≤ 4m, Silver ≤ 2m 30s, Gold ≤ 90s.',
		},
		flawless: {
			title: 'Pure Sight',
			desc: 'Clear a Classic, Tight, or Single Pass deal with 0 Undos.',
		},
		single_pass: {
			title: 'One-Pass Pharaoh',
			desc: 'Clear a Pyramid deal without recycling the stock a single time.',
		},
	},
	'clock-patience': {
		first_win: {
			title: 'Midnight Chime',
			desc: 'Complete your first Clock Patience deal.',
		},
		victories: {
			title: 'Master Watchmaker',
			desc: 'Win Clock Patience deals: Bronze at 5, Silver at 25, and Gold at 100.',
		},
		streaks: {
			title: 'Like Clockwork',
			desc: 'Win consecutive Clock Patience deals: Bronze at 2, Silver at 5, and Gold at 10.',
		},
		speedrun: {
			title: 'Beat the Clock',
			desc: 'Finish a winning deal rapidly: Bronze ≤ 2m, Silver ≤ 75s, Gold ≤ 45s.',
		},
		flawless: {
			title: 'Perfect Timing',
			desc: 'Win a Clock Patience deal with 0 mistakes and without using Rescue.',
		},
		expert_champion: {
			title: 'Strict Chronometer',
			desc: 'Win a Clock Patience deal on Strict difficulty.',
		},
		played_10: {
			title: 'Timekeeper',
			desc: 'Play 10 deals of Clock Patience.',
		},
	},
	backgammon: {
		first_win: {
			title: 'First Bearing Off',
			desc: 'Win your first Backgammon match.',
		},
		wins_10: {
			title: 'Tabletop Veteran',
			desc: 'Win 10 Backgammon matches across your career.',
		},
		gammon: {
			title: 'Double Trouble',
			desc: 'Win a Backgammon game by Gammon or Backgammon.',
		},
		hits_5: {
			title: 'Blot Hunter',
			desc: 'Hit 5 or more opponent blots in a single match.',
		},
	},
} as const satisfies MedalsTranslationContract;
