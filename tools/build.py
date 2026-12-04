"""
Gera o site estático da Ninja Revolution Wiki:
  - data/wiki-data.json  (mock realista e consistente)
  - index.html + pages/*.html (template único)
  - assets/images/* (logo, favicons, OG, placeholders) e manifest.json

Uso:  python tools/build.py
"""
from __future__ import annotations

import json
import random
from datetime import date
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
rng = random.Random(42)
VERSION = "1.1.3"
UPDATED = "2026-12-03"
SITE = "http://45.40.99.65/"

# ---------------------------------------------------------------------------
# DADOS
# ---------------------------------------------------------------------------
ELEMENTS = ["Fogo", "Água", "Vento", "Terra", "Raio"]
ROLES = ["DPS", "Tank", "Suporte", "Controle", "Híbrido"]
QUALITIES = ["UR", "SSR", "SR", "R"]

# (nome, qualidade, elemento, função, tags)
NINJAS = [
    ("Itachi·Susanoo", "UR", "Fogo", "DPS", ["Uchiha", "Akatsuki", "Sharingan"]),
    ("Madara no Auge", "UR", "Fogo", "Híbrido", ["Uchiha", "Lenda", "Sharingan"]),
    ("Indra·Olho de Fada", "UR", "Raio", "DPS", ["Ōtsutsuki", "Lenda"]),
    ("Vontade de Kaguya", "UR", "Terra", "Controle", ["Ōtsutsuki", "Lenda"]),
    ("Nagato", "UR", "Água", "Controle", ["Akatsuki", "Rinnegan", "Uzumaki"]),
    ("Naruto·Modo Sábio", "UR", "Vento", "DPS", ["Uzumaki", "Sábio", "Time 7"]),
    ("Sasuke·Susanoo", "UR", "Raio", "DPS", ["Uchiha", "Time 7", "Sharingan"]),
    ("Hashirama Senju", "UR", "Terra", "Tank", ["Senju", "Hokage", "Lenda"]),
    ("Minato·Ressurreição", "UR", "Raio", "DPS", ["Hokage", "Namikaze"]),
    ("Kakashi Kamui", "UR", "Raio", "Híbrido", ["Hatake", "Sharingan", "Time 7"]),
    ("Obito·Jinchuriki", "UR", "Fogo", "Controle", ["Uchiha", "Akatsuki"]),
    ("Kurama·Naruto", "UR", "Fogo", "Tank", ["Uzumaki", "Bijuu"]),
    ("Jiraiya·Sábio", "SSR", "Fogo", "Suporte", ["Sannin", "Sábio"]),
    ("Tsunade·Hokage", "SSR", "Terra", "Suporte", ["Sannin", "Senju", "Hokage"]),
    ("Orochimaru (Akatsuki)", "SSR", "Vento", "Controle", ["Sannin", "Akatsuki"]),
    ("Mei Terumi", "SSR", "Água", "DPS", ["Kage", "Névoa"]),
    ("Quarto Raikage", "SSR", "Raio", "Tank", ["Kage", "Nuvem"]),
    ("Shisui Uchiha", "SSR", "Fogo", "Controle", ["Uchiha", "Sharingan"]),
    ("Konan·Sapo", "SSR", "Vento", "Suporte", ["Akatsuki", "Chuva"]),
    ("Kisame·Fusão Samehada", "SSR", "Água", "Tank", ["Akatsuki", "Névoa"]),
    ("Gaara·Grande Guerra", "SSR", "Terra", "Tank", ["Kage", "Areia", "Bijuu"]),
    ("Sakura·Byakugo", "SSR", "Terra", "Suporte", ["Time 7", "Médica"]),
    ("Gai·Portão da Morte", "SSR", "Fogo", "DPS", ["Taijutsu", "Folha"]),
    ("Tobirama Senju", "SSR", "Água", "Híbrido", ["Senju", "Hokage"]),
    ("Kabuto·Manto de Serpente", "SSR", "Terra", "Suporte", ["Sábio", "Médica"]),
    ("Onoki·Grande Guerra", "SSR", "Terra", "Controle", ["Kage", "Pedra"]),
    ("Hinata·Conto de Natal", "SSR", "Água", "Suporte", ["Hyuga", "Byakugan", "Festival"]),
    ("Minato·Festival da Primavera", "SSR", "Vento", "DPS", ["Hokage", "Festival"]),
    ("Kakashi·ANBU", "SR", "Raio", "DPS", ["Hatake", "ANBU"]),
    ("Itachi·ANBU", "SR", "Fogo", "Controle", ["Uchiha", "ANBU"]),
    ("Jiraiya Jovem", "SR", "Fogo", "Híbrido", ["Sannin"]),
    ("Sasuke·Selo Amaldiçoado", "SR", "Raio", "DPS", ["Uchiha", "Time 7"]),
    ("Hidan·Possessão", "SR", "Terra", "Híbrido", ["Akatsuki", "Imortal"]),
    ("Kakuzu", "SR", "Terra", "Tank", ["Akatsuki", "Imortal"]),
    ("Deidara", "SR", "Terra", "DPS", ["Akatsuki", "Pedra"]),
    ("Sasori", "SR", "Vento", "Controle", ["Akatsuki", "Areia"]),
    ("Neji Hyuga", "SR", "Vento", "Controle", ["Hyuga", "Byakugan", "Folha"]),
    ("Shikamaru Nara", "SR", "Terra", "Controle", ["Nara", "Folha"]),
    ("Temari", "SR", "Vento", "DPS", ["Areia"]),
    ("Kankuro", "SR", "Vento", "Controle", ["Areia"]),
    ("Yamato", "SR", "Terra", "Tank", ["ANBU", "Folha"]),
    ("Hinata·Festival de Verão", "SR", "Água", "Suporte", ["Hyuga", "Festival"]),
    ("Boruto Uzumaki", "SR", "Vento", "Híbrido", ["Uzumaki", "Nova Geração"]),
    ("Zetsu", "R", "Terra", "Controle", ["Akatsuki"]),
    ("Rock Lee", "R", "Vento", "DPS", ["Taijutsu", "Folha"]),
    ("Sai", "R", "Água", "Suporte", ["ANBU", "Folha"]),
    ("Kiba Inuzuka", "R", "Terra", "DPS", ["Folha"]),
    ("Ino Yamanaka", "R", "Vento", "Suporte", ["Folha", "Médica"]),
    ("Choji Akimichi", "R", "Terra", "Tank", ["Folha"]),
    ("Tenten", "R", "Raio", "DPS", ["Folha"]),
]

ULTS = {
    "Fogo": ["Amaterasu", "Estilo Fogo: Grande Bola de Fogo", "Chamas do Dragão", "Fênix Flamejante", "Inferno Carmesim"],
    "Água": ["Dragão de Água", "Prisão de Água", "Tubarão Gigante", "Onda Explosiva", "Névoa Oculta"],
    "Vento": ["Rasenshuriken", "Lâmina de Vento", "Grande Rajada", "Foice do Vácuo", "Tornado Celeste"],
    "Terra": ["Muralha de Terra", "Golem de Pedra", "Partícula Liberada", "Avalanche", "Florescer de Madeira"],
    "Raio": ["Chidori", "Kirin", "Armadura de Raio", "Trovão Negro", "Lâmina Relâmpago"],
}
PASSIVES = {
    "DPS": ("Instinto Assassino", "Aumenta o dano crítico em {a}% e, ao derrotar um inimigo, recupera {b}% de chakra."),
    "Tank": ("Vontade Inabalável", "Reduz o dano recebido em {a}% e provoca o inimigo mais forte por {b} turno(s) no início da batalha."),
    "Suporte": ("Chakra Curativo", "No fim de cada turno cura o aliado com menos vida em {a}% do ataque e remove {b} efeito negativo."),
    "Controle": ("Olhar Paralisante", "Ataques têm {a}% de chance de atordoar por {b} turno(s)."),
    "Híbrido": ("Fluxo Adaptativo", "Ganha {a}% de ataque quando acima de 50% de vida e {a}% de defesa abaixo; dura {b} turnos."),
}
OBTAIN = {
    "UR": "Invocação limitada em eventos de Gacha; fragmentos no Festival e na Loja de Honra (rotativa).",
    "SSR": "Invocação de Ninjas (comum e avançada), Loja de Honra e marcos de eventos.",
    "SR": "Missões de Elite (fragmentos), Loja de Guilda e baús de eventos de login.",
    "R": "Campanha principal, recompensas de login e Loja de Amizade.",
}
Q_MULT = {"UR": 1.0, "SSR": 0.86, "SR": 0.74, "R": 0.62}
ROLE_W = {
    "DPS": (0.75, 1.0, 0.6, 0.9), "Tank": (1.0, 0.6, 1.0, 0.6), "Suporte": (0.8, 0.65, 0.75, 0.8),
    "Controle": (0.75, 0.8, 0.7, 1.0), "Híbrido": (0.85, 0.85, 0.8, 0.8),
}


def make_ninjas():
    out = []
    for i, (name, q, el, role, tags) in enumerate(NINJAS, 1):
        m = Q_MULT[q]
        w = ROLE_W[role]
        j = lambda: rng.uniform(0.93, 1.06)  # noqa: E731
        stats = {
            "hp": int(58000 * m * w[0] * j()) // 10 * 10,
            "atk": int(5800 * m * w[1] * j()) // 5 * 5,
            "def": int(2900 * m * w[2] * j()) // 5 * 5,
            "spd": int(140 * (0.8 + 0.2 * m) * w[3] * j()),
        }
        pname, ptxt = PASSIVES[role]
        a = {"UR": 30, "SSR": 24, "SR": 18, "R": 12}[q] + rng.randint(-3, 4)
        ult = ULTS[el][i % len(ULTS[el])]
        ult_pct = int(220 * m + rng.randint(0, 80))
        targets = {"DPS": "um inimigo", "Tank": "a linha de frente inimiga", "Suporte": "todos os inimigos",
                   "Controle": "a linha de trás inimiga", "Híbrido": "dois inimigos aleatórios"}[role]
        out.append({
            "id": f"n{i}", "name": name, "quality": q, "element": el, "role": role, "tags": tags,
            "stats": stats,
            "skills": [
                {"type": "Passiva", "name": pname, "desc": ptxt.format(a=a, b=1 + (q in ("UR", "SSR")))},
                {"type": "Ultimate", "name": ult,
                 "desc": f"Causa {ult_pct}% do ataque como dano de {el} em {targets}"
                         + (" e aplica Queimadura por 2 turnos." if el == "Fogo" else
                            " e reduz a velocidade em 20%." if el == "Água" else
                            " ignorando 25% da defesa." if el == "Vento" else
                            " e concede escudo de 15% da vida ao usuário." if el == "Terra" else
                            " com 30% de chance de paralisar.")},
            ],
            "obtain": OBTAIN[q],
            "synergy": [],
            "isNew": i in (3, 4, 27, 28),
            "isPopular": i in (1, 2, 6, 7, 9, 13),
        })
    # Retratos de corpo inteiro (opcionais): assets/images/ninjas/<id>.png|webp
    portraits = ROOT / "assets" / "images" / "ninjas"
    for n in out:
        for ext in ("webp", "png", "jpg"):
            if (portraits / f"{n['id']}.{ext}").exists():
                n["image"] = f"assets/images/ninjas/{n['id']}.{ext}"
                break
        if (portraits / "heads" / f"{n['id']}.webp").exists():
            n["head"] = f"assets/images/ninjas/heads/{n['id']}.webp"
    for n in out:  # sinergias: tags em comum, depois mesmo elemento
        scored = []
        for o in out:
            if o is n:
                continue
            s = 2 * len(set(n["tags"]) & set(o["tags"])) + (o["element"] == n["element"])
            if s:
                scored.append((s, QUALITIES.index(o["quality"]), o["id"]))
        scored.sort(key=lambda t: (-t[0], t[1]))
        n["synergy"] = [t[2] for t in scored[:3]]
    return out


