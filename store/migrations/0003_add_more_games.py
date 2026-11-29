from django.db import migrations

NEW_GAMES = [
    {
        "name": "霧港謎案",
        "description": "在終年起霧的港口小鎮蒐集線索、訪問居民，一步步拼湊失蹤案的真相。",
        "price": 520, "discount": 0, "rating": "PG12", "supports_zh_tw": True,
        "min_players": 1, "max_players": 1, "memory_gb": 8, "storage_gb": 25,
        "cover_color": "#5B6C8F", "tags": ["冒險", "單人"],
    },
    {
        "name": "方塊工地",
        "description": "免費的建造遊戲，和朋友一起用方塊蓋出自己的城鎮。",
        "price": 0, "discount": 0, "rating": "G", "supports_zh_tw": True,
        "min_players": 1, "max_players": 4, "memory_gb": 4, "storage_gb": 5,
        "cover_color": "#F2C94C", "tags": ["休閒", "多人合作"],
    },
    {
        "name": "極速貓咪賽車",
        "description": "最多 8 隻貓咪同場競速，道具亂飛、彎道甩尾，適合聚會一起玩。",
        "price": 690, "discount": 30, "rating": "G", "supports_zh_tw": True,
        "min_players": 1, "max_players": 8, "memory_gb": 8, "storage_gb": 15,
        "cover_color": "#FF7A59", "tags": ["派對", "多人合作"],
    },
    {
        "name": "森林小屋日記",
        "description": "在森林裡經營小屋、種菜、和動物交朋友，節奏輕鬆的療癒遊戲。",
        "price": 288, "discount": 0, "rating": "G", "supports_zh_tw": True,
        "min_players": 1, "max_players": 1, "memory_gb": 4, "storage_gb": 3,
        "cover_color": "#6FCF97", "tags": ["休閒", "單人"],
    },
    {
        "name": "末日地鐵站",
        "description": "在廢棄的地鐵站裡蒐集物資、躲避危險，劇情偏黑暗，限 18 歲以上。",
        "price": 899, "discount": 25, "rating": "R", "supports_zh_tw": True,
        "min_players": 1, "max_players": 1, "memory_gb": 16, "storage_gb": 60,
        "cover_color": "#4F4F4F", "tags": ["冒險", "單人"],
        "editions": [
            ("標準版", 899, "完整遊戲"),
            ("豪華版", 1290, "完整遊戲＋原聲帶＋電子美術集"),
        ],
    },
    {
        "name": "太空料理長",
        "description": "2～4 人在太空船廚房分工合作，趕在時間內出餐，越玩越手忙腳亂。",
        "price": 450, "discount": 0, "rating": "G", "supports_zh_tw": True,
        "min_players": 2, "max_players": 4, "memory_gb": 8, "storage_gb": 8,
        "cover_color": "#9B51E0", "tags": ["派對", "多人合作"],
    },
    {
        "name": "夜行古城",
        "description": "和隊友一起潛入古城遺跡解謎，目前只有英文與日文介面。",
        "price": 760, "discount": 0, "rating": "PG15", "supports_zh_tw": False,
        "min_players": 1, "max_players": 2, "memory_gb": 12, "storage_gb": 40,
        "cover_color": "#2F3E5C", "tags": ["冒險", "多人合作"],
        "editions": [
            ("標準版", 760, "完整遊戲"),
            ("雙人同捆版", 1290, "兩份遊戲序號，送朋友一起玩"),
        ],
    },
    {
        "name": "像素釣魚趣",
        "description": "復古像素風釣魚遊戲，收集 100 種魚，每天玩 10 分鐘也很放鬆。",
        "price": 160, "discount": 50, "rating": "G", "supports_zh_tw": True,
        "min_players": 1, "max_players": 1, "memory_gb": 2, "storage_gb": 1,
        "cover_color": "#56CCF2", "tags": ["休閒", "單人"],
    },
    {
        "name": "機甲工坊",
        "description": "自己設計機甲、調整零件並出戰，系統深度高，目前只有英文介面。",
        "price": 1090, "discount": 0, "rating": "PG12", "supports_zh_tw": False,
        "min_players": 1, "max_players": 1, "memory_gb": 16, "storage_gb": 50,
        "cover_color": "#828282", "tags": ["冒險", "單人"],
        "editions": [
            ("標準版", 1090, "完整遊戲"),
            ("豪華版", 1490, "完整遊戲＋3 套限定機甲外觀"),
        ],
    },
    {
        "name": "派對問答王",
        "description": "免費的多人問答遊戲，用手機當搖桿，最多 8 人同時搶答。",
        "price": 0, "discount": 0, "rating": "G", "supports_zh_tw": True,
        "min_players": 2, "max_players": 8, "memory_gb": 4, "storage_gb": 2,
        "cover_color": "#F2994A", "tags": ["派對", "多人合作"],
    },
    {
        "name": "雪山救援隊",
        "description": "2～4 人組成救援隊，在暴風雪中合作搜救受困登山客。",
        "price": 580, "discount": 20, "rating": "P", "supports_zh_tw": True,
        "min_players": 2, "max_players": 4, "memory_gb": 8, "storage_gb": 20,
        "cover_color": "#BBDEFB", "tags": ["冒險", "多人合作"],
    },
    {
        "name": "筆記本塔防",
        "description": "在作業簿上畫出防禦塔擋住塗鴉怪物，關卡短，適合零碎時間。",
        "price": 240, "discount": 0, "rating": "G", "supports_zh_tw": True,
        "min_players": 1, "max_players": 1, "memory_gb": 4, "storage_gb": 2,
        "cover_color": "#E0E0E0", "tags": ["休閒", "單人"],
    },
    {
        "name": "深海研究站",
        "description": "擔任深海研究員探索海底遺跡，畫面精緻，需要較好的電腦。",
        "price": 980, "discount": 40, "rating": "PG12", "supports_zh_tw": True,
        "min_players": 1, "max_players": 1, "memory_gb": 16, "storage_gb": 70,
        "cover_color": "#1B4F72", "tags": ["冒險", "單人"],
    },
    {
        "name": "熊熊樂團",
        "description": "和朋友各選一種樂器跟著節奏演奏，單人也能挑戰全部歌曲。",
        "price": 320, "discount": 0, "rating": "G", "supports_zh_tw": True,
        "min_players": 1, "max_players": 4, "memory_gb": 4, "storage_gb": 6,
        "cover_color": "#C97B4A", "tags": ["休閒", "派對", "多人合作"],
    },
]


def add_games(apps, schema_editor):
    Game = apps.get_model("store", "Game")
    Tag = apps.get_model("store", "Tag")
    Edition = apps.get_model("store", "Edition")

    for item in NEW_GAMES:
        data = dict(item)
        tag_names = data.pop("tags")
        editions = data.pop("editions", [])
        name = data.pop("name")

        if Game.objects.filter(name=name).exists():
            continue

        game = Game.objects.create(name=name, **data)
        game.tags.set([Tag.objects.get_or_create(name=tag_name)[0] for tag_name in tag_names])
        for edition_name, price, content in editions:
            Edition.objects.create(game=game, name=edition_name, price=price, content=content)


def remove_games(apps, schema_editor):
    Game = apps.get_model("store", "Game")
    Game.objects.filter(name__in=[item["name"] for item in NEW_GAMES]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0002_feedback_uievent"),
    ]

    operations = [
        migrations.RunPython(add_games, remove_games),
    ]