ITEM_IMG_DIR = ROOT / "assets" / "images" / "items"
ITEM_ICONS = {
    "Pergaminho de Invocação": "5085", "Pergaminho de Invocação Avançada": "5964", "Poção de Chakra": "2037",
    "Pílula de Soldado": "8371", "Ramen Ichiraku": "6268", "Pergaminho de EXP (P)": "4003",
    "Pergaminho de EXP (M)": "3058", "Pergaminho de EXP (G)": "5776", "Baú de Fragmentos SSR": "3206",
    "Baú de Fragmentos UR": "3217", "Cupom de Invocação": "5800", "Elixir de Estamina": "3301",
    "Pílula de Sangue": "4013", "Bolsa de Ouro": "3044", "Pergaminho de Talento": "3019",
    "Selo de Regressão": "3000", "Bilhete de Arena": "8440", "Bilhete de Masmorra": "5718",
    "Baú de Equipamento": "3158", "Caixa de Presente de Festival": "3135",
    "Pedra de Refino": "8500", "Pedra de Refino Superior": "8506", "Pó de Promoção": "8376",
    "Cristal de Evolução": "5665", "Selo de Mão: Tigre": "2176", "Selo de Mão: Dragão": "2179",
    "Minério de Chakra": "2101", "Pena de Corvo": "1102204", "Escama de Tubarão": "2112",
    "Essência Selada": "4008", "Pergaminho Rasgado": "2143", "Núcleo de Bijuu": "5767",
    "Tinta Mágica": "8464", "Fio de Chakra": "2164", "Osso de Invocação": "2122",
    "Folha da Vila": "7044", "Areia de Ferro": "2028", "Chama Negra": "5327",
    "Kunai Afiada": "2008", "Shuriken Gigante": "2035", "Samehada": "2131", "Leque de Batalha": "2034",
    "Protetor de Testa": "2073", "Máscara ANBU": "2104701", "Colete Chunin": "2071",
    "Manto da Akatsuki": "2174", "Armadura Samurai": "2068", "Sandálias Ninja": "2069",
    "Botas do Vento": "2072", "Anel do Rinnegan": "2184", "Colar da Primeira": "8375",
    "Bracelete de Chakra": "2045", "Pergaminho de Selamento": "2076",
    "Ouro": "4001", "Cristais": "6051", "Honra": "8350", "Moeda de Guilda": "8303", "Moeda de Arena": "3229",
    "Ficha de Festival": "5018", "Medalha de Expedição": "8446", "Pontos de Amizade": "5060",
    "Moeda do Mercado Negro": "4067", "Brasão de Torneio": "3223", "Selo VIP": "4039",
    "Fichas da Torre": "8448", "Moeda de Invocação": "4002", "Estrela Ninja": "4004", "Moeda Antiga": "5100",
}
# Peças por conjunto, na ordem das peças (Arma, Elmo, Armadura, Botas) ou (Anel, Colar)
SET_ICONS = {
    "Susanoo": ["2199", "2067", "2068", "2075"], "Akatsuki": ["2029", "2173", "2174", "2172"],
    "Sannin": ["2116", "2070", "2023", "2069"], "Hokage": ["2126", "2170", "2071", "2072"],
    "ANBU": ["2083", "2104701", "2074", "2175"], "Sábio": ["2159", "2167", "2168", "2169"],
    "Raikage": ["2198", "2014", "2017", "2039"], "Samehada": ["2163", "2073", "2123", "2075"],
    "Rinnegan": ["2184", "8375"], "Byakugan": ["2186", "2079"], "Uzumaki": ["2190", "5614"],
    "Kage da Areia": ["2189", "2196"],
}


def make_items(ninjas):
    rar = ["Comum", "Raro", "Épico", "Lendário"]
    consum = [
        ("Pergaminho de Invocação", "Realiza uma invocação na Invocação de Ninjas.", "Lendário"),
        ("Pergaminho de Invocação Avançada", "Invocação com chance aumentada de ninjas SSR e UR.", "Lendário"),
        ("Poção de Chakra", "Recupera 60 de estamina para missões e campanha.", "Raro"),
        ("Pílula de Soldado", "Concede +10% de ataque à equipe por 30 minutos.", "Raro"),
        ("Ramen Ichiraku", "Restaura 30 de estamina. Pode ser comido 3 vezes por dia.", "Comum"),
        ("Pergaminho de EXP (P)", "Concede 1.000 de experiência a um ninja.", "Comum"),
        ("Pergaminho de EXP (M)", "Concede 5.000 de experiência a um ninja.", "Raro"),
        ("Pergaminho de EXP (G)", "Concede 20.000 de experiência a um ninja.", "Épico"),
        ("Baú de Fragmentos SSR", "Escolha 10 fragmentos de um ninja SSR da lista.", "Épico"),
        ("Baú de Fragmentos UR", "Escolha 10 fragmentos de um ninja UR da lista.", "Lendário"),
        ("Cupom de Invocação", "Desconto de 50% em uma invocação múltipla.", "Épico"),
        ("Elixir de Estamina", "Recupera toda a estamina instantaneamente.", "Épico"),
        ("Pílula de Sangue", "Revive um ninja derrotado na Expedição.", "Raro"),
        ("Bolsa de Ouro", "Contém entre 50.000 e 200.000 de ouro.", "Comum"),
        ("Pergaminho de Talento", "Reinicia os pontos de talento de um ninja.", "Épico"),
        ("Selo de Regressão", "Devolve 100% dos recursos investidos em um ninja.", "Lendário"),
        ("Bilhete de Arena", "Uma tentativa extra na Arena.", "Comum"),
        ("Bilhete de Masmorra", "Uma entrada extra nas Masmorras de Recursos.", "Comum"),
        ("Baú de Equipamento", "Contém uma peça de equipamento aleatória Épica ou superior.", "Épico"),
        ("Caixa de Presente de Festival", "Recompensa aleatória do evento sazonal ativo.", "Raro"),
    ]
    mats = [
        ("Pedra de Refino", "Usada para refinar equipamentos (+1 a +5).", "Raro"),
        ("Pedra de Refino Superior", "Refina equipamentos de +6 a +10.", "Épico"),
        ("Pó de Promoção", "Material para promover ninjas de patente.", "Comum"),
        ("Cristal de Evolução", "Necessário para evoluir ninjas para 6 e 7 estrelas.", "Lendário"),
        ("Selo de Mão: Tigre", "Selo de mão usado para desbloquear técnicas.", "Raro"),
        ("Selo de Mão: Dragão", "Selo de mão raro para técnicas de nível alto.", "Épico"),
        ("Minério de Chakra", "Matéria-prima para forjar equipamentos.", "Comum"),
        ("Pena de Corvo", "Material de evolução de ninjas Uchiha.", "Épico"),
        ("Escama de Tubarão", "Material de evolução de ninjas da Névoa.", "Raro"),
        ("Essência Selada", "Usada no Selo Amaldiçoado e na megaevolução.", "Lendário"),
        ("Pergaminho Rasgado", "Junte 10 para formar um Pergaminho de Invocação.", "Comum"),
        ("Núcleo de Bijuu", "Material de despertar de ninjas Jinchuriki.", "Lendário"),
        ("Tinta Mágica", "Usada para criar selos de mão.", "Comum"),
        ("Fio de Chakra", "Material de forja para acessórios.", "Raro"),
        ("Osso de Invocação", "Material para despertar invocações de sapo e serpente.", "Épico"),
        ("Folha da Vila", "Material comum de promoção de ninjas da Folha.", "Comum"),
        ("Areia de Ferro", "Material de evolução de ninjas da Areia.", "Raro"),
        ("Chama Negra", "Material raro que reforça técnicas de Fogo.", "Lendário"),
    ]
    frag = [(f"Fragmento de {n['name']}", f"Junte 80 fragmentos para recrutar {n['name']} ou subir suas estrelas.",
             {"UR": "Lendário", "SSR": "Épico", "SR": "Raro", "R": "Comum"}[n["quality"]]) for n in ninjas[:12]]
    equips = [
        ("Kunai Afiada", "Arma básica. +120 de ataque.", "Comum"),
        ("Shuriken Gigante", "Arma de arremesso. +340 de ataque, +3% crítico.", "Raro"),
        ("Samehada", "Espada viva que absorve chakra. +900 de ataque.", "Lendário"),
        ("Leque de Batalha", "Arma de vento. +520 de ataque, +5% precisão.", "Épico"),
        ("Protetor de Testa", "Cabeça. +800 de vida.", "Comum"),
        ("Máscara ANBU", "Cabeça. +1.900 de vida, +4% esquiva.", "Épico"),
        ("Colete Chunin", "Corpo. +260 de defesa.", "Comum"),
        ("Manto da Akatsuki", "Corpo. +620 de defesa, +6% resistência.", "Lendário"),
        ("Armadura Samurai", "Corpo. +480 de defesa.", "Épico"),
        ("Sandálias Ninja", "Pés. +6 de velocidade.", "Comum"),
        ("Botas do Vento", "Pés. +14 de velocidade.", "Épico"),
        ("Anel do Rinnegan", "Acessório. +8% de dano de habilidade.", "Lendário"),
        ("Colar da Primeira", "Acessório. +6% de vida, +4% de cura.", "Épico"),
        ("Bracelete de Chakra", "Acessório. +40 de chakra inicial.", "Raro"),
        ("Pergaminho de Selamento", "Acessório. +5% de chance de controle.", "Raro"),
    ]
    moedas = [
        ("Ouro", "Moeda básica para subir nível e forjar.", "Comum"),
        ("Cristais", "Moeda premium para invocações e loja.", "Lendário"),
        ("Honra", "Ganha na Arena; troca por fragmentos na Loja de Honra.", "Épico"),
        ("Moeda de Guilda", "Ganha em atividades de guilda.", "Raro"),
        ("Moeda de Arena", "Ganha em batalhas PvP.", "Raro"),
        ("Ficha de Festival", "Moeda do evento sazonal ativo.", "Raro"),
        ("Medalha de Expedição", "Ganha na Expedição Ninja.", "Raro"),
        ("Pontos de Amizade", "Trocados entre amigos todos os dias.", "Comum"),
        ("Moeda do Mercado Negro", "Usada no Mercado Negro rotativo.", "Épico"),
        ("Brasão de Torneio", "Recompensa do Torneio Ninja.", "Épico"),
        ("Selo VIP", "Acumula experiência VIP.", "Lendário"),
        ("Fichas da Torre", "Ganha na Torre Infinita.", "Raro"),
        ("Moeda de Invocação", "Troca na Loja de Invocação.", "Épico"),
        ("Estrela Ninja", "Pontos do passe de temporada.", "Raro"),
        ("Moeda Antiga", "Moeda de eventos de colecionador.", "Lendário"),
    ]
    sources = {
        "Consumível": ["Loja", "Evento", "Login diário", "Campanha", "Loja/Evento", "Passe de temporada"],
        "Material": ["Masmorras de Recursos", "Expedição", "Missões de Elite", "Decomposição", "Loja de Guilda"],
        "Equipamento": ["Forja", "Masmorra de Equipamento", "Baú de Equipamento", "Evento", "Mercado Negro"],
        "Moeda": ["Campanha", "Arena", "Guilda", "Evento", "Recarga", "Torre Infinita"],
    }
    items = []
    for typ, rows in (("Consumível", consum), ("Material", mats + frag), ("Equipamento", equips), ("Moeda", moedas)):
        for name, desc, r in rows:
            assert r in rar
            items.append({"id": f"i{len(items) + 1}", "name": name, "type": typ, "rarity": r,
                          "description": desc, "source": rng.choice(sources[typ])})
    # Ícones do jogo escolhidos pela aparência (assets/images/items/<código>.webp)
    for it in items:
        code = ITEM_ICONS.get(it["name"])
        if code and (ITEM_IMG_DIR / f"{code}.webp").exists():
            it["image"] = f"assets/images/items/{code}.webp"
    for it, n in zip(items[38:50], ninjas[:12]):  # fragmentos usam o rosto do ninja
        if n.get("head"):
            it["image"] = n["head"]
    return items


def make_equipments():
    sets = [
        ("Susanoo", "DPS", 4, "fa-fire", "+15% de ataque", "Ultimate causa +30% de dano e ignora 20% da defesa"),
        ("Akatsuki", "Controle", 4, "fa-cloud", "+12% de precisão de controle", "Controles duram 1 turno a mais (1x por batalha)"),
        ("Sannin", "Suporte", 4, "fa-scroll", "+15% de cura", "Ao curar, concede escudo de 10% da vida"),
        ("Hokage", "Tank", 4, "fa-hat-wizard", "+18% de vida", "Recebe 25% menos dano de habilidades em área"),
        ("ANBU", "DPS", 4, "fa-mask", "+10% de crítico", "Críticos têm 25% de chance de agir de novo"),
        ("Sábio", "Híbrido", 4, "fa-leaf", "+10% de ataque e defesa", "Recupera 15 de chakra por turno"),
        ("Raikage", "Tank", 4, "fa-bolt", "+15% de defesa", "Contra-ataca com 80% do ataque ao ser atingido"),
        ("Samehada", "Híbrido", 4, "fa-fish", "+12% de roubo de vida", "Absorve 20 de chakra do alvo a cada acerto"),
        ("Rinnegan", "Controle", 2, "fa-eye", "+10% de dano de habilidade", None),
        ("Byakugan", "Suporte", 2, "fa-eye-low-vision", "+12% de esquiva para aliados adjacentes", None),
        ("Uzumaki", "Tank", 2, "fa-circle-notch", "+20% de vida máxima", None),
        ("Kage da Areia", "Controle", 2, "fa-hourglass-half", "+8% de resistência a controle", None),
    ]
    pieces4 = [("Arma", "Principal", "fa-khanda", ("Ataque", lambda: f"+{rng.randint(5, 9) * 100}")),
               ("Elmo", "Cabeça", "fa-helmet-safety", ("Vida", lambda: f"+{rng.randint(15, 30) * 100}")),
               ("Armadura", "Corpo", "fa-shirt", ("Defesa", lambda: f"+{rng.randint(4, 8) * 80}")),
               ("Botas", "Pés", "fa-shoe-prints", ("Velocidade", lambda: f"+{rng.randint(8, 16)}"))]
    pieces2 = [("Anel", "Acessório", "fa-ring", ("Dano de habilidade", lambda: f"+{rng.randint(4, 9)}%")),
               ("Colar", "Acessório", "fa-gem", ("Vida", lambda: f"+{rng.randint(4, 9)}%"))]
    subs = ["Crítico", "Dano crítico", "Precisão", "Esquiva", "Resistência", "Ataque %", "Vida %", "Defesa %", "Velocidade"]
    out = []
    for i, (name, role, count, icon, b2, b4) in enumerate(sets, 1):
        plist = pieces4 if count == 4 else pieces2
        ps = []
        for piece, slot, picon, (stat, fn) in plist:
            ps.append({
                "piece": f"{piece} {name}", "slot": slot, "icon": picon,
                "mainStat": {"name": stat, "value": fn()},
                "subStats": [{"name": s, "value": f"+{rng.randint(2, 9)}{'' if s == 'Velocidade' else '%'}"}
                             for s in rng.sample(subs, 3)],
                "level": rng.choice([60, 70, 80, 90, 100]), "refine": rng.randint(0, 10),
            })
        for p, code in zip(ps, SET_ICONS.get(name, [])):
            if (ITEM_IMG_DIR / f"{code}.webp").exists():
                p["image"] = f"assets/images/items/{code}.webp"
        bonus = {"2": b2}
        if b4:
            bonus["4"] = b4
        out.append({"id": f"e{i}", "set": name, "role": role, "icon": icon, "pieceCount": count,
                    "pieces": ps, "setBonus": bonus})
    return out


SYSTEMS = [
    ("Combate", "fa-khanda", [
        ("formacao", "Formação", "fa-chess-board", "Seis espaços em duas linhas: a frente recebe mais dano, a trás causa mais dano à distância.",
         ["A linha da frente (posições 1–3) é atacada primeiro por padrão. Coloque Tanks e Híbridos resistentes ali.",
          "Bônus de formação são ativados quando ninjas com tags em comum ficam lado a lado."]),
        ("chakra", "Sistema de Chakra", "fa-fire-flame-curved", "Cada ninja começa com chakra e ganha 25 por turno; a Ultimate dispara com 100.",
         ["Receber dano também gera chakra (5 por golpe). Suportes podem doar chakra para acelerar Ultimates aliadas.",
          "Efeitos de 'Selar chakra' impedem o ganho por 1 turno — prioridade para Controles."]),
        ("selos", "Selos de mão e decomposição", "fa-hands", "Selos de mão desbloqueiam técnicas extras; itens repetidos podem ser decompostos.",
         ["Cada ninja tem 3 espaços de selo. Combinações certas ativam um bônus oculto.",
          "Decompor devolve 60% dos materiais usados."]),
        ("elementos", "Elementos e vantagens", "fa-yin-yang", "Fogo > Vento > Raio > Terra > Água > Fogo. Vantagem concede +25% de dano.",
         ["A vantagem elemental também aumenta a chance de controle em 10%.",
          "Ninjas Híbridos recebem só metade da desvantagem elemental."]),
    ]),
    ("Progressão", "fa-arrow-trend-up", [
        ("nivel", "Nível, promoção e patente", "fa-chevron-up", "Suba nível com EXP e ouro; a cada 10 níveis é preciso promover com Pó de Promoção.",
         ["O nível máximo acompanha o nível da conta.", "A patente (até Kage) libera atributos percentuais."]),
        ("estrelas", "Estrelas e evolução", "fa-star", "Fragmentos sobem estrelas (até 5); Cristais de Evolução levam a 6 e 7 estrelas.",
         ["Cada estrela aumenta os atributos base em ~12%.", "Na 7ª estrela a Ultimate ganha um efeito adicional."]),
        ("talentos", "Talentos", "fa-sitemap", "Árvore de talentos por função, com pontos ganhos a cada promoção.",
         ["Os talentos podem ser reiniciados com Pergaminho de Talento.", "A última linha da árvore é exclusiva de UR."]),
        ("regredir", "Regredir (recuperar o investido)", "fa-rotate-left", "Devolve 100% dos recursos de um ninja usando Selo de Regressão.",
         ["Fragmentos usados em estrelas voltam como fragmentos do mesmo ninja.", "Não há custo em ouro."]),
        ("selo-amaldicoado", "Selo Amaldiçoado e megaevolução", "fa-dragon", "Disponível para ninjas selecionados: libera uma segunda forma com nova Ultimate.",
         ["Requer Essência Selada e o ninja em 6 estrelas.", "A forma megaevoluída dura até o fim da batalha."]),
    ]),
    ("Social", "fa-user-group", [
        ("amigos", "Amigos", "fa-handshake", "Adicione até 50 amigos e troque Pontos de Amizade todos os dias.",
         ["Você pode pegar emprestado o ninja de apoio de um amigo na campanha.", "Pontos de Amizade compram fragmentos R e SR."]),
        ("apoio", "Equipe de apoio", "fa-people-arrows", "Ninjas fora da formação dão uma fração dos atributos à equipe principal.",
         ["São 4 espaços de apoio, liberados por nível da conta.", "Apoio com o mesmo elemento rende +5% extra."]),
        ("chat", "Chat e Chat Ryzen", "fa-comments", "Chat mundial, de guilda e privado, e o Chat Ryzen para a comunidade fora do jogo.",
         ["Respeite as regras: links de terceiros são bloqueados.", "O Chat Ryzen tem canais de dúvidas e trocas de dicas."]),
    ]),
    ("Economia", "fa-coins", [
        ("invocacao", "Invocação de Ninjas", "fa-scroll", "Use Pergaminhos ou Cristais para invocar ninjas. Garantia de SSR a cada 30 invocações.",
         ["Banners limitados têm garantia de UR em 90 invocações; a contagem passa para o próximo banner do mesmo tipo.",
          "Ninjas repetidos viram fragmentos."]),
        ("lojas", "Lojas", "fa-store", "Loja geral, de Honra, de Guilda, de Amizade e o Mercado Negro rotativo.",
         ["O Mercado Negro renova a cada 6 horas.", "A Loja de Honra tem fragmentos UR em rotação semanal."]),
        ("vip", "VIP e passe de temporada", "fa-crown", "Níveis VIP dão benefícios permanentes; o passe dá recompensas por missões diárias.",
         ["O passe gratuito também rende fragmentos SSR.", "VIP 3+ libera varredura rápida."]),
    ]),
    ("PvP", "fa-trophy", [
        ("arena", "Arena", "fa-ranking-star", "Batalhas assíncronas contra defesas de outros jogadores; temporadas de 2 semanas.",
         ["Recompensas diárias às 21h (horário de Brasília) conforme a posição.", "A defesa usa sua formação salva."]),
        ("torneio", "Torneio Ninja", "fa-medal", "Competição semanal ao vivo em chaves de 64 jogadores.",
         ["Inscrição de segunda a quarta; lutas de quinta a domingo.", "Formação e ordem podem ser trocadas entre rodadas."]),
    ]),
    ("Guildas", "fa-flag", [
        ("guilda", "Guilda", "fa-house-flag", "Crie ou entre em uma guilda para doações diárias, loja e bônus de atributos.",
         ["Guildas sobem de nível com doações e liberam até 40 membros.", "Membros inativos por 7 dias podem ser removidos."]),
        ("guerra-guildas", "Guerra de Guildas", "fa-chess-rook", "Guildas disputam territórios em batalhas de 3 dias.",
         ["Cada membro tem 3 ataques por dia.", "Territórios conquistados geram Moeda de Guilda por hora."]),
        ("expedicao", "Expedição de Guilda", "fa-route", "Chefe cooperativo semanal: o dano de todos os membros soma.",
         ["Recompensas por marcos de dano total.", "O chefe muda de elemento toda semana."]),
    ]),
]


def make_systems():
    return [{"category": c, "icon": ic, "items": [
        {"id": i, "title": t, "icon": ico, "summary": s, "detail": d} for i, t, ico, s, d in items]}
        for c, ic, items in SYSTEMS]


EVENTS = [
    ("Festival de Inverno", "Sazonal", "2026-12-01", "2026-12-31", "Colete Fichas de Festival em missões diárias e troque por fragmentos e skins de inverno."),
    ("Invocação Limitada: Itachi·Susanoo", "Gacha", "2026-11-28", "2026-12-10", "Banner com taxa aumentada de Itachi·Susanoo e garantia em 90 invocações."),
    ("Arena de Elite — Temporada 7", "PvP", "2026-11-15", "2026-12-15", "Temporada ranqueada da Arena com recompensas por divisão."),
    ("Login de Dezembro", "Login", "2026-12-01", "2026-12-28", "Entre todos os dias e ganhe até 28 recompensas, incluindo um baú UR."),
    ("Guerra de Guildas: Vale do Fim", "Guilda", "2026-12-02", "2026-12-09", "Conquiste territórios do Vale do Fim junto com sua guilda."),
    ("Natal Shinobi", "Sazonal", "2026-12-20", "2027-01-05", "Árvore de presentes coletiva: quanto mais o servidor participar, melhores as recompensas."),
    ("Invocação Limitada: Madara no Auge", "Gacha", "2026-12-12", "2026-12-22", "Banner limitado de Madara no Auge com missão de fragmentos."),
    ("Torneio Ninja de Natal", "PvP", "2026-12-16", "2026-12-23", "Torneio especial com chaves de 64 e brasões em dobro."),
    ("Ano Novo Ninja", "Login", "2026-12-31", "2027-01-14", "Login de 14 dias com pergaminhos de invocação avançada."),
    ("Desafio da Torre Infinita", "Desafio", "2027-01-08", "2027-01-31", "Suba andares da Torre com regras especiais a cada 5 andares."),
    ("Halloween Ninja", "Sazonal", "2026-10-25", "2026-11-08", "Doces ou travessuras: derrote fantasmas e troque abóboras."),
    ("Invocação Limitada: Minato", "Gacha", "2026-11-10", "2026-11-24", "Banner limitado de Minato·Ressurreição."),
    ("Expedição de Guilda: Chefe Kurama", "Guilda", "2026-11-01", "2026-11-20", "Chefe cooperativo da guilda com recompensas por marco de dano."),
    ("Desafio do Exame Chunin", "Desafio", "2026-10-15", "2026-11-15", "Três fases de desafio com ninjas emprestados."),
    ("Black Friday Ninja", "Sazonal", "2026-11-24", "2026-11-30", "Pacotes com desconto e missões de gasto de cristais."),
]
EV_REWARDS = {
    "Sazonal": ["Ficha de Festival ×500", "Skin exclusiva", "Fragmento UR ×20", "Cristais ×800", "Moldura de perfil"],
    "Gacha": ["Ninja UR limitado", "Pergaminho de Invocação ×10", "Fragmento UR ×30", "Título exclusivo"],
    "PvP": ["Honra ×3.000", "Brasão de Torneio ×20", "Moldura de campeão", "Cristais ×1.000"],
    "Login": ["Pergaminho de Invocação ×5", "Baú de Fragmentos UR", "Ouro ×500.000", "Elixir de Estamina ×3"],
    "Guilda": ["Moeda de Guilda ×2.000", "Baú de Equipamento ×3", "Pedra de Refino Superior ×10", "Título de guilda"],
    "Desafio": ["Fichas da Torre ×600", "Cristal de Evolução ×2", "Essência Selada", "Cristais ×600"],
}


def make_events():
    out = []
    for i, (title, typ, start, end, desc) in enumerate(EVENTS, 1):
        today = UPDATED
        status = "upcoming" if today < start else "ended" if today > end else "active"
        rew = EV_REWARDS[typ]
        out.append({
            "id": f"ev{i}", "title": title, "type": typ, "status": status, "start": start, "end": end,
            "description": desc, "rewards": rew,
            "rules": {
                "requirements": ["Conta nível 25 ou superior", "Campanha capítulo 5 concluído"] +
                                (["Fazer parte de uma guilda há pelo menos 24 h"] if typ == "Guilda" else []) +
                                (["Ter uma formação de defesa salva na Arena"] if typ == "PvP" else []),
                "missions": {
                    "Sazonal": ["Complete 5 missões diárias", "Derrote 30 inimigos de evento", "Gaste 300 de estamina"],
                    "Gacha": ["Faça 10 invocações no banner", "Faça 50 invocações no banner", "Suba o ninja do banner para 3 estrelas"],
                    "PvP": ["Vença 5 batalhas por dia", "Alcance a divisão Ouro", "Fique no top 100 no fim da temporada"],
                    "Login": ["Entre no jogo todos os dias", "Resgate a recompensa até 23h59"],
                    "Guilda": ["Use seus 3 ataques diários", "Conquiste 1 território", "Doe 3 vezes à guilda"],
                    "Desafio": ["Supere 10 andares", "Supere 30 andares", "Vença sem perder ninjas"],
                }[typ],
                "milestones": [{"goal": g, "reward": r} for g, r in zip(
                    ["Marco 1", "Marco 2", "Marco 3", "Marco final"], rew)],
                "tips": {
                    "Sazonal": ["Guarde estamina antes do evento começar.", "Priorize os fragmentos UR na loja do evento."],
                    "Gacha": ["Junte pergaminhos antes do banner para usar a garantia.", "A garantia passa para o próximo banner limitado."],
                    "PvP": ["Use um Tank com provocação na defesa.", "Ataque no fim da temporada para segurar a posição."],
                    "Login": ["Ativar lembretes evita perder um dia.", "As recompensas acumulam se você perder 1 dia (resgate atrasado)."],
                    "Guilda": ["Combinem horários no chat da guilda.", "Ataquem primeiro os territórios com defesa mais fraca."],
                    "Desafio": ["Leia as regras de cada bloco de 5 andares.", "Controles valem muito nos andares de chefe."],
                }[typ],
            },
        })
    return out


def make_tier(ninjas):
    out = []
    base_q = {"UR": 90, "SSR": 81, "SR": 71, "R": 62}
    for n in ninjas:
        for mode in ("PvE", "PvP"):
            bias = {"PvE": {"DPS": 3, "Suporte": 2}, "PvP": {"Controle": 4, "Tank": 2}}[mode].get(n["role"], 0)
            score = min(99, max(45, base_q[n["quality"]] + bias + rng.randint(-6, 6)))
            tier = "S" if score >= 90 else "A" if score >= 80 else "B" if score >= 70 else "C"
            out.append({"role": n["role"], "tier": tier, "ninjaId": n["id"], "score": score,
                        "trend": rng.choices(["up", "same", "down"], [3, 5, 2])[0],
                        "patch": rng.choice(["1.1.3", "1.1.3", "1.1.2"]), "mode": mode})
    return out


def make_teams(ninjas):
    by = {n["name"]: n["id"] for n in ninjas}
    defs = [
        ("Time Uchiha Supremo", "PvE Burst", ["Sasuke·Susanoo", "Itachi·Susanoo", "Madara no Auge", "Obito·Jinchuriki", "Shisui Uchiha", "Tsunade·Hokage"], "PvE", "Whale", True, ["Meta", "Uchiha"], "Clã Uchiha (4): +20% de dano de Fogo e +10% de crítico."),
        ("Akatsuki Imortal", "PvP Sustain", ["Kisame·Fusão Samehada", "Kakuzu", "Hidan·Possessão", "Nagato", "Konan·Sapo", "Itachi·Susanoo"], "PvP", "Whale", True, ["Meta", "Akatsuki"], "Akatsuki (6): revive o primeiro aliado derrotado com 30% de vida."),
        ("Sannin Lendários", "PvE Equilibrado", ["Gaara·Grande Guerra", "Jiraiya·Sábio", "Orochimaru (Akatsuki)", "Tsunade·Hokage", "Naruto·Modo Sábio", "Kabuto·Manto de Serpente"], "PvE", "Whale", True, ["Meta", "Sannin"], "Sannin (3): +15% de cura e +10% de ataque."),
        ("Fortaleza Senju", "PvP Defesa", ["Hashirama Senju", "Yamato", "Tobirama Senju", "Tsunade·Hokage", "Hinata·Conto de Natal", "Shikamaru Nara"], "PvP", "Whale", False, ["Defesa", "Senju"], "Senju (3): +20% de vida para a linha da frente."),
        ("Tempestade de Raio", "PvE Burst", ["Quarto Raikage", "Minato·Ressurreição", "Kakashi Kamui", "Indra·Olho de Fada", "Sasuke·Selo Amaldiçoado", "Sakura·Byakugo"], "PvE", "Whale", True, ["Meta", "Raio"], "Elemento Raio (4): +12% de velocidade."),
        ("Escola Hyuga", "PvP Controle", ["Kakuzu", "Neji Hyuga", "Hinata·Festival de Verão", "Shikamaru Nara", "Sasori", "Kankuro"], "PvP", "F2P", False, ["F2P Friendly", "Controle"], "Byakugan (2): +10% de esquiva para a equipe."),
        ("Burst do Kyuubi", "PvE Burst", ["Kurama·Naruto", "Naruto·Modo Sábio", "Boruto Uzumaki", "Minato·Festival da Primavera", "Sakura·Byakugo", "Jiraiya·Sábio"], "PvE", "Whale", True, ["Meta", "Uzumaki"], "Uzumaki (3): +25 de chakra inicial."),
        ("Controle Total", "PvP Controle", ["Gaara·Grande Guerra", "Vontade de Kaguya", "Nagato", "Onoki·Grande Guerra", "Shisui Uchiha", "Konan·Sapo"], "PvP", "Whale", True, ["Meta", "Controle"], "Kage (2): +15% de resistência a controle."),
        ("Muralha de Terra", "PvE Sustain", ["Choji Akimichi", "Yamato", "Deidara", "Kiba Inuzuka", "Onoki·Grande Guerra", "Ino Yamanaka"], "PvE", "F2P", False, ["F2P Friendly", "Terra"], "Elemento Terra (4): escudo de 10% da vida no início."),
        ("Time 7 Clássico", "PvE Equilibrado", ["Kakashi·ANBU", "Sasuke·Selo Amaldiçoado", "Sakura·Byakugo", "Sai", "Yamato", "Boruto Uzumaki"], "PvE", "F2P", False, ["F2P Friendly", "Time 7"], "Time 7 (3): +10% de ataque e +10% de defesa."),
        ("Esquadrão ANBU", "PvP Burst", ["Yamato", "Itachi·ANBU", "Kakashi·ANBU", "Sai", "Temari", "Hinata·Festival de Verão"], "PvP", "F2P", True, ["F2P Friendly", "Meta", "ANBU"], "ANBU (3): +15% de crítico na primeira rodada."),
        ("Iniciante da Folha", "PvE Campanha", ["Choji Akimichi", "Rock Lee", "Tenten", "Kiba Inuzuka", "Ino Yamanaka", "Neji Hyuga"], "PvE", "F2P", False, ["F2P Friendly", "Iniciante"], "Folha (5): +8% de todos os atributos."),
    ]
    teams = []
    for i, (name, role, members, mode, budget, meta, tags, bonus) in enumerate(defs, 1):
        teams.append({"id": f"t{i}", "name": name, "role": role, "members": [by[m] for m in members],
                      "synergyScore": rng.randint(78, 97) if meta else rng.randint(68, 86), "tags": tags,
                      "counter": [], "mode": mode, "budget": budget, "meta": meta, "formationBonus": bonus})
    names = [t["name"] for t in teams]
    for t in teams:
        t["counter"] = rng.sample([n for n in names if n != t["name"]], 2)
    return teams


FAQS = {
    "Iniciante": [
        ("Como rerollar a conta?", "Na tela inicial, toque em Configurações › Conta › Trocar servidor e crie um personagem novo. As primeiras 30 invocações do tutorial têm garantia de um SSR."),
        ("Qual é o melhor ninja para começar?", "Ninjas SSR de função Suporte, como Jiraiya·Sábio ou Tsunade·Hokage, deixam a campanha muito mais fácil e continuam úteis no fim do jogo."),
        ("Como conseguir mais estamina?", "Coma Ramen Ichiraku três vezes por dia, resgate o almoço e o jantar no login e compre Poções de Chakra na loja da guilda."),
        ("Vale a pena gastar cristais logo no início?", "Guarde para banners limitados. Gaste só em estamina dobrada nos primeiros 7 dias, quando a EXP é maior."),
        ("O que fazer todos os dias?", "Missões diárias, 5 lutas de Arena, Masmorras de Recursos, doação à guilda e troca de Pontos de Amizade."),
    ],
    "Ninjas": [
        ("Como subir as estrelas de um ninja?", "Junte fragmentos do mesmo ninja (Missões de Elite, lojas e eventos). Da 6ª estrela em diante também é preciso Cristal de Evolução."),
        ("Posso trocar a função de um ninja?", "Não. A função é fixa, mas os talentos e os selos de mão permitem adaptar o estilo."),
        ("Quem colocar na linha da frente?", "Tanks e Híbridos com muita vida. A linha da frente recebe a maior parte dos ataques normais."),
        ("O que é a megaevolução?", "Uma segunda forma liberada pelo Selo Amaldiçoado em ninjas selecionados; troca a Ultimate por uma versão mais forte."),
        ("Regredir um ninja perde alguma coisa?", "Não. O Selo de Regressão devolve 100% dos recursos, inclusive fragmentos."),
    ],
    "Itens": [
        ("Onde consigo Pedra de Refino?", "Nas Masmorras de Recursos (sábado e domingo rendem o dobro) e na Loja de Guilda."),
        ("Para que serve o Pó de Promoção?", "Para promover ninjas a cada 10 níveis e para subir a patente."),
        ("Itens expiram?", "Só itens de evento, como Fichas de Festival, que somem uma semana depois do fim do evento."),
        ("Como usar um Baú de Fragmentos?", "Abra pela Mochila e escolha o ninja; os fragmentos vão direto para o ninja escolhido."),
        ("Vale decompor equipamentos?", "Sim, os de qualidade Comum e Raro. A decomposição devolve 60% dos materiais."),
    ],
    "Eventos": [
        ("Com que frequência há banners limitados?", "Em média a cada duas semanas, alternando ninjas UR novos e reprises."),
        ("A garantia do banner passa para o próximo?", "Sim, para o próximo banner limitado do mesmo tipo."),
        ("Perdi um dia do evento de login, e agora?", "As recompensas ficam disponíveis até o fim do evento. Você pode resgatar atrasado."),
        ("Como funcionam os marcos de evento?", "Cada missão concluída soma pontos. Ao atingir um marco, a recompensa fica disponível no painel do evento."),
        ("Onde vejo os próximos eventos?", "Na página Calendário desta wiki e na aba Eventos › Próximos."),
    ],
    "Técnico": [
        ("Qual APK devo baixar, 32 ou 64 bits?", "Quase todos os celulares de 2017 para cá são 64 bits. Na dúvida, use um app como CPU-Z ou instale o de 32 bits, que roda em todos."),
        ("O jogo trava na tela de carregamento.", "Limpe o cache do app, confira se há 2 GB livres e troque entre Wi-Fi e dados móveis."),
        ("Como atualizar sem perder o progresso?", "Instale o APK novo por cima do antigo. O progresso fica salvo no servidor."),
        ("O jogo funciona em emulador?", "Sim, em emuladores com Android 9+. Ative a virtualização na BIOS para melhor desempenho."),
        ("Como reduzir o consumo de bateria?", "Em Configurações › Gráficos, escolha qualidade baixa e limite o FPS a 30."),
    ],
    "Conta": [
        ("Como vincular minha conta?", "Configurações › Conta › Vincular. Use e-mail ou Facebook para não perder a conta ao trocar de aparelho."),
        ("Esqueci a senha, e agora?", "Use 'Esqueci a senha' na tela de login. Se não receber o e-mail, abra um ticket no Discord."),
        ("Posso transferir a conta entre servidores?", "Não é possível transferir; cada servidor tem um personagem separado."),
        ("Como excluir a conta?", "Peça pelo Messenger oficial ou pelo Discord. A exclusão é definitiva após 15 dias."),
        ("Minha compra não chegou.", "Aguarde 10 minutos e reinicie o jogo. Se continuar, envie o comprovante pelo Messenger ou Discord."),
    ],
}


def make_faqs():
    out = []
    for cat, rows in FAQS.items():
        for q, a in rows:
            out.append({"id": f"f{len(out) + 1}", "category": cat, "q": q, "a": a})
    return out


LINKS = {
    "apk32": {"label": "Ninja Revolution · 32 bits", "url": "https://ninjarevolution.ryzengames.com/NinjaRevolution-1.1.3-32bits.apk",
              "version": VERSION, "size": "≈ 98 MB", "arch": "armeabi-v7a", "note": "Para aparelhos antigos ou quando o de 64 bits não instala."},
    "apk64": {"label": "Ninja Revolution · 64 bits", "url": "https://ninjarevolution.ryzengames.com/NinjaRevolution64-1.1.3-64bits.apk",
              "version": VERSION, "size": "≈ 112 MB", "arch": "arm64-v8a", "note": "Recomendado para a maioria dos celulares atuais."},
    "official": {"label": "Site oficial", "url": "https://ninjarevolution.ryzengames.com/", "description": "Notícias, downloads e recarga oficial."},
    "discord": {"label": "Discord", "url": "https://discord.gg/THx8QpXSWb", "description": "Comunidade, suporte e avisos de manutenção."},
    "chat": {"label": "Chat Ryzen", "url": "https://chat.ryzengames.com/join/ninja-revolution", "description": "Chat da comunidade Ryzen Games."},
    "facebook": {"label": "Facebook", "url": "https://www.facebook.com/profile.php?id=61594821365489", "description": "Página oficial com eventos e sorteios."},
    "messenger": {"label": "Messenger (assistente)", "url": "https://m.me/61594821365489", "description": "Tire dúvidas com o assistente oficial."},
}

CHANGELOG = [
    {"version": "1.1.3", "date": "2026-11-28", "changes": ["Novo ninja UR: Indra·Olho de Fada", "Festival de Inverno e Natal Shinobi", "Correção de travamento na Arena em aparelhos 32 bits"]},
    {"version": "1.1.2", "date": "2026-10-30", "changes": ["Torre Infinita com 30 novos andares", "Rebalanceamento de Controles no PvP", "Interface da Loja de Honra renovada"]},
    {"version": "1.1.1", "date": "2026-09-25", "changes": ["Sistema de Regressão gratuito", "Megaevolução para Sasuke e Naruto", "Melhorias de desempenho no carregamento"]},
    {"version": "1.1.0", "date": "2026-08-20", "changes": ["Guerra de Guildas", "Equipe de apoio com 4 espaços"]},
    {"version": "1.0.5", "date": "2026-07-15", "changes": ["Selos de mão e decomposição", "Novos sets: Rinnegan e Byakugan"]},
    {"version": "1.0.0", "date": "2026-06-01", "changes": ["Lançamento oficial"]},
]


def build_data():
    ninjas = make_ninjas()
    return {
        "meta": {"game": "Ninja Revolution", "version": VERSION, "updated": UPDATED},
        "ninjas": ninjas, "items": make_items(ninjas), "equipments": make_equipments(),
        "systems": make_systems(), "events": make_events(), "tierList": make_tier(ninjas),
        "teams": make_teams(ninjas), "faqs": make_faqs(), "links": LINKS, "changelog": CHANGELOG,
    }


# ---------------------------------------------------------------------------
# HTML
# ---------------------------------------------------------------------------
PAGES = [
    # slug, rótulo, ícone, descrição, grupo, badge
    ("home", "Início", "fa-house", "Página inicial da wiki", "Wiki", None),
    ("ninjas", "Ninjas", "fa-user-ninja", "Qualidade, atributos, habilidades e como conseguir cada ninja.", "Wiki", "Popular"),
    ("itens", "Itens", "fa-flask", "Para que serve cada item e de onde ele vem.", "Wiki", None),
    ("equipamentos", "Equipamentos", "fa-shield-halved", "Sets de 2 e 4 peças, bônus e atributos.", "Wiki", None),
    ("sistemas", "Sistemas", "fa-gears", "Como funciona cada parte do jogo.", "Wiki", None),
    ("eventos", "Eventos", "fa-bolt", "Regras e recompensas de cada evento.", "Ao vivo", "Novo"),
    ("calendario", "Calendário", "fa-calendar-days", "Eventos ativos e próximos, mês a mês.", "Ao vivo", None),
    ("tier-list", "Tier list", "fa-ranking-star", "Personagens ordenados por função e nível.", "Guias", "Popular"),
    ("times", "Times recomendados", "fa-people-group", "As melhores formações de 6 por modo e orçamento.", "Guias", None),
    ("duvidas", "Dúvidas", "fa-circle-question", "Perguntas frequentes, com busca.", "Guias", None),
    ("links", "Links", "fa-link", "Downloads, grupos, site oficial e suporte.", "Comunidade", None),
]
PAGE = {p[0]: p for p in PAGES}

FONTS = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
FA = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"


def head(slug, title, desc, base):
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)}</title>
  <meta name="description" content="{escape(desc)}">
  <meta name="theme-color" content="#080809">
  <meta name="color-scheme" content="dark">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Ninja Revolution Wiki">
  <meta property="og:title" content="{escape(title)}">
  <meta property="og:description" content="{escape(desc)}">
  <meta property="og:image" content="{SITE}assets/images/og-default.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="{base}assets/images/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="{base}assets/images/favicon-32.png" sizes="32x32" type="image/png">
  <link rel="icon" href="{base}assets/images/favicon-16.png" sizes="16x16" type="image/png">
  <link rel="icon" href="{base}assets/images/favicon-48.png" sizes="48x48" type="image/png">
  <link rel="apple-touch-icon" href="{base}assets/images/apple-touch-icon.png">
  <link rel="manifest" href="{base}manifest.json">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>
  <link rel="preload" href="{base}data/wiki-data.json" as="fetch" type="application/json" crossorigin>
  <link rel="stylesheet" href="{FONTS}" media="print" onload="this.media='all'">
  <link rel="stylesheet" href="{FA}" media="print" onload="this.media='all'" crossorigin="anonymous" referrerpolicy="no-referrer">
  <noscript><link rel="stylesheet" href="{FONTS}"><link rel="stylesheet" href="{FA}"></noscript>
  <link rel="stylesheet" href="{base}assets/css/tokens.css">
  <link rel="stylesheet" href="{base}assets/css/main.css">
  <link rel="stylesheet" href="{base}assets/css/layout.css">
  <link rel="stylesheet" href="{base}assets/css/components.css">
  <link rel="stylesheet" href="{base}assets/css/pages.css">
  <script type="module" src="{base}assets/js/main.js"></script>
</head>"""


def href(slug, base):
    return f"{base}index.html" if slug == "home" else f"{base}pages/{slug}.html"


def sidebar(current, base):
    out = ['<aside class="sidebar" id="sidebar" aria-label="Menu lateral">']
    group = None
    for slug, label, icon, _d, grp, _b in PAGES:
        if grp != group:
            if group is not None:
                out.append("</ul>")
            out.append(f'<p class="sidebar-label">{grp}</p><ul class="sidebar-nav">')
            group = grp
        cur = ' aria-current="page"' if slug == current else ""
        out.append(f'<li><a href="{href(slug, base)}"{cur}><i class="fa-solid {icon}" aria-hidden="true"></i><span class="label-text">{label}</span></a></li>')
    out.append("</ul>")
    out.append("</aside>")
    return "\n      ".join(out)


HERO_NINJA = "n1"  # retrato com fundo transparente (corpo inteiro)
TOP_NAV = ["ninjas", "itens", "equipamentos", "eventos", "tier-list", "times"]
MORE_NAV = ["sistemas", "calendario", "duvidas", "links"]


def header(base, current="home"):
    def link(slug):
        cur = ' aria-current="page"' if slug == current else ""
        label = "Times" if slug == "times" else PAGE[slug][1]
        return f'<li><a href="{href(slug, base)}"{cur}>{label}</a></li>'
    more_cur = ' aria-current="true"' if current in MORE_NAV else ""
    more = "".join(f'<a class="dropdown-item" role="menuitem" href="{href(sl, base)}"><i class="fa-solid {PAGE[sl][2]}" aria-hidden="true"></i>{PAGE[sl][1]}</a>' for sl in MORE_NAV)
    return f"""
  <a class="skip-link" href="#main">Pular para o conteúdo</a>
  <header class="site-header">
    <div class="header-inner">
      <button type="button" class="btn btn-ghost btn-icon menu-toggle" aria-label="Abrir menu" aria-expanded="false" aria-controls="sidebar"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>
      <a class="brand" href="{base}index.html" aria-label="Ninja Revolution Wiki — início">
        <img src="{base}assets/images/logo-sm.svg" alt="" width="32" height="32">
        <span>Ninja Revolution<small>Wiki · <span data-version>v{VERSION}</span></small></span>
      </a>
      <nav class="top-nav" aria-label="Seções principais">
        <ul>{''.join(link(sl) for sl in TOP_NAV)}
          <li><button type="button" class="top-nav-more"{more_cur} data-dropdown="hover" aria-controls="more-menu">Mais <i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button>
            <div class="dropdown-menu" id="more-menu" role="menu" aria-label="Mais seções">{more}</div></li>
        </ul>
      </nav>
      <div class="header-search search-box" data-search="global" role="search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <label for="global-search" class="sr-only">Buscar na wiki</label>
        <input id="global-search" class="input" type="search" placeholder="Buscar…" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="global-search-results">
        <kbd aria-hidden="true">/</kbd>
        <div class="search-results" id="global-search-results" role="listbox" aria-label="Resultados da busca" hidden></div>
        <span class="sr-only sr-status" aria-live="polite"></span>
      </div>
      <div class="header-actions">
        <a class="btn btn-ghost btn-icon" href="{LINKS['discord']['url']}" target="_blank" rel="noopener noreferrer" aria-label="Discord (abre em nova aba)"><i class="fa-brands fa-discord" aria-hidden="true"></i></a>
      </div>
    </div>
  </header>"""


def footer(base):
    year = date.fromisoformat(UPDATED).year
    return f"""
  <footer class="site-footer">
    <div class="footer-inner">
      <p>© {year} Ninja Revolution Wiki — projeto de fãs, sem vínculo oficial. <span class="footer-version">v{VERSION}</span> · dados atualizados em {date.fromisoformat(UPDATED).strftime('%d/%m/%Y')}</p>
      <ul class="footer-links">
        <li><a href="{base}pages/links.html">Links oficiais</a></li>
        <li><a href="{base}pages/duvidas.html">Dúvidas</a></li>
        <li><a href="{base}pages/links.html#termos">Termos de uso</a></li>
        <li><a href="{base}pages/links.html#privacidade">Privacidade</a></li>
      </ul>
    </div>
  </footer>
  <button type="button" class="back-to-top" aria-label="Voltar ao topo"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button>
  <div class="toast-region" aria-live="polite"></div>"""


def page_header(slug, base, lead, extra="", count_id=None, status=None):
    _s, label, icon, _d, _g, _b = PAGE[slug]
    count = f' <span class="count" id="{count_id}">—</span>' if count_id else ""
    st = f'<span class="page-status"><span class="dot" aria-hidden="true"></span>{status}</span>' if status else ""
    return f"""
      <nav class="breadcrumbs" aria-label="Trilha de navegação">
        <ol><li><a href="{base}index.html"><i class="fa-solid fa-house" aria-hidden="true"></i><span class="sr-only">Início</span></a></li><li><span aria-current="page">{label}</span></li></ol>
      </nav>
      <header class="page-header">
        <span class="eyebrow"><i class="fa-solid {icon}" aria-hidden="true"></i>{_g}</span>
        <h1>{label}{count}</h1>
        <p class="lead">{lead}</p>
        <div class="page-header-extra">{st}{extra}</div>
      </header>"""


def opts(values, all_label):
    return f'<option value="">{all_label}</option>' + "".join(f'<option value="{escape(v)}">{escape(v)}</option>' for v in values)


def skeleton_cards(n, h=260):
    return "".join(f'<div class="skeleton skeleton-card" style="height:{h}px" aria-hidden="true"></div>' for _ in range(n))


def section_head(eyebrow_icon, eyebrow, title_id, title, sub=""):
    sub_html = f"<p>{sub}</p>" if sub else ""
    return f"""<div class="section-head centered">
          <span class="eyebrow"><i class="fa-solid {eyebrow_icon}" aria-hidden="true"></i>{eyebrow}</span>
          <h2 id="{title_id}">{title}</h2>{sub_html}
        </div>"""


def body_home(base, data):
    cards = []
    for slug, label, icon, desc, _g, badge in PAGES[1:]:
        b = ""
        if badge:
            b = f'<span class="badge {"badge-solid" if badge == "Novo" else "badge-warning"}">{badge}</span>'
        cards.append(f"""
          <article class="card feature-card">
            <div class="nav-card-top"><span class="feature-icon"><i class="fa-solid {icon}" aria-hidden="true"></i></span>{b}</div>
            <h3><a class="card-link" href="{href(slug, base)}">{label}</a></h3>
            <p>{desc}</p>
          </article>""")
    stats = [("ninjas", "Ninjas"), ("items", "Itens"), ("events", "Eventos ativos"), ("updates", "Atualizações")]
    stat_html = "".join(f"""
          <div class="stat-inline"><span class="stat-value" data-stat="{k}">0</span><span class="stat-label">{lbl}</span></div>""" for k, lbl in stats)
    hero_n = next((n for n in data["ninjas"] if n["id"] == HERO_NINJA and n.get("image")), None)         or next((n for n in data["ninjas"] if n.get("image")), None)
    mascot = hero_n["image"] if hero_n else "assets/images/logo-mark.svg"
    faqs = "".join(f"""
          <details class="faq-preview"><summary>{escape(f['q'])}<i class="fa-solid fa-chevron-down" aria-hidden="true"></i></summary><p>{escape(f['a'])}</p></details>""" for f in data["faqs"][:6])
    return f"""
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <h1 id="hero-title">Tudo sobre <span>Ninja Revolution</span> em um só lugar</h1>
          <p class="lead">Conheça a <strong>Ninja Revolution Wiki</strong>: ninjas, itens, sistemas e eventos, com tier list, times recomendados e calendário sempre atualizados.</p>
          <div class="hero-actions">
            <a class="btn btn-light" href="{base}pages/ninjas.html"><i class="fa-solid fa-user-ninja" aria-hidden="true"></i> Ver ninjas</a>
            <a class="btn btn-hero" href="{base}pages/eventos.html"><i class="fa-solid fa-bolt" aria-hidden="true"></i> Eventos</a>
            <a class="btn btn-hero" href="{base}pages/tier-list.html"><i class="fa-solid fa-ranking-star" aria-hidden="true"></i> Tier list</a>
            <a class="btn btn-hero btn-icon" href="{LINKS['discord']['url']}" target="_blank" rel="noopener noreferrer" aria-label="Discord (abre em nova aba)"><i class="fa-brands fa-discord" aria-hidden="true"></i></a>
          </div>
          <div class="hero-search search-box" data-search="hero" role="search">
            <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            <label for="hero-search-input" class="sr-only">Buscar na wiki</label>
            <input id="hero-search-input" class="input" type="search" placeholder="Ex.: Itachi, Pedra de Refino, Arena…" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="hero-search-results">
            <div class="search-results" id="hero-search-results" role="listbox" aria-label="Resultados da busca" hidden></div>
            <span class="sr-only sr-status" aria-live="polite"></span>
          </div>
        </div>
        <div class="hero-mascot" aria-hidden="true">
          <img src="{base}{mascot}" alt="" width="280" height="340">
        </div>
      </section>

      <section class="section" aria-labelledby="marquee-title">
        {section_head("fa-user-ninja", "Personagens", "marquee-title", "Os ninjas do jogo", f"{len(data['ninjas'])} personagens com atributos, habilidades e sinergias. Passe o mouse para pausar.")}
        <div class="ninja-marquee"><div class="marquee-row"><div class="marquee-track" id="marquee-a"></div></div></div>
        <div class="stats-inline" aria-label="Números da wiki">{stat_html}
        </div>
      </section>

      <section class="section" aria-labelledby="nav-title">
        {section_head("fa-compass", "Seções", "nav-title", "Explore a wiki", "Cada parte do jogo explicada, com filtros, busca e links que você pode compartilhar.")}
        <div class="grid grid-3">{''.join(cards)}
        </div>
      </section>

      <section class="section" aria-labelledby="quick-title">
        {section_head("fa-download", "Comunidade", "quick-title", "Downloads e canais oficiais")}
        <div class="grid grid-3" id="quick-links">{skeleton_cards(6, 76)}</div>
      </section>

      <section class="section" aria-labelledby="faq-title">
        {section_head("fa-circle-question", "Perguntas frequentes", "faq-title", "Dúvidas sobre o jogo")}
        <div class="faq-preview-list">{faqs}
        </div>
        <p class="center-link"><a class="btn btn-hero" href="{base}pages/duvidas.html">Ver todas as {len(data['faqs'])} dúvidas <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></p>
      </section>"""


def body_ninjas(base, data):
    return page_header("ninjas", base, "Filtre por qualidade, elemento, função e tag. Toque em um ninja para ver atributos, habilidades, como conseguir e sinergias.", count_id="ninja-count") + f"""
      <div class="with-filters">
        <aside class="card filter-panel" aria-labelledby="filters-title">
          <h2 id="filters-title"><span><i class="fa-solid fa-sliders" aria-hidden="true"></i> Filtros</span>
            <button type="button" class="btn btn-ghost btn-sm filter-toggle" aria-expanded="true" aria-controls="ninja-filters">Mostrar/ocultar</button></h2>
          <form id="ninja-filters" class="filter-body" role="search" aria-label="Filtrar ninjas">
            <div class="field"><label class="field-label" for="nf-q">Buscar</label>
              <div class="search-box"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="nf-q" name="q" class="input" type="search" placeholder="Nome, tag ou habilidade"></div></div>
            <div class="field"><label class="field-label" for="nf-quality">Qualidade</label><select id="nf-quality" name="qualidade" class="select">{opts(QUALITIES, 'Todas')}</select></div>
            <div class="field"><label class="field-label" for="nf-element">Elemento</label><select id="nf-element" name="elemento" class="select">{opts(ELEMENTS, 'Todos')}</select></div>
            <div class="field"><label class="field-label" for="nf-role">Função</label><select id="nf-role" name="funcao" class="select">{opts(ROLES, 'Todas')}</select></div>
            <div class="field"><label class="field-label" for="nf-tag">Tag</label><select id="nf-tag" name="tag" class="select"><option value="">Todas</option></select></div>
            <button type="reset" class="btn btn-ghost btn-block" style="margin-top:16px"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Limpar filtros</button>
          </form>
        </aside>
        <div>
          <div class="toolbar">
            <p class="result-count" id="ninja-result-count" aria-live="polite" style="margin:0">Carregando…</p>
            <div class="row">
              <label class="sr-only" for="ninja-sort">Ordenar por</label>
              <select id="ninja-sort" class="select" style="width:auto">
                <option value="qualidade">Qualidade</option><option value="nome">Nome (A–Z)</option>
                <option value="ataque">Maior ataque</option><option value="vida">Maior vida</option><option value="velocidade">Maior velocidade</option>
              </select>
              <div class="segmented" role="group" aria-label="Modo de exibição">
                <button type="button" data-view="grid" aria-pressed="true" aria-label="Grade"><i class="fa-solid fa-grip" aria-hidden="true"></i></button>
                <button type="button" data-view="lista" aria-pressed="false" aria-label="Lista"><i class="fa-solid fa-list" aria-hidden="true"></i></button>
              </div>
            </div>
          </div>
          <div class="ninja-grid" id="ninja-grid">{skeleton_cards(8, 300)}</div>
          <nav id="ninja-pagination" aria-label="Paginação de ninjas"></nav>
        </div>
      </div>"""


def body_itens(base, data):
    types = ["Consumível", "Material", "Equipamento", "Moeda"]
    rar = ["Comum", "Raro", "Épico", "Lendário"]
    th = lambda key, label, d="asc": f'<th scope="col" data-sort-key="{key}" data-sort-default="{d}" aria-sort="none"><button type="button" class="sort-btn">{label} <i class="fa-solid fa-sort" aria-hidden="true"></i></button></th>'  # noqa: E731
    rows = "".join('<tr aria-hidden="true">' + "".join('<td><div class="skeleton skeleton-text"></div></td>' for _ in range(6)) + "</tr>" for _ in range(8))
    return page_header("itens", base, "Consumíveis, materiais, equipamentos e moedas: para que serve cada item e onde conseguir.", count_id="item-count") + f"""
      <form id="item-filters" class="toolbar-filters" role="search" aria-label="Filtrar itens">
        <div class="field grow"><label class="field-label" for="if-q">Buscar</label>
          <div class="search-box"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="if-q" name="q" class="input" type="search" placeholder="Nome, descrição ou fonte"></div></div>
        <div class="field"><label class="field-label" for="if-type">Tipo</label><select id="if-type" name="tipo" class="select">{opts(types, 'Todos')}</select></div>
        <div class="field"><label class="field-label" for="if-rarity">Raridade</label><select id="if-rarity" name="raridade" class="select">{opts(rar, 'Todas')}</select></div>
        <button type="reset" class="btn btn-ghost"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Limpar</button>
      </form>
      <div class="toolbar"><p class="result-count" id="item-result-count" aria-live="polite" style="margin:0">Carregando…</p></div>
      <div class="table-wrap items-table-wrap">
        <table class="table table-striped table-hover" id="items-table">
          <caption class="sr-only">Lista de itens. Clique nos cabeçalhos para ordenar.</caption>
          <thead><tr>{th('name', 'Nome')}{th('type', 'Tipo')}{th('rarity', 'Raridade', 'desc')}<th scope="col">Descrição</th>{th('source', 'Fonte')}<th scope="col"><span class="sr-only">Ações</span></th></tr></thead>
          <tbody id="items-tbody">{rows}</tbody>
        </table>
      </div>
      <div class="item-cards" id="item-cards"></div>
      <nav id="items-pagination" aria-label="Paginação de itens"></nav>"""


def body_equip(base, data):
    return page_header("equipamentos", base, "Sets de 2 e 4 peças com bônus, atributo principal, sub-atributos, nível e refino. Toque em uma peça para ver os detalhes.") + f"""
      <form id="equip-filters" class="toolbar-filters" role="search" aria-label="Filtrar equipamentos">
        <div class="field grow"><label class="field-label" for="ef-q">Buscar</label>
          <div class="search-box"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="ef-q" name="q" class="input" type="search" placeholder="Nome do set, peça ou bônus"></div></div>
        <div class="field"><label class="field-label" for="ef-role">Classe / função</label><select id="ef-role" name="funcao" class="select"><option value="">Todas</option></select></div>
        <div class="field"><label class="field-label" for="ef-pieces">Peças</label><select id="ef-pieces" name="pecas" class="select"><option value="">2 e 4 peças</option><option value="2">2 peças</option><option value="4">4 peças</option></select></div>
        <button type="reset" class="btn btn-ghost"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Limpar</button>
      </form>
      <div class="toolbar"><p class="result-count" id="equip-result-count" aria-live="polite" style="margin:0">Carregando…</p></div>
      <div class="grid grid-2" id="sets-grid">{skeleton_cards(4, 300)}</div>"""


def body_sistemas(base, data):
    return page_header("sistemas", base, "Como funciona cada parte do jogo, organizado por categoria. Abra um tópico para ver o resumo e use “Ler mais” para o texto completo.") + f"""
      <div class="with-aside">
        <div id="systems-root">{skeleton_cards(3, 180)}</div>
        <aside class="card toc" aria-labelledby="toc-title" style="position:sticky;top:calc(var(--header-h) + 16px)">
          <h2 id="toc-title" style="font-size:.95rem">Nesta página</h2>
          <ol id="systems-toc"></ol>
        </aside>
      </div>"""


def body_eventos(base, data):
    tabs = [("ativos", "Ativos", "fa-circle-play"), ("proximos", "Próximos", "fa-hourglass-start"), ("encerrados", "Encerrados", "fa-box-archive")]
    tl = "".join(f'<button type="button" class="tab" role="tab" id="tab-{k}" data-value="{k}" aria-controls="panel-{k}" aria-selected="{str(i == 0).lower()}" tabindex="{0 if i == 0 else -1}"><i class="fa-solid {ic}" aria-hidden="true"></i>{lbl} <span class="tab-count">—</span></button>' for i, (k, lbl, ic) in enumerate(tabs))
    panels = "".join(f'<div class="tab-panel" role="tabpanel" id="panel-{k}" aria-labelledby="tab-{k}" tabindex="0"{"" if i == 0 else " hidden"}>{skeleton_cards(3, 320) if i == 0 else ""}</div>' for i, (k, _l, _i) in enumerate(tabs))
    return page_header("eventos", base, "Eventos ativos, próximos e encerrados, com período, recompensas e regras completas.", extra=f'<a class="btn btn-ghost" href="{base}pages/calendario.html"><i class="fa-solid fa-calendar-days" aria-hidden="true"></i> Ver calendário</a>') + f"""
      <div id="events-root">
        <div class="tabs tabs-line" role="tablist" aria-label="Status dos eventos" id="event-tabs">{tl}</div>
        {panels}
      </div>"""


def body_calendario(base, data):
    return page_header("calendario", base, "Visão mensal dos eventos. Toque em um dia para ver a lista de eventos daquele dia. Use as setas do teclado para navegar entre os dias.") + f"""
      <div class="with-aside">
        <section class="card card-body" aria-labelledby="cal-title">
          <div class="cal-toolbar">
            <button type="button" class="btn btn-ghost btn-icon btn-sm" id="cal-prev" aria-label="Mês anterior"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
            <button type="button" class="btn btn-ghost btn-icon btn-sm" id="cal-next" aria-label="Próximo mês"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
            <h2 id="cal-title" aria-live="polite">—</h2>
            <label class="sr-only" for="cal-month">Mês</label><select id="cal-month" class="select"></select>
            <label class="sr-only" for="cal-year">Ano</label><select id="cal-year" class="select"></select>
            <button type="button" class="btn btn-outline btn-sm" id="cal-today">Hoje</button>
          </div>
          <div class="cal-grid" id="cal-grid" role="grid" aria-labelledby="cal-title"><div class="skeleton" style="height:520px;grid-column:1/-1" aria-hidden="true"></div></div>
          <ul class="cal-legend" id="cal-legend" aria-label="Legenda de tipos de evento"></ul>
        </section>
        <aside class="card cal-aside" aria-labelledby="day-title">
          <div class="card-header"><h2 id="day-title">Eventos do dia</h2></div>
          <div class="card-body" style="padding-top:0" id="cal-day-panel" aria-live="polite"></div>
        </aside>
      </div>"""


def body_tier(base, data):
    tabs = "".join(f'<button type="button" class="tab" role="tab" id="tier-tab-{i}" data-value="{r}" aria-controls="tier-panel" aria-selected="{str(i == 0).lower()}" tabindex="{0 if i == 0 else -1}"><i class="fa-solid {ic}" aria-hidden="true"></i>{r} <span class="tab-count">—</span></button>'
                   for i, (r, ic) in enumerate(zip(ROLES, ["fa-khanda", "fa-shield-halved", "fa-hand-holding-medical", "fa-hurricane", "fa-yin-yang"])))
    th = lambda key, label, d="asc": f'<th scope="col" data-sort-key="{key}" data-sort-default="{d}" aria-sort="none"><button type="button" class="sort-btn">{label} <i class="fa-solid fa-sort" aria-hidden="true"></i></button></th>'  # noqa: E731
    return page_header("tier-list", base, "Simulação com todos os ninjas no nível máximo, 7 estrelas e equipamento no máximo. No seu jogo o resultado muda conforme o investimento em cada um.",
                       extra=f"""<div class="row">
          <button type="button" class="btn btn-primary" id="tier-export-btn" data-dropdown aria-controls="tier-export-menu"><i class="fa-solid fa-file-export" aria-hidden="true"></i> Exportar <i class="fa-solid fa-chevron-down" aria-hidden="true" style="font-size:.7em"></i></button>
          <div class="dropdown-menu" id="tier-export-menu" role="menu" aria-label="Exportar tier list">
            <button type="button" class="dropdown-item" role="menuitem" data-export="png"><i class="fa-solid fa-image" aria-hidden="true"></i>Baixar imagem (PNG)</button>
            <button type="button" class="dropdown-item" role="menuitem" data-export="text"><i class="fa-solid fa-copy" aria-hidden="true"></i>Copiar como texto</button>
          </div></div>""") + f"""
      <div class="tabs tabs-pills" role="tablist" aria-label="Função" id="tier-tabs">{tabs}</div>
      <form id="tier-filters" class="toolbar-filters" role="search" aria-label="Filtrar tier list" style="margin-top:20px">
        <div class="field grow"><label class="field-label" for="tf-q">Buscar</label>
          <div class="search-box"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="tf-q" name="q" class="input" type="search" placeholder="Nome do ninja"></div></div>
        <div class="field"><label class="field-label" for="tf-quality">Qualidade</label><select id="tf-quality" name="qualidade" class="select">{opts(QUALITIES, 'Todas')}</select></div>
        <div class="field"><label class="field-label" for="tf-element">Elemento</label><select id="tf-element" name="elemento" class="select">{opts(ELEMENTS, 'Todos')}</select></div>
        <div class="field"><label class="field-label" for="tf-mode">Modo</label><select id="tf-mode" name="modo" class="select"><option value="PvE">PvE</option><option value="PvP">PvP</option></select></div>
      </form>
      <div id="tier-panel" role="tabpanel" aria-labelledby="tier-tab-0" data-shared-panel>
        <div class="table-wrap">
          <table class="table table-hover" id="tier-table">
            <caption class="sr-only">Tier list ranqueada</caption>
            <thead><tr>{th('tier', 'Tier')}{th('name', 'Ninja')}{th('score', 'Score', 'desc')}<th scope="col">Tendência</th>{th('patch', 'Patch', 'desc')}</tr></thead>
            <tbody id="tier-tbody"><tr><td colspan="5"><div class="skeleton skeleton-row"></div><div class="skeleton skeleton-row"></div><div class="skeleton skeleton-row"></div></td></tr></tbody>
          </table>
        </div>
      </div>"""


def body_times(base, data):
    return page_header("times", base, "Formações de 6 com bônus, contra-picks e modo recomendado. Toque em um avatar para ver o ninja.") + f"""
      <form id="team-filters" class="toolbar-filters" role="search" aria-label="Filtrar times">
        <div class="field grow"><label class="field-label" for="tm-q">Buscar</label>
          <div class="search-box"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="tm-q" name="q" class="input" type="search" placeholder="Time, tag ou ninja"></div></div>
        <div class="field"><label class="field-label" for="tm-meta">Meta</label><select id="tm-meta" name="meta" class="select"><option value="">Todos</option><option value="sim">Meta atual</option><option value="nao">Alternativos</option></select></div>
        <div class="field"><label class="field-label" for="tm-budget">Orçamento</label><select id="tm-budget" name="orcamento" class="select"><option value="">Todos</option><option value="F2P">F2P</option><option value="Whale">Whale</option></select></div>
        <div class="field"><label class="field-label" for="tm-mode">Modo</label><select id="tm-mode" name="modo" class="select"><option value="">Todos</option><option value="PvE">PvE</option><option value="PvP">PvP</option></select></div>
        <button type="reset" class="btn btn-ghost"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Limpar</button>
      </form>
      <div class="toolbar"><p class="result-count" id="team-result-count" aria-live="polite" style="margin:0">Carregando…</p></div>
      <div class="team-grid" id="teams-grid">{skeleton_cards(4, 380)}</div>"""


def body_duvidas(base, data):
    return page_header("duvidas", base, "Perguntas frequentes por categoria. A busca filtra em tempo real.") + f"""
      <form class="toolbar-filters" role="search" aria-label="Buscar dúvidas">
        <div class="field grow"><label class="field-label" for="faq-search">Buscar nas dúvidas</label>
          <div class="search-box"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="faq-search" class="input" type="search" placeholder="Ex.: reroll, APK, senha"></div></div>
      </form>
      <p class="result-count text-muted" id="faq-status" aria-live="polite"></p>
      <div id="faq-root">{skeleton_cards(3, 160)}</div>
      <div class="card faq-cta">
        <div><h2 style="font-size:1.05rem;margin-bottom:4px">Não achou sua resposta?</h2><p>Abra um ticket no Discord ou fale com o assistente no Messenger.</p></div>
        <div class="row">
          <a class="btn btn-primary" href="{LINKS['discord']['url']}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-discord" aria-hidden="true"></i> Abrir ticket no Discord</a>
          <a class="btn btn-ghost" href="{LINKS['messenger']['url']}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-facebook-messenger" aria-hidden="true"></i> Messenger</a>
        </div>
      </div>"""


def body_links(base, data):
    return page_header("links", base, "Downloads do APK, canais oficiais e as últimas atualizações do jogo.") + f"""
      <section aria-labelledby="dl-title">
        <div class="section-head"><h2 id="dl-title">Download do APK</h2></div>
        <div class="grid grid-2" id="apk-cards">{skeleton_cards(2, 200)}</div>
      </section>
      <section class="section" aria-labelledby="ch-title">
        <div class="section-head"><h2 id="ch-title">Canais oficiais</h2></div>
        <div class="grid grid-auto" id="link-cards">{skeleton_cards(5, 170)}</div>
      </section>
      <section class="section" aria-labelledby="log-title">
        <div class="section-head"><h2 id="log-title">Changelog</h2><p>Últimas 3 versões.</p></div>
        <ol class="changelog" id="changelog"></ol>
      </section>
      <section class="section" aria-labelledby="legal-title">
        <div class="section-head"><h2 id="legal-title">Avisos legais</h2></div>
        <div class="grid grid-2">
          <div class="card card-body" id="termos"><h3>Termos de uso</h3><p class="text-muted" style="margin:0">Esta é uma wiki de fãs, sem vínculo oficial com a Ryzen Games. Os nomes e marcas pertencem aos seus donos. Baixe o APK somente pelos links oficiais acima.</p></div>
          <div class="card card-body" id="privacidade"><h3>Privacidade</h3><p class="text-muted" style="margin:0">A wiki não usa cookies nem rastreadores. Só guardamos no seu navegador (localStorage) a preferência do menu lateral.</p></div>
        </div>
      </section>"""


BODIES = {"home": body_home, "ninjas": body_ninjas, "itens": body_itens, "equipamentos": body_equip, "sistemas": body_sistemas,
          "eventos": body_eventos, "calendario": body_calendario, "tier-list": body_tier, "times": body_times,
          "duvidas": body_duvidas, "links": body_links}


def render_page(slug, data):
    base = "" if slug == "home" else "../"
    _s, label, _i, desc, _g, _b = PAGE[slug]
    title = "Ninja Revolution Wiki — ninjas, itens, eventos e tier list" if slug == "home" else f"{label} · Ninja Revolution Wiki"
    meta_desc = "Wiki de fãs de Ninja Revolution: ninjas, itens, equipamentos, sistemas, eventos, calendário, tier list e times." if slug == "home" else f"{label}: {desc} — Ninja Revolution Wiki."
    return f"""{head(slug, title, meta_desc, base)}
<body data-page="{slug}">
{header(base, slug)}
  <div class="shell">
      {sidebar(slug, base)}
    <div class="sidebar-overlay" aria-hidden="true"></div>
    <main id="main" class="content" tabindex="-1">
      <noscript><p class="notice">Esta wiki precisa de JavaScript para carregar os dados.</p></noscript>
      <div id="page-content">{BODIES[slug](base, data)}
      </div>
    </main>
  </div>
{footer(base)}
</body>
</html>
"""


# ---------------------------------------------------------------------------
# ASSETS
# ---------------------------------------------------------------------------
GRAD = """<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset=".55" stop-color="#5b21b6"/><stop offset="1" stop-color="#4c1d95"/></linearGradient></defs>"""


def mark_svg(size):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 64 64" role="img" aria-label="NR">{GRAD}
<rect width="64" height="64" rx="14" fill="url(#g)"/><path d="M8 52 52 8" stroke="#fff" stroke-opacity=".12" stroke-width="10"/>
<text x="32" y="42" text-anchor="middle" font-family="Space Grotesk, Inter, Arial, sans-serif" font-size="27" font-weight="800" fill="#fff" letter-spacing="-1.5">NR</text></svg>"""


def logo_svg():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="180" height="48" viewBox="0 0 180 48" role="img" aria-label="Ninja Revolution">{GRAD}
<rect x="2" y="4" width="40" height="40" rx="10" fill="url(#g)"/><text x="22" y="31" text-anchor="middle" font-family="Space Grotesk, Inter, Arial, sans-serif" font-size="17" font-weight="800" fill="#fff">NR</text>
<text x="52" y="22" font-family="Space Grotesk, Inter, Arial, sans-serif" font-size="15" font-weight="700" fill="#f7f7f8">Ninja Revolution</text>
<text x="52" y="38" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600" fill="#a78bfa" letter-spacing="2">WIKI</text></svg>"""


def placeholder_svg(w, h):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="Ninja Revolution {w}×{h}">{GRAD}
<rect width="{w}" height="{h}" fill="url(#g)"/><rect width="{w}" height="{h}" fill="#000" fill-opacity=".25"/>
<text x="50%" y="48%" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="{max(10, min(w, h) // 9)}" font-weight="700" fill="#fff">Ninja Revolution</text>
<text x="50%" y="62%" text-anchor="middle" font-family="monospace" font-size="{max(8, min(w, h) // 16)}" fill="#e9d5ff">{w}×{h}</text></svg>"""


def make_raster(img_dir):
    from PIL import Image, ImageDraw, ImageFont

    def font(size):
        for f in ("C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
            try:
                return ImageFont.truetype(f, size)
            except OSError:
                continue
        return ImageFont.load_default()

    def grad(w, h, radius=0):
        im = Image.new("RGBA", (w, h))
        px = im.load()
        a, b, c = (0x7c, 0x3a, 0xed), (0x5b, 0x21, 0xb6), (0x4c, 0x1d, 0x95)
        for y in range(h):
            for x in range(w):
                t = (x / max(1, w - 1) + y / max(1, h - 1)) / 2
                s, e, k = (a, b, t / 0.55) if t < 0.55 else (b, c, (t - 0.55) / 0.45)
                px[x, y] = tuple(int(s[i] + (e[i] - s[i]) * k) for i in range(3)) + (255,)
        if radius:
            mask = Image.new("L", (w, h), 0)
            ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius, fill=255)
            im.putalpha(mask)
        return im

    def icon(size, rounded=True):
        scale = 4
        S = size * scale
        im = grad(S, S, int(S * 0.22) if rounded else 0)
        d = ImageDraw.Draw(im)
        f = font(int(S * 0.44))
        d.text((S / 2, S / 2 + S * 0.02), "NR", font=f, fill="white", anchor="mm")
        return im.resize((size, size), Image.LANCZOS)

    for s in (16, 32, 48):
        icon(s).save(img_dir / f"favicon-{s}.png")
    icon(180, rounded=False).save(img_dir / "apple-touch-icon.png")
    icon(192).save(img_dir / "icon-192.png")
    icon(512).save(img_dir / "icon-512.png")
    icon(48).save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

    W, H = 1200, 630
    og = Image.new("RGB", (W, H), (8, 8, 9))
    glow = grad(W, H).convert("RGB")
    og = Image.blend(og, glow, 0.18)
    d = ImageDraw.Draw(og)
    mark = icon(200)
    og.paste(mark, (90, 215), mark)
    d.text((330, 250), "Ninja Revolution Wiki", font=font(64), fill=(247, 247, 248))
    d.text((332, 340), "Ninjas · Itens · Eventos · Tier list · Times", font=font(30), fill=(196, 181, 253))
    d.text((332, 395), f"v{VERSION}", font=font(26), fill=(139, 139, 148))
    og.save(img_dir / "og-default.jpg", quality=86, optimize=True, progressive=True)


def write(path: Path, text: str):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


def main():
    data = build_data()
    write(ROOT / "data" / "wiki-data.json", json.dumps(data, ensure_ascii=False, indent=1))
    for slug in PAGE:
        out = ROOT / ("index.html" if slug == "home" else f"pages/{slug}.html")
        write(out, render_page(slug, data))

    img = ROOT / "assets" / "images"
    write(img / "logo.svg", logo_svg())
    write(img / "logo-sm.svg", mark_svg(32))
    write(img / "logo-mark.svg", mark_svg(240))
    write(img / "favicon.svg", mark_svg(32))
    for w, h in ((400, 400), (1200, 400), (128, 128), (640, 360)):
        write(img / "placeholders" / f"placeholder-{w}x{h}.svg", placeholder_svg(w, h))
    make_raster(img)

    write(ROOT / "manifest.json", json.dumps({
        "name": "Ninja Revolution Wiki", "short_name": "NR Wiki", "lang": "pt-BR",
        "start_url": "./index.html", "scope": "./", "display": "standalone",
        "background_color": "#080809", "theme_color": "#5b21b6",
        "icons": [
            {"src": "assets/images/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "assets/images/icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "assets/images/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
            {"src": "assets/images/favicon.svg", "sizes": "any", "type": "image/svg+xml"},
        ],
    }, ensure_ascii=False, indent=2))
    write(ROOT / "robots.txt", f"User-agent: *\nAllow: /\nSitemap: {SITE}sitemap.xml\n")
    urls = "".join(f"  <url><loc>{SITE}{'' if s == 'home' else f'pages/{s}.html'}</loc><lastmod>{UPDATED}</lastmod></url>\n" for s in PAGE)
    write(ROOT / "sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n')

    c = {k: len(v) for k, v in data.items() if isinstance(v, list)}
    print("OK:", c, "| sistemas:", sum(len(s["items"]) for s in data["systems"]))


if __name__ == "__main__":
    main()
